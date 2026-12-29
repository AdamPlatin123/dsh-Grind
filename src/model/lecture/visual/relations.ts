/** 只画从原话能推出的方向、连接与先后。不从任意一个实验的起始值杜撰一组题设。 */
import type { Action } from '../types.js'
import type { ScenePart } from '../scene.js'
import { held, scene, segment, pointer, dot, tag, type Sketch } from './sketch-common.js'
import type { Demand } from './demand.js'

const dividing = /有丝分裂|mitosis|mitotic/i
function sisters(q: Sketch):Action|undefined {
  // 只放大看一条复制过的染色体，着丝粒分开后每个子染色体各自向一极。
  const s=q.line
  const mid=/中期|赤道板|metaphase/i.test(s),late=/后期|向两极|anaphase/i.test(s)
  if(!mid&&!late || /减数|联会|纺锤体异常|数目|染色体数|几条|染色单体数|几对|\d+\s*[对个条]|meiosis|how many/i.test(s))return
  const parts:ScenePart[]=[
    tag('metaphase',25,7,q.zh?'中期 · 排在中央':'Metaphase'),
    tag('anaphase',75,7,q.zh?'后期 · 各向一极':'Anaphase'),
    segment('border',50,15,50,53,{look:'faint'}),
    segment('equator',25,16,25,52,{look:'ghost'}),
    segment('left',18,21,32,47,{thick:true,look:'bright'}),
    segment('right',18,47,32,21,{thick:true,look:'bright'}),
    dot('together',25,34),
    tag('joined',25,57,q.zh?'着丝粒相连':'Joined'),
    tag('apart',75,57,q.zh?'着丝粒分开':'Separated'),
  ]
  for(const k of [-1,1]) {
    const x=75+k*10,b=75+k*3,name=k>0?'r':'l'
    parts.push(segment(name+'a',b,23,x,34,{thick:true,look:'bright'}),
      segment(name+'b',x,34,b,45,{thick:true,look:'bright'}),dot(name+'c',x,34),
      pointer(name+'pole',x+2*k,34,x+10*k,34))
  }
  return scene(q,q.zh?'有丝分裂 · 跟着一条复制后的染色体看':'Mitosis · following one replicated chromosome',parts)
}

function axis(q:Sketch):Action|undefined {
  const s=q.line
  if(!/地轴|自转轴|axial tilt|earth.?s axis/i.test(s)||!/公转|另一边|倾斜|平行|绕日|四季|指向|direction|parallel|orbit/i.test(s)) return
  if(/纬度|太阳高度|直射点|极昼|昼长|改变倾角|改成|假如|假设|\d+\s*[°度]|latitude|what if|alter|change the tilt/i.test(s))return
  // 从南北向且经过太阳的平面看两至日。两根北向轴在空间平行。
  const theta=23.4*Math.PI/180
  const parts:ScenePart[]=[
    {is:'shape',id:'sun',x:50,y:34,r:5,look:'bright'},tag('sunName',50,48,q.zh?'太阳':'Sun'),
    pointer('west',43,34,34,34,{look:'plain'}),pointer('east',57,34,66,34,{look:'plain'}),
    tag('same',50,6,q.zh?'北端始终朝同一方向':'Both north poles point the same way'),
    tag('left',19,61,q.zh?'北半球 · 夏至':'N · June'),
    tag('right',81,61,q.zh?'北半球 · 冬至':'N · December'),
  ]
  for(const x of [19,81]) {
    const dx=18*Math.sin(theta),dy=18*Math.cos(theta)
    parts.push({is:'shape',id:'earth'+x,x,y:34,r:12},
      segment('eq'+x,x-12*Math.cos(theta),34-12*Math.sin(theta),x+12*Math.cos(theta),34+12*Math.sin(theta),{look:'faint'}),
      pointer('axis'+x,x-dx,34+dy,x+dx,34-dy),tag('north'+x,x+dx+5,16,'N'))
  }
  return scene(q,q.zh?'地轴与公转 · 南北剖面，大小和距离示意':'Earth’s axis · sizes and distances not to scale',parts)
}

function collision(q:Sketch):Action|undefined {
  const s=q.line
  if(!/(?:印度|印澳).{0,18}(?:欧亚|亚欧)|(?:欧亚|亚欧).{0,18}(?:印度|印澳)|india.{0,22}eurasia|eurasia.{0,22}india/i.test(s)||
    !/碰撞|挤压|汇聚|collision|collid|converg/i.test(s) || /地图|位置|经度|纬度|速度|年代|俯冲角|地震|比例尺|map|speed|rate/i.test(s))return
  const parts:ScenePart[]=[
    tag('south',12,9,q.zh?'南':'S'),tag('north',88,9,q.zh?'北':'N'),
    tag('uplift',50,9,q.zh?'地壳缩短、增厚':'Shortening'),
    segment('s1',5,32,37,32),segment('s2',37,32,50,19,{thick:true}),
    segment('n1',95,32,63,32),segment('n2',63,32,50,19,{thick:true}),
    segment('underI',5,47,35,47),segment('thickenI',35,47,50,60),
    segment('underE',95,47,65,47),segment('thickenE',65,47,50,60),
    pointer('in',9,23,34,23),pointer('against',91,23,66,23),
    tag('india',23,40,q.zh?'印度板块':'India'),tag('eurasia',77,40,q.zh?'欧亚板块':'Eurasia')
  ]
  return scene(q,q.zh?'大陆碰撞 · 相对运动示意，非真实地形':'Continental collision · relative motion, schematic',parts)
}

function weighting(q:Sketch):Action|undefined {
  if(!/权重|注意力分数|点积|softmax|weights?|attention score/i.test(q.line) ||
    /[=＝]\s*[-+−]?\d|余弦|线性注意力|掩码|因果注意力|加性|attention mask|additive attention|cosine|causal/i.test(q.line))return
  const labels=q.zh?['查询 q','与各键 k 点积','除以 √dₖ','softmax','权重 α','对 V 加权求和']:
    ['Query q','Dot with keys','Scale by 1/√dₖ','softmax','Weights','Weighted sum V']
  // 蛇形排版，窄屏两排读完。只说常规缩放点积注意力，不填示例分数。
  const nodes=labels.map((label,i)=>({id:'n'+i,label,row:i<3?0:1,col:i<3?i:5-i}))
  const edges=nodes.slice(1).map((n,i)=>({from:nodes[i]!.id,to:n.id}))
  return {type:'diagram',id:q.id,nodes,edges}
}

export function relations(d:Demand,id:string):Action|undefined {
  if (held.test(d.line) || d.analog) return
  const q:Sketch={id,models:d.models,line:d.line,context:d.context,zh:d.zh}
  const near=[d.line,...d.context.slice(0,2)].join(' ')
  if (d.kind==='micro' && dividing.test(near))return sisters(q)
  if (d.kind==='space'||d.kind==='map')return axis(q)??collision(q)
  if (/注意力|self[- ]attention|attention weights/i.test(near)) return weighting(q)
}
