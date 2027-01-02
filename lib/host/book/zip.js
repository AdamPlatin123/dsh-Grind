import { crc32, inflateRawSync } from 'node:zlib';
import { BookError, MAX_BYTES } from './upload.js';
/** 压缩包末尾那张目录：每个文件叫什么，放在哪。 */
export function directoryOf(bytes, limit = Infinity) {
    const zip = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const end = zip.lastIndexOf(Buffer.from('504b0506', 'hex'));
    if (end < 0 || end + 22 > zip.length)
        return;
    const [size, from] = [zip.readUInt32LE(end + 12), zip.readUInt32LE(end + 16)];
    if (from + size > end)
        return;
    const all = [];
    for (let at = from; at + 46 <= from + size && zip.readUInt32LE(at) === 0x02014b50;) {
        if (all.length >= limit)
            return;
        const name = zip.readUInt16LE(at + 28);
        const next = at + 46 + name + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
        if (next > from + size)
            return;
        all.push({ at, name: zip.toString('utf8', at + 46, at + 46 + name), local: zip.readUInt32LE(at + 42) });
        at = next;
    }
    return { zip, end, from, size, entries: all };
}
/** 只在内存里读指定的条目。限制累计解压量，重复引用也算，图片和字体不解压。 */
export function epubArchive(bytes) {
    const directory = directoryOf(bytes, 10_000);
    if (!directory || directory.from + directory.size !== directory.end)
        throw new BookError('broken');
    const { zip, from, end, entries } = directory;
    const files = new Map(entries.map(entry => [entry.name, entry]));
    if (files.size !== entries.length || entries.length !== zip.readUInt16LE(end + 10))
        throw new BookError('broken');
    let left = MAX_BYTES.text;
    return (path) => {
        const entry = files.get(path);
        if (!entry)
            throw new BookError('broken');
        const { at, local } = entry;
        if (local + 30 > from || zip.readUInt32LE(local) !== 0x04034b50)
            throw new BookError('broken');
        if ((zip.readUInt16LE(at + 8) | zip.readUInt16LE(local + 6)) & 1)
            throw new BookError('locked');
        const method = zip.readUInt16LE(at + 10);
        const length = zip.readUInt32LE(at + 24);
        if (length > left)
            throw new BookError('heavy');
        if ((method !== 0 && method !== 8) || method !== zip.readUInt16LE(local + 8))
            throw new BookError('broken');
        const nameEnd = local + 30 + zip.readUInt16LE(local + 26);
        const start = nameEnd + zip.readUInt16LE(local + 28);
        const stop = start + zip.readUInt32LE(at + 20);
        if (stop > from || zip.toString('utf8', local + 30, nameEnd) !== path)
            throw new BookError('broken');
        const raw = zip.subarray(start, stop);
        const content = method === 8 ? inflateRawSync(raw, { maxOutputLength: Math.max(1, length) }) : raw;
        if (content.length !== length || crc32(content) !== zip.readUInt32LE(at + 16))
            throw new BookError('broken');
        left -= content.length;
        const encoding = content[0] === 0xff ? 'utf-16le' : content[0] === 0xfe ? 'utf-16be' : 'utf-8';
        return new TextDecoder(encoding, { fatal: true }).decode(content);
    };
}
//# sourceMappingURL=zip.js.map