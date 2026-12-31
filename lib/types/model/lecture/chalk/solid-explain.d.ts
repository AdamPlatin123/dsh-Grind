import { type Body, type Hole, type Plane, type World } from './solid-space.js';
import { type Section } from './solid-section.js';
import type { Chalk, Part, Study } from './types.js';
export declare function label(p: Part, zh: boolean): string;
export declare function dimensions(b: Body, unit: string, zh: boolean): string;
export declare function boreSize(h: Hole, unit: string, zh: boolean): string;
export declare function equation(p: Plane): string;
export declare function sectionName(s: Section, zh: boolean): string;
export declare function squared(u: string, zh: boolean): string;
export declare function insight(w: World, zh: boolean): string;
export declare function study(scene: Chalk, zh: boolean): Study;
//# sourceMappingURL=solid-explain.d.ts.map