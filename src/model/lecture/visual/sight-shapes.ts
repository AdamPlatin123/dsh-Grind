import type { PlaneAction, SceneAction } from '../types.js'
import type { ScenePart } from '../scene.js'
import { dot, pointer, scene, segment, tag, type Sketch } from './sketch-common.js'

const unit:Record<string,number>={mm:1,cm:10,m:1000,毫米:1,厘米:10,米:1000}
const length=/(内|外|inner|outer)\s*(半径|直径|径|radius|diameter)\s*(?:是|为|等于|=|:|of|is)?\s*(\d+(?:\.\d+)?)\s*(毫米|厘米|米|mm|cm|m)(?![\w/])/gi

/** 截面上用实长比。沿法线逐条求阴影线和两个圆的交点，空孔不下笔。 */
export function annulus(q:Sketch):SceneAction|undefined{
  const s=q.line.normalize('NFKC')
  if(!/圆管|圆环|空心轴|圆筒|空心圆柱|圆形空心|annulus|tube|hollow (?:shaft|cylinder)/i.test(s)||
    !/截面|断面|垂直.{0,7}(?:轴|切)|横切|环形|annul|(?:transverse|cross).?section/i.test(s)||
    /偏心|斜[切截]|纵[向切剖截]|椭圆|方管|薄壁近似|缺口|扭矩|切应力|缺[角口]|inclined|eccentric|ellips|sheart?|longitudinal/i.test(s))return
  const dims=[...s.matchAll(length)].map(m=>{
    const name=m[1]!,kind=m[2]!,dim=m[3]!,u=m[4]!.toLowerCase()
    const radius=Number(dim)*unit[u]!*(/半径|radius/i.test(kind)?1:.5)
    const measure=/半径|radius/i.test(kind)?'R':'⌀'
    return {outer:/外|outer/i.test(name),radius,txt:measure+' '+dim+' '+u}
  })
  // 给的是不完整尺寸或附带其他量时，不擅取内外径比。
  if(dims.length!==2||/\d/.test(s.replace(length,'')))return
  const inner=dims.find(m=>!m.outer),outer=dims.find(m=>m.outer)
  if(!inner||!outer||!(outer.radius>inner.radius&&inner.radius>0)||outer.txt.length>15||inner.txt.length>15)return
  const R=25,r=R*inner.radius/outer.radius
  if(!(r>=1&&r<24.4))return
  const ox=31,oy=35
  const parts:ScenePart[]=[{id:'outer',is:'shape',x:ox,y:oy,r:R},{id:'bore',is:'shape',x:ox,y:oy,r,look:'bright'}]
  const line=(u:number,v:number,w:number)=>{
    const h=Math.SQRT1_2
    parts.push(segment('h'+parts.length,ox+(u+v)*h,oy+(u-v)*h,ox+(u+w)*h,oy+(u-w)*h,{look:'faint'}))
  }
  for(let n=-4;n<=4;n++) {
    const u=R*n/4.5, full=Math.sqrt(R*R-u*u)
    if(Math.abs(u)>=r)line(u,-full,full)
    else {
      const hole=Math.sqrt((r-u)*(r+u))
      line(u,-full,-hole)
      line(u,hole,full)
    }
  }
  const lead=(key:string,ratio:number,y:number,txt:string,up:boolean)=>{
    const dx=Math.cos(.45)*ratio,dy=Math.sin(.45)*ratio
    parts.push(segment('l'+key,ox+dx,oy+(up?-dy:dy),62,y,{look:'bright'}),tag(key,79,y,txt))
  }
  lead('outside',R,17,outer.txt,true)
  lead('inside',r,52,inner.txt,false)
  return scene(q,q.zh?'垂直于轴线的截面 · 斜线是材料':'Transverse section · hatching shows material',parts)
}

type Axis={x:number;y:number}
const bearings:readonly [RegExp,Axis][]=[
  [/(?:向|朝|往)右|right(?:ward)?\b/i,{x:1,y:0}],
  [/(?:向|朝|往)左|left(?:ward)?\b/i,{x:-1,y:0}],
  [/(?:向|朝|往)上|up(?:wards?)?\b/i,{x:0,y:1}],
  [/(?:向|朝|往)下|down(?:wards?)?\b/i,{x:0,y:-1}],
]
export function direction(line:string):Axis|undefined{
  if(/左[上右下]|右[上下]|斜向|[左上右下]方|分解|相反|转过|夹角|偏[向转]|倾斜|顺时针|角度|弧度|[°度]|指向纸|不是|并非|改为|diagonal|rotate|angle|opposite|not /i.test(line))return
  const directions=bearings.filter(([re])=>re.test(line))
  return directions.length===1?directions[0]![1]:undefined
}
const newtons=/(?<![\d+\-−./])(\d+(?:\.\d+)?)\s*(?:N|牛顿?|newtons?)(?![a-zA-Z/])/gi
const kinds:[RegExp,string,string][]=[
  [/重力|weight|gravity/i,'重力','Weight'],[/拉力|tension|pull/i,'拉力','Pull'],[/推力|push/i,'推力','Push'],
  [/支持力|normal force/i,'支持力','Normal force'],[/摩擦力|friction/i,'摩擦力','Friction'],[/合外力|net force/i,'合外力','Net force'],
]

