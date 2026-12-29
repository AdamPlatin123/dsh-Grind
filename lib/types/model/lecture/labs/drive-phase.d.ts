export type Phases = [number, number, number];
export declare const phaseNames: readonly ["A", "B", "C"];
export declare const clarke: ([a, b, c]: Phases) => {
    alpha: number;
    beta: number;
};
export declare function projection(x: number, y: number): number;
export declare const phases: (alpha: number, beta: number) => Phases;
//# sourceMappingURL=drive-phase.d.ts.map