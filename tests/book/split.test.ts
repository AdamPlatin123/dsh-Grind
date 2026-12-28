/** 往年卷子：照题号把题一道道认出来，按考点数次数。全是纯函数，不用起宿主。真的 PDF 在 `tools/e2e/exam-walk.mjs` 里。 */
import { describe, expect, it } from 'vitest'

import { looseOf, paperName, pilesOf, questionName, questionNo } from '../../src/model/book/exam.js'
import type { CourseExam, FoundPaper } from '../../src/model/book/exam.js'
import { leftOver, moved, sorted, sortIssues } from '../../src/model/book/sort.js'
import { inkBoxesOfPng } from '../../src/host/book/ink-boxes.js'
import { pngFile } from '../../src/host/book/png.js'
import { headerBottomOf, splitExam } from '../../src/model/book/split.js'
import type { BookPage } from '../../src/model/book/types.js'
import { P2022, P2023, TOPICS } from './papers.js'
import { line, PAGES, sheet } from './shelf.js'

const rows = (...list: string[]): BookPage => sheet(...list.map((text, i) => line(0.05 + i * 0.04, text)))
const nos = (pages: readonly BookPage[], name = '期末试卷.pdf'): string[][] => splitExam([...pages], name)!.papers.map(({ questions }) => questions.map(({ no }) => no))
const exam = (): CourseExam => {
  const papers = [splitExam(P2022, '热学 2022 期末.pdf')!, splitExam(P2023, '热学 2023 期末.pdf')!].map(({ papers: [paper] }) => paper as FoundPaper)
  return {
    files: [],
    papers: papers.map(({ from, to, questions }, i) => ({ key: 'ab'[i]!, book: `b000000000${i}`, name: `热学 202${i + 2} 期末`, from, to, questions: questions.map((one, n) => ({ id: `${'ab'[i]}${n + 1}`, ...one })) })),
  }
}

