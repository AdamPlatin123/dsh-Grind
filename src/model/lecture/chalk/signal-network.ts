import type { Chalk, Part } from './types.js'

/** One time base for every wire. Source arrays are causal, starting at tick 0. */
export interface Network {
  parts:Part[]
  at:number
  end:number
  dt?:number|undefined
  byId:Map<string,Part>
}
export const gates=['and','or','xor','nand','nor','xnor','not']
export const multi=['and','or','xor','nand','nor','xnor','sum','mul','conv','compare']
export const sources=['bits','clock','pulse','step','seq','sin','cos']
export const sampling=(p:Part)=>p.kind==='dff'||p.kind==='sample'
export const args=(p:Part):string[]=> multi.includes(p.kind)?p.inputs as string[] : sampling(p)?[p.input,p.clock] as string[]:
  typeof p.input==='string'?[p.input]:[]
export const digital=(p:Part):boolean=>gates.includes(p.kind)||['bits','clock','pulse','dff','compare','threshold'].includes(p.kind)
export const symbol=(p:Part)=>({
  bits:'01',clock:'CLK',pulse:'P',step:'u',seq:'x[n]',sin:'sin',cos:'cos',dff:'D',sample:'S/H',
  sum:'Σ',gain:'×',mul:'×',filter:'H(z)',conv:'∗',compare:'≥',delay:'z⁻¹',threshold:'≥',lag:'G',integral:'∫',
  bipolar:'±1',clip:'lim',
} as Record<string,string>)[p.kind]??p.kind.toUpperCase()
export function invalid(detail:string):never {throw new Error(detail)}
const fields:Record<string,string>={
  time:'steps dt', bits:'bits hold delay initial tags',clock:'period high delay invert',pulse:'start width invert',
  step:'value start initial',seq:'values',sin:'freq cycles amp phase offset',cos:'freq cycles amp phase offset',
  and:'inputs',or:'inputs',xor:'inputs',nand:'inputs',nor:'inputs',xnor:'inputs',not:'input',
  dff:'input clock edge initial',sample:'input clock edge initial',sum:'inputs weights',gain:'input gain bias',
  mul:'inputs',conv:'inputs',compare:'inputs',delay:'input lag initial',threshold:'input level',
  filter:'input b a',lag:'input tau gain initial continuous',integral:'input initial',bipolar:'input',clip:'input min max',
}
export function num(p:Part,k:string,otherwise?:number) {
  const x=p[k]===undefined?otherwise:p[k]
  if(typeof x!=='number'||!Number.isFinite(x)||Math.abs(x)>1e12)
    invalid(`${p.id}.${k} 需要有限数，绝对值 ≤ 10¹² / finite number required`)
  return x
}
function int(p:Part,k:string,lo=0,hi=512,otherwise?:number){
  const n=num(p,k,otherwise)
  return (Number.isInteger(n)&&n>=lo&&n<=hi)?n:invalid(`${p.id}.${k} 需要整数 / integer ${lo}–${hi}`)
}
function vector(p:Part,k:string,limit=64):number[]{
  const v=p[k]
  if(!Array.isArray(v)||!v.length||v.length>limit||v.some(x=>typeof x!=='number'||!Number.isFinite(x)||Math.abs(x)>1e12))
    invalid(`${p.id}.${k} 需要 1–${limit} 个有限数 / finite numbers`)
  return v as number[]
}
function bit(p:Part,k:string){int(p,k,0,1,0)}
function checkFields(p:Part) {
  if(!/^[\p{L}\p{N}_-]{1,32}$/u.test(p.id))invalid('请使用有效的元件名 / invalid part id')
  if(!Object.hasOwn(fields,p.kind))invalid(`${p.id} 未知元件 / unknown part ${p.kind}`)
  const allowed=['id','kind',...fields[p.kind]!.split(' ')]
  for(const k of Object.keys(p)) if(!allowed.includes(k))invalid(`${p.id} 不支持此字段 / unsupported ${k}`)
}
function validate(p:Part,byId:Map<string,Part>,dt?:number):number {
  const {id,kind:k}=p
  checkFields(p)
  if(multi.includes(k)){
    const min=k==='sum'?1:2,max=k==='conv'||k==='compare'?2:8
    if(!Array.isArray(p.inputs)||p.inputs.length<min||p.inputs.length>max)
      invalid(`${id}.inputs 需要 ${min}–${max} 路信号 / input ids`)
  } else if(!sources.includes(k)&&typeof p.input!=='string')invalid(`${id} 缺输入 / missing input`)
  for(const ref of args(p))if(typeof ref!=='string'||!byId.has(ref))invalid(`${id} 找不到输入 / missing wire ${ref}`)
  if(['sin','cos','lag','integral'].includes(k)&&dt===undefined&&p.cycles===undefined)invalid(`${id} 请用 time.dt 指定每格多少秒 / specify seconds per tick`)
  if(p.invert!==undefined&&typeof p.invert!=='boolean')invalid(`${id}.invert 用布尔值 / boolean`)
  switch(k) {
    case 'bits':{
      if(typeof p.bits!=='string'||!/^[01]{1,512}$/.test(p.bits))invalid(`${id}.bits 用 01 字符串 / string of 0s and 1s`)
      if(p.tags!==undefined&&(!Array.isArray(p.tags)||p.tags.length!==p.bits.length||
        p.tags.some(x=>typeof x!=='string'||x.length>16)))invalid(`${id}.tags 每位对应一个短标签 / one label per bit`)
      bit(p,'initial')
      return p.bits.length*int(p,'hold',1,512,1)+int(p,'delay',0,512,0)
    }
    case 'seq':return vector(p,'values',512).length
    case 'clock':{
      const n=int(p,'period',2,512)
      int(p,'high',1,n-1)
      return int(p,'delay',0,512,0)+n*2
    }
    case 'pulse':return int(p,'start')+int(p,'width',1)+1
    case 'step':num(p,'value');num(p,'initial',0);return int(p,'start',0,512,0)+2
    case 'sin':case 'cos':
      if(p.cycles!==undefined&&(p.freq!==undefined||dt!==undefined))invalid('cycles 用于无量纲时间轴，不能混用 freq 或 dt / use cycles without dt or freq')
      if(Math.abs(p.cycles!==undefined?num(p,'cycles'):num(p,'freq')*dt!)>1e6)invalid(`${id} 采样间隔太大 / decrease dt`)
      num(p,'amp',1);num(p,'phase',0);num(p,'offset',0)
      break
    case 'dff':case 'sample':
      if(!['bits','clock','pulse'].includes(byId.get(p.clock as string)!.kind))
        invalid(`${id}.clock 必须接 bits、clock 或 pulse / needs a source clock`)
      if(p.edge!==undefined&&p.edge!=='rise'&&p.edge!=='fall')invalid(`${id}.edge 用 rise 或 fall`)
      if(k==='dff'){if(p.initial!=='X')int(p,'initial',0,1)}
      else if(p.initial==='source'){
        if(!sources.includes(byId.get(p.input as string)!.kind))invalid('initial=source 需要接独立源 / a source is required')
      }else num(p,'initial')
      break
    case 'sum':
      if(p.weights!==undefined&&vector(p,'weights').length!==args(p).length)
        invalid(`${id} 每个输入对应一个权重 / one weight per input`)
      break
    case 'gain':num(p,'gain');num(p,'bias',0);break
    case 'delay':int(p,'lag',1);num(p,'initial',0);break
    case 'filter':
      vector(p,'b')
      if(p.a!==undefined&&vector(p,'a')[0]===0)invalid(`${id}.a[0] 不能为 0 / cannot be zero`)
      break
    case 'conv':{
      const ins=args(p).map(i=>byId.get(i)!)
      if(ins.some(s=>s.kind!=='seq'))invalid(`${id} 线性卷积需要两列有限 seq / two finite sequences required`)
      return ins.reduce((n,s)=>n+vector(s,'values',512).length,-1)
    }
    case 'threshold':num(p,'level');break
    case 'clip':if(num(p,'min')>=num(p,'max'))invalid(`${id} 要求 min < max`)
      break
    case 'lag':
      if(num(p,'tau')<=0)invalid(`${id}.tau > 0 s`)
      num(p,'initial',0);num(p,'gain',1)
      if(p.continuous!==undefined&&typeof p.continuous!=='boolean')invalid(`${id}.continuous 用布尔值 / boolean`)
      break
    case 'integral':num(p,'initial',0)
  }
  return 1
}
export function compile(scene:Chalk):Network{
  const time=scene.parts.find(p=>p.kind==='time')
  const parts=scene.parts.filter(p=>p.kind!=='time')
  const byId=new Map(parts.map(p=>[p.id,p]))
  if(parts.length===0||parts.length>20)invalid('需要 1–20 路信号 / 1–20 signal tracks')
  if(byId.size!==parts.length||time&&byId.has(time.id))invalid('元件 id 重复 / duplicate id')
  if(scene.parts.length-parts.length>1)invalid('整张图共用一个 time / single time base')
  if(time)checkFields(time)
  const dt=time?.dt===undefined?undefined:num(time,'dt')
  if(dt!==undefined&&(dt<=0||dt<1e-15))invalid('time.dt 以秒为单位，最小 10⁻¹⁵ / positive seconds per tick')
  const lengths=parts.map(p=>validate(p,byId,dt))
  const count=time?.steps!==undefined?int(time,'steps',1):Math.max(...lengths)
  if(count>512)invalid('请用 time.steps 指定 1–512 格观察区间 / choose a 1–512 tick window')
  if(count===1&&time?.steps===undefined&&parts.some(p=>['sin','cos','integral','lag'].includes(p.kind)))
    invalid('请给出观察时长 time.steps / specify the time window')
  const end=count-1,at=scene.at??end
  if(!Number.isInteger(at)||at<0||at>end)invalid(`at 超过观察范围 / outside 0–${end}`)
  return {parts,at,end,dt,byId}
}
export function bitIndex(p:Part,n:number) {
  const len=(p.bits as string).length
  return Math.min(len-1,Math.floor((n-num(p,'delay',0))/num(p,'hold',1)))
}
export function source(p:Part,n:number,dt:number):number {
  const k=p.kind
  if(k==='bits'){
    const i=bitIndex(p,n)
    return i<0?num(p,'initial',0):Number((p.bits as string)[i])
  }
  if(k==='seq')return (p.values as number[])[n]??0
  if(k==='clock'||k==='pulse'){
    const t=n-num(p,k==='clock'?'delay':'start',0)
    const on=t>=0&&(k==='clock'?t%num(p,'period')<num(p,'high'):t<num(p,'width'))
    return Number(on!==!!p.invert)
  }
  if(k==='step')return n<num(p,'start',0)?num(p,'initial',0):num(p,'value')
  const turns=(num(p,'phase',0)%360)/360+n*(p.cycles!==undefined?num(p,'cycles'):dt*num(p,'freq'))
  const q=Math.round(4*turns),r=turns-Math.floor(turns)
  const exact=Math.abs(4*turns-q)<=8*Number.EPSILON*Math.abs(4*turns)
  const wave=exact?[0,1,0,-1][((q+(k==='sin'?0:1))%4+4)%4]!:
    (k==='sin'?Math.sin(2*Math.PI*r):Math.cos(2*Math.PI*r))
  return num(p,'offset',0)+num(p,'amp',1)*wave
}
