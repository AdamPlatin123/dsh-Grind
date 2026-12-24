/**
 * 主题封面：按主题里的字挑一个立体小场景，再按标题算出配色。同一个主题每次画出来都一样。
 * 只是装饰，不代表学到了什么程度。
 */
import type { ReactNode } from 'react'

import { Ball, Box, Cylinder, Line, Piece, Shade, Tile } from './iso.js'

const PALETTES = ['sea', 'coral', 'lagoon', 'sun', 'leaf', 'slate'] as const

const chip = (): ReactNode => (
  <>
    <Shade at={[-4.6, -4]} size={[10, 9.6]} />
    <Piece i={0}><Box at={[-5, -4.4, 0]} size={[9.6, 8.8, 0.5]} tone="paper" /></Piece>
    {[0, 1, 2, 3].map((n) => <Piece key={n} i={1 + n}><Box at={[-4.2 + n * 1.15, -3.8, 0.5]} size={[0.6, 3, 1.9 + (n % 2) * 0.4]} tone={n === 2 ? 'accent' : 'deep'} /></Piece>)}
    <Line through={[[-1.4, 0.7, 0.5], [-1.4, -0.4, 0.5], [1.8, -0.4, 0.5], [1.8, 0.4, 0.5]]} i={5} />
    <Piece i={5}><Box at={[-1.2, 0.4, 0.5]} size={[4.2, 3.4, 0.5]} tone="deep" /></Piece>
    <Piece i={6}><Box at={[-0.6, 0.9, 1]} size={[3, 2.4, 0.9]} /><Tile at={[0.1, 1.4, 1.92]} size={[1.6, 1.4]} tone="paper" /></Piece>
    <Piece i={8} float><Box at={[1.6, -2.6, 1.7]} size={[1.1, 1.1, 1.1]} tone="accent" /></Piece>
  </>
)

const net = (): ReactNode => (
  <>
    <Shade at={[-5.4, -1.8]} size={[4, 4]} /><Shade at={[-0.8, -5]} size={[4, 4]} /><Shade at={[1.4, 1.6]} size={[4, 4]} />
    <Line through={[[-3.6, 0, 0], [0.8, 0, 0], [0.8, -3.2, 0]]} i={3} /><Line through={[[0.8, 0, 0], [3.2, 0, 0], [3.2, 3.2, 0]]} i={4} />
    <Piece i={0}><Box at={[-0.8, -5, 0]} size={[3.2, 3.2, 0.5]} tone="paper" /><Cylinder at={[0.8, -3.4, 0.5]} r={1.1} h={0.8} /><Cylinder at={[0.8, -3.4, 1.5]} r={1.1} h={0.8} tone="deep" /><Cylinder at={[0.8, -3.4, 2.5]} r={1.1} h={0.8} /></Piece>
    <Piece i={2}><Box at={[-5.4, -1.8, 0]} size={[3.4, 3.4, 0.5]} tone="paper" /><Box at={[-4.9, -0.8, 0.5]} size={[2.4, 0.5, 2.1]} /></Piece>
    <Piece i={6} float><Box at={[0.3, -0.5, 0.5]} size={[1, 1, 1]} tone="accent" /></Piece>
    <Piece i={4}><Box at={[1.4, 1.6, 0]} size={[3.4, 3.4, 0.5]} tone="paper" /><Box at={[2.1, 2.3, 0.5]} size={[2, 2, 1.7]} tone="deep" /><Tile at={[2.5, 2.7, 2.22]} size={[1.2, 1.2]} /></Piece>
  </>
)

const curve = (): ReactNode => {
  const heights = [4.4, 3.1, 2, 1.2, 0.8, 0.8, 1.3, 2.2, 3.4]
  return (
    <>
      <Shade at={[-5.4, -2.2]} size={[11.2, 5.4]} />
      <Piece i={0}><Box at={[-5.8, -2.6, 0]} size={[11, 5, 0.4]} tone="paper" /></Piece>
      {heights.map((h, n) => <Piece key={n} i={1 + n}><Box at={[-5.2 + n * 1.12, -1.7, 0.4]} size={[0.9, 1.7, h]} tone={n === 4 ? 'accent' : n % 2 ? 'main' : 'deep'} /></Piece>)}
      <Line through={heights.map((h, n) => [-4.75 + n * 1.12, 1.2, 0.5 + h * 0.52] as const)} i={8} />
      <Piece i={11} float><Ball at={[3, -0.9, 3.6]} r={0.62} /></Piece>
    </>
  )
}

