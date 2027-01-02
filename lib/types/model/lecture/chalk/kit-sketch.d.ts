import { type Course, type Material } from './kit-types.js';
import type { Part } from './types.js';
export type Spot = readonly [number, number];
export type More = Record<string, string | number | boolean>;
export type Say = (cn: string, en: string) => string;
export declare const only: (k: number, last: number) => Record<string, number>;
export declare const tidy: (v: number, n?: number) => number;
/** 过这些点的一条顺滑的线；closed 就绕回来。 */
export declare function smooth(pts: readonly Spot[], closed?: boolean, cut?: number): Spot[];
export declare const pen: (id: string, pts: readonly Spot[], more?: More) => Part;
export declare const curvy: (id: string, pts: readonly Spot[], more?: More) => Part;
export declare const blob: (id: string, pts: readonly Spot[], more?: More) => Part;
export declare const ringOf: (x: number, y: number, rx: number, ry: number, turn?: number, n?: number) => Spot[];
export declare const oval: (id: string, x: number, y: number, rx: number, ry: number, more?: More, turn?: number) => Part;
/** 一圈里的一段，角度按度数。 */
export declare const sweep: (x: number, y: number, rx: number, ry: number, a: number, b: number, n?: number) => Spot[];
/** 来回弯的线：从 a 到 b，弯 n 下，弯多高。 */
export declare const wiggle: ([x, y]: Spot, [x2, y2]: Spot, n: number, h: number) => Spot[];
/** 一处标注：中文、英文、指着哪儿、字写在哪儿、字朝哪边、讲到它时说什么。 */
export type Place = readonly [string, string, Spot, Spot, 'left' | 'right', string, string];
/** 所有标注；到第 step 步把 look 那一处点亮，下面说一句它管什么。 */
export declare function callouts(places: Readonly<Record<string, Place>>, look: string, z: Say, y: number, step?: number): Part[];
/** 一张“指哪儿讲哪儿”的结构图。 */
export declare function atlas(a: {
    name: string;
    title: [string, string];
    course: Course;
    cue: RegExp;
    shows: string;
    x?: [number, number];
    y: [number, number];
    first: string;
    places: Readonly<Record<string, Place>>;
    draw: (z: Say) => Part[];
    reads?: (z: Say) => Part[];
}): Material;
//# sourceMappingURL=kit-sketch.d.ts.map