/** 现成的小字符换回平常大小的字。 */
export declare const full: (tiny: string) => string;
/** 小字的上下标换成 _ ^ 的写法。 */
export declare const scripts: (text: string) => string;
/**
 * 认出来的整条包上 $。同一句话里又单独提到式子里的量（「距导线 r 处宽 dr 的窄条」），也跟着排，不然前后像两样东西。
 * 没认出式子的话，只放低希腊字母后面的编号。
 */
export declare function unmarked(text: string, around?: string): string;
//# sourceMappingURL=unmarked.d.ts.map