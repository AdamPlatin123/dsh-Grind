/**
 * 音标。字幕照原样写 /ə/，配音念出那个音来。
 *
 * 语音不认得音标：`ə` 念出来是空的，`uː` 念成字母 U，`tə` 念成字母 T（2027-01-01 用婷婷量的）。
 * - 中文课：单个的音换成口型最近的字，「/uː/」念「呜」，「/tə/」念「特」。这些字的共振峰量过，和那个音对得上；
 *   写成 oo、tuh 反而不准。
 * - 英文课：换成英文里大家这样拼的读法：uh、ooh、tuh。
 * - 标的是旁边那个词的，就念那个词：「cat 读作 /kæt/」念两遍 cat，比拼出来的准。
 */
/** 音标换成念得出来的字。没有音标的一个字不动。 */
export declare const ipaAloud: (say: string, zh: boolean, around?: string) => string;
/** 字幕上的音标先收起来，别的改完再放回去：里面的 i、t 不是数学字母，不能斜着写。 */
export declare function besideIpa(say: string, change: (text: string) => string): string;
//# sourceMappingURL=ipa.d.ts.map