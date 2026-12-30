import {expect,it} from 'vitest'
import {planQuestion,whatIf} from '../../src/model/lecture/chalk/prepare.js'
import {conflict} from '../../src/model/lecture/chalk/circuit.js'
import {solve} from '../../src/model/lecture/chalk/circuit-solve.js'

const ask=(text:string)=>({id:'line',zh:true,context:'',text})
it('分支前的电阻属于干路，题末再提一次阻值不增支路，改后追踪原件',()=>{
  for(const [v,r,a,b] of [[9,2,6,3],[20,10,15,30],[6,3,1,2]] as const){
    const q=ask(v+' V 电源正极先接 '+r+' Ω 电阻，之后分成 '+a+' Ω 和 '+b+' Ω 两条并联支路，然后回到负极。算 '+b+' Ω 那条支路的电流，应该用哪个电压？')
    const p=planQuestion(q)
    const scene=p.steps[0]?.do
    if(scene?.type!=='chalk')throw Error(p.why)
    expect(scene.parts).toHaveLength(4)
    const state=solve(scene)
    const parallel=a*b/(a+b)
    expect(state.net.target.id).toBe('R3')
    expect(state.branch.get('R3')?.i).toBeCloseTo(v/(r+parallel)*parallel/b)
    const next=whatIf(scene,'只把 '+a+' Ω 换成 '+b+' Ω，原来那条 '+b+' Ω 支路的电流变大还是变小，是多少？',true)
    if(!next.ok)throw Error(next.why)
    const measured=solve(next.state.resolved)
    expect(measured.net.target.id).toBe('R3')
    expect(measured.branch.get('R3')?.i).toBeCloseTo(v/(2*r+b))
    const swapped=scene.parts.map(k=>k.id==='R1'?{...k,value:b}:k.id==='R3'?{...k,value:r}:k)
    expect(conflict(q,{...scene,parts:swapped})).toMatch(/串并联/)
  }
})
it('支路数量不符、无法区分同值元件时不擅自给另一个电路',()=>{
  for(const text of ['9 V 先接 2 Ω，分成 3 Ω 和 4 Ω 三条并联支路。','12 V 电源接两只 8 Ω 电阻并联，求 8 Ω 那条支路的电流。']){
    const proposal=planQuestion(ask(text))
    expect(proposal.steps,text).toHaveLength(0)
  }
})
