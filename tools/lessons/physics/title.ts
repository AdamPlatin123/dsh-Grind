import type { ExperimentName } from './captions.js'

export const verb = {
 wave:['上下拖动红绳结','Move the knot'],sound:['跟住一颗空气粒子','Follow an air particle'],interference:['让两列波抵消','Cancel the waves'],lens:['移动小旗','Move the flag'],
 buoyancy:['上下拖动物块','Move the block'],pressure:['下放探头','Lower the probe'],gas:['压下活塞','Press the piston'],heat:['改变两边的初温','Change the starting temperatures'],phase:['沿曲线看冰化成水','Follow the melting ice'],
 force:['改变推力','Push the block'],motion:['找到小车掉头的一刻','Find the turning point'],projectile:['改变抛射角','Change the launch angle'],incline:['抬高斜面','Tilt the ramp'],spring:['拉开弹簧再松手','Stretch and release the spring'],pendulum:['拉开摆球再松手','Pull and release the bob'],collision:['让两辆车相撞','Collide two carts'],lever:['移动左侧砝码','Move the left weight'],circular:['沿圆周拖动小球','Move the ball in a circle'],orbit:['让卫星绕地球一圈','Orbit Earth'],pulley:['调整两端的质量','Balance the hanging masses'],
 field:['移动试探电荷','Move the test charge'],magnetic:['反转磁场','Reverse the field'],induction:['找出电流反向的一刻','Find when the current reverses'],photoelectric:['改变入射光的波长','Change the light’s wavelength']
} satisfies Record<ExperimentName, [string, string]>
