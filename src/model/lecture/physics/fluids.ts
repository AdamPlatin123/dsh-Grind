import type { Control, Params, PhysicsSpec } from './types.js'
import { gravity as gControl } from './controls.js'

const fluidControl = (): Control => ({ key: 'fluid', label: '液体密度', en: 'Fluid density', min: 500, max: 13600, step: 50, initial: 1000, unit: 'kg/m³' })

// Wide tank, fixed free surface. The block stays upright; the porous stop lets
// water reach the underside even when the block rests on the bottom.
export const tank = { height: 0.10, start: 0.10, bottom: 0.23 }
const settlingTime = 5
export function buoyancyAt(p: Params, t: number) {
  const density = p.density ?? 600
  const liquid = p.fluid ?? 1000
  const gravity = p.gravity ?? gControl.initial
  const litres = p.volume ?? 1
  const volume = litres / 1000
  const mass = density * volume
  const weight = mass * gravity
  const fullLift = liquid * gravity * volume
  const { height, start, bottom } = tank
  const stop = bottom - height / 2
  const equilibrium = density === liquid ? start : density > liquid ? stop : height * (density / liquid - 0.5)
  const fraction = (d: number): number => Math.min(1, Math.max(0, d / height + 0.5))
  const drag = 10 * liquid * volume // Linear resistance, N per m/s (illustrative).
  let depth = start // block centre, positive down from the surface
  let speed = 0
  // Integrate from release on a fixed grid, so scrubbing back retraces the
  // same trajectory regardless of frame rate. The bottom impact is inelastic.
  const elapsed = Math.min(settlingTime, Math.max(0, t))
  // 轻木块放在高密度液体里，阻力时间常数 m/b 可以小于 1/240 s。
  // 按同一组参数固定细分网格，避免一步越过平衡后发散，也保留原题的重放轨迹。
  const hz = Math.max(240, Math.ceil(4 * drag / mass))
  for (let i = 0; i / hz < elapsed; i++) {
    const dt = Math.min(1 / hz, elapsed - i / hz)
    const lift = fullLift * fraction(depth)
    speed += dt * (weight - lift - drag * speed) / mass
    depth += dt * speed
    if (depth >= stop) { depth = stop; speed = 0; break }
  }
  if (Math.abs(depth - equilibrium) < 1e-7 && Math.abs(speed) < 1e-6) { depth = equilibrium; speed = 0 }
  const resting = depth === stop
  const ratio = fraction(depth)
  const displaced = litres * ratio
  const lift = liquid * gravity * displaced / 1000
  const support = resting ? Math.max(0, weight - lift) : 0
  const resistance = drag * speed // force positive up, velocity positive down
  return { density, liquid, gravity, fullLift, litres, depth, speed, ratio, displaced, weight, lift, support, resistance, resting }
}

// Gauge pressure relative to the open surface. The probe is gently lowered
// to the selected depth without altering the otherwise still column.
const atmosphere = 101.325 // kPa
const loweringTime = 3
export function pressureAt(p: Params, t: number) {
  const liquid = p.fluid ?? 1000
  const gravity = p.gravity ?? gControl.initial
  const u = Math.max(0, Math.min(1, t / loweringTime))
  const depth = (p.depth ?? 3) * u * u * (3 - 2 * u)
  const gauge = liquid * gravity * depth / 1000 // kPa
  return { liquid, gravity, depth, gauge, absolute: atmosphere + gauge }
}

// Two well-stirred portions of water separated by a conducting wall. The
// total heat capacity is conserved. No mass crosses the wall; no heat loss.
const specificHeat = 4180 // J/(kg K)
const conductance = 20 // W/K
export function heatAt(p: Params, t: number) {
  const mass = p.mass ?? 200
  const hot = p.hot ?? 80
  const cold = p.cold ?? 20
  const c1 = mass / 1000 * specificHeat
  const c2 = 0.2 * specificHeat
  const equilibrium = (c1 * hot + c2 * cold) / (c1 + c2)
  const tau = c1 * c2 / (conductance * (c1 + c2))
  const difference = (hot - cold) * Math.exp(-Math.max(t, 0) / tau)
  const left = equilibrium + difference * c2 / (c1 + c2)
  const right = equilibrium - difference * c1 / (c1 + c2)
  const heat = Math.max(0, c2 * (right - cold) / 1000)
  return { mass, hot, cold, left, right, equilibrium, difference, tau, heat }
}

