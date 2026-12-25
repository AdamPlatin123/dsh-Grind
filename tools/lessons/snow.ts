/**
 * 示范课一：雪花为什么总是六个角。给完全没学过的人，「就是好奇」。讲完大约 4 分钟，加上学生自己动手，6 到 8 分钟。
 *
 * 课型：弄懂一个道理。主图：几粒水分子怎么拼成一片雪花。新词：水分子（第 2 段）。
 * 学完换个没见过的情形：橱窗里贴着八个角的雪花。
 */
import type { ScenePart } from '../../src/model/lecture/scene.js'
import type { Step } from '../../src/model/lecture/types.js'
import { quoted } from './types.js'
import type { Lesson, Said } from './types.js'

export const PHOTO = 'p6f0921d47c-960x768'
const M = 'main'
const block = (n: number, hand: number): ScenePart => ({ id: `b${n}`, is: 'block', on: `b${n - 1}`, hand })
const guessed = (said: Said): number => Number(/^\d+/.exec(said ?? '')?.[0] ?? 0)

/** 画的雪花：中间一片六边形，六只胳膊，胳膊上再分叉。 */
const arm = (id: string, y: number, y2: number, thick = true): ScenePart => ({ id, is: 'line', x: 50, y, x2: 50, y2, thick, around: 6, about: 'ice' })
const fork = (id: string, y: number, long: number, way: 1 | -1): ScenePart => ({ id, is: 'line', x: 50, y, x2: 50 + way * long * 0.866, y2: y - long * 0.5, around: 6, about: 'ice' })

