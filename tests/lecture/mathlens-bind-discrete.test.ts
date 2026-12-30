import {describe,expect,it} from 'vitest'
import {fiberAt,rankfiber} from '../../src/model/lecture/labs/mathlens-rank.js'
import {covarianceAt,zerocov} from '../../src/model/lecture/labs/mathlens-cov.js'
import {bind} from '../../src/model/lecture/visual/bind-mathlens.js'
import {examples} from '../../tools/lessons/labs/mathlens.js'

const ready=(params:Record<string,number>)=>({status:'ready',params:Object.entries(params).map(([key,value])=>({key,value}))})
const values=(name:string,text:string)=>Object.fromEntries(bind(name,text).params.map(({key,value})=>[key,value]))

describe('补图 · 原像、零空间与试点',()=>{
  const read=(text:string)=>bind('rankfiber',text)
  const map='研究线性映射的秩与零空间。设 A(x₁,x₂,x₃) = (x₁+x₂,kx₃)，k = −1，目标 b = (0.6,0.4)。'
  const probe='试点高度 x₃ = −0.15。请画出 Ax = b 的解集和试点的输出。'
  const english='For rank and nullity, let A(x,y,z) = (x+y,kz), k = 0 and b = (0.7,0.2). Set the probe height z = 0.3. Draw the solution set of Ax = b.'
  it('负系数反转交线高度，试点绝对高度要换成相对交线的有符号偏移',()=>{
    for(const prompt of [map+probe,english])expect(rankfiber.cue.test(prompt),prompt).toBe(true)
    expect(read(map+probe)).toEqual(ready({k:-1,first:.6,second:.4,lift:.25}))
    const a=fiberAt(values('rankfiber',map+probe),3)
    expect(a).toMatchObject({shape:'line',height:-.4,gap:.25,hit:false,rank:2,nullity:1,x:.6,y:0})
    expect(a.out).toBeCloseTo(.15,14)
    expect(a.z).toBeCloseTo(-.15,14)
    expect(read(map+probe.replace('−0.15','−0.7'))).toEqual(ready({k:-1,first:.6,second:.4,lift:-.3}))
  })
  it('降秩后从零高量，第二项非零就没有解，等于零才是整张平面',()=>{
    expect(read(english)).toEqual(ready({k:0,first:.7,second:.2,lift:.3}))
    expect(read(english.replace('b =','the target is').replace('height z =','height to')))
      .toEqual(ready({k:0,first:.7,second:.2,lift:.3}))
    for(const second of [.2,1e-12,0]){
      const text=english.replace('0.2)',second+')')
      expect(fiberAt(values('rankfiber',text),3)).toMatchObject({shape:second?'empty':'plane',gap:second,rank:1,nullity:2,z:.3,out:0})
    }
  })
  it('读明示偏移、下标和完整映射。直接写出的 ±x₃ 或 0 与指定 k 一致',()=>{
    for(const k of [-1,0,1])for(const lift of [-1,0,.125,1]){
      const p={k,first:-.326,second:.7,lift}
      const zh=rankfiber.given!(p,true),en=rankfiber.given!(p,false)
      expect(read(zh)).toMatchObject({status:'partial'})
      expect(read(en)).toMatchObject({status:'partial'})
      expect(read(zh+`试点竖直偏移为 ${lift}。`)).toEqual(ready(p))
      expect(read(en+` The vertical shift of the probe is ${lift}.`)).toEqual(ready(p))
      const last=k<0?'-x_3':k?'x_3':'0'
      const text=String.raw`给定 \(A(x_1,x_2,x_3)=(x_1+x_2,${last})\)，目标 b = (-0.326,0.7)，试点竖直偏移 = ${lift}。`
      expect(read(text),text).toEqual(ready(p))
    }
  })
  it('目标分量分开给也能对应原图。绝对高度不能被相减抹成零',()=>{
    expect(read(map.replace('b = (0.6,0.4)','b₁ = 0.6，b₂ = 0.4')+probe.replace('Ax','A x')))
      .toEqual(ready({k:-1,first:.6,second:.4,lift:.25}))
    expect(read(map+probe.replace('−0.15','1e-25')).status).not.toBe('ready')
    expect(read(english.replace('0.2)','1e-400)')).status).not.toBe('ready')
    expect(read(english.replace('k = 0','k = 1e-400')).status).not.toBe('ready')
  })
  it('原讲解中的自由坐标可变化，另换映射、目标或试点就不能保留旧值',()=>{
    const p={k:1,first:1,second:1,lift:0}
    for(const i of [0,1] as const){
      const given=rankfiber.given!(p,i===0)+(i?' The vertical shift of the probe is 0.':'试点竖直偏移为 0。')
      for(const cue of examples.rankfiber!.lecture){
        const result=read(given+'\n'+cue[i])
        if(cue[4])expect.soft(result.status,cue[i]).not.toBe('ready')
        else expect.soft(result,cue[i]).toEqual(ready(p))
      }
    }
  })
  it('拒绝补猜被省略的矩阵、目标或试点。只写第三个坐标不等于指定了试点',()=>{
    for(const text of [map,...examples.rankfiber!.setup!,map.replace('，k = −1','')+probe,
      map.replace('，目标 b = (0.6,0.4)','')+probe,'k=-1，b=(0.6,0.4)。'+probe,
      '解线性方程组 Ax=b，讨论秩与零空间。'+probe,map+'交线高度 x₃ = −0.4。'])
      expect(read(text).status,text).not.toBe('ready')
    expect(read('明天继续。').status).toBe('none')
  })
  it('不套用其他映射、系数、平移、目标、矛盾的高度或重复改参',()=>{
    for(const expr of ['x₁-x₂,kx₃','x₁+x₂,x₂','x₁+x₂,2kx₃','x₁+x₂,kx₃+1','x₁+x₂,kx₃,x₁','x₁+x₂,x₃'])
      expect(read(map.replace('x₁+x₂,kx₃',expr)+probe).status,expr).not.toBe('ready')
    for(const text of [map.replace('−1','0.5')+probe,map.replace('−1','−2')+probe,
      map.replace('0.6','1.2')+probe,map.replace('0.4','0.4+0.1')+probe,
      map+probe.replace('−0.15','0.7'),map+probe.replace('−0.15','−0.15 米'),
      map+probe+'试点竖直偏移为 0。',map+probe+'k=1。',map+probe+'b=(1,1)。',
      map+probe+'T(x,y,z)=(x-y,z)。',
      map+probe+'把试点抬高 0.2。',map+probe+'把 k 改成 0。',map+probe+'再取 A(x,y,z)=(x-y,z)。',
      map.replace('kx₃)','kx₃)+(0,1)')+probe,map.replace('0.6,0.4','0.6,0.4,0')+probe])
      expect(read(text).status,text).not.toBe('ready')
  })
})

