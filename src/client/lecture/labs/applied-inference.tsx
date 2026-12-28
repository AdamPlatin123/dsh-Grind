import {groups,pairs} from '../../../model/lecture/labs/applied-inference.js'
import {digits} from '../../../model/lecture/physics/controls.js'
import {Guide,Pin,Drag,spot,warm,teal,blue,muted,ink,faint,paper,type SceneProps} from './paper.js'
import {Label,Options} from './step-paper.js'
import {space,plane} from './plot-paper.js'

export {Update} from './m17-update.js'
type Group=ReturnType<typeof groups>
type Props={a:Group;zh:boolean;w:number;h:number;l:number;top:number;compact:boolean}
const ptext=(p:number)=>p?digits(p,p<1e-5?5:7):'< 1e−300'

// 整体检验始终用 α。三个两两检验共用另一道门槛。对照下两面板共用横尺。
function Contrasts({a,zh,w,h,l,top,compact,alpha,correct,scale}:Props&{alpha:number;correct:number;scale:number}){
  const mid=(w+l)/2,width=w-l
  const gap=compact?28:39,base=top+(compact?17:31)
  const start=l+(compact?103:88),end=w-(compact?106:89)
  const X=(p:number)=>start+(end-start)*p/scale
  const cutoff=(zh?'每对 ':'Per pair ')+digits(a.threshold,7)
  const count=a.ps.filter(v=>v<a.threshold).length
  const header=a.part>=2?(zh?'整体检验':'Overall')+'  F = '+digits(a.F,6)+'   ·   α = '+alpha:
    a.part===1?(zh?'虚线标出总均值 ':'Dashed line at pooled mean ')+digits(a.mean,6):
      (zh?'空心点是组均值':'Open circles mark group means')
  return <g>
    <Label x={mid} y={top-4} width={width-6} text={header} size={16} strong tone={ink} id="test"/>
    {[a.tail,...a.ps].map((v,j)=>{
      const [u,b]=pairs[j-1]??[0,0]
      const name=j?'ABC'[u]+'–'+'ABC'[b]:zh?'整体 p':'Global p'
      const y=base+gap*j,bound=j?a.threshold:alpha,tone=v<bound?warm:j?teal:blue
      const ready=j?a.part>=3:a.part>=2
      return <g key={j}>
        <Label x={(l+start)/2} y={y+5} width={start-l-7} text={name} size={16} tone={ready?tone:muted} strong={ready}/>
        <rect x={start} y={y-6} width={end-start} height={12} fill={faint}/>
        <rect x={start} y={y-8} width={X(bound)-start} height={16} fill={warm} opacity={.16}/>
        {ready&&<g {...spot('pval'+j,name+' · '+ptext(v))}>
          <Guide x={start} y={y} u={X(v)} v={y} color={tone} width={3} dash={false}/>
          <circle cx={X(v)} cy={y} r={5.2} stroke={paper} strokeWidth={1.6} fill={tone}/>
        </g>}
        <Guide x={X(bound)} y={y-10} u={X(bound)} v={y+10} color={ink} width={1.9} dash={false}/>
        <Label x={(end+w)/2} y={y+5} width={w-end-8} text={ready?ptext(v):'—'}
          size={16} strong={ready} tone={ready?tone:muted} id={j?'contrast'+j:'p'}/>
      </g>
    })}
    <Label x={mid} y={h-(compact?57:70)} width={width-4} size={16} tone={muted}
      text={cutoff+(a.part===3?(zh?'  ·  低于阈值 ':'  ·  Below ')+count+' / 3':'')} id="cut"/>
    <Options x={l+5} w={width-10} y={h-(compact?17:28)} control="correct" selected={correct}
      items={zh?['每对用 α','每对用 α / 3']:['Each at α','Bonferroni α / 3']}/>
  </g>
}

function Deviance({a,zh,w,h,l,top,compact,scale}:Props&{scale:number}){
  const mid=(w+l)/2,width=w-l
  const start=l+62,end=w-92,base=top+(compact?33:48),gap=compact?32:39
  const stat='G² = '+digits(a.deviance,6)
  const result=a.small?(zh?'期望数小于 5，不报近似 p':'Expected < 5 · no p estimate'):
    (zh?'近似 p ':'Approx. p ')+ptext(a.chi)
  return <g>
    <Label x={l+width*.34} y={top} width={width*.61} text={zh?'对 G² 的贡献':'Part of G²'} tone={muted} size={16}/>
    <Label x={w-46} y={top} width={85} text="logit" tone={muted} size={16}/>
    {a.pieces.map((d,j)=>{
      const y=base+gap*j
      return <g key={j}>
        <Label x={l+29} y={y+5} width={54} text={'ABC'[j]!} size={17} strong tone={blue}/>
        <rect x={start} y={y-6} width={end-start} height={12} fill={faint}/>
        {a.part>=2&&<rect x={start} y={y-6} width={(end-start)*Math.max(0,d)/scale} height={12} fill={teal}
          {...spot('piece'+j,'G² · '+'ABC'[j]+' '+digits(d,6))}/>}
        <Label x={w-46} y={y+5} width={87} text={a.part===3?a.logits[j]!:'—'} tone={teal} size={16}/>
      </g>
    })}
    {a.part>=2&&<g>
      <Label x={mid} y={h-52} width={width-10} size={18} strong text={stat} id="test"/>
      <Label x={mid} y={h-19} width={width-10} size={17} tone={a.small?warm:ink} text={result} id="p"/>
    </g>}
  </g>
}

