/** 学科分类：主页「以前学过的」按它分标签页和分组，封面也跟着挑。不含 zod，浏览器端可以直接引用。 */
export const SUBJECTS = [
  'math', 'stats', 'ai', 'code', 'hardware', 'network', 'engineering',
  'physics', 'astronomy', 'chemistry', 'biology', 'medicine', 'geography', 'psychology',
  'economy', 'business', 'history', 'law', 'philosophy', 'language', 'art', 'music', 'sport', 'life', 'other',
] as const
export type Subject = (typeof SUBJECTS)[number]
