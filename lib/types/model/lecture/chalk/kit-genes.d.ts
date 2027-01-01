import { type Material } from './kit-types.js';
/** `AaXBY` 拆成一对一对：伴性的写在 X 后面，Y 上没有。 */
export declare const pairsOf: (type: string) => string[][];
/** 系谱：一种遗传方式说不说得通，把每个人可能的基因型一个个试过去。a 是致病基因。 */
interface Person {
    readonly id: string;
    readonly man: boolean;
    readonly ill: boolean | undefined;
    readonly born: boolean;
}
interface Family {
    readonly people: readonly Person[];
    readonly couples: readonly {
        readonly man: string;
        readonly woman: string;
        readonly kids: readonly string[];
    }[];
}
export declare const MODES: readonly ["autosomal recessive", "autosomal dominant", "X-linked recessive", "X-linked dominant"];
export declare function readFamily(people: readonly string[], couples: readonly string[]): Family | string;
export declare function fits({ people, couples }: Family, mode: (typeof MODES)[number]): boolean;
/** 编码链翻成氨基酸，遇到终止就停。 */
export declare function protein(dna: string): string[];
export declare const GENES: readonly Material[];
export {};
//# sourceMappingURL=kit-genes.d.ts.map