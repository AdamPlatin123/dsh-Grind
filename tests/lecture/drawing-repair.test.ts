import { expect, it } from 'vitest'
import { drawingIssue, drawingNudge } from '../../src/host/lecture/nudge.js'
import { LocalDrafts } from '../../src/host/lecture/rejected.js'
import { issueLines } from '../../src/model/lecture/check.js'
import type { LectureView, Step } from '../../src/model/lecture/types.js'
import { undrawnMaterial } from '../../src/model/lecture/undrawn.js'

it('数学求和不催数据库分组图，SQL 里真正的 SUM 仍能匹配', () => {
  const find = (tex: string, topic: string) => undrawnMaterial({
    kind: 'lesson', title: '先算总和', topic, onBoard: new Map(), steps: [
      { say: '先拆开。', do: { type: 'derive', id: 'a', lines: [{ tex }] } },
      { say: '改一次中心。', do: { type: 'derive', id: 'b', lines: [{ tex }] } },
      { say: '核对两次结果。' },
    ],
  })
  expect(find('\\sum (x_i-27)^2','样本标准差，为什么要算 $\\sum(x_i-27)^2$？')).toBeUndefined()
  expect(find('SUM(price)', 'SQL 分组统计')?.material.name).toBe('group-rows')
})

it('先核对每个观测值减谁，讲到抽样分布时才需要检验图，空表不顶替', () => {
  const check = (at: Step['do'], end = '为什么不是减去标称值？') => undrawnMaterial({
    kind: 'lesson', title: '先找中心', topic: '单样本 t 检验应该减哪个数？', onBoard: new Map(),
    steps: [{ say: '样本标准差先要算偏差。', do: { type: 'write', id: 'given', text: '题设　双侧 5%' } }, { say: '核对每个差。', do: at! },
      { say: end, do: { type: 'ask', question: end } }],
  })
  const data = { type:'table' as const, id:'readings', rows:[['温度','减 8'],['7','−1'],['9','1']] }
  expect(check(data)).toBeUndefined()
  expect(check({ type:'derive', id:'sum', lines:[{ tex:'\\sum(x_i-8)^2=2' }] })).toBeUndefined()
  expect(check({ type:'write', id:'sum', text:'$\\sum(x_i-8)^2=2$' })).toBeUndefined()
  expect(check({ ...data, rows:[['温度','减 8'],['7','?'],['9','?']] })?.material.name).toBe('sample-vs-claim')
  expect(check(data, '这次落在拒绝域里吗？')?.material.name).toBe('sample-vs-claim')
  expect(check(data, '双侧各取多少？')?.material.name).toBe('sample-vs-claim')
})

it('追问改读数后，第一次说过线不能只给两栏数字。旧条件、已有图和只要文字分别处理', () => {
  const sample = { type:'chalk' as const, id:'dist', domain:'kit' as const, parts:[{ id:'m', kind:'use', of:'sample-vs-claim' }] }
  const claim: Step = { say:'新的 t 为 1.7，没到临界值 2.2。' }
  const update: Step = { say:'改样本标准差。',do:{type:'revise',target:'dist',set:[{id:'m',sd:9}]} }
  const ask = (steps: Step[], question='标准差改成 9', old=false, topic='单样本 t 检验') =>
    drawingNudge()('demo',{kind:'answer',title:'判断',steps,question,onBoard:old ? new Map([['dist',sample]]) : new Map()},'',[topic]).undrawn
  expect(ask([claim, {say:'后来才画。',do:sample}])).toMatch(/^step 1 /)
  expect(ask([claim], '这个结论是什么意思？', true)).toBeUndefined()
  expect(ask([claim], '标准差改成 9', true)).toMatch(/^step 1 /)
  expect(ask([update, claim], '标准差改成 9', true)).toBeUndefined()
  expect(ask([{...claim, do:sample}])).toBeUndefined()
  expect(ask([claim], '只要文字，不要画图')).toBeUndefined()
  expect(ask([claim], '这回换成配对检验')).toBeUndefined()
  expect(ask([claim], '只是改个参数', false, '控制器的临界值')).toBeUndefined()
  expect(ask([{say:'6 个数的平均数是 15。'}])).toBeUndefined()
})

it('错误选项提到的东西不算老师又讲了一遍，题干真在讲时仍提醒', () => {
  const found = (question: string) => {
    const steps: Step[] = [
      { say: '先说一句极点位置，再看第一列。' },
      { say: '把两行相乘的结果相减。' },
      { say: '轮到你了。', do: { type: 'ask', question, options: ['只看极点位置', '检查首列的符号'] } },
    ]
    return undrawnMaterial({ kind: 'lesson', title: '核对计算', onBoard: new Map(), steps })
  }
  expect(found('下一步检查什么？')).toBeUndefined()
  expect(found('极点位置改变后，响应会怎样？')?.step).toBe(1)
})

