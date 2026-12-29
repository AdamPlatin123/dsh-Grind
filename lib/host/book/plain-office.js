/**
 * 放映版（ppsx）、带宏的（pptm、docm）和普通的 PPT、Word 是同一种东西，只有 `[Content_Types].xml` 里自报的类型不一样。
 * DSH 的转换工具只认普通的，所以送去转之前，把那一行换成普通的。改的是手里这一份，学习者的原文件不动。
 *
 * 换在原来的位置，后面的跟着挪，目录里的位置一起改。不能把旧的留着、新的写在最后：LibreOffice 见到没人认领的一截，会当成坏文件。
 */
import { crc32, inflateRawSync } from 'node:zlib';
const TYPES = '[Content_Types].xml';
const PLAIN = [
    [/application\/vnd\.(?:openxmlformats-officedocument\.presentationml\.slideshow|ms-powerpoint\.(?:presentation|slideshow)\.macroEnabled)\.main\+xml/g, 'application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml'],
    [/application\/vnd\.ms-word\.document\.macroEnabled\.main\+xml/g, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'],
];
/** 这一份 XML 再大也没有这么大。有人故意塞个极大的，就不改了。 */
const MOST = 4 * 1024 ** 2;
/** 压缩包末尾那张目录：每个文件叫什么，放在哪。 */
function listOf(zip, from, size) {
    const all = [];
    for (let at = from; at + 46 <= from + size && zip.readUInt32LE(at) === 0x02014b50;) {
        const name = zip.readUInt16LE(at + 28);
        all.push({ at, name: zip.toString('utf8', at + 46, at + 46 + name), local: zip.readUInt32LE(at + 42) });
        at += 46 + name + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
    }
    return all;
}
/** 看不懂的、本来就是普通的，原样还回去，让转换工具自己说行不行。 */
export function plainOffice(bytes) {
    const zip = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const end = zip.lastIndexOf(Buffer.from('504b0506', 'hex'));
    if (end < 0 || end + 22 > zip.length)
        return bytes;
    const [size, from] = [zip.readUInt32LE(end + 12), zip.readUInt32LE(end + 16)];
    if (from + size > end)
        return bytes;
    const all = listOf(zip, from, size);
    const own = all.find(({ name }) => name === TYPES);
    if (!own || own.local + 30 > from)
        return bytes;
    const start = own.local + 30 + zip.readUInt16LE(own.local + 26) + zip.readUInt16LE(own.local + 28);
    let old;
    try {
        const raw = zip.subarray(start, start + zip.readUInt32LE(own.at + 20));
        old = (zip.readUInt16LE(own.at + 10) === 8 ? inflateRawSync(raw, { maxOutputLength: MOST }) : raw).toString('utf8');
    }
    catch {
        return bytes;
    }
    const text = PLAIN.reduce((now, [odd, usual]) => now.replace(odd, usual), old);
    if (text === old)
        return bytes;
    const xml = Buffer.from(text);
    // 不压缩。后面有没有跟着「大小写在这」那一小截，看下一个文件从哪开始就知道
    const next = Math.min(from, ...all.map(({ local }) => local).filter((local) => local > own.local));
    const about = (into, to) => { into.writeUInt16LE(0, to); into.writeUInt32LE(crc32(xml), to + 6); into.writeUInt32LE(xml.length, to + 10); into.writeUInt32LE(xml.length, to + 14); };
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(20, 4);
    about(head, 8);
    head.writeUInt16LE(TYPES.length, 26);
    const added = Buffer.concat([head, Buffer.from(TYPES), xml]);
    const moved = added.length - (next - own.local);
    const list = Buffer.from(zip.subarray(from, from + size));
    for (const { at, local } of all)
        if (local > own.local)
            list.writeUInt32LE(local + moved, at - from + 42);
    const entry = own.at - from;
    list.writeUInt16LE(list.readUInt16LE(entry + 8) & ~8, entry + 8);
    about(list, entry + 10);
    const tail = Buffer.from(zip.subarray(end));
    tail.writeUInt32LE(from + moved, 16);
    return Buffer.concat([zip.subarray(0, own.local), added, zip.subarray(next, from), list, tail]);
}
//# sourceMappingURL=plain-office.js.map