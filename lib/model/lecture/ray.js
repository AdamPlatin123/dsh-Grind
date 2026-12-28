/** 折射率，钠黄光（589 纳米）。空气的 1.0003 当作 1。 */
export const INDEX = { air: 1, water: 1.333, ice: 1.31, glass: 1.52, diamond: 2.417 };
export const MEDIA = {
    air: { zh: '空气', en: 'air' }, water: { zh: '水', en: 'water' }, ice: { zh: '冰', en: 'ice' }, glass: { zh: '玻璃', en: 'glass' }, diamond: { zh: '钻石', en: 'diamond' },
};
/** 射进来的角度最大到这里，再斜就贴着面走了。 */
export const MAX_ANGLE = 85;
export function bend({ from, to, angle }) {
    const [n1, n2] = [INDEX[from], INDEX[to]];
    const critical = n1 > n2 ? (Math.asin(n2 / n1) * 180) / Math.PI : null;
    const [inn, sin] = [(angle * Math.PI) / 180, (n1 / n2) * Math.sin((angle * Math.PI) / 180)];
    if (sin >= 1)
        return { out: null, back: 1, critical };
    const out = Math.asin(sin);
    const [ci, ct] = [Math.cos(inn), Math.cos(out)];
    const [across, along] = [((n1 * ci - n2 * ct) / (n1 * ci + n2 * ct)) ** 2, ((n1 * ct - n2 * ci) / (n1 * ct + n2 * ci)) ** 2];
    return { out: (out * 180) / Math.PI, back: (across + along) / 2, critical };
}
/** 主要的那束光往哪走：0 是顺着法线直穿过去，超过 90 就是弹回来了。猜的时候也用这个记法。 */
export const headingOf = (state) => bend(state).out ?? 180 - state.angle;
const trim = (value) => String(Number(value.toFixed(1)));
/** 学习者画的那一束，和真的比。 */
export function sayRay(action, [drew = 0], locale) {
    const { from, to, angle } = action;
    const { out, back } = bend(action);
    const zh = locale === 'zh';
    const [there, here] = [MEDIA[to][locale], MEDIA[from][locale]];
    const say = (close, chinese, english) => ({ close, text: zh ? chinese : english });
    if (out === null) {
        if (drew < 90)
            return say(false, `你画的光钻进了${there}里。其实一点都没出去，全都反射回${here}里了。`, `You drew it going into the ${there}. None of it gets out: it all reflects back into the ${here}.`);
        if (Math.abs(drew - (180 - angle)) <= 5)
            return say(true, `你画对了：光没有出去，全都反射回${here}里了。`, `You got it: no light gets out, it all reflects back into the ${here}.`);
        return say(false, `你猜到光会弹回来了，只是角度差了一点。弹回来的角和射过来的角一样大，都是 ${trim(angle)} 度。`, `You saw that it bounces back, but the angle is off. It leaves at the same angle it came in: ${trim(angle)} degrees.`);
    }
    const real = trim(out);
    if (Math.abs(drew - out) <= 4)
        return say(true, `你几乎画中了：真的是 ${real} 度。`, `You nearly got it: the real angle is ${real} degrees.`);
    if (drew > 90)
        return say(false, `你画的光弹回${here}里了。其实${back < 0.5 ? '大部分光' : '有一部分光'}钻进了${there}里，角度是 ${real} 度。`, `You drew it bouncing back into the ${here}. In fact ${back < 0.5 ? 'most' : 'some'} of the light goes into the ${there}, at ${real} degrees.`);
    if (drew < -3)
        return say(false, `你画的光折回了它来的那一侧。其实它会穿到虚线的另一侧，角度是 ${real} 度。`, `You drew it turning back to the side it came from. It really crosses to the other side of the dashed line, at ${real} degrees.`);
    const [towards, away] = out < angle ? ['往虚线那边靠', '往虚线外面偏'] : ['往虚线外面偏', '往虚线那边靠'];
    const [en, enAway] = out < angle ? ['toward the dashed line', 'away from the dashed line'] : ['away from the dashed line', 'toward the dashed line'];
    if (Math.abs(drew - angle) <= 3)
        return say(false, `你画的是直直穿过去。其实它会拐弯，${towards}，从 ${trim(angle)} 度变成 ${real} 度。`, `You drew it going straight through. It really bends ${en}, from ${trim(angle)} to ${real} degrees.`);
    if ((drew - angle) * (out - angle) < 0)
        return say(false, `你画的是${away}，其实是${towards}：从 ${trim(angle)} 度变成 ${real} 度。`, `You drew it bending ${enAway}. It really bends ${en}: from ${trim(angle)} to ${real} degrees.`);
    const much = Math.abs(drew - angle) > Math.abs(out - angle);
    return say(false, `拐的方向对了，只是拐${much ? '多' : '少'}了：你画的是 ${Math.round(drew)} 度，真的是 ${real} 度。`, `You bent it the right way, only too ${much ? 'much' : 'little'}: yours is ${Math.round(drew)} degrees, and the real one is ${real}.`);
}
//# sourceMappingURL=ray.js.map