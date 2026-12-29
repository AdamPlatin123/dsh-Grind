import type {Example} from './cases.js'

export const subject:[string,string]=['数据结构与算法','Data structures and algorithms']
export const examples:Record<string,Example>={
  ufundo:{
    setup:['并查集起初有三组，0–1、2–3、4–5。先记快照，再依次合并 1 和 3、3 和 1。每次真正接上两棵树才入栈。',
      'Start with pairs 0–1, 2–3 and 4–5. Save a checkpoint. Join 1 to 3, then 3 to 1. Push a record only when two trees become one.'],
    ask:['第二次尝试结束、还没回滚，栈里有几条记录？','How many entries are on the stack after both attempts, before rollback?'],
    lecture:[
      ['沿箭头看，1 直接到 0，3 经 2 也到 0。同一个根，不动指针。两次尝试只留下 1 条记录。',
        'Follow the arrows. Node 1 reaches 0 directly and 3 goes through 2 to 0. Same root, no new link. Only one entry remains.','second','height'],
      ['退到第一次合并前。先压入三个数，子根 2、父根 0 和父根原来的大小 2。这一行还没改树。',
        'Rewind. Save child root 2, parent root 0 and its old size 2. The push alone has not changed the forest.','push','height'],
      ['现在才接上 2 到 0 的箭头。方框是根，根 0 的大小从 2 变成 4。',
        'Now link 2 to 0. Squares are roots. The size of root 0 grows from 2 to 4.','first','size'],
      ['回滚到栈高 0。弹一次，2 恢复为根，0 的大小退回 2。1 和 3 又分开了。',
        'Roll back to height zero. One pop makes 2 a root again and restores the size of 0 to 2. Nodes 1 and 3 are apart.','end','sets'],
      ['只把第二次的终点改成 5。它的根是 4，这次得再接一棵树，栈高变成 2。',
        'Change the second endpoint to 5. Its root is 4, so another tree joins and the stack reaches height 2.','second','height',{target:5}],
      ['把快照移到第一次合并后，记住栈高 1。现在只撤销 4 到 0 的连接。原先的 1 和 3 还在一起。',
        'Save just after the first union at height 1. Undo only the link from 4 to 0. Nodes 1 and 3 stay connected.','end','connected',{keep:1}],
    ],
  },
}
