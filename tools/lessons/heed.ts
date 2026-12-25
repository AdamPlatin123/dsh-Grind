/**
 * 零基础搞懂大模型，第 3 节：它怎么听懂前后文？（注意力）
 *
 * 课型：弄懂一个道理。贯穿的一件事：「苹果」这个词，被前面的词拉到吃的那边，或者手机那边。新词：注意力（第 3 段）。
 * 位置和分数是举例用的，但是乘和加都是真算的（`mix`），板上的式子对得上图。只看前面的词，跟真模型一样。
 */
import { quoted } from './types.js'
import type { Lesson } from './types.js'

const M = 'main'
/** 一条线：0 是吃的那头，10 是手机电脑那头。 */
const on = (value: number): number => 14 + value * 7.3
/** 每个词：在哪，分到百分之几。最后一个是它自己。 */
type Look = readonly (readonly [place: number, share: number])[]
const BITE: Look = [[5, 10], [0, 40], [0, 30], [5, 20]]
const BUY: Look = [[5, 10], [10, 60], [5, 10], [5, 20]]
const mix = (look: Look): number => look.reduce((sum, [where, share]) => sum + where * share, 0) / 100
const sum = (look: Look): string => `${look.map(([where, share]) => `${where}×${share}%`).join(' + ')}\n= **${mix(look)}**`

const line = { id: 'axis', is: 'line' as const, x: on(0) - 6, y: 40, x2: on(10) + 6, y2: 40 }
const ends = [
  { id: 'eat', is: 'box' as const, x: on(0), y: 55, text: '吃的', note: '在 0' },
  { id: 'mid', is: 'box' as const, x: on(5), y: 55, text: '没偏向', note: '在 5' },
  { id: 'tech', is: 'box' as const, x: on(10), y: 55, text: '手机', note: '在 10' },
]

