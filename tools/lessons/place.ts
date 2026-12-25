/**
 * 零基础搞懂大模型，第 2 节：它不识字，那它看见的是什么？
 *
 * 课型：弄懂一个道理。贯穿的一件事：把字放到一张地图上。新词：向量（第 4 段）。
 * 地图上的位置都按真的格子画（`at`），板上写的距离和加法对得上图。学完换个情形：苹果该放在哪。
 */
import { quoted } from './types.js'
import type { Lesson } from './types.js'

const M = 'main'
/** 地图：往右 0 到 10 格，往上 0 到 8 格。 */
const at = (right: number, up: number): { x: number; y: number } => ({ x: 10 + right * 8.2, y: 64 - up * 7 })
const spot = (right: number, up: number): string => `(${right}, ${up})`

export const place: Lesson = {
  topic: '大模型不识字，那它看见的是什么',
  parts: [
    {
      title: '电脑只认识数',
      steps: () => [
        { say: '雨、伞、猫。雨和伞有关系，雨和猫没什么关系，你一眼就看出来了。', do: { type: 'scene', id: M, label: '字住在哪里', parts: [{ id: 'rain', is: 'box', x: 50, y: 14, text: '雨' }, { id: 'cat', is: 'box', x: 22, y: 48, text: '猫' }, { id: 'umb', is: 'box', x: 78, y: 48, text: '伞' }] } },
        { say: '可是电脑里没有字，只有数。最省事的办法：排个队，一个字发一个号。', do: { type: 'grow', target: M, change: [{ id: 'rain', note: '3 号' }, { id: 'cat', note: '4 号' }, { id: 'umb', note: '870 号' }] } },
        { say: '你看出毛病了吗？照号码算，雨和猫只差 1，雨和伞差了 867。雨反倒跟猫最亲。', do: { type: 'grow', target: M, add: [{ id: 'l1', is: 'line', from: 'rain', to: 'cat', text: '差 1' }, { id: 'l2', is: 'line', from: 'rain', to: 'umb', text: '差 867' }] } },
        { say: '号码只说得出是哪个字，说不出是什么意思。这个办法不行。', do: { type: 'write', id: 'w1', text: '发号码：雨 3，猫 4，伞 870\n号码挨着 ≠ **意思挨着**' } },
        { say: '换你来想。要让电脑看得出谁跟谁有关系，这些字该怎么摆？', do: { type: 'ask', question: '要让电脑看得出**谁跟谁有关系**，这些字该怎么摆？', options: ['意思近的，放得近', '按笔画多少排', '常用的排前面'] } },
      ],
    },
    {
      title: '画一张地图',
      steps: (said) => [
        { say: `${said === '意思近的，放得近' ? '对，就这么摆。' : said === null ? '办法是这样的：' : '那还是在排队，只有先后，没有意思。换个办法：'}像画地图一样，意思近的，放得近。雨和伞放一起，猫放远一点。`, do: { type: 'grow', target: M, clear: true, change: [{ id: 'rain', ...at(2, 7), note: '天上下的' }, { id: 'umb', ...at(4, 5), note: '挡雨的' }, { id: 'cat', ...at(8, 7), note: '会抓老鼠' }] } },
        { say: '再来一个狗，放哪？当然挨着猫。', do: { type: 'grow', target: M, add: [{ id: 'dog', is: 'box', ...at(9, 5), text: '狗', note: '会看门' }] } },
        { say: '给地图画上格子。每个字，两个数就说清楚了：往右几格，往上几格。雨是右 2，上 7。', do: { type: 'grow', target: M, change: [{ id: 'rain', note: spot(2, 7), look: 'bright' }, { id: 'umb', note: spot(4, 5) }, { id: 'cat', note: spot(8, 7) }, { id: 'dog', note: spot(9, 5) }], add: [{ id: 'right', is: 'line', x: 4, y: 67, x2: 97, y2: 67, arrow: true, text: '往右' }, { id: 'up', is: 'line', x: 4, y: 67, x2: 4, y2: 3, arrow: true, text: '往上' }] } },
        { say: '这下好了，字变成了数，意思还留着。电脑不用懂什么是雨，拿尺子一量就知道，谁跟谁近。', do: { type: 'write', id: 'w2', text: '雨 (2, 7)，伞 (4, 5)，猫 (8, 7)\n雨到伞：约 2.8 格，**近**\n雨到猫：6 格，**远**' } },
        { say: '再给你一个字，雪。放在哪？', do: { type: 'ask', question: '「雪」这个字，**该放在哪？**', options: ['(1, 5)，挨着雨', '(8, 5)，挨着猫和狗', '(5, 1)，谁也不挨'] } },
      ],
      wonder: [
        { q: '为什么是两个数，不是一个？', title: '一个数不够放', steps: [
          { say: '一个数，就是排成一条线，左右只有两个邻居。雨想挨着伞，挨着雪，还想挨着云，一条线上放不下。数越多，能挨着的方向就越多。', do: { type: 'scene', id: 'more', label: '一条线，和一张地图', parts: [{ id: 'a', is: 'box', x: 22, y: 30, text: '1 个数', note: '一条线，2 个邻居' }, { id: 'b', is: 'box', x: 76, y: 30, text: '2 个数', note: '一张地图，四面都有' }, { id: 'l', is: 'line', from: 'a', to: 'b', arrow: true }] } },
        ] },
      ],
    },
    {
      title: '方向也有意思',
      steps: (said) => [
        { say: said === '(1, 5)，挨着雨' ? '对，挨着雨和伞。' : said === null ? '雪跟下雨是一家，放在雨旁边。' : '雪跟下雨是一家，放在雨旁边更合适。', do: { type: 'grow', target: M, change: [{ id: 'rain', look: 'plain' }], add: [{ id: 'snow', is: 'box', ...at(1, 5), text: '雪', note: spot(1, 5), look: 'bright' }] } },
        { say: '远近有意思，方向也有意思。换四个词看看。先放男人和女人。', do: { type: 'grow', target: M, clear: true, change: [{ id: 'right', look: 'plain' }, { id: 'up', look: 'plain' }], add: [{ id: 'man', is: 'box', ...at(2, 2), text: '男人', note: spot(2, 2) }, { id: 'woman', is: 'box', ...at(2, 6), text: '女人', note: spot(2, 6) }] } },
        { say: '从男人走到女人，往上走 4 格。', do: { type: 'grow', target: M, add: [{ id: 'g1', is: 'line', from: 'man', to: 'woman', arrow: true, thick: true }, { id: 'n1', is: 'text', x: at(2, 4).x + 8, y: at(2, 4).y, text: '上 4' }] } },
        { say: '这 4 格记下来，等会儿要用。它不是随便的 4 格，它的意思是：把男的换成女的。', do: { type: 'write', id: 'w3', text: '男人 (2, 2) → 女人 (2, 6)\n往上 4 格 = **男的换成女的**' } },
        { say: '再放一个国王，在右 7，上 2。', do: { type: 'grow', target: M, add: [{ id: 'king', is: 'box', ...at(7, 2), text: '国王', note: spot(7, 2), look: 'bright' }] } },
        { say: '从国王出发，也往上走 4 格。你猜，会走到谁那里？', do: { type: 'ask', question: '从**国王 (7, 2)** 出发，也往上走 4 格。**会走到谁那里？**', options: ['王后', '士兵', '走到空地上'] } },
      ],
    },
    {
      title: '意思，可以加减',
      steps: (said) => [
        { say: said === '王后' ? '就是王后。国王，把男的换成女的，可不就是王后。' : '走到了王后那里。国王，把男的换成女的，可不就是王后。', do: { type: 'grow', target: M, change: [{ id: 'king', look: 'plain' }], add: [{ id: 'queen', is: 'box', ...at(7, 6), text: '王后', note: spot(7, 6), look: 'bright' }, { id: 'g2', is: 'line', from: 'king', to: 'queen', arrow: true, thick: true }, { id: 'n2', is: 'text', x: at(7, 4).x + 8, y: at(7, 4).y, text: '上 4' }] } },
        { say: '早些年真有人这么算过：拿国王的数，减去男人，加上女人，落在王后旁边。意思，居然可以加减。', do: { type: 'write', id: 'w4', text: '国王 − 男人 + 女人\n(7, 2) − (2, 2) + (2, 6) = (7, 6)\n→ **王后**' } },
        { say: '这一串说位置的数，有个名字，叫向量。以后看见这两个字，就想地图上的一个点。', do: { type: 'grow', target: M, add: [{ id: 'name', is: 'word', by: 'queen', side: 'above', text: '向量', note: '一串数，说的是它在哪' }] } },
        { say: '有个地方我画简单了。真的地图，每个字不是 2 个数，是几千个数。画不出来，但是量远近、走方向，办法一模一样。', do: { type: 'write', id: 'real', style: 'careful', text: '图上：每个字 2 个数\n真的：每个字**几千个数**\n加出来的也只是**很接近**，不会一点不差' } },
        { say: '那这么多位置，是谁摆的？', do: { type: 'ask', question: '这么多字，**是谁把它们摆到这些位置上的？**', options: ['请人一个一个摆', '照着字典摆', '它自己一点点挪出来的'] } },
      ],
      wonder: [
        { q: '几千个数，每个数是什么意思？', title: '大多说不清', steps: [
          { say: '大多说不清。图上往上是男女，是我为了好懂挑的。真的那几千个数，没有人起过名字，是它自己挪出来的。现在还有人专门在研究，它们各自管什么。', do: { type: 'write', id: 'dims', style: 'example', text: '像认一张脸：\n认得出来，**说不清靠的是哪一条线**' } },
        ] },
      ],
    },
    {
      title: '它自己挪出来的',
      steps: (said) => [
        { say: `${said === '它自己一点点挪出来的' ? '对，自己挪的。' : '没有人摆，也没查字典，是它自己挪的。'}一开始全是乱放的，雨在左上角，伞在右下角。`, do: { type: 'grow', target: M, clear: true, change: [{ id: 'right', look: 'plain' }, { id: 'up', look: 'plain' }], add: [{ id: 'r', is: 'box', ...at(1, 7), text: '雨' }, { id: 'u', is: 'box', ...at(9, 1), text: '伞' }] } },
        { say: '还记得上一节吗？它在猜下一个词。读到：下雨了，记得带。它猜成了猫，真的是伞。猜错了。', do: { type: 'grow', target: M, add: [{ id: 'read', is: 'box', x: 68, y: 13, text: '下雨了，记得带…', note: '它猜：猫，真的是：伞', tone: 'wrong' }] } },
        { say: '猜错一次，就把数改一点点，让下次更容易猜对。雨和伞，就挪近了一点。', do: { type: 'grow', target: M, change: [{ id: 'read', look: 'gone' }, { id: 'u', ...at(6, 3) }], add: [{ id: 'pull', is: 'line', from: 'u', to: 'r', arrow: true, text: '近一点' }] } },
        { say: '就这样读了上万亿个词，挪了数不清多少次。该挨着的，慢慢就挨着了。', do: { type: 'grow', target: M, change: [{ id: 'pull', look: 'gone' }, { id: 'u', ...at(2, 5), look: 'bright' }] } },
        { say: '它从来没有淋过雨，也没有打过伞。它只是发现，这两个字老是一起出现。', do: { type: 'write', id: 'w5', text: '乱放 → 猜错一次，挪一点\n→ 上万亿次 → **意思近的，挨在一起**' } },
        { say: '最后一个难的，换你来想。苹果，该放在水果旁边，还是手机旁边？', do: { type: 'ask', question: '「苹果」该放在**水果**旁边，还是**手机**旁边？\n说说你怎么想的。' } },
      ],
    },
    {
      title: '一个位置，不够用',
      steps: (said) => [
        { say: said === null ? '这个确实难。放哪边，都有一半不对。' : '你说的，我记在板上了。难就难在，放哪边，都有一半不对。', do: { type: 'grow', target: M, clear: true, add: [{ id: 'ban', is: 'box', x: 16, y: 16, text: '香蕉' }, { id: 'pear', is: 'box', x: 22, y: 36, text: '梨' }, { id: 'pho', is: 'box', x: 84, y: 16, text: '手机' }, { id: 'pc', is: 'box', x: 78, y: 36, text: '电脑' }, { id: 'app', is: 'box', x: 50, y: 16, text: '苹果', look: 'ghost' }, ...(said === null ? [] : [{ id: 'told', is: 'box' as const, x: 50, y: 59, text: `你说的：${quoted(said, 26)}`, tone: 'mine' as const }])] } },
        { say: '光看这一个词，谁也说不准。它就停在中间，两边都沾一点。', do: { type: 'grow', target: M, change: [{ id: 'app', look: 'bright' }], add: [{ id: 'la', is: 'line', from: 'app', to: 'ban', text: '？' }, { id: 'lb', is: 'line', from: 'app', to: 'pho', text: '？' }] } },
        { say: '这一节记住这些就够了。', do: { type: 'write', id: 'sum', style: 'key', text: '# 字，变成地图上的一个点\n- 意思近的，**离得近**\n- 同样的方向，**同样的意思**\n- 没人摆，是它猜错了**自己挪**的' } },
        { say: '要是旁边有一句「咬了一口」，苹果就该往水果那边走。它是怎么看旁边的？下一节讲，那是大模型最厉害的一招。', do: { type: 'grow', target: M, change: [{ id: 'app', x: 38 }, { id: 'lb', look: 'gone' }, { id: 'la', look: 'gone' }], add: [{ id: 'bite', is: 'text', by: 'app', side: 'below', text: '咬了一口' }] } },
      ],
    },
  ],
}
