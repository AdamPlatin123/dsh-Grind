import { field, numberStr as n } from './math-expression.js'
import { checked } from './math-curves.js'
import type { Chalk, Part } from './types.js'

export const geoKinds=['point','segment','line','polygon','peak','mid','foot','circle','orbit','meet','center','vector','combine','matrix','angle']
export type XY=[number,number]
export interface Item {
  part:Part
  /** The point, vector tip, or ordered vertices. */
  ps:XY[]
  /** Construction lines, matrix sources or a circle radius. */
  via?:XY[]|undefined
  /** A matrix acts on points, not labels or pixel coordinates. */
  images?:string[]|undefined
  r?:number|undefined
  note:string
  caption?:string|undefined
  value?:number|undefined
}
export const origin:XY=[0,0]
export const xy=([x,y]:XY)=>'('+n(x)+', '+n(y)+')'
export const plus=([x,y]:XY,[u,v]:XY):XY=>[x+u,y+v]
export const minus=([x,y]:XY,[u,v]:XY):XY=>[x-u,y-v]
export const times=([x,y]:XY,k:number):XY=>[k*x,k*y]
export const dot=([x,y]:XY,[u,v]:XY)=>x*u+y*v
export const det=([x,y]:XY,[u,v]:XY)=>x*v-y*u
export const length=([x,y]:XY)=>Math.hypot(x,y)
const mean=(ps:XY[])=>times(ps.reduce(plus,origin),1/ps.length)
function parallel(u:XY,v:XY):boolean {return Math.abs(det(u,v))<=length(u)*length(v)*1e-12}
function nonzero(a:XY,name:string){
  if(!length(a))throw Error(name+' cannot be the zero vector')
  return a
}
const asList=(raw:unknown,min=1):string[]=>{
  if(Array.isArray(raw)&&raw.length>=min&&raw.length<=24&&raw.every(id=>typeof id==='string'))return raw as string[]
  throw Error('List '+min+'–24 object ids')
}
export const corners=(g:Item):XY[]=>{
  if(g.r===undefined)return g.ps
  const [x,y]=g.ps[0]!
  return [[x-g.r,y-g.r],[x+g.r,y+g.r]]
}
const vectorKinds=['vector','combine']
const pointKinds=['point','peak','mid','foot','orbit','meet','center']
const around=(C:XY,r:number,deg:number):XY=>plus(C,[r*Math.cos(deg*Math.PI/180),r*Math.sin(deg*Math.PI/180)])
function checkPolygon(ps:XY[]){
  const crosses=(a:XY,b:XY,c:XY,d:XY)=>{
    const v=minus(b,a),w=minus(d,c),k=det(v,w),e=minus(c,a)
    if(k===0){
      if(det(v,e)!==0)return false
      const t=dot(e,v),u=t+dot(w,v)
      return Math.min(t,u)<=dot(v,v)&&Math.max(t,u)>=0
    }
    const s=det(e,w)/k,t=det(e,v)/k
    return s>=0&&s<=1&&t>=0&&t<=1
  }
  for(let i=0;i<ps.length;i++){
    const a=ps[i]!,b=ps[(i+1)%ps.length]!
    if(!length(minus(b,a)))throw Error('Consecutive vertices coincide')
    for(let j=i+2;j<ps.length;j++)if(!(i===0&&j===ps.length-1)&&crosses(a,b,ps[j]!,ps[(j+1)%ps.length]!))
      throw Error('Use a simple polygon in boundary order')
  }
}

