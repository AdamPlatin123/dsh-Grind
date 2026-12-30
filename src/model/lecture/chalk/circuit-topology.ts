import type { Given } from './circuit-values.js'
import type { Part } from './types.js'

interface Bundle { series:boolean; members:(Bundle|Part)[] }
function isBundle(v:Bundle|Part):v is Bundle {return Array.isArray(v.members)&&typeof v.series==='boolean'}

/** Compile arbitrary nestings to the same named terminals used for hand edits.
 * Only names created here are internal nodes; equivalent resistance is never a replacement for the branches. */
function wire(root:Bundle,a:string,b:string,except:string[]){
  const out:Part[]=[],names=new Set([...except,a,b])
  let serial=0
  function next(){
    let name:string
    do {name=serial<14?String.fromCharCode(65+serial):'N'+serial;serial++} while(names.has(name))
    names.add(name)
    return name
  }
  function join(child:Bundle|Part,x:string,y:string){
    if(!isBundle(child)){out.push({...child,a:x,b:y});return}
    let left=x
    child.members.forEach((item,i)=>{
      const right=child.series&&i<child.members.length-1?next():y
      join(item,left,right)
      if(child.series)left=right
    })
  }
  join(root,a,b)
  return out
}
export const parallel=/并联|并接|并在|并上|并(?=\s*[(\dR])|并一个|并一只|分流|并成|∥|\/\/|parallel\b/i
export const series=/串联|串接|串在|串上|串(?=\s*[(\dR])|串入|串个|串一个|串只|串成|分压器|串一个|series\b|voltage divider/i
const both=/并联|并接|并在|并上|并(?=\s*[(\dR])|并一个|并一只|并成|∥|\/\/|parallel\b|串联|串接|串在|串上|串(?=\s*[(\dR])|串入|串个|串一个|串只|串成|series\b/gi
const group=(s:boolean,members:(Part|Bundle)[])=>({series:s,members})

/** Parentheses and explicit R identifiers remove ambiguity in a mixed network.
 * No electrical precedence is silently assigned to a plain juxtaposition. */
function expression(text:string,rs:Part[]){
  const words:string[]=text.match(/[rR](?:\d+|in|out|f|g|L|s|a|b)(?![a-zA-Z0-9])|\+|∥|\/\/|[()]/g)??[]
  const keys=words.filter(x=>/^r/i.test(x))
  if(keys.length<rs.length)return
  const index=words.lastIndexOf(keys[keys.length-rs.length]!)
  if(index<0)return
  let start=index
  while(words[start-1]==='(')start--
  const tokens=words.slice(start)
  if(!tokens.some(k=>['∥','+','//'].includes(k)))return
  let i=0
  const used=new Set<string>()
  function parse():Bundle|undefined{
    const members:(Bundle|Part)[]=[]
    let op:boolean|undefined
    while(i<tokens.length){
      const token=tokens[i++]!
      if(token==='('){
        const child=parse()
        if(!child||tokens[i++]!==')')return
        members.push(child)
      }else{
        const p=rs.find(r=>r.id.toLowerCase()===token.toLowerCase())
        if(!p||used.has(p.id))return
        used.add(p.id)
        members.push(p)
      }
      if(i===tokens.length||tokens[i]===')')return group(op??true,members)
      const sign=tokens[i++]!
      if(!['+','∥','//'].includes(sign))return
      if(op!==undefined&&op!==(sign==='+'))return
      op=sign==='+'
    }
    return
  }
  const parsed=parse()
  if(i===tokens.length&&used.size===rs.length)return parsed
}

function infer(text:string,rs:Part[],g:Given[]):Bundle|undefined{
  if(rs.length===1)return group(true,rs)
  const t=text.replace(/串并联|并串联/g,'   ')
  const byId=expression(t,rs)
  if(byId)return byId
  const p=parallel.test(t),s=series.test(t)
  if(p!==s)return group(s,rs)
  if(!p||rs.length<3)return
  // An unambiguous pair of operations, such as "R1 and R2 in parallel,
  // then in series with R3" or "R1 串联 (R2 与 R3 并联)".
  let order=rs
  const positions=g.filter(x=>x.unit==='Ω').map(x=>x.start)
  const refs=[...t.matchAll(/(?<![a-zA-Z0-9])[rR](?:\d+|in|out|f|g|L|s|a|b)(?![a-zA-Z0-9])/g)]
    .filter(x=>x.index>=(g.filter(x=>x.unit==='Ω').at(-1)?.end??0))
  const hits=refs.map(m=>rs.find(x=>x.id.toLowerCase()===m[0].toLowerCase()))
  if(hits.length===rs.length&&hits.every(Boolean)&&new Set(hits).size===hits.length){
    order=hits as Part[]
    refs.forEach((v,i)=>{positions[i]=v.index})
  }
  const ops=[...t.matchAll(both)].map(m=>({series:m[0]==='串'||series.test(m[0]),before:positions.filter(v=>v<m.index).length,pos:m.index}))
  if(ops.length!==2||ops[0]!.series===ops[1]!.series)return
  const [u,v]=ops as [typeof ops[number],typeof ops[number]]
  const n=rs.length
  if(u.before>1&&u.before<n&&(v.before===u.before||v.before===n)){
    return group(v.series,[group(u.series,order.slice(0,u.before)),...order.slice(u.before)])
  }
  if(u.before===1&&v.before>=1&&v.before<=n){
    const english=/\b(in|with)\b/i.test(t)
    if(english&&v.before===2&&!/\(|pair|branch|combination|group/i.test(t.slice(u.pos,v.pos)))return
    return group(u.series,[order[0]!,group(v.series,order.slice(1))])
  }
  if(u.before===0&&v.before===n-1&&v.before>1)return group(v.series,[group(u.series,order.slice(0,n-1)),order[n-1]!])
  return
}
export function layoutRs(text:string,rs:Part[],g:Given[],a='P',b='0'){
  const root=infer(text,rs,g)
  if(!root)throw Error('请说明哪些电阻串联、哪些并联，或写出每个元件两端的节点。 / Name the series and parallel groups or give both terminals of each part.')
  return wire(root,a,b,['0','P'])
}

export function bridge(rs:Part[]){
  if(rs.length!==4&&rs.length!==5)throw Error('请给出四个桥臂和中间支路的接法 / specify the four arms and the middle branch')
  return rs.map((p,i)=>({...p,a:['P','A','P','B','A'][i]!,b:['A','0','B','0','B'][i]!}))
}
