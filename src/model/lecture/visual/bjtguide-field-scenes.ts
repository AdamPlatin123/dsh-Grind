import type {SceneAction,ScenePart} from '../scene.js'

const text=(id:string,x:number,y:number,value:string,note?:string):ScenePart=>({
  id,is:'text',x,y,text:value,...(note?{note}:{}),
})
const circle=(id:string,x:number,y:number,r:number):ScenePart=>({id,is:'shape',x,y,r})
const line=(id:string,x:number,y:number,x2:number,y2:number):ScenePart=>({id,is:'line',x,y,x2,y2})

// 两轨各按自身峰值归一。横向截取一周，不假设题目的初相位或振幅。
// 画板中央对应 θ = 3π/4。把上轨每一段绕画板中心转半周，
// 下轨即 −sin(3π/2 − θ) = cos θ。这样同一帧能放下两条轨迹，过零点、极值点都取到。
export function springPhase(id:string,zh:boolean):SceneAction{
  const X=(k:number)=>17+66*k/16,Y=(k:number)=>21-9*Math.sin((k-2)*Math.PI/8)
  const parts:ScenePart[]=[
    text('phase',50,5,zh?'理想简谐 · v 超前 x ¼ 周期':'SHM · v leads x by T/4'),
    text('x',8,21,'x(t)',zh?'位移':'Disp.'),text('v',8,49,'v(t)',zh?'速度':'Vel.'),
    {...line('timeX',16,21,92,21),look:'faint',arrow:true},
    {...line('timeV',16,49,92,49),look:'faint',arrow:true},
    {...line('positive',X(2),17,X(2),42),look:'ghost',tone:'mine'},
    {...line('negative',X(10),17,X(10),60),look:'ghost',tone:'mine'},
  ]
  for(let k=0;k<16;k++){
    parts.push({...line('phase'+k,X(k),Y(k),X(k+1),Y(k+1)),around:2})
  }
  parts.push(text('speed',50,65,zh?'经过平衡位置时，速率最大':'At x = 0, speed peaks'))
  return {type:'scene',id,parts,label:zh?'理想弹簧振子 · 位移和速度按各自峰值归一':'Ideal spring · normalized x and v'}
}

export function radialField(id:string,zh:boolean,positive:boolean):SceneAction{
  const label=positive?(zh?'正点电荷的电场线':'Positive point charge'):(zh?'负点电荷的电场线':'Negative point charge')
  const parts:ScenePart[]=[
    text('field',50,5,label),
    {...circle('charge',50,35,5.3),look:'bright',...(positive?{tone:'mine'}:{})},
    text('sign',50,35,positive?'+':'−'),
  ]
  // 同心径向半直线，箭头放在线中。电场线在图外仍延续，箭长不表示场强。
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4, X=(r:number)=>50+r*Math.cos(angle),Y=(r:number)=>35+r*Math.sin(angle)
    const from=positive?6.6:25,to=positive?25:6.6
    parts.push({...line('ray'+i,X(from),Y(from),X(to),Y(to)),look:'faint'})
    parts.push({...line('field'+i,X(from),Y(from),X(positive?18:13),Y(positive?18:13)),arrow:true})
  }
  parts.push(text('direction',50,65,positive?(zh?'电场由中心径向向外':'Radially outward'):(zh?'电场沿径向指向中心':'Radially inward')))
  return {type:'scene',id,parts,label}
}

// 默认从 N 极一侧沿轴看同一线圈。外场入纸面且磁通增加，闭合线圈的感应场出纸面。
// 换到另一面看，叉、点和电流箭头必须一起反过来。画布的 y 坐标向下增加。
export function approachingPole(id:string,zh:boolean,opposite:boolean,side?:'left'|'right'):SceneAction{
  const where=side?(zh?(side==='left'?'左侧':'右侧'):side):opposite?(zh?'背面':'back'):(zh?'N 极侧':'N')
  const title=zh?`N 极靠近 · 从${where}看`:`N nears · view from ${where}`
  const parts:ScenePart[]=[text('view',50,5,title)]
  function face(name:string,x:number,into:boolean,source:string,direction:string){
    parts.push(text(name+'Name',x,14,source),circle(name,x,34,15),circle(name+'Field',x,34,5.5))
    if(into)parts.push(line(name+'CrossA',x-2.7,31.3,x+2.7,36.7),line(name+'CrossB',x-2.7,36.7,x+2.7,31.3))
    else parts.push({...circle(name+'Dot',x,34,1.2),look:'bright'})
    parts.push(text(name+'Dir',x,54,direction))
  }
  face('applied',25,!opposite,zh?'磁铁的外场':'Magnet field',opposite?
    (zh?'出纸面，增强':'B out · rising'):(zh?'入纸面，增强':'B in · rising'))
  face('induced',75,opposite,zh?'闭合线圈':'Closed loop',opposite?
    (zh?'感应场入纸面':'Induced B in'):(zh?'感应场出纸面':'Induced B out'))
  const dx=opposite?-4.6:4.6,y=34-Math.sqrt(15**2-dx**2)
  parts.push({...line('current',75+dx,y,75-dx,y),arrow:true,around:4,about:'induced'})
  parts.push(text('sense',50,65,opposite?(zh?'闭合时电流顺时针':'Current is clockwise'):
    (zh?'闭合时电流逆时针':'Counterclockwise current')))
  return {type:'scene',id,parts,label:zh?`N 极沿轴靠近 · 从${where}看线圈`:`N approaches axially · view from ${where}`}
}
