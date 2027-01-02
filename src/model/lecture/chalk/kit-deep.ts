/** 人工智能：大一点的结构。长短期记忆、Transformer、混合专家、智能体、对比学习、生成模型、分割、增强。 */
import { line, neat, num, p, range, said } from './kit-parts.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const INT = { step: 1 } as const
const d2 = (n: number): string => said(neat(Math.round(n * 1000) / 1000))
const bell = (m: number, s: number): string => `e^(-(x-(${m}))^2/(2*${s}^2))/(${s}*2.5066)`

/** 两块格子的交和并。一块写成 左,下,宽,高。 */
export function overlap(a: readonly number[], b: readonly number[]): { both: number; either: number } {
  const w = Math.max(0, Math.min(a[0]! + a[2]!, b[0]! + b[2]!) - Math.max(a[0]!, b[0]!)), h = Math.max(0, Math.min(a[1]! + a[3]!, b[1]! + b[3]!) - Math.max(a[1]!, b[1]!)), both = w * h
  return { both, either: a[2]! * a[3]! + b[2]! * b[3]! - both }
}

export const DEEP: readonly Material[] = [
  material<{ forget: number; take: number; give: number; old: number; fresh: number }>({
    name: 'lstm-gates', title: ['长短期记忆：三道门管忘、记、说', 'The three gates of an LSTM'], course: 'machine learning',
    cue: /长短期记忆|(?:遗忘|(?<![二两三四单双多\d])输入|输出)门(?!电路|极|限)|门控循环|\bLSTM\b|\bGRU\b|forget gate|long short[- ]term memory/i,
    shows: 'the memory running along the top; the forget gate scales the old memory, the input gate lets part of the new in, the output gate decides how much is said. Drag the gates',
    inputs: { old: num(0.8, -2, 2, ['原来记着', 'old memory'], { step: 0.1 }), forget: num(0.5, 0, 1, ['遗忘门', 'forget gate'], { step: 0.05 }), fresh: num(0.6, -1, 1, ['新来的内容', 'new content'], { step: 0.1 }), take: num(0.9, 0, 1, ['输入门', 'input gate'], { step: 0.05 }), give: num(0.7, 0, 1, ['输出门', 'output gate'], { step: 0.05 }) },
    parts: (_, z) => {
      const gate = (id: string, x: number, y: number, text: string, value: string, tone: string): Part[] => [p('circle', id, { x, y, r: 0.42, fill: true, tone }), p('text', `t_${id}`, { x, y, text: '×', big: true, tone }), p('text', `n_${id}`, { x, y: -2.05, text, tone }), p('text', `v_${id}`, { x, y: -2.6, text: value, tone }), p('arrow', `a_${id}`, { x, y: -1.7, x2: x, y2: neat(y - 0.48), tone })]
      return [
        p('space', 'sheet', { x: [-5, 5], y: [-3.2, 2.5] }), p('line', 'belt', { x: -4.6, y: 1, x2: 4.5, y2: 1, tone: 'ink', thick: true }), p('arrow', 'beltEnd', { x: 4.2, y: 1, x2: 4.8, y2: 1, tone: 'ink', thick: true }), p('text', 'was', { x: -4.1, y: 1.15, side: 'above', text: z('记忆 {old}', '{old}'), tone: 'ink' }), ...gate('forgets', -2.6, 1, z('遗忘门', 'forget'), '{forget}', 'hot'), p('text', 'kept', { x: -1.5, y: 1.15, side: 'above', text: '{old*forget}', tone: 'hot' }),
        p('circle', 'plus', { x: 0.2, y: 1, r: 0.42, fill: true, tone: 'green' }), p('text', 'tPlus', { x: 0.2, y: 1, text: '+', big: true, tone: 'green' }), ...gate('takes', 0.2, -0.55, z('输入门', 'input'), '{take}', 'green'), p('arrow', 'in', { x: 0.2, y: -0.1, x2: 0.2, y2: 0.53, tone: 'green' }), p('arrow', 'news', { x: -1.9, y: -0.55, x2: -0.27, y2: -0.55, tone: 'muted' }), p('text', 'nNews', { x: -1.2, y: -0.55, side: 'above', text: z('新的 {fresh}', 'new {fresh}'), tone: 'muted' }),
        p('text', 'now', { x: 1.75, y: 1.15, side: 'above', text: '{old*forget+take*fresh}', tone: 'ink', secret: true }), p('line', 'tap', { x: 3.1, y: 1, x2: 3.1, y2: -0.1, tone: 'ink' }), ...gate('says', 3.1, -0.55, z('输出门', 'output'), '{give}', 'violet'), p('arrow', 'out', { x: 3.55, y: -0.55, x2: 4.8, y2: -0.55, tone: 'violet' }),
        p('read', 'memory', { is: 'old*forget+take*fresh', text: z('新的记忆', 'new memory'), ask: true }), p('read', 'said', { is: 'give*(e^(2*(old*forget+take*fresh))-1)/(e^(2*(old*forget+take*fresh))+1)', text: z('说出来的', 'output') }),
      ]
    },
  }),
  material<{ layers: number; d: number; heads: number; part: string }>({
    name: 'transformer-stack', title: ['Transformer 从下到上一共几步', 'The Transformer from bottom to top'], course: 'machine learning',
    cue: /\bTransformers?\b|编码器.{0,4}解码器|残差连接|transformer (?:block|stack|architecture)|encoder[- ]decoder|residual connection/i,
    shows: 'the blocks from words to probabilities, one per step: embedding with position, attention, add and normalise, feed forward, add and normalise, repeated, then softmax',
    inputs: { layers: num(6, 1, 96, ['叠几层', 'layers'], INT), d: num(512, 8, 16384, ['向量几维', 'width'], { step: 8 }), heads: num(8, 1, 128, ['几个头', 'heads'], INT), part: { value: 'decoder only', pick: ['decoder only', 'encoder'] } }, end: 5,
    check: ({ d, heads }) => (d % heads ? 'the width has to divide evenly among the heads' : undefined),
    parts: ({ layers, d, heads, part }, z) => {
      const box = (id: string, y: number, text: string, tone: string, k: number): Part => p('box', id, { x: 0, y, w: 4.6, h: 0.76, square: true, text, tone, fill: true, show: k }), hop = (id: string, y: number, k: number): Part => p('arrow', id, { x: 0, y, x2: 0, y2: y + 0.44, tone: 'ink', show: k }), skip = (id: string, y: number, y2: number, k: number): Part[] => [p('poly', id, { points: [`0,${y}`, `-3,${y}`, `-3,${y2}`, `-2.75,${y2}`], open: true, tone: 'hot', show: k }), p('arrow', `${id}a`, { x: -2.8, y: y2, x2: -2.33, y2, tone: 'hot', show: k })]
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-5, 4.95] }), box('words', -3.95, z('一串字', 'the words'), 'muted', 0), hop('h0', -3.54, 1), box('embed', -2.7, z(`变成 ${d} 个数，加上位置`, `${d} numbers each`), 'blue', 1), hop('h1', -2.3, 2), p('box', 'frame', { x: -0.15, y: 0.35, w: 6.9, h: 4.5, square: true, dash: true, tone: 'muted', show: 2 }), p('text', 'times', { x: 2.55, y: 2.25, side: 'right', text: `×${layers}`, big: true, tone: 'muted', show: 4 }),
        box('attend', -1.15, part === 'encoder' ? z(`互相看：${heads} 个头`, `attention: ${heads} heads`) : z(`只看前面：${heads} 个头`, `looks back: ${heads} heads`), 'violet', 2), hop('h2', -0.75, 3), box('norm1', 0.05, z('加上原来的，归一化', 'add and normalise'), 'hot', 3), ...skip('s1', -1.72, 0.05, 3), hop('h3', 0.45, 4), box('feed', 1.25, z('每个字自己过一遍全连接', 'feed forward, word by word'), 'green', 4),
        p('box', 'norm3', { x: 0, y: 2.25, w: 4.6, h: 0.5, square: true, text: z('再加、再归一化', 'add and normalise'), tone: 'hot', fill: true, show: 4 }), hop('h5', 2.55, 5), box('soft', 3.4, part === 'encoder' ? z('每个字的新表示', 'a new vector for every word') : z('下一个字的概率', 'next-word odds'), 'blue', 5),
        line(0, 0, -4.7, z('从下往上看', 'read it from the bottom')), line(1, 0, -4.7, z('数字才算得动', 'only numbers can be computed')), line(2, 0, -4.7, z('每个字去看别的字，挑有用的', 'every word looks at the others')), line(3, 0, -4.7, z('橙线把原来的直接送过去，叠深也学得动', 'the orange line carries the input over, so deep stacks learn')), line(4, 0, -4.7, z(`框里这一整块叠 ${layers} 遍`, `the framed block is repeated ${layers} times`)), line(5, 0, -4.7, z('最上面才给出结果', 'the result comes out at the top'), true),
        p('read', 'each', { is: d / heads, text: z('每个头分到几维', 'width of one head'), show: 5, ask: true }),
      ]
    },
  }),
  material<{ scores: number[]; top: number }>({
    name: 'expert-router', title: ['混合专家：只叫醒最合适的几个', 'Mixture of experts: wake only a few'], course: 'machine learning',
    cue: /混合专家|专家(?:模型|网络).{0,6}(?:路由|门控)|\bMoE\b|mixture[- ]of[- ]experts?/i,
    shows: 'a router giving every expert a score, the best few switched on, the rest idle, and the shares of their answers',
    inputs: { scores: { value: [1.2, 0.3, 2.1, -0.5, 0.8, 1.7], most: 8, is: 'the router’s score for each expert' }, top: num(2, 1, 4, ['叫醒几个', 'experts used'], INT) }, end: 2,
    check: ({ scores, top }) => (top > scores.length ? 'there are fewer experts than that' : undefined),
    parts: ({ scores, top }, z) => {
      const n = scores.length, gap = 9.2 / n, x = (i: number): number => neat((i - (n - 1) / 2) * gap), best = range(n).sort((a, b) => scores[b]! - scores[a]! || a - b).slice(0, top), all = best.reduce((s, i) => s + Math.exp(scores[i]!), 0), w = neat(Math.min(1.5, gap * 0.9))
      return [
        p('space', 'sheet', { x: [-4.9, 4.9], y: [-4, 2.4] }), p('box', 'router', { x: 0, y: 1.85, w: 4.4, h: 0.8, text: z('分派：给每个专家打分', 'router: scores'), tone: 'violet', fill: true }),
        ...scores.flatMap((v, i) => { const on = best.includes(i); return [p('line', `l${i}`, { x: 0, y: 1.42, x2: x(i), y2: 0.48, tone: 'muted' }), p('text', `s${i}`, { x: x(i), y: -0.72, text: d2(v), tone: 'muted' }), p('box', `e${i}`, { x: x(i), y: 0, w, h: 0.86, square: true, text: String(i + 1), tone: 'muted', ...(on ? { hide: 1 } : {}) }), ...(on ? [p('box', `o${i}`, { x: x(i), y: 0, w, h: 0.86, square: true, text: String(i + 1), tone: 'hot', fill: true, show: 1 }), p('arrow', `a${i}`, { x: x(i), y: -1.05, x2: neat(x(i) * 0.35), y2: -2.15, tone: 'hot', show: 2 }), p('text', `w${i}`, { x: x(i), y: -1.45, side: x(i) < 0 ? 'left' : 'right', text: `${Math.round(Math.exp(scores[i]!) / all * 100)}%`, tone: 'hot', show: 2 })] : [])] }),
        p('box', 'sum', { x: 0, y: -2.55, w: 3.4, h: 0.72, text: z('按份额加起来', 'weighted sum'), tone: 'green', fill: true, show: 2 }), line(0, 0, -3.5, z('专家很多，全用上太慢', 'many experts, using all would be slow')), line(1, 0, -3.5, z(`只叫醒分数最高的 ${top} 个`, `only the best ${top} wake up`)), line(2, 0, -3.5, z('在叫醒的里面再算一次 softmax', 'softmax again over the ones awake'), true),
        p('read', 'idle', { is: n - top, text: z('这次几个不用算', 'experts that stay idle'), show: 2, ask: true }), p('read', 'share', { is: neat(Math.round(Math.exp(scores[best[0]!]!) / all * 1000) / 10), text: z(`${best[0]! + 1} 号占`, `share of ${best[0]! + 1}`), unit: '%', show: 2 }),
      ]
    },
  }),
  material<{ ask: string; tool: string; result: string }>({
    name: 'agent-loop', title: ['智能体：想一步，用工具，看结果，再想', 'An agent: think, use a tool, look, think again'], course: 'machine learning',
    cue: /智能体|工具调用|函数调用.{0,6}(?:模型|大模型)|\bReAct\b|(?:AI|LLM) agents?\b|tool (?:use|calling)|function calling|agent loop/i,
    shows: 'a ring of four boxes: think, call the tool, read the result, decide whether it is enough; the loop runs until it can answer',
    inputs: { ask: { value: '', opt: true, is: 'what the person asks, short' }, tool: { value: '', opt: true, is: 'the call, short' }, result: { value: '', opt: true, is: 'what the tool gives back, short' } }, end: 4,
    check: ({ ask, tool, result }) => ([ask, tool, result].some((one) => one.length > 22) ? 'keep ask, tool and result under 22 characters' : undefined),
    parts: (given, z) => {
      const ask = given.ask || z('明天要带伞吗', 'umbrella tomorrow?'), tool = given.tool || z('查天气("北京")', 'weather("Paris")'), result = given.result || z('小雨 12°C', 'rain, 12°C'), at = [[0, 1.55], [3.35, -0.1], [0, -1.75], [-3.35, -0.1]] as const, names = z('想：要查什么|用工具|看结果|够了吗？', 'think|use a tool|read result|enough?').split('|'), tones = ['violet', 'hot', 'green', 'blue'] as const
      return [
        p('space', 'sheet', { x: [-4.7, 4.7], y: [-4.4, 3.6] }), p('box', 'question', { x: 0, y: 3, w: 5.2, h: 0.74, text: ask, tone: 'ink', fill: true }), p('arrow', 'enter', { x: 0, y: 2.6, x2: 0, y2: 2.02, tone: 'ink' }), ...at.map(([x, y], i) => p('box', `b${i}`, { x, y, w: i % 2 ? 2.4 : 3.2, h: 0.84, square: true, text: names[i]!, tone: tones[i]!, fill: true })),
        p('arrow', 'a0', { x: 1.65, y: 1.5, x2: 3.2, y2: 0.4, tone: 'ink', bend: 0.25, show: 1 }), p('arrow', 'a1', { x: 3.2, y: -0.6, x2: 1.68, y2: -1.7, tone: 'ink', bend: 0.25, show: 2 }), p('arrow', 'a2', { x: -1.65, y: -1.7, x2: -3.1, y2: -0.6, tone: 'ink', bend: 0.25, show: 3 }), p('arrow', 'a3', { x: -3.1, y: 0.4, x2: -1.68, y2: 1.5, tone: 'ink', bend: 0.25, dash: true, show: 4 }),
        p('text', 'call', { x: 0, y: 0.35, text: tool, tone: 'hot', show: 1 }), p('text', 'back', { x: 0, y: -0.5, text: result, tone: 'green', show: 2 }), p('text', 'again', { x: -2.95, y: 1.35, side: 'left', text: z('不够', 'no'), tone: 'ink', show: 4 }), p('arrow', 'leave', { x: -3.5, y: -0.58, x2: -3.5, y2: -2.55, tone: 'green', thick: true, show: 4 }), p('box', 'answer', { x: -2.6, y: -3, w: 3.6, h: 0.74, text: z('够了，回答', 'yes: answer'), tone: 'green', fill: true, show: 4 }),
        line(0, 0, -4, z('模型自己不知道，得去查', 'the model does not know, it has to look')), line(1, 0, -4, z('它写出一行调用，由程序去执行', 'it writes a call, a program runs it')), line(2, 0, -4, z('结果又放回对话里', 'the result goes back into the chat')), line(3, 0, -4, z('看看够不够回答', 'is that enough to answer?')), line(4, 0, -4, z('不够就再转一圈，够了才回答', 'not enough: another round; enough: answer'), true),
        p('read', 'runs', { is: 1, text: z('真正执行工具的是谁', 'who really runs the tool'), options: z('模型|外面的程序', 'the model|the program around it').split('|'), show: 4, ask: true }),
      ]
    },
  }),
  material<{ near: number; far: number; margin: number }>({
    name: 'pull-push', title: ['对比学习：像的拉近，不像的推远', 'Contrastive learning: pull and push'], course: 'machine learning',
    cue: /对比学习|三元组损失|正样本|负样本|度量学习|contrastive|triplet loss|(?:positive|negative) (?:pair|sample)s?|metric learning/i,
    shows: 'an anchor with a similar point and a different one, and a ring for the margin: the loss is above 0 until the different one is far enough. Drag both distances',
    inputs: { near: num(1.8, 0, 4, ['和像的那个隔多远', 'distance to the similar one'], { step: 0.1 }), far: num(2.2, 0, 4, ['和不像的隔多远', 'distance to the other'], { step: 0.1 }), margin: num(1, 0.1, 2, ['至少要多远出来', 'margin'], { step: 0.1, opt: true }) },
    parts: ({ near, far, margin }, z) => [
      p('space', 'sheet', { x: [-4.4, 4.9], y: [-3.9, 3.3] }), p('circle', 'ring', { x: 0, y: 0, r: Math.max(0.05, near + margin), dash: true, tone: 'muted' }), p('line', 'pull', { x: 0, y: 0, x2: '-near*0.8', y2: '-near*0.6', tone: 'green', thick: true }), p('line', 'push', { x: 0, y: 0, x2: 'far*0.94', y2: 'far*0.34', tone: 'hot', thick: true }), p('dot', 'me', { x: 0, y: 0, tone: 'ink', text: z('一张猫', 'a cat') }),
      p('dot', 'alike', { x: '-near*0.8', y: '-near*0.6', tone: 'green', text: z('同一只猫', 'same cat'), side: 'below' }), p('dot', 'other', { x: 'far*0.94', y: 'far*0.34', tone: 'hot', text: z('一只狗', 'a dog'), side: 'above' }), p('text', 'say', { x: 0.2, y: -3.5, text: far >= near + margin ? z('狗已经在圈外，不用再推', 'the dog is outside the ring: nothing to do') : z('狗还在圈里：把它推出去，把猫拉近', 'the dog is inside: push it out, pull the cat in'), tone: 'ink' }),
      p('read', 'loss', { is: 'max(0, near-far+margin)', text: z('损失', 'loss'), ask: true }),
    ],
  }),
  material<{ real: number; fake: number; spread: number }>({
    name: 'gan-densities', title: ['对抗生成：假的越来越像真的', 'GAN: the fakes move towards the real ones'], course: 'machine learning',
    cue: /对抗(?:生成|网络|训练)|生成对抗|判别器|\bGANs?\b|generative adversarial|discriminator/i,
    shows: 'the real data and the generated data as two hills, and the discriminator’s answer as a curve between 0 and 1; drag the generated one onto the real one and the answer becomes one half everywhere',
    inputs: { real: num(1.5, -3, 3, ['真的在哪', 'centre of the real data'], { step: 0.1, opt: true }), fake: num(-1.5, -3, 3, ['假的在哪', 'centre of the fakes'], { step: 0.1 }), spread: num(1, 0.5, 2, ['假的有多散', 'spread of the fakes'], { step: 0.1, opt: true }) },
    parts: ({ real, fake, spread }, z) => {
      const close = Math.abs(real - fake) < 0.15 && Math.abs(spread - 1) < 0.15
      return [
        p('axes', 'plane', { x: [-5, 5], y: [0, 1.12], xLabel: z('数据长什么样', 'what the data look like') }), p('area', 'truth', { from: -5, to: 5, y: bell(real, 1), y2: '0*x', tone: 'green' }), p('curve', 'real', { y: bell(real, 1), tone: 'green', thick: true }), p('curve', 'made', { y: bell(fake, spread), tone: 'hot', thick: true }), p('curve', 'judge', { y: `(${bell(real, 1)}+0.000000001)/(${bell(real, 1)}+${bell(fake, spread)}+0.000000002)`, tone: 'violet', dash: true }),
        p('text', 'nReal', { x: real, y: 0.42, side: 'above', text: z('真的', 'real'), tone: 'green' }), p('text', 'nMade', { x: fake, y: neat(0.42 / spread), side: 'above', text: z('造出来的', 'made'), tone: 'hot' }), p('text', 'nJudge', { x: real > fake ? 2.9 : -2.9, y: 0.98, side: 'above', text: z('它说「真」的把握', 'how sure it is real'), tone: 'violet' }), p('dot', 'grab', { x: 'fake', y: 0, tone: 'hot', move: ['fake'] }),
        p('read', 'half', { is: 'e^(-(fake-real)^2/2)/(e^(-(fake-real)^2/2)+1/spread)', text: z('看到最典型的假货，它说真的把握', 'its belief at the centre of the fakes'), ask: true }), ...(close ? [p('read', 'done', { is: 1, text: z('还分得出来吗', 'can it still tell'), options: z('分得出|分不出了', 'yes|no').split('|') })] : []),
      ]
    },
  }),
  material<{ mean: number; spread: number; noise: number }>({
    name: 'vae-latent', title: ['变分自编码器：压成一团，再从里面抽一个', 'A variational autoencoder'], course: 'machine learning',
    cue: /变分自编码|自编码器|潜(?:在)?(?:空间|变量)|重参数化|\bVAE\b|auto[- ]?encoder|latent (?:space|variable)|reparameteri[sz]ation/i,
    shows: 'encoder, a bell curve of possible codes, decoder: the encoder gives a mean and a spread, one code is drawn from it with a random number, the decoder turns it back into a picture',
    inputs: { mean: num(0.8, -2, 2, ['编码器给的中心 μ', 'mean μ'], { step: 0.1 }), spread: num(0.5, 0.2, 1.5, ['编码器给的宽度 σ', 'spread σ'], { step: 0.1 }), noise: num(1.2, -2.5, 2.5, ['随机抽到的 ε', 'random ε'], { step: 0.1 }) }, end: 3,
    parts: ({ mean, spread, noise }, z) => {
      const code = mean + spread * noise, half = Math.max(3, Math.ceil(Math.max(Math.abs(mean) + 3 * spread, Math.abs(code)) + 0.2)), x = (v: number): number => neat(v / half * 2.2), high = 1.5 / Math.max(1, 0.5 / spread)
      return [
        p('space', 'sheet', { x: [-5, 5], y: [-3.4, 2.5] }), p('box', 'in', { x: -4.1, y: 0, w: 1.3, h: 1.1, square: true, text: z('图片', 'image'), tone: 'blue', fill: true }), p('arrow', 'a0', { x: -3.4, y: 0, x2: -2.55, y2: 0, tone: 'ink', text: z('编码', 'encode'), show: 1 }), p('line', 'floor', { x: -2.3, y: -0.7, x2: 2.3, y2: -0.7, tone: 'ink', show: 1 }), p('curve', 'hill', { x: `t/${half}*2.2`, y: `-0.7+${neat(high)}*e^(-(t-(${mean}))^2/(2*${spread}^2))`, t: [-half, half], tone: 'violet', thick: true, show: 1 }), p('text', 'nHill', { x: x(mean), y: neat(-0.55 + high), side: 'above', text: `μ = ${said(mean)}, σ = ${said(spread)}`, tone: 'violet', show: 1 }),
        p('line', 'pick', { x: x(code), y: -0.7, x2: x(code), y2: neat(-0.7 + high * Math.exp(-noise * noise / 2)), tone: 'hot', dash: true, show: 2 }), p('dot', 'code', { x: x(code), y: -0.7, tone: 'hot', show: 2 }), p('text', 'nCode', { x: x(code), y: -0.95, side: 'below', text: 'z = {mean+spread*noise}', tone: 'hot', show: 2, secret: true }), p('arrow', 'a1', { x: 2.55, y: 0, x2: 3.4, y2: 0, tone: 'ink', text: z('解码', 'decode'), show: 3 }), p('box', 'out', { x: 4.1, y: 0, w: 1.3, h: 1.1, square: true, text: z('新图片', 'new one'), tone: 'green', fill: true, show: 3 }),
        line(0, 0, -2.85, z('把一张图压成几个数', 'squeeze a picture into a few numbers')), line(1, 0, -2.85, z('给的不是一个点，是一团', 'not one point but a whole cloud')), line(2, 0, -2.85, z('从这团里随机抽一个：z = μ + σε', 'draw one from it: z = μ + σε')), line(3, 0, -2.85, z('换个 ε，就是另一张差不多的图', 'another ε gives a slightly different picture'), true), p('read', 'z', { is: 'mean+spread*noise', text: 'z', show: 3, ask: true }),
      ]
    },
  }),
  material<{ truth: number[]; guess: number[] }>({
    name: 'overlap-score', title: ['框得准不准：交并比', 'How well two regions overlap: IoU'], course: 'machine learning',
    cue: /交并比|图像分割|语义分割|实例分割|目标检测|\bIoU\b|\bDice\b|intersection over union|(?:image|semantic|instance) segmentation|object detection/i,
    shows: 'the true region and the predicted one on a grid of pixels: cells in both, cells only in one. Overlap divided by union',
    inputs: { truth: { value: [1, 1, 4, 4], most: 4, is: 'left, bottom, width, height in cells' }, guess: { value: [3, 2, 4, 4], most: 4, is: 'left, bottom, width, height in cells' } }, end: 2,
    check: ({ truth, guess }) => ([truth, guess].some((one) => one.length !== 4 || one.some((v) => !Number.isInteger(v) || v < 0) || one[2]! < 1 || one[3]! < 1) ? 'each region is four whole numbers: left, bottom, width, height' : Math.max(truth[0]! + truth[2]!, guess[0]! + guess[2]!) > 12 || Math.max(truth[1]! + truth[3]!, guess[1]! + guess[3]!) > 9 ? 'the grid is 12 cells wide and 9 high at most' : undefined),
    parts: ({ truth, guess }, z) => {
      const { both, either } = overlap(truth, guess), W = Math.max(8, truth[0]! + truth[2]! + 1, guess[0]! + guess[2]! + 1), H = Math.max(6, truth[1]! + truth[3]! + 1, guess[1]! + guess[3]! + 1), inside = (one: readonly number[], x: number, y: number): boolean => x >= one[0]! && x < one[0]! + one[2]! && y >= one[1]! && y < one[1]! + one[3]!
      return [
        p('space', 'sheet', { x: [-0.3, W + 0.3], y: [-1.5, H + 1] }), ...range(W).flatMap((x) => range(H).map((y) => { const t = inside(truth, x, y), g = inside(guess, x, y); return p('box', `c${x}_${y}`, { x: x + 0.5, y: y + 0.5, w: 0.96, h: 0.96, square: true, fill: t || g, tone: t && g ? 'violet' : t ? 'green' : g ? 'hot' : 'muted', ...(t && g ? { show: 1 } : {}) }) })),
        ...([['truth', truth, 'green'], ['guess', guess, 'hot']] as const).map(([id, [x, y, w, h], tone]) => p('poly', id, { points: [`${x},${y}`, `${x! + w!},${y}`, `${x! + w!},${y! + h!}`, `${x},${y! + h!}`, `${x},${y}`], open: true, tone, thick: true })), p('text', 'nT', { x: W * 0.25, y: H + 0.5, text: z('绿：真的', 'green: true'), tone: 'green' }), p('text', 'nG', { x: W * 0.72, y: H + 0.5, text: z('橙：猜的', 'orange: predicted'), tone: 'hot' }),
        line(0, W / 2, -0.95, z('一格是一个像素', 'one cell is one pixel')), line(1, W / 2, -0.95, z(`都盖住的有 ${both} 格`, `${both} cells are in both`)), line(2, W / 2, -0.95, z(`加起来一共盖住 ${either} 格：${both} ÷ ${either}`, `${either} cells are in at least one: ${both} ÷ ${either}`), true), p('read', 'iou', { is: neat(both / either), text: z('交并比', 'IoU'), show: 2, ask: true }), p('read', 'dice', { is: neat(2 * both / (truth[2]! * truth[3]! + guess[2]! * guess[3]!)), text: 'Dice', show: 2 }),
      ]
    },
  }),
  material<{ n: number; label: string }>({
    name: 'more-pictures', title: ['数据增强：一张变几张，答案不变', 'Data augmentation: one picture becomes several'], course: 'machine learning',
    cue: /数据增强|数据扩充|data augmentation|augment(?:ed|ing) (?:the )?data/i,
    shows: 'one drawn shape and its changed copies: flipped, turned, moved, cropped larger, dimmed; each keeps the same label',
    inputs: { n: num(1000, 1, 1e6, ['原来有几张', 'pictures to start with'], { step: 100 }), label: { value: '', opt: true, is: 'the label, short' } }, end: 5,
    parts: ({ n, label }, z) => {
      const how = label || z('一只鸟', 'a bird'), bird = [[-0.55, -0.1], [-0.2, 0.25], [0.15, 0.2], [0.35, 0.5], [0.55, 0.35], [0.5, 0.15], [0.75, 0.1], [0.45, 0], [0.25, -0.35], [-0.2, -0.4], [-0.75, -0.55]] as const, cx = [-3, 0, 3], turn = (x: number, y: number, a: number): [number, number] => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
      const kinds: [string, (x: number, y: number) => [number, number], object][] = [[z('原图', 'original'), (x, y) => [x, y], {}], [z('左右翻', 'flip'), (x, y) => [-x, y], {}], [z('转一点', 'turn'), (x, y) => turn(x, y, 0.45), {}], [z('挪一挪', 'move'), (x, y) => [x * 0.8 + 0.3, y * 0.8 + 0.25], {}], [z('放大', 'zoom'), (x, y) => [Math.max(-1.08, Math.min(1.08, x * 1.45)), Math.max(-0.8, Math.min(0.8, y * 1.45))], {}], [z('变暗', 'darker'), (x, y) => [x, y], { tone: 'muted' }]]
      return [
        p('space', 'sheet', { x: [-4.6, 4.6], y: [-5.6, 1.25] }), ...kinds.flatMap(([name, go, more], k) => { const x0 = cx[k % 3]!, y0 = k < 3 ? 0 : -3.05; return [p('box', `f${k}`, { x: x0, y: y0, w: 2.5, h: 1.9, square: true, tone: k ? 'muted' : 'ink', show: k }), p('poly', `b${k}`, { points: bird.map(([x, y]) => { const [a, b] = go(x, y); return `${neat(x0 + a)},${neat(y0 + b)}` }), fill: true, tone: k ? 'blue' : 'hot', ...more, show: k }), p('text', `n${k}`, { x: x0, y: y0 - 0.98, side: 'below', text: name, tone: 'ink', show: k })] }),
        ...range(6).map((k) => line(k, 0, -5.2, k === 0 ? z(`答案是「${how}」`, `the label is “${how}”`) : k === 5 ? z('看着不一样，答案都还是它', 'they look different, the label is the same') : z('还是它，答案不用改', 'still the same thing, same label'), k === 5)), p('read', 'all', { is: n * 6, text: z(`${n} 张最多变成`, `${n} become up to`), show: 5, ask: true }),
      ]
    },
  }),
]
