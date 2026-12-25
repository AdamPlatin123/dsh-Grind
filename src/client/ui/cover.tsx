/**
 * 主题封面：按主题里的字挑一张画。同一个主题每次都是同一张。
 * 只是装饰，不代表学到了什么程度。画的出处和授权见 `art/README.md`。
 */
import type { ReactNode } from 'react'

import biology from './art/biology.webp'
import chemistry from './art/chemistry.webp'
import code from './art/code.webp'
import economy from './art/economy.webp'
import hardware from './art/hardware.webp'
import history from './art/history.webp'
import language from './art/language.webp'
import math from './art/math.webp'
import network from './art/network.webp'
import other from './art/other.webp'
import physics from './art/physics.webp'

/** 和画里那块底色同一支颜色，用在画的周围（见 `styles.ts` 的 ART）。 */
type Palette = 'sea' | 'coral' | 'sun' | 'leaf' | 'slate'
export type Subject = 'biology' | 'hardware' | 'network' | 'math' | 'code' | 'economy' | 'history' | 'chemistry' | 'physics' | 'language' | 'other'
type Picture = readonly [words: RegExp, src: string, palette: Palette, subject: Subject]

/** 从上往下找，先认出来的算数。 */
const PICTURES: readonly Picture[] = [
  [/光合|生物|细胞|基因|植物|进化|生态|动物|人体|血|心脏|大脑|病毒|细菌|疫苗|免疫|恐龙|昆虫|dna|biolog|cell|plant\b|plants|evolution|photosyn|animal|blood|\bbrains?\b|virus|bacteri|vaccin|dinosaur|insect/i, biology, 'leaf', 'biology'],
  [/cpu|gpu|内存|芯片|计算机|电脑|处理器|操作系统|硬件|memory|chip|computer|hardware/i, hardware, 'sun', 'hardware'],
  [/http|网络|缓存|tcp|dns|浏览器|服务器|协议|internet|network|cache|server|\bweb\b/i, network, 'sea', 'network'],
  [/数学|函数|导数|积分|概率|统计|几何|代数|矩阵|方程|梯度|向量|math|calculus|derivative|probab|statistic|algebra|gradient/i, math, 'sun', 'math'],
  [/python|java|代码|编程|程序|算法|列表|数组|排序|数据|code|coding|program|algorithm|sql|array/i, code, 'coral', 'code'],
  [/经济|供给|需求|市场|金融|价格|货币|会计|econom|market|price|financ/i, economy, 'coral', 'economy'],
  [/历史|帝国|共和|战争|王朝|朝代|罗马|革命|法律|政治|哲学|histor|empire|\blaw\b|politic|philosoph/i, history, 'sun', 'history'],
  [/化学|分子|原子|反应|电池|酸|燃烧|生锈|晶体|chemi|molecul|atom|battery|\brust(s|ing)?\b|crystal/i, chemistry, 'sea', 'chemistry'],
  [/物理|量子|引力|宇宙|星|天空|光|力学|相对论|月亮|月球|太阳|地球|雪|雨|彩虹|闪电|打雷|天气|磁|声音|physic|quantum|gravity|space|\blight\b|\bsky\b|\bmoon|\bsun\b|planet|\bsnow|\brain(bow|s)?\b|lightning|weather|magnet|\bsound/i, physics, 'slate', 'physics'],
  [/语|文学|写作|诗|单词|阅读|小说|作文|english|writing|language|grammar|poem|reading/i, language, 'coral', 'language'],
]
const OTHER: Picture = [/^/, other, 'sea', 'other']
const pictureOf = (title: string): Picture => PICTURES.find(([words]) => words.test(title)) ?? OTHER

export const paletteOf = (title: string): Palette => pictureOf(title)[2]
export const subjectOf = (title: string): Subject => pictureOf(title)[3]

/** 存成文件的课自己带着那一张封面，别的画不在文件里。 */
let own: string | undefined
export const provideCover = (src: string): void => { own = src }
export const coverOf = (title: string): string => own ?? pictureOf(title)[1]

/** `draw`：第一次出现时像刚印出来一样，从上往下露出来。 */
export function Cover({ title, draw = false, className = '' }: { readonly title: string; readonly draw?: boolean; readonly className?: string }): ReactNode {
  const palette = paletteOf(title)
  return <span className={`dt2-art dt2-art-${palette}${draw ? ' dt2-art-draw' : ''} ${className}`} aria-hidden="true"><img src={coverOf(title)} alt="" draggable={false} /></span>
}