export const snow: Lesson = {
  topic: '雪花为什么总是六个角',
  parts: [
    {
      title: '这个 6 是谁定的？',
      steps: () => [
        { say: '先看一片真的雪花。数一数，它有几个角？', do: { type: 'picture', id: 'photo', pick: PHOTO, label: '一片真的雪花，放大拍的' } },
        { say: '六个。再抓一片，还是六个。没人拿剪刀剪过它们，那这个 6，是谁定的？', do: { type: 'scene', id: M, label: '雪花是怎么长出来的', parts: [{ id: 'who', is: 'text', x: 33, y: 64, text: '6 是谁定的？' }, { id: 'ans', is: 'box', x: 62, y: 64, text: '？', look: 'ghost' }] } },
        { say: '雪花是水冻成的。把水一直切小，切到不能再小，剩下的就是一粒一粒的小零件。', do: { type: 'grow', target: M, add: [{ id: 'b1', is: 'block', x: 42, y: 19, hands: 3, turn: 240 }, { id: 'tip', is: 'text', by: 'b1', side: 'left', text: '一粒水' }] } },
        { say: '从正上面往下看，每一粒都伸着三只手，朝三个方向，张得一样开。', do: { type: 'grow', target: M, change: [{ id: 'b1', look: 'bright' }, { id: 'tip', text: '三只手，一样开' }] } },
        { say: '这一条先写在旁边。后面能拼出什么样子，全看这 3 只手。', do: { type: 'write', id: 'w1', text: '从正上面看，一粒水有 **3 只手**\n张得一样开' } },
        { say: '天冷结冰的时候，一粒的手，就拉住另一粒的手。', do: { type: 'grow', target: M, change: [{ id: 'b1', look: 'plain' }, { id: 'tip', look: 'gone' }], add: [block(2, 2)] } },
        { say: '水会流来流去，冰却硬硬的，就差在这儿：手拉住了，谁也跑不掉。', do: { type: 'write', id: 'w2', text: '结冰 = **手拉着手**，谁也跑不掉' } },
        { say: '就这样一粒拉一粒，绕一圈，最后拉回第一粒。要几粒才合得上？凭感觉猜就行。想试的话，点图上空着的手，自己拼。', do: { type: 'ask', question: '一粒拉一粒，绕一圈拉回第一粒，**一共要几粒？**', options: ['4 粒', '5 粒', '6 粒', '8 粒'] } },
      ],
      wonder: [
        { q: '水真的有手吗？', title: '「手」是什么', steps: [
          { say: '没有真的手。每一粒水，有的地方带一点正电，有的地方带一点负电。', do: { type: 'scene', id: 'pull', label: '两粒水互相吸住', parts: [{ id: 'a', is: 'block', x: 42, y: 34, hands: 3, turn: 0 }, { id: 'b', is: 'block', on: 'a', hand: 1 }] } },
          { say: '正的那头会吸住别人负的那头，像两块小磁铁。我把这个「吸得住」画成了拉手。', do: { type: 'grow', target: 'pull', add: [{ id: 'pulls', is: 'text', x: 50, y: 22, text: '一正一负，互相吸住' }], change: [{ id: 'a', look: 'bright' }] } },
        ] },
        { q: '一粒有多小？', title: '小到什么程度', steps: [
          { say: '一滴水里的小零件，要是分给全世界八十亿人，每个人能分到大约两千亿粒。', do: { type: 'scene', id: 'drop', label: '一滴水里有多少粒', parts: [{ id: 'd', is: 'thing', thing: 'drop', x: 24, y: 34, text: '一滴水' }, { id: 'p', is: 'thing', thing: 'people', x: 74, y: 34, text: '80 亿人', note: '每人约 2000 亿粒' }, { id: 'l', is: 'line', from: 'd', to: 'p', arrow: true, text: '分给' }] } },
        ] },
      ],
    },
    {
      title: '真的拼一次',
      steps: (said) => {
        const n = guessed(said)
        const lead = said === null ? '那我来拼，你帮我数。' : n ? `你猜 ${n} 粒。到底是不是，拼一次就知道。` : '记下来了。到底要几粒，拼一次就知道。'
        const half = n === 4 ? '第 3 粒，第 4 粒。4 粒的时候，口子还很大。再放第 5 粒，还是没碰上。' : n === 5 ? '第 3 粒，第 4 粒，第 5 粒。5 粒都放好了，可是头和尾没碰上，还差一口。' : '第 3 粒，第 4 粒，第 5 粒。还差一口，没合上。'
        const shut = n === 8 ? '放上第 6 粒，合上了。第 7 粒、第 8 粒，已经没地方站了。' : n === 6 ? '放上第 6 粒，合上了。跟你猜的一样。' : '放上第 6 粒，合上了。'
        return [
          { say: lead, do: { type: 'grow', target: M, add: [{ id: 'mine', is: 'box', x: 19, y: 7, text: said === null ? '一起数' : n ? `你猜：${n} 粒` : `你说：${quoted(said, 5)}`, tone: 'mine' }] } },
          { say: half, do: { type: 'grow', target: M, add: [block(3, 3), block(4, 3), block(5, 3)] } },
          { say: shut, do: { type: 'grow', target: M, add: [block(6, 3)] } },
          { say: '你看，没有人规定过 6。是 6 粒才合得上。', do: { type: 'grow', target: M, change: [{ id: 'ans', text: '6 粒才合得上', look: 'bright', x: 66 }, { id: 'who', x: 31 }] } },
          { say: '为什么偏偏是 6？手就张这么开，每拉上一粒，都拐同样大的弯，60 度。拐 6 次，刚好转满一圈，碰到自己的头。', do: { type: 'write', id: 'w3', text: '每拉一粒，拐 60°\n6 × 60° = 360°，**正好一圈**' } },
          { say: '这种一粒一粒的小零件，有个名字，叫水分子。', do: { type: 'grow', target: M, add: [{ id: 'name', is: 'word', by: 'b2', side: 'right', text: '水分子', note: '最小的一粒水' }] } },
          { say: '有件事先说清楚。真的冰是一层叠一层的，每个水分子还有第 4 只手，拉着上一层或者下一层。我们是从正上面往下看，所以它看着是平的。', do: { type: 'write', id: 'flat', style: 'careful', text: '水分子其实有 **4 只手**\n第 4 只拉着上一层或下一层，从正上方看不见' } },
          { say: '再看这个圈的外面，还有六只手空着，它们会接着拉新的水分子。一直拉下去，整片会长成什么样子？', do: { type: 'ask', question: '外面还有 6 只手空着，会接着拉新的。一直长下去，**整片是什么形状？**', options: ['越长越圆', '还是六边形', '乱成一团，没有形状'] } },
        ]
      },
      wonder: [
        { q: '为什么不能是 5 粒？', title: '5 粒为什么合不上', steps: [
          { say: '手张多开，是水分子自己长定的，每一粒都一样。放 5 粒，就差这一口。', do: { type: 'scene', id: 'five', label: '5 粒差一口', parts: [{ id: 'p1', is: 'block', x: 50, y: 18, hands: 3 }, { id: 'p2', is: 'block', on: 'p1', hand: 2 }, { id: 'p3', is: 'block', on: 'p2', hand: 3 }, { id: 'p4', is: 'block', on: 'p3', hand: 3 }, { id: 'p5', is: 'block', on: 'p4', hand: 3 }] } },
          { say: '想用 5 粒合上，得把每一只手都掰歪一点。水结成冰的时候，不这么排。' },
        ] },
        { q: '冰块怎么不是六角形？', title: '冰块为什么看不出六角', steps: [
          { say: '冰块里面，水分子也是六粒一圈排的。只是它冻在格子里，好多小冰粒挤在一起长，谁都伸不开。', do: { type: 'scene', id: 'cube', label: '冰块和雪花', parts: [{ id: 'i', is: 'thing', thing: 'ice', x: 25, y: 34, text: '冰块', note: '挤在格子里长' }, { id: 'c', is: 'thing', thing: 'cloud', x: 75, y: 34, text: '雪花', note: '飘在空中长' }] } },
          { say: '雪花是飘在半空里长的，四周没东西挡，才长得出自己的样子。', do: { type: 'grow', target: 'cube', change: [{ id: 'i', look: 'faint' }] } },
        ] },
      ],
    },
    {
      title: '一圈，变成一大片',
      steps: (said) => [
        { say: said === null ? '那我们接着往外拼。每一只空着的手，都拉上一粒新的。' : `你选的是「${quoted(said, 14)}」。看着，每一只空着的手，都拉上一粒新的。`, do: { type: 'grow', target: M, change: ['mine', 'who', 'ans', 'name'].map((id) => ({ id, look: 'gone' as const })), spread: 1 } },
        { say: '再来一轮。看，周围又多出了六个圈，每个圈还是六粒。', do: { type: 'grow', target: M, spread: 1 } },
        { say: '接着来。画面快装不下了，我们往后退一点。', do: { type: 'grow', target: M, spread: 2 } },
        { say: '把外边描一描，还是个六边形。', do: { type: 'grow', target: M, add: [{ id: 'edge', is: 'shape', sides: 6, look: 'ghost' }] } },
        { say: '为什么不会变圆？因为每一粒的拼法都一样，六个方向一起长，谁也不比谁快。', do: { type: 'write', id: 'w4', text: '每一粒，拼法都一样\n→ 6 个方向，长得一样快\n→ 再大，还是**六边形**' } },
        { say: '让它再长大十万倍。水分子小得看不见了，剩下一片六边形的小冰片。每片雪花，一开始都是这样。', do: { type: 'grow', target: M, clear: true, add: [{ id: 'ice', is: 'shape', x: 50, y: 35, r: 14, sides: 6 }, { id: 'size', is: 'text', by: 'ice', side: 'below', text: '刚长出来的小冰片' }] } },
        { say: '小冰片在云里飘。空气里有看不见的水，从四面八方飘过来，碰到它就粘上去。', do: { type: 'grow', target: M, add: [{ id: 'air1', is: 'line', x: 81, y: 35, x2: 70, y2: 35, arrow: true, around: 12, about: 'ice' }, { id: 'air', is: 'text', x: 86, y: 62, text: '空气里的水' }] } },
        { say: '你觉得，这片小冰片身上，哪里最先抢到水？', do: { type: 'ask', question: '水从四面八方飘过来，**哪里最先抢到？**', options: ['六个尖角', '每条边的中间', '哪里都一样'] } },
      ],
      wonder: [
        { q: '边为什么是直的？', title: '边是怎么变直的', steps: [
          { say: '边上要是缺了一块，缺口里的水分子，就有好几只手一起拉新来的，拉得最牢。', do: { type: 'scene', id: 'gap', label: '边上的缺口', parts: [{ id: 'base', is: 'box', x: 50, y: 48, text: '已经长好的冰，这一排是平的' }, { id: 'g1', is: 'box', x: 24, y: 28, text: '长高了' }, { id: 'g2', is: 'box', x: 76, y: 28, text: '长高了' }, { id: 'hole', is: 'box', x: 50, y: 28, text: '缺口', look: 'ghost' }] } },
          { say: '所以缺口总是最先被补上。补着补着，边就平了。', do: { type: 'grow', target: 'gap', change: [{ id: 'hole', text: '先补上', look: 'bright', tone: 'right' }] } },
        ] },
        { q: '一片雪花要长多久？', title: '长多久', steps: [
          { say: '大概半个小时。它一边往下飘，一边长，落到你手上才停。', do: { type: 'timeline', id: 'time', events: [{ when: '一开始', what: '云里的一粒小冰片' }, { when: '约半小时', what: '边飘边长，长出胳膊' }, { when: '落地', what: '你看见的那一片' }] } },
        ] },
      ],
    },
    {
      title: '尖角先抢到',
      steps: (said) => [
        { say: said === '六个尖角' ? '对，是尖角。它们伸在最外面，水飘过来，先碰到它们。' : said === null ? '是尖角。它们伸在最外面，水飘过来，先碰到它们。' : '很多人第一眼都这么想。你看图：尖角伸在最外面，水飘过来，得先从它们旁边过。所以先抢到的是尖角。', do: { type: 'grow', target: M, change: [{ id: 'air1', look: 'gone' }, { id: 'air', look: 'gone' }, { id: 'size', look: 'gone' }], add: [{ id: 'hit', is: 'line', x: 50, y: 7, x2: 50, y2: 19, arrow: true, around: 6, about: 'ice', look: 'bright' }] } },
        { say: '抢到的水多，长得就快。尖角先冒出来一小截。', do: { type: 'grow', target: M, change: [{ id: 'hit', look: 'gone' }], add: [arm('a1', 21, 15)] } },
        { say: '冒出来的这一截，伸得比谁都远。下一批水飘过来，又是它先碰到。', do: { type: 'grow', target: M, add: [arm('a2', 15, 3)] } },
        { say: '把这个圈写下来看看。伸得远，抢得多；抢得多，长得快；长得快，又伸得更远。越转越厉害，边上就追不上了。', do: { type: 'write', id: 'w5', text: '伸得远 → 抢到的水多 → 长得快\n→ 伸得**更远** → 抢得**更多** → ……' } },
        { say: '胳膊自己也有尖角。同样的事再来一遍，就分出了小叉。', do: { type: 'grow', target: M, add: [fork('f1', 14, 8, 1), fork('f2', 14, 8, -1), fork('f3', 8, 5.5, 1), fork('f4', 8, 5.5, -1)] } },
        { say: '六个尖角，长成六只胳膊。这就是你一开始看见的那一片。', do: { type: 'picture', id: 'again', pick: PHOTO, label: '回头再看这一片' } },
        { say: '最后换你来说。商店的橱窗上，贴着一片八个角的雪花。朋友问你，这有什么不对吗？你怎么讲？', do: { type: 'ask', question: '橱窗上贴着一片**八个角**的雪花。朋友问：这有什么不对吗？\n你会怎么讲？' } },
      ],
      wonder: [
        { q: '六只胳膊为什么长得差不多？', title: '六只胳膊为什么像', steps: [
          { say: '因为它们长在同一片上，一起飘过同样冷、同样湿的地方。遇到的一样，长出来的就差不多。', do: { type: 'grow', target: M, add: [{ id: 'same', is: 'text', x: 84, y: 64, text: '一起飘，一样长' }] } },
        ] },
        { q: '为什么没有两片一样的？', title: '每一片都不一样', steps: [
          { say: '每片雪花飘过的路不一样。冷一点、热一点，湿一点、干一点，胳膊长得就不一样。', do: { type: 'table', id: 'paths', rows: [['飘过的地方', '长出来的样子'], ['又冷又湿', '胳膊细，分叉多'], ['水比较少', '一片简单的六边形']] } },
          { say: '路没有两条完全一样的，雪花就很难有两片一样的。可是不管怎么长，都是六个方向。' },
        ] },
      ],
    },
    {
      title: '把空着的答案填上',
      steps: (said): Step[] => [
        { say: '回到最开始的问题：这个 6，是谁定的？', do: { type: 'grow', target: M, add: [{ id: 'who2', is: 'text', x: 15, y: 5, text: '6 是谁定的？' }] } },
        said === null
          ? { say: '我来讲一遍，你听听顺不顺。' }
          : { say: '你刚才是这么讲的，我记在板上了。我也讲一遍，你自己对一对，看看少了哪一句。', do: { type: 'write', id: 'told', text: `**你讲的**\n${quoted(said, 90)}` } },
        { say: '没有谁规定过 6。水分子的三只手张得一样开，六粒才合得上一圈。照着往外长，还是六个方向。', do: { type: 'write', id: 'sum', style: 'key', text: '# 6 是水分子自己拼出来的\n- 三只手张得一样开，**6 粒**才合得上一圈\n- 一圈一圈往外长，还是 **6 个方向**\n- 尖角先抢到水，长成 **6 只胳膊**' } },
        { say: '所以八个角的雪花，看一眼就知道，是画出来的。', do: { type: 'mark', target: 'sum', snippet: '6 个方向', style: 'circle' } },
        { say: '也会碰到长歪的、摔碎的，还有十二个角的。十二个角的，是两片叠在一起长的。', do: { type: 'grow', target: M, add: [{ id: 'second', is: 'line', x: 34, y: 7.3, x2: 66, y2: 62.7, around: 6, about: 'ice', look: 'ghost' }] } },
        { say: '下次下雪，伸出袖子接一片，数数看。' },
      ],
    },
  ],
}
