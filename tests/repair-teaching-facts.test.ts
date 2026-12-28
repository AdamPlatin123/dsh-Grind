/** U01、U03。不可因其他退回或无关上下文跳过确定计算。 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { wrongQuiz, wrongWork } from '../src/model/lecture/worked.js'
import { wrongLines } from '../src/model/sums/check.js'
import type { Step } from '../src/model/lecture/types.js'
import type { RecallView } from '../src/model/recall.js'
import { STUDY_PREFIX } from '../src/host/http-study.js'
import { COURSE_PREFIX } from '../src/host/course/http.js'
import { API_PREFIX } from '../src/host/lecture/http.js'
import { lessonKey } from '../src/model/course/types.js'
import { heard, planned, quiz, TEACH } from './course-flow.js'
import { PREPARED } from './lecture/lesson.js'

const good = '$3\\times4=12$'
const bad = '$3\\times4=11$'
const rows = { question: '三排，每排四个，一共几个？', options: ['7', '11', '12'], answer: '12', why: good, point: 1 }
const sheet = (lesson: string, why: string) => ({ lesson, questions: [{ ...rows, why }, quiz(lesson).questions[1]] })
const count = (why: string) => wrongQuiz([{ ...rows, why }]).length
const row = (text: string): Step => ({ say: '看这一行。', do: { type: 'write', id: 'w', text } })
const exercise = (text: string) => ({ ...TEACH, lesson: 'l1', steps: [row(text), { say: '把三个四连起来加。' }] })
afterEach(() => { vi.useRealTimers() })

describe('01-008　区分事实、示错和无法确定的算式', () => {
  it.each([bad, '没错，' + bad + '。', '没有错，' + bad, '矩阵有 ' + bad + ' 个位置。', bad + ' ms。', '3×4=11。', 'No mistake, ' + bad + '.', 'So 3×4=11 seconds.'])('拦住明确错式 #%#', why => {
    expect(count(why)).toBeGreaterThan(0)
  })
  it.each([good, '$1/3=0.33$', '$2x+1=7$', bad + ' 是错的。', '很多人会写 ' + bad + '，这是错的。', 'A common mistake is ' + bad + '.', '$3$ km 就是 $3=3000$ m', '在模 5 里 $3+4=2$。', '3×4=12。', 'x+3×4=11。', '1,200×5=6,000。', 'x + 3×4=11。', '2x + 4=10'])('保留正例或不确定条件 #%#', why => {
    expect(count(why)).toBe(0)
  })
  it('只划去一处，其他便签和推导理由仍要核算', () => {
    const snippet = '旧值九个。'
    expect(wrongWork([row(snippet + bad), { say: '只改旧值。', do: { type: 'cross', target: 'w', snippet } }])).not.toEqual([])
    expect(wrongWork([row(bad), { say: '划掉。', do: { type: 'cross', target: 'w' } }])).toEqual([])
    expect(wrongWork([row('错例：' + bad + '。另算 $4\\times4=15$。'), { say: '只改旧值。', do: { type: 'cross', target: 'w', snippet: bad } }])).not.toEqual([])
    expect(wrongWork([{ say: '列式。', do: { type: 'derive', id: 'd', lines: [{ tex:'3\\times4', why: bad }, { tex: '=12' }] } }])).not.toEqual([])
    expect(wrongQuiz([{ ...rows, question: '已知 ' + bad + '，还差多少？' }])).not.toEqual([])
    expect(wrongWork([], { words: [], learned: [bad] })).not.toEqual([])
    expect(wrongWork([], { words: [{ word: '总数', def: '计算', tex: '3*4=11' }], learned: [good] })).not.toEqual([])
    expect(wrongWork([], { words: [], learned: [good] })).toEqual([])
    expect(wrongQuiz([{ ...rows, question: '判断 ' + bad + ' 是否成立。', why: '不成立。' }])).toEqual([])
  })
  it('明确指定的整行操作核到符号和右端，保留普通方程与未知变换', () => {
    const check = (tex: string, why = '第二行减去第一行的两倍') => wrongLines([{tex:'2x+y+z=5'}, {tex:'4x-6y=-2'}, {tex, why}])
    expect(check('-8y-2z=-12')).toEqual([])
    expect(check('-8y+2z=-12')).not.toEqual([])
    expect(check('-8y-2z=8')).not.toEqual([])
    expect(check('-8y-2z=-12', 'R2 - 2R1')).toEqual([])
    expect(check('-8y+2z=-12', 'R2 - 2R1')).not.toEqual([])
    expect(check('-8y+2z=-12', '另列一式')).toEqual([])
    expect(check('-2-2\\times5=-12')).toEqual([])
    expect(check('-2-2\\times5=8')).not.toEqual([])
  })
})

describe('01-003、009、010　以明确结论校对键', () => {
  const speed = { question: '10 米用 4 秒。求平均速率，不取整。', options: ['2 m/s','2.5 m/s','3 m/s'], answer:'3 m/s', why:'用总路程除以总时间，$10/4=2.5$。', point:1 }
  it('唯一可确定的结论、字母键和多个中间量', () => {
    expect(wrongQuiz([speed])).not.toEqual([])
    expect(wrongQuiz([{ ...speed, question: 'Find the speed. Do not round.' }])).not.toEqual([])
    expect(wrongQuiz([{ ...rows, answer:'11' }])).not.toEqual([])
    expect(wrongQuiz([{ ...rows, answer:'B' }])).not.toEqual([])
    expect(wrongQuiz([{ ...rows, options:['$3+4$','$3\\times4$','$4-3$'], answer:'B', why:'相乘得到 $11$。' }])).not.toEqual([])
    expect(wrongQuiz([{ ...speed, answer:'2.5 m/s', why:'$6+4=10$ 米，$3+1=4$ 秒，$10/4=2.5$。' }])).toEqual([])
    expect(wrongQuiz([{ ...rows, why:'第一组加第二组得 $4+4=8$。加最后四个得到十二。' }])).toEqual([])
    expect(wrongQuiz([{ ...rows, question:'哪项不等于 3×4？', options:['11','12'], answer:'11' }])).toEqual([])
    expect(wrongQuiz([{ ...rows, options:['4','8','12'],why:'先算两组，$4+4=8$。还要加上最后一组。' }])).toEqual([])
  })
  it('不取整时 3 与 3.0 一致，允许合理近似', () => {
    for (const v of ['3','3.0','4']) expect(wrongQuiz([{ ...speed, why: '$10/4=' + v + '$。' }])).not.toEqual([])
    expect(wrongQuiz([{ ...speed, answer:'2.5 m/s' }])).toEqual([])
    expect(wrongQuiz([{ ...speed, question:'速度取整到个位',why:'四舍五入，$10/4=3$。' }])).toEqual([])
    expect(count('$1/100\\approx0.1$')).toBeGreaterThan(0)
    expect(count('$1/3\\approx0.33$')).toBe(0)
  })
  it('有明确赋值时先代入再判断，不把缺条件当作算错', () => {
    const q = { question:'x=3，第一组 2 个，第二组 x 个。列加法式。', options:['$2+x$','$2-x$','$2x$'], answer:'$2+x$', why:'相加得到 $5$。' }
    expect(wrongQuiz([q])).toEqual([])
    expect(wrongQuiz([{...q, why:'相加得到 $6$。'}])).not.toEqual([])
    expect(wrongQuiz([{...q, why:'$2+3=5$。'}])).toEqual([])
    expect(wrongQuiz([{...q, why:'$2+3=6$。'}])).not.toEqual([])
    expect(wrongQuiz([{...q, question:'列加法式。'}])).toEqual([])
  })
  it('故意错键不计学生错次，改正后可正确作答', async () => {
    const f = await planned()
    await heard(f, 'l1')
    const send = (answer: string) => f.use(f.a, 'course_quiz', { lesson: 'l1', questions:[{...speed,answer},rows] })
    for(let i=0; i<2; i++) await expect(send('3 m/s')).rejects.toThrow(/answer|result/)
    const before = (await f.post('/lesson',{lessonId:'l1'})).view.lessons[0]!
    expect(before.quiz).toBeUndefined()
    expect(before.marks[0]?.slips ?? []).toHaveLength(0)
    await send('2.5 m/s')
    const items = (await f.post('/lesson',{lessonId:'l1'})).view.lessons[0]!.quiz!.items
    const choice = items[0]!.options.indexOf('2.5 m/s')
    const {view} = await f.post('/quiz/answer',{lessonId:'l1',no:1,index:0,choice})
    expect(view.lessons[0]!.quiz!.items[0]).toMatchObject({right:choice,chosen:choice})
    expect(view.lessons[0]!.marks[0]?.slips ?? []).toHaveLength(0)
  })
})

describe('01-001　反复重交、跨节、其他退因以及小抄和回顾', () => {
  it('换课也不放行。只保存改好的解析，结果、小抄、次日回顾一致',async () => {
    vi.useFakeTimers({toFake:['Date']})
    vi.setSystemTime(new Date('2026-12-24T10:00'))
    const f = await planned()
    await heard(f,'l1')
    const send = (id:string,why:string) => f.use(f.a,'course_quiz',sheet(id,why))
    for(const id of ['l1','l3','l1']) await expect(send(id,bad)).rejects.toThrow(/question 1.*wrong/)
    await send('l1', good)
    const {view} = await f.post('/lesson',{lessonId:'l1'})
    const q = view.lessons[0]!.quiz!
    expect(q.no).toBe(1)
    for (const [index,opt] of ['7','4'].entries()) {
      const choice=q.items[index]!.options.indexOf(opt)
      const result=await f.post('/quiz/answer',{lessonId:'l1',no:1,index,choice})
      expect(result.view.lessons[0]!.quiz!.items[0]!.why).toBe(good)
    }
    const notes=(await f.call(COURSE_PREFIX+'/notes?sessionId=a')).body.markdown
    expect(notes).toContain(good)
    expect(notes).not.toContain(bad)
    vi.setSystemTime(new Date('2026-12-25T10:00'))
    const api=STUDY_PREFIX+'/recall'
    const card=((await f.call(api)).body as unknown as RecallView).cards.find(x=>x.question===rows.question)!
    expect(card).not.toHaveProperty('why')
    expect((await f.call(api,{id:card.id,choice:card.options.indexOf('12')})).body).toMatchObject({correct:true,why:good})
  })
  it('先因讲法退回，再换错式，重试次数不能让同一个错误落板',async () => {
    const f = await planned()
    await f.post('/lesson',{lessonId:'l1'})
    const send = (arg:unknown) => f.use(f.a,'whiteboard_teach',arg)
    await expect(send({...exercise(good),steps:[{...row(good),say:'显然这一步成立。'}]})).rejects.toThrow(/rejected/)
    for(let i=0;i<3;i++) await expect(send(exercise(bad))).rejects.toThrow(/wrong/)
    const path = API_PREFIX+'/state?sessionId='+lessonKey('a','l1')
    expect((await f.call(path)).body.view).toMatchObject({segments:[]})
    await expect(send(exercise(good))).resolves.toMatchObject({part:'s1'})
  })
  it('E07 先退缺演示，重交时才出现的错式也退',async () => {
    const f = await planned()
    await f.post('/lesson',{lessonId:'l1'})
    const send = (arg:unknown) => f.use(f.a,'whiteboard_teach',arg)
    await send({kind:'lesson',lesson:'l1',title:'在路上',covers:[1],card:{...PREPARED.card,see:[{what:'请求发完',with:'roundtrip'}]},steps:[
      {say:'每个比特都得先送上线路，才能向接收端传播。'.repeat(7),do:{type:'write',id:'net',text:'先发送'}},
      {say:'先核对第一比特的出发时刻，再沿链路寻找最后一比特。'.repeat(7)},
      {say:'同样的传播速度下，各个比特走完相同距离的时间相同。'.repeat(7)}]})
    // prepared() 默认替每段加卡。收尾必须沿用第一段的实际承诺。
    const end = (value:string) => ({...exercise(value), title:'收尾', card:undefined, wonder:undefined})
    await expect(send(end(good))).rejects.toThrow(/your card says/)
    await expect(send(end(bad))).rejects.toThrow(/wrong/)
    await expect(send(end(good))).resolves.toMatchObject({part:'s2'})
  })
})
