import { subjects } from '../labs/catalog.js';
import { quantities } from './guide.js';
import { studies } from './study.js';
export { studies };
import { keyOf, valueOf } from './controls.js';
import { moments } from './moments.js';
import { fluids } from './fluids.js';
import { mechanics } from './mechanics.js';
import { waves } from './waves.js';
import { extra } from './extra.js';
/** 一份模型同时供工具检查、导师读数、课堂和离线回放用。只接收表中的名字和有限数值。 */
const physical = { ...fluids, ...mechanics, ...waves, ...extra };
export const MODELS = Object.fromEntries(Object.entries(physical)
    .map(([name, spec]) => [name, quantities[name] ? { ...spec, focuses: quantities[name] } : spec]));
export const modelOf = (name) => Object.hasOwn(MODELS, name) ? MODELS[name] : Object.hasOwn(subjects, name) ? subjects[name]?.spec : undefined;
export function settings(spec, action) {
    const given = new Map(action.params?.map(v => [keyOf(v.key), valueOf(v)]));
    const p = Object.fromEntries(spec.controls.map(c => [c.key, given.get(c.key) ?? c.initial]));
    for (const c of spec.controls) {
        if (!c.windowFor || given.has(c.key))
            continue;
        p[c.key] = Math.min(c.max, Math.max(c.min, c.windowFor(p)));
    }
    return p;
}
/** 换条件就从头演。只给一个时间则沿用刚才的条件。 */
export function tuned(action, step) {
    const all = [...(action.params ?? []), ...(step.params ?? [])];
    // 续讲只继承实验条件。上一句的邀请和重点到这里结束。
    const keep = !step.params?.length && step.at === undefined;
    const at = keep ? action.at ?? (action.guess ? modelOf(action.model)?.predictAt : undefined) : step.at;
    return { type: 'physics', id: action.id, model: action.model, params: [...new Map(all.map((item) => [keyOf(item.key), item])).values()], at, focus: step.focus };
}
export function stopTime(action, p, spec) {
    const end = spec.duration(p);
    const at = action.at ?? (action.guess ? spec.predictAt : undefined);
    return typeof at === 'string' ? moments(action.model, p, end).find((m) => m.key === at)?.t ?? NaN : at ?? end;
}
export function checkModel(action, change) {
    const spec = modelOf(action.model);
    if (!spec)
        return ['Unknown model. Use a name from this lesson’s demonstrations or a standard board action.'];
    if (change && !change.params?.length && change.at === undefined && !change.focus)
        return ['tune needs params, focus or an instant in seconds (at)'];
    const problems = [];
    const focus = (change ?? action).focus;
    if (focus !== undefined && !spec.focuses?.includes(focus) && !(focus === 'trace' && studies[action.model]?.traces?.length)) {
        problems.push(spec.focuses ? `Use focus: ${spec.focuses.join(', ')} for ${action.model}` : `Omit focus for ${action.model}`);
    }
    const valid = new Set();
    const next = change ? tuned(action, change) : action;
    for (const item of (change ?? action).params ?? []) {
        const key = keyOf(item.key), value = valueOf(item);
        const control = spec.controls.find((one) => one.key === key);
        if (!control)
            problems.push(`${action.model} has no ${key}. Use ${spec.controls.map((one) => one.key).join(', ')}`);
        else if (!Number.isFinite(value) || value < control.min || value > control.max) {
            const { min, max, unit, choices } = control;
            const why = control.limit ?? (choices ? choices.map(([, word], i) => `${i}=${word}`).join(', ')
                : unit === '%' && min === 0 && max === 100 ? 'a share of the whole expressed in percent'
                    : unit === '' && min === 0 && max === 1 ? 'a fraction of the whole, from 0 to 1'
                        : control.count ? 'whole numbers in this demonstration only' : `supported span for ${control.en} in this demonstration`);
            problems.push(`${action.model}.${key}=${value}${unit} needs ${min} to ${max}${unit ? ' ' + unit : ''} (${why})`);
        }
        else if (control.count && !Number.isInteger(value)) {
            problems.push(`${key}=${value} is a count and must be an integer. Do not round the learner’s data`);
        }
        else if (valid.has(key))
            problems.push(`give ${key} just once`);
        valid.add(key);
    }
    // 一次指出同一题的全部条件问题。上一帧尚未通过检查时，别让 tune 带着负质量之类的值求解。
    const p = settings(spec, next);
    if (action.model === 'heat' && p.cold > p.hot)
        problems.push('The hot side cannot start colder than the cold side in this heat-transfer model');
    if (change && spec.controls.some(c => !valid.has(c.key) && (!(p[c.key] >= c.min && p[c.key] <= c.max) || (c.count && !Number.isInteger(p[c.key])))))
        problems.push('The preceding experiment has an invalid starting condition');
    if (problems.length)
        return problems;
    if (spec.illustrative && next.at)
        return ['motion is illustrative here. Omit at or give 0 for the starting view'];
    if (next.at !== undefined) {
        // 旧讲稿中 0–5 s 的任意时间仍可回看。没有指定时间时，浮沉按题设算到稳定。
        const end = Math.max(spec.duration(p), next.model === 'buoyancy' && typeof next.at === 'number' ? 5 : 0);
        const at = stopTime(next, p, spec);
        if (typeof next.at === 'string' && !Number.isFinite(at)) {
            const keys = moments(next.model, p, end).map((m) => m.key).join(', ');
            return [`No such moment for these conditions. Use ${keys ? keys + ' or ' : ''}a playback time in seconds from 0 to ${end}`];
        }
        if (!Number.isFinite(at) || at < 0 || at > end)
            problems.push(`at is playback time, from 0 to ${end} s. Omit it to play the whole experiment`);
    }
    return problems;
}
/** 消掉负零，极短的时间保留有效数字。 */
export function decimal(value, digits = 2) {
    if (Math.abs(value) < 1e-10)
        return '0';
    if (Math.abs(value) < 10 ** -digits)
        return Number(value.toPrecision(2)).toString();
    return String(Number(value.toFixed(digits)));
}
export const reading = ({ value, digits }) => typeof value === 'number' ? decimal(value, digits) : value;
export function experimentFacts(action, sampledAt) {
    const spec = modelOf(action.model);
    if (!spec || checkModel(action).length)
        return action.model;
    const p = settings(spec, action);
    const t = sampledAt ?? stopTime(action, p, spec);
    const { metrics, formula } = spec.sample(p, t, false);
    const phase = studies[action.model]?.frame?.(p, t, false) ?? (spec.illustrative ? `schematic motion ${decimal(100 * t / spec.duration(p))}%` : `t=${decimal(t, 6)}s`);
    return `${action.model} (${spec.controls.map(({ key, unit }) => key + '=' + p[key] + unit).join(', ')}), ${formula ? formula + ', ' : ''}${phase}, ${metrics.map((m) => m.en + '=' + reading(m) + (m.value === '—' ? '' : m.unit)).join(', ')}`;
}
//# sourceMappingURL=registry.js.map