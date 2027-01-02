import { shown } from './kit-expr.js';
import { spots } from './kit-stay.js';
/** 没写范围的那一边，照画上去的东西定。拖到头会大出很多的，就只照现在的。 */
export function fitted(frame, now, wide) {
    const range = (marks, axis) => {
        const all = marks.filter((mark) => mark.frame === frame.id).flatMap((mark) => spots(mark, frame.equal)).filter((p) => !frame.x || axis === 'x' || (p.x >= frame.x[0] - 1e-9 && p.x <= frame.x[1] + 1e-9)).map((p) => p[axis]).filter(Number.isFinite);
        return all.length ? [Math.min(...all), Math.max(...all)] : undefined;
    };
    for (const axis of ['x', 'y']) {
        if (frame[axis])
            continue;
        const here = range(now, axis) ?? [0, 1];
        const all = range([...now, ...wide], axis) ?? here;
        let [low, high] = all[1] - all[0] <= Math.max(here[1] - here[0], 1e-9) * 2.2 ? all : here;
        if (frame.kind === 'axes') {
            if (low > 0 && low < (high - low) * 1.5)
                low = 0;
            if (high < 0 && -high < (high - low) * 1.5)
                high = 0;
        }
        if (high - low < 1e-9) {
            low -= 1;
            high += 1;
        }
        const pad = frame.kind === 'axes' ? (high - low) * 0.09 : 0.35;
        frame[axis] = [low === 0 && frame.kind === 'axes' ? 0 : low - pad, high + pad];
    }
}
/** 两张图对着看，坐标轴得一样长，不然差多少看不准。两边差得太远，合起来有一张会看不清，就各画各的。 */
export function shared(mine, other) {
    const out = new Map();
    for (const frame of mine) {
        const peer = other.find(({ id, kind }) => id === frame.id && kind === frame.kind);
        if (frame.kind !== 'axes' || !peer?.x || !peer.y || !frame.x || !frame.y)
            continue;
        const join = (a, b) => [Math.min(a[0], b[0]), Math.max(a[1], b[1])];
        const x = join(frame.x, peer.x), y = join(frame.y, peer.y), wide = (whole, one) => whole[1] - whole[0] > 4 * (one[1] - one[0]);
        if (![[x, frame.x], [x, peer.x], [y, frame.y], [y, peer.y]].some(([whole, one]) => wide(whole, one)))
            out.set(frame.id, { x, y });
    }
    return out;
}
/** 画板装不下就放大一点：导师加的零件、学习者把条件调大了，都会画到外面去。远得离谱的多半是写错了，说清楚。 */
export function widened(frame, marks) {
    const sheet = frame.kind !== 'axes' && !frame.id.includes('/');
    const extra = marks.filter((mark) => mark.frame === frame.id && !mark.id.includes('/') && (mark.k !== 'path' || sheet) && mark.k !== 'force');
    // 时间从上往下走的，只会晚，不会更宽
    if (frame.kind === 'lanes') {
        const [low, high] = frame.y, last = Math.max(high, ...extra.flatMap((mark) => spots(mark)).map(({ y }) => y));
        if (last > high && last < high * 3)
            frame.y = [low, last + (last - low) * 0.05];
        return undefined;
    }
    for (const axis of ['x', 'y']) {
        const [low, high] = frame[axis], span = high - low;
        for (const mark of extra)
            for (const spot of spots(mark, frame.equal)) {
                const v = spot[axis], slack = span * (sheet ? 0.05 : 0.02);
                if (v >= low - slack && v <= high + slack)
                    continue;
                const own = !frame.id.includes('/');
                // 自己铺的纸：差得不远就铺大一点，太远的画不全，交图时会说（kit-stay 的 astray）
                if (sheet && Math.max(low - v, v - high) > span * 1.5)
                    continue;
                if (own && Math.max(low - v, v - high) > span * 2)
                    return (`${mark.owner} lies outside the panel: ${axis} = ${shown(v)}, but the panel shows ${shown(low)} to ${shown(high)}`);
                const [a, b] = frame[axis];
                frame[axis] = [Math.min(a, v - span * 0.08), Math.max(b, v + span * 0.08)];
            }
        if (!sheet && frame[axis][1] - frame[axis][0] > span * 4)
            return (`the parts you added lie far outside the material: it shows ${axis} from ${shown(low)} to ${shown(high)}`);
    }
    return undefined;
}
//# sourceMappingURL=kit-fit.js.map