const list = (): ReactNode => (
  <>
    <Shade at={[-6, -1.4]} size={[12, 3.6]} />
    <Piece i={0}><Box at={[-6.2, -1.7, 0]} size={[11.8, 3.2, 0.4]} tone="paper" /></Piece>
    {[0, 1, 2, 3, 4].map((n) => n === 2
      ? <Piece key={n} i={7} float><Box at={[-5.7 + n * 2.25, -1.1, 2]} size={[1.8, 1.9, 1.7]} tone="accent" /></Piece>
      : <Piece key={n} i={1 + n}><Box at={[-5.7 + n * 2.25, -1.1, 0.4]} size={[1.8, 1.9, 1.7]} tone={n % 2 ? 'main' : 'deep'} /><Tile at={[-5.3 + n * 2.25, -0.65, 2.12]} size={[1, 1]} tone={n % 2 ? 'paper' : 'main'} /></Piece>)}
    <Line dashed through={[[-0.3, 0.8, 0.45], [-0.3, 0.8, 2]]} />
  </>
)

const market = (): ReactNode => (
  <>
    <Shade at={[-4.6, -3]} size={[10, 7]} />
    <Piece i={0}><Box at={[-5, -3.4, 0]} size={[9.6, 6.6, 0.4]} tone="paper" /></Piece>
    {[1.2, 2.2, 3.3, 4.5].map((h, n) => <Piece key={n} i={1 + n}><Box at={[-4.2 + n * 1.7, -2.6, 0.4]} size={[1.2, 1.2, h]} tone={n % 2 ? 'main' : 'deep'} /></Piece>)}
    <Line through={[[-3.6, -0.6, 0.45], [-1.6, -0.6, 0.45], [-0.4, 0.4, 0.45], [2.4, 0.4, 0.45]]} i={5} />
    {[0, 1, 2].map((n) => <Piece key={n} i={6 + n}><Cylinder at={[-2.6, 1.4, 0.4 + n * 0.45]} r={0.95} h={0.4} tone="accent" /></Piece>)}
    <Piece i={9} float><Cylinder at={[1.9, 1.7, 0.4]} r={0.95} h={0.4} tone="accent" /></Piece>
  </>
)

const columns = (): ReactNode => (
  <>
    <Shade at={[-5, -3.4]} size={[10.6, 7.6]} />
    <Piece i={0}><Box at={[-5.2, -3.6, 0]} size={[10, 7, 0.5]} tone="paper" /></Piece>
    <Piece i={1}><Box at={[-4.5, -2.9, 0.5]} size={[8.6, 5.6, 0.5]} tone="paper" /></Piece>
    {[0, 1, 2, 3].map((n) => <Piece key={`b${n}`} i={2 + n}><Cylinder at={[-3.6 + n * 2.3, -1.9, 1]} r={0.5} h={3.1} tone="deep" /></Piece>)}
    {[0, 1, 2, 3].map((n) => n === 2 ? null : <Piece key={`f${n}`} i={4 + n}><Cylinder at={[-3.6 + n * 2.3, 1.6, 1]} r={0.5} h={3.1} /></Piece>)}
    <Piece i={5}><Cylinder at={[1, 1.6, 1]} r={0.5} h={1.2} tone="accent" /></Piece>
    <Piece i={9} float><Box at={[-4.4, -2.8, 4.2]} size={[8.4, 5.3, 0.6]} /></Piece>
  </>
)

