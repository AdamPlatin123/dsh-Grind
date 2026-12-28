/**
 * 边讲边切：听着声音的大小，决定一段话说到哪里算完，切下来先拿去转成字。不用等全部讲完，字就跟着出来。
 *
 * - 说完一句停一下，就在那里切。底噪看最近几秒里最轻的那一下：人说话总有轻的时候，风扇声一直那么响。
 * - 讲到一半点了别的图：往回找刚才换气的那一下切开，正说着的这半句跟着新点的那张图走。
 * - 不带 zod，浏览器端直接用。
 */
/** 停这么久算说完一句。 */
export declare const PAUSE_S = 0.8;
/** 说话之前留一点，第一个字的开头才不会被切掉。 */
export declare const LEAD_S = 0.35;
/** 一小格声音：多响，多长，是不是有人在说话。 */
export interface Frame {
    readonly level: number;
    readonly seconds: number;
    readonly loud: boolean;
}
/** 手上这一段：一格一格的；现在的底噪，和用来估它的最近几秒。 */
export interface Take {
    readonly frames: readonly Frame[];
    readonly floor: number;
    readonly recent: readonly number[];
}
export declare const FRESH: Take;
/** 多一格声音。安静下来，底噪马上跟下去；要跟上来，得最近几秒一直都有那么响。 */
export declare function heard({ frames, floor, recent }: Take, level: number, seconds: number): Take;
/** 还没开口：前面空着的不留，只留开头那一点。返回要丢掉几格。 */
export declare function idle({ frames }: Take): number;
/** 这一段里有没有真的说话。 */
export declare const worth: ({ frames }: Take) => boolean;
/** 该切了吗。 */
export declare function full({ frames }: Take): boolean;
/**
 * 讲到一半换了一处来指，从第几格切开：前面的归上一处，后面的归新的一处。
 * 正停着：就在这里切。正说着：找最近这几秒里换气的那一下；一口气没停过，就整段都算新的。
 */
export declare function splitAt({ frames }: Take): number;
/** 几段字接成一句：中文挨着写，英文中间空一格；上一段没有标点就补一个逗号。 */
export declare function joined(before: string, more: string): string;
//# sourceMappingURL=cut.d.ts.map