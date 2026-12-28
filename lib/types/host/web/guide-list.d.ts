/**
 * CS 自学指南（https://csdiy.wiki）里的课程：叫什么、哪个学校、要先会什么、难度、学时、课程网站。
 * 取自 https://github.com/PKUFlyingPig/cs-self-learning ，MIT 许可，Copyright © 2021 Yinmin Zhong。2026-12-28 取的，只取事实，不抄介绍。
 * 顺序照指南的目录，同一个方向里排在前面的先推荐。每条依次是：指南里的位置、方向、课名、英文课名、学校、英文校名、先修、英文先修、难度（1–5）、学时、课程网站。空着的是指南没写，或者网站已经打不开。
 */
export type GuideRow = readonly [path: string, area: string, title: string, titleEn: string, school: string, schoolEn: string, need: string, needEn: string, hard: number, hours: string, site: string];
export declare const guideRows: readonly GuideRow[];
//# sourceMappingURL=guide-list.d.ts.map