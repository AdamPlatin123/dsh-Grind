import {Conditions,none,type Binding} from './bind-core.js'
import {Quantity} from './bind-quantity.js'

// A binding describes one setup. An instruction to vary an input needs
// the tutor to decide which experiment to draw, even without a new number.
function fixedSetup(c:Conditions){
  c.reject(/(?:改|换|调|变|增|升|减|降)(?:为|成|至|到)|(?:增大|减小|增加|降低|提高)(?= *[一两\d])|翻倍|加倍|减半|反转|反向|分别取|再将|再把|改变|逐渐|正弦变化|→|\b(?:changed? (?:to|from)|(?:in|de)crease[sd]? (?:to|by)|instead of|double[sd]?|halv(?:e[sd]?|ing)|reverse[sd]?|varying|variable|sinusoidal)\b/i,
    '只能绑定一组不变的输入','A single unchanged setup is required')
}
function mm(c:Conditions,key:string,q:Quantity,diameter=false){
  const n=c.number(key,'m',q)
  if(n===undefined)return
  // Decimal shift before halving avoids turning a stated 20.15 mm
  // into the adjacent binary value via intermediate multiplication.
  const [mantissa,e]=String(n).split('e')
  c.add(key,Number(`${mantissa}e${Number(e??0)+3}`)/(diameter?2:1))
}

// These three compound dimensions are local to the two mechanisms.
// Validate the full unit first, then use the shared ambiguity checks
// and decimal conversion on the literal in the model's native units.
function measure(q:Quantity){
  const tail=q.rawUnit+q.right
  const as=(key:'torque'|'shear'|'rpm',unit:string,exponent:number)=>({
    key,q:new Quantity(q.left,tail.slice(unit.length).trimStart(),q.digits,unit,['',exponent]),
  })
  const moment=/^(k?N|千?牛(?:顿)?) *(?:[·⋅×*] *)?(mm|毫米|m|米)(?![a-zA-Z0-9])/.exec(tail)
  if(moment)return as('torque',moment[0],(/^[k千]/.test(moment[1]!)?3:0)-(/^(?:mm|毫米)$/.test(moment[2]!)?3:0))
  const pressure=/^(?:GPa|MPa|Pa|吉帕|兆帕|N *\/ *mm\^2)(?![a-zA-Z0-9])/.exec(tail)?.[0]
  if(pressure)return as('shear',pressure,/^[G吉]/.test(pressure)?0:pressure==='Pa'?-9:-3)
  const rpm=/^(?:rpm|(?:r|rev) *\/ *min|转 *\/ *分(?:钟)?|转每分钟)(?![a-z0-9])/i.exec(tail)?.[0]
  return rpm?as('rpm',rpm,0):undefined
}
const rotation=(text:string)=>text.replace(/\b(?:counter|anti)[ -]?clockwise\b/gi,'CCW')
const ccw=/逆时针|\bccw\b/i
const cw=/顺时针|\b(?:clockwise|cw)\b/i
// Do not take a direction from a question about the answer or from a
// different sentence. For a load we also require the body in that clause.
const question=/(?:请从|问(?!题)|试判|求|是否|判断|\b(?:determine|find|does|would|which|how|what)\b)/i
function statements(text:string){
  // “Is it solid?” cannot justify r = 0. Changes are still checked
  // against the complete condition text, even if phrased as questions.
  return rotation(text).split(/(?<=[,;。!?\n])|(?<=\.)(?=\s|$)/)
    .filter(s=>!s.endsWith('?')).map(s=>s.split(question)[0]).join(' ')
}
function local(q:Quantity,clause=false){
  const stop=clause?/[,;。!?\n]|\.(?=\s|$)/:/[;。!?\n]|\.(?=\s|$)/
  const before=q.left.split(stop).at(-1)!,end=q.right.search(stop)
  const after=end<0?q.right:q.right.slice(0,end+1)
  return rotation(before)+' '+statements(after)
}

function torque(c:Conditions,q:Quantity,t:string){
  const n=c.number('torque','',q)
  if(n===undefined)return
  if(!n)return c.add('torque',0)
  const positive=/逆时针(?:方向)? *(?:取|为|记作)正|\bccw (?:is |as )?positive\b/i
  if(/顺时针(?:方向)? *(?:取|为|记作)正|\b(?:cw|clockwise) (?:is |as )?positive\b/i.test(t))
    c.fail('正方向与模型约定相反','The positive rotation convention is reversed')
  if(!/(?:从|以|自)?自由端(?:向固定端)?(?:观察|看)|\b(?:viewed|seen|looking) from (?:the )?free end\b/i.test(t)){
    return c.incomplete('view from free end')
  }
  // A sign convention is not an instruction to apply a torque in that
  // direction. Keep T = -40 under "counterclockwise is positive".
  const action=local(q).replace(positive,''),forward=ccw.test(action),back=cw.test(action)
  if(forward&&back||back&&q.digits.startsWith('+')||forward&&n<0){
    c.fail('扭矩方向与符号冲突','Conflicting torque direction and sign')
  }
  if(!forward&&!back&&!positive.test(t))return c.incomplete('torque direction')
  c.add('torque',back?-Math.abs(n):n)
}

