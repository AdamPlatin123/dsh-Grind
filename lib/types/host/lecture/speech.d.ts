import type { Context } from '@deepseek-ai/cordis';
import type { WebServerLike } from '../http.js';
import { guarded } from '../trust-fence.js';
export declare const VOICE_PREFIX = "/diagnostic-tutor/voice";
/** `offline`：根本没连上。`failed`：连上了，对方出了错，或者回来的不是声音。 */
export type SpeechProblem = 'no-account' | 'no-balance' | 'busy' | 'offline' | 'failed';
export declare class SpeechError extends Error {
    readonly code: SpeechProblem;
    constructor(code: SpeechProblem);
}
export interface Keys {
    ready(): Promise<boolean>;
    key(): Promise<string | undefined>;
}
export declare function hostKeys(ctx: Context): Keys;
/** 一边合成一边返回的 WAV，文件头里的长度是占位的。按实际收到的写回去，播放器才知道有多长。 */
export declare function fixLength(wav: Buffer): Buffer;
export declare class Speech {
    #private;
    readonly keys: Keys;
    private readonly send;
    private readonly dir;
    private readonly againMs;
    constructor(keys: Keys, send?: typeof fetch, dir?: string, againMs?: number);
    speak(text: string, voice: string): Promise<Buffer>;
}
export declare function createVoiceHandler(speech: Speech): ReturnType<typeof guarded>;
export declare const registerVoiceHttp: (ctx: Context, server: WebServerLike) => (() => void);
//# sourceMappingURL=speech.d.ts.map