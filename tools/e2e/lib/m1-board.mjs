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
      if (click) el.click()
      return { text: el.textContent }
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

export async function startSession(page, persona, signal) {
  const step = (test, label, limit) => until(async () => !await closeNotice(page) && test(), label, signal, limit)
  const newSession = () => page.eval(() => {
    const button = [...document.querySelectorAll('button,[role="button"]')].find(el => {
      if (!el.getClientRects().length) return false
      const aria = (el.getAttribute('aria-label') || '').trim()
      const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim()
      return /^(New session|New chat|新建对话|新对话|新会话|新建会话)/i.test(aria)
        || /^(New session|New chat|新建对话|新对话|新会话|新建会话)/i.test(text)
    })
    button?.click()
    return Boolean(button)
  })
  await step(async () => await page.eval(() => Boolean(document.querySelector('[data-conversation-content]'))) && newSession(),
    '新建会话', 60000)
  // 新会话切换得慢时，点开的白板会被切走，所以没看到白板就隔几秒再点一次入口。
  // 宿主还没准备好时，「新会话」那一下可能没生效，白板会一直提示先新建对话，这时也隔几秒补点一次。
  let opened = 0
  const id = await step(async () => {
    const found = await page.eval((sel, goal, background) => {
      const root = document.querySelector(sel)
      if (!root) return null
      const form = root.querySelector('[data-dt2-form="intake"]')
      if (!form || !root.dataset.dt2Session) return false
      for (const [key, value] of Object.entries({ goal, background })) {
        const input = form.querySelector(`[data-dt2-input="${key}"]`)
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value)
        input.dispatchEvent(new Event('input', { bubbles: true }))
      }
      return root.dataset.dt2Session
    }, board, persona.goal, persona.background)
    if (found === null && Date.now() - opened > 3000) {
      const clicked = await page.eval(() => {
        if (!document.querySelector('[data-conversation-content][data-content-phase="hero"]')) return false
        const panel = [...document.querySelectorAll('button,[role="button"]')].find(el => {
          if (!el.getClientRects().length) return false
          return [el.getAttribute('aria-label'), el.title, el.textContent]
            .some(value => /Diagnostic Tutor|诊断导师/i.test(value || ''))
        })
        panel?.click()
        return Boolean(panel)
      })
      if (clicked) opened = Date.now()
    }
    if (!found && Date.now() - opened > 3000
      && await page.eval(() => Boolean(document.querySelector('[data-dt2-empty]')?.getClientRects().length))
      && await newSession()) opened = Date.now()
    return found
  }, '打开诊断白板并填写开始表单', 60000)
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error('会话 ID 无效')
  await step(() => hit(page, `${board} [data-dt2-session="${id}"] [data-dt2-action="start"], ${board}[data-dt2-session="${id}"] [data-dt2-action="start"]`, true),
    '点击开始诊断', 20000)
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
