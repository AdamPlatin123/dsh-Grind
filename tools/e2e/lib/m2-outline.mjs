import assert from 'node:assert/strict'
import { until } from './cdp.mjs'
import { goalView, pressEnter, target } from './m1-board.mjs'
import { checkRepair } from './m2-results.mjs'

const outline = '[data-dt2-board="embedded"] [data-dt2-outline]'
const meta = `${outline} [data-dt2-outline-meta]`
const action = name => `${outline} [data-dt2-action="${name}"]`
const row = id => `${outline} [data-dt2-lesson="${id}"]`
// 每课的第二行：目标；编辑模式下还有知识点标签和上移、下移、删除。
const goalRow = id => `${outline} [data-dt2-lesson-goal="${id}"]`
const request = '请按前置关系恢复完整课序和删掉的课，把第一课改为 25 分钟。'

// 只取表格上实际展示的字段。逐模块、逐课比较也能识别跨模块移动和标签错位。
// 知识点标签查看时在第一行，编辑时在第二行，两行都找。
function table(page) {
  return page.eval(sel => {
    const root = document.querySelector(sel)
    return [...root.querySelectorAll('[data-dt2-module]')].map(mod => ({
      id: mod.dataset.dt2Module,
      lessons: [...mod.querySelectorAll('[data-dt2-lesson]')].map(lesson => ({
        id: lesson.dataset.dt2Lesson,
        title: lesson.querySelector('input:not([type="number"])')?.value
          ?? lesson.querySelector('.dt2-ol-lesson-title')?.textContent,
        minutes: Number.parseInt(lesson.querySelector('input[type="number"]')?.value
          ?? lesson.querySelector('.dt2-ol-min')?.textContent, 10),
        conceptIds: [lesson, mod.querySelector(`[data-dt2-lesson-goal="${lesson.dataset.dt2Lesson}"]`)]
          .flatMap(tr => [...tr?.querySelectorAll('[data-dt2-concept-tag]') ?? []])
          .map(tag => tag.dataset.dt2ConceptTag),
      })),
    }))
  }, outline)
}

