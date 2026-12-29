import type { Action, DiagramAction, DiagramEdge, DiagramNode } from '../types.js'
import { insertTree, searchTree } from './sketch-bst.js'
import { calls, pushed } from './sketch-stack.js'
import { held, pointer, scene, segment, subject, tag, type Sketch } from './sketch-common.js'

const list = /链表|链式(?:存储|结构)|\blinked[ -]list\b/i
const tree = /二叉树|binary tree/i
const stack = /栈|后进先出|先进后出|\b(?:stack|lifo)\b/i
const queue = /队列|先进先出|\b(?:queue|fifo)\b/i
const concrete = /\d|(?<!\w)[b-z](?!\w)|[→⇒←\[\]]|->|序列|元素为|依次|第.+个|逐步|状态|具体|甲|乙|丙|空栈|空队列|为空|几个|倒数|\b(?:empty|values?|contents?|after|sequence|step by step|state)\b/i
const arrow = /(?:→|->|⟶|⟹)/
const token = String.raw`(?:[A-Za-z]\d{0,2}|\d{1,5}|NULL|null|nil|∅)`

/** 结点名只作标签。用自己的格子 id，避免把 0、空指针或重名数据当成结点 id。 */
export function chain(q: Sketch, labels: string[], link?: string): DiagramAction | undefined {
  if (labels.length < 2 || labels.length > 6 || labels.some(s => !s || s.length > 20)) return
  const vertical = labels.length > 2 || labels.some(s => s.length > 9)
  const nodes = labels.map((label, i) => ({ id: 'n' + i, label, row: vertical ? i : 0, col: vertical ? 0 : i }))
  const edges = nodes.slice(1).map(({ id }, i) => ({ from: nodes[i]!.id, to: id, ...(link ? { label: link } : {}) }))
  return { type: 'diagram', id: q.id, nodes, edges }
}

function namedChain(q: Sketch, text: string, linked: boolean): DiagramAction | undefined {
  if (/对吗|对不对|是否正确|判断正误|is (?:it|this) (?:right|correct)/i.test(text)) return
  const expr = new RegExp(String.raw`(?<![\w.+-])${token}(?:\s*(?:→|->|⟶|⟹)\s*${token}){1,5}(?!\w)`, 'g')
  const values = [...text.matchAll(expr)]
  let rest = text.replace(expr, '')
  if (!values.length || arrow.test(rest) || /[←↔⇄]|--/.test(rest)) return
  const sequences = values.map(m => m[0].split(arrow).map(s => s.trim()))
  if (new Set(sequences.map(items => items.join('→'))).size > 1) return
  const labels = sequences[0]!
  // 讲解中再提同一链上的起点、终点不增加节点。反向、越界或同值歧义不能沿 next 到达。
  const walk = new RegExp(String.raw`(?:从|from)\s*(${token})\s*(?:沿(?:着)?\s*next\s*(?:指针)?)?(?:找到|走到|访问到|遍历到|到达|到|to|reach)\s*(${token})(?!\w)`, 'ig')
  for (const m of rest.matchAll(walk)) {
    const from = labels.indexOf(m[1]!), to = labels.indexOf(m[2]!)
    if (from < 0 || to < from || from !== labels.lastIndexOf(m[1]!) || to !== labels.lastIndexOf(m[2]!)) return
  }
  rest = rest.replace(walk, '')
  // 声明的后继/前驱必须就是相邻节点。“可到达”与“下一跳”是不同条件。
  const adjacent = new RegExp(String.raw`(?<!\w)(${token})\s*(?:的|\.)?\s*(后继(?:[节结]点)?|前驱(?:[节结]点)?|next|prev)\s*(?:指向|是|为|等于|=|is|points to)\s*(${token})(?!\w)`, 'gi')
  let focus: [number, number] | undefined
  for (const m of rest.matchAll(adjacent)) {
    const a = labels.indexOf(m[1]!), b = labels.indexOf(m[3]!), step = /前驱|prev/i.test(m[2]!) ? -1 : 1
    if (a < 0 || b < 0 || b !== a + step || a !== labels.lastIndexOf(m[1]!) || b !== labels.lastIndexOf(m[3]!)) return
    if (/^prev$/i.test(m[2]!)) return // 单链表没有 prev 域。
    focus = step === 1 ? [a, b] : [b, a]
  }
  rest = rest.replace(adjacent, '')
  if (/\d|(?<!\w)[A-Za-z](?!\w)|后继|前驱|不是|不指向/.test(rest.replace(/\b[Aa]\s+(?=(?:(?:singly|doubly) )?linked[ -]list\b)/g, ''))) return
  if (labels.slice(0, -1).some(s => /^(?:null|nil|∅)$/i.test(s))) return
  if (labels.some((v, i) => /^[a-z]/i.test(v) && labels.indexOf(v) !== i)) return
  const action = chain(q, labels, linked ? 'next' : undefined)
  if (action && focus) {
    action.nodes[focus[0]]!.value = q.zh ? '前驱' : 'Predecessor'
    action.nodes[focus[1]]!.value = q.zh ? '后继' : 'Successor'
  }
  return action
}

