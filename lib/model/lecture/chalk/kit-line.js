const across = (axis) => (axis === 'x' ? 'y' : 'x');
const sizeOf = (one, axis) => (axis === 'x' ? one.w : one.h);
const spanOf = (one, axis, hold) => { const at = one.a[axis], size = sizeOf(one, axis) ?? 0; return hold === 'mid' ? [at - size / 2, at + size / 2] : hold === 'low' ? [at, at + size] : [at - size, at]; };
const areaOf = (one, { x, y } = { x: 'mid', y: 'mid' }) => ({ x: spanOf(one, 'x', x), y: spanOf(one, 'y', y) });
const middle = ([low, high]) => (low + high) / 2;
const shared = (a, b) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]);
const own = (mark) => !mark.id.includes('/');
/** 导师自己写的一行字；不是跟着点、格子一起出来的名字和编号。 */
const loose = (mark) => mark.k === 'label' && own(mark) && !/[~#]/.test(mark.id);
const written = (mark) => loose(mark);
/** 横着或竖着的尺寸线，量的是哪个方向；斜着的不管。 */
const along = ({ a, b }) => { const [w, h] = [Math.abs(b.x - a.x), Math.abs(b.y - a.y)]; return h <= w * 0.02 ? 'x' : w <= h * 0.02 ? 'y' : undefined; };
/** 一排框：另一个方向上的位置和大小都一样，照先后排好。 */
function rowsOf(crates, axis) {
    const out = [], over = across(axis);
    for (const one of crates) {
        const size = sizeOf(one, over) ?? 0, row = out.find(([head]) => Math.abs(head.a[over] - one.a[over]) <= size * 0.02 + 1e-9 && Math.abs((sizeOf(head, over) ?? 0) - size) <= size * 0.02 + 1e-9);
        if (row)
            row.push(one);
        else
            out.push([one]);
    }
    return out.map((row) => row.sort((a, b) => a.a[axis] - b.a[axis]));
}
/** 每条尺寸线的两头；一条接一条连着量的，从头到尾也算一条。 */
function chained(dims, axis, slack) {
    const all = dims.map(({ a, b }) => ({ at: a[across(axis)], ends: [Math.min(a[axis], b[axis]), Math.max(a[axis], b[axis])] })).sort((one, two) => one.ends[0] - two.ends[0]), long = [];
    for (const one of all) {
        let to = one.ends[1];
        for (const next of all)
            if (Math.abs(next.at - one.at) <= slack && Math.abs(next.ends[0] - to) <= slack)
                to = next.ends[1];
        if (to > one.ends[1] + slack)
            long.push([one.ends[0], to]);
    }
    return [...all.map(({ ends }) => ends), ...long];
}
/** 照这种写法，有几处正好对上；又有几处说明写的是正中间。 */
function votes(crates, axis, hold, { frame, dims, labels, marks, cells }) {
    const sized = crates.filter((one) => (sizeOf(one, axis) ?? 0) > 0);
    if (!sized.length)
        return { yes: 0, no: 0 };
    const slack = Math.min(...sized.map((one) => sizeOf(one, axis))) * 0.02;
    const on = (v, list) => list.some((one) => Math.abs(one - v) <= slack);
    const edges = sized.flatMap((one) => spanOf(one, axis, hold)), mids = sized.flatMap((one) => spanOf(one, axis, 'mid')), hearts = sized.map(({ a }) => a[axis]);
    // 图上别的东西也在那儿：尺寸线量的可能是它
    const posts = marks.flatMap((mark) => (mark.k === 'dot' || mark.k === 'thing' || mark.k === 'force' ? [mark.a[axis]] : mark.k === 'path' && !mark.free ? mark.pts.map((p) => p[axis]) : mark.k === 'oval' ? [mark.a[axis], mark.a[axis] - (axis === 'x' ? mark.rx : mark.ry), mark.a[axis] + (axis === 'x' ? mark.rx : mark.ry)] : []));
    const joints = marks.flatMap((mark) => (mark.k === 'link' ? [mark.a[axis], mark.b[axis]] : []));
    const rows = rowsOf(sized, axis);
    const gaps = (row, way) => row.slice(1).map((one, i) => spanOf(one, axis, way)[0] - spanOf(row[i], axis, way)[1]);
    const meets = (row, way) => row.length > 1 && gaps(row, way).every((gap) => Math.abs(gap) <= slack);
    let yes = 0, no = 0;
    for (const ends of chained(dims.filter((dim) => along(dim) === axis), axis, slack)) {
        const [first] = [...ends].sort((a, b) => a - b);
        const usual = ends.some((v) => on(v, mids) && !on(v, edges));
        if (usual) {
            if (!ends.some((v) => on(v, edges) && !on(v, mids)))
                no += 1;
            continue;
        }
        if (!ends.every((v) => on(v, edges) || on(v, posts) || on(v, joints)) || !ends.some((v) => on(v, edges)))
            continue;
        const fixed = ends.map((v) => on(v, posts)), fresh = ends.some((v, i) => on(v, edges) && !on(v, hearts) && (!fixed[i] || fixed.every(Boolean)));
        // 一排挨着的框，从头一个的中间量起：量的是几份，不是几格之间的距离
        const tape = !cells && ends.every((v) => on(v, hearts)) && rows.some((row) => meets(row, hold) && Math.abs(row[hold === 'low' ? 0 : row.length - 1].a[axis] - (hold === 'low' ? first : Math.max(...ends))) <= slack);
        if (fresh || tape)
            yes += 1;
    }
    for (const row of rows) {
        if (row.length < 2)
            continue;
        const [here, usual] = [gaps(row, hold), gaps(row, 'mid')];
        const neat = here.every((gap) => gap >= -slack) && here.some((gap) => Math.abs(gap) <= slack);
        if (neat && (usual.some((gap) => gap < -slack) || (meets(row, hold) && !meets(row, 'mid'))))
            yes += 1;
        else if (meets(row, 'mid') && !meets(row, hold))
            no += 1;
    }
    // 每条分界线下面都写着刻度
    const ticks = labels.filter(({ text }) => /^[−-]?\d/.test(text));
    for (const row of rows)
        if (row.length === 1 || meets(row, hold)) {
            const lines = (way) => row.flatMap((one) => spanOf(one, axis, way));
            const told = (way) => ticks.some((tick) => lines(way).every((v) => ticks.some((one) => Math.abs(one.a[across(axis)] - tick.a[across(axis)]) <= slack && Math.abs(one.a[axis] - v) <= slack)));
            if (told(hold) && !told('mid'))
                yes += 1;
        }
    // 柱子站在轴上，不是一半在轴下面
    if (frame.kind === 'axes' && hold === 'low' && sized.every(({ a }) => Math.abs(a[axis]) <= slack) && (axis === 'y' || new Set(sized.map(({ w }) => w)).size > 1))
        yes += 1;
    return { yes, no };
}
/** 线和多边形的角正好落在框的四个角上：说明框是从哪个角写起的。 */
function cornered(crates, marks) {
    const shapes = marks.flatMap((mark) => (mark.k === 'link' && !mark.from && !mark.to && !(mark.arrow && (mark.a.x === mark.b.x || mark.a.y === mark.b.y)) ? [{ pts: [mark.a, mark.b], least: 2 }] : mark.k === 'path' && !mark.free && mark.pts.length < 5 ? [{ pts: mark.pts, least: 3 }] : []));
    return ['low', 'high'].find((hold) => crates.some((one) => {
        if (!one.w || !one.h)
            return false;
        const { x, y } = areaOf(one, { x: 'low', y: hold }), slack = Math.min(one.w, one.h) * 0.02;
        const spot = (p) => { const [i, j] = [x.findIndex((v) => Math.abs(v - p.x) <= slack), y.findIndex((v) => Math.abs(v - p.y) <= slack)]; return i < 0 || j < 0 ? -1 : i * 2 + j; };
        return shapes.some(({ pts, least }) => { const at = pts.map(spot); return !at.includes(-1) && new Set(at).size >= least; });
    }));
}
/** 这样摆，尺寸线压在框上几处、行名歪了多少。越小越好。 */
function mess(crates, anchor, axis, { dims, labels }) {
    const over = across(axis), areas = crates.map((one) => areaOf(one, anchor));
    const inside = (v, [low, high], rim) => v > low + (high - low) * rim && v < high - (high - low) * rim;
    const crossing = dims.filter((dim) => along(dim) === over && areas.some((area) => { const reach = [Math.min(dim.a[over], dim.b[over]), Math.max(dim.a[over], dim.b[over])]; return shared(reach, area[over]) > 0.2 * Math.min(reach[1] - reach[0], area[over][1] - area[over][0]) && inside(dim.a[axis], area[axis], 0.04); })).length;
    return crossing + labels.reduce((sum, { a }) => {
        const home = areas.find((area) => inside(a[over], area[over], -0.02) && inside(a[axis], area[axis], -0.02)), off = (area) => Math.abs(a[axis] - middle(area[axis])) / (area[axis][1] - area[axis][0]);
        // 落在框里却不在中间，或者正好写在框线上
        if (home)
            return sum + (off(home) > 0.15 || !inside(a[over], home[over], 0.02) ? 0.6 : 0);
        const beside = areas.filter((area) => !inside(a[over], area[over], 0)).map(off).filter((far) => far < 0.8);
        return sum + (beside.length ? Math.min(0.5, ...beside) : 0);
    }, 0);
}
function anchorOf(crates, around) {
    const x = votes(crates, 'x', 'low', around), low = votes(crates, 'y', 'low', around), high = votes(crates, 'y', 'high', around), corner = cornered(crates, around.marks);
    const side = (x.yes || corner) && !x.no ? 'low' : undefined;
    const up = (low.yes || corner === 'low') && !low.no ? 'low' : (high.yes || corner === 'high') && !high.no ? 'high' : undefined;
    if (!side && !up)
        return { x: 'mid', y: 'mid' };
    // 一个方向认出来了，另一个方向没有尺寸线可对：哪种摆法不压着东西就用哪种
    const least = (axis, ways) => { const costs = ways.map((way) => mess(crates, axis === 'x' ? { x: way, y: up } : { x: side, y: way }, axis, around)), best = Math.min(...costs); return best < costs[0] - 0.05 ? ways[costs.indexOf(best)] : 'mid'; };
    return { x: side ?? (x.no ? 'mid' : least('x', ['mid', 'low'])), y: up ?? (low.no || high.no ? 'mid' : least('y', ['mid', 'low', 'high'])) };
}
/** 每一件框该怎么摆。整张图定一次，学生拖条件的时候不会忽左忽右。 */
export function anchorsOf(marks, frames) {
    const out = new Map();
    for (const frame of frames) {
        if (frame.kind === 'lanes')
            continue;
        const mine = marks.filter((mark) => mark.frame === frame.id), yours = mine.filter(own);
        const dims = yours.filter((mark) => mark.k === 'dim' && !mark.from), labels = yours.filter(written);
        for (const cells of [false, true]) {
            const crates = yours.filter((mark) => mark.k === 'box' && (mark.cell === true) === cells && (mark.w !== undefined || mark.h !== undefined));
            if (!crates.length)
                continue;
            const anchor = anchorOf(crates, { frame, dims, labels, marks: mine.filter((mark) => !(mark.k === 'box' && own(mark) && (mark.cell === true) === cells)), cells });
            if (anchor.x !== 'mid' || anchor.y !== 'mid')
                for (const { owner } of crates)
                    out.set(owner, anchor);
        }
    }
    return out;
}
/** 图上一格大约几个像素，只用来估尺寸线离多远。 */
function unitOf(marks, frame) {
    const spots = marks.flatMap((mark) => (mark.k === 'box' ? [areaOf(mark)].flatMap(({ x, y }) => [{ x: x[0], y: y[0] }, { x: x[1], y: y[1] }]) : mark.k === 'path' ? mark.pts : mark.k === 'link' || mark.k === 'dim' ? [mark.a, mark.b] : [mark.a]));
    const wide = (axis) => { const held = frame[axis], all = spots.map((p) => p[axis]).filter(Number.isFinite); return held ? held[1] - held[0] : Math.max(1e-9, Math.max(...all) - Math.min(...all)); };
    const [x, y] = [560 / wide('x'), 280 / wide('y')];
    return (axis) => (frame.equal ? Math.min(x, y, 90) : axis === 'x' ? x : y);
}
/** 一件东西、一整排东西占多大。 */
function extent(name, marks) {
    const real = marks.some(({ id }) => id.startsWith(name.replace('.', '/'))) ? name.replace('.', '/') : name;
    const mine = marks.filter((mark) => mark.k !== 'label' && mark.k !== 'dim' && (mark.id === real || mark.owner === real || mark.id.startsWith(`${real}.`)));
    if (!mine.length)
        return undefined;
    const areas = mine.map((mark) => (mark.k === 'box' ? areaOf(mark) : mark.k === 'oval' ? { x: [mark.a.x - mark.rx, mark.a.x + mark.rx], y: [mark.a.y - mark.ry, mark.a.y + mark.ry] } : mark.k === 'thing' ? { x: [mark.a.x - mark.size / 2, mark.a.x + mark.size / 2], y: [mark.a.y - mark.size / 2, mark.a.y + mark.size / 2] }
        : { x: [Math.min(...pointsOf(mark).map((p) => p.x)), Math.max(...pointsOf(mark).map((p) => p.x))], y: [Math.min(...pointsOf(mark).map((p) => p.y)), Math.max(...pointsOf(mark).map((p) => p.y))] }));
    const whole = (axis) => [Math.min(...areas.map((area) => area[axis][0])), Math.max(...areas.map((area) => area[axis][1]))];
    return { x: whole('x'), y: whole('y'), point: mine.every(({ k }) => k === 'dot') };
}
const pointsOf = (mark) => (mark.k === 'path' ? mark.pts : mark.k === 'link' ? [mark.a, mark.b] : [mark.a]);
/** 尺寸线只写了从谁量到谁：两头贴着最外面的边，线摆在外面。两个都是点，就照着两点的连线往旁边挪一点。 */
function measured(dim, marks, unit, fail) {
    const [from, to] = [dim.from, dim.to ?? dim.from].map((name) => extent(name, marks) ?? fail(`${dim.owner}: nothing called "${name}" to measure`));
    const side = dim.side, heart = (area) => ({ x: middle(area.x), y: middle(area.y) });
    if (from.point && to.point && !side) {
        const [a, b] = [heart(from), heart(to)], far = Math.hypot(b.x - a.x, b.y - a.y) || 1, [nx, ny] = [(b.y - a.y) / far, -(b.x - a.x) / far];
        // 往外挪：离图上别的点远的那一边；两边一样就往下、往右
        const lean = marks.flatMap((mark) => (mark.k === 'dot' ? [mark.a] : mark.k === 'path' && !mark.free ? mark.pts : [])).reduce((sum, p) => sum + (p.x - a.x) * nx + (p.y - a.y) * ny, 0), way = Math.abs(lean) > 1e-9 ? -Math.sign(lean) : ny > 1e-9 || (Math.abs(ny) <= 1e-9 && nx < 0) ? -1 : 1;
        const off = { x: nx * way * 18 / unit('x'), y: ny * way * 18 / unit('y') };
        return { ...dim, a: { x: a.x + off.x, y: a.y + off.y }, b: { x: b.x + off.x, y: b.y + off.y } };
    }
    const all = { x: [Math.min(from.x[0], to.x[0]), Math.max(from.x[1], to.x[1])], y: [Math.min(from.y[0], to.y[0]), Math.max(from.y[1], to.y[1])] };
    const flat = side ? side === 'above' || side === 'below' : Math.abs(heart(from).x - heart(to).x) >= Math.abs(heart(from).y - heart(to).y);
    const axis = flat ? 'x' : 'y', over = across(axis), high = side === 'above' || side === 'right';
    const at = high ? all[over][1] + 16 / unit(over) : all[over][0] - 16 / unit(over), put = (v) => (flat ? { x: v, y: at } : { x: at, y: v });
    return { ...dim, a: put(all[axis][0]), b: put(all[axis][1]) };
}
/** 尺寸线差一点没贴到边上的贴上去；从一排框、写着字的框中间穿过去的，挪到外面。 */
function straight(dim, crates, marks, others, unit) {
    const axis = along(dim);
    if (!axis)
        return dim;
    const over = across(axis), marksAt = marks.flatMap((mark) => (mark.k === 'box' ? spanOf(mark, axis, 'mid') : mark.k === 'dot' || mark.k === 'thing' ? [mark.a[axis]] : mark.k === 'path' && !mark.free ? mark.pts.map((p) => p[axis]) : mark.k === 'link' ? [mark.a[axis], mark.b[axis]] : []));
    const least = Math.min(Infinity, ...crates.map((one) => sizeOf(one, axis) || Infinity)), hearts = crates.map(({ a }) => a[axis]), long = Math.abs(dim.b[axis] - dim.a[axis]);
    const pull = (v) => {
        const near = marksAt.concat(hearts).reduce((best, one) => (Math.abs(one - v) < Math.abs(best - v) ? one : best), Infinity), far = Math.abs(near - v);
        return far > 1e-9 && far <= Math.min(10 / unit(axis), long * 0.06, least * 0.12) ? near : v;
    };
    const rim = 3 / unit(over);
    let level = dim.a[over];
    const reach = [pull(dim.a[axis]), pull(dim.b[axis])], wide = [Math.min(...reach), Math.max(...reach)];
    const under = (at) => crates.filter((one) => { const area = areaOf(one); return one.w !== undefined && one.h !== undefined && shared(wide, area[axis]) > 0.2 * Math.min(wide[1] - wide[0], area[axis][1] - area[axis][0]) && at > area[over][0] - rim && at < area[over][1] + rim; });
    const hit = under(level);
    // 一个空框里头量宽度的不动；正好压在边线上的也看不清，照样挪
    if (hit.length > 1 || hit.some((one) => one.text || one.note || areaOf(one)[over].some((v) => Math.abs(v - level) < rim))) {
        const gap = 16 / unit(over), low = Math.min(...hit.map((one) => areaOf(one)[over][0])), high = Math.max(...hit.map((one) => areaOf(one)[over][1]));
        const free = (at) => !under(at).length && !others.some((one) => one.id !== dim.id && along(one) === axis && Math.abs(one.a[over] - at) < gap * 1.6 && shared(wide, [Math.min(one.a[axis], one.b[axis]), Math.max(one.a[axis], one.b[axis])]) > 0);
        const ways = [low - gap, high + gap].sort((a, b) => Math.abs(a - level) - Math.abs(b - level)), spare = [low - gap * 3, high + gap * 3];
        level = [...ways, ...spare].find(free) ?? level;
    }
    const put = (v) => (axis === 'x' ? { x: v, y: level } : { x: level, y: v });
    return { ...dim, a: put(reach[0]), b: put(reach[1]) };
}
/** 写在一排框左右两边的名字，对到这一排的正中间。一边写着好几行的不动。 */
function named(label, rows, labels) {
    if (label.side === 'above' || label.side === 'below')
        return label;
    const beside = (row, { a }) => (a.x < row.x[0] || a.x > row.x[1]) && Math.abs(a.y - middle(row.y)) <= (row.y[1] - row.y[0]) * 0.4;
    const mine = rows.filter((row) => beside(row, label)), [row] = mine;
    if (!row || mine.some(({ y }) => Math.abs(middle(y) - middle(row.y)) > 1e-9))
        return label;
    return labels.some((one) => one.id !== label.id && beside(row, one) && (one.a.x < row.x[0]) === (label.a.x < row.x[0])) ? label : { ...label, a: { x: label.a.x, y: middle(row.y) } };
}
const SHIFT = { mid: 0, low: 0.5, high: -0.5 };
export function aligned(marks, frames, anchors, fail) {
    if (!marks.some((mark) => own(mark) && (mark.k === 'box' || mark.k === 'dim')))
        return [...marks];
    const moves = new Map();
    for (const mark of marks) {
        const anchor = mark.k === 'box' && own(mark) ? anchors.get(mark.owner) : undefined;
        if (mark.k === 'box' && anchor) {
            const move = { x: SHIFT[anchor.x] * (mark.w ?? 0), y: SHIFT[anchor.y] * (mark.h ?? 0) };
            moves.set(mark.id, move);
            if (!moves.has(mark.owner))
                moves.set(mark.owner, move);
        }
    }
    const by = (p, id) => { const move = id === undefined ? undefined : moves.get(id); return move ? { x: p.x + move.x, y: p.y + move.y } : p; };
    // 连着框的线、作用在框上的力、格子下面的编号，跟着框一起走
    const moved = marks.map((mark) => (mark.k === 'box' ? { ...mark, a: by(mark.a, mark.id) } : mark.k === 'link' ? { ...mark, a: by(mark.a, mark.from), b: by(mark.b, mark.to) } : mark.k === 'force' ? { ...mark, a: by(mark.a, mark.on) } : mark.k === 'label' && own(mark) && !loose(mark) && moves.has(mark.owner) ? { ...mark, a: by(mark.a, mark.owner) } : mark));
    return frames.flatMap((frame) => {
        const here = moved.filter((mark) => mark.frame === frame.id);
        const mine = here.filter((mark) => mark.k === 'box' && own(mark)), unit = unitOf(here, frame);
        const dims = here.filter((mark) => mark.k === 'dim' && own(mark)).map((dim) => (dim.from ? measured(dim, here, unit, fail) : dim));
        const done = [];
        for (const dim of dims)
            done.push(straight(dim, mine, here.filter(({ k }) => k !== 'dim'), [...done, ...dims.slice(done.length + 1)], unit));
        const rows = rowsOf(mine.filter(({ w, h }) => w !== undefined && h !== undefined), 'x').filter((row) => row.length > 1 || row[0].w > row[0].h * 1.5);
        const bands = rows.map((row) => ({ x: [Math.min(...row.map((one) => areaOf(one).x[0])), Math.max(...row.map((one) => areaOf(one).x[1]))], y: areaOf(row[0]).y }));
        const labels = here.filter(written);
        // 一份挨着一份的，画成一整条上的格子，不是一张张卡片
        const joined = new Set(rows.flatMap((row) => row.flatMap((one, i) => (row[i + 1] && Math.abs(areaOf(row[i + 1]).x[0] - areaOf(one).x[1]) <= one.w * 0.02 ? [one.id, row[i + 1].id] : []))));
        return here.map((mark) => (mark.k === 'dim' ? done.find(({ id }) => id === mark.id) ?? mark : mark.k === 'label' && frame.kind !== 'axes' && labels.includes(mark) ? named(mark, bands, labels) : mark.k === 'box' && joined.has(mark.id) ? { ...mark, square: true } : mark));
    });
}
/** 两个写着字的框搭住了一半，谁也没套着谁：看不出哪句是谁的。 */
export function jammed(marks) {
    const crates = marks.filter((mark) => mark.k === 'box' && own(mark) && !mark.off && Boolean(mark.text) && mark.w !== undefined && mark.h !== undefined);
    for (const [i, one] of crates.entries())
        for (const two of crates.slice(i + 1)) {
            const [a, b] = [areaOf(one), areaOf(two)], w = shared(a.x, b.x), h = shared(a.y, b.y);
            if (one.frame !== two.frame || w <= 0 || h <= 0)
                continue;
            const least = Math.min(one.w * one.h, two.w * two.h);
            if (w * h > least * 0.12 && w * h < least * 0.98)
                return [one.id, two.id];
        }
    return undefined;
}
//# sourceMappingURL=kit-line.js.map