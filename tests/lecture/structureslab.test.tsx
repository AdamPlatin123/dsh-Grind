import {renderToStaticMarkup} from 'react-dom/server'
import {describe,expect,it} from 'vitest'
import {models} from '../../src/model/lecture/labs/structureslab.js'
import {views} from '../../src/client/lecture/labs/structureslab.js'
import {examples} from '../../tools/lessons/labs/structureslab.js'
import {Position} from '../../src/client/lecture/labs/paper.js'
import {sameSet,undoSteps} from '../../src/model/lecture/labs/structureslab-undo.js'
import {sumSteps,original,bounds} from '../../src/model/lecture/labs/structureslab-sums.js'
import {deletions,dictionary,prefixes,trieSteps} from '../../src/model/lecture/labs/structureslab-trie.js'
import {topoSteps,vertices,arcs} from '../../src/model/lecture/labs/structureslab-topo.js'
import {patternOf,prefixSteps} from '../../src/model/lecture/labs/structureslab-prefix.js'

describe('算法白板',()=>{
  for(const name of Object.keys(models) as (keyof typeof models)[]){
    it(`${name} · 只在揭晓后显示这一行的动作，讲解与回看共用状态`,()=>{
      const {spec,study,moments,cue}=models[name],Scene=views[name],forecast=study.forecast!
      const p=Object.fromEntries(spec.controls.map(c=>[c.key,c.initial]))
      expect(cue.test(spec.title)&&cue.test(spec.en)).toBe(true)
      const end=spec.duration(p),stops=moments(p,end),t=stops.find(s=>s.key===spec.predictAt)!.t
      const axis={...forecast.scale(p),unit:forecast.unit}
      expect(t).toBeGreaterThan(0)
      expect(new Set(stops.map(s=>s.key)).size).toBe(stops.length)
      expect(forecast.read(p,t)).toBeGreaterThanOrEqual(axis.min)
      expect(forecast.read(p,t)).toBeLessThanOrEqual(axis.max)
      for(const [compact,zh] of [[true,true],[false,false]] as const){
        const draw=(phase:'place'|'done',time:number)=>renderToStaticMarkup(<svg>
          <Position.Provider value={{phase,axis,label:forecast.en,timed:false,describe:String,set:()=>{}}}>
            <Scene name={name} uid="trace" compact={compact} p={p} t={time} zh={zh}/>
          </Position.Provider>
        </svg>)
        const before=draw('place',t),after=draw('done',t)
        expect(before).toBe(draw('place',0))
        expect(before).toContain('data-guess-axis')
        expect(before).not.toMatch(/data-answer|data-step=|data-instruction=/)
        if(name==='trieword')expect(before+after).not.toMatch(/已剪掉 ε|Pruned root|已剪掉 |Pruned /)
        expect(after).toContain('data-answer')
        expect(after.match(/data-active=/g)).toHaveLength(1)
        expect(before+after).not.toMatch(/NaN|Infinity|undefined/)
      }
      let q={...p}
      for(const [cn,en,where,key,update] of examples[name]!.lecture){
        q={...q,...update}
        const at=typeof where==='string'?moments(q,spec.duration(q)).find(m=>m.key===where)!.t:where!
        expect(at,cn).toBeLessThanOrEqual(spec.duration(q))
        const i=spec.focuses!.indexOf(key!)
        expect(i,en).toBeGreaterThanOrEqual(0)
        expect(spec.sample(q,at,true).metrics[i]!.value,cn).not.toBe('—')
      }
    })
  }

  it('并查集同根不入栈，按快照分别恢复父指针和大小',()=>{
    for(const keep of [0,1])for(const target of [0,1,2,3,4,5]){
      const frames=undoSteps({target,keep})
      const before=frames.find(f=>f.mark?.[0]==='push')!,after=frames.find(f=>f.mark?.[0]==='second')!
      const saved=frames.find(f=>f.mark?.[0]==='save')!,last=frames.at(-1)!
      expect(before.stack).toEqual([{child:2,root:0,size:2}])
      expect(before.parent).toEqual([0,0,2,2,4,4])
      expect(after.stack.length).toBe(target>=4?2:1)
      expect(after.sizes[0]).toBe(target>=4?6:4)
      expect(last.restored).toBe(after.stack.length-keep)
      expect(sameSet(last.parent)).toBe(Boolean(keep))
      expect(last).toMatchObject({parent:saved.parent,sizes:saved.sizes,stack:saved.stack})
    }
  })

  it('线段树按祖先次序写回，闭区间的覆盖不重不漏',()=>{
    const p={index:5,value:7,a:2,b:6}
    const trace=sumSteps(p)
    expect(trace.filter(f=>f.op==='pull').map(f=>f.tree[f.node])).toEqual([8,13,21])
    expect(trace.filter(f=>f.op==='take').map(f=>f.sum)).toEqual([1,6,14])
    for(const [index,value] of [[5,7],[8,0],[1,9],[4,2]] as const){
      const array=original.map((n,i)=>i+1===index?value:n)
      for(let a=1;a<=8;a++)for(let b=1;b<=8;b++){
        const last=sumSteps({a,b,index,value}).at(-1)!
        const got=last.used.flatMap(n=>{const [l,r]=bounds(n);return array.slice(l-1,r)})
        const want=array.slice(Math.min(a,b)-1,Math.max(a,b))
        expect(got).toEqual(want)
        expect(last.sum).toBe(want.reduce((u,v)=>u+v,0))
        expect(last.tree[1]).toBe(array.reduce((u,v)=>u+v,0))
      }
    }
  })

  it('字典树删除只剪空枝，前缀枚举包含它自己且不漏共享分支',()=>{
    for(const longer of [0,1])deletions.forEach((deleted,word)=>prefixes.forEach((q,prefix)=>{
      const p={word,prefix,longer},trace=trieSteps(p),last=trace.at(-1)!
      const remaining=dictionary(p).filter(s=>s!==deleted)
      expect(last.words).toEqual(remaining)
      expect(last.exact).toBe(remaining.includes(q))
      expect([...last.found].sort()).toEqual(remaining.filter(s=>s.startsWith(q)).sort())
      const expected=new Set([''])
      for(const s of remaining)for(let i=1;i<=s.length;i++)expected.add(s.slice(0,i))
      expect(new Set(last.nodes)).toEqual(expected)
      for(const step of trace){
        expect(step.nodes[0]).toBe('')
        expect(step.removed).not.toBe('')
        if(step.removed)expect(step.nodes).not.toContain(step.removed)
      }
    }))
  })

  it('拓扑排序逐边核对剩余入度，区分环本身与被阻塞的 F',()=>{
    for(const first of [0,1])for(const bridge of [0,1])for(const back of [0,1]){
      const p={first,bridge,back},trace=topoSteps(p),edges=arcs(p),end=trace.at(-1)!
      expect(end.out[0]).toBe(first?'B':'A')
      for(const a of trace){
        const left=edges.filter(e=>!a.removed.some(r=>r[0]===e[0]&&r[1]===e[1]))
        const counts=vertices.map(v=>left.filter(e=>e[1]===v).length)
        expect(vertices.map(v=>a.indegree[v])).toEqual(counts)
        expect(a.queue.every(v=>!a.indegree[v]&&!a.out.includes(v))).toBe(true)
      }
      if(back&&bridge){
        expect(end.out).toHaveLength(2)
        expect(end.cycle).toEqual(['C','D','E'])
        expect(end.blocked).toEqual(['F'])
      }else{
        expect(new Set(end.out).size).toBe(6)
        expect(edges.every(([u,v])=>end.out.indexOf(u)<end.out.indexOf(v))).toBe(true)
      }
    }
  })

  it('KMP 所有六字母输入的逐格结果与真前缀定义一致，回跳不读未来格',()=>{
    for(let n=0;n<3**6;n++){
      const p=Object.fromEntries(Array.from({length:6},(_,k)=>['c'+k,Math.floor(n/3**k)%3]))
      const pattern=patternOf(p),trace=prefixSteps(p)
      const direct=[...pattern].map((_,i)=>{
        const s=pattern.slice(0,i+1)
        let k=i
        while(!s.endsWith(s.slice(0,k)))k--
        return k
      })
      expect(trace.at(-1)!.table).toEqual(direct)
      for(const a of trace)if(a.op==='fall'){
        expect(a.read!<a.i&&a.j===a.table[a.read!]&&a.j<a.chain.at(-2)!).toBe(true)
      }
    }
    const trace=prefixSteps({c0:0,c1:1,c2:0,c3:1,c4:0,c5:0})
    expect(trace.filter(a=>a.op==='test'&&a.i===5).map(a=>a.j)).toEqual([3,1,0])
    expect(trace.at(-1)!.table).toEqual([0,0,1,2,3,1])
  })
})
