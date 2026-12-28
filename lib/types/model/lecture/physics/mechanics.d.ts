/** 所有位置、速度、力都按 SI 计算。每帧从初值和时间直接求解，拖回同一时刻不会漂移。 */
import type { Params, PhysicsSpec } from './types.js';
export declare function projectileAt(p: Params, t: number): {
    x: number;
    y: number;
    vx: number;
    vy: number;
    height: number;
    flight: number;
    range: number;
    peak: number;
};
/** 保留旧课 6 s 的画面。新量级的刹车若更晚停住，时间轴要够长，分成 6 格。 */
export declare function motionSpan(p: Params): number;
export declare function motionAt(p: Params, t: number): {
    x: number;
    v: number;
    distance: number;
    a: number;
    v0: number;
    turn: number;
};
export declare const RAMP_LENGTH = 5;
/** 设最大静摩擦系数和动摩擦系数相同。从静止释放，不允许摩擦力把物块拉上坡。 */
export declare function inclineAt(p: Params, t: number): {
    theta: number;
    weight: number;
    normal: number;
    friction: number;
    drive: number;
    a: number;
    duration: number;
    still: boolean;
    v: number;
    x: number;
};
export declare function springAt(p: Params, t: number): {
    x: number;
    v: number;
    force: number;
    kinetic: number;
    potential: number;
    period: number;
    A: number;
};
/** 碰撞用时忽略，第二辆车起初静止。x1、x2 分别以两车接触时各自的位置为零。 */
export declare function collisionAt(p: Params, t: number): {
    hit: number;
    u: number;
    x1: number;
    x2: number;
    v1: number;
    v2: number;
    momentum: number;
    kinetic: number;
    initial: number;
};
/** 单摆有限摆幅。周期用算术几何平均数求完整椭圆积分，摆角用无量纲方程 θ″ = −sin θ 积分。 */
export declare function pendulumPeriod(p: Params): number;
export declare function pendulumAt(p: Params, t: number): {
    theta: number;
    angle: number;
    limit: number;
    v: number;
    period: number;
    length: number;
};
export declare function circularAt(p: Params, t: number): {
    theta: number;
    v: number;
    r: number;
    vx: number;
    vy: number;
    a: number;
    force: number;
    period: number;
};
/** 阿特伍德机。两边从静止、等高释放，左 A 朝下为正。各移 1 m 时结束展示。 */
export declare function pulleyAt(p: Params, t: number): {
    m1: number;
    m2: number;
    weight1: number;
    weight2: number;
    tension: number;
    a: number;
    x: number;
    v: number;
    length1: number;
    length2: number;
    duration: number;
};
export declare const mechanics: Record<string, PhysicsSpec>;
//# sourceMappingURL=mechanics.d.ts.map