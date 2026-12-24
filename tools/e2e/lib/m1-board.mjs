import { until } from './cdp.mjs'

const board = '[data-dt2-board="embedded"]'
const chat = '[data-dt2-chat-col]'
const result = `${board} [data-dt2-result]`
const groups = `${board} [data-dt2-result-groups]`

// 所有动作都在真实页面上执行。滚到元素后，用命中测试排除被折叠或遮住的控件。
function hit(page, selector, click) {
  return page.eval((sel, click) => {
    for (const el of document.querySelectorAll(sel)) {
      if (el.disabled || !el.getClientRects().length) continue
      el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
      const r = el.getBoundingClientRect()
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      if (!el.contains(top)) continue
      // 选项前面的 A、B、C 不算选项原文
      const text = (el.matches('.dt2-choice') ? el.lastElementChild : el).textContent
      if (click) el.click()
      return { text }
    }
    return null
  }, selector, click)
}

export async function target(page, selector, signal, click = true) {
  return until(() => hit(page, selector, click), selector, signal, 15000)
}

// 宿主首次启动的「预览说明」弹窗，机器慢时会在点完「新建会话」之后才出现并盖住白板。
// 只在开始阶段的每一步前关它；诊断中出现的弹窗不自动点，让脚本如实失败。
function closeNotice(page) {
  return page.eval(() => {
    const button = [...document.querySelectorAll('[role="dialog"] button,[role="alertdialog"] button')]
      .find(el => /^(Continue|继续)$/i.test(el.textContent.trim()))
    button?.click()
    return Boolean(button)
  })
}

/**
 * 以前的「教学」「复习考试」主题现在只留着接着学，主页上不再新开。
 * 走查还要验证它们，就让主页那一次开始请求改走老接口，别的都是真的。
 */
export function startOldMode(page, mode, extra = {}) {
  return page.eval((mode, extra) => {
    const real = window.fetch
    window.fetch = (url, init) => {
      if (!String(url).endsWith('/course/start')) return real(url, init)
      window.fetch = real
      const { sessionId, topic, locale } = JSON.parse(init.body)
      const [path, body] = mode === 'review' ? ['api', { sessionId, goal: topic, locale, ...extra }] : ['lecture', { sessionId, topic, locale, ...extra }]
      return real(String(url).replace('course/start', `${path}/start`), { ...init, body: JSON.stringify(body) })
    }
  }, mode, extra)
}

export async function startSession(page, persona, signal) {
  const step = (test, label, limit) => until(async () => !await closeNotice(page) && test(), label, signal, limit)
  await step(() => page.eval(() => Boolean(document.querySelector('[data-conversation-content]'))), '宿主对话页', 60000)
  // 从主页开始，插件自己新建对话。宿主没准备好时入口可能点不动，隔几秒补点一次。
  let opened = 0
  await step(async () => {
    const found = await page.eval((topic) => {
      const form = document.querySelector('[data-dt2-root="home"] [data-dt2-form="new-topic"]')
      if (!form) return false
      const input = form.querySelector('[name="topic"]')
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set.call(input, topic)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      return true
    }, persona.goal)
    if (!found && Date.now() - opened > 3000) {
      opened = Date.now()
      await page.eval(() => {
        [...document.querySelectorAll('button,[role="button"]')].find(el => el.getClientRects().length
          && [el.getAttribute('aria-label'), el.title, el.textContent].some(value => /^(Learn|学习)$/.test((value || '').trim())))?.click()
      })
    }
    return found === true
  }, '打开主页并填写新主题', 60000)
  await startOldMode(page, 'review', { background: persona.background })
  await step(() => hit(page, '[data-dt2-action="start-topic"]', true), '点击开始', 20000)
  const id = await step(() => page.eval(sel => document.querySelector(sel)?.dataset.dt2Session, `[data-dt2-root="embedded"][data-dt2-shown="review"]`),
    '进入新主题', 30000)
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error('会话 ID 无效')
  return id
}

