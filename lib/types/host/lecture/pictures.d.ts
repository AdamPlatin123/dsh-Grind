import type { Picture } from '../../model/lecture/types.js';
/** 只留东西的名字。全去掉了就用原来的。 */
export declare const nameOf: (query: string) => string;
/** 标题和说明里有没有提到要找的东西。词尾不同也算（cells 和 cell，mitochondria 和 mitochondrion）。 */
export declare function mentions(text: string, name: string): boolean;
export interface Found extends Omit<Picture, 'src'> {
    readonly pick: string;
    readonly about: string;
    readonly url: string;
}
export type PictureTrouble = 'unreachable' | 'off';
export declare class PictureError extends Error {
    readonly code: PictureTrouble;
    constructor(code: PictureTrouble);
}
/** 看文件开头认格式，不信对方说的。只认这四种，都不会带程序。 */
export declare function typeOf(bytes: Buffer): string | null;
export declare class Pictures {
    #private;
    private readonly dir;
    private readonly send;
    private readonly now;
    private readonly wait;
    constructor(dir?: string, send?: typeof fetch, now?: () => number, wait?: (ms: number) => Promise<unknown>);
    /** 读一次学习者的选择。没存过就是开着。 */
    open(): Promise<this>;
    get on(): boolean;
    turn(on: boolean): Promise<void>;
    search(asked: string): Promise<Found[]>;
    /** 把挑中的都拿到手。返回没拿到的和原因，写给导师看。 */
    keep(picks: readonly string[]): Promise<Map<string, string>>;
    read(pick: string): Promise<Picture | undefined>;
}
//# sourceMappingURL=pictures.d.ts.map