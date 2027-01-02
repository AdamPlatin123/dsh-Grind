/** 收哪些格式，只在这里写一遍：选文件、挑文件夹、宿主认格式、去后缀都照它。 */
/** 放映版（pps、ppsx）和带宏的（pptm、docm）里面是同一种东西，照普通的转。 */
export declare const OFFICE: {
    readonly doc: "doc";
    readonly docx: "docx";
    readonly docm: "docx";
    readonly odt: "odt";
    readonly ppt: "ppt";
    readonly pps: "ppt";
    readonly pptx: "pptx";
    readonly ppsx: "pptx";
    readonly pptm: "pptx";
    readonly ppsm: "pptx";
    readonly odp: "odp";
};
/** 交给 DSH 转换时说的那几种。 */
export type OfficeKind = (typeof OFFICE)[keyof typeof OFFICE];
export declare const officeOf: (name: string) => OfficeKind | undefined;
export declare const isText: (name: string) => boolean;
export declare const isEpub: (name: string) => boolean;
export declare const isMarkdown: (name: string) => boolean;
export declare const isPicture: (name: string) => boolean;
/** 要变成一页一页的：PDF、Word、PPT。 */
export declare const isPaged: (name: string) => boolean;
export declare const PHOTOS: string;
/** 一份一份的，不带照片：别人发来的课缺哪本，就放哪本。 */
export declare const ACCEPT_BOOKS: string;
export declare const ACCEPT: string;
/** 去掉认得的后缀。别的不去：「3.5 节」里的点不是后缀。 */
export declare const bareName: (name: string) => string;
//# sourceMappingURL=formats.d.ts.map