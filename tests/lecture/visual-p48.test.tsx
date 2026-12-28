// @vitest-environment jsdom
import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it} from 'vitest'
import {views} from '../../src/client/lecture/labs/quantized.js'
import {orbitalShape,samples} from '../../src/model/lecture/labs/quantized.js'
import {setup} from './lab-examples.js'

const Scene=views.hydrogen!
function frame(state:number,radius:number,options:{t?:number;seed?:number;compact?:boolean;zh?:boolean;other?:number}={}){
  const {t=8,seed=28,compact=false,zh=true,other}=options
  const p=setup('hydrogen',{state,radius,seed})
  const box=document.createElement('div')
  box.innerHTML=renderToStaticMarkup(<svg>
    <Scene name="hydrogen" p={p} t={t} zh={zh} uid="p48" compact={compact}
      counterpart={other===undefined?undefined:{...p,state:other}}/>
  </svg>)
  const spot=(id:string)=>box.querySelector(`[data-spot="${id}"]`)
  return {p,box,spot}
}

it('P48 按三维距离分球内外，另数投影圈内的球外点。回拨时只取同一批点的前缀',()=>{
  for(const seed of [28,29])for(const t of [.4,4,8]){
    const {spot,p}=frame(0,1,{t,seed})
    const dots=samples(p).slice(0,t*80)
    const n=dots.filter(d=>Math.hypot(d.x,d.y,d.z)<=1).length
    const projected=dots.filter(d=>Math.hypot(d.x,d.z)<=1).length
    expect(spot('sample')!.textContent).toContain(n+' / '+dots.length)
    expect(spot('projection')!.textContent).toContain(`${projected} 点，${projected-n} 个空心点在球外`)
    expect(spot('theory')!.textContent).toContain('32.33%')
    if(seed===28&&t===8){
      expect([n,projected]).toEqual([203,311])
      const key=spot('projection')!.querySelector('circle')!
      const rings=spot('cloud')!.querySelector('path[stroke="'+key.getAttribute('stroke')+'"]')!
      expect(rings.getAttribute('d')!.match(/M/g)).toHaveLength(projected-n)
      expect(rings.nextElementSibling!.getAttribute('d')).toBe(rings.getAttribute('d'))
      expect(rings.nextElementSibling!.getAttribute('stroke')).toBe(key.getAttribute('fill'))
    }
  }
})

it('P48 零半径无阴影，尚未采样时没有虚构的比例',()=>{
  for(const state of [0,1,2]){
    const {spot}=frame(state,0,{compact:true})
    expect(spot('area')).toBeNull()
    expect(spot('sample')!.textContent).toBe('0 / 640')
    expect(spot('theory')!.textContent).toContain('0%')
    const empty=frame(state,1,{t:0,zh:false})
    expect(empty.spot('sample')!.textContent).toContain('No samples')
    expect(empty.box.textContent).not.toContain('0 / 0')
    expect(empty.spot('area')).not.toBeNull()
  }
})

it('P48 阴影沿曲线到所选半径，按图轴换算的面积与球内理论概率一致',()=>{
  for(const state of [0,1,2])for(const compact of [true,false])for(const radius of [1,2,3.45]){
    const {spot}=frame(state,radius,{compact})
    const points=spot('area')!.querySelector('polygon')!.getAttribute('points')!.split(' ')
    const pin=spot('r')!.querySelector('circle')!
    expect(points.at(-2)).toBe(pin.getAttribute('cx')+','+pin.getAttribute('cy'))
    const coords=points.map(p=>p.split(',').map(Number) as [number,number])
    const [x0,y0]=coords[0]!,[x1,y1]=coords.at(-1)!
    expect(y1).toBe(y0)
    const sx=(x1-x0)/radius
    const [x,y]=coords[Math.floor(coords.length/2)]!
    const sy=(y0-y)/orbitalShape(state,(x-x0)/sx).radial
    let area=0
    for(let i=1;i<coords.length;i++){
      const [a,b]=coords[i-1]!,[c,d]=coords[i]!
      area+=(c-a)*(y0-(b+d)/2)
    }
    expect(area/(sx*sy)).toBeCloseTo(orbitalShape(state,radius).inside,4)
  }
})

it('P48 对比共用半径刻度，2s 的球面节点与 2p z 的节面各自保留',()=>{
  const pair=[0,1,2].map(state=>frame(state,2,{compact:true,other:state?0:1}))
  const x=pair.map(({spot})=>spot('r')!.querySelector('circle')!.getAttribute('cx'))
  const rim=pair.map(({spot})=>spot('cloud')!.querySelector('circle')!.getAttribute('r'))
  expect(new Set(x).size).toBe(1)
  expect(new Set(rim).size).toBe(1)
  expect(pair[0]!.spot('node')).toBeNull()
  expect(pair[1]!.spot('node')!.getAttribute('data-name')).toContain('2 a₀')
  expect(pair[2]!.spot('node')!.getAttribute('data-name')).toContain('z = 0')
  expect(pair[1]!.spot('shell')!.getAttribute('data-name')).toContain(' 0 / a₀')
})

it('P48 不把小概率舍入成零，也不把有限半径内的近似结果写成必然事件',()=>{
  for(const state of [0,1,2]){
    const tiny=frame(state,1e-8,{compact:true})
    expect(tiny.spot('theory')!.textContent).toMatch(/e-\d+%/)
    const huge=frame(state,1e5,{zh:false})
    expect(huge.spot('theory')!.textContent).toContain('>99.99%')
    expect(huge.box.innerHTML).not.toMatch(/NaN|Infinity/)
  }
})
