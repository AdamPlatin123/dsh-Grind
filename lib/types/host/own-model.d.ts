import type { Context } from '@deepseek-ai/cordis';
import type { ModelChoices, OwnModel, ModelPick } from '../model/own-model.js';
export declare class ModelGoneError extends Error {
    constructor();
}
/** 等一会儿。没等到、出了错，就用 `instead`。 */
export declare const soon: <T>(work: Promise<T>, instead: T) => Promise<T>;
export declare class OwnModels {
    #private;
    private readonly ctx;
    private readonly dir;
    constructor(ctx: Context, dir?: string);
    open(): Promise<this>;
    get own(): OwnModel | null;
    /** 新开一门课用哪个。没选过就没有，跟着 DSH。 */
    forCourse(): Promise<ModelPick | undefined>;
    /** `null` 是改回跟着 DSH。 */
    pick(next: ModelPick | null): Promise<void>;
    choices(): Promise<ModelChoices>;
}
//# sourceMappingURL=own-model.d.ts.map