export const heed: Lesson = {
  topic: '大模型怎么听懂前后文',
  parts: [
    {
      title: '同一个词，两个意思',
      steps: () => [
        { say: '看这两句话。我咬了一口苹果。新买的手机是苹果。', do: { type: 'scene', id: M, label: '苹果被旁边的词拉来拉去', parts: [{ id: 's1', is: 'box', x: 24, y: 10, text: '我咬了一口苹果' }, { id: 's2', is: 'box', x: 76, y: 10, text: '新买的手机是苹果' }] } },
        { say: '两个苹果，你一点没犹豫，就分清了。一个能吃，一个能打电话。', do: { type: 'grow', target: M, change: [{ id: 's1', note: '能吃的', look: 'bright' }, { id: 's2', note: '能打电话的', look: 'bright' }] } },
        { say: '可是上一节说过，每个词在地图上只有一个位置。苹果就停在正中间，两边都沾一点。', do: { type: 'grow', target: M, change: [{ id: 's1', look: 'plain' }, { id: 's2', look: 'plain' }], add: [line, { id: 'app', is: 'box', x: on(5), y: 29, text: '苹果', look: 'bright' }, ...ends] } },
        { say: '所以查地图是不够的。位置只有一个，意思有两个。', do: { type: 'write', id: 'w1', text: '苹果：位置 1 个，意思 **2 个**\n光查地图，分不清' } },
        { say: '那你刚才是怎么分清的？第一句里，是哪个词帮了你？', do: { type: 'ask', question: '「我咬了一口苹果」，**是哪个词告诉你，这个苹果能吃？**', options: ['我', '咬了', '一口'] } },
      ],
    },
    {
      title: '回头看一眼',
      steps: (said) => [
        { say: said === '我' ? '光有一个我，还猜不出来。帮忙最多的是咬了，还有一口。' : said === null ? '是咬了，还有一口。' : `${quoted(said, 6)}，对。咬了和一口，都在说这是吃的。`, do: { type: 'grow', target: M, clear: true, change: [{ id: 'app', x: 50, y: 50, look: 'plain' }], add: [{ id: 't1', is: 'box', x: 16, y: 14, text: '我' }, { id: 't2', is: 'box', x: 50, y: 14, text: '咬了' }, { id: 't3', is: 'box', x: 84, y: 14, text: '一口' }] } },
        { say: '大模型也这么干。苹果要弄清自己是谁，就回头，把前面每个词都看一眼。', do: { type: 'grow', target: M, change: [{ id: 'app', look: 'bright' }], add: [{ id: 'e1', is: 'line', from: 'app', to: 't1', arrow: true }, { id: 'e2', is: 'line', from: 'app', to: 't2', arrow: true }, { id: 'e3', is: 'line', from: 'app', to: 't3', arrow: true }] } },
        { say: '看一眼还不够，要分个轻重。它手里有 100 分，谁有用，就多分给谁。咬了 40，一口 30，我只有 10，剩下 20 留给自己。', do: { type: 'grow', target: M, change: [{ id: 'e1', text: '10' }, { id: 'e2', look: 'gone' }, { id: 'e3', look: 'gone' }, { id: 'app', note: '自己留 20' }, { id: 't2', look: 'bright' }, { id: 't3', look: 'bright' }], add: [{ id: 'e4', is: 'line', from: 'app', to: 't2', arrow: true, thick: true, text: '40' }, { id: 'e5', is: 'line', from: 'app', to: 't3', arrow: true, thick: true, text: '30' }] } },
        { say: '加起来正好 100。这几个数是我举的例子，真的数，是它自己当场算的。', do: { type: 'write', id: 'w2', text: '苹果手里 100 分，分给谁？\n我 10，咬了 **40**，一口 **30**，自己 20' } },
        { say: '分得多，就多听它的。听完这一圈，苹果会往哪边挪？', do: { type: 'ask', question: '咬了和一口，分到了最多。**苹果会往哪边挪？**', options: ['往吃的那边', '往手机那边', '原地不动'] } },
      ],
      wonder: [
        { q: '这些分数是怎么算出来的？', title: '两张条子，对一对', steps: [
          { say: '每个词都带着两张条子。一张写着我在找什么，一张写着我是什么。苹果在找：有没有跟吃、跟手机有关的。咬了那张写着：我跟吃有关。对得上，分就高。', do: { type: 'scene', id: 'tags', label: '对得上，分就高', parts: [{ id: 'a', is: 'box', x: 22, y: 30, text: '苹果在找', note: '有跟吃有关的吗？' }, { id: 'b', is: 'box', x: 78, y: 30, text: '咬了是', note: '跟吃有关', look: 'bright' }, { id: 'l', is: 'line', from: 'a', to: 'b', arrow: true, text: '对上了' }] } },
          { say: '条子上写的也不是字，是一串数。对不对得上，就是把两串数乘起来，看大不大。' },
        ] },
        { q: '后面的词，它看不看？', title: '后面的还没写出来', steps: [
          { say: '它写字的时候，后面的还没有呢，所以只能回头看。这也是为什么，你把要紧的话先说，它接得更稳。', do: { type: 'write', id: 'ahead', style: 'example', text: '前面的：**能看**\n后面的：**还没写出来**' } },
        ] },
      ],
    },
    {
      title: '被旁边的词，拉过去了',
      steps: (said) => [
        { say: `${said === '往吃的那边' ? '对，往吃的那边。' : '会往吃的那边挪。'}挪多少，算得出来。把词都放回那条线：吃的在 0，手机在 10，没偏向的在 5。`, do: { type: 'grow', target: M, clear: true, change: [{ id: 'app', x: on(5), y: 26, note: '在 5', look: 'plain' }], add: [line, ...ends] } },
        { say: '咬了、一口，都在 0 那头，分到 70 分，使劲往那边拉。', do: { type: 'grow', target: M, add: [{ id: 'tug', is: 'line', x: on(4), y: 26, x2: on(1.2), y2: 26, arrow: true, thick: true, text: '70 分' }] } },
        { say: '苹果就从 5，挪到了 1.5。', do: { type: 'grow', target: M, change: [{ id: 'tug', look: 'gone' }, { id: 'app', x: on(mix(BITE)), note: `在 ${mix(BITE)}`, look: 'bright' }] } },
        { say: '算给你看。每个词，用它的位置，乘它分到的分，再全加起来。我在 5，咬了在 0，一口在 0，自己在 5。', do: { type: 'write', id: 'w3', text: `我、咬了、一口、自己：\n${sum(BITE)}` } },
        { say: '回头看每个词，自己决定多听谁的，再混到一起。这一招有个名字，叫注意力。', do: { type: 'grow', target: M, add: [{ id: 'name', is: 'word', by: 'app', side: 'right', text: '注意力', note: '自己分：多听谁，少听谁' }] } },
        { say: '换第二句。新买的，手机，是，苹果。这回手机一个词，就分到了 60 分。苹果会挪到哪？', do: { type: 'ask', question: '「新买的手机是苹果」，手机分到 **60 分**。\n**苹果会挪到哪？**', options: ['还是 1.5 附近', '停在 5', '8 附近'] } },
      ],
      wonder: [
        { q: '谁也没用，怎么办？', title: '那就多留给自己', steps: [
          { say: '那它就把分多留给自己，基本不动。100 分总要分完，但是可以分给自己。', do: { type: 'write', id: 'self', style: 'example', text: '自己留 90，别人一共 10\n→ 几乎**不挪**' } },
        ] },
      ],
    },
    {
      title: '换一句，就跑到另一头',
      steps: (said) => [
        { say: said === '8 附近' ? '对，跑到了 8，手机那一头。' : '它跑到了 8，手机那一头。', do: { type: 'grow', target: M, change: [{ id: 'name', look: 'gone' }, { id: 'app', x: on(mix(BUY)), note: `在 ${mix(BUY)}` }] } },
        { say: '一样的算法，一个字没改，只是旁边的词换了。', do: { type: 'write', id: 'w4', text: `新买的、手机、是、自己：\n${sum(BUY)}\n旁边换了 → **位置跟着换**` } },
        { say: '把两个苹果摆在一起看。地图上查出来是同一个，读完前面的话，就成了两个。', do: { type: 'grow', target: M, add: [{ id: 'app2', is: 'box', x: on(mix(BITE)), y: 26, text: '苹果', note: `在 ${mix(BITE)}`, look: 'bright' }, { id: 'n1', is: 'text', by: 'app2', side: 'above', text: '我咬了一口' }, { id: 'n2', is: 'text', by: 'app', side: 'above', text: '新买的手机' }] } },
        { say: '它就是这样听懂前后文的。再来一句，考考你自己：猫没跳上桌子，因为它太高了。它，说的是谁？', do: { type: 'ask', question: '「猫没跳上桌子，因为**它**太高了。」\n**「它」是谁？**', options: ['猫', '桌子', '说不上来'] } },
      ],
    },
    {
      title: '一层一层，看几十遍',
      steps: (said) => [
        { say: `${said === '桌子' ? '是桌子。' : '太高了，说的是桌子。'}可你是读到太高了，才知道的。大模型也一样，读到太高了，回头一看，桌子分得最多。`, do: { type: 'grow', target: M, clear: true, add: [{ id: 'c1', is: 'box', x: 16, y: 14, text: '猫' }, { id: 'c2', is: 'box', x: 50, y: 14, text: '桌子', look: 'bright' }, { id: 'c3', is: 'box', x: 84, y: 14, text: '它' }, { id: 'why', is: 'box', x: 50, y: 50, text: '太高了' }, { id: 'f1', is: 'line', from: 'why', to: 'c1', arrow: true, text: '5' }, { id: 'f2', is: 'line', from: 'why', to: 'c2', arrow: true, thick: true, text: '50' }, { id: 'f3', is: 'line', from: 'why', to: 'c3', arrow: true, text: '25' }] } },
        { say: '只改两个字，太高了，换成太累了。你看，分马上跑到了猫那里。', do: { type: 'grow', target: M, change: [{ id: 'why', text: '太累了' }, { id: 'c1', look: 'bright' }, { id: 'c2', look: 'plain' }, { id: 'f1', look: 'gone' }, { id: 'f2', look: 'gone' }], add: [{ id: 'f4', is: 'line', from: 'why', to: 'c1', arrow: true, thick: true, text: '50' }, { id: 'f5', is: 'line', from: 'why', to: 'c2', arrow: true, text: '5' }] } },
        { say: '没有人给它写过规矩，说高配桌子，累配猫。该多看谁，是它读了太多句子，自己练出来的。', do: { type: 'write', id: 'w5', text: '太高了 → 多看**桌子**\n太累了 → 多看**猫**\n没人教规矩，是**练出来**的' } },
        { say: '真的句子，看一遍不够。看完一遍，每个词都挪一点，挪完了再看一遍。一遍叫一层，DeepSeek-V3 有 61 层。', do: { type: 'grow', target: M, clear: true, add: [{ id: 'y1', is: 'box', x: 34, y: 61, text: '第 1 层' }, { id: 'y2', is: 'box', x: 34, y: 45, text: '第 2 层' }, { id: 'y3', is: 'text', x: 34, y: 30, text: '……' }, { id: 'y4', is: 'box', x: 34, y: 14, text: '第 61 层', look: 'bright' }, { id: 'u1', is: 'line', from: 'y1', to: 'y2', arrow: true }, { id: 'u2', is: 'line', from: 'y2', to: 'y3', arrow: true }, { id: 'u3', is: 'line', from: 'y3', to: 'y4', arrow: true }, { id: 'h1', is: 'text', x: 72, y: 61, text: '先弄清词跟词' }, { id: 'h4', is: 'text', x: 72, y: 14, text: '最后弄清整段话' }] } },
        { say: '最后换你来讲。它不知道苹果是什么味道，也没用过手机。那它是怎么分清两个苹果的？', do: { type: 'ask', question: '它没吃过苹果，也没用过手机。\n**它是怎么分清两个苹果的？**用你自己的话讲。' } },
      ],
      wonder: [
        { q: '看几十遍，不慢吗？', title: '所以要显卡', steps: [
          { say: '慢，所以才要显卡。看一遍，就是一大堆乘法和加法，每个都很简单。显卡能同时算成千上万个，一眨眼就算完一层。', do: { type: 'scene', id: 'gpu', label: '同时算很多个', parts: [{ id: 'a', is: 'box', x: 24, y: 30, text: '一个一个算', look: 'faint' }, { id: 'b', is: 'box', x: 76, y: 30, text: '几千个一起算', look: 'bright' }, { id: 'l', is: 'line', from: 'a', to: 'b', arrow: true, text: '换成显卡' }] } },
        ] },
      ],
    },
    {
      title: '三节课，连成一台机器',
      steps: (said) => [
        { say: said === null ? '那我来讲。它靠的是旁边的词。现在把三节课接起来，你就看见一整台机器了。半句话进来。' : '你讲的，我记在板上了。现在把三节课接起来，你就看见一整台机器了。半句话进来。', do: { type: 'grow', target: M, clear: true, add: [...(said === null ? [] : [{ id: 'told', is: 'box' as const, x: 50, y: 59.5, text: `你讲的：${quoted(said, 26)}`, tone: 'mine' as const }]), { id: 'm1', is: 'box', x: 13, y: 12, text: '半句话' }] } },
        { say: '每个词，先变成地图上的一个点。再回头看，挪一挪，来 61 遍。', do: { type: 'grow', target: M, add: [{ id: 'm2', is: 'box', x: 45, y: 12, text: '变成位置', note: '第 2 节' }, { id: 'm3', is: 'box', x: 83, y: 12, text: '回头看，挪一挪', note: '第 3 节，61 层' }, { id: 'n1', is: 'line', from: 'm1', to: 'm2', arrow: true }, { id: 'n2', is: 'line', from: 'm2', to: 'm3', arrow: true }] } },
        { say: '最后给每个词打一个数，抽一个写上。写完，回到开头，再来一圈。', do: { type: 'grow', target: M, add: [{ id: 'm4', is: 'box', x: 80, y: 41, text: '每个词一个数', note: '第 1 节' }, { id: 'm5', is: 'box', x: 34, y: 41, text: '抽一个写上', note: '第 1 节' }, { id: 'n3', is: 'line', from: 'm3', to: 'm4', arrow: true }, { id: 'n4', is: 'line', from: 'm4', to: 'm5', arrow: true }, { id: 'n5', is: 'line', from: 'm5', to: 'm1', arrow: true }] } },
        { say: '你每次按下发送，里面转的就是这个。', do: { type: 'write', id: 'sum', style: 'key', text: '# 它靠旁边的词，弄懂一个词\n- 每个词都**回头看**前面的\n- 有用的**多听**，没用的少听\n- 听完**挪一挪**，几十层，一层比一层懂' } },
        { say: '还剩一个大问题。该多看谁，每个词放在哪，这些数最早全是乱的。那么多数，是怎么一点点调对的？第 4 节讲。', do: { type: 'grow', target: M, change: [{ id: 'm2', look: 'bright' }, { id: 'm3', look: 'bright' }] } },
      ],
    },
  ],
}