const plant = (): ReactNode => (
  <>
    <Shade at={[-3.4, -3]} size={[7.4, 7]} />
    <Piece i={0}><Box at={[-3.8, -3.6, 0]} size={[7.2, 7.2, 0.9]} tone="deep" /><Tile at={[-3.3, -3.1, 0.92]} size={[6.2, 6.2]} /></Piece>
    <Line through={[[0, 0, 1], [0, 0, 5.2]]} i={1} />
    <Piece i={3}><path className="dt2-art-leaf" d="M160 78c-6-22-30-28-52-20 4 20 28 30 52 20z" /></Piece>
    <Piece i={4}><path className="dt2-art-leaf dt2-art-leaf-2" d="M160 62c4-24 28-34 52-26 0 22-26 34-52 26z" /></Piece>
    <Piece i={5}><path className="dt2-art-leaf" d="M160 46c-12-12-10-28 0-36 10 8 12 24 0 36z" /></Piece>
    <Line through={[[0, 0, 2.6], [-1.2, 1.4, 3.6]]} i={6} />
    <Piece i={7} float><Ball at={[5, -2.6, 5]} r={0.95} /></Piece>
    <Piece i={8}><Box at={[1.6, 1.6, 0.9]} size={[1, 1, 0.8]} tone="paper" /></Piece>
  </>
)

const books = (): ReactNode => (
  <>
    <Shade at={[-4.4, -3]} size={[9.6, 7]} />
    {([[-4.4, -3, 8.6, 6, 'main'], [-3.8, -2.6, 7.6, 5.4, 'paper'], [-4.1, -2.9, 8, 5.6, 'deep']] as const).map(([x, y, w, d, tone], n) => (
      <Piece key={n} i={n * 2}>
        <Box at={[x, y, n * 1.15]} size={[w, d, 0.18]} tone={tone} />
        <Box at={[x, y, n * 1.15 + 0.18]} size={[w - 0.4, d - 0.35, 0.75]} tone="paper" />
        <Box at={[x, y, n * 1.15 + 0.93]} size={[w, d, 0.18]} tone={tone} />
      </Piece>
    ))}
    <Line through={[[-2.4, -0.8, 3.45], [1.8, -0.8, 3.45]]} i={6} /><Line through={[[-2.4, 0.4, 3.45], [0.4, 0.4, 3.45]]} i={7} />
    <Piece i={8} float><Box at={[1.8, 0.4, 4.4]} size={[1.2, 1.2, 1.2]} tone="accent" /></Piece>
  </>
)

const orbit = (): ReactNode => (
  <>
    <Shade at={[-3.4, -3.4]} size={[7.6, 7.6]} />
    <Piece i={0}><Cylinder at={[0, 0, 0]} r={3.6} h={0.6} tone="paper" /></Piece>
    <Piece i={1}><Cylinder at={[0, 0, 0.6]} r={2.1} h={0.6} tone="deep" /></Piece>
    <Piece i={3}><Ball at={[0, 0, 3.6]} r={2} tone="main" /></Piece>
    <g transform="rotate(-16 160 58)"><path className="dt2-art-line" pathLength={1} d="M122 46a66 17 0 1 0 76 0" style={{ '--i': 5 } as Record<string, number>} /></g>
    <Piece i={8} float><Ball at={[2.6, -1.9, 4.9]} r={0.6} /></Piece>
  </>
)

const molecule = (): ReactNode => (
  <>
    <Shade at={[-4.4, -2.6]} size={[9.4, 6.4]} />
    <Piece i={0}><Box at={[-4.8, -3, 0]} size={[9.2, 6.2, 0.4]} tone="paper" /></Piece>
    <Line through={[[-2.6, 0.6, 2.4], [0.4, -0.6, 3.6], [3, 0.8, 2.6]]} i={1} /><Line through={[[0.4, -0.6, 3.6], [0.4, -0.6, 6]]} i={2} />
    <Piece i={3}><Ball at={[-2.6, 0.6, 2.4]} r={1.25} tone="deep" /></Piece>
    <Piece i={4}><Ball at={[0.4, -0.6, 3.6]} r={1.6} tone="main" /></Piece>
    <Piece i={5}><Ball at={[3, 0.8, 2.6]} r={1.1} tone="deep" /></Piece>
    <Piece i={6} float><Ball at={[0.4, -0.6, 6]} r={0.7} /></Piece>
  </>
)

