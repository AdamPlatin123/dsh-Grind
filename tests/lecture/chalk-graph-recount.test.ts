import { expect,it } from 'vitest'
import type { Chalk } from '../../src/model/lecture/chalk/types.js'
import type { LectureView,Step } from '../../src/model/lecture/types.js'
import { checkSteps } from '../../src/model/lecture/check.js'
import { ensurePictures } from '../../src/model/lecture/visual/ensure.js'
import { graphItinerary } from '../../src/model/lecture/visual/graph-itinerary.js'

const topic='有向图中只沿箭头能不能走回起点？'
const map:Chalk={type:'chalk',id:'tour',domain:'graph',example:true,parts:[
  ...['K','N','P','R','T'].map(label=>({id:label.toLowerCase(),kind:'vertex',label})),
  ...['kn','np','pr','rk','rt'].map(id=>({id,kind:'edge',from:id[0]!,to:id[1]!,directed:true})),
  {id:'walk',kind:'walk',directed:true,view:'graph',algorithm:'none'},
]}
const visit=(say:string,...focus:string[]):Step=>({say,do:{type:'revise',target:map.id,focus}})
const history:Step[]=[
  {say:'拿这张有向图当例子。',do:map},
  visit('从 K 出发，K→N。','kn'),visit('N→P。','np'),visit('P→R。','pr'),
  visit('有两个出口，这次走 $R \\to K$。','rk','rt'),
]
const recap=(text:string,say='走完四步回到了出发点 K，一步也没掉头。每一步都沿着箭头。'):Step=>({say,do:{type:'write',id:'route',text}})
const summary=recap('顺着箭头走 4 步：$K \\to N \\to P \\to R \\to K$\n没有一条边被反过来。\n→ 回到起点。')
const question:Step={say:'从 T 出发呢？',do:{type:'ask',question:'T 有出边吗？',options:['有','没有'],answer:'没有'}}
function paint(current:Step,prior=history){
  const view={lecture:{topic,locale:'zh'},segments:[]} as unknown as LectureView
  const check={kind:'lesson' as const,steps:[...prior,current,question],onBoard:new Map(),checkTex:()=>null}
  const out=ensurePictures({view,kind:'lesson',title:'顺着箭头走',subject:[topic],points:[],prior:[]},check)
  return {...out,invalid:checkSteps({...check,steps:out.steps})}
}
const cue={type:'revise',target:'tour',focus:['kn','np','pr','rk']}
it('末尾有提问，仍能在原图复述走过的回路。保留板书，不更改任何边或代答下一问',()=>{
  const out=paint(summary)
  expect(out.issues).toEqual([])
  expect(out.invalid).toEqual([])
  expect(out.steps.at(-2)).toEqual({...summary,beside:cue})
  expect(out.steps.at(-1)).toEqual(question)
  expect(graphItinerary(map,summary,topic)).toEqual(cue)
  const hidden=graphItinerary(map,summary,topic,history.slice(0,-1))
  expect(hidden).not.toHaveProperty('focus',cue.focus)
  expect(graphItinerary(map,recap('顺着箭头走 4 步：K→N→P→R→T','一路沿箭头走。'),topic,history))
    .not.toHaveProperty('focus',['kn','np','pr','rt'])
})
it('反向、断路、未闭合、错步数和起点不符都要求修正',()=>{
  for(const text of ['K→R→P→N→K','K←N←P←R←K','K→N←P→R→K','K→N→R→T→K','K→N→P→R→T','K→N→P→R→U','走 3 步：K→N→P→R→K','P→R→K→N→P']){
    const out=paint(recap(text))
    expect(out.issues.some(issue=>issue.step===history.length+1),text).toBe(true)
    expect(out.steps.at(-2)?.beside).toBeUndefined()
  }
})
it('一次跳转算一步，可复走同一条边，不把真实编辑、预测和 BFS 访问序当复述',()=>{
  expect(graphItinerary(map,recap('K→N→P','沿箭头走两步。'),topic)).toEqual({...cue,focus:['kn','np']})
  expect(graphItinerary(map,recap('P←N←K','沿箭头走两步。'),topic)).toEqual({...cue,focus:['kn','np']})
  expect(graphItinerary(map,recap('K→N→P→R→K→N','沿箭头走 5 步。'),topic)).toEqual(cue)
  expect(typeof graphItinerary(map,recap('K→N→P→R→K→N','沿箭头走 4 步。'),topic)).toBe('string')
  expect(graphItinerary(map,recap('K→N→P','沿箭头走 2 步，接着把 N→P 反过来。'),topic)).toBeUndefined()
  expect(graphItinerary(map,recap('K→N→P','先预测下一步。'),topic)).toBeUndefined()
  expect(graphItinerary(map,recap('K→N→P','BFS 的访问顺序，第一步看 K。'),topic)).toBeUndefined()
  expect(graphItinerary({...map,guess:'哪一条路？'},summary,topic)).toBeUndefined()
})
