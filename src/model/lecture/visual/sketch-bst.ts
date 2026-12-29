import type { SceneAction, ScenePart } from '../scene.js'
import { scene, segment, tag, type Sketch } from './sketch-common.js'

export const searchTree = /二叉(?:搜索|查找|排序)树|\b(?:BST|binary search tree)\b/i

interface Node {
  key: number
  x: number
  y: number
  level: number
  left?: Node
  right?: Node
}

/** 按插入顺序走到第一个空孩子。不给重复键选边，也不擅自做平衡旋转。 */
export function insertTree(q: Sketch, raw: string): SceneAction | undefined {
  if (!searchTree.test(raw) || !/插入|建树|构建|建立|\binsert\w*|\bbuild/i.test(raw)) return
  if (/删除|查找路径|旋转|已有|原有|现有|初始值|非空|给定的|当前的|平衡|红黑|完全|相同|中序|后序|前序|层序|高度|深度|遍历|调整|再插|之后再|比较次数|路径长度|替换|倒序|降序|逆序|先排序|随机|AVL|delete|balanced|rotate|existing|remove|traversal|reverse|random/i.test(raw)) return
  const source = raw.replace(/[−]/g, '-').replace(/[$]/g, '')
  const list = /(?<![\w.+-])-?(?:0|[1-9]\d{0,2})(?:\s*(?:[，、,]|以及|和|\band\b|→|->)\s*-?(?:0|[1-9]\d{0,2})){1,6}(?!\w|\.\d)/i
  const found = source.match(list)
  if (!found || !/依次|顺序|按序|先后|逐个|逐一|插入|→|->|\binsert\w*|\bin order/i.test(source)) return
  const rest = source.replace(list, '').replace(searchTree, '')
  if (/[\d=+*<>-]|\b[A-Z]\b|[甲乙丙丁戊]|省略|等[等数]|…|根(?:[节结]点)?(?:为|是)|子树|左孩子|右孩子|不按|顺序不|未知|另一个|先.+再|descending|children|rooted at/i.test(rest)) return
  const keys = found[0].split(/\s*(?:[，、,]|以及|和|\band\b|→|->)\s*/i).map(Number)
  if (new Set(keys).size !== keys.length || keys.some(k => k < -99)) return
  const sequence = keys.join(' → ')
  const parts: ScenePart[] = [tag('order', 50, 5, sequence.length <= 26 ? sequence : (q.zh ? '按给定次序插入' : 'In input order'))]
  let root: Node | undefined
  for (const [i, key] of keys.entries()) {
    let place: Node
    if (!root) place = root = { x: 50, y: 17, key, level: 0 }
    else {
      let parent: Node = root
      while (true) {
        const side = key < parent.key ? 'left' : 'right'
        const child: Node | undefined = parent[side]
        if (child) {
          parent = child
          continue
        }
        if (parent.level >= 2) return
        const dx = (side === 'left' ? -25 : 25) / (1 << parent.level), dy = 20
        const trim = 7 / Math.hypot(dx, dy)
        place = parent[side] = { x: parent.x + dx, y: parent.y + dy, key, level: parent.level + 1 }
        parts.push(segment('edge' + i, parent.x + dx * trim, parent.y + dy * trim, place.x - dx * trim, place.y - dy * trim))
        break
      }
    }
    parts.push({ id: 'node' + i, is: 'shape', x: place.x, y: place.y, r: 7, look: i ? 'plain' : 'bright' },
      tag('key' + i, place.x, place.y, String(key)))
  }
  return scene(q, q.zh ? '二叉搜索树 · 按序插入' : 'Binary search tree · insertion', parts)
}