function splice(q: Sketch, text: string, insert: boolean): DiagramAction | undefined {
  // 限定在已有前驱和后继的局部，不能借同一图假装覆盖首尾、空表或具体的另一个链。
  if (/先(?:改|连|修改)?前驱|头(?:部|结点|节点|指针|插)|尾(?:部|结点|节点|插)|首(?:个|节点|结点)|空(?:表|链表)|删除.*插入|插入.*删除|第.+个|反转|逆置|释放|head|tail|empty|null|reverse/i.test(text) || arrow.test(text)) return
  const between = text.match(/(?<!\w)([A-Za-z]\d?)\s*(?:和|与|、|跟|and)\s*([A-Za-z]\d?)(?!\w)(?:\s*(?:之?间))?/i)
  const middle = text.replace(between?.[0] ?? '', '').match(/(?:插入|增加|insert)\s*(?:(?:新)?[节结]点|node)?\s*([A-Za-z]\d?)\b/i)?.[1]
    ?? text.match(/(?:将|把)\s*(?:(?:新)?[节结]点)?\s*([A-Za-z]\d?)\s*插/i)?.[1]
  const unknown = text.replace(between?.[0] ?? '', '').replace(middle ? new RegExp('(?<!\\w)' + middle + '(?!\\w)') : /$^/, '')
  if (/\d|(?<!\w)[A-Za-z](?!\w)/.test(unknown) || !insert && (between || middle)) return
  const both = /双向链表|双链表|doubly.linked/i.test(text)
  if (both && (!insert || !/插入.{1,8}后|after insert/i.test(text))) return
  if (!both && !between && !/中间|后继|前驱|两[个]?节?点之间|中部|[节结]点之后|中插|middle|predecessor|successor|between/i.test(text)) return
  const prev = between?.[1] ?? (q.zh ? '前驱' : 'Previous')
  const next = between?.[2] ?? (q.zh ? '后继' : 'Next')
  const node = middle ?? (insert ? (q.zh ? '新节点' : 'New') : (q.zh ? '待删除' : 'Target'))
  if (new Set([prev, node, next]).size < 3) return
  const nodes: DiagramNode[] = [], edges: DiagramEdge[] = []
  if (both) {
    nodes.push({ id: 'p', row: 0, col: 0, label: prev, value: q.zh ? '若存在' : 'If present' },
      { id: 'x', row: 1, col: 0, label: node }, { id: 'n', row: 2, col: 0, label: next, value: q.zh ? '若存在' : 'If present' })
    return { type: 'diagram', id: q.id, nodes, edges: [
      { from: 'x', to: 'p', label: 'prev' }, { from: 'x', to: 'n', label: 'next' },
      { from: 'p', to: 'x', label: 'next' }, { from: 'n', to: 'x', label: 'prev' },
    ] }
  }
  for (const row of [0, 1]) {
    const a = 'p' + row, b = 'n' + row, x = 'x' + row
    nodes.push({ id: a, label: prev, row: 0, col: row, value: row ? (q.zh ? '之后' : 'After') : (q.zh ? '之前' : 'Before') })
    if ((row === 1) === insert) {
      nodes.push({ id: x, label: node, row: 1, col: row })
      if (insert) edges.push({ from: x, to: b, label: '① next' }, { from: a, to: x, label: '② next' })
      else edges.push({ from: a, to: x, label: 'next' }, { from: x, to: b, label: 'next' })
    } else edges.push({ from: a, to: b, label: 'next' })
    nodes.push({ id: b, label: next, row: 2, col: row })
  }
  return { type: 'diagram', id: q.id, nodes, edges }
}

