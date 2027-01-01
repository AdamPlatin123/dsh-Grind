/** 主页排课前看看手里有没有可以直接用来判断重点的资料。纯函数，前后端都能用。 */
export type MaterialGap = 'syllabus' | 'exam' | 'book'
export interface MaterialInHand {
  readonly name: string
  readonly exam?: boolean | undefined
  readonly article?: boolean | undefined
}

const syllabusName = /考纲|大纲|考试范围|考试说明|培养方案|课程大纲|syllabus|course outline|exam (?:scope|syllabus)/i

/** 程序只按文件名和角色认“有没有”，不判断内容质量；没上传或认不出来时会提醒用户核对。 */
export function materialGaps(materials: readonly MaterialInHand[]): MaterialGap[] {
  const exams = materials.filter(({ exam }) => exam)
  const others = materials.filter(({ exam }) => !exam)
  const syllabus = others.filter(({ name }) => syllabusName.test(name))
  const book = others.some(({ article }) => !article)
  return [
    ...(syllabus.length === 0 ? ['syllabus' as const] : []),
    ...(exams.length === 0 ? ['exam' as const] : []),
    ...(book ? [] : ['book' as const]),
  ]
}
