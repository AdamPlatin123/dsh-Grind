import {frame} from '../chalk/linear-core.js'
import type {Chalk} from '../chalk/types.js'
import type {Element} from '../elements.js'
import {stepActions,type Step} from '../types.js'

/** After a stack is empty the reason the bottom plate had to wait has
 * disappeared with it. Recall the actual starting scene, not a second
 * numerical example. Only an unambiguous row/column emptied from one
 * end in the order just shown supports this explanation. */
export function storedOrder(steps:readonly Step[],index:number,shown:Element|undefined,id:()=>string,zh:boolean):Step|undefined {
  const step=steps[index],term=step?.do
  if(shown?.type!=='scene'||!step||step.beside||step.accent||term?.type!=='term')return
  const stack=/^(?:栈|堆栈|stack)$/i.test(term.word)
  if(!stack&&!/^(?:队列|queue)$/i.test(term.word))return
  if(!(stack?/最上|上面|最底|顶端|栈顶|后进先出|top|bottom|LIFO/i:/队首|最前|队头|先进先出|front|first in|FIFO/i).test(step.say))return
  const past=steps.slice(0,index).flatMap(stepActions)
  const start=past.findIndex(a=>a.type==='scene'&&a.id===shown.id)
  const scene=past[start]
  if(!scene||scene.type!=='scene')return
  const axis=stack?'y':'x',fixed=stack?'x':'y'
  const order=scene.parts.slice()
  if(order.length<2||order.length>18||order.some(p=>!['thing','box','block'].includes(p.is)||!p.text||
    p.look==='gone'||p[axis]===undefined||p[fixed]===undefined||p[fixed]!==order[0]![fixed]))return
  order.sort((a,b)=>a[axis]!-b[axis]!)
  if(order.some((p,i)=>i>0&&p[axis]===order[i-1]![axis]))return
  let n=0
  for(const a of past.slice(start+1)){
    if(a.type!=='grow'||a.target!==shown.id||a.spread||a.clear||a.add?.some(p=>p.is!=='text'))return
    for(const m of a.change??[]){
      if(m.look!=='gone'||m.id!==order[n]?.id||Object.keys(m).length!==2)return
      n++
    }
  }
  if(n!==order.length||shown.parts.some(p=>order.some(o=>p.id===o.id)&&p.look!=='gone'))return
  const parts=scene.parts.map(p=>p.id===order[0]!.id?{...p,look:'bright' as const}:p)
  const label=zh?'取出前 · 从这里开始':'Before removal · Start here'
  return {...step,beside:{...scene,id:id(),parts,label}}
}

/** “Behind X” could mean anywhere after X, even with several intervening
 * arrivals. Name the immediate predecessor of a just-enqueued item only
 * when the labels are unique and the utterance actually refers to it. */
export function queueNeighbour(scene:Chalk,say:string): string|undefined{
  if(scene.domain!=='linear'||scene.guess||/[?？]|如果|假如|不是|并非|没有|不能|别把|猜|以为/.test(say))return
  const {event,lanes}=frame(scene)
  if(event?.kind!=='put')return
  const row=lanes.find(l=>l.kind==='queue')?.items
  if(!row||row.length<3||new Set(row.map(x=>x.text)).size!==row.length)return
  const end=row.at(-1)!.text,prior=row.at(-2)!.text
  if(!say.includes(end)||row.some(x=>!/^[\p{L}\p{N}_.-]{1,18}$/u.test(x.text)))return
  const m=/(?:队列|入队)[^；;。，,]{0,8}?(?:排到|排在|跟在|紧挨着)\s*([\p{L}\p{N}_.-]{1,18})\s*(?:的)?后(?:面|边)/u.exec(say)
  if(!m||!row.slice(0,-2).some(x=>x.text===m[1]))return
  return say.replace(m[0],()=>m[0].replace(m[1]!,prior))
}
