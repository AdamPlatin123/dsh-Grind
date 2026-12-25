/** 主题归到哪一科：书架按它分组，封面按它挑。平常人怎么说，就要认得怎么说。 */
import { describe, expect, it } from 'vitest'

import { subjectOf } from '../src/client/ui/cover.js'

describe('主题归科目', () => {
  it.each([
    ['雪花为啥都是六个角的啊', 'physics'], ['为啥月亮有时候圆有时候弯啊', 'physics'], ['彩虹是怎么来的', 'physics'], ['Why is the moon round', 'physics'],
    ['恐龙是怎么灭绝的', 'biology'], ['血为什么是红的', 'biology'], ['铁为什么会生锈', 'chemistry'],
    ['我想学线性代数', 'math'], ['Python 列表和 for 循环', 'code'], ['HTTP 缓存', 'network'], ['CPU 是怎么从内存里取数据的', 'hardware'],
    ['Training for a marathon', 'other'], ['怎么做一碗面', 'other'],
  ])('%s → %s', (title, subject) => { expect(subjectOf(title)).toBe(subject) })
})
