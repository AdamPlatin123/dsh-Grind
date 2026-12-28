/** 实验省略的约束，用原来的板书动作补全。只给模型推导方法，不回显题干或提供固定答案。 */
import { irqBoundary, normalizeTopic, powerTransfer, sendAllowance, singleLink, supports } from '../../model/lecture/physics/choose.js';
import { imagingTask } from '../../model/lecture/physics/waves.js';
import { gridFrequency } from '../../model/lecture/shelf.js';
export function boardGuidance({ title, en, ask, now, points = [], selected, segment }, observations) {
    const focus = selected && points[selected - 1];
    const text = normalizeTopic([now, focus, segment, title, en, ask, ...observations, ...(!focus ? points : [])].filter(Boolean).join('、'));
    const lines = [];
    if (gridFrequency(text))
        lines.push('For the initial frequency slope of one equivalent synchronous area, ask for nominal f0, the common MVA base S and inertia H in seconds if missing. At balance before the step, frequency is continuous. For the initial swing use df/dt = f0*(Pm−Pe)/(2*H*S) in Hz/s, with mechanical input Pm and electrical output Pe in MW. If both are already in pu on the same base, omit S. A positive load step at unchanged input gives a negative initial slope. Show both sides of the step in a table. Plot the short-time tangent only, label its units and compare Δf with f0. A nadir or steady frequency needs further response data.');
    if (/板宽|加宽|改宽|plate width|change.{0,12}width/i.test(text) && /孔心|边距|孔位|hole cent(?:er|re)|edge offset/i.test(text))
        lines.push('Fix the reference edge and label units per grid step. Use plane points in separate rows, varying only the driving width. Combine width minus the fixed offset for a hole tied to the moving edge. Keep a hole tied to the reference edge fixed. Plan both the extreme and the return with vector. Keep other points and coefficients unchanged. Use scene and grow for a fixed demonstration.');
    if (/旋转磁场|三相.{0,40}(?:磁场|合场|绕组|电机)|(?:电机|绕组).{0,120}三相|rotating magnetic field|three.phase (?:motor|winding)/i.test(text))
        lines.push('For a balanced rotating field, keep one viewing side and draw the winding axes. At each stated time sum signed phase components with plane and combo. Check the magnitude. Turn the resultant alone in equal-length steps shorter than half a turn. Mark physical time separately from playback. For p pole pairs, electrical angle advances by ±2πfΔt, mechanical angle by that divided by p. Swapping two phases reverses direction. Speed magnitude is 60f/p rpm.');
    const { pair, imaging, aperture } = imagingTask(text);
    if (pair && imaging)
        lines.push('For paraxial thin lenses, make a signed table labelled "x1=0, x2=d". Use columns d, v1, u2, f2, v2, x (same length units), m1, M. Positive x follows the light. From each lens v=f*u/(u−f), m=−f/(u−f). Carry u2=d−v1. A negative u2 is a virtual object. Keep its sign in the table and skip that real-object demo. Final x=d+v2 and M=m1*m2. If u2=f2, rays emerge parallel and no finite screen gives a sharp image. Only v2>0 forms a real image beyond lens 2. If u1=f1 the second lens receives parallel rays, v2=f2, M=−f2/f1.');
    if (aperture)
        lines.push('Compute paraxial image distance from object and focal length separately. For a circular stop use a table labelled "Circular aperture" or "圆孔" with D0, D, A, A/A0, v and units. For diameter D the area is πD²/4. Only with uniform full illumination at the same incident irradiance, unchanged transmission and no additional clipping does the total flux ratio equal (D/D0)². This does not give image-plane irradiance.');
    if (/链路|网络时延|传播时延|存储转发|分组传|首比特|packet|link|network latency|propagation delay|round.trip time/i.test(text) && !singleLink(text))
        lines.push('Use a table or timeline per link. In seconds, serialization is 8 × bytes / bit rate and propagation is distance / signal speed. Keep each given rate and speed. Add only specified processing, queue and overhead costs. For store-and-forward start each next transmission after the complete packet arrives. Distinguish first and last bits and any separate reply.');
    if (powerTransfer(text))
        lines.push('For a generator behind a purely reactive link, use derive and plot. Define the positive export direction and angle difference. With δ = internal angle minus bus angle, P = E V sin(δ)/X in pu on a common base. Convert to MW with the three-phase MVA base once. For degrees plot sin(pi*x/180). Check all roots in the given interval, including the supplementary angle when distinct. Recheck the sign by reversing the angle.');
    if (supports.test(text))
        lines.push('Draw the whole beam, both reactions and all loads. Make a table of signed moments about a support. For vertical loads F at x from the left support and span L, R_right L = Σ(F x), R_left + R_right = ΣF. Check about the other end with arms L−x and full support separation L. Include any horizontal forces or applied couples separately.');
    if (irqBoundary.test(text) && /中断|挂起|屏蔽|interrupt|\b(?:ISR|IRQ)\b/i.test(text))
        lines.push('Use timeline and table with the given clock. Mark arrival, pending state, mask and instruction ends. Find the first eligible boundary k with a pending, enabled, unmasked request. Separate the tick ending there from the next tick. With zero overhead, service runs k+1 through k+n for n ticks and main resumes at k+n+1. Respect the stated overhead and when unmasking takes effect.');
    if (sendAllowance(text))
        lines.push('Use a table. Put windows and outstanding data in the same units. The cap is min(rwnd, cwnd). Ordinary new data is limited to max(0, cap − flight). For full segments divide the remaining bytes by MSS and round down. Name the binding window or tie. A zero receive window alone does not show congestion. Separate any zero-window probe from ordinary data.');
    return lines.length ? '\nUse the original conditions on the board:\n' + lines.join('\n') : '';
}
//# sourceMappingURL=demo-guidance.js.map