/** 只讲一支力箭头。还涉及接触面、平衡、合成、分解等时交回完整受力图。 */
export function singleForce(q:Sketch):SceneAction|PlaneAction|undefined {
  const s=q.line.normalize('NFKC')
  const dir=direction(s)
  if(!dir||/受力图|受力分析|桌|斜面|分力|两个力|分别|弹簧|滑轮|杠杆|转矩|多大|未知|可能|[?？]|free.body|incline|table|ramp|both/i.test(s))return
  const forces=kinds.filter(([re])=>re.test(s))
  const fact=[...s.matchAll(newtons)]
  const named=s.match(/(?<![A-Za-z])([FG]\d?)(?![A-Za-z])/i)?.[1]
  const other=s.replace(newtons,'').replace(/\b[FG]\d?\b/g,'')
  if(!(forces.length||named)||forces.length>1||fact.length>1||/\d|[负−]|[-+]\s*\d/i.test(other))return
  const name=forces[0]?.[q.zh?1:2]??named!
  if(forces[0]?.[1]==='重力'&&dir.y!==-1)return
  const value=fact[0]?.[1]
  if(value!==undefined){
    const v=Number(value)
    if(!(v>=.01&&v<=100)||Math.abs(v*100-Math.round(v*100))>1e-9)return
    const sym=named??(name==='重力'||name==='Weight'?'G':'F')
    return {type:'plane',id:q.id,label:q.zh?'力的方向 · 单位 N':'Direction of force · N',
      vectors:[{name:sym,label:sym+' / N',x:dir.x*v,y:dir.y*v}]}
  }
  const x=50-dir.x*23,y=34+dir.y*21
  return scene(q,q.zh?'力的方向 · 长度示意':'Direction only · length to illustrate',[
    {...dot('origin',x,y),r:2},pointer('arrow',x,y,50+dir.x*23,34-dir.y*21),
    tag('name',dir.x?50:68,dir.x?21:34,name),
  ])
}

const voltage=/(?<![\d.\/])([+-]?\d+(?:\.\d+)?)\s*(mV|V|毫伏|伏特?)(?![a-zA-Z/])/g
const width=/(?<![\d.+\-\/])(\d+(?:\.\d+)?)\s*(ns|ms|μs|us|s|毫秒|微秒|秒)(?![a-zA-Z/])/g
/** 三个电平与一个时宽都来自同一句，只标脉宽，不补周期或重复次数。 */
export function pulse(q:Sketch):SceneAction|undefined {
  const s=q.line.normalize('NFKC').replace(/µ/g,'μ').replace(/−/g,'-')
  if(!/跳|升|跌|跃|回到|回落|返回|脉宽|rises?|falls?|jumps?|returns?/i.test(s)||
    /周期|占空比|时钟|延迟|相位|正弦|正负|指数|斜坡|锯齿|上升时间|下降时间|持续振[荡动]|periodic|delay|duty|sine/i.test(s))return
  const volts=[...s.matchAll(voltage)], w=[...s.matchAll(width)]
  if(volts.length!==3||w.length!==1||/\d/.test(s.replace(voltage,'').replace(width,'')))return
  const [a,b,c]=volts.map(m=>Number(m[1])*(/毫伏|mV/.test(m[2]!)? .001 : 1))
  const m=w[0]!
  if(a!==c||a===b||!Number.isFinite(a!+b!)||!(Number(m[1])>0&&Number.isFinite(Number(m[1])))||
    m.index!<volts[1]!.index!||m.index!>volts[2]!.index!)return
  const y=a!<b!?45:19,other=64-y
  if(a!>b!&&/跃升|跳高|回落|rises?/i.test(s)||a!<b!&&/跳低|跌至|falls? to/i.test(s))return
  const ink={look:'bright' as const,thick:true}
  return scene(q,q.zh?'单个矩形脉冲 · 时间向右':'Single pulse · time increases to the right',[
    tag('level',11,y,volts[0]![0]),tag('peak',11,other,volts[1]![0]),
    segment('ref',23,other,93,other,{look:'ghost'}),segment('bound',23,y,93,y,{look:'ghost'}),
    segment('base',23,y,36,y,ink),segment('front',36,y,36,other,ink),segment('top',36,other,78,other,ink),
    segment('back',78,other,78,y,ink),segment('end',78,y,93,y,ink),
    segment('start',36,49,36,58),segment('stop',78,49,78,58),
    pointer('first',48,54,36,54),pointer('last',66,54,78,54),tag('time',57,54,m[0]),
  ])
}
