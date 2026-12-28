/** 一门课换到另一个对话：把一张表里属于它的记录照抄一份，编号换成新的。原来的不动，由叫的人核对过再删。 */
import { splitKey } from '../model/course/types.js';
export async function carryRows(table, from, to) {
    const own = [...table.entries()].filter(([, row]) => splitKey(row.sessionId).sessionId === from);
    // 每张表的键、讲课记录的 sessionId 都以对话编号开头，后面接着第几节、第几段
    const renamed = (text) => to + text.slice(from.length);
    for (const [key, row] of own)
        await table.put(renamed(key), { ...row, sessionId: renamed(row.sessionId), ...(row.id === key ? { id: renamed(key) } : {}) });
    return own.map(([, row]) => row);
}
//# sourceMappingURL=carry.js.map