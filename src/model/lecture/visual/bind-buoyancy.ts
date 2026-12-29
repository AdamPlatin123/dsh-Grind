import type { Conditions } from './bind-core.js'
import { gravity, mass } from './bind-mechanics.js'
import type { Quantity } from './bind-quantity.js'

const fluid = /(?:(?:液体|液|水|流体|油)(?:的)?密度(?:\s*ρ)?|ρ(?:液体?|水|油|流体)|\b(?:fluid|liquid|water|oil) density|\bdensity of (?:the )?(?:fluid|liquid|water|oil))$/i
const solid = /(?:(?:物体|木块|物块|木头|小块|方块|金属块|固体)(?:的)?密度(?:\s*ρ)?|ρ(?:物体?|块|木块?|固体?)|\b(?:block|solid|object|wood) density|\bdensity of (?:the )?(?:block|solid|object|wood))$/i
const volume = /(?:体积|\bvolume(?: of (?:the )?(?:block|object))?)$/i
const displaced = /(?:排开|浸入|浸没|浸在|露出|浮出|水下|[水液]面[上下])[^,;。\n]{0,10}(?:体积|v)$|(?:排(?:开(?:的)?|出|入)?(?:液体?|水)?|浸(?:没|入)(?:部分)?|露出(?:部分)?|液体|水|容器|水槽)(?:的)?体积|(?:displaced|submerged|immersed|liquid|water|tank) volume|\bv(?:排|浸|液|水)/i
const centre = /(?:中心|中点|质心|\bcent(?:re|er))[^,;。\n]{0,12}$/i
const below = /(?:液面下(?:方)?|水面下(?:方)?|水下|液面以?下|深度|深|\bdepth)$/i
const above = /(?:水面上(?:方)?|液面上(?:方)?|液面以?上|高度|\bheight)$/i
const final = /(?:最后|静止后|停稳|平衡时|稳定后|最终|漂浮时|\b(?:final|settled|equilibrium))[^。;\n]{0,20}$/i

function position(c: Conditions, q: Quantity) {
  const explicit = /^(?:centre|center|y0|z0)$/.test(q.symbol) || /(?:松手高度|释放高度|\brelease height)$/i.test(q.label)
  if (!explicit && (!centre.test(q.label) || final.test(q.label))) return
  const depth = below.test(q.label) || /^(?:深处|below (?:the )?surface)/i.test(q.right)
  if (!explicit && !depth && !above.test(q.label) && !/^above (?:the )?surface\b/i.test(q.right)) return
  if (q.dimension !== 'm' && q.rawUnit) return
  const n = c.number('centre', 'cm', q)
  if (n === undefined) return
  if (depth && n < 0) c.fail('中心深度带负号，方向不明确', 'Negative depth is ambiguous')
  else c.add('centre', depth ? -n : n)
}

function solidFromMass(c: Conditions) {
  // kg/m³ × L / 1000 = kg. Use only total volume, never displaced volume.
  const m = c.value('mass'), rho = c.value('density'), v = c.value('volume')
  if (m === undefined) return
  if (m <= 0) return c.fail('物块质量应为正', 'Block mass must be positive')
  if (rho !== undefined && v !== undefined) {
    const expected = rho * v / 1000
    if (Math.abs(expected - m) > 16 * Number.EPSILON * m) {
      c.fail('质量、体积、密度不一致', 'Inconsistent mass, volume and density')
    }
  } else if (v !== undefined) c.add('density', m * 1000 / v)
  else if (rho !== undefined) c.add('volume', m * 1000 / rho)
}

export function buoyancy(c: Conditions) {
  c.reject(/密闭容器|细线(?:悬挂|吊住|拴住)|自由下落|弹簧测力计|忽略(?:流体|水|液体)阻力|真空中|\bsuspended by|spring scale|no fluid drag/i,
    '此实验演示物块在宽槽内自由浮沉', 'Only free motion of a block in a wide tank is modelled')
  for (const q of c.facts) {
    const label = q.label.split(/[,;。\n]/).at(-1)!
    if (fluid.test(label) || /^(?:ρ|rho)(?:f|l|w|fluid|water|liquid)$/.test(q.symbol) ||
      (/密度$/.test(label) && /^的(?:水|液体|油)/.test(q.right))) c.take('fluid', 'kg/m³', q)
    else if (solid.test(label) || /^(?:ρ|rho)(?:s|b|o|block|object|solid)$/.test(q.symbol) ||
      (/密度$/.test(label) && /^的(?:小)?(?:木块|物块|物体|方块|固体)/.test(q.right))) c.take('density', 'kg/m³', q)
    else if (!displaced.test(label) && (/^(?:v|vblock|vobj)$/.test(q.symbol) || volume.test(label))) c.take('volume', 'L', q)
    else if (/(?:木块|物体|物块|方块)(?:的)?高(?:度)?$|\bblock height$/i.test(label) ||
      (q.dimension === 'm' && /^(?:高的?(?:物块|木块)|tall block\b)/i.test(q.right))) c.fixed('block height', 'cm', q, 10)
    else if (mass(q) && !/(?:液体|水|排开|容器|液体的|水的)质量|(?:fluid|water|displaced) mass/i.test(label)) c.take('mass', 'kg', q)
    else position(c, q)
  }
  solidFromMass(c)
  if (/(?:按进|放入|浸入|投入|在)(?:清|淡|纯)?水(?:中|里)|\b(?:in|into) (?:pure |fresh )?water\b/i.test(c.text)) c.convention('fluid', 1000)
  gravity(c)
  return c.finish({ density: [100, 22500], fluid: [500, 13600], volume: [.01, 100], gravity: [1.6, 25], centre: [-18, 5] })
}
