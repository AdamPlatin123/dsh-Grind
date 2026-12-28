/** 编号最后是图的宽和高：图还没读出来，先按这个留好地方，画面不会跳。 */
export const PICK = /^p[0-9a-f]{10}-(\d{2,4})x(\d{2,4})$/;
export const TEACH_WAYS = ['direct', 'story', 'book'];
export const isTeachWay = (text) => TEACH_WAYS.some((way) => way === text);
export const LEARN_WAYS = ['listen', 'try', 'tell'];
export const isLearnWay = (text) => LEARN_WAYS.some((way) => way === text);
/** 备课卡：导师开讲一节之前先想清楚的几件事。只给导师自己看，不上板。 */
/** 课型，按学完以后能做什么分：弄懂一个道理、会解这类题、会动手做、看懂来龙去脉、用的时候想得起来。 */
export const LESSON_KINDS = ['idea', 'solve', 'make', 'past', 'keep'];
/** 想怎么重讲，最多写这么长。 */
export const WANT_MAX = 300;
export const stepKey = (segmentId, step) => `${segmentId}:${step}`;
//# sourceMappingURL=types.js.map