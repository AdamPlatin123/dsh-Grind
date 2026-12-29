import { type Params } from './lab-kit.js';
export declare const syncRPM = 1500, runEnd = 2.4;
export declare const maxTorque: (p: Params) => number;
export declare function inductionTorque(peak: number, rpm: number): number;
export declare function runLimit(p: Params): {
    readonly peak: number;
    readonly start: number;
    readonly outcome: "stall";
    readonly final: 0;
    readonly upper?: never;
    readonly barrier?: never;
    readonly delay?: never;
} | {
    readonly peak: number;
    readonly start: number;
    readonly outcome: "critical" | "stall" | "unstable" | "stable";
    readonly final: number;
    readonly upper: number;
    readonly barrier: number | undefined;
    readonly delay: number | undefined;
};
export declare function inductionRun(p: Params): {
    at: (t: number) => {
        rpm: number;
        angle: number;
    };
    limit: {
        readonly peak: number;
        readonly start: number;
        readonly outcome: "stall";
        readonly final: 0;
        readonly upper?: never;
        readonly barrier?: never;
        readonly delay?: never;
    } | {
        readonly peak: number;
        readonly start: number;
        readonly outcome: "critical" | "stall" | "unstable" | "stable";
        readonly final: number;
        readonly upper: number;
        readonly barrier: number | undefined;
        readonly delay: number | undefined;
    };
    outcome: "critical" | "stall" | "unstable" | "stable";
};
export declare function runningAt(p: Params, t: number): {
    rpm: number;
    angle: number;
    on: boolean;
    torque: number;
    load: number;
    brake: number;
    held: boolean;
    margin: number;
    alpha: number;
    peak: number;
    start: number;
    final: number;
    slip: number;
};
export declare const inductionrun: import("./definitions.js").LessonLab;
//# sourceMappingURL=drive-run.d.ts.map