export async function goalView(page, id) {
  const response = await page.eval(async (sessionId) => {
    const res = await fetch('/diagnostic-tutor/api/goal?sessionId=' + encodeURIComponent(sessionId),
      { cache: 'no-store', headers: { accept: 'application/json' } })
    if (!res.ok) return { status: res.status }
    return res.json()
  }, id)
  if (!response.ok) throw new Error(`读取白板失败（HTTP ${response.status ?? '未知'}）`)
  return response.view
}

export function card(id) {
  return `${chat} [data-dt2-question-card][data-dt2-probe-id="${id}"]`
}

export async function sendChat(page, text, signal) {
  await until(() => page.eval(sel => {
    const editor = document.querySelector(sel)?.querySelector('[contenteditable="true"][role="textbox"],[contenteditable="true"]')
    if (!editor || !editor.getClientRects().length) return false
    editor.focus()
    return document.activeElement === editor
  }, chat), '对话输入框', signal, 15000)
  await page.send('Input.insertText', { text })
  await pressEnter(page)
}

export async function pressEnter(page) {
  const key = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', ...key, text: '\r', unmodifiedText: '\r' })
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key })
}

export async function answerHostQuestion(page, answers, signal) {
  let prevBoxText = ''
  for (let i = 0; i < answers.length; i++) {
    const isLast = i === answers.length - 1
    const ready = await until(() => page.eval((chatSel, previous, stepIndex) => {
      const chatRoot = document.querySelector(chatSel) ?? document
      const findTextarea = scope => [...scope.querySelectorAll('textarea')].find(el => {
        if (el.disabled || el.readOnly || el.closest('[data-dt2-board]')) return false
        if (!el.getClientRects().length) return false
        const style = getComputedStyle(el)
        return style.visibility !== 'hidden' && style.display !== 'none'
      })
      const ta = findTextarea(chatRoot) ?? (chatRoot === document ? null : findTextarea(document))
      if (!ta) return null
      if (stepIndex > 0 && ta.value.trim() !== '') return null
      const actionRe = /^(Next|Submit|下一步|下一题|继续|提交|确认|完成|发送)/i
      const btnText = el => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim()
      let box = ta.parentElement
      while (box && box !== chatRoot && box !== document.body) {
        if ([...box.querySelectorAll('button')].some(b => actionRe.test(btnText(b)))) break
        box = box.parentElement
      }
      if (!box || box === chatRoot || box === document.body) {
        box = ta.parentElement
        while (box && box !== chatRoot && box !== document.body && !box.querySelector('button')) {
          box = box.parentElement
        }
      }
      const boxText = ((box && box !== document.body ? box : ta.parentElement)?.innerText || '').trim()
      if (stepIndex > 0 && previous && boxText === previous) return null
      ta.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
      ta.focus()
      if (document.activeElement !== ta) return null
      return { boxText }
    }, chat, prevBoxText, i), `宿主提问框第 ${i + 1} 题输入框`, signal, 15000)

    await page.send('Input.insertText', { text: answers[i] })

    await until(() => page.eval((chatSel, last) => {
      const chatRoot = document.querySelector(chatSel) ?? document
      const findTextarea = scope => [...scope.querySelectorAll('textarea')].find(el => {
        if (el.disabled || el.readOnly || el.closest('[data-dt2-board]')) return false
        if (!el.getClientRects().length) return false
        const style = getComputedStyle(el)
        return style.visibility !== 'hidden' && style.display !== 'none'
      })
      const ta = findTextarea(chatRoot) ?? (chatRoot === document ? null : findTextarea(document))
      if (!ta || !ta.value.trim()) return false
      const primaryRe = last ? /^(Submit|提交)/i : /^(Next|下一步|下一题)/i
      const fallbackRe = last ? /^(Submit|提交|确认|完成|发送)/i : /^(Next|下一步|下一题|继续)/i
      const btnText = el => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim()
      const findButton = re => {
        let box = ta.parentElement
        while (box && box !== chatRoot && box !== document.body) {
          const matches = [...box.querySelectorAll('button')].filter(btn => {
            if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') return false
            if (!btn.getClientRects().length) return false
            return re.test(btnText(btn))
          })
          if (matches.length) return matches[matches.length - 1]
          box = box.parentElement
        }
        return null
      }
      const btn = findButton(primaryRe) ?? findButton(fallbackRe)
      if (!btn) return false
      btn.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
      const r = btn.getBoundingClientRect()
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      if (!btn.contains(top)) return false
      btn.click()
      return true
    }, chat, isLast), isLast ? '点击宿主提问框提交按钮' : `点击宿主提问框第 ${i + 1} 题下一步按钮`, signal, 15000)

    prevBoxText = ready.boxText
  }

  await until(() => page.eval(chatSel => {
    const chatRoot = document.querySelector(chatSel) ?? document
    const findTextarea = scope => [...scope.querySelectorAll('textarea')].find(el => {
      if (el.disabled || el.readOnly || el.closest('[data-dt2-board]')) return false
      if (!el.getClientRects().length) return false
      const style = getComputedStyle(el)
      return style.visibility !== 'hidden' && style.display !== 'none'
    })
    return !(findTextarea(chatRoot) ?? (chatRoot === document ? null : findTextarea(document)))
  }, chat), '宿主提问框提交后关闭', signal, 15000)
}

