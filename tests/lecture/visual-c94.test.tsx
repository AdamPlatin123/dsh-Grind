// @vitest-environment jsdom
import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it} from 'vitest'
import {NMS} from '../../src/client/lecture/labs/assessments-signal.js'
import {overlap,proposals,signals} from '../../src/model/lecture/labs/assessments-signal.js'
import {setup} from './lab-examples.js'

function scene(t:number,changes:Record<string,number>={},compact=false,zh=true,counterpart?:Record<string,number>){
  const dom=document.createElement('div')
  dom.innerHTML=renderToStaticMarkup(<svg>
    <NMS uid="nms" name="nms" p={setup('nms',changes)} t={t} compact={compact} zh={zh} counterpart={counterpart}/>
  </svg>)
  const node=(id:string)=>dom.querySelector(`[data-spot="${id}"]`)!
  const text=(id:string)=>node(id).textContent!
  const rect=(id:string)=>['x','y','width','height'].map(k=>Number(node(id).getAttribute(k)))
  return {dom,text,rect}
}

it('同一辆车分开画人工标注和预测，换分数不移动车和框',()=>{
  expect(signals.nms!.art).toEqual(['computer/nms-car'])
  for(const compact of [false,true]){
    const a=scene(6,{},compact),b=scene(6,{winner:1},compact)
    const [x,y,w,h]=a.rect('truth') as [number,number,number,number]
    expect(x+w).toBeLessThan(a.rect('box0')[0]!)
    expect(a.rect('box1').slice(1)).toEqual([y,w,h])
    expect(a.rect('intersection')[2]!/w).toBeCloseTo(.75,10)
    for(const key of ['truth','box0','box1','box2'])expect(a.rect(key)).toEqual(b.rect(key))
    expect(a.text('decision')).toBe('保留 A、C')
    expect(a.text('why1')).toContain('不能再抑制 C')
    expect(b.text('decision')).toBe('保留 B')
    expect(b.text('why1')).toContain('B 抑制 C')
  }
})
it('逐帧区分待选和保留，阈值相等时 A 不抑制 B，换位置后 C 仍可被 B 抑制',()=>{
  expect(scene(1.99).text('score0')).toContain('待选')
  expect(scene(2).text('score2')).toContain('待选')
  expect(scene(6).text('score2')).toContain('保留')
  const limit=scene(6,{cut:.6})
  expect(limit.text('decision')).toBe('保留 A、B、C')
  expect(limit.text('why0')).toContain('A 不抑制 B')
  const changed=scene(6,{x:25,cut:25/55})
  expect(changed.text('why0')).toContain('刚好相等')
  expect(changed.text('why1')).toContain('B 抑制 C')
  expect(changed.text('decision')).toBe('保留 A、B')
  expect(scene(6,{x:25,cut:.45454}).text('why0')).toContain('抑制 B')
})
it('极端坐标下保留可辨局部，比较两组坐标范围和放大倍数一致',()=>{
  const far={x:-1e5,y:1e5,width:1e5,height:.001}
  const a=scene(6,far,true,false,setup('nms')),b=scene(6,{},true,false,setup('nms',far))
  for(const s of [a,b]){
    for(const rect of s.dom.querySelectorAll('rect')){
      for(const k of ['width','height'])expect(Number(rect.getAttribute(k))).toBeGreaterThanOrEqual(0)
    }
    expect(s.dom.textContent).not.toMatch(/NaN|Infinity/)
    expect(s.dom.textContent).toContain('Full')
    expect(s.dom.textContent).toContain('Detail ×')
    expect(s.rect('truth')[2]).toBeGreaterThan(60)
  }
  expect(a.rect('truth')).toEqual(b.rect('truth'))
  expect(a.rect('box0')).toEqual(b.rect('box0'))
})
it('手机局部确实放大，1 px 窄框的拖点不会遮住两边的框名',()=>{
  for(const y of [20,30,35,50,80,300]){
    const {dom}=scene(6,{y},true)
    const zoom=dom.textContent?.match(/预测 ×([.\d]+)/)
    if(zoom)expect(Number(zoom[1])).toBeGreaterThan(1)
    if(y===300)expect(zoom).toBeTruthy()
  }
  for(const x of [10,69]){
    const {dom}=scene(6,{x,width:1},true)
    const marker=dom.querySelector('[data-spot=b] circle')!
    const tags=Array.from(dom.querySelectorAll('rect')).filter(r=>r.getAttribute('rx')==='5')
    expect(tags).toHaveLength(2)
    for(const badge of tags){
      const dx=Number(badge.getAttribute('x'))+12-Number(marker.getAttribute('cx'))
      const dy=Number(badge.getAttribute('y'))+12-Number(marker.getAttribute('cy'))
      expect(Math.max(Math.abs(dx),Math.abs(dy))).toBeGreaterThan(25)
    }
  }
})

