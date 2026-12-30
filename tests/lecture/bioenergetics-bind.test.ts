import { describe, expect, it } from 'vitest'
import { bind } from '../../src/model/lecture/visual/bind-bioenergetics.js'
import { examples } from '../../tools/lessons/labs/bioenergetics.js'
describe('题面只给出糖酵解条件时的上板参数',()=>{
  it.each([
    [1,examples.glycolysis!.setup![0]], [1,examples.glycolysis!.setup![1]],
    [1,'一分子葡萄糖经糖酵解，净得几个 ATP？'],
    [2,'两个游离的葡萄糖分子经糖酵解，投入 4 个 ATP 后能生成几个？'],
    [2,'糖酵解，２ 个葡萄糖分子到丙酮酸，算出 4 个丙酮酸。'],
    [3,'How much net ATP is made in glycolysis from three molecules of free glucose?'],
    [2,'2 glucose molecules, not counting glycolytic NADH as ATP.'],
    [1,'Glycolysis from a glucose molecule produces how much ATP?'],
  ] as const)('%i 就是输入量 · %s',(value,text)=>{
    expect(bind('glycolysis',text)).toEqual({status:'ready',params:[{key:'glucose',value}]})
  })
  it.each(['糖酵解中 2 个 ATP 的消耗在哪？','葡萄糖怎么变成 2 个丙酮酸？','Glycolysis makes 4 ATP.',
    '糖酵解，图上显示 2 个葡萄糖','糖酵解能生成一个葡萄糖吗？'])('没有输入个数 · %s',text=>{
      expect(bind('glycolysis',text)).toMatchObject({status:'partial',params:[]})
  })
  it.each(['1 个葡萄糖再换为 2 个葡萄糖','1 或 2 个葡萄糖','1–3 个葡萄糖','-1 个葡萄糖',
    '1.5 molecules of glucose','two or three glucose molecules','四个葡萄糖','1 个葡萄糖 6-磷酸进入糖酵解',
    '2 glucose-6-phosphate molecules','1 mol of glucose','糖酵解分解 2 克葡萄糖','默认一个葡萄糖','at least two glucose molecules',
  ])('不擅自选一组条件 · %s',text=>{
      expect(bind('glycolysis',text)).toMatchObject({status:'conflict',params:[]})
  })
  it('不接管其他问题',()=>{
    expect(bind('glycolysis','两个 ATP')).toMatchObject({status:'none'})
    expect(bind('unknown','1 个葡萄糖')).toMatchObject({status:'none'})
  })
})
