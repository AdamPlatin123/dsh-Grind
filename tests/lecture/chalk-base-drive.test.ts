import {expect,it} from 'vitest'
import {bind} from '../../src/model/lecture/visual/conditions.js'
import {changingDrive} from '../../src/model/lecture/visual/drive-change.js'
import {electricPanel} from '../../src/model/lecture/visual/electric-panel.js'
import type {Chalk,PhysicsAction,Segment,Step} from '../../src/model/lecture/types.js'

const load:PhysicsAction={type:'physics',id:'static',model:'bjtload',at:'end',
  params:[{key:'ib',value:16},{key:'rc',value:3},{key:'vcc',value:9},{key:'beta',value:110}]}
const first:Segment={v:1,id:'start',sessionId:'in-class',seq:1,title:'原电路',kind:'lesson',steps:[{say:'已接好',do:load}]}
const swing='把基极电流调到 22 微安，然后让它上下摆动 0.009 毫安，输出会变吗？'
it('only the two explicit drive values change from the previous visible load line',()=>{
  const source=changingDrive([first],swing)
  expect(source).toBeTruthy()
  const values=bind('cescope',source!)
  expect(values.status).toBe('ready')
  expect(Object.fromEntries(values.params.map(p=>[p.key,p.value]))).toEqual({bias:22,amp:9,rc:3,vcc:9,beta:110})
  expect(changingDrive([{...first,dropped:true}],swing)).toBeUndefined()
  expect(changingDrive([],swing)).toBeUndefined()
  expect(changingDrive([first],swing+'再把电阻加倍。')).toBeUndefined()
  expect(changingDrive([first],swing.replace('上下摆动','集电极电流是'))).toBeUndefined()
  expect(changingDrive([first],swing.replace('毫安','毫伏'))).toBeUndefined()
  expect(changingDrive([first],swing.replace('上下摆动','峰峰值为'))).toBeUndefined()
})
it('teaches the direction first without silently endorsing a reverse force',()=>{
  const previous:Chalk={type:'chalk',id:'p',domain:'motion',parts:[
    {kind:'charge',id:'c1',x:-1,y:0,q:-2},{kind:'charge',id:'c2',x:1,y:0,q:-3},
    {kind:'probe',id:'p1',x:0,y:0,q:0.5,stage:0}
  ]}
  const q={text:'负点电荷的电场相互抵消吗？',context:'',zh:true,id:'axis',previous}
  const line=(say:string):Step=>({say,do:{type:'write',id:'dirs',text:'看两支分场'}})
  const op=(say:string)=>electricPanel(q,[{say:'先看测点'},line(say)],1)
  const yes='试探电荷在中间。左边的往左拉，右边的往右拉。'
  expect(op(yes)).toMatchObject({beside:{type:'revise',target:'p',set:[{id:'p1',stage:3}]}})
  expect(typeof op(yes.replace('往左','往右'))).toBe('string')
  expect(op('假如'+yes)).toBeUndefined()
})
