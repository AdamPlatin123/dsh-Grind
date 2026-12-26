/**
 * 零基础搞懂大模型，第 1 节：它说话的时候，其实在做什么？给天天在用、没学过的人。
 *
 * 课型：弄懂一个道理。贯穿的一件事：给「今天下雨，出门记得带」接下一个词。新词：token（第 3 段）。
 * 图里的可能性是举例用的数，道理是真的。学完换个情形：它给一本不存在的书写出了作者和页码。
 */
import { quoted } from './types.js'
import type { Lesson } from './types.js'

const M = 'main'

export const talk: Lesson = {
  topic: '大模型说话的时候，其实在做什么',
  parts: [
    {
      title: '先换你来接',
      steps: () => [
        { say: '你问 DeepSeek 一句话，它哗啦啦回你一大段。先不管它，你来做一件小事。看这半句：今天下雨，出门记得带。', do: { type: 'scene', id: M, label: '一句话是怎么往下写的', parts: [{ id: 'sent', is: 'box', x: 34, y: 33, text: '今天下雨，出门记得带' }] } },
        { say: '后面空着一格。不用想，心里是不是已经冒出一个词了？', do: { type: 'grow', target: M, add: [{ id: 'next', is: 'box', x: 67, y: 33, text: '？', look: 'ghost' }] } },
        { say: '这句话你以前多半没见过，也没人教过你怎么接，可你就是会。记住这个感觉，整节课都在讲它。', do: { type: 'write', id: 'w1', text: '半句话 → 心里冒出**下一个词**' } },
        { say: '你会接哪个？', do: { type: 'ask', question: '今天下雨，出门记得带……**你会接哪个？**', options: ['伞', '外套', '手机', '冰淇淋'] } },
      ],
    },
    {
      title: '它也是这么接的',
      steps: (said) => [
        { say: said === '伞' ? '伞。多数人都会这么接，下雨和伞，听得太多了。' : said === null ? '那我替你接一个：伞。多数人都会这么接。' : `${quoted(said, 8)}，也接得通。不过多数人会接伞，下雨和伞，听得太多了。`, do: { type: 'grow', target: M, change: [{ id: 'sent', y: 12 }, { id: 'next', y: 12 }], add: [{ id: 'mine', is: 'box', x: 18, y: 61, text: said === null ? '先接：伞' : `你接的：${quoted(said, 5)}`, tone: 'mine' }] } },
        { say: '大模型做的，也是这一件事。它把这半句话读进去。', do: { type: 'grow', target: M, add: [{ id: 'ai', is: 'thing', thing: 'laptop', x: 52, y: 46, text: '大模型' }, { id: 'in', is: 'line', from: 'sent', to: 'ai', arrow: true, text: '读' }] } },
        { say: '读完，它给每个词都打一个数：接在后面，有多大可能。伞最高，100 次里有 72 次。', do: { type: 'bars', id: 'odds', items: [{ label: '伞', value: 72 }, { label: '手机', value: 8 }, { label: '外套', value: 7 }, { label: '别的', value: 13 }], unit: '%', label: '接在后面有多大可能（举例）' } },
        { say: '然后从里面挑一个，写上去。这回挑到的，是伞。', do: { type: 'grow', target: M, change: [{ id: 'next', text: '伞', look: 'bright' }], add: [{ id: 'out', is: 'line', from: 'ai', to: 'next', arrow: true, text: '写' }] } },
        { say: '还没完。它把刚写的伞也算进去，整句话从头再读一遍，再猜下一个。', do: { type: 'grow', target: M, change: [{ id: 'next', look: 'plain' }], add: [{ id: 'more', is: 'box', x: 84, y: 12, text: '？', look: 'ghost' }] } },
        { say: '写下来，就是一个圈。它写诗、写代码、陪你聊天，转的都是同一个圈。', do: { type: 'write', id: 'w2', text: '读一遍 → 给每个词打一个数\n→ 挑一个写上 → **再读一遍** → ……' } },
        { say: '那它回你一篇 500 个词的长文，这个圈要转几次？', do: { type: 'ask', question: '它回了你一篇 **500 个词**的长文。**这个圈转了几次？**', options: ['1 次，想好了再写', '500 次', '说不上来'] } },
      ],
      wonder: [
        { q: '这些数它是从哪学来的？', title: '数是猜出来，再改出来的', steps: [
          { say: '它读过非常多的文章。每读半句，就先猜下一个词，再看真的写的是什么。猜偏了，就把自己改一点点。', do: { type: 'scene', id: 'learn', label: '猜一次，改一点', parts: [{ id: 'g', is: 'box', x: 20, y: 30, text: '猜：手机', tone: 'mine' }, { id: 't', is: 'box', x: 78, y: 30, text: '真的是：伞' }, { id: 'l', is: 'line', from: 'g', to: 't', arrow: true, text: '往这边改一点' }] } },
          { say: '这样猜了上万亿次。第 4 节专门讲它怎么改自己。' },
        ] },
        { q: '每个词都打？一共多少个词？', title: '它有一张词表', steps: [
          { say: '它有一张固定的词表，常见的有十万个上下。每写一个词，这十万个都要打一遍数。所以跑它的机器才那么贵。', do: { type: 'write', id: 'vocab', style: 'example', text: '词表：约 **10 万**个\n写 500 个词 → 打 500 × 10 万 = **5000 万**个数' } },
        ] },
      ],
    },
    {
      title: '写一个，读一遍',
      steps: (said) => [
        { say: said === '500 次' ? '对，500 次。一个词猜一次，没有捷径。' : said === '1 次，想好了再写' ? '看着像想好了才写，其实不是。500 个词，就猜了 500 次。' : '转了 500 次。一个词猜一次，没有捷径。', do: { type: 'grow', target: M, clear: true, add: [{ id: 'a', is: 'box', x: 13, y: 26, text: '…记得带' }, { id: 'b', is: 'box', x: 32, y: 26, text: '伞', look: 'bright' }] } },
        { say: '伞，逗号，别，淋湿，了。每写一个，前面写好的全都要再读一遍。', do: { type: 'grow', target: M, change: [{ id: 'b', look: 'plain' }], add: [{ id: 'c', is: 'box', x: 45, y: 26, text: '，' }, { id: 'd', is: 'box', x: 58, y: 26, text: '别' }, { id: 'e', is: 'box', x: 72.5, y: 26, text: '淋湿' }, { id: 'f', is: 'box', x: 87.5, y: 26, text: '了' }] } },
        { say: '所以它的字是一个一个往外蹦的。那不是在装打字，是真的刚猜出来。', do: { type: 'grow', target: M, change: [{ id: 'f', look: 'bright' }], add: [{ id: 'back', is: 'line', x: 87, y: 44, x2: 13, y2: 44, arrow: true, text: '写完一个，回头全读一遍' }] } },
        { say: '它每次写出来的这一小块，有个名字，叫 token。一块常常是一两个字，标点也算一块。', do: { type: 'grow', target: M, change: [{ id: 'f', look: 'plain' }, { id: 'back', look: 'gone' }, { id: 'e', look: 'bright' }], add: [{ id: 'name', is: 'word', by: 'e', side: 'below', text: 'token', note: '它一次写出的一小块' }] } },
        { say: '还有一点很要紧：写出去的，它不会回头擦掉，只能接着往下写。开头歪了一点，后面就容易顺着歪下去。', do: { type: 'write', id: 'w3', text: '500 个 token → 猜 **500 次**\n写出去的不擦 → 后面只能**接着它**写' } },
        { say: '再想一件你可能碰到过的事。同一个问题，问它两遍，两次答案常常不一样。你猜为什么？', do: { type: 'ask', question: '同一个问题问两遍，**答案为什么常常不一样？**', options: ['它不是每次都挑最高的', '它有很多份答案，轮着给', '看它心情'] } },
      ],
      wonder: [
        { q: '它回答前先「思考」，也是这样吗？', title: '思考也是一个一个写的', steps: [
          { say: '也是。那一大段思考，也是一个 token 一个 token 写出来的，等于先打草稿。', do: { type: 'scene', id: 'draft', label: '先写草稿，再写答案', parts: [{ id: 'q', is: 'box', x: 16, y: 30, text: '你的问题' }, { id: 'd', is: 'box', x: 50, y: 30, text: '草稿', look: 'bright' }, { id: 'a', is: 'box', x: 84, y: 30, text: '答案' }, { id: 'l1', is: 'line', from: 'q', to: 'd', arrow: true }, { id: 'l2', is: 'line', from: 'd', to: 'a', arrow: true }] } },
          { say: '写答案的时候，它能把草稿也读一遍，接起来就更有根据。所以难题先思考，常常答得更准。' },
        ] },
      ],
    },
    {
      title: '它在抽签',
      steps: (said) => [
        { say: said === '它不是每次都挑最高的' ? '就是这个原因，出在挑词那一步。' : said === '看它心情' ? '它没有心情。原因在挑词那一步。' : '它没有存着答案。原因在挑词那一步。', do: { type: 'grow', target: M, clear: true, add: [{ id: 'k1', is: 'box', x: 14, y: 14, text: '伞', note: '72 张' }, { id: 'k2', is: 'box', x: 38, y: 14, text: '手机', note: '8 张' }, { id: 'k3', is: 'box', x: 62, y: 14, text: '外套', note: '7 张' }, { id: 'k4', is: 'box', x: 86, y: 14, text: '别的', note: '13 张' }] } },
        { say: '它像在抽签。100 张签里，72 张写着伞，7 张写着外套。抽中哪张，就写哪张。', do: { type: 'grow', target: M, change: [{ id: 'k1', look: 'bright' }], add: [{ id: 'r1', is: 'box', x: 14, y: 46, text: '别淋湿了' }, { id: 'l1', is: 'line', from: 'k1', to: 'r1', arrow: true, text: '这次' }] } },
        { say: '多半抽到伞，可是下一次，也可能抽到外套。前面差一个词，后面整句都跟着变了。', do: { type: 'grow', target: M, change: [{ id: 'k1', look: 'plain' }, { id: 'k3', look: 'bright' }], add: [{ id: 'r2', is: 'box', x: 62, y: 46, text: '外面有点凉' }, { id: 'l2', is: 'line', from: 'k3', to: 'r2', arrow: true, text: '下次' }] } },
        { say: '为什么不干脆次次挑最高的？也可以，那样很稳，但是写出来容易死板，来回就那几句。', do: { type: 'write', id: 'w4', text: '挑词 = **抽签**，数越大越容易抽中\n抽到的不同 → 后面跟着变 → **两个答案**' } },
        { say: '再看一个怪毛病。我刚刚随口编了一个书名，叫第七只铁锅。拿去问它，这本书是谁写的，它会怎么答？', do: { type: 'ask', question: '《第七只铁锅》，这个书名是我刚编的。\n问它：这本书是谁写的？**它会怎么答？**', options: ['说查不到这本书', '编一个作者出来', '两种都可能'] } },
      ],
      wonder: [
        { q: '我能让它别抽签吗？', title: '有个旋钮能调', steps: [
          { say: '能。很多工具里有个旋钮，叫温度。拧低，几乎次次挑最高的，稳。拧高，冷门的词也常抽到，花样多，也更容易跑偏。', do: { type: 'table', id: 'knob', rows: [['温度', '挑词', '适合'], ['低', '几乎都挑最高的', '算账、写代码'], ['高', '冷门的也常抽到', '起名字、写故事']] } },
        ] },
      ],
    },
    {
      title: '它为什么会一本正经地瞎编',
      steps: (said) => [
        { say: said === '两种都可能' ? '对，两种都可能。编出来的那一种，是这么来的。' : said === '编一个作者出来' ? '真有可能。它是这么编出来的。' : '现在有不少会这么说。可也常常真给你编一个，是这么来的。', do: { type: 'grow', target: M, clear: true, add: [{ id: 'q', is: 'box', x: 34, y: 12, text: '《第七只铁锅》作者是' }, { id: 'hole', is: 'box', x: 72, y: 12, text: '？', look: 'ghost' }] } },
        { say: '站到它那边看：半句话摆在面前，后面空一格。接什么最顺？当然是一个人名。', do: { type: 'grow', target: M, add: [{ id: 'c1', is: 'box', x: 30, y: 46, text: '一个人名', note: '接着很顺', look: 'bright' }, { id: 'c2', is: 'box', x: 72, y: 46, text: '没有这本书', note: '接着有点怪', look: 'faint' }, { id: 'l', is: 'line', from: 'c1', to: 'hole', arrow: true }] } },
        { say: '人名写上去了。有了作者，接着就写出版社，写页码，一路都很顺，越写越像真的。', do: { type: 'grow', target: M, change: [{ id: 'hole', text: '某某某', look: 'plain', tone: 'wrong' }] } },
        { say: '从头到尾，它没有去翻过一本书。它的那个数，量的是顺不顺，不是真不真。', do: { type: 'write', id: 'w5', style: 'careful', text: '它的数说的是：接上去**顺不顺**\n不是：这件事**真不真**' } },
        { say: '现在的模型专门练过说不知道，有的还会先上网查。这个毛病少多了，但是没有断根。', do: { type: 'grow', target: M, change: [{ id: 'c1', look: 'plain' }, { id: 'c2', note: '练过以后，更常选它', look: 'bright' }] } },
        { say: '换你来讲。朋友拿着它的回答说：连出版社和页码都写出来了，肯定是真的。你怎么说？', do: { type: 'ask', question: '朋友说：它连**出版社和页码**都写出来了，肯定是真的。\n你会怎么讲？' } },
      ],
    },
    {
      title: '一个圈，讲完了',
      steps: (said) => [
        { say: said === null ? '那我来讲一遍，你听听顺不顺。它先把前面的话读完。' : '你讲的，我记在板上了。我也讲一遍，你自己对一对。它先把前面的话读完。', do: { type: 'grow', target: M, clear: true, add: [...(said === null ? [] : [{ id: 'told', is: 'box' as const, x: 50, y: 59, text: `你讲的：${quoted(said, 26)}`, tone: 'mine' as const }]), { id: 's1', is: 'box', x: 14, y: 14, text: '读一遍' }] } },
        { say: '给每个词打一个数，抽一个写上，再回头从头读。页码也是这么顺出来的，所以越细的地方，越要自己去查。', do: { type: 'grow', target: M, add: [{ id: 's2', is: 'box', x: 48, y: 14, text: '每个词一个数' }, { id: 's3', is: 'box', x: 84, y: 14, text: '抽一个写上' }, { id: 's4', is: 'box', x: 48, y: 40, text: '接着往下猜' }, { id: 'l1', is: 'line', from: 's1', to: 's2', arrow: true }, { id: 'l2', is: 'line', from: 's2', to: 's3', arrow: true }, { id: 'l3', is: 'line', from: 's3', to: 's4', arrow: true }, { id: 'l4', is: 'line', from: 's4', to: 's1', arrow: true }] } },
        { say: '记住这一句就够了：它一直在猜下一个。', do: { type: 'write', id: 'sum', style: 'key', text: '# 它一直在猜下一个\n- 一次一块，写 500 块就猜 **500 次**\n- 挑词像**抽签**，所以两次不一样\n- 数说的是**顺不顺**，不是真不真' } },
        { say: '不过，有件事我跳过去了。电脑不认识字，只认识数。那它怎么知道，伞和下雨有关系，和猫没关系？下一节就讲这个。', do: { type: 'grow', target: M, change: [{ id: 's2', look: 'bright' }] } },
      ],
    },
  ],
}
