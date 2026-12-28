/**
 * 手机拍的照片：找出纸的四个角，拉正，再把阴影提亮。纯函数，在界面里跑，哪种电脑都一样。
 *
 * - 只认「比四周亮的一张纸」。纸占满了画面、和桌子一样白、有一角没拍进来，都说找不到，照片原样留着，不乱裁。
 * - 四个角先在缩小的图上找，沿着每条边量一遍，准到一个点以内。
 */
/** 一张图，每个点四个数：红、绿、蓝、透明。 */
export interface Picture {
    readonly w: number;
    readonly h: number;
    readonly data: Uint8ClampedArray;
}
/** 占整张图宽、高的几分之几。 */
export type Corner = readonly [x: number, y: number];
/** 左上、右上、右下、左下。 */
export type Corners = readonly [Corner, Corner, Corner, Corner];
/** 找角的时候，长的那边缩到这么多点就够了。 */
export declare const SMALL = 360;
/** 纸的四个角。`picture` 是缩小了的（长的那边 `SMALL` 个点）。 */
export declare function paperIn(picture: Picture): Corners | undefined;
/** 照四个角把纸拉成方的。 */
export declare function flattened({ w, h, data }: Picture, corners: Corners): Picture;
/** 一边亮一边暗的纸，提到一样白。深色的底（黑板、投影）不动。直接改在 `picture` 上。 */
export declare function whitened(picture: Picture): Picture;
//# sourceMappingURL=paper.d.ts.map