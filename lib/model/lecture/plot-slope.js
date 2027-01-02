/** 两种函数图使用同一局部尺度，缩放画框不改变可导性。旧调用可以继续传图宽。 */
export function slopeAt(fn, x, _span) {
    const y = fn(x);
    if (!Number.isFinite(y))
        return;
    // 光滑曲线的左右割线斜率差随步长减半而约减半。尖点的差不会消失，
    // 即使左右平均值恰好不变（例如 |x| 和 |x| + x），也不能据此画出切线。
    const scale = Math.max(1, Math.abs(x), Math.cbrt(Math.abs(y)));
    for (const step of [1e-5, 1e-6, 1e-7, 1e-8]) {
        const h = scale * step;
        const a = fn(x - h), b = fn(x + h), l = fn(x - h / 2), r = fn(x + h / 2);
        // 大常数平移后的曲线，继续缩步会把不同的函数值舍入成同一个数。
        if (step < 1e-5 && Math.max(Math.abs(a - y), Math.abs(b - y)) <= 8 * Number.EPSILON * Math.abs(y))
            return;
        const coarse = (b - a) / (2 * h), slope = (r - l) / h;
        const gap = ((r - y) + (l - y)) * 2 / h;
        const previous = ((b - y) + (a - y)) / h;
        if (![slope, coarse, gap, previous].every(Number.isFinite))
            continue;
        if (Math.abs(slope) > 1e15)
            return;
        const tolerance = 1e-4 * (1 + Math.abs(slope));
        if (Math.abs(slope - coarse) > tolerance)
            continue;
        // 缩小到光滑点附近的邻域，避免采样跨过旁边的折点。角度很小也要核实左右一致。
        const noise = 8 * Number.EPSILON * Math.abs(y) / h;
        const error = 1e-4 * Math.max(1e-6, Math.abs(gap), Math.abs(slope)) + noise;
        if (Math.abs(gap - previous / 2) <= Math.min(tolerance, error))
            return slope;
    }
}
//# sourceMappingURL=plot-slope.js.map