function shaftDimension(c:Conditions,q:Quantity,solid:boolean){
  const s=q.label
  if(/(?:轴长(?:度)?|长度|长|\blength)(?: *L)?$|\bL$/i.test(s)||/^long\b/i.test(q.right)){
    mm(c,'length',q)
    return true
  }
  const label=s.replace(/ *(?<![a-zA-Z])[rRdD]$/,'')
  const outer=/(?:外半径|外直?径|\b(?:outer|outside) (?:radius|diameter))$/i.test(label)
  const inner=/(?:内半径|内直?径|孔半径|孔径|\b(?:inner|inside|bore) (?:radius|diameter))$/i.test(label)
  const symbol=/(?<![a-zA-Z])([rRdD])$/.exec(s)?.[1]
  const diameter=/(?:直径|[内外孔]径|\bdiameter)$/i.test(label)
  if(outer||inner||solid&&(diameter||/(?:半径|\bradius)$/i.test(label))){
    mm(c,inner?'inner':'outer',q,diameter)
    return true
  }
  if(symbol){
    mm(c,solid||/[RD]/.test(symbol)?'outer':'inner',q,/[Dd]/.test(symbol))
    return true
  }
  return false
}

export function bindShaft(text:string):Binding{
  const c=new Conditions(text),t=statements(c.text)
  if(!/(?:圆(?:截面|形)?轴|实心轴|空心轴|圆管|\bshaft\b|\bcircular tube\b)/i.test(t))return none()
  fixedSetup(c)
  c.reject(/非圆|矩形|方轴|(?:非|不是?)(?:等截面|均匀|均质|实心|理想|线?弹性)|各向异性|变截面|阶梯|锥形|开口|偏心|键槽|复合|塑性|非线性|\b(?:non[ -]?(?:circular|uniform|linear|solid|ideal)|not (?:a |an )?(?:solid|uniform|elastic|ideal)|anisotropic|rectangular|stepped|tapered|eccentric|keyway|composite|plastic)\b/i,
    '需要等截面、均质、线弹性圆轴','Requires a uniform, homogeneous, linearly elastic circular shaft')
  c.reject(/两端固定|(?:中点|中部|中间截面)(?:处)?(?:受|施加|作用)|分布扭矩|轴向拉力|弯矩|弯扭|从固定端看|\b(?:both ends fixed|distributed torque|at (?:the )?midspan|bending|from the fixed end)\b/i,
    '只支持一端固定、自由端受纯扭矩，从自由端看逆时针为正','Requires one end fixed and pure torque at the free end, CCW positive from the free end')
  const solid=/实心|\bsolid\b/i.test(t),hollow=/空心|中空|\bhollow\b/i.test(t)
  if(!/等截面|均匀|等直径|\b(?:uniform|constant (?:cross[ -]?section|diameter)|prismatic)\b/i.test(t))c.incomplete('uniform section')
  if(!/圆(?:截面|形)?轴|圆管|外半径|外径|\b(?:circular|round|outer radius|outer diameter)\b/i.test(t))c.incomplete('circular')
  if(!/一端(?:固定|固支|固接)|固定一端|\b(?:one end (?:is )?fixed|fixed at one end|clamped at one end)\b/i.test(t))c.incomplete('fixed end')
  if(!/弹性|理想|\b(?:elastic(?:ity)?|ideal)\b/i.test(t))c.incomplete('elastic torsion')
  if(solid)c.add('inner',0)
  let loads=0
  for(const q of c.facts){
    if(shaftDimension(c,q,solid))continue
    const m=measure(q)
    const isG=/(?:剪切模量|切变模量|剪切弹性模量|\bshear modulus|\bmodulus of rigidity|\bG)$/i.test(q.label)
    const isT=/(?:扭矩|扭力矩|扭转力偶矩|\btorque|\bT)$/i.test(q.label)||
      /^(?:的?(?:顺时针|逆时针)?扭矩|(?:(?:ccw|cw|clockwise) )?torque\b)/i.test(rotation(m?.q.right??''))
    if(m?.key==='shear'&&isG)c.take('shear','',m.q)
    else if(m?.key==='torque'&&(isT||/(?:施加|\bapply)$/i.test(q.label))){
      if(++loads>1)c.fail('扭矩不唯一','Multiple torque values')
      torque(c,m.q,t)
    }else if(isT||isG){
      if(q.rawUnit||m)c.fail('模量或扭矩的单位不符','Wrong modulus or torque units')
      else c.incomplete(isT?'torque':'shear')
    }else if(m||q.dimension==='m'||q.dimension==='N')c.incomplete('extra condition')
  }
  const R=c.value('outer'),r=c.value('inner')
  if(hollow&&r===0||R!==undefined&&r!==undefined&&r>=R)c.fail('内外半径与截面不符','Incompatible bore and outer radius')
  return c.finish({outer:[1,250],inner:[0,200],torque:[-1e4,1e4],length:[1,10000],shear:[.1,300]})
}