describe('补图 · 零协方差与独立性',()=>{
  const read=(text:string)=>bind('zerocov',text)
  const support='X 等可能取 −1、0、1。'
  const fixed='令 Y = X²。请画出零协方差却不独立的反例，观察 X = 0 这一列。'
  const law='Let X be uniform on {−1, 0, 1}. Let B be independent of X with B ~ Bernoulli(2/3). '
  const choice='Independently set Y = X² with probability 37.5% and Y = B otherwise. '
  const ask='Draw the joint distribution to explain zero covariance and dependence. Find P(Y = 1 | X = −1).'
  it('明确给定平方关系才取 100%，选中列必须来自题面',()=>{
    expect(zerocov.cue.test(support+fixed)).toBe(true)
    expect(read(support+fixed)).toEqual(ready({mix:100,column:0}))
    expect(read('X is uniform on -1, 0, 1. Let Y=X^2. Find P(Y=1 | X=1).')).toEqual(ready({mix:100,column:1}))
    expect(read('X 在 {−1,0,1} 上均匀分布。取 Y=X^2。给定 X=-1，Y=1 的概率是多少？'))
      .toEqual(ready({mix:100,column:-1}))
    expect(read('X 等概率取 −1、0、1 三个值。令 Y=X²。选中列 X=0。')).toEqual(ready({mix:100,column:0}))
    expect(read('X takes −1, 0 and 1 with equal probability. Set Y=X². Watch the column X=1.')).toEqual(ready({mix:100,column:1}))
    expect(read('X is uniformly distributed over {−1,0,1}. Let Y=X². Selected X = −1.')).toEqual(ready({mix:100,column:-1}))
    expect(read(support+'令 Y=X²。X=0 时 Y=1 的概率是多少？')).toEqual(ready({mix:100,column:0}))
    const p=values('zerocov',support+fixed)
    expect(covarianceAt(p,6)).toMatchObject({given:0,mean:2/3,independent:false,covariance:0})
  })
  it('独立开关和独立的 Bernoulli(2/3) 必须同时明确。概率与百分数保持原精度',()=>{
    const text=law+choice+ask
    expect(zerocov.cue.test(text)).toBe(true)
    expect(read(text)).toEqual(ready({mix:37.5,column:-1}))
    expect(read('X 等概率取 −1、0、1。X、B、开关相互独立。B ~ Bernoulli(2/3)。以 40% 的概率令 Y=X²，否则 Y=B。给定 X=0。'))
      .toEqual(ready({mix:40,column:0}))
    const a=covarianceAt(values('zerocov',text),6)
    expect(a.given).toBeCloseTo(19/24,14)
    expect(a.mean).toBeCloseTo(2/3,14)
    expect(a.covariance).toBe(0)
    for(const [digits,mix] of [['37.5%',37.5],['0.29',29],['0%',0],['1',100],['0.001%',.001]] as const){
      expect(read(text.replace('37.5%',digits)),digits).toEqual(ready({mix,column:-1}))
      const zh=support+`B 与 X 独立，B ~ Bernoulli(2/3)。独立地以 ${digits} 的概率令 Y=X²，否则令 Y=B。观察 X = 1 这一列。`
      expect(read(zh),zh).toEqual(ready({mix,column:1}))
    }
  })
  it('原讲稿明确从独立状态走到完全平方，只有接上题目的选中列才完整',()=>{
    const example=examples.zerocov!
    for(const i of [0,1] as const){
      expect(read(example.setup![i]).status).toBe('partial')
      const text=example.setup![i]+'\n'+example.ask![i]
      expect(read(text),text).toEqual(ready({mix:100,column:0}))
    }
  })
  it('固定比例的开关须与 X、B 独立。选定 0 或 100% 则开关已是常量',()=>{
    for(const mix of [0,37.5,100])for(const zh of [true,false]){
      const p={mix,column:-1},text=zerocov.given!(p,zh)
      if(mix===37.5)expect(read(text),text).toMatchObject({status:'partial'})
      else expect(read(text),text).toEqual(ready(p))
      const independent=zh?'开关与 X、B 独立。':' The switch is independent of X and B.'
      expect(read(text+independent),text).toEqual(ready(p))
    }
  })
  it('没有指定分布、列或改用哪条规则时不猜；混合概率与独立前提都不可省',()=>{
    for(const text of ['零协方差就意味着独立吗？','X 取 -1、0、1。'+fixed,support+'令 Y=X²。',
      support+'给定 X=0，Y=1 的概率是多少？',choice+ask,law+ask,law+choice,
      law.replace('independent of X with ','')+choice+ask,law+choice.replace('Independently ','')+ask,
      law+choice.replace(' and Y = B otherwise','')+ask,law+choice.replace('37.5%','p')+ask,
      support+'以 50% 的概率令 Y=X²。观察 X=1。'])
      expect(read(text).status,text).not.toBe('ready')
    expect(read('明天再问。').status).toBe('none')
  })
  it('不把其他支持集、非平方、反向混合、冲突或无效列带进本题',()=>{
    for(const text of [
      support.replace('−1','−2')+fixed,support.replace('0','0.5')+fixed,support.replace('等可能','不等可能')+fixed,
      support+fixed.replace('X²','2X²'),support+fixed.replace('X²','X²+1'),support+fixed.replace('X²','X³'),
      support+fixed.replace('X = 0','X = 0.5'),support+fixed+'再看 X = 1。',support+fixed+'换成 Y = X。',
      support+fixed.replace('X²。','X² 的概率为 0.5。'),support+fixed+'λ=0.5。',support+fixed+'mix=30。',
      support+fixed+'P(X=0)=0.5。',law.replace('2/3','1/2')+choice+ask,
      law+'Do not '+choice+ask,law.replace('2/3)','2/3) + X')+choice+ask,
      law+choice.replace('37.5%','1e-400%')+ask,law+choice.replace('37.5%','120%')+ask,law+choice.replace('37.5%','37.5')+ask,
      law+choice.replace('37.5%','−0.1')+ask,law+choice.replace('X²','X²+1')+ask,
      law+choice.replace('Y = B','Y = 1-B')+ask,law+choice+ask.replace('Y = 1','Y = 0'),
      law+choice+ask+' Increase the chance to 50%.',law+choice+choice.replace('37.5%','75%')+ask,
    ])expect(read(text).status,text).not.toBe('ready')
  })
})
