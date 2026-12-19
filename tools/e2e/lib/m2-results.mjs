// 工具抛出的 BlueprintValidationError 经宿主变成带字段路径的文本，HTTP 才会返回 issues。
export function blueprintIssue(text) {
  if (/Teach prerequisite .* in an earlier lesson than /.test(text)) return 'prerequisite-order'
  if (/^(?:Error: )?(?:modules|changeNote|expectedRev|basedOnRev|<root>)(?:\[|\.|:)/.test(text)) return 'validation'
  return null
}

export function checkRepair(attempts, edges, fallback, turn, mode) {
  const failures = []
  if (mode === 'real') {
    // 真模型一次写对是好事：只要求首版写入，照实记下首版前被拒几次；落到程序骨架记为提醒。
    const first = attempts.findIndex(a => a.saved?.rev === 1)
    if (first < 0) failures.push('未观察到首版大纲写入')
    const rejectedBeforeFirst = first < 0 ? 0 : attempts.slice(0, first)
      .filter(a => ['validation', 'prerequisite-order'].includes(a.issue)).length
    const firstAuthor = first < 0 ? null : attempts[first].saved.author
    const status = failures.length ? 'failed' : firstAuthor === 'fallback' ? 'warning' : 'passed'
    return { status, failures, rejectedBeforeFirst, firstAuthor, attempts }
  }
  const count = fallback ? 3 : 2
  const author = fallback ? 'fallback' : 'tutor'
  if (attempts.length !== count) failures.push(`期望 ${count} 次起草，实际 ${attempts.length} 次`)
  for (const [i, attempt] of attempts.entries()) {
    const { concepts, expectedRev, issue, saved } = attempt
    if (attempt.turn !== turn || expectedRev !== 0) failures.push(`第 ${i + 1} 次未在诊断结束回合以 expectedRev=0 起草`)
    if (i < count - 1 && issue !== 'prerequisite-order') failures.push(`第 ${i + 1} 次未收到前置顺序校验错误`)
    // 第三次失败直接返回骨架成功，另从调用参数核实确实还有倒序。
    if (fallback || i < count - 1) {
      const first = id => concepts.findIndex(ids => ids.includes(id))
      if (!edges.some(({ from, to }) => first(to) >= 0 && first(from) > first(to))) {
        failures.push(`第 ${i + 1} 次未观察到前置课倒序`)
      }
    }
    if (i === count - 1 && (saved?.rev !== 1 || saved.author !== author)) {
      failures.push(`第 ${count} 次未写入 ${author} 首版`)
    }
  }
  return { status: failures.length ? 'failed' : 'passed', failures, attempts }
}
