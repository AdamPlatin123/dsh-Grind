import type { Locale, Segment } from './types.js';
/** 选了这一项（null 是跳过）该说的话。 */
export declare function preparedReply({ steps }: Pick<Segment, 'steps'>, reply: string | null): string | undefined;
/** 接在提问那一步后面的一小段。 */
export declare function instantAnswer(segment: Segment, reply: string | null, seq: number, locale: Locale): Segment | undefined;
//# sourceMappingURL=instant.d.ts.map