const stairs = (): ReactNode => (
  <>
    <Shade at={[-4.6, -2.4]} size={[10, 6]} />
    {[0, 1, 2, 3, 4].map((n) => <Piece key={n} i={n}><Box at={[-4.8 + n * 1.9, -2.2, 0]} size={[1.9, 4.6, 4.4 - n * 0.9]} tone={n === 0 ? 'deep' : n % 2 ? 'main' : 'paper'} /></Piece>)}
    <Line through={[[-3.9, 0, 4.4], [-3.9, 0, 6.9]]} i={5} />
    <Piece i={6} float><path className="dt2-art-flag" d="M110 6l24 7-24 9z" /></Piece>
    <Line dashed through={[[4.6, 3.2, 0.1], [2.6, 3.2, 1], [0.6, 3.2, 2]]} />
  </>
)

/** 认的字、画什么、为了不出框缩到多大和往下挪多少。 */
type Palette = (typeof PALETTES)[number]
/** 每个学科固定两种配色里挑一种，放在一起不容易撞色。 */
type Scene = readonly [words: RegExp, draw: () => ReactNode, scale: number, down: number, colors: readonly Palette[]]
const SCENES: readonly Scene[] = [
  [/光合|生物|细胞|基因|植物|进化|生态|dna|biolog|cell|plant|evolution|photosyn/i, plant, 0.96, 6, ['leaf', 'lagoon']],
  [/cpu|gpu|内存|芯片|计算机|电脑|处理器|操作系统|硬件|memory|chip|computer|hardware/i, chip, 0.9, 14, ['sea', 'slate']],
  [/http|网络|缓存|tcp|dns|浏览器|服务器|协议|internet|network|cache|server|\bweb\b/i, net, 0.98, 2, ['lagoon', 'sea']],
  [/数学|函数|导数|积分|概率|统计|几何|代数|矩阵|方程|梯度|向量|math|calculus|derivative|probab|statistic|algebra|gradient/i, curve, 0.86, 30, ['coral', 'sun']],
  [/python|java|代码|编程|程序|算法|列表|数组|排序|数据|code|coding|program|algorithm|sql|array/i, list, 1, 4, ['sea', 'sun']],
  [/经济|供给|需求|市场|金融|价格|货币|会计|econom|market|price|financ/i, market, 0.96, 6, ['sun', 'coral']],
  [/历史|帝国|共和|战争|王朝|朝代|罗马|革命|法律|政治|哲学|histor|empire|\blaw\b|politic|philosoph/i, columns, 0.84, 30, ['coral', 'slate']],
  [/化学|分子|原子|反应|电池|酸|chemi|molecul|atom|battery/i, molecule, 0.96, 12, ['lagoon', 'leaf']],
  [/物理|量子|引力|宇宙|星|天空|光|力学|相对论|physic|quantum|gravity|space|\blight\b|\bsky\b/i, orbit, 0.98, 8, ['slate', 'sea']],
  [/语|文学|写作|诗|单词|阅读|小说|作文|english|writing|language|grammar|poem|reading/i, books, 0.94, 10, ['coral', 'leaf']],
]
const OTHER: Scene = [/^/, stairs, 0.8, 36, PALETTES]
const sceneOf = (title: string): Scene => SCENES.find(([words]) => words.test(title)) ?? OTHER

function hash(text: string): number {
  let value = 2166136261
  for (let i = 0; i < text.length; i += 1) value = Math.imul(value ^ text.charCodeAt(i), 16777619)
  return value >>> 0
}
export function paletteOf(title: string): Palette {
  const colors = sceneOf(title)[4]
  return colors[hash(title) % colors.length]!
}

/** `draw`：第一次出现时一件件搭起来。 */
export function Cover({ title, draw = false, className = '' }: { readonly title: string; readonly draw?: boolean; readonly className?: string }): ReactNode {
  const [, scene, scale, down] = sceneOf(title)
  return (
    <span className={`dt2-art dt2-art-${paletteOf(title)}${draw ? ' dt2-art-draw' : ''} ${className}`} aria-hidden="true">
      <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice"><g transform={`translate(${160 * (1 - scale)} ${down}) scale(${scale})`}>{scene()}</g></svg>
    </span>
  )
}
