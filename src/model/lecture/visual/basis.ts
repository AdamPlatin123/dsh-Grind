/** A matrix acts on columns. A linearity identity with two '=' signs is
 * not a new system of scalar equations. Keep the original basis visible
 * until both columns have been introduced, without drawing their sum. */
import type { Element } from '../elements.js'
import type { PlaneAction, Step } from '../types.js'
import { apply, toMat, type Mat } from '../plane.js'
import { mathText } from '../chalk/math-expression.js'
import { readMatrix } from '../chalk/math-geometry-plan.js'
import { decimal } from '../chalk/math-lesson.js'

function notation(raw:string){
  const s=raw.replace(/\\begin\{[pbv]?matrix\}([\s\S]*?)\\end\{[pbv]?matrix\}/g,(_,body:string)=>{
    const rows=body.split(/\\\\/).map(row=>row.trim().split('&'))
    if(rows.length===2&&rows.every(row=>row.length===1))return '('+rows.join(',')+')'
    return '[['+rows.map(row=>row.join(',')).join('],[')+']]'
  })
  return mathText(s.replaceAll('₁','1').replaceAll('₂','2').replace(/e\s*_\s*\{?([12])\}?/gi,'e$1')
    .replace(/\\(?:vec|mathbf|boldsymbol|mathit)\s*\{(.*?)\}/g,'$1')
    .replace(/\$|\\[,;! ]/g,'')).replace(/\s+/g,' ')
}
function explicit(s:string):Mat|undefined{
  if(!/\[/.test(s))return
  const {matrix,rest}=readMatrix(s)
  if(!matrix||matrix.some(n=>!Number.isFinite(n))||/[\[\]]/.test(rest)||readMatrix(rest).matrix)return
  return toMat(matrix)
}
const match=(a:Mat,b:Mat)=>a.every((x,i)=>x===b[i])
const separate=/方程组|增广矩阵|消元|矩阵乘矩阵|换成|改成|改为|换一个|相似变换|换基|逆矩阵|转置|行向量|linear system|row vector|row reduction|change of basis|transpose|inverse matrix/i
const packet=(s:Step)=>notation([s.say,s.do?.type==='write'?s.do.text:
  s.do?.type==='derive'?s.do.lines.map(l=>l.tex).join('\n'):''].join('\n'))
const unit=[{x:1,y:0},{x:0,y:1}] as const
function basis(plane:PlaneAction,m?:Mat,prefix=''){
  return plane.vectors.length===2&&unit.every((v,i)=>{
    const e=plane.vectors.find(a=>{
      const key=notation(a.name).toLowerCase()
      return key===prefix.toLowerCase()+'e'+(i+1)||!prefix&&key===(i?'j':'i')
    })
    const t=m?apply(m,v):v
    return e&&!e.from&&!e.combo&&e.as!=='point'&&e.x===t.x&&e.y===t.y
  })
}
const column=new RegExp(String.raw`(?:[A-Z]\s*e([12])\s*(?:=|为|就是|是)[^()=]{0,12}|第([一二12])列\s*(?:是|为|=|:)?\s*)\(\s*(${decimal})\s*,\s*(${decimal})\s*\)`,'ig')
const wrong=(zh:boolean)=>zh?'请用原矩阵的第 1、2 列分别表示变换后的 e₁、e₂。':'Use the two columns of the original matrix as the images of e₁ and e₂.'
function agrees(s:string,m:Mat){
  const written=explicit(s)
  if(written?!match(written,m):/\[\s*\[/.test(s))return false
  for(const pair of s.matchAll(column)){
    const k=/[一1]/.test(pair[1]??pair[2]!)?0:1
    if(Number(pair[3])!==m[k]||Number(pair[4])!==m[2+k])return false
  }
  return true
}

export function basisStage(source:string,steps:readonly Step[],index:number,known:ReadonlyMap<string,Element>,
  latest:string,id:()=>string):Step|string|undefined {
  const step=steps[index],action=step?.do
  if(!step||step.beside||step.accent||action&&action.type!=='derive'&&action.type!=='write')return
  if(!/矩阵|线性代数|线性变换|基向量|matrix|linear (?:map|algebra|transformation)|\[\s*\[/i.test(source)||separate.test(source))return
  const original=notation(source),matrix=explicit(original)
  if(!matrix)return
  const zh=/[\u4e00-\u9fff]/.test(source),s=packet(step)
  if(separate.test(s))return
  // A matrix already written out is a complete setup. The next original
  // diagram supplies the basis. Do not pre-show a determinant or an answer.
  const next=steps[index+1]?.do
  if(action?.type==='write'&&next?.type==='plane'&&basis(next)&&explicit(s)&&
    !/Ae[12]|交点|变换后|坐标为|after mapping/i.test(s))
    return agrees(s,matrix)?step:wrong(zh)

  const shown=known.get(latest)
  if(shown?.type!=='plane')return
  const text=s.replace(/\s|[·*]/g,'')
  const named=original.match(/([A-Z])\s*=\s*\[/)?.[1]
  const name=text.match(/([A-Z])e[12]/)?.[1]??named??'A'
  if(named&&name!==named||[...text.matchAll(/([A-Z])e[12]/g)].some(x=>x[1]!==name))return
  const transformed=basis(shown,matrix,name)||basis(shown,matrix)&&steps.slice(0,index).some(s=>
    s.do?.type==='transform'&&s.do.target===shown.id&&match(toMat(s.do.matrix),matrix))
  if(!transformed&&!basis(shown))return
  const columns=text.includes(name+'e1')&&text.includes(name+'e2')||/第一列/.test(s)&&/第二列/.test(s)
  const linear=/线性组合|倍数|数乘|相加|分量|任意一点|linear combination|linearity/i.test(s)&&/e1/i.test(s)&&/e2/i.test(s)
  if(!columns&&!linear||/(?:^|[^\w])(?:[+-]?\d*)?[xy][+-]\d*[xy]=[-+]?\d/.test(text))return
  if(!agrees(s,matrix))return wrong(zh)
  // Refuse swapped assignments even when the numerical matrix is right.
  for(const m of text.matchAll(/([A-Z]?)\(x,y\)=([xy][A-Z]?e[12][-+][xy][A-Z]?e[12])/g)){
    const a='x'+m[1]+'e1',b='y'+m[1]+'e2'
    if(m[2]!==a+'+'+b&&m[2]!==b+'+'+a)return wrong(zh)
  }
  if(!columns||transformed)return {...step,beside:{type:'show',target:shown.id}}
  // A transform also moves the square. Do not reveal the student's task, or
  // apply the matrix twice when the author has already scheduled that move.
  const reserved=steps.slice(index+1).some(({do:a})=>a?.type==='ask'||a&&'guess' in a&&a.guess||
    a?.type==='transform'&&a.target===shown.id)
  if(!action&&matrix.every(n=>Math.abs(n)<=10)&&!reserved)
    return {...step,do:{type:'transform',target:shown.id,matrix:[...matrix]}}
  if(matrix.some(n=>Math.abs(n)>100))return
  const vectors=unit.map((v,i)=>({name:name+'e'+(i+1),label:name+(i?'e₂':'e₁'),...apply(matrix,v)}))
  return {...step,beside:{type:'plane',id:id(),vectors,label:zh?'变换后的两根基向量':'Images of the basis vectors'}}
}
