/** 照着图认出来的字怎么收拾；照片是哪种格式。纯函数。 */
import { plainChars } from '../../model/book/lines.js';
import { readingOrder } from '../../model/book/split.js';
/** 认出来的字里常见的写法，换成书上印的那一种。拿不准的不改。 */
export const tidy = (text) => plainChars(text).replace(/°\s*C(?![A-Za-z])/g, '℃').replace(/\s+/g, ' ');
/** Mac 认出来的，每行带着位置，先后不一定对。排成和 PDF 里读出来的一样。 */
export function scannedLines(seen) {
    return readingOrder(seen.flatMap(({ y, h, runs }) => {
        const own = runs.filter(([, w]) => w > 0).map(([x, w, text]) => [x, w, tidy(text)]);
        return h <= 0 || own.every(([, , text]) => text.trim() === '') ? [] : [{ y, h, runs: own }];
    }));
}
/** 看文件开头认照片的格式，不看后缀。iPhone 拍的多半是 heic。 */
export function photoType(bytes) {
    const head = Buffer.from(bytes.subarray(0, 16));
    if (head.subarray(0, 3).toString('hex') === 'ffd8ff')
        return 'jpg';
    if (head.subarray(0, 4).toString('hex') === '89504e47')
        return 'png';
    const text = head.toString('latin1');
    if (/^....ftyp(?:hei|hev|mif1|msf1)/s.test(text))
        return 'heic';
    return text.startsWith('RIFF') && text.slice(8, 12) === 'WEBP' ? 'webp' : null;
}
//# sourceMappingURL=scan.js.map