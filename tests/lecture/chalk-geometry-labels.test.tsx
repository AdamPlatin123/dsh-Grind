// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { Geometry } from '../../src/client/lecture/chalk/math-geometry.js'
import { mathState } from '../../src/model/lecture/chalk/math-state.js'
import { revise } from '../../src/model/lecture/chalk/state.js'
import type { Chalk, ChalkViewProps } from '../../src/model/lecture/chalk/types.js'

const drawing:Chalk={type:'chalk',domain:'math',id:'dist',parts:[
  {id:'A',kind:'point',x:0,y:-2,label:'(0,−2)'},{id:'B',kind:'point',x:3,y:4,label:'（3，4）'},
  {id:'L',kind:'line',from:'A',to:'B'}, {id:'P',kind:'point',x:4,y:1,label:'$P(4,1)$'},
  {id:'H',kind:'foot',point:'P',from:'A',to:'B',label:'垂足 H(2, 2)'},
  {id:'PH',kind:'segment',from:'P',to:'H'},
]}
const paint=(scene:Chalk,w:number,other:Partial<ChalkViewProps>={})=>
  <Geometry w={w} p={{scene,narrow:w<380,zh:true,hidden:false,...other}} state={mathState(scene,true)}/>
const tag=(box:HTMLElement,id:string)=>box.querySelector('text[data-chalk-id="'+id+'"]')!
const handle=(box:HTMLElement,id:string)=>box.querySelector('g[data-chalk-id="'+id+'"][transform]')!

it.each([310,354,570])('width %i displays each live coordinate once, clear of the perpendicular',w=>{
  const box=document.createElement('div')
  box.innerHTML=renderToStaticMarkup(paint(drawing,w))
  for(const [id,text] of Object.entries({A:'(0, −2)',B:'(3, 4)',P:'P (4, 1)',H:'垂足 H (2, 2)'})){
    const t=tag(box,id)
    expect(t?.textContent).toBe(text)
    const x=Number(t.getAttribute('x')),y=Number(t.getAttribute('y'))
    const width=[...text].reduce((sum,c)=>sum+(c.charCodeAt(0)>255?13:7.5),0)
    expect(x).toBeGreaterThan(0)
    expect(x+width).toBeLessThan(w)
    const pos=(k:string)=>handle(box,k).getAttribute('transform')!.slice(10,-1).split(' ').map(Number) as [number,number]
    const [px,py]=pos('P'),[hx,hy]=pos('H')
    for(let i=0;i<=60;i++){
      const u=hx+i*(px-hx)/60,v=hy+i*(py-hy)/60
      expect(u<x-1||u>x+width+1||v<y-15||v>y+5).toBe(true)
    }
  }
})

it('keeps the same point pickable and updates the authored point and computed foot after a key press',()=>{
  Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true})
  const box=document.createElement('div'),root=createRoot(box),picked:string[]=[]
  let scene=drawing
  const show=()=>root.render(paint(scene,354,{
    pick:id=>picked.push(id),edit:patch=>{
      const next=revise(scene,patch)
      if(!next.ok)throw Error(next.issues.join())
      scene=next.scene
      show()
    },
  }))
  try{
    act(show)
    const point=handle(box,'P')
    expect(point.getAttribute('tabindex')).toBe('0')
    act(()=>{point.dispatchEvent(new MouseEvent('click',{bubbles:true}))})
    act(()=>{point.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}))})
    expect(picked).toEqual(['P'])
    expect(tag(box,'P').textContent).toBe('P (4, 1.1)')
    expect(tag(box,'H').textContent).toBe('垂足 H (2.04, 2.08)')
    expect(handle(box,'P').getAttribute('aria-label')).toContain('(4, 1.1)')
    expect(box.outerHTML).not.toContain('P(4,1)')
  }finally{act(()=>root.unmount())}
})