export async function sampleBoard(page, samples) {
  const snapshot = await page.eval(sel => {
    const el = document.querySelector(sel)
    return el && { percent: /[%％]/.test(el.innerText) }
  }, board)
  if (snapshot) {
    samples.count++
    samples.percent ||= snapshot.percent
  }
}

export async function inspectResults(page, view, signal, shot, samples) {
  await target(page, `${result} [data-dt2-result-reason]`, signal, false)
  await shot('03-result.png')
  const candidates = view.concepts.filter(c => !c.archived)
  const ids = await page.eval(sel => [...document.querySelectorAll(sel)].map(el => el.dataset.dt2Concept),
    `${groups} details[data-dt2-concept]`)
  const failures = ids.filter(id => !candidates.some(c => c.id === id))
  for (const c of candidates) {
    if (!ids.includes(c.id)) { failures.push(c.id); continue }
    const sel = `${groups} details[data-dt2-concept="${c.id}"]`
    await target(page, sel + ' > summary', signal)
    const ok = await page.eval((sel, evidence) => {
      const detail = document.querySelector(sel)
      const body = detail.querySelector('.dt2-concept-body')
      if (!detail.open || !body?.getClientRects().length) return false
      if (!evidence.length) return /还没有问答记录|No answers recorded yet/i.test(body.innerText)
      return evidence.every(ev => {
        const row = body.querySelector(`[data-dt2-evidence="${CSS.escape(ev.id)}"]`)
        const q = row?.querySelector('[data-dt2-evidence-question]')
        const a = row?.querySelector('[data-dt2-evidence-answer]')
        return q?.checkVisibility() && q.textContent.includes(ev.question)
          && a?.checkVisibility() && a.textContent === ev.answer.text
      })
    }, sel, c.evidence)
    if (!ok) failures.push(c.id)
    await sampleBoard(page, samples)
    await target(page, sel + ' > summary', signal)
  }
  // 取同一页上相邻的两张，优先选有原话的卡片。
  const chosen = ids.filter(id => candidates.find(c => c.id === id)?.evidence.length)
  for (const id of [...new Set([...chosen, ...ids])].slice(0, 2)) {
    await target(page, `${groups} details[data-dt2-concept="${id}"] > summary`, signal)
  }
  if (ids.length) await shot('04-result-open.png')
  return { status: failures.length ? 'failed' : 'passed', count: ids.length, failures }
}
