import type { Part } from './types.js';
export interface Link {
    readonly a: string;
    readonly b: string;
    readonly w: number;
    readonly oneWay: boolean;
}
export interface Spot {
    readonly x: number;
    readonly y: number;
}
/** `A-B 3` 是双向、长 3，`A>B 3` 是单向。没写数的长 1。写错的那一条原样退回。 */
export declare function linksOf(list: readonly string[]): {
    names: string[];
    links: Link[];
    bad?: string;
};
/** 摆成一圈，第一个在正上方。 */
export declare const ring: (names: readonly string[], r: number, cx?: number, cy?: number) => Map<string, Spot>;
/** 一条边，从圈的边上画到圈的边上。来回各有一条时各弯一点，不叠在一起。 */
export declare function edge(id: string, spots: ReadonlyMap<string, Spot>, { a, b, oneWay }: Link, more?: Record<string, string | number | boolean | undefined>, both?: boolean): Part;
export declare const node: (id: string, { x, y }: Spot, text: string, more?: Record<string, string | number | boolean | undefined>) => Part[];
/** 整张图：边在下面，点在上面。 */
export declare function web(spots: ReadonlyMap<string, Spot>, links: readonly Link[], weights: boolean, more?: {
    node?: (name: string) => Record<string, string | number | boolean | undefined>;
    edge?: (link: Link, i: number) => Record<string, string | number | boolean | undefined>;
}): Part[];
export declare const badLink: (bad: string) => string;
//# sourceMappingURL=kit-links.d.ts.map