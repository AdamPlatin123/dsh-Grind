import type { Conditions } from './bind-core.js'
import type { Quantity, Unit } from './bind-quantity.js'

/** The only omitted constant for near-surface motion is terrestrial gravity.
 * Don't assume the same value in a question about another planet. */
export function gravity(c: Conditions) {
  for (const q of c.facts) {
    if (q.symbol !== 'g' && !/(?:重力加速度|重力场强度|\bgravity|\bacceleration due to gravity)$/i.test(q.label)) continue
    const bare = !q.rawUnit && /^(?:9\.8(?:1)?|10)(?:\.0+)?$/.test(q.digits) && !/^[a-zA-Z]/.test(q.right)
    c.take('gravity', bare ? '' : 'm/s²', q)
  }
  if (!/月球|月面|火星|星球|行星|太空|失重|外星|\b(?:moon|mars|lunar|planet|space|weightless)\b/i.test(c.text)) c.convention('gravity', 9.8)
}

export function mass(q: Quantity) {
  return q.symbol === 'm' || /(?:质量|\bmass)$/i.test(q.label) ||
    q.dimension === 'kg' && /^(?:的?(?:小球|木块|物体|物块|滑块|质点)|(?:ball|mass|block|projectile|particle)\b)/i.test(q.right)
}

const start = /(?:初速(?:度|率)?(?:大小)?|初始(?:速度|速率)|出发速度|发射速度|抛出(?:时)?速度|起始速度|刹车前速度|\b(?:initial|launch|starting) (?:speed|velocity))$/i
const rest = /(?:从|由|开始时|起初|初始|初态|起始)(?:完全)?静止|静止(?:出发|开始|释放|松手)|初速(?:度)?(?:为|是|=)零|\b(?:starts?|released?|launched|dropped) (?:from |at )?rest\b/i
const direction = /(?:朝|向)(?:左|右)(?:的)?$|\b(?:to the (?:left|right)|(?:left|right)wards?)$/i

const later = /(?:此时|此刻|当前|最后|最终|末态|末速度|刚落地|落地时|停车时|读数|读到|读出|图上显示|到达最高点|(?:秒|s)\s*(?:后|末|时)|\b(?:finally|current|later|at impact|at the apex|final))[^,;。\n]{0,16}$/i

function initial(q: Quantity) {
  if (/^(?:的速度)?(?:落地|着地|撞击|到达|通过终点|抵达|hits? (?:the )?ground)/i.test(q.right)) return false
  return q.symbol === 'v0' || start.test(q.label.replace(direction, '').replace(/(?:为|是|=)\s*$/, '').trim()) ||
    /^(?:的?初速(?:度)?|initial (?:velocity|speed)\b)/i.test(q.right) ||
    (q.dimension === 'm/s' && /(?:以|初始以|出发时|刹车前|\b(?:starts?|launched|thrown|fired|travelling|moving)(?: at| with)?)$/i.test(q.label))
}

function signed(c: Conditions, key: string, unit: Unit, q: Quantity) {
  const n = c.number(key, unit, q)
  if (n === undefined) return
  const side = direction.exec(q.label)?.[0] ??
    /(?:朝|向)[左右]的?(?:初速度?|加速度)(?:大小)?$/.exec(q.label)?.[0] ??
    /^(?:,\s*)?(?:方向)?(?:(?:向|朝)[左右](?!的?(?:初速|加速|减速)|为正|为负)|(?:to the )?(?:left|right)(?:wards?)?\b(?! acceleration))/i.exec(q.right)?.[0]
  if (!side) {
    if (key === 'acceleration' && /加速度大小$/.test(q.label)) return c.incomplete(key)
    return n
  }
  const sign = /左|left/i.test(side) ? -1 : 1
  if (/^[+-]/.test(q.digits) && n * sign < 0) c.fail('速度或加速度方向与符号冲突', 'Direction disagrees with sign')
  return sign * Math.abs(n)
}

