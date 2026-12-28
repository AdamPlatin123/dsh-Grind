/** 把写好的换过去。Windows 上刚写完的文件常被杀毒软件占住一小会儿，那时换不了，等一等再试；别的错照样报。 */
import { rename } from 'node:fs/promises';
export declare function move(from: string, to: string, waits?: readonly number[], change?: typeof rename): Promise<void>;
//# sourceMappingURL=move.d.ts.map