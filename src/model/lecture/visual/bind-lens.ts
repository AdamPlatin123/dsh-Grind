import { Conditions } from './bind-core.js'
import { dot, pointer, scene, segment, tag, type Sketch } from './sketch-common.js'

/** One thin converging lens. Keep all three lengths distinct. Object height
 * and the screen position must never become the object distance. */
export function lensInput(text:string) {
  const c=new Conditions(text)
  c.reject(/凹透镜|透镜组|双透镜|两(?:块|只|片|个)透镜|第二(?:块|只|片|个)透镜|厚透镜|虚物|(?:diverging|thick|second|concave) lens|virtual object|two lenses/i,
    '这里只能表示单个薄凸透镜和实物','Requires a single thin converging lens and a real object')
  for(const q of c.facts){
    const before=q.left.split(/[,。;?!\n]/).at(-1)?.trim()??''
    const after=q.right.trimStart()
    if(/(?:焦距\s*f?|focal(?: length)?|(?<![\w])f)\s*(?:=|:|为|是|取|等于|is|of)?$/i.test(before)||
      /^(?:的焦距|focal length\b(?!\s*(?:=|is|of|\d)))/i.test(after))c.take('focal','cm',q)
    else if(/(?:物距\s*u?|object distance|(?<![\w])u)\s*(?:=|:|为|是|取|等于|is|of)?$/i.test(before)||
      /(?:透镜|镜片)(?:的)?(?:前面?|左侧|左边|前方)$/.test(before)||
      /(?:物体|蜡烛|小旗|物点|物端|烛焰|灯泡).{0,6}(?:距|离)(?:离)?(?:薄|凸|薄凸)?透镜(?:正好|有|为)?$/.test(before)||
      /^in front of (?:the |a )?(?:converging |convex |thin )*lens\b/i.test(after))c.take('distance','cm',q)
  }
  return c.finish({distance:[0.1,1000],focal:[0.1,500]})
}

// A definition of f is not the answer for an object at finite u. The
// picture at this line should reveal only the focus, not the solution.
export const describesFocus=(s:string)=>/(?:平行.{0,8}(?:主光轴|光线|光束|入射)|平行光|parallel (?:rays?|light|to the (?:principal |optical )?axis))/i.test(s)&&
  /(?:焦距|焦点|汇到|会聚|汇聚|聚在|focus|focal|converge)/i.test(s)&&
  !/像距|倒立|虚像|正立|放大率|并不|不是|不平行|image distance|magnification|not parallel/i.test(s)

export function focusSketch(q:Sketch) {
  if(!describesFocus(q.line))return
  const context=[q.line,...q.context].join('\n')
  if(!/凸透镜|会聚透镜|(?:converging|convex) lens/i.test(context)||/反射镜|从右|发散透镜|球差|mirror|from the right|aberration/i.test(context))return
  const input=lensInput(context)
  if(input.status==='conflict')return
  const f=input.params.find(p=>p.key==='focal')?.value
  if(f===undefined)return
  // Normalised to one focal length. Heights are schematic, not the
  // object's height. Both rays cross the axis exactly at F.
  const x=44,y=33,F=81
  return scene(q,q.zh?'平行光通过薄凸透镜 · 近轴示意':'Parallel rays · paraxial sketch',[
    segment('axis',4,y,96,y,{look:'faint'}),
    pointer('lensTop',x,y,x,8),pointer('lensBase',x,y,x,57),
    ...[-1,1].flatMap((sign,i)=>{
      const row=y+sign*13
      return [pointer('in'+i,6,row,x,row),segment('out'+i,x,row,F,y,{thick:true})]
    }),
    tag('parallel',21,11,q.zh?'平行光':'Parallel'),dot('focus',F,y),tag('F',F+3,y-6,'F'),
    segment('length',x,61,F,61),segment('zero',x,59,x,63),segment('end',F,59,F,63),
    tag('f',(x+F)/2,66,'f = '+f+' cm'),
  ])
}
