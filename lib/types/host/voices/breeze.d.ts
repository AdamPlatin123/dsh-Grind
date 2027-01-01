import type { Speaker } from './index.js';
import type { Ask, Call } from './run.js';
export declare const breeze: (ask: Ask) => Call;
/** 它一次只肯念一句，同时来两句就回 409。我们会提前备两句，所以排着队发。 */
export declare const breezeHome: Speaker;
//# sourceMappingURL=breeze.d.ts.map