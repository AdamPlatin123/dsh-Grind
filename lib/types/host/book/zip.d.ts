interface Entry {
    readonly at: number;
    readonly name: string;
    readonly local: number;
}
/** 压缩包末尾那张目录：每个文件叫什么，放在哪。 */
export declare function directoryOf(bytes: Uint8Array, limit?: number): {
    zip: Buffer<ArrayBufferLike>;
    end: number;
    from: number;
    size: number;
    entries: Entry[];
} | undefined;
/** 只在内存里读指定的条目。限制累计解压量，重复引用也算，图片和字体不解压。 */
export declare function epubArchive(bytes: Uint8Array): (path: string) => string;
export {};
//# sourceMappingURL=zip.d.ts.map