it('B 拖到车外时，C 的字母仍贴 C 的上沿，在保留与抑制两种状态下都避开 B',()=>{
  for(const compact of [false,true])for(const cut of [.5,0]){
    const s=scene(6,{x:75,cut},compact)
    const [left,top,w]=s.rect('box2') as [number,number,number,number]
    const badge=s.dom.querySelectorAll('rect[rx="5"]')[1]!
    const right=Number(badge.getAttribute('x'))+24,base=Number(badge.getAttribute('y'))+24
    expect(right).toBeCloseTo(left+w)
    expect(Math.abs(base-top)).toBeLessThan(2)
    expect(right).toBeLessThan(s.rect('box1')[0]!)
    expect(s.text('decision')).toBe(cut?'保留 A、B、C':'保留 A、B')
  }
})

it('B 先留并抑制 A 后，C 的去留取决于 B、C 的真实交并比，等号不抑制',()=>{
  const moved={x:8,winner:1}
  const row=(t:number,cut:number)=>scene(t,{...moved,cut},true).text('why1').replace(/\s+/g,' ')
  expect(row(2,.5)).toBe('IoU(B, C) 0.29032 < 0.50，C 待选。')
  expect(row(6,.5)).toBe('IoU(B, C) 0.29032 < 0.50，保留 C。')
  expect(row(6,9/31)).toContain('0.29032 = 0.29032，保留 C')
  expect(row(6,9/31+1e-7)).toContain('略小于')
  expect(row(6,9/31-1e-7)).toContain('B 抑制 C')
  expect(scene(6,{...moved,winner:0}).text('why1')).toContain('B 已出局，不能再抑制 C')
})

it('B 与 A 或 C 重合时，英文说明使用当前框对并保留严格阈值',()=>{
  const ab=scene(6,{x:10,winner:1},true,false)
  expect(ab.text('decision')).toBe('Keep B, C')
  expect(ab.text('why1').replace(/\s+/g,' ')).toBe('IoU(B, C) 0.33333 < 0.50. Keep C.')
  const bc=scene(6,{x:30,winner:1,cut:1},false,false)
  expect(bc.text('decision')).toBe('Keep B, A, C')
  expect(bc.text('why1').replace(/\s+/g,' ')).toContain('IoU(B, C) 1.00 = 1.00')
  expect(scene(6,{x:30,winner:1,cut:.99},true,false).text('why1')).toContain('B suppresses C')
})

it('小数框平移不改变包含面积，阈值与 IoU 相等时保留，紧邻两侧仍严格区分',()=>{
  const cases=[[12.2,20,.5,600],[20,25.2,.63,756],[10,11.6,.29,348],[10.12345678912345,33.2,.83,996]] as const
  for(const [x,width,cut,area] of cases){
    const p=setup('nms',{x,width,cut}),r=proposals(p,6)
    expect(r.pair).toMatchObject({w:width,intersection:area,union:1200,iou:cut})
    expect(overlap(r.boxes[1]!,r.boxes[0]!)).toEqual(r.pair)
    expect(r.kept).toContain(1)
    expect(proposals({...p,cut:cut-1e-7},6).removed).toContain(1)
    expect(proposals({...p,cut:cut+1e-7},6).kept).toContain(1)
    expect(signals.nms!.spec.sample(p,6,false).metrics[5]!.value).not.toContain('B')
    for(const zh of [true,false]){
      const s=scene(6,p,true,zh)
      expect(s.text('overlap')).toContain('=')
      expect(s.text('why0')).toContain(zh?'刚好相等':'Equal')
    }
  }
  const partial=proposals(setup('nms',{x:20.1,y:9.9,width:30,cut:89401/120599}),6)
  expect(partial.pair).toMatchObject({intersection:894.01,union:1205.99,iou:89401/120599})
  expect(partial.kept).toContain(1)
  const p=setup('nms',{x:12.2,width:20})
  expect(scene(6,{...p,cut:.4999999},true).text('overlap')).toContain('0.4999999')
  expect(scene(6,{...p,cut:.5000001},false,false).text('overlap')).toContain('0.5000001')
  expect(proposals({...p,cut:.49999999999999994},6).removed).toContain(1)
  expect(proposals({...p,width:20.000000001},6).removed).toContain(1)
  expect(proposals({...p,width:19.999999999},6).kept).toContain(1)
})