export function motion(c: Conditions) {
  c.reject(/向左为正|向右为负|变加速|加速度随|加速度不恒定|分段运动|圆周运动|抛体|平抛|斜抛|自由落体|left (?:is )?positive|variable acceleration|projectile|free fall/i,
    '只支持向右为正的匀变速直线运动', 'Needs constant acceleration on a right-positive line')
  if (rest.test(c.text)) c.add('speed', 0)
  const braking = /刹车|制动|匀减速|\b(?:braking|decelerat\w*)\b/i.test(c.text)
  if (/匀速直线运动|保持匀速|\bconstant velocity\b/i.test(c.text)) c.add('acceleration', 0)
  for (const q of c.facts) {
    if (later.test(q.label)) continue
    const label = q.label.replace(direction, '').replace(/(?:为|是|=)\s*$/, '').trim()
    if (initial(q) || (braking && /(?:车速|行驶速度|(?:车速|速度|速率)(?:由|从)|driving at)$/i.test(label))) {
      const n = signed(c, 'speed', 'm/s', q)
      if (n !== undefined) c.add('speed', n)
    } else if (/(?:减速度(?:大小)?|\bdeceleration)$/i.test(label) || /^(?:的?减速度|deceleration\b)/i.test(q.right) ||
      (braking && (/加速度大小$/.test(label) || /^的?加速度大小/.test(q.right) ||
        q.dimension === 'm/s²' && /(?:以|按)$/.test(label) && /^的?(?:匀减速|减速|制动)/.test(q.right)))) {
      c.take('deceleration', 'm/s²', q)
    } else if ((q.symbol === 'a' && /(?:[=:≈]|等于|equals?)$/i.test(q.left)) || /(?<!重力)(?:加速度(?:大小)?|\bacceleration)$/i.test(label) ||
      /^(?:的?加速度|acceleration\b)/i.test(q.right)) {
      const n = signed(c, 'acceleration', 'm/s²', q)
      if (n !== undefined) c.add('acceleration', n)
    } else if (q.symbol === 'x0' || /(?:初始位置|\binitial position)$/i.test(label)) {
      const n = c.number('x0', 'm', q)
      if (n !== undefined && n !== 0) c.fail('模型固定从原点出发', 'Motion starts at the origin')
    }
  }
  const speed = c.value('speed'), decel = c.value('deceleration')
  if (speed !== undefined && decel !== undefined) {
    if (decel <= 0) c.fail('减速度大小应为正', 'Deceleration magnitude must be positive')
    c.add('acceleration', -Math.sign(speed) * decel)
  }
  const a = c.value('acceleration')
  if (braking && speed !== undefined && a !== undefined && speed * a >= 0) {
    c.fail('制动时加速度应与初速度反向', 'Braking needs acceleration opposite the initial velocity')
  }
  return c.finish({ speed: [-200, 200], acceleration: [-100, 100] })
}

const horizontal = /平抛|(?:初速度|发射|抛出)(?:的)?方向(?:为|是|沿)?水平|初速度沿水平方向|水平(?:方向|地)?(?:抛|扔|掷|飞出|射出|发射)|水平(?:方向)?以[^,。\n]{1,18}(?:抛|射|发射)|\bhorizontal(?:ly)? (?:launch|throw|shot|fired)|\b(?:launched|fired|thrown) horizontally/i
const vertical = /竖直(?:向)?上(?:抛|扔|掷|射|发射)|\b(?:thrown|launched|fired) (?:straight|vertically) up/i
const ground = /(?:从|自|在)地面(?:上)?(?:以|沿|向|水|抛|斜|竖|发射|起跳)|地面(?:抛出|发射)|\bfrom (?:the )?(?:level )?ground\b/i
const angle = /(?:仰角|抛射角|抛出角(?:度)?|发射角(?:度)?|初速度与水平(?:方向|面)?(?:的)?夹角|(?:与|和|跟)水平(?:方向|面)?(?:夹角|成)|\b(?:launch angle|angle of elevation|angle))$/i
const height = /(?:初(?:始)?高度|平台高(?:度)?|起点高(?:度)?|出发点高(?:度)?|抛出(?:点|时)?高度|发射(?:点|时)?高度|距地(?:面)?(?:高)?|离地(?:面)?(?:高)?|从高(?:度)?|\b(?:launch height|initial height|from a height|height above ground))$/i

