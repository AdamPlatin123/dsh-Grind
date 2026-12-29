import type {Example,Pair} from './cases.js'

export const subject:Pair=['大学力学与电磁场','Mechanics and fields']
export const examples:Record<string,Example>={
  recoilwedge:{
    setup:['1 kg 滑块从 3 kg 的自由楔块顶端静止释放。坡长 4 m，倾角 60°。地面与斜面光滑，g 取 10 m/s²，向右为正。',
      'A 1 kg block starts from rest on a free 3 kg wedge. The slope is 4 m long at 60°. Both contacts are smooth. Use g = 10 m/s². Right is positive.'],
    ask:['滑块到坡脚时，楔块相对地面的位移是多少？在底部标出带正负号的米数。','Mark the signed displacement of the wedge in meters when the block reaches the foot.'],
    lecture:[
      ['滑块向右走了 1.5 m，楔块向左退了 0.5 m。相对楔块，滑块向右走了 2 m，正好是坡长的水平投影。','The block moved 1.5 m right and the wedge 0.5 m left. Their relative horizontal travel is 2 m, the horizontal projection of the slope.',undefined,'dx'],
      ['先回到刚松手。绿色接触力推滑块向右上，反作用力推楔块向左下。底座只能水平滑，地面托住它。','Return to release. The green contact force acts up and right on the block, down and left on the wedge. The floor supports the wedge vertically.','start','normal'],
      ['只走一半时间，楔块退了 0.125 m。两支水平动量箭头等长反向，黑白质心标记仍对着原来的竖线。','At half-time the wedge has moved 0.125 m left. The horizontal momenta cancel. The split center-of-mass marker stays on its original vertical.','half','total'],
      ['到半坡已经用了大约七成时间。滑块沿坡加速，斜面的支持力只有 4 N。它还把一部分能量传给了楔块。','Half the slope takes about 71% of the time. The block accelerates down it. The 4 N normal transfers energy to the wedge.','mid','work'],
      ['刚到坡脚，支持力对滑块做了约负 1.73 J 的功。它垂直于相对滑动方向，可地面上看到的滑块轨迹更陡。','At the foot, the normal has done about −1.73 J on the block. It is perpendicular to the slope, but the ground-frame path is steeper.','foot','work'],
      ['把楔块也改成 1 kg。两边各走 1 m，仍是那 2 m。楔块变轻，分到的位移就大了。','Make the wedge 1 kg as well. Each now travels 1 m in opposite directions. Their relative travel remains 2 m.','foot','dx',{wedge:1}],
      ['恢复 3 kg，锁住底座。滑块独自走完 2 m，现在锁销给系统水平冲量，质心向右。你能拖滑块回到半坡吗？','Restore 3 kg and latch the base. The block now travels all 2 m. The latch supplies horizontal impulse and the center of mass shifts right. Drag back to mid-slope.','foot','cm',{wedge:3,lock:1}],
    ],
  },
  spoolpull:{
    setup:['线轴质量 2 kg，外半径 0.2 m，芯半径 0.1 m，转动惯量为 mR²/2。线从芯下方出来，以 6 N 沿右上 75° 拉。静、动摩擦因数都为 0.5，g 取 10 m/s²。',
      'A 2 kg spool has R = 0.2 m, hub radius 0.1 m and I = mR²/2. Pull the string under the hub with 6 N at 75° above the rightward horizontal. Both friction coefficients are 0.5. Use g = 10 m/s².'],
    ask:['从静止拉 1 秒，轴心的水平加速度是多少？向右为正。','After 1 s, mark the horizontal acceleration of the center. Right is positive.'],
    lecture:[
      ['绳端向右上，轴心却向左加速，约为负 0.482 m/s²。红刻痕逆时针转，轮缘没有打滑。','The pull points up and right, yet the center accelerates left at about −0.482 m/s². The red rim tick turns counterclockwise without slip.',undefined,'ax'],
      ['只看水平方向，拉力分量约 1.55 N，向左的静摩擦约 2.52 N。摩擦还没有达到上限。','The pull contributes about 1.55 N right. Static friction contributes about 2.52 N left, still below its limit.','half','force'],
      ['把绳拉平。看拉力线相对接地点 P 的位置。拉力绕 P 顺时针，线轴改为向右滚，加速度为正 1 m/s²。','Level the string. Follow the line of pull past contact P. Its moment about P is clockwise. The spool rolls right at +1 m/s².','end','contact',{angle:0}],
      ['把绳抬到 60°。金虚线通过 P，拉力对 P 的力矩消失。地面给的 3 N 静摩擦刚好抵掉水平分力。','Raise the string to 60°. Its dashed extension crosses P, so the pull has zero moment about P. Static friction of 3 N balances the horizontal pull.','end','force',{angle:60}],
      ['角度不动，把摩擦因数降到 0.1。现在只能给约 1.48 N，轮缘向右滑。刚才固定接地点的算法用不了了。','Keep that angle and lower friction to 0.1. Only about 1.48 N is available. The rim slips right, so rolling about contact no longer applies.','end','slip',{mu:.1}],
      ['回到 75°，仍是这块滑地。轴心居然向右加速了。拖动绿色圆点，让摩擦上限越过橙色刻线，再看方向。','At 75° on the slippery floor the center now accelerates right. Drag the green knob beyond the orange friction requirement and check the direction again.','end','ax',{angle:75}],
      ['恢复原来的地面。加速度回到向左。自己改变轴芯大小，点临界角，看看需要把绳抬多高。','Restore the original floor. Acceleration is leftward again. Change the hub radius and tap Critical. How steep must the string be?','end','ax',{mu:.5}],
    ],
  },
}