function reversal(q: Sketch, text: string): DiagramAction | undefined {
  if (/递归|逐步|头指针|原地|链表头|过程|每步|尾指针|双向|局部|部分|区间|算法|反转前|头插|\b(?:head|tail|doubly|algorithm|in.place|recurs\w*|partial|steps?)\b/i.test(text)) return
  const given = arrow.test(text) ? namedChain(q, text, true) : undefined
  if (!given && (concrete.test(text.replace(/\bafter\b/ig, '')) || !/指针|指向|连接|链路|pointer|links?/i.test(text))) return
  const names = given?.nodes.map(node => node.label) ?? (q.zh ? ['相邻前项', '相邻后项'] : ['Earlier node', 'Next node'])
  if (names.length > 4 || /^(?:null|nil|∅)$/i.test(names.at(-1)!)) return
  const nodes: DiagramNode[] = [], edges: DiagramEdge[] = []
  for (const row of [0, 1]) {
    names.forEach((label, col) => {
      const id = 'r' + row + col
      nodes.push({ id, label, ...(names.length > 2 ? { row: col, col: row } : { row, col }), value: row ? (q.zh ? '反转后' : 'After') : (q.zh ? '反转前' : 'Before') })
      if (col) {
        const prior = 'r' + row + (col - 1)
        edges.push({ from: row ? id : prior, to: row ? prior : id, label: 'next' })
      }
    })
  }
  return { type: 'diagram', id: q.id, nodes, edges }
}

function linked(q: Sketch, text: string): DiagramAction | undefined {
  if (/循环|环形|环路|快慢|合并|排序|查找|遍历顺序|交点|倒数|跳表|哨兵|指针域|地址|内存|\b(?:circular|cycle|merge|sort|address|sentinel|search|memory)\b/i.test(text)) return
  if (/反转|翻转|倒转|逆序|逆置|revers\w*/i.test(text)) return reversal(q, text)
  if (/插入|删除|\b(?:insert|delete|remove)/i.test(text)) return splice(q, text, /插入|\binsert/i.test(text))
  if (/双向|双链|doubly/i.test(text)) return
  if (arrow.test(text)) return namedChain(q, text, true)
  if (concrete.test(text) || !/关系|结构|[节结]点|指针|后继|指向|next|node|pointer|link|structure/i.test(text)) return
  const head = /头指针|\bhead\b/i.test(text)
  const tail = /尾[节结]点|表尾|\b(?:tail|null)\b/i.test(text)
  if (tail && head) return
  if (tail) return chain(q, [q.zh ? '尾节点' : 'Tail', 'null'], 'next')
  if (head) return chain(q, ['head', q.zh ? '首节点' : 'First node'], q.zh ? '指向' : 'points to')
  return chain(q, q.zh ? ['当前节点', '后继节点'] : ['Current', 'Successor'], 'next')
}

function binary(q: Sketch, text: string): DiagramAction | undefined {
  if (/搜索树|查找树|平衡|满二叉|完全二叉|镜像|翻转|插入|删除|层序|深度|高度|重建|红黑|有序|线索|堆|search tree|level order|balanced|complete|height|invert|mirror/i.test(text)) return
  const triple = /(?:根(?:[节结]点)?|root)\s*(?:[是为]|is|=)?\s*([A-Za-z]\d?)\b.*?(?:左(?:孩子|子[节结]点)|left child)\s*(?:[是为]|is|=)?\s*([A-Za-z]\d?)\b.*?(?:右(?:孩子|子[节结]点)|right child)\s*(?:[是为]|is|=)?\s*([A-Za-z]\d?)\b/i.exec(text)
  if (triple && (new Set(triple.slice(1)).size < 3 || concrete.test(text.slice(triple.index + triple[0].length)))) return
  if (!triple && concrete.test(text)) return
  const sequences = [/前序|先序|pre-?order/i, /中序|in-?order/i, /后序|post-?order/i].map(r => r.test(text))
  if (sequences.filter(Boolean).length > 1 || !sequences.includes(true) && /遍历|traversal/i.test(text)) return
  if (!triple && !sequences.includes(true) && !/左|右|结构|父子|子树|left|right|child|structure/i.test(text)) return
  const n = sequences.indexOf(true)
  const order = n < 0 ? undefined : [[1, 2, 3], [2, 1, 3], [3, 1, 2]][n]
  const roles = q.zh ? ['根', '左子树', '右子树'] : ['Root', 'Left subtree', 'Right subtree']
  const nodes = roles.map((label, i) => ({
    id: 'n' + i, row: i ? 1 : 0, col: [1, 0, 2][i]!, label: triple?.[i + 1] ?? label, ...(order ? { value: String(order[i]) } : {}),
  }))
  return { type: 'diagram', id: q.id, nodes, edges: [{ from: 'n0', to: 'n1', label: q.zh ? '左' : 'L' }, { from: 'n0', to: 'n2', label: q.zh ? '右' : 'R' }] }
}

