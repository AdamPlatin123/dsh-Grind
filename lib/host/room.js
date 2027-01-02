/**
 * 给一门课建自己的对话。来源标成 `side`：宿主的左栏和搜索都不列它（rc.5 `tree.ts` sessionVisible、`list.ts` search），
 * 存盘、重试、停止、选模型照旧归宿主管。不带父对话，也不带任何别处的历史。
 */
import { randomUUID } from 'node:crypto';
import { installModelSelection } from '@deepseek-ai/dsh-agent';
/**
 * 课用哪种会话模式。讲课要导师自己一次次调工具，课上到哪了也是照这些调用记的。
 * - 智能体模式（`ptc`，0.4.1 起是默认）只让它写一段程序去调，公式里的反斜杠还容易写坏；聊天模式（`chat`）只留联网工具。
 *   学习者的默认是这两种时，课改用传统模式。它从 0.4.1 起不在选择框里，但照样能按名字用。
 * - 默认是别的、或者他自己配的，就照他的。
 */
const NOT_FOR_LESSONS = new Set(['ptc', 'chat']);
async function presetFor(presets) {
    const usual = (await presets?.resolve())?.id;
    if (usual === undefined || !NOT_FOR_LESSONS.has(usual))
        return usual;
    const plain = await presets?.resolve('standard').catch(() => undefined);
    return plain && plain.broken === undefined ? plain.id : usual;
}
/** `Context.root`，这个插件只引用类型，所以照它的名字取。 */
const ROOT = Symbol.for('cordis.root');
export class NoRoomError extends Error {
}
/** 工作区 ID 对应的文件夹；0.4 起也可能放在它的默认环境里。 */
export function workspaceDirectory(ctx, workspaceId) {
    const registry = ctx.get('workspaceRegistry');
    const { path, defaultEnvironmentId } = registry?.get(workspaceId) ?? {};
    return path ?? (defaultEnvironmentId === undefined ? undefined : registry?.environments?.mainDirectory(defaultEnvironmentId));
}
/** `own`：学习者单独给 DSH-Grind 选的模型。没有就用 DSH 的默认模型，档位也照它的。 */
export async function openRoom(ctx, workspaceId, own) {
    return openRoomAt(ctx, workspaceDirectory(ctx, workspaceId), own);
}
export async function openRoomAt(ctx, cwd, own) {
    const service = (name) => ctx.get(name);
    // 谁建的对话，谁一停就跟着从列表里撤掉。用根上的来建，更新插件时课还在（rc.5 `agents.create` 归调用的那个上下文）
    const agents = ctx[ROOT]?.get('agents') ?? ctx.get('agents');
    const model = (own ?? service('agentDefaultModel')?.currentSelection());
    if (!agents || cwd === undefined || !model)
        throw new NoRoomError('this host cannot give a course its own conversation');
    const presets = service('agentPresets');
    const preset = await presetFor(presets);
    const { agent } = await agents.create({
        sessionId: `session-${randomUUID()}`,
        meta: { cwd, origin: 'side', ...(preset === undefined ? {} : { agentPreset: preset }) },
        agentOptions: { ...model },
        setup: async (agentCtx) => {
            installModelSelection(agentCtx);
            if (preset !== undefined)
                await presets?.mount(agentCtx, preset);
        },
    });
    // 单独选的要记进这个对话。不记的话，还没开讲就重开 DSH，宿主会换成它的默认模型
    if (own)
        agent.model.select(model);
    return String(agent.id);
}
//# sourceMappingURL=room.js.map