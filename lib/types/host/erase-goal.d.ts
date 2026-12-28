import type { DtutorDomain } from './store.js';
/** 目标还连着别的对话，就只断开这一个。对话和目标的连接最后删，中途断了下次还找得到。 */
export declare function eraseGoal(domain: DtutorDomain, sessionId: string): Promise<void>;
//# sourceMappingURL=erase-goal.d.ts.map