it('结构本身是表时允许当步列出真数据，错表、空表、晚到的表和只列数的电路仍要补画', () => {
  const found = (title: string, label: string, rows: string[][], at = 0) => {
    const steps: Step[] = [0, 1, 2].map(i => ({ say: title }))
    steps[at]!.do = { type: 'table', id: 't', label, rows }
    return undrawnMaterial({ kind: 'lesson', title, onBoard: new Map(), steps })
  }
  const rows = [['幂次', '首列', '次列'], ['s²', '2', '4'], ['s¹', '0', '0']]
  expect(found('排劳斯表', '劳斯表', rows)).toBeUndefined()
  expect(found('真值表', '真值表', [['p', '¬p'], ['T', 'F'], ['F', 'T']])).toBeUndefined()
  expect(found('排劳斯表', '测量值', rows)?.step).toBe(1)
  expect(found('排劳斯表', '劳斯表', [['幂次', '首列'], ['s²', ''], ['s¹', '']])?.step).toBe(1)
  const late = found('排劳斯表', '劳斯表', rows, 1)!
  expect(late.step).toBe(1)
  expect(late.message).toContain('only appears later')
  expect(drawingIssue(late.message, 3).step).toBe(1)
  expect(found('戴维南等效电路', '戴维南等效电路', [['支路', '电压'], ['B', '2'], ['C', '3']])?.step).toBe(1)
})

it('画面和讲法同时要修，退回编号包含两步，正常的中间一步原样保留', () => {
  const drafts = new LocalDrafts(), tutor = {}
  const view = () => ({ lecture: { sessionId: 'lesson' }, segments: [] } as unknown as LectureView)
  const raw = { kind: 'lesson', title: '分流', steps: [{ say: '起点' }, { say: '保留' }, { say: '终点' }] }
  const issues = [drawingIssue('step 1 speaks of how a circuit is connected', 3), { step: 3, message: 'explain the unit' }]
  const error = new Error('rejected, nothing was shown to the learner.\n' + issueLines(issues))
  expect(String(drafts.remember(tutor, raw, view, error, 0))).toContain('repair:"d1:1,3"')
  const steps = [{ say: '分叉前' }, { say: '汇合后' }]
  const fixed = drafts.read(tutor, { ...raw, repair: 'd1:1,3', steps }, view)
  expect(fixed.args).toMatchObject({ steps: [steps[0], raw.steps[1], steps[1]] })
  expect(drawingIssue('the topic mentions step 2', 3).step).toBe(0)
  expect(drawingIssue('step 5 is out of range', 3).step).toBe(0)
})

it('表题写原式也能当步认出边讲边填的表，不能用后面才出现的数据或另一张表顶替', () => {
  const check = (target: string, a: string, b: string) => undrawnMaterial({
    kind: 'lesson', onBoard: new Map(), title: '构造劳斯表', steps: [
      { say: '把劳斯表头两行排好。', do: { type: 'table', id: 'work', label: '闭环特征方程', rows: [
        ['幂', '首项', '第二项'], ['s³', a, b], ['s²', '2', '3'], ['s¹', '……', ''],
      ] } },
      { say: '相乘再相减。', do: { type: 'fill', target, row: 3, values: ['s¹', '0', '0'] } },
      { say: '这一行全是零。' },
    ],
  })
  expect(check('work', '1', '1.5')).toBeUndefined()
  expect(check('other', '1', '1.5')?.step).toBe(1)
  expect(check('work', '……', '…')?.step).toBe(1)
})

it('零行超过专用素材的范围，普通表已摆出连续两行系数时不再打回；缺数就告诉老师补表', () => {
  const issue = (power:string, value:string) => undrawnMaterial({
    kind:'lesson',onBoard:new Map(),title:'第三行消失了',topic:'为什么劳斯表整行全为 0？',steps:[
      {say:'先把原式的前两行排出来。',do:{type:'table',id:'t',rows:[
        ['阶次','左列','右列'],['$s^{3}$','2','$-6$'],[power,'3',value],['s','',''],
      ]}},
      {say:'第一列算出零。',do:{type:'fill',target:'t',row:3,col:2,values:['0','0']}},
      {say:'看上一行。'},
    ],
  })
  expect(issue('s²','−9')).toBeUndefined()
  expect(issue('s¹','−9')?.message).toContain('native table')
  expect(issue('s²','…')?.message).toContain('native table')
})
