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

/** 只用本句确定的方向和连接。没有相电流就不画电流投影，没有电流方向就不标环流方向。 */
function directions(q:Sketch,scope:string):Action|undefined {
  const s=q.line,{zh}=q
  if (/FOC|磁场定向|PMSM|永磁同步|field.oriented/i.test(scope) &&
      /(?:d\s*轴.{0,9}q\s*轴|d[、, ]+q\s*轴|\bdq axes|d.axis and q.axis)/i.test(s) &&
      /方向|朝向|正交|垂直|direction|perpendicular/i.test(s) &&
      !/误差|滞后|落后|投影|角度|实际|[°度]|逆时针转|旋转|lag|project|rotate|error|\d/i.test(s)) {
    return {type:'plane',id:q.id,label:zh?'以 d 轴为参考，约定 q 轴超前 90°':'Take d as reference, q leading by 90°',
      vectors:[{name:'d',x:1,y:0},{name:'q',x:0,y:1}]}
  }
  if (!/直导线|直导体|straight wire/i.test(scope)||!/磁感线|磁场线|磁力线|magnetic field lines?/i.test(s) ||
      /线圈|两根|有限长|平行导线|磁感应强度|\b[mμ]?T\b|[0-9]|finite|two wires/i.test(scope))return
  const out=/垂直.{0,4}纸面向外|电流.{0,7}(?:出纸面|指向纸外|朝外)|out of the (?:page|screen)/i.test(s)
  const into=/垂直.{0,4}纸面向[里内]|电流.{0,7}(?:入纸面|指向纸[内里]|朝[里内])|into the (?:page|screen)/i.test(s)
  if (out && into || !out&&!into&&/顺时针|方向|clockwise|direction/i.test(s))return
  const parts:ScenePart[]=[tag('heading',50,5,zh?'沿直导线看横截面':'Looking along the wire'),
    {id:'wire',is:'shape',x:50,y:34,r:4,look:'bright'},
    {id:'near',is:'shape',x:50,y:34,r:12},{id:'far',is:'shape',x:50,y:34,r:21}]
  if(out||into) {
    parts.push(tag('sense',50,34,out?'•':'×'))
    for(const r of [12,21]) parts.push(pointer('way'+r,50+r,out?37:31,50+r,out?31:37))
  }
  parts.push(tag('state',50,63,into?(zh?'电流向里 · 顺时针':'Into page · clockwise'):
    out?(zh?'电流向外 · 逆时针':'Out of page · counterclockwise'):
    (zh?'同心圆 · 转向取决于电流':'Sense depends on current')))
  return scene(q,zh?'长直导线周围的磁感线':'Field lines around a long straight wire',parts)
}

/** 乙烯的键连示意。只表达共面与双键，不把排版角度当作键角。 */
function ethene(q:Sketch,s:string):Action|undefined {
  if(!/(?<!聚)乙烯|C2H4|\beth(?:ylene|ene)\b/i.test(s.normalize('NFKC')) ||
    !/结构|连接|结构式|共面|双键|structure|double bond|planar/i.test(q.line) ||
    /聚乙烯|乙烷|乙炔|丙烯|苯|氯|溴|角度|键角|键长|轨道|反应|加成|°|ethane|acetylene|polymer|orbital|chlor|brom|angle/i.test(s))return
  const parts=[tag('left',36,34,'C'),tag('right',64,34,'C'),segment('b1',40,32.5,60,32.5),segment('b2',40,35.5,60,35.5)]
  for(const h of [-1,1]) for(const v of [-1,1]){
    const key=(h>0?'r':'l')+(v>0?'d':'u')
    parts.push(segment('ch'+key,50+h*17,34+v*4,50+h*24,34+v*16),tag(key,50+h*27,34+v*20,'H'))
  }
  parts.push(tag('name',50,63,q.zh?'乙烯 · 6 个原子共面':'Ethene · all six atoms coplanar'))
  return scene(q,q.zh?'乙烯 · 键连示意':'Ethene · bond diagram',parts)
}

function insertion(q:Sketch,s:string):Action|undefined {
  if(!/链表|数据结构|linked.?list|data structure/i.test(s)||/双向|循环|移除|删除|树|doubly|delete|tree|circular/i.test(s))return
  const line=q.line
  const m=line.match(/(?:把|将)(?:这(?:个|个新)?|新)?(?:节点|结点)(?:\s*([A-Z]\d*))?\s*(?:接|插|放)(?:入到?|在|到)\s*([A-Z]\d*)\s*(?:和|与|→|、)\s*([A-Z]\d*)\s*之间/)
    ??line.match(/\binsert (?:the |a )?(?:new )?node(?: ([A-Z]\d*))? between ([A-Z]\d*) and ([A-Z]\d*)\b/)
  if(!m || new Set([m[1],m[2],m[3]]).size!==3)return
  const n=m[1]??(q.zh?'新节点':'new')
  return {type:'diagram',id:q.id,nodes:[m[2]!,n,m[3]!].map((label,i)=>({id:'n'+i,label,row:i,col:0})),
    edges:[{from:'n0',to:'n1',label:'next'},{from:'n1',to:'n2',label:'next'}]}
}

export function relations(d:Demand,id:string):Action|undefined {
  if (held.test(d.line) || d.analog) return
  const q:Sketch={id,models:d.models,line:d.line,context:d.context,zh:d.zh}
  const near=[d.line,...d.context.slice(0,2)].join(' ')
  if (d.kind==='micro' && dividing.test(near))return sisters(q)
  if (d.kind==='micro' || d.kind==='space' && /乙烯|ethene|ethylene/.test(near))return ethene(q,near)
  if (d.kind==='structure')return insertion(q,near)
  if (d.kind==='field')return directions(q,near)
  if (d.kind==='space'||d.kind==='map')return axis(q)??collision(q)
  if (/注意力|self[- ]attention|attention weights/i.test(near)) return weighting(q)
}
