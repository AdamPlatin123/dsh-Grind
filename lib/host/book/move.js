/** 把写好的换过去。Windows 上刚写完的文件常被杀毒软件占住一小会儿，那时换不了，等一等再试；别的错照样报。 */
import { rename } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
const HELD = new Set(['EPERM', 'EACCES', 'EBUSY']);
const WAITS_MS = [30, 80, 200, 500, 1000];
export async function move(from, to, waits = process.platform === 'win32' ? WAITS_MS : [], change = rename) {
    for (const wait of waits) {
        try {
            await change(from, to);
            return;
        }
        catch (error) {
            if (!HELD.has(error.code ?? ''))
                throw error;
        }
        await sleep(wait);
    }
    await change(from, to);
}
//# sourceMappingURL=move.js.map