export type Waits = 'waits' | {
    tool: 'whiteboard_teach' | 'whiteboard_listen';
    lesson?: string | undefined;
    request?: string | undefined;
};
interface Delivery {
    tool: string;
    lesson?: string;
    kind?: string;
    replyTo?: string[];
}
/** 宿主把调用参数作为字符串发来。只取路由字段，不保留讲稿、题目或回答。 */
export declare function delivery(tool: string, input: string): Delivery;
/**
 * 导师手上的事分两种：学习者正干等着的（举手、写了回答、刚点开一节课），和趁他在听时提前备的课。
 *
 * 提前备的一段要写几十秒，还可能更久。学习者这时举手，就让导师先放下，回应完再接着备；
 * 手上那件也是他等着的，就不打断，做完接着做新来的。
 */
export declare class Desk {
    #private;
    /** 学习者开始等一件事。返回导师手上的能不能先放下。 */
    wait(sessionId: string, what?: Waits): boolean;
    stopped(sessionId: string): void;
    /** 课里的话送到了，或者动了课里的工具。 */
    ours(sessionId: string): void;
    /** 做完了一件：上了板、出了题、改了路线。 */
    done(sessionId: string, call: Delivery): void;
    turnEnded(sessionId: string): void;
}
export {};
//# sourceMappingURL=desk.d.ts.map