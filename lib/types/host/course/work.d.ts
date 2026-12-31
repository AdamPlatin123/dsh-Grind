/** 课后题怎么往下走：留题、交上来、导师看完、跳过、要不要先补一节。只改记录，叫导师在 `work-http.ts`。 */
import type { Circuit } from '../../model/circuit/plan.js';
import type { WorkArgs } from '../../model/course/schema.js';
import type { Work } from '../../model/course/work.js';
export declare const newWork: (sessionId: string, lessonId: string, question: string, circuit?: Circuit) => Work;
export declare function handIn(work: Work, lines: string[], stuck: boolean): Work;
/** 导师看完了。说的是第几步，得真有那一步。 */
export declare function reviewed(work: Work | undefined, { verdict, line, say, cause, before }: Omit<WorkArgs, 'lesson'>): Work;
//# sourceMappingURL=work.d.ts.map