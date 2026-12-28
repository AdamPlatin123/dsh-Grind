import { describe, expect, it } from 'vitest'
import { matches, omittedModel, selectModels } from '../../src/model/lecture/physics/choose.js'
import { experimentsFor } from '../../src/host/lecture/physics.js'
import type { LectureView } from '../../src/model/lecture/types.js'
import type { PlanLesson } from '../../src/model/course/types.js'
import { planned } from '../course-flow.js'
import { titles } from './lab-inputs.js'

const createdAt='2026-12-27T00:00:00.000Z'
const lecture:LectureView['lecture']={v:1,locale:'zh',sessionId:'demo',topic:'从这一节开始',createdAt}
const lesson:PlanLesson={id:'u1',kind:'lesson',title:lecture.topic,points:[],minutes:15,day:1,goal:'自己试一遍'}

describe('短标题、课程和本段提问',()=>{
  it('短课题单独能用，放进单元和提问也能用；误配保持为空',()=>{
    for(const [text,expected] of Object.entries(titles)){
      const want=expected?[expected]:[]
      expect(matches(text),text).toEqual(want)
      const question=/[a-z]/i.test(text)?'Can you explain '+text+' to me?':'请讲讲'+text+'是怎么回事？'
      expect(matches(question),question).toEqual(want)
      const hint=experimentsFor(undefined,{...lesson,unit:'第 2 单元 · '+text})
      if(expected) expect(hint,text).toContain(expected+' (')
      else expect(hint,text).toBe('')
    }
  })

  it('同一个词要看学科，不能把整门课的其他题目一起给导师',()=>{
    for(const [term,yes,no,id] of [
      ['复数','数学','英语语法','complex'],['杠杆','初中物理','企业财务','lever'],
      ['四季','地理','小提琴音乐','seasons'],['动量','力学','机器学习','collision'],
      ['温度采样','大语言模型 LLM','心理学','temperature'],['需求变动','微观经济学','需求管理','market'],
      ['注意力','神经网络','心理学','attention'],['需求弹性','经济学','软件开发','elasticity'],
      ['压力和深度','静水压','工作心理','pressure'],
    ] as const){
      expect(selectModels([term],[yes]),term).toEqual([id])
      expect(selectModels([term],[no]),term).toEqual([])
    }
    expect(experimentsFor(undefined,{...lesson,title:'写作方法'},'四季')).toBe('')
    expect(experimentsFor(undefined,{...lesson,title:'弱酸滴定',unit:'滴定'})).toBe('')
    expect(experimentsFor(undefined,{...lesson,title:'用户需求变动',unit:'市场需求变动'})).toBe('')
    expect(experimentsFor(undefined,{...lesson,title:'背单词 derivative',unit:'导数'})).toBe('')
    expect(omittedModel('复数',[{say:'看这里。'},{say:'换个例子。'}],'',['英语'])).toBeUndefined()
    expect(experimentsFor(undefined,{...lesson,kind:'test',title:'复数'})).toBe('')
    expect(experimentsFor(undefined,{...lesson,unit:'机器学习',title:'调温度'})).toContain('temperature (')
    expect(experimentsFor(undefined,{...lesson,unit:'英语',title:'复数'})).toBe('')
    expect(experimentsFor(undefined,{...lesson,ask:'链表怎么插入一个节点？'})).toContain('linked (')
  })

  it('走课程入口时，真正拼给导师的提示只带正要讲的课',async()=>{
    const ctx=await planned()
    const prompt=async()=>(await ctx.sees(ctx.a)).text
    await ctx.post('/lesson',{lessonId:'l1'})
    expect(await prompt()).not.toContain('secant (')
    await ctx.post('/lesson',{lessonId:'l2'})
    expect((await prompt()).split('secant (')).toHaveLength(2)
    await ctx.post('/lesson',{lessonId:'l1'})
    expect(await prompt()).not.toContain('secant (')
  })

  it('插话在前，当前段落在课名之前，排除作废段落和题目原文',()=>{
    const view:LectureView={
      lecture:{...lecture,topic:'浮力与声波',question:'私有题干：先说滴定',cursor:{segmentId:'s',step:0}},
      segments:[{v:1,sessionId:'demo',kind:'lesson',id:'s',seq:1,title:'酸碱滴定与半衰期',createdAt,steps:[{say:'看右边。'}]}],
    }
    const hints=experimentsFor(view)
    expect(hints).not.toContain('私有题干')
    expect(hints.indexOf('titration (')).toBeGreaterThan(0)
    expect(hints.indexOf('firstorder (')).toBeGreaterThan(hints.indexOf('titration ('))
    expect(hints.match(/^\w+ \(/gm)).toHaveLength(3)
    expect(matches('摩擦力','定积分','麦哲伦','斜面')).toEqual(['force','riemann','voyage'])
    expect(experimentsFor({...view,segments:[{...view.segments[0]!,dropped:true}]})).not.toContain('firstorder (')
    expect(omittedModel('斜面上的摩擦力',[{say:'看看这张图。'},{say:'沿斜面下滑。'}],'')).toBe('incline')
  })

  it('设问可以只补条件。先按句子相关性，再按本句中出现的顺序',()=>{
    expect(selectModels(['换成弱酸呢','酸碱滴定'],['化学'])).toEqual([])
    expect(selectModels(['滴定'],['化学'],'弱酸和弱碱')).toEqual([])
    expect(selectModels(['用盐酸和氢氧化钠','滴定'],['化学'])).toEqual(['titration'])
    expect(selectModels(['化学方程式'],['化学'],'氧化还原')).toEqual([])
    expect(selectModels(['温度采样'],['AI'],'情绪记录')).toEqual([])
    expect(selectModels(['注意力'],['AI'],'人脑怎样处理信息')).toEqual([])
    expect(matches('递归、导数、滴定和学习率','动量')).toEqual(['recursion','secant','titration'])
    expect(matches('三角函数、导数、递归和链表')).toEqual(['sine','secant','recursion'])
    expect(matches('三角函数','导数','定积分')).toEqual(['sine','secant','riemann'])
    expect(matches('水的沸腾')).toEqual(['phase'])
    expect(matches('生成模型中的温度')).toEqual(['temperature'])
  })

  it('能讲这个题目，不代表能拿另一个函数、算法或反应替它演',()=>{
    for (const [topic,allowed,other,id] of [
      ['导数','求 x² 在 1 处的导数','求 x³ 的导数','secant'],
      ['derivative','derivative of x^2','derivative of sin(x)','secant'],
      ['定积分','求 x^{2} 的定积分','三角函数的定积分','riemann'],
      ['泰勒公式','cos x 的泰勒公式','用泰勒公式展开 e^x','taylor'],
      ['递归','阶乘的递归','递归求斐波那契数列','recursion'],
      ['recursion','factorial recursion','quicksort recursion','recursion'],
      ['注意力机制','注意力机制怎么算','多头注意力机制','attention'],
      ['滴定','盐酸和氢氧化钠滴定','醋酸滴定','titration'],
      ['配平','配平 H₂ + O₂ → H₂O','配平 Mg + O₂ → MgO','balancing'],
    ] as const){
      expect(matches(allowed),allowed).toEqual([id])
      // 带具体算法的递归课优先用该算法的实验，不能拿阶乘代替。
      const wanted=other==='quicksort recursion'?['partition']:[]
      expect(matches(other),other).toEqual(wanted)
      expect(selectModels([other,topic]),other).toEqual(wanted)
    }
    expect(selectModels(['换成固体呢','液体压强'])).toEqual([])
    expect(selectModels(['换成双向的呢','链表'])).toEqual([])
    expect(selectModels(['换成 sin x 呢','导数'])).toEqual([])
    expect(omittedModel('导数',[{say:'看 y=x³。'},{say:'现在求它的斜率。'}],'')).toBeUndefined()
    expect(matches('价格从 10 涨到 20 元，需求量怎么变？')).toEqual(['market'])
    expect(matches('软件工程的需求量变动')).toEqual([])
  })

  it('题目已超出模型假设时不硬套同名示范',()=>{
    for(const q of ['背单词 derivative','外汇杠杆交易','英语名词复数','重复数据','动滑轮','滑轮组','滚动摩擦力',
      '理想气体压强的单位是什么','固体压强','求不定积分','三阶偏导数','期货和金融衍生品 financial derivatives',
      '反转链表','反转一个链表','删除一个链表节点','链表怎么删节点','delete a node from a linked list',
      '复数除法','复数相加','配平甲烷燃烧的化学方程式','压强和天气有什么关系','杠杆在银行业的应用',
      'attention mechanism in psychology','用户需求量的变动','derivatives trading','双向链表','递归查询','朴素贝叶斯分类','四季酒店','维瓦尔第的四季','药物半衰期','麦哲伦星云',
      '软件需求变动管理','弱酸滴定','非匀速圆周运动','角动量','attention deficit','the momentum of a story']){
      const want=q.includes('理想气体')?['gas']:[]
      expect(matches(q),q).toEqual(want)
    }
  })
})
