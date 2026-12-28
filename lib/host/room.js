/**
 * 给一门课建自己的对话。来源标成 `side`：宿主的左栏和搜索都不列它（rc.5 `tree.ts` sessionVisible、`list.ts` search），
 * 存盘、重试、停止、选模型照旧归宿主管。不带父对话，也不带任何别处的历史。
 */
import { randomUUID } from 'node:crypto';
import { installModelSelection } from '@deepseek-ai/dsh-agent';
export class NoRoomError extends Error {
}
export async function openRoom(ctx, workspaceId) {
    const registry = ctx.get('workspaceRegistry');
    const { path, defaultEnvironmentId } = registry?.get(workspaceId) ?? {};
    return openRoomAt(ctx, path ?? (defaultEnvironmentId === undefined ? undefined : registry?.environments?.mainDirectory(defaultEnvironmentId)));
}
export async function openRoomAt(ctx, cwd) {
    const service = (name) => ctx.get(name);
    const agents = ctx.get('agents');
    const model = service('agentDefaultModel')?.currentSelection();
    if (!agents || cwd === undefined || !model)
        throw new NoRoomError('this host cannot give a course its own conversation');
    const presets = service('agentPresets');
    const preset = (await presets?.resolve())?.id;
    const { provider, model: name } = model;
    const { agent } = await agents.create({
        sessionId: `session-${randomUUID()}`,
        meta: { cwd, origin: 'side', ...(preset === undefined ? {} : { agentPreset: preset }) },
        agentOptions: { provider, model: name },
        setup: async (agentCtx) => {
            installModelSelection(agentCtx);
            if (preset !== undefined)
                await presets?.mount(agentCtx, preset);
        },
    });
    return String(agent.id);
}
//# sourceMappingURL=room.js.map