/** 几张 JPEG 照片按顺序拼成一份 PDF，一张一页。照片原样放进去，不重新压。照片在界面那边已经转正、缩小过了。 */
/** 照片有多大，写在 JPEG 的一段记号里。读不出来就不是一张能用的 JPEG。 */
export declare function jpegSize(bytes: Uint8Array): {
    readonly w: number;
    readonly h: number;
    readonly gray: boolean;
} | undefined;
export declare function photosToPdf(photos: readonly Uint8Array[]): Buffer;
//# sourceMappingURL=photo-pdf.d.ts.map