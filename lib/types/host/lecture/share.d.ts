import type { LectureView, SharedLesson } from '../../model/lecture/types.js';
import type { WebServerLike } from '../http.js';
import { guarded } from '../trust-fence.js';
import type { Pictures } from './pictures.js';
import type { LectureStore } from './store.js';
export declare const SHARE_PREFIX = "/diagnostic-tutor/share";
/** 能给别人看的那部分。 */
export declare function sharedOf({ lecture, segments }: LectureView, pictures: Pick<Pictures, 'read'>): Promise<SharedLesson>;
export declare function pageOf(lesson: SharedLesson, player: string): string;
export declare function createShareHandler(store: Pick<LectureStore, 'view'>, pictures: Pick<Pictures, 'read'>, player?: () => Promise<string>): ReturnType<typeof guarded>;
export declare const registerShareHttp: (server: WebServerLike, store: LectureStore, pictures: Pictures) => (() => void);
//# sourceMappingURL=share.d.ts.map