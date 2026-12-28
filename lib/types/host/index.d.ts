/**
 * dsh-diagnostic-tutor v2 — 宿主端入口。
 *
 * 新主题都是一门课（`course/`：摸底、排课、一节节上、小测），讲课用 `lecture/` 的白板。
 * 更早的主题是教学（一堂白板课）或复习考试（`tutor/`，诊断），照样能接着用。
 * `study.ts` 记着每个对话处在哪种模式，各边的规则、工具和回答捕获都先问它。
 *
 * 宿主纪律：
 *   1. 只用具名导出（不用默认导出，防止 Cordis 静默丢弃 inject）。
 *   2. inject 只声明标准配置一定有的服务（tools、storageDomain）；webServer 与 systemPrompt 用 ctx.inject 挂接。
 *   3. 存储打不开时报错并保持静默，绝不拖垮整个配置。讲课记录单独打不开时，诊断照常能用。
 */
import type { Context } from '@deepseek-ai/cordis';
export declare const name = "diagnostic-tutor";
export declare const inject: string[];
export declare function apply(ctx: Context): Promise<void>;
//# sourceMappingURL=index.d.ts.map