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
  strikepivot:{
    setup:['水平光滑桌面上，长 120 cm、质量 3 kg 的匀杆绕一端 O 自由转动。杆原来静止，在距 O 60 cm 处垂直敲击，给杆向右 2 N·s 的冲量。',
      'A uniform 120 cm, 3 kg rod at rest on a smooth horizontal table pivots at O. A transverse hit 60 cm from O gives it a rightward impulse of 2 N·s.'],
    ask:['敲在质心，支点还给杆多少冲量？在尺上标出带正负号的数，向右为正。','The hit is at the center of mass. Mark the impulse from the pivot. Right is positive.'],
    lecture:[
      ['支点给杆向左 0.5 N·s 的冲量。把它和向右的敲击冲量相加，杆的总动量才增加到向右 1.5 kg·m/s。','The pivot gives the rod 0.5 N·s to the left. Add it to the rightward hit to get just 1.5 kg·m/s of total momentum to the right.',undefined,'pivot'],
      ['从正上方看。刚才打在红圈，黑白点是质心。绕 O 算角冲量时，支点自己的力臂为零。','Look down on the table. The red ring marks the strike and the split dot marks the center of mass. At O the pivot has no moment arm.','start','inertia'],
      ['角冲量是 2 乘 0.6，除以转动惯量 1.44，得角速度约 0.833 rad/s。质心速度等于角速度乘 0.6，刚好是 0.5 m/s。','Angular impulse is 2 times 0.6. Divide by the inertia of 1.44 to get about 0.833 rad/s. Multiply by 0.6 to get the center-of-mass speed of 0.5 m/s.','impact','rate'],
      ['把击点移远 20 cm。支点冲量恰好消失，杆的总动量全由这次敲击提供。图中绿点就是打击中心对应的零点。','Move the hit 20 cm farther out. The pivot impulse vanishes and the strike alone supplies the momentum. The green zero marks the center of percussion.','impact','point',{hit:80}],
      ['再走 0.4 秒。看质心的蓝色切向速度和绿色向心方向。敲击时支点冲量为零，转动中支点仍要给约 2.22 N 的力。','Advance 0.4 s. Blue shows tangential velocity and green points inward. Even with zero pivot impulse, the pivot must supply about 2.22 N during rotation.','turn','bearing'],
      ['直接敲在末端，支点反而帮忙向右推，冲量为正 1 N·s。拖动图里的红圈，观察支点冲量在哪儿换方向。','Hit the tip. The pivot now helps with an impulse of +1 N·s. Drag the red ring to see where the pivot impulse changes sign.','later','pivot',{hit:120}],
      ['回到 80 cm，在末端加 1.5 kg。现在 80 cm 恰好是新质心，但支点冲量又变成负 0.4 N·s。','Return to 80 cm and add 1.5 kg at the tip. The hit is at the new center of mass, yet the pivot impulse is −0.4 N·s.','impact','center',{hit:80,tip:1.5}],
      ['把击点移到 100 cm，支点冲量又归零。试试把敲击方向反过来。图线的斜率会变，零点呢？','Move the hit to 100 cm. The pivot impulse vanishes again. Reverse the strike. The slope of the line changes, but what happens to its zero?','later','pivot',{hit:100}],
    ],
  },
  biotloop:{
    setup:['一匝细圆线圈在 xy 平面，半径 10 cm。自 +z 看去，电流 5 A，逆时针。红点为轴上方 5 cm 处的探针。取 μ₀ ≈ 4π × 10⁻⁷ T·m/A。',
      'A single thin loop of radius 10 cm lies in xy. Its 5 A current runs counterclockwise as seen from +z. The red probe is 5 cm above the center. Use μ₀ ≈ 4π × 10⁻⁷ T·m/A.'],
    ask:['整圈在红点处产生的磁场，沿 z 轴的分量有多大？请标出带符号的微特斯拉数。','Mark the signed z component of the field at the probe for the whole loop, in μT.'],
    lecture:[
      ['整圈合起来约为正 22.48 μT。注意曲线，红蓝两条先偏离了零，直到整圈加完才同时回到零。','The full loop gives about +22.48 μT. The red and blue curves first move away from zero. Only after one full circuit do both return to zero.',undefined,'bz'],
      ['从正 x 轴那一小段开始。顺电流取一小段线，朝红点连线。两者按右手定则叉乘，得到金箭头指的方向。','Begin on the +x axis. Take a short segment along the current and a vector from it to the red probe. Their right-hand cross product points along the gold arrow.','start','local'],
      ['沿环加到四分之一。绿色合场箭头还斜着，Bx 和 By 都约为正 1.79 μT。进度指计入多少导线，电流始终存在。','Count one quarter of the wire. The green sum still tilts. Bx and By are each about +1.79 μT. Progress counts wire segments while the current stays steady.','quarter','bx'],
      ['加到半圈。从对称性看，水平方向还剩 By，约正 3.58 μT。Bz 是整圈的一半，约正 11.24 μT。','At half a loop, symmetry leaves just By in the horizontal plane, about +3.58 μT. Bz is half the full value, about +11.24 μT.','half','by'],
      ['仍计入一半的线，改按对径成对相加。金箭头的横向投影总是相反，绿箭头已经竖直，Bz 却没变。','Count the same length in opposite pairs. The horizontal projections of the gold arrows cancel pair by pair. The green sum is already vertical, with the same Bz.','half','side',{pair:1}],
      ['加完整圈，把红点平移到导线上方。近侧线段作用更强，Bx 不再为零，约正 16.47 μT。','Finish the loop and move the probe above the wire. Near segments contribute more. Bx survives at about +16.47 μT.','full','bx',{rho:10}],
      ['再往外 5 cm，Bz 变成约负 2.17 μT。探针已采到磁场向回弯的部分。拖动线圈转视角，核对箭头方向。','Move another 5 cm out. Bz is about −2.17 μT where the field bends back. Rotate the view by dragging the loop to check the direction.','full','bz',{rho:15}],
      ['反转电流，Bx 和 Bz 一起变号。点坐标轴恢复视角，再拖红点回中轴。你能同时消掉两个横向分量吗？','Reverse the current. Bx and Bz both change sign. Tap the axes to reset the view and drag the red probe back on axis. Can you cancel both transverse components?','full','total',{amps:-5}],
    ],
  },
  amperepath:{
    setup:['半径 2 cm 的无限长直导线均匀通 10 A 电流，垂直纸面向外。取半径 5 cm 的逆时针圆环路，圆心在导线轴心右侧 8 cm。从环路最右端出发。',
      'An infinite wire of radius 2 cm carries 10 A uniformly out of the page. A counterclockwise circular path of radius 5 cm is centered 8 cm to its right. Start at the rightmost point.'],
    ask:['把整圈的磁场线积分除以 μ₀，结果是多少安培？','Mark the full magnetic circulation divided by μ₀, in amperes.'],
    lecture:[
      ['整圈的结果是 0 A。圆环路没有圈进任何载流截面。图中每处磁场都不为零，为什么加起来能抵消？','The result is 0 A. The loop encloses no conducting area. Yet the field is nonzero everywhere along it. How do the contributions cancel?',undefined,'sum'],
      ['走过四分之一圈，已累计约正 0.889 A。蓝箭头在黑箭头方向还有正投影，曲线仍在上升。','After a quarter turn the integral has reached about +0.889 A. Blue still projects positively on the black tangent, so the curve is rising.','quarter','bt'],
      ['来到最左点。这里离导线最近，磁场强达约 66.67 μT，方向却与走向正相反。红弧已经把上半圈的正贡献抵消。','At the leftmost point the field reaches about 66.67 μT and opposes the path. The red arc has canceled the positive contribution in the upper half.','half','strength'],
      ['再走四分之一圈，积分成了负值。最后那段绿弧会把它送回零。只绕了部分路径时，不能用所包电流读数。','One more quarter gives a negative integral. The last green arc brings it back to zero. Enclosed current only determines the integral for a closed path.','third','sum'],
      ['圆心距改成 7 cm，环路刚好与导线外切。只接触一个点，圈入面积仍是零。','Move the centers to 7 cm apart. The path just touches the wire. A single contact point encloses no area.','full','covered',{offset:7}],
      ['圆心距缩到 5 cm，路径穿过导线轴心。斜纹不到半个圆，只圈入约 45.74%，折合约 4.574 A。','At 5 cm separation the path crosses the wire axis. The curved boundary encloses slightly less than half the area, about 45.74% or 4.574 A.','full','enclosed',{offset:5}],
      ['再缩到 3 cm，路径内切，整个载流截面已在圈内。各处的场并不一样大，整圈仍得到 10 A。','At 3 cm separation the wire just fits inside the loop. The field still varies along the path, but the full result is 10 A.','full','sum',{offset:3}],
      ['最后让两个圆同心，把环路半径缩成 1 cm。半径减半，圈住的面积只有四分之一，结果是 2.5 A。试试反向通电。','Make the circles concentric and use a 1 cm path radius. Half the wire radius encloses one quarter of the area and carries 2.5 A. Try reversing the current.','full','sum',{offset:0,radius:1}],
    ],
  },
}
