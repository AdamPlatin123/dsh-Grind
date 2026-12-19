import assert from 'node:assert/strict'
import { until } from './cdp.mjs'
import { goalView, pressEnter, target } from './m1-board.mjs'
import { checkRepair } from './m2-results.mjs'

const outline = '[data-dt2-board="embedded"] [data-dt2-outline]'
const meta = `${outline} [data-dt2-outline-meta]`
const action = name => `${outline} [data-dt2-action="${name}"]`
const row = id => `${outline} [data-dt2-lesson="${id}"]`
const request = '请按前置关系恢复完整课序和删掉的课，把第一课改为 25 分钟。'

// 只取表格上实际展示的字段。逐模块、逐课比较也能识别跨模块移动和标签错位。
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
        conceptIds: [...lesson.querySelectorAll('[data-dt2-concept-tag]')].map(tag => tag.dataset.dt2ConceptTag),
      })),
    }))
  }, outline)
}

function expectedTable(modules) {
  return modules.map(m => ({
    id: m.id, lessons: m.lessons.map(({ id, title, minutes, conceptIds }) => ({ id, title, minutes, conceptIds })),
  }))
}

async function checkCard(page, turn, rev, signal) {
  const card = `[data-dt2-chat-col] [data-dt2-toolview="tutor_blueprint"][data-dt2-blueprint-card="saved"][data-dt2-rev="${rev}"]`
  // 宿主可能把工具行收进「回合 → 调用工具」两层。只展开起草所在回合。
  await until(() => page.eval((turn, card) => {
    const chat = document.querySelector('[data-dt2-chat-col]')
    if (!chat) return false
    const collapsed = '[aria-expanded="false"]:enabled'
    const group = chat.querySelector(`button[data-turn-process="${turn}"]${collapsed}`)
    if (group) {
      group.click()
      return false
    }
    for (const button of chat.querySelectorAll(`[data-chat-turn="${turn}"][data-step-process] button[data-process-activity]${collapsed}`)) {
      button.click()
    }
    return document.querySelector(card)?.checkVisibility()
  }, turn, card), `第 ${turn} 回合的 v${rev} 大纲卡片`, signal, 15000)
  await target(page, card, signal, false)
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
    assert.deepEqual(await table(page), expectedTable(expected), `${step}后表格与预期不符`)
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

  await target(page, `${row(first.id)} [data-dt2-op="down"]`, signal)
  const source = expected[0].lessons
  source.shift()
  if (source.length) source.splice(1, 0, first)
  else {
    // 骨架的每个前置层级各成一个模块。单课模块下移后消失，课移至下一模块开头。
    expected.shift()
    expected[0].lessons.unshift(first)
  }
  await preview('下移')

  await target(page, `${row(last.id)} [data-dt2-op="delete"]`, signal)
  const tail = expected.at(-1).lessons
  tail.splice(tail.indexOf(last), 1)
  if (!tail.length) expected.pop()
  await preview('删除')
  return expected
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
    await checkCard(page, journal.end.turn, rev, signal)
    checks[step] = { status: 'passed', rev }

    step = 'previewNoWrite'
    const previews = []
    checks[step].previews = previews
    const expected = await editLessons(page, journal, signal, blueprint, previews)
    checks[step] = { status: 'passed', previews }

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
    await shot('05-confirmed.png')
    checks[step] = { status: 'passed', confirmedRev: finalRev }
  } catch (error) {
    checks[step].failures = [error.message]
    throw new Error(`${step} · ${error.message}`)
  }
}