function launchVector(c: Conditions) {
  const x = c.value('vx0'), y = c.value('vy0')
  if (x === undefined && y === undefined) return
  if (x === undefined || y === undefined) {
    const speed = c.value('speed'), angle = c.value('angle')
    if (speed === undefined || angle === undefined) return
    const rad = angle * Math.PI / 180, projection = x === undefined ? Math.sin(rad) : Math.cos(rad)
    if (Math.abs(speed * projection - (x ?? y!)) > 16 * Number.EPSILON * Math.max(1, speed)) {
      c.fail('初速度分量与速度、方向不符', 'Inconsistent launch component')
    }
    return
  }
  if (x < 0 || y < 0) return c.fail('初速度分量不能为负', 'Negative launch components are unsupported')
  const v = Math.hypot(x, y), deg = Math.atan2(y, x) * 180 / Math.PI
  for (const [key, n] of [['speed', v], ['angle', deg]] as const) {
    const prior = c.value(key)
    if (prior === undefined || Math.abs(prior - n) > 16 * Number.EPSILON * Math.max(1, n)) c.add(key, n)
  }
}

export function projectile(c: Conditions) {
  c.reject(/(?:向左|向下|竖直下|斜向下)(?:水平)?(?:抛|发射|掷|扔|射)|沿斜面|(?:与|和)竖直(?:方向)?(?:成|夹角)|俯角|(?<!不|没|未)(?:考虑|计入|受到|存在|有)空气阻力|空气阻力不(?:能|可)忽略|\b(?:with air resistance|with drag|downward launch|below the horizontal)\b/i,
    '需向右或向上抛出，忽略空气阻力', 'Requires rightward or upward launch without air drag')
  const flat = horizontal.test(c.text)
  if (flat) {
    c.reject(/(?:不是|非|未|不|没有)(?:沿)?(?:水平|平抛)|斜抛|斜向|(?:not|never) (?:a )?(?:(?:launched|thrown|fired) )?horizontal/i,
      '平抛条件有冲突', 'Conflicting horizontal launch conditions')
    c.add('angle', 0)
  }
  if (vertical.test(c.text)) c.add('angle', 90)
  if (ground.test(c.text) || /初始高度(?:为|是)零/.test(c.text)) c.add('height', 0)
  if (rest.test(c.text) || /自由落体|\bdropped from\b/i.test(c.text)) c.add('speed', 0)
  for (const q of c.facts) {
    let key: string, unit: Unit
    if (later.test(q.label) || /(?:最高点|终点|运动后|\b(?:apex|peak height))[^,;。]{0,16}$/i.test(q.label)) continue
    if (/^(?:v0x|vx0)$/.test(q.symbol) || /(?:水平初速(?:度)?|初速度?的?水平分量|initial horizontal velocity)$/i.test(q.label)) {
      key = flat ? 'speed' : 'vx0'; unit = 'm/s'
    } else if (/^(?:v0y|vy0)$/.test(q.symbol) || /(?:竖直初速(?:度)?|初速度?的?竖直分量|initial vertical velocity)$/i.test(q.label)) {
      key = 'vy0'; unit = 'm/s'
    } else if (initial(q) || (flat && /(?:水平速度|\b(?:launched|thrown|fired) horizontally)$/i.test(q.label))) { key = 'speed'; unit = 'm/s' }
    else if (/^(?:θ|theta)$/.test(q.symbol) || angle.test(q.label) || /^(?:的?仰角|above (?:the )?horizontal\b)/i.test(q.right)) {
      key = 'angle'; unit = '°'
    } else if (/^(?:h|h0|y0)$/.test(q.symbol) || height.test(q.label) ||
      (/(?:从|自|离地|\bfrom(?: a)?)$/i.test(q.label) && /^(?:的?高|处|above (?:the )?ground|high\b)/i.test(q.right))) {
      key = 'height'; unit = 'm'
    } else if (mass(q)) { key = 'mass'; unit = 'kg' }
    else continue
    const n = c.number(key, unit, q)
    if (n !== undefined) c.add(key, n)
  }
  launchVector(c)
  if (c.value('speed') === 0 && c.value('angle') === undefined) c.add('angle', 0)
  gravity(c)
  // Flight, the classroom prompt and the landing predictor share exactly
  // these four inputs. Mass only affects the optional weight reading.
  const path = { speed: [0, 150], angle: [0, 90], height: [0, 500], gravity: [1.6, 25] } as const
  const kinematics = /轨迹|路径|落点|射程|水平位移|落地(?:时间|位置|点|时离.{1,8}多远)|多远.{0,6}落地|飞行时间|滞空时间|\b(?:trajectory|flight path|range|landing (?:point|position)|time of flight)\b/i
  const needsMass = /质量|重力(?!加速度|场强度)|重量|动能|势能|机械能|动量|冲量|受力|做功|\b(?:mass|weight|force|energy|momentum|impulse)\b/i
  if (kinematics.test(c.text)) {
    if (c.value('height') === 0 && (c.value('angle') === 0 || c.value('speed') === 0)) {
      c.fail('起点已触地，不能演示飞行轨迹', 'The launch starts in contact with the ground')
    }
    if (!needsMass.test(c.text) && c.value('mass') === undefined) return c.finish(path)
  }
  return c.finish({ ...path, mass: [.01, 1000] })
}

