import {MAX_ANGLE} from '../ray.js'
import type {Medium, RayAction} from '../types.js'

// Stick to the native ray's material table. "Glass" alone does not specify
// crown glass. A supplied refractive index must not be silently replaced.
const media=/空气|清水|淡水|水|冰|冕(?:牌)?玻璃|金刚石|钻石|\b(?:air|fresh water|water|ice|crown glass|diamond)\b/gi
const names:Record<string,Medium>={
  空气:'air',air:'air',水:'water',清水:'water',淡水:'water',water:'water','fresh water':'water',
  冰:'ice',ice:'ice',冕玻璃:'glass',冕牌玻璃:'glass','crown glass':'glass',钻石:'diamond',金刚石:'diamond',diamond:'diamond',
}
const ambiguous=/海水|盐水|糖水|水银|水晶|水蒸气|水雾|水滴|冰水|汽水|污水|水溶液|[冷热温开沸]水|真空|油|树脂|棱镜|透镜|曲面|薄膜|镜面|多层|平行板|穿过|波长|临界角|折射率\s*(?:[=为是取]|约)|偏振|色散|\b(?:salt|sea|hot|cold|sugar|oil|prism|mirror|lens|vacuum|wavelength|polarized|critical angle|instead|either|or)\b/i
const anotherPath=/(?<!冕|冕牌)玻璃|(?<!crown )\bglass\b|[二两三一]层|再次|依次|只画反射|仅画反射|(?:以|与|相对|从|沿|按)(?:分?界面|液面|表面|水平线)|(?:with|from|relative to) (?:the )?(?:surface|interface)|only (?:the )?reflected/i
const direction=/^(?:中|里)?[\s,，]*(?:以\s*(?:的)?\s*)?(?:(?:斜|直)?(?:进入|射入|射向|入射到?|射到|传入|传播到|到|至|进)|→|->|(?:at\s+)?(?:into|to))\s*$/i
const incident=/(?:入射角(?:度)?|入射光(?:线|束)?\s*(?:和|与|跟|对)法线(?:之间)?(?:的)?(?:夹角|成角|成)|(?:an?\s+)?(?:incident|incidence) angle|(?:an?\s+)?angle of incidence)\s*(?:θi?|i)?\s*(?:等于|[=:为是取成]|is|of|equals)?\s*$/i
const degrees=/(\d+(?:\.\d+)?|\.\d+)\s*(?:°|度|[-‑]?degrees?\b)/gi
const target=/入射|折射|法线|光路|光线|光束|\b(?:rays?|refraction|refract\w*|incidence|normal)\b/i

function parse(text:string){
  if(ambiguous.test(text)||anotherPath.test(text)||/[±~～−负]|[-+]\s*\.?\d|改为|变为|反过来|或者|不是|不要|从下方|从右侧/.test(text))return
  const units=[...text.matchAll(degrees)]
  if(units.length!==1)return
  const q=units[0]!,left=text.slice(0,q.index),right=text.slice(q.index+q[0].length)
  const angle=Number(q[1])
  if(angle>MAX_ANGLE||/^\s*(?:[CF]\b|摄氏|左右|至|到\s*\d|以上|以下)/i.test(right))return
  if(angle!==0&&/垂直入射|正入射|法向入射|normal incidence/i.test(text))return
  if(/(?:出射|反射|折射)角\s*(?:[=:为是取]|等于)?\s*$/i.test(left))return
  const tail=right.match(/^\s*(?:的\s*)?(?:入射角|(?:incident|incidence) angle|angle of incidence|\s*(?:to|with) the normal)/i)
  if(!incident.test(left)&&!tail)return
  // Strip only the recognised angle, retaining both materials in the spoken
  // order. Never reverse a ray simply because the first medium is denser.
  const path=left.replace(incident,'')+right.slice(tail?.[0].length??0)
  if(/\d/.test(path))return
  const found=[...path.matchAll(media)]
  if(found.length!==2)return
  const a=found[0]!,b=found[1]!
  if(!direction.test(path.slice(a.index+a[0].length,b.index)))return
  // Do not treat a compound such as 氨水 or 干冰 as the pure material.
  if(/^(水|冰)$/.test(a[0])&&/[^从由为是自向\s,。:，]$/.test(path.slice(0,a.index)))return
  const from=names[a[0].toLowerCase()],to=names[b[0].toLowerCase()]
  if(!from||!to||from===to)return
  return {from,to,angle}
}

export function rayDrawing(line:string,near:string,id:string,zh:boolean):RayAction|undefined{
  if(!target.test(line))return
  const complete=[...line.matchAll(media)].length>=2&&[...line.matchAll(degrees)].length>0
  const p=parse(complete?line:near+'。'+line)
  if(!p)return
  // The interactive board prints each index beside its medium. Its title is
  // fixed while the student drags or swaps, so never freeze names or angles.
  return {type:'ray',id,...p,label:zh?'n 近似':'n approx.'}
}
