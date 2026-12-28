import { createUserMessage } from '@deepseek-ai/dsh-llm';
import { stateSummary } from '../../model/lecture/guide.js';
import { experimentsFor } from './physics.js';
import { LECTURE_PROTOCOL } from './protocol.js';
export function registerPrompt(systemPrompt, store, isActive = () => true) {
    const viewOf = (assembly) => {
        const id = String(assembly.agent?.id ?? '');
        return isActive(id) ? store.view(id) : undefined;
    };
    const disposeSection = systemPrompt.section({
        name: 'whiteboard-lecture:protocol', order: 660, interpolate: false,
        text: (assembly) => (viewOf(assembly) ? LECTURE_PROTOCOL : ''),
    });
    const disposeContext = systemPrompt.context({
        name: 'whiteboard-lecture:state', order: 260, interpolate: false,
        text: (assembly) => { const view = viewOf(assembly); return view ? stateSummary(view, undefined, false) + experimentsFor(view) : ''; },
    });
    return () => { disposeContext(); disposeSection(); };
}
export const isRunning = (ctx, sessionId) => ctx.get('agents')?.get(sessionId)?.status === 'running';
/**
 * `steer`：导师闲着就开始，正忙就在它下一步插进去，所以插话不用等它写完手头的课。
 * 它正忙的是另一种模式的事时改用 `followup`，等那一轮结束、换成讲课规则以后再说。
 */
export function wake(ctx, sessionId, text, midTurn = true) {
    const agent = ctx.get('agents')?.get(sessionId);
    if (!agent)
        return { prompted: false, reason: 'no-live-agent' };
    const message = createUserMessage({ content: [{ type: 'text', text }], source: { kind: 'whiteboard-lecture' } });
    if (midTurn)
        agent.steer(message);
    else
        agent.followup(message);
    return { prompted: true };
}
//# sourceMappingURL=prompt.js.map