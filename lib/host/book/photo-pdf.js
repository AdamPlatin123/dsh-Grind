/** 几张 JPEG 照片按顺序拼成一份 PDF，一张一页。照片原样放进去，不重新压。照片在界面那边已经转正、缩小过了。 */
/** 照片有多大，写在 JPEG 的一段记号里。读不出来就不是一张能用的 JPEG。 */
export function jpegSize(bytes) {
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8)
        return undefined;
    for (let at = 2; at + 9 < bytes.length;) {
        if (bytes[at] !== 0xff)
            return undefined;
        const mark = bytes[at + 1];
        if (mark === 0xff) {
            at += 1;
            continue;
        }
        if (mark >= 0xc0 && mark <= 0xcf && mark !== 0xc4 && mark !== 0xc8 && mark !== 0xcc) {
            const [h, w, parts] = [bytes[at + 5] * 256 + bytes[at + 6], bytes[at + 7] * 256 + bytes[at + 8], bytes[at + 9]];
            return w > 0 && h > 0 && (parts === 1 || parts === 3) ? { w, h, gray: parts === 1 } : undefined;
        }
        at += 2 + bytes[at + 2] * 256 + bytes[at + 3];
    }
    return undefined;
}
/** 一页按 A4 的宽来摆，高照照片的比例。 */
const WIDE = 595;
export function photosToPdf(photos) {
    const parts = [Buffer.from('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n', 'latin1')];
    const starts = [];
    let size = parts[0].length;
    const put = (no, head, body) => {
        starts[no] = size;
        const all = [Buffer.from(`${no} 0 obj\n${head}\n`, 'latin1'), ...(body ? [Buffer.from('stream\n', 'latin1'), Buffer.from(body), Buffer.from('\nendstream\n', 'latin1')] : []), Buffer.from('endobj\n', 'latin1')];
        for (const one of all) {
            parts.push(one);
            size += one.length;
        }
    };
    put(1, '<< /Type /Catalog /Pages 2 0 R >>');
    put(2, `<< /Type /Pages /Count ${photos.length} /Kids [${photos.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
    photos.forEach((bytes, i) => {
        const own = jpegSize(bytes);
        if (!own)
            throw new Error('not a photo');
        const high = Math.round((WIDE * own.h) / own.w);
        const draw = Buffer.from(`q ${WIDE} 0 0 ${high} 0 0 cm /P Do Q`, 'latin1');
        const no = 3 + i * 3;
        put(no, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${WIDE} ${high}] /Contents ${no + 1} 0 R /Resources << /XObject << /P ${no + 2} 0 R >> >> >>`);
        put(no + 1, `<< /Length ${draw.length} >>`, draw);
        put(no + 2, `<< /Type /XObject /Subtype /Image /Width ${own.w} /Height ${own.h} /ColorSpace /${own.gray ? 'DeviceGray' : 'DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>`, bytes);
    });
    const count = 3 + photos.length * 3;
    const table = Array.from({ length: count - 1 }, (_, i) => `${String(starts[i + 1]).padStart(10, '0')} 00000 n \n`).join('');
    parts.push(Buffer.from(`xref\n0 ${count}\n0000000000 65535 f \n${table}trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${size}\n%%EOF\n`, 'latin1'));
    return Buffer.concat(parts);
}
//# sourceMappingURL=photo-pdf.js.map