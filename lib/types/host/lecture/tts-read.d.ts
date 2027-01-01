import type { TtsConfig } from '../../model/tts.js';
/** 认不出来的几样，原样留着，存的时候放回去：可能是手写漏了一样，也可能是更新的版本写的。 */
export interface Odd {
    readonly services: readonly unknown[];
    readonly voices: readonly unknown[];
}
export declare const NOTHING_ODD: Odd;
export interface ReadConfig {
    readonly config: TtsConfig;
    readonly odd: Odd;
    /** 有的地方去掉了，或者换成默认的了。再存一次它就没了，要先留一份原来的。 */
    readonly lost: boolean;
}
/** 不是 JSON 就抛错。 */
export declare function readConfig(text: string): ReadConfig;
/** 存进文件的样子：认得的在前，认不出来的跟在后面。 */
export declare const withOdd: (config: TtsConfig, { services, voices }: Odd) => unknown;
//# sourceMappingURL=tts-read.d.ts.map