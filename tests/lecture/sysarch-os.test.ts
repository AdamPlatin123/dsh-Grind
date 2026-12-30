import { describe, expect, it } from 'vitest'
import { bind } from '../../src/model/lecture/visual/bind-sysarch.js'
import { clock, clockAt } from '../../src/model/lecture/labs/sysarch-clock.js'
import { lockAt, lockPlan } from '../../src/model/lecture/labs/sysarch-lock.js'
import { examples } from '../../tools/lessons/labs/sysarch.js'

function settings(model: string, text: string, expected: Record<string,number>) {
  const b = bind(model,text)
  expect(b.status, text + ' / '+ JSON.stringify(b)).toBe('ready')
  const p=Object.fromEntries(b.params.map(({key,value})=>[key,value]))
  expect(p).toEqual(expected)
  return p
}
function status(model:string, texts:string[], wanted:'partial'|'none'|'conflict') {
  for (const text of texts) {
    const b=bind(model,text)
    expect(b.status,text+' / '+JSON.stringify(b)).toBe(wanted)
    if (wanted!=='partial') expect(b.params).toEqual([])
  }
}

const scenario=examples.clockpage!, [cnClock,enClock]=scenario.setup!
const ring='用基本 CLOCK，四个页框顺时针为 A、B、C、D。指针在 D，访问位 R=1101，脏位 D=0010。写 E，谁会被换出？'
const basic={reference:15,dirty:8,head:0,request:0,write:0}

describe('clockpage · the initial ring, both bit sets and one operation',()=>{
  it('binds natural questions and preserves the initial state after a spoken outcome',()=>{
    for (const i of [0,1] as const) {
      const question = scenario.setup![i]+' '+scenario.ask![i]
      const p = settings('clockpage',question,basic)
      expect(clockAt(p,clock.spec.duration(p))).toMatchObject({seen:'ABCDA',written:'A',victim:'A',r:8,d:0})
      settings('clockpage',question+'\n'+scenario.lecture[0]![i],basic)
    }
    settings('clockpage',cnClock+'图上显示 R=0000，D=0000。',basic)
  })
  it('keeps leading zeroes in D and follows the hand through the wrap before writing',()=>{
    for (const q of [ring,ring.replace('1101','1,1,0,1').replace('0010','0、0、1、0'),
      'Use CLOCK. Four frames A, B, C, D clockwise. Hand at D. R=1101, D=0010. Write page E.']) {
      const p=settings('clockpage',q,{reference:13,dirty:2,head:3,request:0,write:1})
      expect(clockAt(p,clock.spec.duration(p))).toMatchObject({seen:'DABC',victim:'C',written:'C',r:2,d:2})
    }
    const hit=settings('clockpage',ring.replace('写 E','写 C'),{reference:13,dirty:2,head:3,request:3,write:1})
    expect(clockAt(hit,1)).toMatchObject({event:'hit',hand:3,seen:'',r:15,d:2})
  })
  it('keeps the four controls and request code exact for generated starting states',()=>{
    for(const zh of [true,false]) for(let reference=0;reference<16;reference++)for(let request=0;request<5;request++) {
      const p={head:reference%4,reference,dirty:15-reference,request,write:request%2}
      settings('clockpage','CLOCK. '+clock.given!(p,zh),p)
    }
  })
  it('does not infer dirty bits from one dirty page, initial states from results, or an operation from a reference',()=>{
    status('clockpage',[cnClock.replace('只有 A 是脏页','A 是脏页'),cnClock.replace('访问位全是 1',''),
      cnClock.replace('指针指向 A',''),cnClock.replace('要读 E','要访问 E'),cnClock.replace('顺时针',''),
      cnClock.replace('用基本 CLOCK。',''),ring.replace('写 E','访问 E'),ring.replace('R=1101','R=1'),
      enClock.replace('Use basic CLOCK page replacement.',''),enClock.replace('and only A is dirty',''),enClock.replace('Read E','Access E'),enClock.replace('clockwise',''),
      ring.replace('访问位 R=1101，','')+'图上显示 R=1101。',ring.replace('脏位 D=0010','')+'清位后，D=0010。',
      cnClock.replace('只有 A 是脏页','')+'D=1000。',cnClock.replace('指针指向 A','')+'最后，指针在 B。'], 'partial')
    status('clockpage',['CLOCK 怎么清除访问位？','Four frames, five checks. Why?','图上显示 R = 0011。'],'none')
  })
  it('declines another policy, a changed assignment, a sequence or an impossible hit',()=>{
    status('clockpage',[enClock.replace('basic','enhanced'),cnClock.replace('顺时针','逆时针'),ring.replace('A、B、C、D','B、A、C、D'),
      ring.replace('A、B、C、D','A、B、C、D、E'),ring.replace('D=0010','D=0012'),ring.replace('R=1101','R=-1101'),ring.replace('指针在 D','指针在 E'),
      ring.replace('写 E','写 F'),ring.replace('写 E','写 C 缺页'),ring.replace('写 E','写 E 命中'),
      cnClock.replace('读 E','读 E 和 C'),cnClock+'再读 C。',enClock+' Write A.',cnClock+'指针指向 B。',ring+'R=1111。',ring+'D=0000。',
      ring.replace('访问位 R','位串按 DCBA 顺序，访问位 R'),cnClock+'B 也是脏页。',cnClock+'把 B 的初始访问位改为 0。',cnClock+'用 FIFO 替换。'],'conflict')
  })
})

