/**
 * 把小抄存进这个对话的工作区，放在「学习笔记」文件夹里。
 *
 * 用宿主自己的文件服务写，按这个对话现在的权限来：对话是「仅可查看」就不写，请学习者自己改，插件不替他放开。
 * 只新建，从不覆盖：同名的已经有了，就在名字后面加数字。
 */
import type { Context } from '@deepseek-ai/cordis';
export type SaveProblem = 'no-workspace' | 'read-only' | 'failed';
export declare class SaveError extends Error {
    readonly code: SaveProblem;
    constructor(code: SaveProblem);
}
/** 主题是学习者随便写的，去掉文件名里不能用的字。 */
export declare function fileName(topic: string): string;
export declare function saveNotes(ctx: Context, sessionId: string, topic: string, locale: 'zh' | 'en', text: string): Promise<string>;
//# sourceMappingURL=save-notes.d.ts.map