/** 导师给每个选项都自己标了 A、B、C：界面上会再标一次，去掉。标得不全、不按顺序的不动，那可能就是内容。 */
export declare function bareOptions(options: readonly string[]): string[];
/** 「正确答案」是选项里的哪一项。差个空格、句号、`$`，带着「B.」，或者只写了一个字母，都认得；认不准就是 undefined。 */
export declare function optionOf(options: readonly string[], answer: string): string | undefined;
/** 把一道题的选项和答案理顺：答案换成选项的原文。认不出是哪一项的，答案原样留着。 */
export declare function tidied({ options, answer }: {
    readonly options: readonly string[];
    readonly answer: string;
}): {
    options: string[];
    answer: string;
};
/** 解析里有没有用字母或者「第几项」来指选项。宁可多认：认错了，这一题只是不打乱。 */
export declare function pointsByPlace(text: string, count: number): boolean;
/** 这几个选项只能照原来的顺序放：选项里说「以上都对」「A 和 C」，或者题干、解析里点着位置说话。 */
export declare const keepsOrder: ({ question, options, why }: {
    readonly question: string;
    readonly options: readonly string[];
    readonly why: string;
}) => boolean;
//# sourceMappingURL=options.d.ts.map