const inversion=examples.prioritylock!, [cnLock,enLock]=inversion.setup!
const jobs={critical:5,high:1,middle:2,work:4,inherit:0}
const before='单核固定优先级抢占调度，H > M > L，启用优先级继承。L 从 0 ms 持锁工作 7000 μs。H 在 0.003 s 到达并请求锁，获锁后需要 2000 us。M 在 1 ms 到达，只用 CPU 5 ms。H 等了多久？'
const early='One preemptive CPU, H > M > L, priority inheritance enabled. L locks at 0 ms for 7000 us of work. H requests the lock at 3 ms and needs 2 ms. M arrives at 1 ms for 5 ms of CPU only.'

describe('prioritylock · three tasks and one mutex',()=>{
  it('reads each clock against the named task and uses the policy to schedule the CPU',()=>{
    for (const i of [0,1] as const) {
      const question=inversion.setup![i]+' '+inversion.ask![i]
      const p=settings('prioritylock',question,jobs)
      expect(lockAt(p,2)).toMatchObject({owner:'L',run:'M',take:9,wait:8,end:11})
      settings('prioritylock',question+'\n'+inversion.lecture[0]![i],jobs)
      const pi=settings('prioritylock',question.replace('初始关闭','开启').replace('is off','is on'),{...jobs,inherit:1})
      expect(lockAt(pi,2)).toMatchObject({owner:'L',run:'L',take:5,wait:4,end:11})
    }
  })
  it('converts explicit units and keeps the CPU time before H arrives separate from time lost while H blocks',()=>{
    for (const question of [before,early,early.replace('H > M > L','L < M < H'),
      before.replace('M 在 1 ms 到达，只用 CPU 5 ms','M 在 1000 微秒到达，需要 0.005 秒 CPU，不用锁')]) {
      const p=settings('prioritylock',question,{critical:7,high:3,middle:1,work:5,inherit:1})
      expect(lockPlan(p)).toMatchObject({take:9,wait:6,intrusion:0,end:14})
    }
    settings('prioritylock',cnLock+'忽略上下文切换开销。',jobs)
    settings('prioritylock',enLock+' No context-switch overhead.',jobs)
    const tie=settings('prioritylock',cnLock.replace('1 ms 请求','5 ms 请求').replace('2 ms 到达','5 ms 到达'),
      {...jobs,high:5,middle:5})
    expect(lockAt(tie,5)).toMatchObject({owner:'H',run:'H',wait:0})
  })
  it('uses roles rather than sentence order or a match to a default number',()=>{
    for(let i=1;i<=10;i++) {
      const p={critical:i,high:11-i,middle:i,work:11-i,inherit:i%2}
      const text=`单核抢占，优先级从低到高为L、M、H，优先级继承${p.inherit?'开':'关'}。`+
        `M在${p.middle}ms到达，只用CPU${p.work}ms，L从0持锁工作${p.critical}ms，H在${p.high}ms请求锁，获锁后工作2ms。`
      settings('prioritylock',text,p)
    }
  })
  it('never replaces missing inheritance, workload or arrival facts with defaults or observed elapsed times',()=>{
    status('prioritylock',[cnLock.replace('初始关闭优先级继承',''),cnLock.replace('优先级从高到低是 H、M、L',''),
      cnLock.replace('单核',''),cnLock.replace('抢占',''),cnLock.replace('H 在 1 ms 请求锁，获锁后工作 2 ms。',''),
      cnLock.replace('获锁后工作 2 ms',''),cnLock.replace('只用 CPU 4 ms','工作 4 ms'),
      cnLock.replace('持锁工作 5 ms','持锁到 5 ms'),cnLock.replace('工作 5 ms','工作 5'),
      cnLock.replace('H 在 1 ms 请求锁','H 在 1 ms 到达'),cnLock.replace('M 在 2 ms 到达，只用 CPU 4 ms。','')+'算出 M 用了 4 ms。',
      cnLock.replace('H 在 1 ms 请求锁，获锁后工作 2 ms。','')+'H 在 9 ms 拿到锁，等了 8 ms。',
      enLock.replace('Priority inheritance is off.',''),enLock.replace('of CPU only',''),enLock.replace('5 ms of work','5 ms'),
      enLock.replace('M arrives at 2 ms for 4 ms of CPU only.','M has finished at 6 ms.')],'partial')
    status('prioritylock',['什么是优先级反转？','H waited 8 ms for the lock.',cnClock],'none')
    status('clockpage',[cnLock],'none')
  })
  it('rejects a different release policy, extra resources, contradictory inputs and nonintegral millisecond times',()=>{
    status('prioritylock',[cnLock.replace('抢占','非抢占'),cnLock.replace('单核','双核'),cnLock+'M 也需要锁。',
      cnLock.replace('从 0','从 1 ms'),cnLock.replace('获锁后工作 2 ms','获锁后工作 3 ms'),
      cnLock.replace('1 ms','-1 ms'),cnLock.replace('2 ms 到达','0 ms 到达'),cnLock.replace('4 ms','11 ms'),
      before.replace('H > M > L','M > H > L'),before.replace('7000 μs','7001 μs'),cnLock+'开启优先级继承。',
      cnLock+'M 在 4 ms 到达，只用 CPU 4 ms。',enLock+' L locks at 0 for 8 ms of work.',
      cnLock+'M 还需要另一把锁。',enLock+' There is a second mutex.',enLock+' Context switches cost 1 ms.',
      cnLock+'优先级从高到低是 M、H、L。',cnLock+'如果开启优先级继承呢？',
      cnLock+inversion.lecture[4]![0],enLock+inversion.lecture[4]![1],
      early+' M needs the lock.',early.replace('2 ms.','1 ms.'),enLock.replace('preemptive','non-preemptive')],'conflict')
  })
})