export function GroupMeans({p,t,zh,compact=false,counterpart}:SceneProps){
  const {w,h}=space(compact),a=groups(p,t),b=a.binary
  const c=counterpart&&!!counterpart.binary===b?groups(counterpart,t):a
  const l=compact?0:294,room=compact?w:l
  const top=compact?(b?85:75):86,base=compact?(b?146:157):208
  const lo=b?0:Math.min(...[a,c].map(g=>Math.min(...g.means)-g.s*1.34))
  const hi=b?Math.max(a.n,c.n):Math.max(...[a,c].map(g=>Math.max(...g.means)+g.s*1.34))
  const g=plane(w,h,-.5,2.5,lo,hi,{top,bottom:h-base,left:compact?49:46,right:w-room+8}),{X,Y}=g
  const spread=(zh?'组内标准差 ':'Within SD ')+digits(a.s,5)
  const sum=(zh?'组间平方和 ':'Between SS ')+digits(a.between,5)+'  ·  '+(zh?'组内 ':'Within ')+digits(a.within,5)
  const common=b?a.pool*a.n:a.mean
  const sizes=(zh?'每组 ':'n = ')+a.n+(zh?' 次 · 共用成功率 ':' · pooled ')+digits(a.pool,5)
  const scale=Math.max(a.tail,c.tail,...a.ps,...c.ps,p.alpha!,counterpart?.alpha??0)*1.06
  const props={w,h,l,a,zh,compact,top:compact?204:64}
  return <g>
    <Options x={8} w={w-16} y={20} selected={p.binary!} control="binary" items={zh?['连续值','成功次数']:['Continuous','Counts']}/>
    {b&&a.invalid?<Label x={w/2} y={h/2} width={w-12} text={zh?'成功次数不能大于试验次数。':'Successes exceed the number of trials.'} tone={warm}/>:<>
      <Label x={room/2} y={compact?56:60} width={room-10} size={16} text={b?sizes:compact&&a.part>=2?sum:spread} tone={muted}/>
      {!compact&&!b&&<g>
        <Label x={room/2} y={266} width={room-8} size={16} text={(zh?'组间平方和 ':'Between SS ')+digits(a.between,6)} tone={warm}/>
        <Label x={room/2} y={292} width={room-8} size={16} text={(zh?'组内平方和 ':'Within SS ')+digits(a.within,6)} tone={teal}/>
      </g>}
      {[lo,hi].map(v=><g key={v}>
        <Guide x={g.l} y={Y(v)} u={g.r} v={Y(v)} color={faint}/>
        <Label x={g.l/2} y={Y(v)+5} width={g.l-4} text={digits(v,3)} size={15} tone={muted}/>
      </g>)}
      {t>=2&&<Guide x={g.l} y={Y(common)} u={g.r} v={Y(common)} color={warm} width={1.8}/>}
      {a.means.map((m,i)=>{
        const value=b?a.hits[i]!:m,x=X(i),y=Y(value),key=['a','b','c'][i]!
        const k=b?['left','mid','right'][i]!:key,title='ABC'[i]+'  '+digits(value,6)
        return <g key={k}>
          {b?<rect x={x-16} y={y} width={32} height={g.b-y} fill={blue} fillOpacity=".25"/>:<>
            <Guide x={x} y={Y(m-a.s)} u={x} v={Y(m+a.s)} color={teal} width={1.9} dash={false}/>
            {[-1,1].map(j=><circle key={j} cx={x} cy={Y(m+j*a.s)} fill={teal} r={4.5}/>)}
          </>}
          {t>=2&&<g>
            <Guide x={x+19} y={y} u={x+19} v={Y(common)} color={warm} width={3.1} dash={false}/>
            <Guide x={x-10} y={y} u={x+19} v={y} width={2} dash={false} color={blue}/>
          </g>}
          <Pin x={x} y={y} outline color={blue} r={6.8} id={'group'+k} word={title}/>
          <Drag cx={x} cy={y} r={18} fixed control={k} value={(_,v)=>b?Math.min(a.n,g.v(v)):g.v(v)} at="end"/>
          <Label x={x} y={g.b+(b?31:20)} width={g.sx-4} size={16} text={title} tone={blue} strong/>
        </g>
      })}
      {b?<Deviance {...props} scale={Math.max(1e-10,...a.pieces,...c.pieces)}/>:<Contrasts {...props} alpha={p.alpha!} correct={p.correct!} scale={scale}/>}
    </>}
  </g>
}
