import type { LectureView } from '../../model/lecture/types.js';
import type { HttpDeps } from './http.js';
import type { WakeResult } from './prompt.js';
export declare function continueText(view: LectureView): string;
export declare function followThrough({ store, wake, running, teaching, quizNext }: HttpDeps): {
    track: ({ lecture, segments }: LectureView, skip?: string) => void;
    poll: (key: string) => WakeResult | undefined;
    ended: (id: string) => void;
    forget: (id: string) => void;
};
//# sourceMappingURL=resume.d.ts.map