/** 只画允许操作的一端或两端，不赋初始容量、元素值或操作个数。 */
function ends(q: Sketch, text: string, lifo: boolean): Action | undefined {
  if (concrete.test(text) || /双端|循环|优先|满栈|溢出|调用栈|栈帧|内存|调度|递归|容量|指针|栈顶元素|模拟|底层|实现|deque|circular|priority|overflow|capacity|memory|pointer|implement|simulate/i.test(text)) return
  if (lifo) return scene(q, q.zh ? '栈顶同端进出' : 'Stack access at the top', [
    segment('left', 28, 16, 28, 55), segment('base', 28, 55, 72, 55, { thick: true }), segment('right', 72, 55, 72, 16),
    segment('top', 28, 36, 72, 36, { look: 'ghost' }), tag('entry', 40, 7, q.zh ? '入栈' : 'Push'), pointer('push', 40, 13, 40, 33),
    pointer('pop', 60, 33, 60, 13, { tone: 'mine' }), tag('exit', 60, 7, q.zh ? '出栈' : 'Pop'),
    tag('access', 16, 36, q.zh ? '栈顶' : 'Top'), tag('bottom', 50, 62, q.zh ? '栈底' : 'Base'), tag('rule', 50, 45, q.zh ? '后进先出' : 'LIFO'),
  ])
  return scene(q, q.zh ? '队尾入队，队头出队' : 'Queue access at opposite ends', [
    segment('top', 25, 24, 75, 24), segment('bottom', 25, 46, 75, 46),
    tag('front', 25, 17, q.zh ? '队头' : 'Front'), tag('back', 75, 17, q.zh ? '队尾' : 'Rear'),
    pointer('in', 92, 35, 69, 35), pointer('out', 31, 35, 8, 35, { tone: 'mine' }),
    tag('entry', 80, 54, q.zh ? '入队' : 'Enqueue'), tag('exit', 20, 54, q.zh ? '出队' : 'Dequeue'),
    tag('rule', 50, 35, q.zh ? '先进先出' : 'FIFO'),
  ])
}

export function structure(q: Sketch): Action | undefined {
  if (searchTree.test(q.line)) return insertTree(q, q.line)
  if (/调用栈|栈帧|call stack|stack frames?/i.test(q.line)) return calls(q, q.line)
  let text = subject(q, /链表|二叉树|栈|队列|linked.list|binary tree|\b(?:stack|queue|lifo|fifo)\b/i, /这个结构|这些节点|这个指针|后继|前驱|next\s*指针|沿(?:着)?指针|this (?:structure|pointer)|follow (?:the )?next/i)
  if (text && list.test(text)) {
    // TeX 的 A → B → C 经口读会成为「A 到 B 到 C」。单独的「从 A 到 C」不说明 A 直接连 C。
    text = text.replace(/\\(?:to|rightarrow|longrightarrow)\b/g, '→').replace(/[$]/g, '')
      .replace(/(?<![\w])([A-Za-z](?:\s+到\s+[A-Za-z]){2,5})(?!\w)/g, block => block.replaceAll('到', '→'))
  }
  if (text && list.test(text) && !arrow.test(text) && /(?:从|from)\s*[a-z0-9].*(?:到|to|reach)/i.test(text)) {
    const previous = q.context.find(s => list.test(s))
    if (previous && !held.test(previous) && arrow.test(previous)) text = previous + '。' + q.line
  }
  if (!text) return
  const options = [list, tree, stack, queue].map(test => test.test(text))
  if (options.filter(Boolean).length !== 1) return
  if (options[0]) return linked(q, text)
  if (options[1]) return binary(q, text)
  if (options[2] && /[、,，]|以及|\band\b/i.test(text) && concrete.test(text)) return pushed(q, text)
  return ends(q, text, options[2]!)
}
