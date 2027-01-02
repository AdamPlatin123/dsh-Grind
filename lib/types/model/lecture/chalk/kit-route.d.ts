/** 计算机网络：路怎么找。路由器、交换机、自治系统都由程序真的算一遍，换一张拓扑，结果跟着换。 */
import { type Link } from './kit-links.js';
import { type Material } from './kit-types.js';
/** 每一轮把自己的表告诉邻居，听来的更近就改。直到没人再改。 */
export declare function vectorRun(names: readonly string[], links: readonly Link[]): number[][][];
/** 号最小的当根，每台留一条离根最近的路，别的线先不用。一样近时挑号小的邻居。 */
export declare function spanRun(names: readonly string[], links: readonly Link[]): {
    root: string;
    far: Map<string, number>;
    keep: Set<number>;
};
export declare const ROUTE: readonly Material[];
//# sourceMappingURL=kit-route.d.ts.map