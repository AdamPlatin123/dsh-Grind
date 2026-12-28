import { stepAt } from '../../model/lecture/guide.js';
import { elementsOf } from '../../model/lecture/elements.js';
import { checkModel, experimentFacts, modelOf, settings } from '../../model/lecture/physics/registry.js';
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
    let longest = 0;
    for (const { values, time } of trial.setups) {
        if (values.length !== spec.controls.length)
            return '';
        const params = spec.controls.map((c, i) => ({ key: c.key, value: values[i] }));
        const frame = { ...act, params, at: undefined, guess: undefined };
        if (checkModel(frame).length)
            return '';
        const end = spec.duration(settings(spec, frame));
        longest = Math.max(longest, end);
        if (!Number.isFinite(time) || time < 0)
            return '';
        if (!spec.sharedEnd && time > Math.max(end, act.model === 'buoyancy' ? 5 : 0))
            return '';
        readings.push(experimentFacts(frame, time));
    }
    // 只有能继续求解的模型才能使用另一组较长的展示窗口，两组仍只用一个时刻。
    if (spec.sharedEnd && trial.setups.some(s => s.time > longest || s.time !== trial.setups[0]?.time))
        return '';
    const prefix = view.lecture.locale === 'zh' ? '此刻自己试的条件与读数' : 'Current trial, not the scripted endpoint';
    return '\n[' + prefix + ']\n' + readings.map((r, i) => readings.length === 1 ? r : (i ? 'B · ' : 'A · ') + r).join('\n');
}
//# sourceMappingURL=trial.js.map