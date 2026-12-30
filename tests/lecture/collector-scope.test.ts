import {it,expect} from 'vitest'
import {mendAction} from '../../src/host/lecture/mend.js'
import {checkPrediction} from '../../src/model/lecture/physics/prediction.js'
import {guessFits,inviteOf} from '../../src/model/lecture/guess.js'
import {modelOf,settings,stopTime} from '../../src/model/lecture/physics/registry.js'
import {scope} from '../../src/model/lecture/labs/benchwork-cescope.js'
import {collectorScope} from '../../src/model/lecture/visual/collector-scope.js'
import type {PhysicsAction,Step} from '../../src/model/lecture/types.js'

const topic='我有个疑问，共射放大电路里，怎么输入变大输出倒下去了？'
const question='基极电流最大的那一瞬间，集电极电压是多少伏？先标一个位置。'
const input={bias:30,amp:20,vcc:9,rc:1,beta:100}
function prediction(values=input):PhysicsAction{
  return {type:'physics',id:'scope',model:'cescope',at:'start',guess:question,
    params:Object.entries(values).map(([key,value])=>({key,value}))}
}
const guide:PhysicsAction={type:'physics',id:'wiring',model:'bjtguide',at:'start',params:[{key:'mode',value:0}]}
const stated=String.raw`$V_{CC}=9\ \text{V}$，$R_C=1\ \text{k}\Omega$，$\beta=100$
基极静止 $I_B=30\ \mu\text{A}$
输入变化 $\pm 20\ \mu\text{A}$`
const math=[String.raw`I_C=\beta I_B=100\times 50\ \mu\text{A}=5\ \text{mA}`,
  String.raw`U_{R_C}=I_C R_C=5\ \text{mA}\times 1\ \text{k}\Omega=5\ \text{V}`,
  String.raw`V_{CE}=V_{CC}-U_{R_C}=9\ \text{V}-5\ \text{V}=4\ \text{V}`]
function next({visible=guide,source=topic,text=stated,say='基极涨到 50 微安，集电极电流是它的 100 倍，也就是 5 毫安；这 5 毫安全穿过 1 千欧的电阻。',
  lines=math,drive=prediction()}:{
    visible?:PhysicsAction|null;source?:string;text?:string;say?:string;lines?:string[];drive?:PhysicsAction
  }={}){
  const action=mendAction(drive,question) as PhysicsAction
  const steps:Step[]=[{say:'共射放大电路，发射极接地。',do:guide},
    {say:'题设如下。',do:{type:'write',id:'given',text}},{say:question,do:action},
    {say,do:{type:'derive',id:'calculation',lines:lines.map(tex=>({tex,why:'按原电路计算'}))}}]
  return collectorScope(action,new Map(visible?[[guide.id,visible]]:[]),steps,3,source)
}

it('uses the declared crest without altering the invitation, values or initial action',()=>{
  const start=prediction(),model=modelOf('cescope')!
  expect(checkPrediction(start)).toContain('crest')
  const corrected=mendAction(start,question) as PhysicsAction
  expect(corrected).toEqual({...start,at:model.predictAt})
  expect(start.at).toBe('start')
  expect(inviteOf(corrected)).toBe(question)
  expect(guessFits(corrected,[4])).toBe(true)
  expect(checkPrediction(corrected)).toBeNull()
  const p=settings(model,corrected)
  expect(scope(p,stopTime(corrected,p,model))).toMatchObject({ib:50,ic:5,vce:4})
  expect(scope(p,stopTime({...corrected,at:'trough'},p,model)).vce).toBe(8)
  expect(next()).toMatchObject({do:{type:'derive'},beside:{type:'show',target:guide.id}})
})

it('does not retarget another instant, quantity, leaked answer, invalid setup or unrelated experiment',()=>{
  const start=prediction()
  for(const action of [{...start,at:'trough'},{...start,guess:'基极电流最小时，输出电压有多大？'},
    {...start,guess:'正峰时集电极电流是多少？'},{...start,guess:'输入最大时输出电压是4伏吗？'},
    {...start,guess:'输入最高时，输出电压是不是 4？'},
    {...start,guess:'基极电流最大 60 微安时，集电极电压是多少？'},
    {...start,guess:undefined},prediction({...input,amp:0}),prediction({...input,beta:999}),
    {...start,model:'spring'}])expect(mendAction(action,question)).toEqual(action)
  expect(mendAction(start,'看输入到负峰时。')).toEqual(start)
  expect(mendAction({...start,at:0,guess:'At the drive crest, what is the collector voltage?'})).toMatchObject({at:'crest'})
})

it('requires the visible grounded circuit, original parameters, valid units and the computed crest',()=>{
  expect(next({visible:null})).toBeUndefined()
  expect(next({visible:{...guide,params:[{key:'mode',value:4}]}})).toBeUndefined()
  expect(next({source:'共射，VCC=7 V'})).toBeUndefined()
  expect(next({text:'VCC=9 V，β=100，RC=1 kΩ'})).toBeUndefined()
  expect(next({drive:prediction({...input,amp:19})})).toBeUndefined()
  expect(next({say:'基极电流为 50 毫安。'})).toBeUndefined()
  expect(next({lines:[math[0]!,math[2]!.replace('=4','=8')]})).toBeUndefined()
  expect(next({say:'改接基极电阻后算一遍。'})).toBeUndefined()
  expect(next({text:'电源7 V，集电极电阻2 kΩ，β=80，偏置12 μA，幅值8 μA',
    drive:prediction({vcc:7,rc:2,beta:80,bias:12,amp:8}),say:'基极电流 20 微安，集电极电流 1.6 毫安。',
    lines:['IC=βIB=80×20μA=1.6mA','VCE=VCC-IC RC=7V-3.2V=3.8V']})).toMatchObject({beside:{target:guide.id}})
})