export function bindCrank(text:string):Binding{
  const c=new Conditions(text),t=statements(c.text)
  if(!/曲柄[·—\- ]*滑块|滑块[·—\- ]*曲柄|曲柄.{0,16}连杆.{0,22}滑块|\b(?:slider[ -]?crank|crank[ -]?slider|crank\b[\s\S]{0,50}\bslider)\b/i.test(t))return none()
  fixedSetup(c)
  c.reject(/非理想|(?:不[可能应要]?|无法)忽略(?:惯性|摩擦)|(?<!不)(?:考虑|计入)(?:惯性|摩擦)|\b(?:non[ -]?ideal|(?:not|cannot) ignore|include (?:friction|inertia))\b/i,
    '此处只算忽略惯性和摩擦的力矩','This torque model neglects inertia and friction')
  c.reject(/偏置|偏心|非对心|左侧?支路|变速|角加速度|传动比|齿轮|连杆受力|向右(?:的)?推力|\b(?:offset|eccentric|left branch|not in[ -]?line|accelerating|gear ratio|rightward push)\b/i,
    '只支持对心、恒速驱动、滑块受向左推力的理想机构','Requires an ideal in-line drive with a leftward slider push')
  if(!/对心|导轨.{0,12}过.{0,6}轴心|过轴心.{0,8}水平线|\bin[ -]?line\b|rail through (?:the )?pivot/i.test(t))c.incomplete('in-line')
  if(!/从(?:水平)?向右|向右(?:为|取)零|\b(?:pointing right|from the right)\b/i.test(t))c.incomplete('right initial position')
  if(!/理想|(?:忽略|不计)(?:摩擦(?:和|与|及|、|, *)惯性|惯性(?:和|与|及|、|, *)摩擦)|\b(?:ideal|ignore (?:friction and inertia|inertia and friction))\b/i.test(t))c.incomplete('quasi-static')
  let pushes=0
  for(const q of c.facts){
    const m=measure(q),s=q.label
    if(q.ambiguous&&!q.rawUnit)c.fail('输入有多个候选值','Ambiguous inputs')
    if(/(?:曲柄(?:半径|长(?:度)?)|\bcrank (?:radius|length)|\br)$/i.test(s)||/^crank\b/i.test(q.right)){
      mm(c,'radius',q)
    }else if(/(?:连杆(?:长(?:度)?)?|\brod length|\bl)$/i.test(s)||/^(?:connecting )?rod\b/i.test(q.right)){
      mm(c,'rod',q)
    }else if(m?.key==='rpm'){
      const drive=local(q),target=local(q,true)
      if(cw.test(drive))c.fail('曲柄须逆时针转动','The crank must turn counterclockwise')
      else if(!/曲柄|\bcrank\b/i.test(drive)||/连杆|滑块|\b(?:rod|slider)\b/i.test(target))c.incomplete('crank speed')
      else if(!ccw.test(drive))c.incomplete('counterclockwise')
      else c.take('rpm','',m.q)
    }else if(m)c.fail('不把扭矩或应力当成推力','Torque or stress is not a push')
    else if(q.dimension==='N'||/推力$/.test(s)){
      if(++pushes>1)c.fail('推力不唯一','Multiple push values')
      const context=local(q,true)
      const slider=/滑块(?:上)?(?:受|承受|有)|滑块上施加|(?:向|对|给)滑块施加|(?:作用|施加)在滑块|\b(?:(?:on|push(?:es)?) (?:the )?slider|slider (?:is|has|experiences))\b/i
      const left=/向左(?:的)?(?:水平)?(?:推力|力|恒力|作用力)|\b(?:leftward (?:push|force)|acts (?:to the )?left|push(?:es)? (?:the )?slider (?:to the )?left)\b/i
      if(!slider.test(context))c.incomplete('force on slider')
      else if(!left.test(context))c.incomplete('leftward push')
      else c.take('push','N',q)
    }else if(q.dimension==='m')c.incomplete('extra length')
  }
  const r=c.value('radius'),l=c.value('rod')
  if(r!==undefined&&l!==undefined&&r>=l)c.fail('连杆须长于曲柄','The rod must be longer than the crank')
  return c.finish({radius:[.1,1000],rod:[1,2000],rpm:[.01,20000],push:[0,1e5]})
}
