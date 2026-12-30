import {renderToStaticMarkup} from 'react-dom/server'
import {it,expect} from 'vitest'
import {SchematicCard} from '../../src/client/circuit/board.js'
import type {LecturePlayer} from '../../src/client/lecture/player.js'
import type {Item} from '../../src/client/lecture/fold.js'

const item:Extract<Item,{kind:'schematic'}>={at:'loop',kind:'schematic',beat:0,moves:[],action:{
  type:'schematic',id:'c',circuit:{parts:[
    {kind:'source',id:'V1',value:8,a:'A1',b:'A4'},
    {kind:'lamp',id:'L1',value:3,a:'A1',b:'C1'},
    {kind:'lamp',id:'L2',value:7,a:'C1',b:'E1'},
  ],wires:['E1-E4','E4-A4']},
}}
function render(question:string,reply?:string|null){
  const segment={steps:[{do:item.action},{do:{type:'ask',question}}],reply}
  const player={getView:()=>({beats:[{segment}],active:0,phase:'playing'})} as unknown as LecturePlayer
  return renderToStaticMarkup(<SchematicCard player={player} item={item}
    turn={{waiting:false,now:false,live:true,decide:()=>{},guess:undefined}}/>)
}
it('ordinary questions keep connections and labels, hiding electrical answers until a reply or skip',()=>{
  for(const q of ['哪个灯更亮？','How much current passes through L1?']){
    const before=render(q)
    expect(before).toContain('data-dc-mode="question"')
    expect(before).toContain('data-part="L2"')
    expect(before).not.toMatch(/dc-light|data-dc-trace|0\.8 A|data-running="true"|role="button"/)
    for(const reply of [null,'L1']){
      const after=render(q,reply)
      expect(after).toContain('data-dc-trace=')
      expect(after).toContain('0.8 A')
      expect(after).toContain('var(--dc-light)')
    }
  }
  expect(render('请读出电流表的示数。')).toContain('data-dc-trace')
})
