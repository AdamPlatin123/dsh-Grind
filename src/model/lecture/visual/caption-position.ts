import { checkGrow, rectOf, type ScenePart } from '../scene.js'
import type { Step } from '../types.js'

/** Free captions are anchored by their centres. A frequent slip is supplying
 * the left edge instead. Correct the margin only; don't move a point, an
 * attached label, a later animation target, or any measured geometry. */
export function keepCaptions(steps:Step[],i:number):Step|undefined{
  const s=steps[i]!,scene=s.do
  if(scene?.type!=='scene'||s.beside||s.accent)return
  const issues=checkGrow([],{add:scene.parts})
  if(!issues.length||issues.some(t=>!t.includes('sticks out of the picture')))return
  const parts=scene.parts.map((p):ScenePart=>{
    if(p.is!=='text'||p.on||p.about||p.around||p.x===undefined||p.y===undefined||
       !p.text||p.text.length<5||!issues.some(t=>t.startsWith('"'+p.id+'"'))||
       steps.slice(i+1).some(step=>step.do?.type==='grow'&&step.do.target===scene.id&&
         (step.do.change?.some(m=>m.id===p.id)||step.do.add?.some(m=>anchored(m,p))))||
       scene.parts.some(m=>anchored(m,p)))return p
    const {w,h}=rectOf(p,{x:p.x,y:p.y})
    if(w>97||h>67)return p
    const x=Math.max(1+w/2,Math.min(99-w/2,p.x)),y=Math.max(1+h/2,Math.min(69-h/2,p.y))
    // Do not overwrite a dimension line or the interior of the diagram.
    if(scene.parts.some(m=>m.is==='line'&&m.x!==undefined&&m.y!==undefined&&m.x2!==undefined&&m.y2!==undefined&&
      Math.max(m.x,m.x2)>x-w/2&&Math.min(m.x,m.x2)<x+w/2&&
      Math.max(m.y,m.y2)>y-h/2&&Math.min(m.y,m.y2)<y+h/2))return p
    return {...p,x,y}
  })
  if(!checkGrow([],{add:parts}).length)return {...s,do:{...scene,parts}}
}
const anchored=(m:ScenePart,p:ScenePart)=>[m.about,m.from,m.to,m.on].includes(p.id)