// SI gas constant in kPa L/(mol K). The moving dots only illustrate agitation.
export function gasAt(p: Params) {
  const volume = p.volume ?? 5
  const temperature = p.temperature ?? 300
  const nRT = 0.2 * 8.314462618 * temperature
  return { volume, temperature, nRT, absolute: nRT / volume, rate: Math.sqrt(temperature / 300) }
}

// Approximate heating curve of pure water at one atmosphere. Heat capacities
// in J/(kg K), specific latent heats in J/kg. Ignore vessel heat capacity,
// losses, evaporation below 100 °C and any subsequent heating of the vapour.
const iceHeat = 2100, fusion = 334_000, vaporization = 2_256_000
export function phaseAt(p: Params, t: number) {
  const mass = p.mass ?? 200 // g
  const kg = mass / 1000, power = p.power ?? 1000 // W
  const melt = kg * (20 * iceHeat) / power
  const thawed = kg * (20 * iceHeat + fusion) / power
  const boil = kg * (20 * iceHeat + fusion + 100 * specificHeat) / power
  const end = kg * (20 * iceHeat + fusion + 100 * specificHeat + vaporization) / power
  const elapsed = Math.max(0, Math.min(t, end))
  const progress = (a: number, b: number) => Math.max(0, Math.min((elapsed - a) / (b - a), 1))
  const stage = elapsed < melt ? 'ice' : elapsed < thawed ? 'melting'
    : elapsed < boil ? 'water' : elapsed < end ? 'boiling' : 'vapour'
  const temperature = elapsed < melt ? -20 * (1 - elapsed / melt) : 100 * progress(thawed, boil)
  const melted = mass * progress(melt, thawed)
  const vapour = mass * progress(boil, end)
  const ice = mass - melted, liquid = melted - vapour
  return { melt, thawed, boil, end, elapsed, stage, temperature, ice, liquid, vapour, heat: power * elapsed / 1000 }
}

