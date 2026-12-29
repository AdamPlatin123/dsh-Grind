/** 读学习者自己写在白板上的。 */
import type { Jot } from '../../../model/lecture/jots.js'
import { request } from '../../request.js'

export const jotsOf = async (sessionId: string): Promise<readonly Jot[]> => (await request<{ jots: readonly Jot[] }>(`/jots?sessionId=${encodeURIComponent(sessionId)}`, undefined, 'lecture')).jots
