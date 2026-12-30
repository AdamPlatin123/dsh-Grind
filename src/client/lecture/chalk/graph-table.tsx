import { cell, lineName, type Network } from '../../../model/lecture/chalk/graph-data.js'
import { pathText, type Frame } from '../../../model/lecture/chalk/graph-run.js'

interface Props {
  g:Network
  zh:boolean
  frame:Frame
  focus:string[]
  select:(id:string)=>void
}
export function RecordStrip({g,zh,frame:f,select}:Props){
  if(g.algorithm==='none')return null
  const cost=g.algorithm==='dijkstra',stack=g.algorithm==='dfs'
  const path=pathText(g,f,zh)
  const queue=stack?(zh?'调用栈':'Call stack'):cost?(zh?'候选':'Pending'):(zh?'队列':'Queue')
  const label=cost?(zh?'已定点':'Settled'):(zh?'访问顺序':'First visits')
  const row=(title:string,order:number[],tail:boolean)=><div className="dt2-gph-track">
    <span>{title}</span>
    <span className="dt2-gph-values">
      {!order.length&&<span className="dt2-gph-empty">∅</span>}
      {order.map((n,i)=>{
        const v=g.vertices[n]!
        const next=tail&&i===(stack?order.length-1:0)
        return <button type="button" key={v.id} data-chalk-id={v.id} data-lit={next||(!tail&&f.active===n)}
          onClick={()=>select(v.id)}>{v.name}{cost&&tail&&<small>{f.distance[n]}</small>}</button>
      })}
      {tail&&order.length>0&&<small>{stack?(zh?'右端是栈顶':'Top at right'):cost?(zh?'左端距离最小':'Smallest at left'):(zh?'左端出队':'Dequeue at left')}</small>}
    </span>
  </div>
  return <div className="dt2-gph-history">
    {row(label,f.order,false)}
    {f.event!=='done'&&row(queue,f.front,true)}
    {path&&<div className="dt2-gph-path">{path}</div>}
    {cost&&f.event!=='done'&&<div className="dt2-gph-key">{zh?'数字是起点到各点的距离，绿色为定值。':'Distances from the start. Settled values are green.'}</div>}
  </div>
}

function matrixCell({g,zh,frame:f,focus,select}:Props,i:number,j:number){
  const {arcs,text}=cell(g,i,j)
  const id=arcs[0]?.edge.id
  const pairFocus=focus.length===2&&focus[0]===g.vertices[i]!.id&&focus[1]===g.vertices[j]!.id
  const guide=focus.length===2&&(focus[0]===g.vertices[i]!.id||focus[1]===g.vertices[j]!.id)
  const active=pairFocus||arcs.some(a=>focus.includes(a.edge.id)||f.arc?.edge.id===a.edge.id&&f.arc.from===i)
  const row=focus.length===1&&focus[0]===g.vertices[i]!.id
  const pair=g.vertices[i]!.name+(zh?' 行，':' row, ')+g.vertices[j]!.name+(zh?' 列，':' column, ')
  const title=pair+(id?text:zh?'无边':'no edge')
  return <td key={j} data-guide={guide} data-lit={active} data-linked={!!id} data-row={row&&!!id} aria-label={title}>
    {id?<button title={title} aria-label={title} type="button" data-chalk-id={id} onClick={()=>select(id)}>{text}</button>:text}
  </td>
}
export function Matrix(p:Props){
  const {g,zh,focus,select}=p
  const label=zh?'邻接矩阵':'Adjacency matrix'
  const multi=g.rows.some(row=>new Set(row.map(a=>a.to)).size<row.length)
  const pair=focus.length===2&&focus.every(id=>g.vertices.some(v=>v.id===id))
  const header=(i:number,axis:0|1)=>{
    const v=g.vertices[i]!
    return <button type="button" data-chalk-id={v.id} data-lit={pair?focus[axis]===v.id:focus.includes(v.id)} onClick={()=>select(v.id)}>{v.name}</button>
  }
  return <div className="dt2-gph-view">
    <div className="dt2-gph-key"><b>{label}</b>{zh?'行是出发点，列是到达点。':'From row to column.'}</div>
    <div className="dt2-gph-scroll">
      <table className="dt2-gph-matrix" aria-label={label}>
        <thead><tr><th scope="col" aria-label={zh?'从行到列':'From row to column'}>↗</th>
          {g.vertices.map((v,i)=><th key={v.id} scope="col">{header(i,1)}</th>)}</tr></thead>
        <tbody>{g.vertices.map((v,i)=><tr key={v.id}>
          <th scope="row">{header(i,0)}</th>
          {g.vertices.map((_,j)=>matrixCell(p,i,j))}
        </tr>)}</tbody>
      </table>
    </div>
    {g.weighted?<div className="dt2-gph-key">{zh?'· 表示没有边，0 表示权重为 0。':'· means absent. 0 means a zero-cost edge.'}
      {multi&&(zh?'平行边权重用 / 分开。':' / separates parallel edges.')}</div>:
      multi&&<div className="dt2-gph-key">{zh?'每格写边的条数。':'Cells count edges.'}</div>}
  </div>
}

export function List({g,zh,frame:f,focus,select}:Props){
  return <div className="dt2-gph-view">
    <div className="dt2-gph-key"><b>{zh?'邻接表':'Adjacency list'}</b>{zh?'左边是起点，右边列出相邻点。':'Each row lists immediate neighbors.'}</div>
    <div className="dt2-gph-scroll">
      <table className="dt2-gph-list" aria-label={zh?'邻接表':'Adjacency list'}>
        <tbody>{g.vertices.map((v,i)=>{
          const row=g.rows[i]!
          return <tr key={v.id}>
            <th scope="row"><button type="button" data-chalk-id={v.id} data-lit={focus.includes(v.id)} onClick={()=>select(v.id)}>{v.name}</button></th>
            <td>{row.length===0?<span className="dt2-gph-empty">∅</span>:row.map(a=>{
              const e=a.edge,label=g.vertices[a.to]!.name
              const title=lineName(g,e)+(g.weighted?' · '+e.weight+g.unit:'')
              return <button key={e.id} type="button" data-chalk-id={e.id} title={title} aria-label={title}
                data-lit={focus.includes(v.id)||focus.includes(e.id)||f.arc?.edge.id===e.id&&f.arc.from===i} onClick={()=>select(e.id)}>
                {label}{g.weighted&&<small>{e.weight}</small>}
              </button>
            })}</td>
          </tr>
        })}</tbody>
      </table>
    </div>
  </div>
}