describe('认题', () => {
  it('一道题一块，记得在第几张、几分；大题的标题和选项不算题', () => {
    const [paper] = splitExam(P2022, '热学 2022 期末.pdf')!.papers
    expect(paper!.questions.map(({ no, marks }) => [no, marks])).toEqual([['1', 5], ['2', 5], ['3', 5], ['4', 12], ['5', 8]])
    expect(paper!.questions.map(({ at }) => at[0])).toEqual([1, 1, 1, 2, 2])
    expect(paper!.questions[0]!.start).toContain('一杯咖啡')
    expect(paper!.questions[0]!.start).not.toContain('铁勺')
  })

  it('剪的那一块：从自己的题号到下一题之前，不带上别的题', () => {
    const [first, second, third] = splitExam(P2022, '试卷.pdf')!.papers[0]!.questions
    const [own] = first!.cuts
    expect(own!.y).toBeLessThanOrEqual(0.2)
    expect(own!.y + own!.h).toBeLessThanOrEqual(second!.cuts[0]!.y + 0.001)
    // 一页最后一题下面可能有图，量到哪为止由画出来的图说了算
    expect(third!.cuts[0]!.low).toBeGreaterThan(0.5)
  })

  it('每个大题重新编号：题号前面带上是第几大题', () => {
    expect(nos([rows('期末考试试卷', '一、选择题（每题 5 分）', '1．第一问说的是什么？', '2．第二问说的是什么？', '二、简答题（每题 10 分）', '1．说说为什么会这样。', '2．说说后来怎么样了。')])[0]).toEqual(['一、1', '一、2', '二、1', '二、2'])
  })

  it('整个大题就是一道题的，也算一道', () => {
    const [list] = nos([rows('期末考试试卷', '一、（15 分）一杯水从 80 ℃ 凉到 50 ℃，说说它怎么变。', '房间是 20 ℃。', '二、（20 分）画出温度变化的曲线。', '横着是时间，竖着是温度。', '三、（15 分）说说半透膜两边的水往哪边走。')])
    expect(list).toEqual(['一', '二', '三'])
  })

  it('英文卷子', () => {
    expect(nos([rows('Final Examination', 'Time allowed: 2 hours', 'Question 1 (10 marks)', 'Why does coffee cool fast at first?', 'Question 2 (15 marks)', 'Explain what a membrane does.')], 'physics final exam.pdf')[0]).toEqual(['1', '2'])
  })

  it('后面附的参考答案不当成题', () => {
    expect(nos([P2023[0]!, rows('参考答案', '1．等五分钟再加更热。', '2．铁传热快。', '3．水往浓的那边走。')])[0]).toHaveLength(3)
  })

  it('课本不当成卷子；没认出题号就是一道都没有，不乱编', () => {
    expect(splitExam(PAGES, '热学小课本.pdf')!.likely).toBe(false)
    expect(splitExam(P2022, '热学 2022 期末.pdf')!.likely).toBe(true)
    expect(nos([rows('随便写的一页', '今天天气不错，我们去散步。', '路上看见一只猫。')]).flat()).toEqual([])
  })

  it('导师指出漏了一题：从那一行切开，别的题不动', () => {
    const own = splitExam(P2022, '试卷.pdf', [[2, 2]])!.papers[0]!.questions
    expect(own).toHaveLength(6)
    expect(own.find(({ at }) => at.join() === '2,2')!.start).toContain('写在下面')
  })

  it('顶部同行页眉整行消除，少行双栏页仍拆栏，断档后带分值小题不丢', () => {
    const header = (dept: string, pageNo: number): BookPage['lines'] => [
      { y: 0.091, h: 0.022, runs: [[0.06, 0.25, dept]] },
      { y: 0.091, h: 0.022, runs: [[0.51, 0.08, '学号']] },
      { y: 0.091, h: 0.022, runs: [[0.81, 0.12, `共 3 页 第 ${pageNo} 页`]] },
    ]
    const p1: BookPage = {
      w: 842, h: 595,
      lines: [
        ...header('示例学部', 1),
        { y: 0.15, h: 0.02, runs: [[0.06, 0.22, '一、Basic Problems（10 分）']] },
        { y: 0.20, h: 0.02, runs: [[0.08, 0.35, '1. (5 分) First question line']] },
        { y: 0.26, h: 0.02, runs: [[0.08, 0.35, 'More text in left column']] },
        { y: 0.32, h: 0.02, runs: [[0.08, 0.35, 'Third line in left column']] },
        { y: 0.38, h: 0.02, runs: [[0.08, 0.35, 'Fourth line in left column']] },
        { y: 0.15, h: 0.02, runs: [[0.53, 0.35, '2. (5 分) Second question in right column']] },
        { y: 0.22, h: 0.02, runs: [[0.54, 0.08, 'a -> b']] },
      ],
    }
    const p2: BookPage = {
      w: 842, h: 595,
      lines: [
        ...header('另一学院', 2),
        { y: 0.15, h: 0.02, runs: [[0.08, 0.30, '3. (10 分) Left diagram question']] },
        { y: 0.15, h: 0.02, runs: [[0.52, 0.30, '4. (10 分) Right diagram question']] },
      ],
    }
    const p3: BookPage = {
      w: 842, h: 595,
      lines: [
        ...header('另一学院', 3),
        { y: 0.15, h: 0.02, runs: [[0.06, 0.25, '二、证明（10 分）']] },
        { y: 0.20, h: 0.02, runs: [[0.08, 0.35, '6. (10 分) Marked question after gap']] },
      ],
    }
    const pages = [p1, p2, p3]
    expect(headerBottomOf(pages, 0)).toBeGreaterThan(0.11)
    const [paper] = splitExam(pages, '2026 期末试卷.pdf').papers
    expect(paper!.questions.map(({ no, at }) => [no, at[0]])).toEqual([['1', 1], ['2', 1], ['3', 2], ['4', 2], ['6', 3]])
    expect(paper!.questions[1]!.cuts[0]!.x).toBeGreaterThan(0.5)
  })

  it('正文中的 example 与数字串不误拆新卷，后文小列表不切断主链', () => {
    const page1 = rows(
      '1. First problem statement',
      '2. Second problem statement',
      '3. Third problem statement',
      '4. Fourth problem statement',
      '5. Fifth problem statement',
      '6. Sixth problem statement',
    )
    const page2 = rows(
      'For example, on input 2212011, it outputs 10.',
      '1. first field of definition',
      '2. second field of definition',
      '3. third field of definition',
      '4. fourth field of definition',
      '5. fifth field of definition',
      '7. Seventh problem statement',
      '8. Eighth problem statement',
    )
    const res = splitExam([page1, page2], 'homework.pdf')
    expect(res.papers).toHaveLength(1)
    expect(res.papers[0]!.questions.map(({ no }) => no)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8'])
  })

  it('inkBoxesOfPng 提取非白图块并忽略贯穿外框；inkPages 合并本栏配图与跨页顶部截图', () => {
    const w = 200
    const h = 200
    const data = new Uint8Array(w * h).fill(255)
    // 细外框（将被过滤）
    for (let x = 10; x < 190; x += 1) { data[10 * w + x] = 0; data[190 * w + x] = 0 }
    for (let y = 10; y < 190; y += 1) { data[y * w + 10] = 0; data[y * w + 190] = 0 }
    // 一块配图矩形
    for (let y = 60; y < 120; y += 1) for (let x = 40; x < 140; x += 1) data[y * w + x] = 0
    const boxes = inkBoxesOfPng(pngFile(w, h, 1, data))
    expect(boxes.length).toBe(1)
    expect(boxes[0]![1]).toBeGreaterThanOrEqual(0.29)
    expect(boxes[0]![3]).toBeLessThanOrEqual(0.62)

    const p1 = sheet(
      { y: 0.10, h: 0.025, runs: [[0.10, 0.40, '1. Question with diagram below']] },
      { y: 0.70, h: 0.025, runs: [[0.10, 0.40, '2. Question whose image spills']] },
    )
    const p2 = sheet(
      { y: 0.65, h: 0.025, runs: [[0.10, 0.40, '3. Next question after spilled image']] },
    )
    const [paper] = splitExam([p1, p2], '题目.pdf', [], [[[0.10, 0.15, 0.80, 0.50]], [[0.15, 0.05, 0.85, 0.55]]]).papers
    expect(paper!.questions[0]!.cuts).toEqual([{ page: 1, x: 0.1, y: 0.1, w: 0.7, h: 0.4 }])
    expect(paper!.questions[1]!.cuts).toEqual([
      { page: 1, x: 0.1, y: 0.7, w: 0.4, h: 0.025 },
      { page: 2, x: 0.15, y: 0.05, w: 0.7, h: 0.5 },
    ])
  })
})

describe('数次数', () => {
  it('考得多的在前面；几道题、几张卷子、几分，都是数出来的', () => {
    const own = { ...exam(), topics: [...TOPICS].reverse().map((topic, i) => ({ id: `t${i + 1}`, ...topic })) }
    expect(pilesOf(own).map(({ topic, times, papers, marks }) => [topic.name, times, papers.join(''), marks])).toEqual([['热怎么跑', 3, 'ab', 23], ['变凉有多快', 3, 'ab', 27], ['水往哪边走', 2, 'ab', 15]])
    expect(looseOf(own)).toEqual([])
  })

  it('漏了的、编错的、一题放三摞的、分得太碎的，都说清楚是哪几题', () => {
    const say = (topics: { name: string; questions: string[] }[], aside?: string[]): string => sortIssues(exam(), { topics, ...(aside ? { aside } : {}) }).join('\n')
    expect(say(TOPICS)).toBe('')
    expect(say(TOPICS.slice(0, 2))).toContain('not sorted yet: a3, b3')
    expect(say([...TOPICS, { name: '别的', questions: ['a99'] }])).toContain('no such questions: a99')
    expect(say(TOPICS.map((one) => ({ ...one, questions: [...new Set([...one.questions, 'a1'])] })))).toContain('one or two topics it really tests: a1')
    expect(say(exam().papers.flatMap(({ questions }) => questions).map(({ id }) => ({ name: id, questions: [id] })))).toContain('too fine')
    expect(say([{ name: '全部', questions: ['a1', 'a2'] }], ['a3', 'a4', 'a5', 'b1', 'b2', 'b3'])).toContain('by mistake')
  })

  it('实在分不好：对得上的放好，漏下的留在外面，不替导师编', () => {
    const done = sorted(exam(), { topics: [{ name: '变凉', questions: ['a1', 'a1', 'zz9'] }], aside: ['a2'] })
    expect(done.topics).toEqual([{ id: 't1', name: '变凉', questions: ['a1'] }])
    expect(leftOver(done)).toEqual(['a3', 'a4', 'a5', 'b1', 'b2', 'b3'])
  })

  it('学习者换一摞，次数跟着变；说不是题的，拿出去', () => {
    const own = sorted(exam(), { topics: TOPICS })
    const next = moved(own, 'a5', 't2', 't1')!
    expect(pilesOf(next).map(({ topic: { id }, times }) => [id, times])).toEqual([['t1', 4], ['t2', 2], ['t3', 2]])
    const out = moved(next, 'a5', 't1', undefined)!
    expect(out.aside).toEqual(['a5'])
    expect(pilesOf(out)[0]!.times).toBe(3)
    expect(moved(out, 'a5', undefined, 't2')!.aside).toEqual([])
    expect(moved(own, 'zz1', undefined, 't1')).toBeUndefined()
    expect(moved(own, 'a1', 't1', 't9')).toBeUndefined()
  })
})

describe('怎么叫', () => {
  it('每张年份都不一样就说年份；题号照卷子上印的说', () => {
    expect(questionName(exam(), 'b2')).toBe('2023 年第 2 题')
    expect(questionName(exam(), 'b2', 'en')).toBe('2023 Q2')
    const { papers } = exam()
    expect(paperName({ papers: papers.map((one) => ({ ...one, name: '模拟卷' })) }, { key: 'a', name: '模拟卷' })).toBe('模拟卷')
    expect([questionNo('a3', '二、3'), questionNo('a3', '三'), questionNo('a3', ''), questionNo('a3', 'B 2'), questionNo('a3', 'B 2', 'en')]).toEqual(['第二大题第 3 题', '第三大题', '第 3 题', '第 B 大题第 2 题', 'B, Q2'])
  })
})
