import type { WebServerLike } from './http.js';
import type { Recall } from './recall.js';
import type { Study } from './study.js';
import { guarded } from './trust-fence.js';
export declare const STUDY_PREFIX = "/diagnostic-tutor/study";
type RoomSides = [room?: (workspaceId: string) => Promise<string>, moved?: () => Promise<void>];
export declare function createStudyHandler(study: Study, recall?: Recall, room?: (workspaceId: string) => Promise<string>, moved?: () => Promise<void>): ReturnType<typeof guarded>;
export declare function registerStudyHttp(server: WebServerLike, study: Study, recall?: Recall, ...rooms: RoomSides): () => void;
export {};
//# sourceMappingURL=http-study.d.ts.map