// 查看时行内代码渲染成 <code>，读到的课名没有反引号；编辑时输入框里是原文。规则同 rich-text.tsx。
const rendered = title => title.replace(/(?<!`)`([^`\r\n]+)`(?!`)/g, '$1')

function expectedTable(modules, { editing = false } = {}) {
  return modules.map(m => ({
    id: m.id,
    lessons: m.lessons.map(({ id, title, minutes, conceptIds }) => (
      { id, title: editing ? title : rendered(title), minutes, conceptIds }
    )),
  }))
}

// 目标再长，编辑模式的课名也要看得全，表格不横向滚动。
async function checkEditLayout(page, signal) {
  await target(page, `${outline} [data-dt2-lesson] .dt2-ol-title input`, signal, false)
  const { widths, overflow } = await page.eval(sel => {
    const root = document.querySelector(sel)
    const scroll = root.querySelector('.dt2-ol-scroll')
    return {
      widths: [...root.querySelectorAll('[data-dt2-lesson] .dt2-ol-title input')]
        .map(input => Math.round(input.getBoundingClientRect().width)),
      overflow: scroll.scrollWidth - scroll.clientWidth,
    }
  }, outline)
  assert.ok(widths.length > 0 && Math.min(...widths) >= 200, `课名输入框太窄：${widths.join('、')}px`)
  assert.ok(overflow <= 0, `编辑表格横向溢出 ${overflow}px`)
  return { titleInputMin: Math.min(...widths), overflow }
}

async function checkCard(page, rev, signal) {
  // 方案 D 生效后，大纲卡片作为 turn 级对话行直接显示，无需展开「已完成 → 调用工具」折叠。
  const card = `[data-dt2-chat-col] [data-dt2-blueprint-source="turn-row"][data-dt2-blueprint-card="saved"][data-dt2-rev="${rev}"]`
  await target(page, card, signal, false)
  await target(page, `${card} [data-dt2-action="open-board"]`, signal, false)
  const nonSavedVisible = await page.eval(sel =>
    [...document.querySelectorAll(sel)].filter(
      el => el.getClientRects().length > 0 && (!el.checkVisibility || el.checkVisibility({ visibilityProperty: true })),
    ).length,
    '[data-dt2-chat-col] [data-dt2-blueprint-source="turn-row"]:not([data-dt2-blueprint-card="saved"])',
  )
  assert.equal(nonSavedVisible, 0, '对话流里残留了未保存或失败的大纲对话行')
}

async function fill(page, selector, value, signal) {
  await target(page, selector, signal, false)
  await page.eval(sel => {
    const input = document.querySelector(sel)
    input.focus()
    input.select()
  }, selector)
  await page.send('Input.insertText', { text: String(value) })
}

async function editLessons(page, journal, signal, blueprint, previews) {
  const expected = structuredClone(blueprint.latest.modules)
  const first = expected[0].lessons[0]
  const last = expected.at(-1).lessons.at(-1)
  assert.notEqual(first.id, last.id, '至少需要两课才能下移和删除')
  await target(page, action('edit-outline'), signal)
  const layout = await checkEditLayout(page, signal)

  async function preview(step) {
    const n = previews.length + 1
    // 输入框有本地草稿。等已接受的改动数增加且保存按钮可用，才核对试算表格。
    await until(() => page.eval((sel, n) => {
      const root = document.querySelector(sel)
      const error = root.querySelector('[data-dt2-row-error], [data-dt2-outline-message="error"]')
      if (error) throw new Error(error.textContent)
      const status = root.querySelector('[data-dt2-outline-bar="edit"] [role="status"]')
      return Number(status?.textContent.match(/\d+/)?.[0]) === n
        && Boolean(root.querySelector('[data-dt2-action="save-version"]:enabled'))
    }, outline, n), `${step}试算完成`, signal, 15000)
    assert.deepEqual(await table(page), expectedTable(expected, { editing: true }), `${step}后表格与预期不符`)
    const { blueprint: stored } = await goalView(page, journal.id)
    previews.push({ step, rev: stored.latestRev })
    assert.equal(stored.latestRev, blueprint.latestRev, `${step}试算写入了 v${stored.latestRev}`)
    assert.deepEqual(stored.latest, blueprint.latest, `${step}试算改写了首版内容`)
  }

  first.title = `练习 · ${first.title}`.slice(0, 120)
  await fill(page, `${row(first.id)} input:not([type="number"])`, first.title, signal)
  await pressEnter(page)
  await preview('改课名')
  first.minutes = first.minutes === 40 ? 45 : 40
  await fill(page, `${row(first.id)} input[type="number"]`, first.minutes, signal)
  await pressEnter(page)
  await preview('改时长')

  await target(page, `${goalRow(first.id)} [data-dt2-op="down"]`, signal)
  const source = expected[0].lessons
  source.shift()
  if (source.length) source.splice(1, 0, first)
  else {
    // 骨架可能合并连续的单课层。只有首模块仅含一课时，下移才会移空它，把课移至下一模块开头。
    expected.shift()
    expected[0].lessons.unshift(first)
  }
  await preview('下移')

  await target(page, `${goalRow(last.id)} [data-dt2-op="delete"]`, signal)
  const tail = expected.at(-1).lessons
  tail.splice(tail.indexOf(last), 1)
  if (!tail.length) expected.pop()
  await preview('删除')
  return { expected, layout }
}

async function nextVersion(page, sessionId, signal, before, author) {
  const view = await until(async () => {
    const view = await goalView(page, sessionId)
    return view?.blueprint?.latestRev > before && view
  }, `${author} 写入 v${before + 1}`, signal, 15000)
  const { latest, latestRev } = view.blueprint
  assert.equal(latestRev, before + 1)
  assert.equal(latest.rev, latestRev)
  assert.equal(latest.author, author)
  await target(page, `${outline}[data-dt2-rev="${latestRev}"] [data-dt2-outline-meta]`, signal, false)
  return latest
}

export async function inspectOutline({ page, journal, signal, shot, fallback, checks, edges, mode }) {
  const names = ['blueprintDrafted', 'blueprintCard', 'previewNoWrite', 'learnerEdit', 'replan', 'confirmReadOnly']
  for (const name of names) {
    if (fallback && name === 'replan') continue
    checks[name] = { status: 'failed', failures: ['前序步骤未完成'] }
  }
  checks.blueprintRepaired = checkRepair([...journal.blueprints], edges, fallback, journal.end.turn, mode)
  const click = name => target(page, action(name), signal)
  let step = 'blueprintDrafted'
  try {
    const rev = await until(() => page.eval(sel => {
      const rev = Number(document.querySelector(sel)?.dataset.dt2Rev)
      return rev >= 1 && rev
    }, outline), '白板显示首版大纲', signal, 15000)
    await target(page, meta, signal, false)
    await shot('04-outline.png')
    const { blueprint } = await goalView(page, journal.id)
    const { latest, latestRev } = blueprint
    assert.equal(latestRev, 1)
    assert.equal(latest.rev, rev)
    assert.equal(latest.author, fallback ? 'fallback' : 'tutor')
    if (fallback) await target(page, `${outline} [data-dt2-fallback]`, signal, false)
    const header = await page.eval(sel => document.querySelector(sel).textContent, meta)
    assert.match(header, new RegExp(`v${rev}\\b`))
    assert.deepEqual(await table(page), expectedTable(latest.modules))
    checks[step] = { status: 'passed', rev, author: latest.author, header }

    step = 'blueprintCard'
    await checkCard(page, rev, signal)
    checks[step] = { status: 'passed', rev }

    step = 'previewNoWrite'
    const previews = []
    checks[step].previews = previews
    const { expected, layout } = await editLessons(page, journal, signal, blueprint, previews)
    checks[step] = { status: 'passed', previews, layout }

    step = 'learnerEdit'
    await click('save-version')
    const saved = await nextVersion(page, journal.id, signal, rev, 'learner')
    assert.deepEqual(saved.modules, expected)
    checks[step] = { status: 'passed', rev: saved.rev, author: saved.author }

    let finalRev = saved.rev
    if (!fallback) {
      step = 'replan'
      await click('open-replan')
      await fill(page, `${outline} [data-dt2-replan] textarea`, request, signal)
      const previousEnd = journal.end.seq
      await click('send-replan')
      await until(async () => {
        await journal.refresh()
        return journal.end.seq > previousEnd && journal.end.turn === journal.turn
      }, '导师完成重排回合', signal)
      assert.equal(journal.end.kind, 'completed')
      const revised = await nextVersion(page, journal.id, signal, saved.rev, 'tutor')
      finalRev = revised.rev
      // 新版本已经上屏，「已发给导师，新版本会出现在这里」就该收掉
      await until(() => page.eval(sel => document.querySelector(sel) === null, `${outline} [data-dt2-outline-message]`),
        '重排提示收掉', signal, 5000)
      await checkCard(page, finalRev, signal)
      checks[step] = { status: 'passed', rev: finalRev, author: revised.author, request }
    }

    step = 'confirmReadOnly'
    await click('confirm-outline')
    await click('confirm-yes')
    await target(page, `${outline}[data-dt2-outline="confirmed"] [data-dt2-outline-meta]`, signal, false)
    const confirmed = await goalView(page, journal.id)
    assert.equal(confirmed.phase, 'confirmed')
    assert.equal(confirmed.blueprint.latestRev, finalRev)
    assert.equal(confirmed.blueprint.confirmedRev, finalRev)
    assert.equal(await page.eval(sel => document.querySelector(sel) === null, action('edit-outline')), true, '确认后仍有编辑按钮')
    await target(page, '[data-dt2-board="embedded"] [data-dt2-confirmed-note]', signal, false)
    await shot('05-confirmed.png')
    checks[step] = { status: 'passed', confirmedRev: finalRev }
  } catch (error) {
    checks[step].failures = [error.message]
    throw new Error(`${step} · ${error.message}`)
  }
}
