const unseen = () => ({ status: 'unobserved' })
const checked = (failures) => ({ status: failures.length ? 'failed' : 'passed', failures })
export const statusNames = {
  shown: '会', partial: '部分会', gap: '还不会', misconception: '有误解', claimed: '只有自述', unprobed: '还没问',
}
export const kindNames = { explain: '解释', apply: '应用', predict: '预测', compare: '对比', choice: '选择', 'self-rate': '自评' }
export const verdictNames = { solid: '会', partial: '部分会', gap: '还不会', misconception: '有误解', skipped: '跳过', claimed: '只有自述' }
const viaName = via => via === 'card' ? '卡片' : via === 'host-question' ? '宿主提问框' : '对话'

export const diagnosisDone = view => ['ready-for-blueprint', 'blueprint-draft', 'confirmed'].includes(view?.phase)

export function checks(view, sent, messages, samples, details, hostQuestions = [], endReason = null) {
  const done = diagnosisDone(view)
  const probes = [...(view?.probes ?? [])].sort((a, b) => a.seq - b.seq)
  const overlaps = []
  const repeats = []
  for (const [i, probe] of probes.entries()) {
    // 回合之间即使没采到中间状态，题目的出题/作答时间仍能重建未答的区间。
    const next = probes[i + 1]
    if (next && (!probe.answer || Date.parse(probe.answer.at) > Date.parse(next.askedAt))) {
      overlaps.push([probe.seq, next.seq])
    }
    if (messages.some(m => m.time >= Date.parse(probe.askedAt)
      && (!probe.answer || m.time <= Date.parse(probe.answer.at)) && m.text.includes(probe.question))) repeats.push(probe.seq)
  }
  const answers = sent.filter(x => x.probeId)
  const bad = new Set()
  function compare(id, answer) {
    const original = answers.find(x => x.probeId === id)
    if (!original || original.text !== answer?.text || original.via !== answer?.via) bad.add(id)
  }
  for (const p of probes) if (p.answer) compare(p.id, p.answer)
  const evidence = (view?.concepts ?? []).flatMap(c => c.evidence)
  for (const e of evidence) compare(e.id, e.answer)
  for (const a of answers) {
    const p = probes.find(p => p.id === a.probeId)
    if (!p?.answer || (done && !evidence.some(e => e.id === a.probeId))) bad.add(a.probeId)
  }
  const hostQuestionTexts = hostQuestions.flatMap(entry => {
    const qs = (entry.questions ?? []).map(q => q.question || q.header).filter(Boolean)
    return qs.length ? qs : ['ask_user_question']
  })
  const completedStatus = done ? 'passed' : endReason === 'max-turns' ? 'stopped' : 'failed'
  return {
    completed: {
      status: completedStatus,
      phase: view?.phase ?? null,
      ...(completedStatus === 'stopped' ? { reason: 'max-turns' } : {}),
    },
    onePending: probes.length ? checked(overlaps) : unseen(),
    repeatedQuestion: probes.length && messages.length ? { status: repeats.length ? 'warning' : 'passed', probes: repeats } : unseen(),
    exactQuotes: answers.length || evidence.length ? checked([...bad]) : unseen(),
    noPercent: samples.count ? { status: samples.percent ? 'failed' : 'passed', samples: samples.count } : unseen(),
    expandable: details ?? unseen(),
    noProtocolLeak: messages.length ? checked(messages.filter(m => m.text.includes('DIAGNOSTIC TUTOR PROTOCOL')).map(m => m.turn)) : unseen(),
    noHostQuestion: {
      status: hostQuestions.length ? 'failed' : 'passed',
      count: hostQuestions.length,
      questions: hostQuestionTexts,
    },
  }
}

export function transcript(persona, report, view, sent, messages, hostQuestions = []) {
  const lines = [`# ${persona.name}的诊断记录`, '', persona.goal, '', `背景自述　${persona.background}`,
    '', `实际知识　${persona.knowledge}`, '', `说话风格　${persona.style}`, '', '## 对话与判定', '']
  const timeline = []
  function add(time, body) { timeline.push({ time, body }) }
  const labels = new Map(view?.concepts.map(c => [c.id, c.label]))
  const names = ids => ids.map(id => labels.get(id) ?? id).join('、')
  for (const p of view?.probes ?? []) {
    const options = p.options?.map((opt, i) => `${i + 1}. ${opt}`).join('\n')
    add(Date.parse(p.askedAt), `### 第 ${p.seq} 题 · ${kindNames[p.kind]} · ${names(p.conceptIds)}\n\n${p.question}${options ? '\n\n' + options : ''}`)
    if (p.judgment) {
      const j = p.judgment
      add(Date.parse(j.at), `**导师判定（第 ${p.seq} 题）**　${verdictNames[j.verdict]}\n\n理由　${j.reason}${j.misconception ? '\n\n误解　' + j.misconception : ''}`)
    }
  }
  for (const hq of hostQuestions) {
    const body = (hq.questions ?? []).map((q, i) => {
      const opts = q.options?.map((opt, j) => `${j + 1}. ${opt.label}${opt.description ? `（${opt.description}）` : ''}`).join('\n')
      return `${hq.questions.length > 1 ? `${i + 1}. ` : ''}${q.header ? `【${q.header}】` : ''}${q.question}${opts ? '\n' + opts : ''}`
    }).join('\n\n')
    add(hq.time, `**导师（宿主提问框）**\n\n${body || 'ask_user_question'}`)
  }
  for (const s of sent) {
    const seq = view?.probes.find(p => p.id === s.probeId)?.seq
    add(s.time, `**学习者（${viaName(s.via)}${seq ? '，第 ' + seq + ' 题' : ''}）**\n\n${s.text}`)
  }
  for (const m of messages) add(m.time, `**导师**\n\n${m.text}`)
  for (const entry of timeline.sort((a, b) => a.time - b.time)) lines.push(entry.body, '')
  lines.push('## 导师最后的总结', '')
  const lastJudgment = Math.max(0, ...(view?.probes ?? []).filter(p => p.judgment).map(p => Date.parse(p.judgment.at)))
  const summary = report.completed
    ? messages.filter(m => m.turn === report.diagnosisTurn && m.time >= lastJudgment) : []
  lines.push(summary.map(m => m.text).join('\n\n') || '未观察到结束诊断后的导师正文。', '',
    '## 最终知识点', '', `结束原因　${report.endReason}`, '')
  if (!view) lines.push('未取得白板状态。')
  else {
    const concepts = view.concepts.filter(c => !c.archived)
    for (const [status, label] of Object.entries(statusNames)) {
      lines.push(`- ${label}　${names(concepts.filter(c => c.status === status).map(c => c.id)) || '无'}`)
    }
    lines.push('', '### 暂不测', '')
    const blocked = concepts.filter(c => c.blockedBy?.length)
    lines.push(...(blocked.length ? blocked.map(c => `- ${c.label}　需要先掌握${names(c.blockedBy)}。`) : ['无']))
  }
  lines.push('', '## 学习路线', '')
  if (!view?.blueprint) lines.push('未观察到路线版本。')
  else for (const version of view.blueprint.versions) {
    lines.push(`- v${version.rev} · ${version.author} · ${version.lessonCount} 课 · ${version.changeNote || '无修改说明'}`)
  }
  return lines.join('\n') + '\n'
}
