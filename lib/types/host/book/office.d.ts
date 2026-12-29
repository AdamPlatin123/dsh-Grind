/** 用 DSH 自带的文档工具箱（`officeKit`）做两件事：把 Word、PPT 变成 PDF，把 PDF 的一页画成图。没有它就做不了，不找别的程序代替。 */
import type { Context } from '@deepseek-ai/cordis';
import type { OfficeKind } from '../../model/book/formats.js';
export type { OfficeKind } from '../../model/book/formats.js';
/** 书架要用的两样本事。 */
export interface Office {
    readonly ready: () => boolean;
    readonly toPdf: (bytes: Uint8Array, id: string, kind: OfficeKind) => Promise<Uint8Array>;
    /** 画不画得出来。旧一点的 DSH 还不会。 */
    readonly draws: () => boolean;
    readonly draw: (pdf: () => Promise<Uint8Array>, id: string, pages: readonly number[], dpi: number) => Promise<ReadonlyMap<number, Uint8Array>>;
}
export declare function hostOffice(ctx: Context): Office;
//# sourceMappingURL=office.d.ts.map