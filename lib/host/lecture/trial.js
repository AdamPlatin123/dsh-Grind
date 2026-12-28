import { stepAt } from '../../model/lecture/guide.js';
import { elementsOf } from '../../model/lecture/elements.js';
import { atEndWithinRoundoff, checkModel, experimentFacts, modelOf, settings } from '../../model/lecture/physics/registry.js';
/** 只认本课这一步，宿主用同一模型重算。插话结束不写入原讲稿。 */
export function trialFacts(view, trial) {
    const found = stepAt(view, trial.at)?.do;
    // 图接到后面几段来时，那一步写的是对它做什么，顺着编号找回实验
    const act = found && 'target' in found ? elementsOf(view.segments).get(found.target) : found;
    if (act?.type !== 'physics')
        return '';
    const spec = modelOf(act.model);
    if (!spec)
        return '';
    const readings = [];
    const stamps = [];
    let longest = 0;
    for (const { values, time } of trial.setups) {
        if (values.length !== spec.controls.length)
            return '';
        const params = spec.controls.map((c, i) => ({ key: c.key, value: values[i] }));
        const frame = { ...act, params, at: undefined, guess: undefined };
        // 只解释真实控件能产生的组合冲突。缺值、越界值、伪造的时刻仍不作课堂证据。
        if (!Number.isFinite(time) || time < 0 || spec.controls.some((c, i) => {
            const v = values[i];
            return !Number.isFinite(v) || v < c.min || v > c.max || (c.count && !Number.isInteger(v));
        }))
            return '';
        const errors = checkModel(frame);
        if (errors.length) {
            const given = spec.controls.map((c, i) => c.key + '=' + values[i] + c.unit).join(', ');
            readings.push(`${act.model} (${given}), model not applicable: ${errors.join(' ')} Do not infer readings or change the question.`);
            continue;
        }
        const end = Math.max(spec.duration(settings(spec, frame)), act.model === 'buoyancy' ? 5 : 0);
        longest = Math.max(longest, end);
        const t = spec.sharedEnd ? time : atEndWithinRoundoff(time, end);
        if (!spec.sharedEnd && t > end)
            return '';
        stamps.push(t);
        readings.push(experimentFacts(frame, t));
    }
    // 两组都能继续求解时才允许共用较长的展示窗口。
    if (spec.sharedEnd && stamps.some(t => atEndWithinRoundoff(t, longest) > longest || t !== stamps[0]))
        return '';
    const prefix = view.lecture.locale === 'zh' ? '此刻自己试的条件与读数' : 'Current trial, not the scripted endpoint';
    return '\n[' + prefix + ']\n' + readings.map((r, i) => readings.length === 1 ? r : (i ? 'B · ' : 'A · ') + r).join('\n');
}
//# sourceMappingURL=trial.js.map