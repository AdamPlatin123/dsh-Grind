import type { TableAction } from './types.js';
/** 比较当步已经填出的数字。只认明确点名的两行和明确数量，不猜行号、单位或空格。 */
export declare function rowAgreement(say: string, rows: readonly string[][]): string | undefined;
export declare function tableTrend(table: TableAction, say: string): string | undefined;
//# sourceMappingURL=table-trend.d.ts.map