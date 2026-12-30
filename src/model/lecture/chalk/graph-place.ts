import type { Network } from './graph-data.js'

/** A layered layout with a median pass to reduce crossings. The chosen traversal / starting vertex cannot move a node.
 * Place disconnected components too. Keep a usable type size by allowing horizontal scroll. */
export function layers(g:Network){
  const near=g.vertices.map(()=>new Set<number>())
  for(const e of g.edges){near[e.u]!.add(e.v);near[e.v]!.add(e.u)}
  const group:number[][]=[],assigned=new Set<number>()
  const order=g.vertices.map((_,i)=>i)
  for(const i of order){
    if(assigned.has(i)||!near[i]!.size)continue
    let row=[i],col=0
    assigned.add(i)
    while(row.length){
      const next:number[]=[]
      const list=group[col]??(group[col]=[])
      list.push(...row)
      for(const p of row)for(const u of near[p]!)if(!assigned.has(u)){assigned.add(u);next.push(u)}
      row=next;col++
    }
  }
  for(const i of order)if(!assigned.has(i)){
    if(group.length<Math.min(4,Math.ceil(Math.sqrt(order.length))))group.push([])
    const min=Math.min(...group.map(a=>a.length))
    group.find(a=>a.length===min)!.push(i)
  }
  // A median pass in each direction reduces crossings without changing graph semantics.
  for(let k=0;k<3;k++){
    const lists=k%2?[...group].reverse():group
    for(let j=1;j<lists.length;j++){
      const prev=lists[j-1]!,row=lists[j]!
      const median=(id:number)=>{
        const touches=prev.map((v,pos)=>near[id]!.has(v)?pos:-1).filter(i=>i>=0)
        return touches.length?touches.reduce((s,x)=>s+x,0)/touches.length:prev.length
      }
      row.sort((a,b)=>median(a)-median(b))
    }
  }
  return group
}

// Keep the seats fixed while a newly introduced example grows edge by edge.
export function seatsOf(g:Network,group=layers(g)) {
  const tall=Math.max(...group.map(a=>a.length))
  return g.vertices.map((v,i)=>{
    const col=group.findIndex(a=>a.includes(i)),list=group[col]!,row=list.indexOf(i)
    const x=v.x??(group.length===1?50:100*col/(group.length-1))
    const y=v.y??(list.length===1?50:50+(row-(list.length-1)/2)*100/Math.max(1,tall-1))
    return {id:v.id,x,y}
  })
}
