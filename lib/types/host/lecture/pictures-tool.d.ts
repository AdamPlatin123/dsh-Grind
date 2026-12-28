import type { Agent } from '@deepseek-ai/dsh-agent';
import type { ToolDefinition } from '@deepseek-ai/dsh-tools';
import type { WebServerLike } from '../http.js';
import { guarded } from '../trust-fence.js';
import type { Pictures } from './pictures.js';
export declare const PICTURE_TOOL = "whiteboard_pictures";
export declare const PICTURE_PREFIX = "/diagnostic-tutor/picture";
export declare function createPictureTool(pictures: Pictures, isLinked: (agent: Agent | undefined) => boolean): ToolDefinition;
export declare function createPictureHandler(pictures: Pictures): ReturnType<typeof guarded>;
export declare const registerPictureHttp: (server: WebServerLike, pictures: Pictures) => (() => void);
//# sourceMappingURL=pictures-tool.d.ts.map