/**
 * 语音会念错的多音字。交出去念之前，换成同音、只有一个读音的字：「奇函数」念「基函数」，不念「骑函数」。
 *
 * - 只管念，字幕不动。一个字换一个字，长短不变，读到第几个字照样对得上。
 * - 看前后的字才换：「行变换」换，「进行变换」不换；「重排」换，「权重排序」不换。拿不准的不换。
 * - 单子是用 macOS 的婷婷一个词一个词量出来的（2026-12-28）：和换成错读音的字念出来一模一样，就是念错了。
 *   「概率」「参数」「误差」「倒数」这些念得对，不用列。
 */
/** 交给语音去念的字。长短和原来一样。 */
export declare const asRead: (text: string) => string;
/**
 * 只给 Mac 自带的婷婷换（2026-12-30 念出来再听写量的）：
 * - 单独一个 a、e 会当拼音，「a₁」念成「啊 1」、「E 的旋度」念成「鹅的旋度」。换成「诶」「伊」就是字母的念法。
 * - 「卷积」念成「倦积」。「锩」少见，别的声音不一定认得，它们本来就念得对。
 */
export declare const asTingtingReads: (text: string) => string;
/** 交给 DeepSeek 云端声音去念的字：彻底与婷婷同音字表解耦，单遍合并区间并处理拉丁边界空格。会变长，只能交出去念，不能拿来数念到第几个字。 */
export declare const asDeepSeekReads: (text: string) => string;
/** 豆包语音 3.0（doubao-seed-tts-3.0）：215 句 / 427 考点双音色全量实测通过门禁的专属规则。 */
export declare const asDoubao3Reads: (text: string) => string;
/** 豆包语音 2.0（seed-tts-2.0）：215 句 / 427 考点双音色全量实测通过门禁的专属规则。 */
export declare const asDoubao2Reads: (text: string) => string;
/** 阿里百炼 Qwen Audio 4 TTS（qwen-audio-4-tts）：215 句 / 427 考点双音色全量实测通过门禁的专属规则。 */
export declare const asQwen4Reads: (text: string) => string;
/** 阿里百炼 Qwen3-TTS Flash（qwen3-tts-flash）：215 句 / 427 考点双音色全量实测通过门禁的专属规则。 */
export declare const asQwen3Reads: (text: string) => string;
/** 阿里百炼 CosyVoice v3（cosyvoice-v3-flash / cosyvoice-v3-plus）：215 句 / 427 考点双音色全量实测通过门禁的专属规则。 */
export declare const asCosyVoice3Reads: (text: string) => string;
/** 按第三方云端语音服务（kind + model）返回实测适配的中文单字拼音转换器；未适配的服务返回 `undefined`，继续沿用原有 `asRead`。 */
export declare const readerForService: (kind: string | undefined, model: string | undefined) => ((text: string) => string) | undefined;
//# sourceMappingURL=readings.d.ts.map