/** Resolve references in dependency order. A drag changes a free point, never a dependent one. */
export function geometryFor(scene:Chalk,zh:boolean):Item[]{
  const parts=scene.parts.filter(p=>geoKinds.includes(p.kind)),cache=new Map<string,Item>(),open=new Set<string>()
  if(parts.length>48)throw Error('Use at most 48 geometric objects per drawing')
  const resolve=(id:unknown):Item=>{
    const p=parts.find(a=>a.id===id)
    if(!p)throw Error('Missing geometric object '+String(id))
    const prev=cache.get(p.id)
    if(prev)return prev
    if(open.has(p.id))throw Error('Cyclic reference at '+p.id)
    open.add(p.id)
    const item=build(p)
    for(const [x,y] of corners(item)){checked(x,p.id);checked(y,p.id)}
    if(item.value!==undefined)checked(item.value,p.id)
    open.delete(p.id);cache.set(p.id,item)
    return item
  }
  const point=(id:unknown):XY=>{
    const item=resolve(id)
    if(pointKinds.includes(item.part.kind))return item.ps[0]!
    if(vectorKinds.includes(item.part.kind)&&item.part.op!=='dot')return item.ps[1]!
    throw Error(String(id)+' needs a point or vector tip')
  }
  const vector=(id:unknown):XY=>{
    const item=resolve(id)
    if(vectorKinds.includes(item.part.kind)&&item.part.op!=='dot')return minus(item.ps[1]!,item.ps[0]!)
    return point(id)
  }
  const line=(id:unknown):[XY,XY]=>{
    const item=resolve(id)
    if(!['line','segment','vector','combine'].includes(item.part.kind))throw Error('Expected a line, segment or vector')
    return [item.ps[0]!,item.ps[1]!]
  }
  function build(p:Part):Item {
    const id=p.id,kind=p.kind
    const scalar=(key:string)=>field(p[key],id+'.'+key)
    const free=():XY=>[scalar('x'),scalar('y')]
    const position=(P:XY,via?:XY[],extra=''):Item=>({part:p,ps:[P],via,note:id+' '+xy(P)+extra})
    if(kind==='point')return position(free())
    if(kind==='segment'||kind==='line'||kind==='mid'||kind==='foot'||kind==='peak'){
      const A=point(p.from),B=point(p.to),V=minus(B,A),len=length(V)
      if(kind==='peak'){
        nonzero(V,id)
        const t=p.t===undefined?.5:scalar('t')
        const foot=plus(A,times(V,t)),height=scalar('height')
        const apex=plus(foot,times([-V[1],V[0]],height))
        return position(apex,[A,B,foot])
      }
      if(kind==='mid'){
        const t=p.t===undefined?.5:scalar('t')
        if(t<0||t>1)throw Error('The segment fraction t must lie in [0,1]')
        return position(plus(A,times(V,t)),[A,B],t===.5?(zh?' · 中点':' · midpoint'):' · t = '+n(t))
      }
      if(kind==='foot'){
        nonzero(V,id)
        const P=point(p.point),H=plus(A,times(V,dot(minus(P,A),V)/dot(V,V))),d=length(minus(P,H))
        const caption=zh?'垂距':'Distance'
        return {...position(H,[A,B,P],' · '+caption+' '+n(d)),caption,value:d}
      }
      if(kind==='line'){
        nonzero(V,id)
        return {part:p,ps:[A,B],note:id+' · '+xy(A)+' → '+xy(B)}
      }
      return {part:p,ps:[A,B],note:id+' · '+String(p.from)+String(p.to)+' = '+n(len),caption:zh?'线段长':'Length',value:len}
    }
    if(kind==='meet'){
      const [A,B]=line(p.a),[C,D]=line(p.b),u=minus(B,A),v=minus(D,C)
      if(parallel(u,v))throw Error('Parallel or coincident supporting lines have no unique intersection')
      return position(plus(A,times(u,det(minus(C,A),v)/det(u,v))),[A,B,C,D],zh?' · 直线交点':' · intersection of supporting lines')
    }
    if(kind==='center'){
      const ids=asList(p.points,3)
      if(ids.length!==3)throw Error('Specify 3 points for the triangle')
      const ps=ids.map(point),A=ps[0]!,u=minus(ps[1]!,A),v=minus(ps[2]!,A)
      if(parallel(u,v))throw Error('A triangle needs three non-collinear points')
      const G=mean(ps)
      if(p.mode==='centroid')return position(G,ps,zh?' · 重心':' · centroid')
      const d=2*det(u,v),s=dot(u,u),t=dot(v,v)
      const O=plus(A,[(s*v[1]-t*u[1])/d,(t*u[0]-s*v[0])/d])
      if(p.mode==='circumcenter')return position(O,ps,zh?' · 外心':' · circumcenter')
      if(p.mode==='orthocenter')return position(minus(times(G,3),times(O,2)),ps,zh?' · 垂心':' · orthocenter')
      throw Error('Use centroid, circumcenter or orthocenter')
    }
    if(kind==='circle'||kind==='orbit'){
      const C=point(p.center)
      const parent=kind==='orbit'&&p.circle!==undefined?resolve(p.circle):undefined
      if(parent&&(parent.part.kind!=='circle'||parent.part.center!==p.center))throw Error('An orbit must use the source circle center')
      if([parent,p.r,p.through].filter(k=>k!==undefined).length!==1)throw Error('Specify one radius, through-point or source circle')
      const T=p.through?point(p.through):undefined
      const r=parent?.r??(T?length(minus(T,C)):scalar('r'))
      if(!(r>0))throw Error('A circle must have positive radius')
      if(kind==='orbit')return position(around(C,r,scalar('angle')),[C,plus(C,[r,0])],' · '+n(scalar('angle'))+'°')
      return {part:p,ps:[C],r,via:T?[T]:undefined,note:id+' · r = '+n(r),caption:zh?'半径':'Radius',value:r}
    }
    if(kind==='polygon'){
      const ids=asList(p.points,3),ps=ids.map(point)
      if(new Set(ids).size!==ids.length)throw Error('Name each vertex once')
      // A constrained vertex can reach an endpoint. The limiting triangle has area zero.
      if(ps.length>3)checkPolygon(ps)
      const area=Math.abs(ps.reduce((s,P,i)=>s+det(minus(P,ps[0]!),minus(ps[(i+1)%ps.length]!,ps[0]!)),0))/2
      const caption=zh?'面积':'Area'
      return {part:p,ps,value:area,caption,note:ids.join('')+' · '+caption+' = '+n(area)}
    }
    if(kind==='angle'){
      const A=point(p.from),B=point(p.at),C=point(p.to),v=nonzero(minus(A,B),id),w=nonzero(minus(C,B),id)
      const deg=Math.atan2(Math.abs(det(v,w)),dot(v,w))*180/Math.PI
      return {part:p,ps:[A,B,C],note:'∠'+String(p.from)+String(p.at)+String(p.to)+' = '+n(deg)+'°',caption:zh?'夹角 / °':'Angle / °',value:deg}
    }
    if(kind==='vector'){
      const from=p.from!==undefined?point(p.from):origin
      if(p.to!==undefined&&(p.x!==undefined||p.y!==undefined))throw Error('A vector needs components or a tip, not both')
      const v=p.to===undefined?free():minus(point(p.to),from)
      return {part:p,ps:[from,plus(from,v)],note:id+' = '+xy(v)+' · |'+id+'| = '+n(length(v)),value:length(v),caption:zh?'长度':'Length'}
    }
    if(kind==='combine'){
      const a=vector(p.u),b=vector(p.v)
      const caption=zh?'内积':'Dot product'
      if(p.op==='dot')return {part:p,ps:[origin,a,b],value:dot(a,b),caption,note:p.u+' · '+p.v+' = '+n(dot(a,b))}
      let v:XY
      if(p.op==='project')v=times(nonzero(b,id),dot(a,b)/dot(b,b))
      else if(p.op==='sum'||p.op==='difference')v=plus(times(a,p.a===undefined?1:scalar('a')),times(b,(p.op==='sum'?1:-1)*(p.b===undefined?1:scalar('b'))))
      else throw Error('Use sum, difference, dot or project')
      const via=p.op==='project'?[a,b]:[times(a,p.a===undefined?1:scalar('a')),minus(v,times(a,p.a===undefined?1:scalar('a')))]
      return {part:p,ps:[origin,v],via,note:id+' = '+xy(v),value:length(v),caption:zh?'长度':'Length'}
    }
    if(kind==='matrix'){
      const ids=asList(p.on)
      const a=scalar('a'),b=scalar('b'),c=scalar('c'),d=scalar('d')
      const via=ids.map(vector),ps=via.map(([x,y]):XY=>[a*x+b*y,c*x+d*y]),value=a*d-b*c
      return {part:p,ps,via,images:ids,value,caption:zh?'行列式':'Determinant',
        note:'det '+id+' = '+n(value)+' · '+ids.map((name,i)=>name+'′ '+xy(ps[i]!)).join('  ')}
    }
    throw Error('Unknown geometry part '+kind)
  }
  return parts.map(p=>resolve(p.id))
}
