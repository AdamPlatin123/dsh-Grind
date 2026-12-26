// 学习者带着一篇论文来时，假导师怎么做：先读完，问它站在什么上面，照这个人的情况排课；剪下图来讲明白，用小数字算一遍，再看论文的表。
// 故意犯两个错，看插件退不退回：排的课超出说好的时间、照论文的小标题起名；剪一张论文里没有的图。
const tool = (name, args) => ({ kind: 'tool', name, args })
const lesson = (title, en, ask, pages, points, minutes) => ({ kind: 'lesson', title, en, ask, goal: `能用自己的话说清${title}`, points, minutes, day: 1, pages })
const plan = (book, wrong) => ({ note: '训练用的设置和前人的做法这次不讲：弄懂它是怎么做到的，用不上。', lessons: [
  lesson('注意力机制', 'Attention', '读到「它」的时候，怎么知道说的是谁？', { book, from: 1, to: 2 }, ['查询、键、值（query、key、value）：每个词的三串数', '打分再分份：分数怎么变成比例'], 30),
  lesson(wrong ? 'Results' : '长文上的对照实验', 'Controlled comparison', '凭什么说它更好？', { book, from: 2, to: 3 }, ['对照组：参数一样多的旧做法', '差距随长度变大'], wrong ? 60 : 25),
] })
const part = (figure) => ({
  kind: 'lesson', title: '一个词怎么回头看别的词', covers: [1],
  card: { want: '读到「它」，马上知道说的是谁', stuck: '一个词一个词往下传，传到后面早就混了；让它直接回头看', because: '比一比谁和我要找的最像，像得多就多拿一点', words: [], try: '「苹果发布了新手机，它卖得很好」里，「它」会看向哪个词？' },
  wonder: ['为什么要三串数，两串不行吗？', '句子很长的时候会怎样？'],
  notes: { words: [{ word: '注意力', en: 'attention', def: '让一个词直接和所有词比一比，按像的程度把它们的内容拿过来。' }], learned: ['能说清查询、键、值各管什么'] },
  steps: [
    { say: '先看一句话。这里的「它」，说的是谁？', do: { type: 'write', id: 'case', text: '小猫没有跳上桌子，因为**它**太累了' } },
    { say: '要是一个词一个词往后传，传到「它」，前面早就混在一起了。', do: { type: 'write', id: 'stuck', text: '- 旧做法：一个词一个词往后传\n- 句子一长，前面的就淡了' } },
    { say: '这篇论文的办法，画在图 1 里。', do: { type: 'clip', id: 'fig', part: figure } },
    { say: '整张图只说一件事：每个词拿着自己要找的，去和别的词比。', do: { type: 'mark', target: 'fig', snippet: 'The first two are compared', style: 'highlight' } },
    { say: '三个方块，就是每个词的三串数。', do: { type: 'write', id: 'three', text: '- **查询（query）**：我在找什么\n- **键（key）**：我是什么\n- **值（value）**：找到我，就拿走这个' } },
    { say: '写成式子，就是论文里的这一条。', do: { type: 'clip', id: 'formula', part: 'e1' } },
    { say: '用小数字算一遍。这几个数是我编的，不是论文里的。', do: { type: 'write', id: 'small', text: '「它」和小猫比：$2 \\times 3 = 6$\n「它」和桌子比：$2 \\times 1 = 2$\n变成比例：小猫约 **98%**，桌子约 **2%**' } },
    { say: '所以「它」把小猫的意思，拿走了绝大部分。', do: { type: 'write', id: 'so', style: 'key', text: '像得越多，拿得越多：这就是**注意力（attention）**' } },
  ],
})
const RESULTS = {
  kind: 'lesson', title: '它真的更好吗', covers: [2], last: true,
  notes: { words: [{ word: '对照', en: 'baseline', def: '拿来比的旧做法。条件一样，比出来的差距才算数。' }], learned: ['能说出它在哪里更好、在哪里差不多'], careful: ['论文没有试过两千词以上的文章。'] },
  steps: [
    { say: '先猜一猜：文章很长的时候，它比旧做法多答对多少？', do: { type: 'write', id: 'guess', text: '旧做法：长文章答对 **62%**\n它：？' } },
    { say: '看论文的表。它答对了 74.3%。', do: { type: 'clip', id: 'table', part: 't1' } },
    { say: '看这一行。短文章上，两边其实差不多。', do: { type: 'mark', target: 'table', snippet: 'Comparison step', style: 'circle' } },
    { say: '所以能信的是这一句。更长的文章，论文没有试过。', do: { type: 'write', id: 'fair', style: 'key', text: '文章越长，差得越多；短的几乎一样' } },
  ],
}
const answer = (seq) => ({ kind: 'answer', title: '这一块说的是比一比', steps: [
  { say: '你圈的这里，是在说两串数怎么比。', do: { type: 'write', id: `why${seq}`, text: '比的是：**我要找的** 和 **你是什么**' } },
  { say: '论文的图注里也写着，比完了才决定拿多少。', do: { type: 'mark', target: 'fig', snippet: 'how much of the third', style: 'underline' } },
] })

/** 这一步该做什么；不是读论文的课就没有。`results`：这一轮工具都回了什么。 */
export function decidePaper({ said, state, results, next, open, seq }) {
  const book = /^- (b[0-9a-f]{10}) .*\(a research paper, (\d+) sheets\)/m.exec(state)?.[1]
  if (!book) return undefined
  const read = results.some((text) => text.includes('--- sheet'))
  if (said.startsWith('我打断一下') || said.startsWith('我在白板上圈')) return results.some((text) => text.includes('"ok":true')) ? { kind: 'text', text: '好了，回到白板上看吧。' } : tool('whiteboard_teach', { ...answer(seq), lesson: open })
  if (/Then call course_ask once/.test(next)) return read ? tool('course_ask', { questions: [
    { question: '把一句话里的每个词写成一串数字，这件事你见过吗？', options: ['没见过', '听说过词向量（word embedding）', '自己用过'] },
    { question: '几个分数变成加起来等于 1 的比例（softmax），你会算吗？', options: ['不会', '看得懂，不熟', '会'] },
  ] }) : tool('book_read', { book, from: 1 })
  if (/course_plan now/.test(next)) return tool('course_plan', plan(book, results.length === 0))
  // 学习者还没打开的那一节，第一段也照样先读、先写好
  const early = results.some((text) => text.includes('"ok":true') && text.includes('"part"')) ? undefined : /prepare lesson (l\d+) before/.exec(next)?.[1]
  if (early || /Call whiteboard_teach (again )?now/.test(next)) {
    if (!read) return tool('book_read', { book, from: 1, look: true })
    const second = /- s1 \[lesson\]/.test(state) || results.some((text) => text.includes('"ok":true') && text.includes('"part"'))
    return tool('whiteboard_teach', { ...(second ? RESULTS : part(results.length > 1 ? 'f1' : 'f3')), lesson: early ?? open })
  }
  return undefined
}
