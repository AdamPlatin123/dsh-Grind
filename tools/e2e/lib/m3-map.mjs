import assert from 'node:assert/strict'
import { until } from './cdp.mjs'
import { goalView, target } from './m1-board.mjs'

const board = '[data-dt2-board="embedded"]'
const map = `${board} [data-dt2-map]`
const panel = `${map} [data-dt2-map-panel]`
const act = name => `${board} [data-dt2-action="${name}"]`

// 一次量出画布上的全部东西：节点的位置和状态、连线两端、有没有线从不相干的节点底下穿过去。
function measure(page) {
  return page.eval(sel => {
    const root = document.querySelector(sel)
    const svg = root.querySelector('[data-dt2-edge]')?.ownerSVGElement
    const box = el => { const { left, top, right, bottom } = el.getBoundingClientRect(); return { left, top, right, bottom } }
    const nodes = [...root.querySelectorAll('[data-dt2-node]')].map(el => ({
      id: el.dataset.dt2Node, status: el.dataset.dt2NodeStatus, role: el.dataset.dt2NodeRole ?? null, ...box(el),
      clipped: el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1,
    }))
    const edges = [...root.querySelectorAll('[data-dt2-edge]')].map(path => {
      const [from, to] = path.dataset.dt2Edge.split('>')
      const matrix = path.getScreenCTM()
      const total = path.getTotalLength()
      const crossed = new Set()
      for (let i = 0; i <= 80; i++) {
        const p = path.getPointAtLength(total * i / 80).matrixTransform(matrix)
        for (const n of nodes) {
          if (n.id !== from && n.id !== to && p.x > n.left + 1 && p.x < n.right - 1 && p.y > n.top + 1 && p.y < n.bottom - 1) crossed.add(n.id)
        }
      }
      return { from, to, role: path.dataset.dt2EdgeRole ?? null, crossed: [...crossed] }
    })
    const scroller = root.closest('[data-dt2-board-col], .dt2-mirror')
    return { kind: root.dataset.dt2Map, nodes, edges, canvas: svg && box(svg), overflow: scroller.scrollWidth - scroller.clientWidth }
  }, map)
}

function closure(edges) {
  const all = new Set()
  const next = new Map()
  for (const { from, to } of edges) next.set(from, [...next.get(from) ?? [], to])
  for (const start of next.keys()) {
    const stack = [start]
    const seen = new Set()
    while (stack.length) for (const to of next.get(stack.pop()) ?? []) if (!seen.has(to)) { seen.add(to); stack.push(to) }
    for (const to of seen) all.add(`${start}>${to}`)
  }
  return [...all].sort()
}

const ancestors = (ids, edges) => new Set(closure(edges).map(e => e.split('>')).filter(([, to]) => ids.includes(to)).map(([from]) => from).filter(id => !ids.includes(id)))

const activeGraph = view => {
  const concepts = view.concepts.filter(c => !c.archived)
  const ids = new Set(concepts.map(c => c.id))
  return { concepts, edges: view.edges.filter(e => ids.has(e.from) && ids.has(e.to)) }
}

/** 诊断中：地图在，正在问的知识点标了出来。 */
export async function inspectDiagnosingMap(page, view, signal) {
  await target(page, map, signal, false)
  const asking = await page.eval(sel => [...document.querySelectorAll(`${sel} [data-dt2-node-asking]`)].map(el => el.dataset.dt2Node).sort(), map)
  assert.deepEqual(asking, [...view.pendingProbe.conceptIds].sort(), '地图标的「正在问」和待答题不一致')
}

