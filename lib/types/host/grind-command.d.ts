/** 用户主动打 `/grind 科目与要求`：只记下意图，由学习页预填；不在这里开课。 */
import type { Context } from '@deepseek-ai/cordis';
export type ParsedGrind = {
    readonly ok: true;
    readonly brief: string;
    readonly topic: string;
} | {
    readonly ok: false;
    readonly text: string;
};
export interface GrindPrefill {
    readonly topic: string;
    readonly brief: string;
}
/** 原话全文留给导师；主题取第一句作记录名，不靠关键词推断意图。 */
export declare function parseGrind(raw: string): ParsedGrind;
export declare function rememberGrindIntake(sessionId: string, intake: GrindPrefill): void;
/** 一次性领取；没领到的返回 undefined。 */
export declare function takeGrindIntake(sessionId: string): GrindPrefill | undefined;
/** 测试用：清掉上一次留下的意图。 */
export declare function clearGrindIntakes(): void;
/** DSH 的可选用户命令服务；旧宿主没有它时安静不注册。不是模型工具。 */
export declare function registerGrindCommand(ctx: Context): void;
//# sourceMappingURL=grind-command.d.ts.map