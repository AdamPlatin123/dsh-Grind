import type {Action} from '../types.js'
import {resistorDrawing} from './signalguide-board-dc.js'
import {gateDrawing} from './signalguide-board-logic.js'
import {rayDrawing} from './signalguide-board-ray.js'

function plain(s:string){
  return s.normalize('NFKC').replace(/\\(?:mathrm|text)\{([A-Za-zΩ]+)}/g,'$1')
    .replace(/\\Omega\b/g,'Ω').replace(/\^\{?\\circ\}?/g,'°')
    .replace(/\\[,;!]|[$\x60]/g,' ').replace(/\bR\s*[_ ]\s*\{?(\d{1,2})\}?/gi,'R$1')
    .replace(/\s+/g,' ').trim()
}

const omit=/无需|不用|不要|不必|别画|不画|不需要|暂不|稍后|下[节次]|怎么读|怎么写|是什么意思|定义是什么|翻译|拼写|\b(?:skip|without drawing|no (?:drawing|diagram)|do not|don't|next lesson|translate|pronounce)\b/i
const circuitKinds=new Set(['wiring','circuit','schematic','structure','logic','process','equivalent'])
const lightKinds=new Set(['wave','ray','space','geometry','optics','light','path'])

/** The intent layer has already selected this step. Only the nearest single
 * statement may supply missing conditions. A model hint never supplies data. */
export function electricalDrawing(kind:string,models:readonly string[],line:string,context:readonly string[],id:string,zh:boolean):Action|undefined{
  if(!/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(id)||!line.trim()||line.length>900)return
  const now=plain(line)
  if(omit.test(now))return
  // Do not turn, for instance, a vocabulary question about "refraction"
  // into a repeat of the previous ray diagram.
  const drawing=/画|标出|电路图|接入|接到|连线|看.{0,6}(?:图|光线|电路)|入射角|\b(?:draw|sketch|connect|wire|diagram|angle of incidence)\b/i
  const previous=drawing.test(now)?context[0]??'':''
  const near=previous.length<=900&&!omit.test(previous)?plain(previous):''
  if(lightKinds.has(kind)||models.includes('ray'))return rayDrawing(now,near,id,zh)
  if(circuitKinds.has(kind)||models.some(m=>m==='netfold'||m==='cmosgate')){
    return gateDrawing(now,near,id,zh)??resistorDrawing(now,near,id,zh)
  }
  return
}
