/** 地理和地质补的：太阳系、火山、溶洞、冰川、风沙、海岸、河谷、土壤、矿床、季风、洋流、厄尔尼诺、山上的植被带、地震带。 */
import { neat, num, p, range, said, through } from './kit-parts.js'
import { spotOn, WHOLE, world, type Sheet } from './kit-globe.js'
import { atlas, curvy, pen, smooth, sweep, tidy, type More, type Say, type Spot } from './kit-sketch.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const fillOf = (id: string, pts: readonly Spot[], tone: string, more: More = {}): Part => p('poly', id, { points: through(pts), fill: true, tone, ...more })
const go = (id: string, a: Spot, b: Spot, tone: string, more: More = {}): Part => p('arrow', id, { x: neat(a[0]), y: neat(a[1]), x2: neat(b[0]), y2: neat(b[1]), tone, thick: true, ...more })
const tag = (id: string, x: number, y: number, text: string, tone = 'ink', more: More = {}): Part => p('text', id, { x: neat(x), y: neat(y), text, tone, ...more })
/** 一张图底下的两句话。 */
const under = (y: number, z: Say, own: readonly [string, string, string, string]): Part[] => [tag('t1', 0, y, z(own[0], own[1])), tag('t2', 0, y - 0.72, z(own[2], own[3]), 'hot')]
/** 离太阳几个天文单位、画多大、直径是地球几倍、哪一类。 */
const PLANETS: Readonly<Record<string, readonly [string, number, number, number, number]>> = { Mercury: ['水星', 0.387, 0.09, 0.383, 0], Venus: ['金星', 0.723, 0.14, 0.949, 0], Earth: ['地球', 1, 0.15, 1, 0], Mars: ['火星', 1.524, 0.11, 0.532, 0], Jupiter: ['木星', 5.203, 0.46, 11.21, 1], Saturn: ['土星', 9.537, 0.38, 9.45, 1], Uranus: ['天王星', 19.19, 0.27, 4.01, 2], Neptune: ['海王星', 30.07, 0.26, 3.88, 2] }
const RIVERS: Readonly<Record<string, readonly [string, string, string, string, number]>> = { upper: ['上游：坡陡，水往下切', 'upper: steep, it cuts down', '切成又窄又深的 V 形谷', 'a deep narrow V', 0], middle: ['中游：往两边拐，越拐越宽', 'middle: it swings from side to side', '涨水时铺开泥沙，成河漫滩', 'floods spread mud: a flood plain', 1], lower: ['下游入海：水慢了，泥沙放下来', 'lower: it slows and drops its mud', '河口分叉，堆成三角洲', 'it splits and builds a delta', 2] }
const WINDS: Readonly<Record<string, readonly [string, string, string, string, number]>> = { dune: ['沙丘：迎风坡缓，背风坡陡', 'dune: gentle upwind, steep behind', '沙子翻过顶滑下去，整座往前挪', 'sand slips over the top: it creeps', 1], mushroom: ['风蚀蘑菇：靠近地面沙子最多', 'rock mushroom: sand flies low', '下半截磨得快，所以脖子细', 'the lower half wears faster', 0], crescent: ['从上往下看：月牙的两个尖', 'from above: the two horns', '尖指着风去的方向', 'point the way the wind blows', 1] }
/** 洋流：从哪到哪，弯多少，暖不暖。 */
const SEAS: Readonly<Record<string, readonly [string, number, number, number, number, number, boolean, string, string]>> = {
  Kuroshio: ['日本暖流（黑潮）', 124, 16, 145, 37, -0.3, true, '日本、台湾东边又暖又湿', 'warms and wets Japan'], 'North Pacific': ['北太平洋暖流', 150, 40, 222, 47, 0.25, true, '加拿大西岸冬天不冷', 'mild winters in west Canada'], California: ['加利福尼亚寒流', 236, 44, 246, 22, 0.15, false, '沿岸凉、干、多雾', 'cool, dry and foggy coast'], Oyashio: ['千岛寒流（亲潮）', 162, 54, 146, 42, 0.15, false, '和黑潮相遇，成北海道渔场', 'meets the Kuroshio: rich fishing'], Peru: ['秘鲁寒流', 284, -42, 276, -7, 0.1, false, '沿岸沙漠；冷水上翻，鱼多', 'coastal desert; cold water, much fish'], 'East Australian': ['东澳大利亚暖流', 156, -14, 154, -37, 0.15, true, '澳洲东岸多雨', 'rain on the east coast'], 'Gulf Stream': ['墨西哥湾暖流', 280, 27, 312, 43, 0.2, true, '世界上最强的暖流', 'the strongest warm current'], 'North Atlantic': ['北大西洋暖流', -29, 50, -3, 62, 0.15, true, '西欧、北欧冬天不冻', 'keeps north-west Europe ice-free'], Canary: ['加那利寒流', -12, 41, -19, 16, 0.1, false, '撒哈拉的沙漠一直到海边', 'desert right down to the sea'], Benguela: ['本格拉寒流', 15, -35, 7, -10, 0.1, false, '沿岸是纳米布沙漠', 'the Namib desert coast'], 'West Wind Drift': ['西风漂流', 20, -50, 282, -52, 0.04, false, '绕着南极一圈，没有陆地挡', 'circles the south with no land in its way'],
}
const PACIFIC: Readonly<Record<string, readonly [number, number, number, number, string, string, string, string]>> = { normal: [1.05, 0.22, -2.3, 1.7, '平常：信风把暖水堆到西边', 'normal: winds pile warm water west', '西边多雨，东边冷水上翻', 'rain in the west, cold water in the east'], 'el nino': [0.72, 0.62, -0.5, 0.7, '厄尔尼诺：信风变弱，暖水回流', 'El Niño: weak winds, warm water back', '秘鲁暴雨、没鱼；澳洲干旱', 'Peru floods, fish go; Australia dries'], 'la nina': [1.25, 0.1, -2.9, 2.5, '拉尼娜：信风更强，更偏一边', 'La Niña: stronger winds, more so', '西边雨更多，东边更冷', 'wetter west, colder east'] }
const BELTS = [['雨林', 'rain forest', 'green', 22], ['常绿阔叶林', 'evergreen', 'green', 16], ['落叶阔叶林', 'broadleaf', 'hot', 10], ['针叶林', 'conifers', 'violet', 4], ['灌丛', 'shrubs', 'green', 0], ['草甸、荒漠', 'meadow', 'muted', -4], ['积雪冰川', 'snow, ice', 'blue', -99]] as const
const SHAKES: Readonly<Record<string, readonly [string, string, string, string, number, readonly (readonly number[])[]]>> = {
  pacific: ['环太平洋地震带', 'ring of the Pacific', '大约八成地震在这一圈', 'about four in five quakes', 80, [[288, -50, 287, -40, 287, -30, 288, -20, 280, -8, 278, 2, 274, 11, 264, 15, 254, 18, 246, 28, 238, 37, 232, 47, 224, 57, 210, 60, 198, 55, 184, 51, 170, 53, 160, 52, 152, 46, 144, 41, 140, 34, 130, 30, 123, 23, 122, 15, 127, 6, 133, -2, 145, -5, 155, -8, 166, -13, 178, -18, 185, -24, 180, -34, 173, -42]]],
  eurasia: ['地中海—喜马拉雅地震带', 'Mediterranean–Himalaya belt', '大约占一成半', 'about one in seven', 15, [[-10, 36, 0, 36, 8, 37, 15, 39, 22, 38, 30, 39, 40, 39, 48, 35, 56, 28, 64, 30, 70, 35, 78, 33, 85, 28, 92, 27, 96, 20, 94, 10, 97, 1, 104, -7, 113, -9, 122, -9]]],
  ridges: ['大洋中脊地震带', 'ocean ridges', '又小又浅，占不到一成', 'small and shallow, under a tenth', 5, [[-28, 66, -29, 55], [-14, -10, -13, -25, -12, -40, 0, -52, 20, -52, 40, -45, 58, -32, 68, -22, 67, -5, 60, 8, 52, 14], [72, -28, 82, -40, 100, -48, 125, -50, 145, -56], [190, -56, 215, -55, 240, -50, 249, -35, 247, -20, 254, -5, 257, 8]]],
}
const ASIA: Sheet = { lon: [58, 156], lat: [-12, 58], wide: 7.4, high: 5.2, y: 0.4 }
const PUFF = (id: string, x: number, y: number, more: More = {}): Part => p('poly', id, { points: through(smooth([[x - 0.6, y], [x - 0.5, y + 0.3], [x - 0.15, y + 0.32], [x, y + 0.5], [x + 0.35, y + 0.36], [x + 0.6, y + 0.2], [x + 0.55, y]], true)), fill: true, tone: 'muted', ...more })

