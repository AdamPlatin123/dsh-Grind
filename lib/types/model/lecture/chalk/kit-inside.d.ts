/** 计算机里面还缺的几样：管程、SPOOLing、开机、驱动分层、链路状态、总线、运算器、多周期、微程序。 */
import { type Link } from './kit-links.js';
import { type Material } from './kit-types.js';
interface Room {
    full: number;
    eat: string[];
    fill: string[];
    who: string;
    did: number;
    woke: string | undefined;
}
/** 管程里一次只有一个人：空了就等“有货”，满了就等“有空位”。做成一件事就叫醒对面等着的第一个。 */
export declare function roomRun(events: readonly string[], size: number): Room[] | string;
/** 从一台路由器出发的最短路：多远、从哪台过来、第一步走谁。 */
export declare function pathsFrom(root: string, names: readonly string[], links: readonly Link[]): Map<string, {
    far: number;
    from: string;
    hop: string;
}>;
export declare const INSIDE: readonly Material[];
export {};
//# sourceMappingURL=kit-inside.d.ts.map