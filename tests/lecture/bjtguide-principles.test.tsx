// @vitest-environment jsdom
import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it} from 'vitest'
import {BjtGuide} from '../../src/client/lecture/labs/bjtguide-principles.js'
import {bjtguide,guideNames,guideState} from '../../src/model/lecture/labs/bjtguide-principles.js'
import {checkModel,experimentFacts} from '../../src/model/lecture/physics/registry.js'
import type {PhysicsAction} from '../../src/model/lecture/types.js'

function diagram(mode:number,t:number,zh=true){
  const box=document.createElement('div')
  box.innerHTML=renderToStaticMarkup(<svg><BjtGuide name="bjtguide" p={{mode}} t={t} zh={zh} compact={zh} uid="guide"/></svg>)
  expect(box.innerHTML).not.toMatch(/Infinity|undefined|NaN/)
  return box
}
it('bjtguide 只用图种切换，每张可独立上板，示意不假造参数和预测答案',()=>{
  const {spec,study}=bjtguide
  expect(spec.controls.map(c=>c.key)).toEqual(['mode'])
  expect(study.forecast).toBeUndefined()
  expect(guideNames).toHaveLength(8)
  for(const [mode,title] of guideNames.entries()){
    const action:PhysicsAction={type:'physics',model:'bjtguide',id:'ex',params:[{key:'mode',value:mode}],at:'end'}
    expect(checkModel(action)).toEqual([])
    expect(experimentFacts(action)).not.toMatch(/NaN|undefined|Infinity/)
    expect(study.compare!({mode}).mode).not.toBe(mode)
    for(const zh of [true,false]){
      const root=diagram(mode,6,zh)
      expect(root.querySelector('[data-spot=view]')?.textContent).toBe(title[zh?0:1])
      expect(root.querySelector('[data-spot=schematic]')?.textContent).toMatch(/示意|qualitative/i)
      expect(root.querySelector('[data-spot=rule]')?.textContent).toBe(spec.sample({mode},6,zh).metrics[2]!.value)
      expect(root.textContent).not.toMatch(/\d\s*(?:[mµ]?A|V|kΩ|Hz|[nm]s)\b/)
    }
  }
  expect(checkModel({type:'physics',model:'bjtguide',id:'ex',params:[{key:'mode',value:.5}]})).not.toEqual([])
})
it('区分单电源、双电源及分压偏置，波形两端对应饱和及截止',()=>{
  const fixed=diagram(0,1.5),dual=diagram(7,1.5),divider=diagram(6,1.5)
  expect(fixed.textContent).not.toContain('VBB')
  expect(fixed.querySelector('[data-spot=lowerR]')).toBeNull()
  expect(dual.textContent).toContain('VBB')
  expect(divider.querySelector('[data-spot=lowerR]')).toBeTruthy()
  expect(divider.querySelector('[data-spot=emitterR]')).toBeTruthy()
  expect(divider.textContent).toContain('I₁ = I₂ + IB')
  for(const [mode,ids] of [[1,['load','curve']],[2,['in','waveOut']],[4,['wave0','wave1']]] as const){
    const root=diagram(mode,3)
    for(const id of ids)expect(root.querySelector(`[data-spot=${id}]`)?.getAttribute('data-spot-kind')).toBe('line')
  }
  expect(guideState({mode:2},1.5,true).effect).toContain('饱和')
  expect(guideState({mode:2},4.5,true).effect).toContain('截止')
  expect(diagram(3,6).querySelector('[data-spot=gm]')?.getAttribute('data-name')).toContain('C → E')
  expect(guideState({mode:5},3,true).effect).toBe('IC₁ = IC₂')
  expect(guideState({mode:5},2.9999999818509804,true).effect).toBe('IC₁ = IC₂')
  expect(guideState({mode:5},3.01,true).phase).toBe('左管分流')
  expect(guideState({mode:2},2,false).phase).toBe('Falling input')
  expect(diagram(2,4.5).querySelector('[data-spot=why]')?.textContent).toContain('负谷')
})