export const fluids: Record<string, PhysicsSpec> = {
  phase: {
    title: '冰的熔化与水的沸腾', en: 'Melting and boiling',
    controls: [
      { key: 'mass', label: '冰的质量', en: 'Ice mass', min: 100, max: 500, step: 50, initial: 200, unit: 'g' },
      { key: 'power', label: '加热功率', en: 'Heating power', min: 200, max: 2000, step: 100, initial: 1000, unit: 'W' },
    ],
    duration: p => phaseAt(p, 0).end, speed: 90,
    sample: (p, t, zh) => {
      const s = phaseAt(p, t)
      return {
        metrics: [
          { label: '温度', en: 'Temperature', value: s.temperature, unit: '°C' },
          { label: '液态水质量', en: 'Liquid mass', value: s.liquid, unit: 'g' },
          { label: '总吸热量', en: 'Heat input', value: s.heat, unit: 'kJ' },
        ],
        formula: zh ? 'Q总 = Pt   每段 ΔQ = mcΔT 或 LΔm' : 'Q = Pt   ΔQ = mcΔT or LΔm per stage',
        note: zh ? '纯水，1 个标准大气压。忽略容器吸热、散热和沸腾前的蒸发。两段平台上热量都用于改变物态，最后一滴水汽化时停止。'
          : 'Pure water at 1 atm. Ignore losses, vessel heating and evaporation before boiling. Heat changes phase on both plateaus. Stop at the last drop.',
      }
    },
  },
  buoyancy: {
    title: '浮力与浮沉', en: 'Buoyancy',
    controls: [
      { key: 'density', label: '物体密度', en: 'Block density', min: 100, max: 22500, step: 50, initial: 600, unit: 'kg/m³' },
      fluidControl(),
      { key: 'volume', label: '物体体积', en: 'Block volume', min: 0.05, max: 10, step: 0.25, initial: 1, unit: 'L' }, gControl,
    ],
    duration: () => settlingTime, speed: 0.65,
    sample: (p, t, zh) => {
      const s = buoyancyAt(p, t)
      const percent = Math.round(1000 * s.density / s.liquid) / 10
      const note = s.density > s.liquid
        ? zh ? '完全浸没时，重力仍大于浮力。沉底后，网架的支持力补足差额。' : 'Even fully submerged, weight wins. The grate supports the difference on contact.'
        : s.density === s.liquid
          ? zh ? '密度相同。完全浸没时浮力等于重力，松手后悬浮。' : 'Equal densities: buoyancy balances weight anywhere fully submerged. The block stays put.'
          : zh ? '露出液面的部分越多，排液越少。漂浮时浮力等于重力，约 ' + percent + '% 的体积浸在液体里。' : 'As the block emerges buoyancy falls to match its weight. About ' + percent + '% stays submerged at rest.'
      return {
        metrics: [
          { label: '排液体积', en: 'Displaced', value: s.displaced, unit: 'L' },
          { label: '浮力', en: 'Buoyancy', value: s.lift, unit: 'N' },
          { label: '重力', en: 'Weight', value: s.weight, unit: 'N' },
        ],
        formula: (zh ? 'F浮 = ρ液 g V排' : 'Fᵦ = ρ g Vdisplaced') + '   g = ' + s.gravity + ' m/s²',
        note,
      }
    },
  },
  pressure: {
    title: '液体压强', en: 'Hydrostatic pressure',
    controls: [
      { key: 'depth', label: '目标深度', en: 'Target depth', min: 0, max: 10, step: 0.5, initial: 3, unit: 'm' },
      fluidControl(), gControl,
    ],
    duration: () => loweringTime,
    sample: (p, t, zh) => {
      const s = pressureAt(p, t)
      return {
        metrics: [
          { label: '当前深度', en: 'Depth', value: s.depth, unit: 'm' },
          { label: '表压', en: 'Gauge', value: s.gauge, unit: 'kPa' },
          { label: '绝对压强', en: 'Absolute', value: s.absolute, unit: 'kPa', digits: 3 },
        ],
        formula: 'p − p₀ = ρ g h   g = ' + s.gravity + ' m/s²   p₀ = ' + atmosphere + ' kPa',
        note: zh ? '液面处表压为 0。每深 1 m，表压增加 ' + (s.liquid * s.gravity / 1000).toFixed(2) + ' kPa。绝对压强还要加上大气压。'
          : 'Gauge pressure starts at zero and gains ' + (s.liquid * s.gravity / 1000).toFixed(2) + ' kPa per metre. Add atmospheric pressure for absolute pressure.',
      }
    },
  },
  heat: {
    title: '热传递与热平衡', en: 'Thermal equilibrium',
    controls: [
      { key: 'hot', label: '热水初温', en: 'Hot start', min: 50, max: 95, step: 5, initial: 80, unit: '°C' },
      { key: 'cold', label: '冷水初温', en: 'Cold start', min: 5, max: 45, step: 5, initial: 20, unit: '°C' },
      { key: 'mass', label: '热水质量', en: 'Hot mass', min: 100, max: 300, step: 25, initial: 200, unit: 'g' },
    ],
    duration: p => 13 * heatAt(p, 0).tau, speed: 24,
    sample: (p, t, zh) => {
      const s = heatAt(p, t)
      return {
        metrics: [
          { label: '左侧水温', en: 'Left', value: s.left, unit: '°C' },
          { label: '右侧水温', en: 'Right', value: s.right, unit: '°C' },
          { label: '已传热量', en: 'Transferred', value: s.heat, unit: 'kJ' },
        ],
        formula: zh ? 'Q = m热 c ΔT降 = m冷 c ΔT升' : 'Q = m₁c (T₁(0) − T₁) = m₂c (T₂ − T₂(0))',
        note: zh ? '外壁绝热，两侧的水不混合。温差越小，传热越慢。水量多的一侧温度变化小。'
          : 'Insulated walls, no mixing. Heat transfer slows down. The larger mass changes temperature less.',
      }
    },
  },
  gas: {
    illustrative: true,
    title: '理想气体状态方程', en: 'Ideal gas law',
    controls: [
      { key: 'temperature', label: '热力学温度', en: 'Temperature', min: 200, max: 600, step: 20, initial: 300, unit: 'K' },
      { key: 'volume', label: '气体体积', en: 'Volume', min: 3, max: 8, step: 0.5, initial: 5, unit: 'L' },
    ],
    duration: p => 9 / gasAt(p).rate, loop: true,
    sample: (p, _t, zh) => {
      const s = gasAt(p)
      return {
        metrics: [
          { label: '绝对压强', en: 'Pressure', value: s.absolute, unit: 'kPa' },
          { label: '体积', en: 'Volume', value: s.volume, unit: 'L' },
          { label: '温度', en: 'Temperature', value: s.temperature, unit: 'K' },
        ],
        formula: 'pV = nRT',
        note: zh ? '封住 0.20 mol 气体。温度不变时，体积减半，绝对压强加倍。粒子运动为示意。'
          : 'Sealed 0.20 mol. At fixed temperature, halving volume doubles absolute pressure. Particle motion is illustrative.',
      }
    },
  },
}