/** 路线确认后：地图画得对、点选联动对，而且看路线不改任何数据。 */
export async function inspectMap({ page, journal, signal, shot, checks }) {
  for (const name of ['conceptMap', 'mapLinked', 'walkRoute']) checks[name] = { status: 'failed', failures: ['前序步骤未完成'] }
  const before = await goalView(page, journal.id)
  const { concepts, edges } = activeGraph(before)
  const lessons = before.blueprint.latest.modules.flatMap(m => m.lessons)
  const role = async () => Object.fromEntries((await measure(page)).nodes.map(n => [n.id, n.role]))
  const expectRoles = async ids => {
    const prereqs = ancestors(ids, edges)
    const expected = Object.fromEntries(concepts.map(c => [c.id, ids.includes(c.id) ? 'target' : prereqs.has(c.id) ? 'prereq' : 'dim']))
    assert.deepEqual(await role(), expected, '高亮和前置链不一致')
  }
  const inView = selector => until(() => page.eval(sel => {
    const r = document.querySelector(sel)?.getBoundingClientRect()
    return Boolean(r) && r.height > 0 && r.top >= -1 && r.top < innerHeight - 20
  }, selector), `${selector} 滚到可视区`, signal, 5000)

  let step = 'conceptMap'
  try {
    await page.eval(sel => document.querySelector(sel).scrollIntoView({ block: 'start' }), map)
    const { kind, nodes, edges: drawn, canvas, overflow } = await measure(page)
    assert.equal(kind, 'graph', '主面板宽度够，地图却降级了')
    assert.deepEqual(nodes.map(n => [n.id, n.status]).sort(), concepts.map(c => [c.id, c.status]).sort(), '节点或状态和记录不一致')
    assert.deepEqual(closure(drawn), closure(edges), '画出来的前置关系和记录不一致')
    assert.ok(overflow <= 0, `白板横向溢出 ${overflow}px`)
    for (const n of nodes) {
      assert.ok(!n.clipped, `节点 ${n.id} 的名字被裁掉了`)
      assert.ok(n.left >= canvas.left - 1 && n.right <= canvas.right + 1 && n.top >= canvas.top - 1 && n.bottom <= canvas.bottom + 1, `节点 ${n.id} 出了画布`)
      for (const m of nodes) if (m.id > n.id) assert.ok(n.right <= m.left || m.right <= n.left || n.bottom <= m.top || m.bottom <= n.top, `节点 ${n.id} 和 ${m.id} 重叠`)
    }
    for (const e of drawn) assert.deepEqual(e.crossed, [], `线 ${e.from}→${e.to} 穿过了别的节点`)
    assert.ok(nodes.every(n => n.role === null), '没选中时不该有高亮')
    await shot('06-map.png')
    checks[step] = { status: 'passed', nodes: nodes.length, drawn: drawn.length, recorded: edges.length, height: Math.round(canvas.bottom - canvas.top) }

    step = 'mapLinked'
    const covered = new Set(lessons.flatMap(l => l.conceptIds))
    const picked = concepts.findLast(c => covered.has(c.id) && edges.some(e => e.to === c.id)) ?? concepts.find(c => covered.has(c.id))
    await target(page, `${map} [data-dt2-node="${picked.id}"]`, signal)
    await target(page, `${panel}[data-dt2-map-panel="concept"]`, signal, false)
    await inView(panel)
    await expectRoles([picked.id])
    const own = lessons.filter(l => l.conceptIds.includes(picked.id)).map(l => l.id)
    assert.deepEqual(await page.eval(sel => [...new Set([...document.querySelectorAll(`${sel} [data-dt2-lesson][data-dt2-linked]`)].map(el => el.dataset.dt2Lesson))], board), own, '表格高亮的课不对')
    assert.deepEqual(await page.eval(sel => [...document.querySelectorAll(`${sel} [data-dt2-panel-lesson]`)].map(el => el.dataset.dt2PanelLesson), panel), own, '面板列的课不对')
    await shot('07-map-concept.png')
    await target(page, `${panel} [data-dt2-panel-lesson="${own[0]}"]`, signal)
    await inView(`${board} [data-dt2-lesson="${own[0]}"]`)
    await target(page, `${board} [data-dt2-lesson-why="${own[0]}"]`, signal, false)
    await expectRoles(lessons.find(l => l.id === own[0]).conceptIds)
    await shot('08-lesson-why.png')
    await target(page, act('show-on-map'), signal)
    await inView(`${panel}[data-dt2-map-panel="lesson"]`)
    await target(page, act('close-panel'), signal)
    assert.equal(await page.eval(sel => document.querySelector(sel) === null, panel), true, '关闭后面板还在')
    assert.ok(Object.values(await role()).every(r => r === null), '关闭后还有高亮')
    checks[step] = { status: 'passed', concept: picked.id, lessons: own }

    step = 'walkRoute'
    await target(page, act('walk-route'), signal)
    for (const [i, lesson] of lessons.entries()) {
      await target(page, `${board} [data-dt2-lesson-why="${lesson.id}"]`, signal, false).catch(() => { throw new Error(`第 ${i + 1} 课没有选中`) })
      if (lesson.conceptIds.length) await expectRoles(lesson.conceptIds)
      if (i === 1) await shot('09-walk.png')
      assert.equal(await page.eval(sel => document.querySelector(sel).disabled, act('walk-prev')), i === 0)
      const last = i === lessons.length - 1
      assert.equal(await page.eval(sel => document.querySelector(sel).disabled, act('walk-next')), last)
      if (!last) await target(page, act('walk-next'), signal)
    }
    await target(page, act('close-panel'), signal)
    assert.deepEqual(await goalView(page, journal.id), before, '看路线改动了记录')
    checks[step] = { status: 'passed', lessons: lessons.length }
  } catch (error) {
    checks[step].failures = [error.message]
    throw new Error(`${step} · ${error.message}`)
  }
}
