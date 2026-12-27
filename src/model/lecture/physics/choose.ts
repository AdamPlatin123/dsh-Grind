/** 给正在写讲稿的导师一次具体提醒。只认具体物理现象，别把「福利、工作压力、需求弹性、运动鞋」当物理题。 */
import type { Step } from '../types.js'

const cues: readonly [string, RegExp][] = [
  ['buoyancy', /浮力|浮沉|沉浮条件|阿基米德原理|浮在水|漂在水|排开.{0,3}水|\bbuoyan(?:t|cy)\b|archimedes['’]s? principle/i],
  ['pressure', /液体压强|水下压强|静水压|hydrostatic pressure/i],
  ['phase', /熔化(?:热|曲线|过程)|沸腾(?:时|曲线|过程)|冰.{0,6}(?:熔化|融化|加热)|加热.{0,6}冰|汽化热|物态变化|heating curve|latent heat|melting ice/i],
  ['heat', /热传递|热平衡|热传导|冷热水|heat transfer|thermal equilibrium|^heat$/i],
  ['gas', /理想气体|玻意耳定律|查理定律|ideal gas|boyle.?s law/i],
  ['collision', /弹性碰撞|非弹性碰撞|动量守恒|恢复系数|\b(?:in)?elastic collision|conservation of momentum/i],
  ['spring', /胡克定律|弹性势能|弹性形变|^弹性$|弹簧(?!床|刀|鞋)|劲度系数|hooke.?s law|spring[- ]mass/i],
  ['pulley', /阿特伍德机|阿特伍德装置|定滑轮|atwood.{0,3} machine|fixed pulley/i],
  ['incline', /斜面.{0,6}(?:物块|摩擦|滑|受力)|沿斜面|inclined plane/i],
  ['projectile', /自由落体|平抛|竖直上抛|斜抛|抛体运动|projectile motion|\bfree fall\b/i],
  ['motion', /^motion$|匀(?:变速|加速|减速|速)直线运动|匀加速运动|速度时间图|constant acceleration|kinematics/i],
  ['pendulum', /单摆|摆长|摆球|pendulum/i],
  ['orbit', /卫星.{0,5}(?:绕地|轨道)|地球同步轨道|orbital speed|satellite orbit/i],
  ['induction', /电磁感应|楞次定律|感应电动势|感应电流|electromagnetic induction|faraday.{0,3} law|lenz.{0,3} law/i],
  ['magnetic', /洛伦兹力|(?:质子|带电粒子).{0,8}磁场|磁场.{0,8}(?:质子|带电粒子)|lorentz force|(?:charged particle|proton).{0,15}magnetic field/i],
  ['circular', /匀速圆周运动|向心力|向心加速度|centripetal|uniform circular motion/i],
  ['lever', /杠杆(?:平衡|原理)|力矩平衡|平衡力矩|lever balance|balanced torques/i],
  ['force', /牛顿第二定律|静摩擦力|滑动摩擦力|水平推力|newton.?s second law|static friction|kinetic friction/i],
  ['interference', /波的叠加|相消干涉|相长干涉|波的干涉|wave interference/i],
  ['sound', /声波|疏密波|声音的传播|longitudinal wave|sound waves?/i],
  ['wave', /横波|波速与波长|机械波|transverse wave/i],
  ['lens', /凸透镜|会聚透镜|convex lens|converging lens/i],
  ['field', /点电荷|库仑定律|point charge|coulomb.?s law/i],
  ['photoelectric', /光电效应|逸出功|光电子的|photoelectric effect/i],
]

export const modelFor = (text: string): string | undefined => cues.find(([, pattern]) => pattern.test(text))?.[0]

export function omittedModel(title: string, steps: readonly Step[], opening: string): string | undefined {
  if (steps.some(({ do: a }) => a && ['physics', 'tune', 'circuit', 'ray', 'molecule', 'exam', 'clip', 'page', 'picture'].includes(a.type))) return
  const speech = steps.map(({ say }) => say).join(' ')
  if (/模型.{0,10}(?:不适用|不支持|范围外)|超出.{0,8}模型|outside (?:this|the) model/i.test(speech)) return
  // 一句澄清可以直接说。中途的流程图，只在说的内容确实涉及该现象时提醒。
  const boxes = steps.some(({ do: a }) => a?.type === 'diagram' || a?.type === 'scene')
  if (!boxes && !opening && steps.length < 2) return
  return modelFor(title) ?? modelFor(opening) ?? (boxes ? modelFor(speech) : undefined)
}
