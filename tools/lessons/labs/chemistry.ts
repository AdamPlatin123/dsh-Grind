import type { Example,Pair } from './cases.js'
export const subject:Pair=['化学','Chemistry']
export const examples:Record<string,Example>={
  balancing:{p:{hydrogen:1,oxygen:1,water:1},lecture:[
    ['把每个氢原子放进右边的空位。都放进去了，但左边还留着 1 个氧。','Fit the hydrogen atoms into the slots. They fit, but one oxygen remains on the left.','arrive','ok'],
    ['先把右边的水改成 2 个。氧够了，却还缺 2 个氢原子。','Make two waters. Oxygen now matches, but two hydrogen atoms are missing.','end','h',{water:2}],
    ['再把左边的氢分子改成 2 个。两边各有 4 个氢原子和 2 个氧原子。','Use two hydrogen molecules. Both sides now have four hydrogen atoms and two oxygen atoms.','end','ok',{hydrogen:2}],
  ]},
  vsepr:{lecture:[
    ['看水分子，氧连着 2 个氢。空间里的夹角约为 104.5°。','Oxygen is bonded to two hydrogen atoms. Their angle in space is about 104.5°.','start','angle'],
    ['转到侧面，投影变了。真实的键角并没有缩小。','The side view changes the projected angle. The actual bond angle stays fixed.','side','angle'],
    ['点对比，换成同样有 3 个原子的二氧化碳。','Compare with carbon dioxide, another three-atom molecule.','end','angle'],
  ]},
  equilibrium:{
    setup:['定温定容，A 和 B 可以互相转化，原本已经平衡。','A and B start in equilibrium at constant temperature and volume.'],
    ask:['刚加完 A 的一瞬间，在竖线上标出 B 的浓度。','Mark B at the instant A is added.'],
    lecture:[
      ['先跳高的只有 A。B 还是每升 0.6 摩尔。','Only A jumps. B still measures 0.6 mol/L.',undefined,'concB'],
      ['A 增多，正向反应更快。B 的浓度逐渐升到 0.78 mol/L。','A increases the forward rate. B rises gradually to 0.78 mol/L.','half','concB'],
      ['两边速率重新接近相等。B 接近 0.96 mol/L，反应还在两个方向发生。','Rates approach equality again. B approaches 0.96 mol/L while both reactions continue.','late','concB'],
    ]},
}

examples.titration={lecture:[
  ['两边浓度相同。25 mL 的酸，要加到 25 mL 的碱才刚好。先停在差 1% 的地方。','At equal concentrations we need 25 mL of base for 25 mL of acid. Stop 1% short.','before','ph'],
  ['补上最后 0.25 mL，正好到当量点。这道强酸强碱题在 25 °C 时，pH 是 7。','Add the last 0.25 mL. This strong acid and strong base reach pH 7 at 25 °C.','eq','ph'],
  ['再加 0.25 mL。只走了一点，曲线上升了一大截。','Add another 0.25 mL. A tiny step on the horizontal axis gives a large rise.','after','ph'],
]}
examples.firstorder={
  setup:['A 变成 B。A 的初始浓度是 1 mol/L，半衰期是 2 s。','A changes to B. Start with 1 mol/L of A and a 2 s half-life.'],
  ask:['到 4 s 时，A 还剩多少？把点放在竖线上。','How much A remains at 4 s? Mark the vertical line.'],
  lecture:[
    ['第一次减半剩 0.5 mol/L。第二次再把这 0.5 减半，剩 0.25 mol/L。','The first interval leaves 0.5 mol/L. Halve that and 0.25 mol/L remains.',undefined,'left'],
    ['再过 2 s，减少的量又变小，曲线也更平了。','Two seconds later the drop is smaller and the curve is flatter.',6,'left'],
  ],
}
