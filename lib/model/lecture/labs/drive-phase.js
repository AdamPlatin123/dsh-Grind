export const phaseNames = ['A', 'B', 'C'];
export const clarke = ([a, b, c]) => ({ alpha: (2 * a - b - c) / 3, beta: (b - c) / Math.sqrt(3) });
// 等大反向两项相消时去掉最后几位浮点误差，独立的微小电流仍保留。
export function projection(x, y) {
    return Math.abs(x + y) <= 8 * Number.EPSILON * (Math.abs(x) + Math.abs(y)) ? 0 : x + y;
}
export const phases = (alpha, beta) => [alpha, projection(-alpha, Math.sqrt(3) * beta) / 2, projection(-alpha, -Math.sqrt(3) * beta) / 2];
//# sourceMappingURL=drive-phase.js.map