export const GROUND: readonly Material[] = [
  material<{ planet: string }>({
    name: 'solar-system', title: ['太阳系的八颗行星', 'The eight planets'], course: 'earth and sky',
    cue: /太阳系|八大行星|(?:类地|巨|远日|地内|地外)行星|(?:水|金|火|木|土|天王|海王)星(?!座|人|社|球迷|期)|小行星带|solar system|(?:eight|inner|outer|rocky|gas giant) planets?|\b(?:venus|mars|jupiter|saturn|uranus|neptune)\b|asteroid belt/i,
    shows: 'the sun and its eight planets in order, small rocky ones inside, big ones outside, sizes only roughly to scale; the chosen one with its distance, its year and its kind',
    inputs: { planet: { value: 'Earth', pick: Object.keys(PLANETS) } },
    parts: ({ planet }, z) => {
      const keys = Object.keys(PLANETS), [, au, , size, kind] = PLANETS[planet]!, X = (i: number): number => -3.65 + i * 1.07, y = 0.45
      return [
        p('space', 'sheet', { x: [-4.5, 4.5], y: [-2.1, 2.1] }), fillOf('sun', sweep(-5.7, y, 1.55, 1.55, -38, 38), 'hot', { thick: true }), ...keys.map((k, i) => { const R = X(i) + 5.7, a = Math.asin(1.25 / R) * 180 / Math.PI; return pen(`o${i}`, sweep(-5.7, y, R, R, -a, a, 12), { tone: k === planet ? 'hot' : 'muted', dash: true }) }), ...keys.flatMap((k, i) => { const [cn, , r, , sort] = PLANETS[k]!, own = k === planet; return [p('circle', `p${i}`, { x: neat(X(i)), y, r, fill: true, thick: own, tone: own ? 'hot' : sort === 0 ? 'green' : sort === 1 ? 'violet' : 'blue' }), ...(k === 'Saturn' ? [pen('ring', sweep(X(i), y, 0.58, 0.14, 0, 360, 30), { tone: own ? 'hot' : 'violet' })] : []), tag(`n${i}`, X(i), i % 2 ? -1.75 : -1.1, z(cn, k), own ? 'hot' : 'ink')] }),
        p('read', 'au', { is: au, text: z('离太阳（日地距离的几倍）', 'from the sun, in Earth distances') }), p('read', 'T', { is: tidy(au ** 1.5, 3), text: z('转一圈要几年 √a³', 'its year, √a³'), ask: true }), p('read', 'd', { is: size, text: z('几个地球宽', 'width in Earths') }), p('read', 'kind', { is: kind, text: z('属于', 'it is'), options: z('岩石行星，小而密|气态巨行星|冰巨行星', 'rocky, small and dense|a gas giant|an ice giant').split('|') }),
      ]
    },
  }),
  atlas({
    name: 'volcano-parts', title: ['火山：岩浆从哪儿来，往哪儿去', 'Inside a volcano'], course: 'earth and sky',
    cue: /火山(?!岩)|岩浆(?:房|库|囊|喷)|熔岩|(?:喷出|喷发)(?:口|柱|岩)|volcano|magma chamber|lava|eruption|crater/i,
    shows: 'a volcano cut open: molten rock in a chamber below, the pipe it climbs, the mouth, lava running down and ash thrown up, and the old layers that built the cone',
    y: [-3.4, 3], first: 'chamber',
    places: { chamber: ['岩浆房', 'chamber', [0.8, -1.7], [2.3, -2.1], 'right', '岩浆先存在这儿，压力够了才喷', 'melt waits here until it can push out'], pipe: ['通道', 'pipe', [0, 0.3], [-2.9, 0.9], 'left', '岩浆顺着裂缝往上爬', 'the melt climbs through a crack'], mouth: ['火山口', 'crater', [-0.25, 1.52], [-2, 2.2], 'left', '喷出来的地方，凹下去一圈', 'where it comes out'], lava: ['熔岩', 'lava', [1.35, 0.5], [2.5, 1.1], 'right', '流出来的岩浆；稀的流得远', 'runny lava goes far'], ash: ['火山灰', 'ash', [0.9, 2.3], [2.2, 2.5], 'right', '气体把岩浆炸成细粉', 'gas blows the melt to dust'], layers: ['一层层', 'layers', [-1.5, 0], [-2.9, 0], 'left', '一次喷发盖一层，越堆越高', 'each eruption adds one layer'] },
    draw: () => [fillOf('mt', [[-2.5, -0.6], [-0.35, 1.5], [0.35, 1.5], [2.5, -0.6]], 'muted'), p('line', 'gr', { x: -4.2, y: -0.6, x2: 4.2, y2: -0.6, tone: 'ink', thick: true }), ...[0.35, 0.7].flatMap((d, i) => [pen(`la${i}`, [[-2.5 + d * 1.6, -0.6], [-0.22, 1.5 - d * 1.15]], { tone: 'ink' }), pen(`lb${i}`, [[2.5 - d * 1.6, -0.6], [0.22, 1.5 - d * 1.15]], { tone: 'ink' })]), fillOf('ch', smooth([[-1.4, -1.7], [-0.7, -1.35], [0.2, -1.3], [1.2, -1.5], [1.3, -1.9], [0.3, -2.15], [-0.9, -2.1]], true), 'hot', { thick: true }), fillOf('pi', [[-0.14, -1.33], [0.14, -1.33], [0.2, 1.48], [-0.2, 1.48]], 'hot'), pen('lv', [[0.25, 1.5], [0.7, 1.16], [1.3, 0.57], [1.9, -0.02]], { tone: 'hot', thick: true }), fillOf('as', smooth([[-0.15, 1.6], [-0.7, 2.1], [-0.4, 2.6], [0.3, 2.7], [1, 2.6], [1.1, 2.15], [0.15, 1.6]], true), 'ink')],
  }),
  atlas({
    name: 'karst-cave', title: ['喀斯特：水把石灰岩化出洞来', 'How water carves a limestone cave'], course: 'earth and sky',
    cue: /喀斯特|岩溶|溶洞|钟乳石|石笋|(?:峰林|石林|天坑|溶蚀)|地下河|karst|limestone cave|stalactite|stalagmite|sinkhole/i,
    shows: 'limestone cut open: a funnel on the surface where water sinks, a cave it dissolved, drips that build stone down from the roof and up from the floor, and a river underground',
    y: [-3.3, 3], first: 'stalactite',
    places: { sink: ['漏斗', 'sinkhole', [-2, 0.8], [-2.7, 2.1], 'left', '水从这儿渗下去，地面塌成坑', 'water sinks here and the ground falls in'], peaks: ['峰林', 'towers', [2.2, 2.1], [3, 2.6], 'right', '周围化掉了，剩下一座座尖山', 'what is left when the rest dissolves'], stalactite: ['钟乳石', 'stalactite', [-1.3, -0.05], [-3.1, 0.3], 'left', '从洞顶往下长，一滴水留一点', 'grows down from the roof, drip by drip'], stalagmite: ['石笋', 'stalagmite', [-1.3, -1.1], [-3.1, -1.6], 'left', '水滴到地上，往上长', 'grows up where the drips land'], column: ['石柱', 'column', [0.6, -0.5], [3.1, 0.4], 'right', '上下接到一起了', 'the two have met'], river: ['地下河', 'river', [1.9, -1.2], [3.1, -1.6], 'right', '水还在往外带石灰', 'it still carries the lime away'] },
    draw: () => [fillOf('rk', [[-4.1, 1.2], [-2.6, 1.2], [-2.1, 0.75], [-1.9, 0.75], [-1.4, 1.2], [0.3, 1.2], [0.6, 2], [0.95, 2.1], [1.2, 1.2], [1.7, 1.2], [2, 2.2], [2.4, 2.25], [2.7, 1.2], [4.1, 1.2], [4.1, -2], [-4.1, -2], [-4.1, -0.7], [-2.85, -0.7], [-2.6, -1.2], [-1, -1.35], [1, -1.4], [2.6, -1.2], [2.9, -0.5], [1.8, 0.2], [0.5, 0.3], [-1, 0.35], [-2.2, 0.1], [-2.85, -0.7], [-4.1, -0.7]], 'muted'), ...([[[-1.55, 0.25], [-1.3, -0.45], [-1.08, 0.34]], [[-1.6, -1.3], [-1.3, -0.85], [-1, -1.34]], [[-0.5, 0.33], [-0.32, -0.15], [-0.15, 0.32]]] as Spot[][]).map((q, i) => fillOf(`s${i}`, q, 'hot')), fillOf('co', [[0.35, 0.31], [0.5, -0.5], [0.3, -1.38], [0.9, -1.39], [0.72, -0.5], [0.85, 0.28]], 'hot'), fillOf('ri', [[1.2, -1.37], [1.4, -1.12], [2.5, -1], [2.6, -1.2]], 'blue'), pen('cr', [[-2, 0.72], [-1.7, 0.5], [-1.35, 0.3]], { tone: 'blue', dash: true })],
    reads: (z) => [p('read', 'eq', { is: 0, text: z('石灰岩', 'limestone'), options: ['CaCO₃ + CO₂ + H₂O ⇌ Ca(HCO₃)₂'], show: 1 })],
  }),
  atlas({
    name: 'glacier-work', title: ['冰川走过，山变成什么样', 'What a glacier leaves behind'], course: 'earth and sky',
    cue: /冰川(?!世纪)|冰斗|角峰|刃脊|冰碛|[UＵ]\s?形谷|冰蚀|glacier|cirque|moraine|glacial (?:landform|valley|erosion)|U-shaped valley/i,
    shows: 'a mountain with ice on it: the hollow where the ice gathers, the sharp peak left between hollows, the tongue of ice, the rubble it drops at its end, and the rounded valley it scrapes',
    y: [-2.9, 3.1], first: 'hollow',
    places: { horn: ['角峰', 'horn', [-1.72, 2.05], [-2.6, 2.5], 'left', '几面都被冰啃，剩一个尖', 'eaten from all sides, a point is left'], hollow: ['冰斗', 'cirque', [-0.95, 1], [-0.3, 2.35], 'right', '雪积成冰，挖出一个圈椅坑', 'snow turns to ice and digs a bowl'], ice: ['冰舌', 'ice', [0.75, 0.3], [0.7, 1.4], 'right', '冰慢慢往下滑，刮着地面', 'the ice creeps and scrapes'], rubble: ['冰碛', 'moraine', [2, -0.62], [2.7, 0], 'right', '冰化了，石头大小混着丢下', 'when it melts, rubble is dropped unsorted'], valley: ['U 形谷', 'U valley', [2.95, 0.87], [2.5, 2.5], 'right', '冰刮出来的谷底宽，水切的是 V 形', 'ice leaves a U, water a V'] },
    draw: () => [fillOf('mt', [[-4, -0.9], [-2.5, 1.2], [-1.72, 2.15], [-1.35, 1.25], ...smooth([[-1.35, 1.25], [-1.1, 0.85], [-0.6, 0.65], [-0.15, 0.78]]).slice(1), [1.5, -0.6], [2.4, -0.9]], 'muted', { thick: true }), p('line', 'gr', { x: -4.2, y: -0.9, x2: 4.2, y2: -0.9, tone: 'ink', thick: true }), fillOf('ic', [[-1.35, 1.25], ...smooth([[-1.35, 1.25], [-0.6, 1.05], [0, 1.02], [0.8, 0.35], [1.75, -0.5]]).slice(1), [1.5, -0.6], [-0.15, 0.78], ...smooth([[-0.15, 0.78], [-0.6, 0.65], [-1.1, 0.85], [-1.35, 1.25]]).slice(1)], 'blue', { thick: true }), ...([[1.65, -0.78, 0.12], [1.9, -0.68, 0.17], [2.18, -0.76, 0.13], [2.38, -0.82, 0.07]] as const).map(([x, y, r], i) => p('circle', `r${i}`, { x, y, r, fill: true, tone: 'hot' })), curvy('u', [[2.15, 2], [2.25, 1.25], [2.6, 0.9], [3.3, 0.9], [3.65, 1.25], [3.75, 2]], { thick: true, tone: 'green' }), pen('v', [[2.15, 2], [2.95, 1.2], [3.75, 2]], { tone: 'muted', dash: true })],
  }),
  material<{ form: string }>({
    name: 'wind-shapes', title: ['风沙地貌：风把沙搬到哪儿', 'What wind and sand make'], course: 'earth and sky',
    cue: /风沙|沙丘|(?:风蚀|风积|雅丹)(?:地貌|蘑菇|洼地)?|荒漠(?:化|地貌)|黄土(?:高原)?.{0,6}(?:形成|风)|sand dune|barchan|(?:wind|aeolian|eolian) (?:erosion|landform|deposit)|yardang|mushroom rock/i,
    shows: 'wind from the left and what it builds or wears: a dune seen from the side, its crescent seen from above, or a rock worn thin near the ground',
    inputs: { form: { value: 'dune', pick: Object.keys(WINDS) } },
    parts: ({ form }, z) => {
      const own = WINDS[form]!, set: Readonly<Record<string, () => Part[]>> = {
        dune: () => [fillOf('d', [...smooth([[-2.6, -0.5], [-1, -0.05], [0.3, 0.75], [0.9, 0.95]]), [1.95, -0.5]], 'hot', { thick: true }), pen('nx', [...smooth([[-1.8, -0.5], [-0.2, -0.05], [1.1, 0.75], [1.7, 0.95]]), [2.75, -0.5]], { tone: 'muted', dash: true }), go('s1', [-1.5, 0.05], [0.1, 0.85], 'green'), go('s2', [1.15, 0.95], [1.85, -0.05], 'green'), tag('n1', -2.2, 0.55, z('缓', 'gentle')), tag('n2', 2.75, 0.45, z('陡', 'steep'))],
        mushroom: () => [fillOf('m', smooth([[-0.9, -0.5], [-0.32, -0.25], [-0.26, 0.2], [-1.05, 0.55], [-1.2, 1.15], [-0.5, 1.5], [0.5, 1.5], [1.25, 1.1], [1.05, 0.55], [0.26, 0.2], [0.32, -0.25], [0.9, -0.5]], true), 'muted', { thick: true }), ...range(16).map((i) => p('dot', `g${i}`, { x: neat(-3.4 + (i % 8) * 0.33 + (i > 7 ? 0.15 : 0)), y: neat(-0.38 + (i * 7 % 5) * 0.07), tone: 'hot' })), tag('n1', -2.55, 0.42, z('沙粒贴着地飞', 'sand flies low'), 'hot')],
        crescent: () => [fillOf('c', [...smooth([[1.7, 1.45], [0.2, 1.4], [-1.1, 0.45], [0.2, -0.5], [1.7, -0.55]]), ...smooth([[1.7, -0.55], [0.75, -0.1], [0.45, 0.45], [0.75, 1], [1.7, 1.45]]).slice(1)], 'hot', { thick: true }), tag('n1', 2.15, 1.5, z('尖', 'horn')), tag('n2', 2.15, -0.5, z('尖', 'horn'))],
      }
      return [p('space', 'sheet', { x: [-4.3, 4.3], y: [-2.8, 2.3] }), ...(form === 'crescent' ? [] : [p('line', 'gr', { x: -4.2, y: -0.5, x2: 4.2, y2: -0.5, tone: 'ink', thick: true })]), ...[0.9, 1.35, 1.8].map((y, i) => go(`w${i}`, [-4.1, y], [-2.9, y], 'blue')), tag('wn', -3.5, 2.15, z('风', 'wind'), 'blue'), ...set[form]!(), ...under(-1.45, z, [own[0], own[1], own[2], own[3]]), p('read', 'k', { is: own[4], text: z('风在这儿是', 'here the wind'), options: z('磨掉石头（侵蚀）|放下沙子（堆积）', 'wears rock away|drops its sand').split('|'), ask: true })]
    },
  }),
  atlas({
    name: 'coast-shapes', title: ['海浪把岸边打成什么样', 'How waves shape a coast'], course: 'earth and sky',
    cue: /海岸(?:地貌|侵蚀|堆积|类型|线(?:的)?(?:变化|后退|前进))|(?:海浪|波浪).{0,12}海岸|海蚀|(?:海浪|波浪).{0,6}(?:侵蚀|堆积)|沙嘴|(?:沙|海)滩(?:的)?形成|潟湖|coast(?:al)? (?:landform|erosion|feature)|sea (?:cliff|stack|arch|cave)|wave-cut|headland/i,
    shows: 'a rocky shore cut open: waves hollow the foot of the cliff, the top falls and the cliff moves back, leaving a flat shelf, an arch and a lone pillar',
    y: [-3.6, 2.9], first: 'notch',
    places: { cliff: ['海蚀崖', 'cliff', [1.2, 1.1], [2, 2.3], 'right', '脚下空了，上面塌，崖往后退', 'its foot goes, the top falls: it backs off'], notch: ['海蚀穴', 'notch', [1.5, -0.2], [2.5, 0.4], 'right', '浪天天打在这个高度，掏出洞', 'waves hit at this height day after day'], shelf: ['海蚀平台', 'shelf', [-0.1, -0.72], [0.6, -2], 'right', '崖退走以后，剩下一片平地', 'the flat floor left by the retreat'], stack: ['海蚀柱', 'stack', [-0.6, 0.8], [-0.5, 2.1], 'right', '拱桥塌了，剩一根柱子', 'what stays when an arch falls'], arch: ['海蚀拱桥', 'arch', [-2.45, 0.6], [-2.7, 1.8], 'left', '两边的洞打通了', 'two caves have met'] },
    draw: () => [fillOf('sea', [[-4.2, -0.45], [1.4, -0.45], [0.9, -0.55], [-1.6, -0.8], [-4.2, -1.2]], 'blue'), fillOf('ld', [[4.2, 1.5], [1.2, 1.5], [1.15, 0.15], ...smooth([[1.15, 0.15], [1.55, -0.05], [1.6, -0.3], [1.2, -0.5]]).slice(1), [0.9, -0.55], [-1.6, -0.8], [-4.2, -1.2], [-4.2, -1.7], [4.2, -1.7]], 'muted', { thick: true }), fillOf('st', [[-0.95, -0.72], [-0.82, 0.9], [-0.38, 0.95], [-0.25, -0.66]], 'muted', { thick: true }), fillOf('ar', [[-3.15, -1.05], [-3, 0.75], [-1.95, 0.75], [-1.8, -0.84], [-2.2, -0.88], ...smooth([[-2.2, -0.88], [-2.25, 0], [-2.45, 0.2], [-2.65, 0], [-2.72, -0.95]]).slice(1)], 'muted', { thick: true }), go('wa', [0, -0.25], [1, -0.25], 'blue')],
  }),
  material<{ where: string }>({
    name: 'river-valley', title: ['一条河，从上游到入海口', 'A river from source to sea'], course: 'earth and sky',
    cue: /河流地貌|河谷|[VＶ]\s?(?:形|字)谷|河漫滩|三角洲|冲积(?:扇|平原)|(?:河|江)(?:的)?(?:上|中|下)游|(?:river|V-shaped) valley|flood ?plain|river delta|delta (?:of|at) (?:a|the) river|alluvial|fluvial/i,
    shows: 'one stretch of a river: the steep upper part cutting a narrow V, the middle part swinging over a flat plain, or the mouth splitting over the mud it drops',
    inputs: { where: { value: 'upper', pick: Object.keys(RIVERS) } },
    parts: ({ where }, z) => {
      const own = RIVERS[where]!, set: Readonly<Record<string, () => Part[]>> = {
        upper: () => [fillOf('l', [[-3.9, 2], [-2.6, 1.7], [-0.25, -0.55], [0, -0.85], [0.25, -0.55], [2.6, 1.7], [3.9, 2], [3.9, -1.2], [-3.9, -1.2]], 'muted', { thick: true }), fillOf('w', [[-0.25, -0.55], [0.25, -0.55], [0, -0.85]], 'blue', { thick: true }), go('c', [0, 0.6], [0, -0.4], 'hot'), tag('n', 0, 0.95, z('往下切', 'cuts down'), 'hot')],
        middle: () => [fillOf('l', [[-3.9, 1.6], [-3.3, 1.3], [-2.9, 0.2], [0.3, 0.15], [0.5, -0.45], [1.5, -0.45], [1.7, 0.15], [2.9, 0.2], [3.3, 1.3], [3.9, 1.6], [3.9, -1.2], [-3.9, -1.2]], 'muted', { thick: true }), fillOf('w', [[0.38, -0.05], [1.64, -0.05], [1.5, -0.45], [0.5, -0.45]], 'blue', { thick: true }), pen('m1', [[-2.85, 0], [0.33, -0.02]], { tone: 'hot', dash: true }), pen('m2', [[-2.8, -0.22], [0.4, -0.24]], { tone: 'hot', dash: true }), tag('n', -1.4, 0.55, z('河漫滩', 'flood plain'), 'hot'), go('a', [1.8, -0.2], [2.7, -0.2], 'green'), go('b', [0.25, -0.5], [-0.6, -0.5], 'green'), tag('n2', 2.3, -0.65, z('往两边啃', 'widens'), 'green')],
        lower: () => [p('box', 'sea', { x: 2.1, y: 0.4, w: 3.8, h: 3.2, square: true, fill: true, tone: 'blue' }), fillOf('ld', [[-3.9, 2], [0.2, 2], [0.3, 1.5], ...smooth([[0.3, 1.5], [1.4, 1.35], [2.4, 0.4], [1.4, -0.55], [0.3, -0.7]]).slice(1), [0.2, -1.2], [-3.9, -1.2]], 'muted', { thick: true }), ...([[[-3.9, 0.4], [-2.4, 0.55], [-1.2, 0.3], [-0.2, 0.4], [2.4, 0.4]], [[-0.2, 0.4], [0.7, 0.8], [1.6, 1.25]], [[-0.2, 0.4], [0.7, 0], [1.6, -0.45]]] as Spot[][]).map((q, i) => curvy(`r${i}`, q, { tone: 'blue', thick: true })), tag('n', 3.15, 1.5, z('海', 'sea'), 'blue'), tag('n2', -2.2, 1.1, z('河', 'river'), 'blue')],
      }
      return [p('space', 'sheet', { x: [-4.3, 4.3], y: [-3.2, 2.3] }), ...set[where]!(), ...under(-1.85, z, [own[0], own[1], own[2], own[3]]), p('read', 'k', { is: own[4], text: z('主要在', 'mostly it'), options: z('往下切|往旁边啃，也堆一点|堆', 'cuts down|cuts sideways and drops some|drops its load').split('|'), ask: true })]
    },
  }),
  atlas({
    name: 'soil-layers', title: ['挖开土看：一层一层不一样', 'A cut through the soil'], course: 'earth and sky',
    cue: /土壤(?:的)?(?:剖面|分层|结构|层|形成|发生)|腐殖质层|(?:淋溶|淀积|母质)层|soil (?:profile|horizon|layer|formation)|(?:top|sub)soil|humus layer|leaching/i,
    shows: 'a pit dug into the soil: dead leaves, the dark top where roots feed, a washed-out pale band, the band where the washed-down stuff gathers, broken rock, then solid rock',
    y: [-3.2, 2.8], first: 'top',
    places: { litter: ['枯枝落叶', 'litter', [0.9, 1.75], [1.9, 2.2], 'right', '还没烂透的叶子', 'leaves not yet rotted'], top: ['腐殖质层', 'topsoil', [-0.9, 1.2], [-1.9, 1.4], 'left', '颜色最深，最肥，根都在这儿', 'darkest and richest: roots live here'], washed: ['淋溶层', 'washed', [0.9, 0.5], [1.9, 0.7], 'right', '水往下带走养分，颜色发白', 'water carries food down: pale'], held: ['淀积层', 'held', [-0.9, -0.2], [-1.9, 0], 'left', '带下来的铁、黏土停在这儿，硬', 'iron and clay stop here: hard'], loose: ['母质层', 'broken rock', [0.9, -1.1], [1.9, -0.9], 'right', '石头碎了，还没变成土', 'rock in pieces, not yet soil'], rock: ['基岩', 'bedrock', [-0.9, -1.85], [-1.9, -1.7], 'left', '没动过的石头', 'solid rock'] },
    draw: () => [...([[1.9, 1.6, 'green'], [1.6, 0.8, 'ink'], [0.8, 0.3, 'muted'], [0.3, -0.7, 'hot'], [-0.7, -1.5, 'muted'], [-1.5, -2.1, 'ink']] as const).map(([a, b, tone], i) => p('box', `l${i}`, { x: 0, y: neat((a + b) / 2), w: 2.8, h: neat(a - b), square: true, fill: true, tone })), ...[-1.1, -0.5, 0.1, 0.6, 1.1].map((x, i) => pen(`g${i}`, [[x - 0.1, 2.25], [x, 1.9], [x + 0.12, 2.3]], { tone: 'green' })), curvy('rt', [[0, 1.9], [0.08, 1.3], [-0.12, 0.9], [0, 0.4]], { tone: 'green' }), curvy('r2', [[0.05, 1.35], [0.35, 1.1], [0.4, 0.85]], { tone: 'green' }), ...range(9).map((i) => p('circle', `s${i}`, { x: neat(-1.1 + (i * 0.27)), y: neat(-1.1 + (i * 5 % 4 - 1.5) * 0.16), r: neat(0.07 + (i % 3) * 0.03), tone: 'ink' }))],
  }),
  atlas({
    name: 'ore-places', title: ['矿是怎么来的，藏在哪儿', 'Where ores form'], course: 'earth and sky',
    cue: /矿(?:产|床|物资源)(?:的)?(?:成因|形成|类型|分布)?|成矿|(?:热液|岩浆|沉积|接触(?:交代)?|砂)矿|矿脉|(?:煤|石油|铁矿|金矿).{0,6}(?:怎么)?形成|ore (?:deposit|form|body)|mineral deposit|hydrothermal|placer|skarn/i,
    shows: 'the ground cut open with a body of melt in it: heavy ore sinking inside, hot water carrying metals up cracks, ore where the melt touches limestone, coal in the layers, gold in a river bed',
    y: [-3.8, 2.9], first: 'veins',
    places: { melt: ['岩浆矿', 'in the melt', [-2.1, -1.95], [-3, -2.5], 'left', '重的先沉到底：铬、镍、铂', 'the heavy sinks: chromium, nickel'], veins: ['热液矿脉', 'veins', [-2.2, 0.5], [-2.9, 2.1], 'left', '热水带着金属往上，冷了就留下', 'hot water leaves metal as it cools'], contact: ['接触带', 'contact', [-0.55, -0.9], [-0.3, 1.9], 'right', '岩浆碰到石灰岩：铁、铜', 'melt meets limestone: iron, copper'], seam: ['沉积矿', 'seam', [2.6, -0.55], [3, 1.9], 'right', '一层层压出来：煤、盐、铝土', 'pressed in layers: coal, salt'], placer: ['砂矿', 'placer', [1.3, 1.02], [1.3, 2.5], 'right', '河水淘走轻的，重的留下：金', 'water takes the light, leaves the gold'] },
    draw: () => [fillOf('gd', [[-4.2, 1.25], [0.7, 1.25], [0.95, 1], [1.65, 1], [1.9, 1.25], [4.2, 1.25], [4.2, -2.2], [-4.2, -2.2]], 'muted'), fillOf('ri', [[0.78, 1.17], [1.82, 1.17], [1.65, 1], [0.95, 1]], 'blue'), ...[0.55, 0, -1.1, -1.65].map((y, i) => p('line', `b${i}`, { x: i > 1 ? -0.35 : -1, y, x2: 4.2, y2: y, tone: 'ink', thin: true })), p('box', 'co', { x: 2.05, y: -0.55, w: 4.3, h: 0.26, square: true, fill: true, tone: 'ink' }), fillOf('mg', smooth([[-3.6, -2.1], [-3.5, -1.2], [-2.6, -0.5], [-1.5, -0.55], [-0.75, -1.2], [-0.6, -2.1]], false), 'hot', { thick: true }), ...range(8).map((i) => p('dot', `h${i}`, { x: neat(-3.2 + i * 0.32), y: neat(-1.98 + (i % 2) * 0.12), tone: 'ink' })), ...([[[-2.6, -0.5], [-2.45, 0.1], [-2.2, 0.5], [-2.3, 1.1]], [[-1.8, -0.5], [-1.95, 0.1], [-2.2, 0.5]], [[-2.45, 0.1], [-2.9, 0.5]]] as Spot[][]).map((q, i) => pen(`v${i}`, q, { tone: 'green', thick: true })), curvy('ct', [[-1.35, -0.6], [-0.7, -1], [-0.48, -1.5], [-0.42, -2.1]], { tone: 'green', thick: true }), ...range(5).map((i) => p('dot', `g${i}`, { x: neat(1.05 + i * 0.13), y: 1.04, tone: 'hot' }))],
  }),
  material<{ season: string }>({
    name: 'monsoon-map', title: ['季风：夏天从海上来，冬天从陆上来', 'The monsoon'], course: 'earth and sky',
    cue: /季风|(?:东南|西南|西北|东北)(?:季)?风.{0,8}(?:季|亚|夏|冬)|(?:亚洲|印度|蒙古)(?:高|低)压|雨带|梅雨|伏旱|monsoon|siberian high|plum rain/i,
    shows: 'Asia and its seas in summer or in winter: where the air presses hard and where it is light, and the wind blowing from one to the other, wet from the sea or dry from the land',
    inputs: { season: { value: 'summer', pick: ['summer', 'winter'] } },
    parts: ({ season }, z) => {
      const s = season === 'summer', at = (lon: number, lat: number): Spot => spotOn(ASIA, lon, lat), high = s ? at(147, 30) : at(98, 50), low = s ? at(76, 30) : at(150, 50), winds: readonly (readonly [number, number, number, number, number])[] = s ? [[146, 14, 124, 27, 0.15], [136, 8, 115, 24, 0.15], [64, 2, 76, 16, -0.2], [84, 2, 97, 19, -0.2], [102, 2, 109, 16, -0.15]] : [[108, 46, 124, 38, 0.15], [112, 38, 130, 27, 0.15], [121, 26, 112, 10, 0.15], [100, 22, 88, 8, 0.1], [82, 20, 70, 7, 0.1]]
      return [
        p('space', 'sheet', { x: [-4, 4], y: [-3.7, 3.2] }), ...world(ASIA, 'green'), ...winds.map(([a, b, c, d, bend], i) => go(`w${i}`, at(a, b), at(c, d), s ? 'blue' : 'hot', { bend })), p('circle', 'hc', { x: neat(high[0]), y: neat(high[1]), r: 0.34, fill: true, tone: 'hot' }), tag('H', high[0], high[1], z('高', 'H'), 'hot'), p('circle', 'lc', { x: neat(low[0]), y: neat(low[1]), r: 0.34, fill: true, tone: 'blue' }), tag('L', low[0], low[1], z('低', 'L'), 'blue'), ...under(-2.65, z, s ? ['夏天陆地热，气压低，风从海上来', 'summer: hot land, wind from the sea', '东南风、西南风：湿、热、下雨', 'south-east, south-west: warm and wet'] : ['冬天陆地冷，气压高，风往海上吹', 'winter: cold land, wind to the sea', '西北风、东北风：干、冷', 'north-west, north-east: dry and cold']),
        p('read', 'from', { is: s ? 0 : 1, text: z('风从', 'the wind comes from'), options: z('海上来|陆地来', 'the sea|the land').split('|'), ask: true }),
      ]
    },
  }),
  material<{ look: string }>({
    name: 'ocean-currents', title: ['洋流：暖的往两极，冷的往赤道', 'Ocean currents'], course: 'earth and sky',
    cue: /洋流|(?:暖|寒)流(?!来袭|预警)|(?:黑潮|亲潮|西风漂流|湾流)|(?:北大西洋|墨西哥湾|秘鲁|加利福尼亚|千岛|日本)(?:暖|寒)流|(?:世界|四大)?渔场|ocean current|gulf stream|kuroshio|(?:peru|california|canary|labrador) current|gyre/i,
    shows: 'a map of the world with the big currents as arrows, warm ones orange and cold ones blue, and one of them picked out with what it does to the coast beside it',
    inputs: { look: { value: 'Kuroshio', pick: Object.keys(SEAS) } },
    parts: ({ look }, z) => {
      const own = SEAS[look]!, map: Sheet = { ...WHOLE, y: 0.45 }, arrow = (id: string, [a, b, c, d, bend]: readonly number[], tone: string, more: More = {}): Part => p('arrow', id, { x: neat(spotOn(map, a!, b!)[0]), y: neat(spotOn(map, a!, b!)[1]), x2: neat(spotOn(map, c!, d!)[0]), y2: neat(spotOn(map, c!, d!)[1]), tone, bend: bend!, ...more })
      return [
        p('space', 'sheet', { x: [-4.5, 4.5], y: [-3.3, 2.7] }), ...world(map), ...([[252, 12, 140, 12, 0], [268, -5, 165, -6, 0], [315, 45, 329, 50, 0.1], [325, -12, 312, -36, 0.1]] as const).map((q, i) => arrow(`x${i}`, q, 'hot')), ...Object.entries(SEAS).map(([k, [, a, b, c, d, bend, warm]], i) => arrow(`c${i}`, [a, b, c, d, bend], warm ? 'hot' : 'blue', k === look ? { thick: true } : {})), ...[0, 1].map((i) => p('dot', `e${i}`, { x: neat(spotOn(map, own[i * 2 + 1] as number, own[i * 2 + 2] as number)[0]), y: neat(spotOn(map, own[i * 2 + 1] as number, own[i * 2 + 2] as number)[1]), tone: own[6] ? 'hot' : 'blue' })), ...under(-2.2, z, [`两个点之间：${own[0]}`, `between the dots: ${look}`, own[7], own[8]]),
        p('read', 'w', { is: own[6] ? 0 : 1, text: z('它是', 'it is a'), options: z('暖流（橙）|寒流（蓝）', 'warm current (orange)|cold current (blue)').split('|'), ask: true }), p('read', 'do', { is: own[6] ? 0 : 1, text: z('沿岸变得', 'the coast gets'), options: z('更暖、更湿|更凉、更干', 'warmer and wetter|cooler and drier').split('|') }),
      ]
    },
  }),
  material<{ state: string }>({
    name: 'el-nino', title: ['厄尔尼诺：太平洋的暖水搬了家', 'El Niño'], course: 'earth and sky',
    cue: /厄尔尼诺|拉尼娜|沃克环流|南方涛动|(?:太平洋|赤道).{0,8}(?:暖池|温跃层)|el ni(?:ñ|n)o|la ni(?:ñ|n)a|walker circulation|ENSO|southern oscillation/i,
    shows: 'the Pacific at the equator cut from Australia to Peru: wind on top, the warm water below it, rain over the warmest part, cold water welling up in the east; weaken the wind and it all shifts',
    inputs: { state: { value: 'normal', pick: Object.keys(PACIFIC) } },
    parts: ({ state }, z) => {
      const [west, east, rain, wind, ...own] = PACIFIC[state]!, y = 0.35, [a, b] = [-3.1, 3.1]
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-3.4, 2.8] }), p('box', 'sea', { x: 0, y: neat(y - 1), w: 6.2, h: 2, square: true, fill: true, tone: 'blue' }), fillOf('wm', [[a, y], [b, y], [b, y - east], ...smooth([[b, y - east], [0.8, y - (east * 0.7 + west * 0.3)], [-1, y - (west * 0.8 + east * 0.2)], [a, y - west]]).slice(1)], 'hot', { thick: true }), fillOf('au', [[-4.3, 0.75], [-3.3, 0.65], [a, y], [a, y - 2], [-4.3, y - 2]], 'green'), fillOf('pe', [[4.3, 1.6], [3.7, 1.5], [b, y], [b, y - 2], [4.3, y - 2]], 'green'), tag('n1', -3.75, 1.05, z('澳洲', 'Australia')), tag('n2', 3.85, 1.95, z('秘鲁', 'Peru')), go('wi', [1.1 + wind / 2, 0.8], [1.1 - wind / 2, 0.8], 'ink'), tag('wn', 1.15, 1.15, z('信风', 'trade wind')), PUFF('cl', rain, 1.75), ...range(4).map((i) => p('line', `r${i}`, { x: neat(rain - 0.4 + i * 0.28), y: 1.65, x2: neat(rain - 0.5 + i * 0.28), y2: 1.3, tone: 'blue' })), go('up', [2.65, y - 1.8], [2.65, y - east - 0.12], east > 0.4 ? 'muted' : 'blue'), tag('un', 2.45, -1, east > 0.4 ? z('冷水上不来', 'cold stays down') : z('冷水上翻', 'cold rises'), east > 0.4 ? 'muted' : 'blue', { side: 'left' }), tag('hn', -1.9, y - 0.35, z('暖水', 'warm water'), 'hot'), ...under(-2.25, z, own as unknown as [string, string, string, string]),
        p('read', 'fish', { is: state === 'el nino' ? 1 : 0, text: z('秘鲁的鱼', 'fish off Peru'), options: z('多，冷水带来养分|少，养分上不来', 'plenty: cold water brings food|few: no food comes up').split('|'), ask: true }),
      ]
    },
  }),
  material<{ foot: number; low: number; top: number }>({
    name: 'mountain-belts', title: ['爬一座山，像往北走几千里', 'Belts of plants up a mountain'], course: 'earth and sky',
    cue: /植被带|垂直(?:带|地带|分异|自然带)|(?:自然|地域|纬度|经度)(?:带|地带|分异)|林线|雪线|(?:山地|高山).{0,6}(?:植被|自然带)|vegetation (?:belt|zone)|altitudinal|tree ?line|snow ?line|life zones?|biome/i,
    shows: 'a mountain striped by the plants that grow at each height, worked out from the warmth at its foot and 6 degrees less for every kilometre up; a warmer foot gives more stripes',
    inputs: { foot: num(20, -5, 30, ['山脚年均温', 'mean warmth at the foot'], { step: 1, unit: '°C' }), low: num(500, 0, 6000, ['山脚海拔', 'height of the foot'], { step: 100, unit: 'm' }), top: num(5500, 100, 8900, ['山顶海拔', 'height of the top'], { step: 100, unit: 'm' }) },
    check: ({ low, top }) => (top <= low + 50 ? 'the top must be above the foot' : undefined),
    parts: ({ foot, low, top }, z) => {
      const T = (h: number): number => foot - 6 * (h - low) / 1000, at = (t: number): number => low + (foot - t) * 1000 / 6, y0 = -1.7, H = 3.9, Y = (h: number): number => y0 + H * (h - low) / (top - low), W = (y: number): number => 2.7 * Math.max(0, 1 - (y - y0) / H) ** 1.15, cx = -1.5, bands = BELTS.flatMap(([cn, en, tone, t], i) => { const from = i === 0 ? low : Math.max(low, at(BELTS[i - 1]![3])), to = Math.min(top, t === -99 ? top : at(t)); return to > from + 1 ? [{ cn, en, tone, from, to, i }] : [] }), snow = at(-4), names = bands.filter((q) => Y(q.to) - Y(q.from) > 0.1), mid = names.map(({ from, to }) => (Y(from) + Y(to)) / 2)
      // 名字至少隔开半格多，挤了就往上推，推过头再整列往下让
      const row = mid.reduce<number[]>((all, y) => [...all, Math.max(y, (all.at(-1) ?? -9) + 0.62)], []), over = Math.max(0, (row.at(-1) ?? 0) - 2.3)
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-2.3, 2.7] }), ...bands.map(({ tone, from, to, i }) => { const ys = range(7).map((k) => Y(from) + (Y(to) - Y(from)) * k / 6); return fillOf(`b${i}`, [...ys.map((y): Spot => [cx - W(y), y]), ...ys.reverse().map((y): Spot => [cx + W(y), y])], tone) }), ...names.flatMap(({ cn, en, i, tone }, k) => { const y = mid[k]!, at = row[k]! - over; return [p('line', `q${i}`, { x: neat(cx + W(y) * 0.6), y: neat(y), x2: 1.45, y2: neat(at), tone: 'muted', thin: true }), tag(`n${i}`, 1.55, at, z(cn, en), tone === 'muted' ? 'ink' : tone, { side: 'right' })] }), tag('h0', cx, y0 - 0.3, `${said(low)} m`, 'muted'), tag('h1', cx, y0 + H + 0.3, `${said(top)} m`, 'muted'),
        p('read', 'T', { is: tidy(T(top)), text: z('山顶年均温', 'mean warmth at the top'), unit: '°C', ask: true }), p('read', 'n', { is: bands.length, text: z('一共几条带', 'belts') }), ...(snow < top && snow > low ? [p('read', 's', { is: tidy(snow, 3), text: z('雪线大约在', 'snow line near'), unit: 'm' })] : []),
      ]
    },
  }),
  material<{ belt: string }>({
    name: 'quake-belts', title: ['地震为什么总在那几条线上', 'Where earthquakes happen'], course: 'earth and sky',
    cue: /(?:环太平洋|地中海|喜马拉雅|地震|火山)(?:的)?(?:地震)?带|火环|地震(?:的)?(?:分布|多发|为什么)|earthquake (?:belt|zone|distribution)|seismic (?:belt|zone)|ring of fire|where (?:do )?earthquakes/i,
    shows: 'a map of the world with earthquakes as dots: they line up along the edges of the plates, round the Pacific, from the Mediterranean to the Himalayas, and down the middle of the oceans',
    inputs: { belt: { value: 'pacific', pick: Object.keys(SHAKES) } },
    parts: ({ belt }, z) => {
      const own = SHAKES[belt]!, map: Sheet = { ...WHOLE, y: 0.45 }
      return [
        p('space', 'sheet', { x: [-4.5, 4.5], y: [-3.3, 2.7] }), ...world(map), ...Object.entries(SHAKES).flatMap(([k, [, , , , , paths]], b) => paths.flatMap((flat, j) => range(flat.length / 2).map((i) => { const [x, y] = spotOn(map, flat[2 * i]!, flat[2 * i + 1]!); return p('circle', `d${b}_${j}_${i}`, { x: neat(x), y: neat(y), r: k === belt ? 0.1 : 0.055, fill: true, tone: k === belt ? 'hot' : 'muted', thick: k === belt }) }))), ...under(-2.2, z, [own[0], own[1], own[2], own[3]]),
        p('read', 'share', { is: own[4], text: z('大约占全世界地震的', 'share of the world’s quakes, about'), unit: '%', ask: true }), p('read', 'why', { is: 0, text: z('都在', 'all along'), options: z('板块的边上', 'the edges of plates').split('|') }),
      ]
    },
  }),
]
