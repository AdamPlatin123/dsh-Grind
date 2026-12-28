/** 学习者彻底删掉一个主题时，把它的诊断从磁盘上删掉。 */
import { blueprintKey } from '../model/schema.js';
/** 目标还连着别的对话，就只断开这一个。对话和目标的连接最后删，中途断了下次还找得到。 */
export async function eraseGoal(domain, sessionId) {
    const links = domain.table('session_links');
    const goalId = links.get(sessionId)?.goalId;
    if (goalId === undefined)
        return;
    if (![...links.entries()].some(([id, link]) => id !== sessionId && link.goalId === goalId)) {
        const [probes, blueprints] = [domain.table('probes'), domain.table('blueprints')];
        await probes.deleteMany([...probes.entries()].flatMap(([key, probe]) => (probe.goalId === goalId ? [key] : [])));
        await blueprints.deleteMany([...blueprints.entries()].flatMap(([, one]) => (one.goalId === goalId ? [blueprintKey(goalId, one.rev)] : [])));
        await domain.table('maps').delete(goalId);
        await domain.table('goals').delete(goalId);
    }
    await links.delete(sessionId);
}
//# sourceMappingURL=erase-goal.js.map