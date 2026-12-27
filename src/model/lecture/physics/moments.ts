import { phaseAt } from './fluids.js'
import { collisionAt, motionAt, projectileAt } from './mechanics.js'
import { knotPhase } from './waves.js'
import type { Params } from './types.js'

/** 教师和学生都能精确停到同一帧；条件改变后重新求时间。 */
export interface Moment { key: string; zh: string; en: string; t: number }
export function moments(name: string, p: Params, end: number): Moment[] {
  const when = (key: string, zh: string, en: string, t: number): Moment => ({ key, zh, en, t })
  const release = when('release', '松手', 'Release', 0)
  switch (name) {
    case 'wave': {
      // x = 2 m 处质点到达波峰，之后波峰右移，质点原地上下振动。
      const f = p.frequency!
      const crest = knotPhase(p, 0).first
      return [when('crest', '结在波峰', 'At the crest', crest), when('quarter', '过平衡位置', 'Through zero', crest + 0.25 / f),
        when('trough', '结在波谷', 'At the trough', crest + 0.5 / f)]
    }
    case 'buoyancy': return [release, when('early', '0.25 s', '0.25 s', 0.25), ...(end > 5 ? [when('five', '5 s', '5 s', 5)] : []), when('end', '稳定后', 'Settled', end)]
    case 'phase': {
      const { melt, thawed, boil } = phaseAt(p, 0)
      return [when('melting', '熔化一半', 'Half melted', (melt + thawed) / 2),
        when('boil', '开始沸腾', 'Boiling starts', boil), when('boiling', '汽化一半', 'Half vaporized', (boil + end) / 2)]
    }
    case 'projectile': {
      const { vy, flight } = projectileAt(p, 0)
      if (!flight) return []
      const top = vy / p.gravity!
      return [when('launch', '出发', 'Launch', 0), ...(top > 0 ? [when('apex', '最高点', 'Apex', top)] : []),
        when('landing', '刚触地', 'Landing', flight)]
    }
    case 'motion': {
      const { turn } = motionAt(p, 0)
      return turn > 0 && turn < end ? [when('turn', '换向瞬间', 'Reversal', turn)] : []
    }
    case 'spring': return [release, when('equilibrium', '经过平衡位置', 'Equilibrium', end / 4), when('compressed', '最大压缩', 'Compressed', end / 2)]
    case 'pendulum': return [release, when('bottom', '最低点', 'Lowest point', end / 4), when('opposite', '另一端', 'Far side', end / 2)]
    case 'collision': {
      const { hit } = collisionAt(p, 0)
      return [when('before', '碰前', 'Before', hit * 0.85), when('impact', '刚碰完', 'Impact', hit), when('after', '碰后', 'After', hit * 1.6)]
    }
    case 'induction': return !p.field || !p.frequency ? [] : [
      when('initial', '初始', 'Start', 0), when('quarter', '¼ 周期', '¼ cycle', end / 4),
      when('half', '½ 周期', '½ cycle', end / 2), when('reverse', '¾ 周期', '¾ cycle', 3 * end / 4),
    ]
    default: return []
  }
}
