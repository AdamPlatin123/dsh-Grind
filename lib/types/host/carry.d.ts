/** 抄了哪些：表名对着原来的记录，存备份用。 */
export type Carried = Readonly<Record<string, readonly unknown[]>>;
interface Rows<T> {
    entries(): Iterable<[string, T]>;
    put(key: string, value: T): Promise<void>;
}
export declare function carryRows<T extends {
    readonly sessionId: string;
    readonly id?: unknown;
}>(table: Rows<T>, from: string, to: string): Promise<T[]>;
export {};
//# sourceMappingURL=carry.d.ts.map