export function spring(c: Conditions) {
  c.reject(/(?<!没)有阻尼|(?<!无)阻尼振动|(?<!没)有摩擦|粗糙|竖直弹簧|竖直悬挂|从平衡位置(?:出发|开始)|向左拉|(?:压缩|向左)[^。;\n]{0,18}(?:放手|松手|释放)|\b(?:damped oscillation|with friction|vertical spring|released from compression)\b/i,
    '模型需水平无阻尼，并从右端静止释放', 'Needs an undamped horizontal spring released from rest on the right')
  let released = rest.test(c.text) || /松手|放手|释放|\b(?:released|let go)\b/i.test(c.text)
  for (const q of c.facts) {
    if (/弹簧(?:的)?质量|\bmass of (?:the )?spring$/i.test(q.label)) c.fixed('spring mass', 'kg', q, 0)
    else if (q.symbol === 'k' || /(?:劲度(?:系数)?|弹簧(?:刚度|常数)|刚度|\bspring constant|\bstiffness)$/i.test(q.label) ||
      /^(?:的?弹簧|spring\b)/i.test(q.right) && q.dimension === 'N/m') c.take('stiffness', 'N/m', q)
    else if (mass(q)) c.take('mass', 'kg', q)
    else if ((q.symbol === 'a' && q.dimension !== 'm/s²' && /[=:≈]$/.test(q.left)) || /(?:振幅|\bamplitude)$/i.test(q.label)) c.take('amplitude', 'm', q)
    else if (q.symbol === 'x0' || /(?:初始位移|向右拉(?:开|伸)?|拉长|拉开|从右边|平衡位置右(?:边|侧)|\binitial displacement|\bstretched by)$/i.test(q.label)) {
      c.take('x0', 'm', q)
    } else if (/^(?:μ|mu|μk)$/.test(q.symbol) || /(?:摩擦[因系]数|coefficient of friction)$/i.test(q.label)) {
      c.fixed('μ', '', q, 0)
    } else if (initial(q)) {
      const n = c.number('v0', 'm/s', q)
      if (n === 0) released = true
      else if (n !== undefined) c.fail('只能从静止释放', 'Only release from rest is supported')
    }
  }
  const x = c.value('x0')
  if (x !== undefined && (released || c.value('amplitude') !== undefined)) c.add('amplitude', x)
  return c.finish({ stiffness: [.1, 10000], mass: [.01, 1000], amplitude: [.001, 5] })
}
