/**
 * 把配音设置文件读成能用的样子。
 *
 * 一家服务、一个声音里有一小处写得不对，补好照用；整个都认不出来的，只跳过它，别的照用。
 * 以前是整份当没有，下次一存，学习者自己配好的就真的没了。
 */
import { GptSovitsVoiceSchema, OpenAiTtsEndpointSchema, readTtsConfig } from '../../model/tts.js';
export const NOTHING_ODD = { services: [], voices: [] };
const isRow = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
/** `mend`：只有一小处不对的，补好了给回来；补不了就是空的。 */
function sift(value, schema, most, mend) {
    const [good, odd] = [[], []];
    let lost = value !== undefined && !Array.isArray(value);
    for (const one of Array.isArray(value) ? value : []) {
        const fine = schema.safeParse(one).success;
        const use = fine ? one : mend(structuredClone(one));
        if (use === undefined || good.length >= most) {
            odd.push(one);
            continue;
        }
        good.push(use);
        if (!fine)
            lost = true;
    }
    return { good, odd, lost };
}
/** 不是 JSON 就抛错。 */
export function readConfig(text) {
    // 记事本存的文件，开头会多一个看不见的字
    const raw = JSON.parse(text.replace(/^\ufeff/, ''));
    if (!isRow(raw))
        throw new Error('not-a-config');
    const { voices: rawVoices, ...fields } = isRow(raw.gptsovits) ? raw.gptsovits : {};
    const voices = sift(rawVoices, GptSovitsVoiceSchema, 64, (one) => readTtsConfig({ gptsovits: { voices: [one] } }).config.gptsovits.voices[0]);
    const services = sift(raw.openai, OpenAiTtsEndpointSchema, 32, (one) => readTtsConfig({ openai: [one] }).config.openai[0]);
    const { config, flawed } = readTtsConfig({ ...raw, gptsovits: { ...fields, voices: voices.good }, openai: services.good });
    return {
        config,
        odd: { services: services.odd, voices: voices.odd },
        lost: flawed || voices.lost || services.lost || (raw.gptsovits !== undefined && !isRow(raw.gptsovits)),
    };
}
/** 存进文件的样子：认得的在前，认不出来的跟在后面。 */
export const withOdd = (config, { services, voices }) => ({ ...config, gptsovits: { ...config.gptsovits, voices: [...config.gptsovits.voices, ...voices] }, openai: [...config.openai, ...services] });
//# sourceMappingURL=tts-read.js.map