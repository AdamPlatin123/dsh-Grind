import type { Moment } from '../physics/moments.js';
import type { Control, Forecast, Params, Study, Trace } from '../physics/types.js';
import type { LessonLab } from './definitions.js';
export type { Params, Forecast, Moment };
export type Text = [string, string];
export type Data = (p: Params, t: number, zh: boolean) => (number | string)[];
export type Fields = [string, string, string, string?, number?][];
export declare const ctl: (key: string, label: string, en: string, min: number, max: number, initial: number, step: number, unit?: string, count?: boolean) => Control;
export declare const stop: (key: string, zh: string, en: string, t: number) => Moment;
export declare const clamp: (n: number, lo?: number, hi?: number) => number;
/** 非零小量用有效数字，避免显示成 0。 */
export declare const fmt: (v: number, d?: number) => string;
export declare const tex: (template: {
    raw: readonly string[] | ArrayLike<string>;
}, ...substitutions: any[]) => string;
export declare function trend(key: string, label: string, en: string, unit: string, tone: Trace['tone'], read: Trace['read'], steps?: boolean): Trace;
export declare const pick: (key: string, label: string, en: string, choices: Text[], initial?: number) => Control;
export type Definition = {
    constraints?: (p: Params, zh: boolean) => string[];
    cue: RegExp;
    title: Text;
    why: Text;
    controls: Control[];
    fields: Fields;
    data: Data;
    marks: LessonLab['moments'];
    hint: Text;
    note: Text | ((p: Params, t: number, zh: boolean) => string);
    assume: Text;
    source: string;
    math?: string[];
    compare: [string, number, number] | ((p: Params) => Params);
    pairHeight?: number;
    primary?: string;
    duration?: number | ((p: Params) => number);
    speed?: number;
    sharedEnd?: boolean;
    trace?: Trace[];
    frame?: Study['frame'];
    forecast?: Forecast & {
        at: string;
        direct?: boolean;
    };
    given?: LessonLab['given'];
    feedback?: LessonLab['feedback'];
    still?: LessonLab['still'];
    caption?: Text;
    art?: string[];
    inline?: string[];
};
export declare const progress: (t: number, end: number, zh: boolean) => string;
export declare function lab(o: Definition): LessonLab;
//# sourceMappingURL=lab-kit.d.ts.map