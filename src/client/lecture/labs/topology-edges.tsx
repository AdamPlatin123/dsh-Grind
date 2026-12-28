import {party,edgeID,flows,lanes} from '../../../model/lecture/labs/topology-edges.js'
import {Arrow,Tag,Guide,seq,spot,muted,teal,blue,warm,faint,ink,type SceneProps} from './paper.js'
import {Options,Label,Tap,Tile} from './step-paper.js'
import {clean,space} from './plot-paper.js'

const name=(i:number)=>String.fromCharCode(65+i)
export function Party({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=party(p),r=compact?85:76,cx=w*.325,cy=h*.453
  const X=(i:number)=>cx+r*Math.sin(2*Math.PI*i/a.n),Y=(i:number)=>cy-r*Math.cos(2*Math.PI*i/a.n)
  const main=a.major.slice(0,3),summary=t<4?(zh?'找同色三角形':'Find a triangle'):(zh?'同色三角形 ':'Triangles ')+a.triangles.length
  const side=w*.796,W=w*.38
  const witness=t===4?a.witness:main
  const proofX=(i:number)=>side+(i===0?0:i===1?-1:1)*W*.27
  const proofY=(i:number)=>h*(i?.632:.497)
  return <g>
    <Options control="six" x={w*.125} y={26} w={w*.75} selected={p.six!} items={zh?['5 人','6 人']:['Five','Six']}/>
    {a.edges.map(({a:u,b:v,red,index})=>{
      const on=t<1||t>=4?a.witness.includes(u)&&a.witness.includes(v)&&t===4:
        t<2?u===a.v||v===a.v:[...main,a.v].includes(u)&&[...main,a.v].includes(v)
      const word=name(u)+name(v)+(red?zh?' 实线':' solid':zh?' 虚线':' dashed')
      return <g opacity={on?1:t<1?.84:.29} key={index} {...spot('edge'+index,word)}>
        <Guide x={X(u)} y={Y(u)} u={X(v)} v={Y(v)} width={on?4:2} color={red?warm:blue} dash={!red}/>
      </g>
    })}
    {seq(a.n).map(i=>{
      const x=X(i),y=Y(i)
      return <g key={i}>
        <Tile x={x} y={y} round w={35} h={35} value={name(i)} lit={i===a.v} tone={i===a.v?teal:ink} id={'node'+i} word={name(i)}/>
        <Tap x={x} y={y} w={49} label={name(i)} control="pivot" value={i===5?0:i+1} at="keep"/>
      </g>
    })}
    <Label x={side} y={h*.207} width={W} text={name(a.v)+(zh?' 的邻居':' neighbors')} size={17}/>
    {[a.friends,a.others].map((v,i)=>{
      const y=h*(.284+.074*i),x=side-W*.4
      return <g key={i}>
        <Guide x={x} y={y-5} u={x+26} v={y-5} color={i?blue:warm} dash={!!i} width={3}/>
        <Label x={side+18} y={y} width={W-46} text={v.length?v.map(name).join(' '):'∅'} size={18} tone={i?blue:warm}/>
      </g>
    })}
    {t>=2&&witness.length===3&&<g>
      {witness.map((v,i)=>{
        const j=(i+1)%3,red=a.red(v,witness[j]!)
        return <Guide key={i} x={proofX(i)} y={proofY(i)} u={proofX(j)} v={proofY(j)}
          color={red?warm:blue} dash={!red} width={3}/>
      })}
      {witness.map((v,i)=><Tile key={v} x={proofX(i)} y={proofY(i)} w={26} h={26} round
        value={name(v)} tone={v===a.v?teal:ink} lit={v===a.v} id={'proof'+v} word={name(v)}/>)}
    </g>}
    <Label x={side} y={h*.423} width={W} text={(zh?'同类对 ':'Pairs ')+a.friends.length*(a.friends.length-1)/2+' + '+a.others.length*(a.others.length-1)/2+' = '+a.same} size={16} tone={muted}/>
    <Label x={side} y={h*.753} width={W} text={summary} size={18} strong id="tri"/>
    {a.around.map((i,j)=>{
      const x=(j+.5)*w/a.around.length,y=h-36,c=a.red(a.v,i)?warm:blue,k=edgeID(a.v,i)
      const text=name(a.v)+name(i)
      return <g key={i}>
        <Guide x={x-19} y={y-11} u={x+19} v={y-11} color={c} dash={!a.red(a.v,i)} width={3}/>
        <Tag x={x} y={y+14} size={18} color={c}>{text}</Tag>
        <Tap x={x} y={y} w={w/a.around.length} h={54} control="pattern" value={p.pattern!^(1<<k)} label={(zh?'换色 ':'Switch ')+text}/>
      </g>
    })}
  </g>
}

export function Flow({p,t,zh,compact,counterpart}:SceneProps){
  const {w,h}=space(compact),a=flows(p,t),end=t===5,route=a.last?.path??[]
  const ys=[h*.463,76,h-99,h*.463],xs=[38,w*.5,w*.5,w-38],names=['S','A','B','T']
  const previous=flows(p,Math.max(0,a.stage-1))
  const capacity=Math.max(1,...a.cap,...(counterpart?flows(counterpart,t).cap:[]))
  const cutX=(i:number)=>w*(a.cut.S[i]?.833:.167),middle=h*.463
  const desc=end?(zh?'最小割 ':'Min cut ')+clean(a.cut.size):(a.last?(route.includes(-5)?'S → B → A → T':route.map(j=>names[lanes[j-1]![0]]).join(' → ')+' → T')+'   +'+clean(a.last.add):zh?'流量 / 容量':'Flow / capacity')
  return <g>
    <Options x={18} y={24} w={w-36} items={zh?['先直走','先过中间']:['Direct first','Cross first']} selected={p.cross!} control="cross"/>
    {end&&<path d={`M${cutX(1)} 51V${middle-49}L${cutX(2)} ${middle+49}V${h-71}`}
      stroke={warm} strokeWidth={2.2} strokeDasharray="5 5" fill="none" {...spot('cut',zh?'分开源点与汇点':'Cut separating S and T')}/>}
    {lanes.map(([u,v],i)=>{
      const rev=!end&&route.includes(-i-1),on=end?a.cut.edges[i]:route.includes(i+1)||rev
      const dx=xs[v]!-xs[u]!,dy=ys[v]!-ys[u]!,d=Math.hypot(dx,dy),sign=rev?-1:1
      const from=rev?v:u,to=rev?u:v,x1=xs[from]!+sign*dx*21/d,y1=ys[from]!+sign*dy*21/d
      const x2=xs[to]!-sign*dx*21/d,y2=ys[to]!-sign*dy*21/d
      const x=(x1+x2)/2+(i===4?53:0),y=(y1+y2)/2+(i===4?0:dy*(i>1?-1:1)>0?47:-48)
      const color=on?end?warm:!a.last?.add?muted:rev?warm:blue:muted,key=['sa','sb','at','bt','ab'][i]!
      const word=(i===4?'AB ':'')+clean(a.values[i]!)+ ' / '+clean(a.cap[i]!)
      return <g key={i}>
        <Arrow x1={x1} y1={y1} x2={x2} y2={y2} dashed={rev} color={color} width={on?3.6:1.85}/>
        <Label x={x} y={y+5} width={84} text={word} tone={color} size={17} strong={!!on}/>
        {a.cap[i]!>0&&<Guide x={x-35} y={y+13} u={x-35+70*a.cap[i]!/capacity} v={y+13} color={faint} width={5} dash={false}/>}
        {a.values[i]!>0&&<Guide x={x-35} y={y+13} u={x-35+70*a.values[i]!/capacity} v={y+13} color={teal} width={5} dash={false}/>}
        {rev&&previous.values[i]!==a.values[i]&&<Guide x={x-35+70*a.values[i]!/capacity} y={y+13}
          u={x-35+70*previous.values[i]!/capacity} v={y+13} color={warm} width={4}/>}
        <g {...spot(key,names[u]+' → '+names[v]+'  '+word)}>
          <Tap x={x} y={y} w={85} h={42} control={key} value={Math.min(1e9,a.cap[i]!+1)} label={key.toUpperCase()+' +1'} at="keep"/>
        </g>
      </g>
    })}
    {names.map((v,i)=><Tile x={xs[i]!} y={ys[i]!} value={v} id={'node'+i} key={i} round w={40} h={40}
      tone={end?a.cut.S[i]?teal:warm:i===0||i===3?blue:ink} lit={end&&a.cut.S[i]!} word={v}/>)}
    {!end&&route.includes(-5)&&<Label x={w*.33} y={middle+6} size={17} width={w*.29}
      text={(zh?'撤回 ':'Undo ')+clean(previous.values[4]!-a.values[4]!)} tone={warm}/>}
    <Guide x={20} y={h-64} u={w-20} v={h-64} dash={false} color={faint}/>
    <Label x={w*.31} y={h-39} width={w*.59} text={desc} size={18} tone={end?warm:muted}/>
    <Label x={w*.79} y={h-39} width={w*.39} text={(zh?'总流量 ':'Flow ')+clean(a.total)} size={19} tone={teal} strong id="total"/>
    {!end&&<Label x={w/2} y={h-11} width={w-14} tone={muted} size={15}
      text={zh?'绿条为流量，灰底为容量':'Green = flow · gray track = capacity'}/>}
    {end&&<Label x={w/2} y={h-11} width={w-18} text={(zh?'四种割  ':'Cuts  ')+a.cuts.map(c=>clean(c.size)).join('   ·   ')} tone={muted} size={16}/>}
  </g>
}
