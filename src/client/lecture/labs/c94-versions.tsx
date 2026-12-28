import {btree,ledger} from '../../../model/lecture/labs/database.js'
import {Tag,Guide,Arrow,spot,seq,blue,muted,teal,warm,ink,paper,faint,amber,type SceneProps} from './paper.js'
import {Tile,Label,Tap,Options} from './step-paper.js'
import {space} from './plot-paper.js'

export function BPlus({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=btree(p,t),i=Math.floor(t),scan=i>=10,more=p.lo!<=p.hi!
  const split=a.split>0,insert=a.keys[i-1],capacity=2*p.order!,n=a.leaves.length
  const before=split?btree(p,i-1).leaves[a.split-1]!:null
  const step=(w-8)/n,X=(j:number)=>4+step*(j+.5),root=compact?95:76,mid=compact?216:173
  const sep=Math.min(99,step*.94),R=(j:number)=>w/2+(j-(n-2)/2)*sep
  const long=a.leaves.some(l=>l.some(k=>String(k).length>3))
  const rows=compact&&long&&n>1?Math.min(4,Math.ceil(capacity/Math.max(1,Math.floor((step-24)/57)))):2
  const cols=Math.ceil(capacity/rows),dy=Math.min(compact?44:36,(compact?136:108)/rows)
  const dx=Math.min(79,(step-27)/cols),span=dx*cols+7,top=mid-dy*rows/2
  const Xkey=(j:number,k:number)=>X(j)+(k%cols-(cols-1)/2)*dx
  const title=i===0?(zh?'等待插入':'Ready to insert'):
    scan?(zh?'闭区间 ':'Range ')+'['+p.lo+', '+p.hi+']':
    (a.duplicate?(zh?'跳过重复键 ':'Skip duplicate '):(zh?'插入 ':'Insert '))+insert
  const history=before?(zh?'原页 ':'Was ')+'['+before.join('  ')+']　+ '+insert:title
  const found=a.matches.join('  ')||'—',first=scan&&more?a.first:a.page
  const summary=(zh?'分裂 ':'Splits ')+a.splits+(zh?'　改写页次 ':'　Page edits ')+a.writes+
    (zh?'　扫描叶页 ':'　Leaves read ')+a.visits
  return <g>
    <Label x={w/2} y={25} text={history} width={w-20} size={18} tone={blue} strong id="operation"/>
    {n>1?<g>
      {a.leaves.map((_,j)=>{
        const chosen=j===first,x=w/2+(j-(n-1)/2)*sep
        return <g key={j}>
          <Guide x={x} y={root} u={X(j)} v={top-7} color={chosen?blue:faint} dash={!chosen} width={chosen?2.4:1.6}/>
          {chosen&&<path fill={blue} d={'M'+X(j)+' '+(top-2)+'l-5 -8h10Z'}/>}
        </g>
      })}
      {a.sep.map((v,j)=>{
        const copy=j+1===a.split,eq=scan&&more&&p.lo===v
        return <Tile key={j} x={R(j)} y={root} w={sep-4} h={34} value={v}
          id={'separator'+j} word={(zh?'根分隔键 ':'Root separator ')+v} tone={copy?warm:blue} lit={copy||eq} size={18}/>
      })}
      {split&&<Arrow x1={Xkey(a.split,0)} y1={top-3} x2={R(a.split-1)} y2={root+19} color={warm} width={2.6} dashed/>}
    </g>:<Label x={w/2} y={root+5} width={w-14} size={17} tone={muted}
      text={(zh?'已占用 ':'Occupied ')+a.leaves[0]!.length+' / '+capacity}/>}
    {a.leaves.map((leaf,j)=>{
      const x=X(j),seen=scan&&j>=a.first&&j<a.first+a.visits,active=j===a.page
      return <g key={j}>
        <rect x={x-span/2} y={top-3} width={span} height={dy*rows+6} rx={6} fill={paper}
          stroke={active?blue:seen?teal:faint} strokeWidth={active?2.6:1.8}/>
        {seq(capacity).map(k=>{
          const u=Xkey(j,k),y=top+(Math.floor(k/cols)+.5)*dy,v=leaf[k]
          if(v===undefined)return <path key={k} d={'M'+(u-dx*.31)+' '+y+'h'+dx*.62} stroke={faint} strokeDasharray="3 4" strokeWidth={2}/>
          const copy=j===a.split&&k===0,hit=a.matches.includes(v),on=!scan&&v===insert
          return <g key={k}>
            {(copy||hit||on)&&<rect x={u-dx/2+1} y={y-dy/2+1} width={dx-2} height={dy-2} rx={4}
              fill={copy?warm:on?blue:teal} opacity={.16}/>}
            <Label x={u} y={y+6} text={String(v)} width={dx-2} size={18} id={'leaf'+v}
              tone={copy?warm:on?blue:hit?teal:ink} strong={copy||on||hit}/>
            <Tap x={u} y={y} w={dx} h={dy} control="lo" value={v} label={(zh?'下界 ':'Lower bound ')+v}/>
          </g>
        })}
        {j<n-1&&<Arrow x1={x+span/2+2} y1={mid} x2={X(j+1)-span/2-2} y2={mid}
          color={seen&&j<a.page?teal:muted} width={2.1}/>}
      </g>
    })}
    <Label x={w/2} y={h-(compact?72:61)} width={w-12} size={18} tone={split?warm:teal} strong id="effect"
      text={scan?(zh?'找到 ':'Found ')+found:split?(zh?'右叶首键 '+a.sep[a.split-1]+' 留在叶里，向上复制':
        'Copy '+a.sep[a.split-1]+' up · keep it in the right leaf'):
        (zh?'每片上限 ':'Leaf capacity ')+capacity}/>
    <Label x={w/2} y={h-22} width={w-14} size={17} text={summary} tone={muted} id="work"/>
  </g>
}

export function Snapshot({p,t,zh,compact}:SceneProps){
  const {w,h}=space(compact),a=ledger(p,t),total=a.a+a.b,changed=a.combined!==null&&a.combined!==total
  const fy=compact?33:26,Y=(i:number)=>compact?119+i*67:93+i*53,U=w*.35,V=w*.66
  const result=compact?285:228,front=t>=1,back=a.second!==null,source=Number(a.after)
  const label=(j:number)=>j===1?(zh?'读 A':'Read A'):j===2?(zh?'转账':'Write'):j===a.commit?'COMMIT':(zh?'读 B':'Read B')
  const tone=changed?warm:blue
  return <g>
    <Guide x={w*.125} y={fy} u={w*.875} v={fy} color={faint} dash={false}/>
    {[1,2,3,4].map(j=>{
      const x=w*(j-.5)/4,commit=j===a.commit,read=j===1||j===a.read,lit=j===Math.floor(t)
      return <g key={j} {...spot('step'+j,label(j))}>
        <rect x={x-w*.108} y={fy-16} width={w*.216} height={32} rx={5}
          fill={lit?amber:paper} stroke={commit?teal:faint} strokeDasharray={t<j?'4 4':undefined} strokeWidth={commit?2.2:1.5}/>
        <Label x={x} y={fy+6} text={label(j)} size={16} strong={lit} tone={t<j?muted:read?blue:teal} width={w*.21}/>
        {commit&&<Tap x={x} y={fy} w={w*.237} h={42} control="late" value={1-p.late!} label={zh?'交换提交时刻':'Move commit'}/>}
      </g>
    })}
    {[[a.a,a.b],[a.privateA,a.privateB]].map(([m,n],i)=>{
      const posted=i===0||a.visible,current=Number(a.visible)===i,row=Y(i)
      const title=i===0?(zh?'原账':'Before'):a.visible?(zh?'提交后':'After'):(zh?'未提交':'Private')
      const known=i===0||t>=2,shade=posted?ink:muted
      return <g key={i} {...spot('ledger'+i,title+(known?'　'+m+' + '+n+' = '+total:''))}>
        <Label x={w*.115} y={row+5} text={title} width={w*.216} tone={current?teal:muted} strong={current} size={16}/>
        {current&&<Guide x={w*.06} u={w*.17} y={row+14} v={row+14} color={teal} width={2.3} dash={false}/>}
        {[m,n].map((v,j)=>{
          const x=j?V:U,selected=j?back&&i===source:!i&&front,val=known?String(v):'—'
          const text=(j?'B ':'A ')+val
          return <g key={j}>
            <rect x={x-w*.112} y={row-19} width={w*.224} height={38} rx={5} fill={selected?amber:paper}
              stroke={selected?blue:faint} strokeWidth={selected?2:1.6} strokeDasharray={posted?undefined:'5 4'}/>
            <Label x={x} y={row+6} width={w*.216} text={text} size={17} strong={selected} tone={selected?blue:shade}/>
          </g>
        })}
        <Tag x={w*.505} y={row+6} size={17} color={shade}>+</Tag>
        <Label x={w*.89} y={row+6} width={w*.218} size={17} tone={current?teal:shade} strong={current} text={known?'= '+total:'—'}/>
      </g>
    })}
    {front&&<g>
      <path d={'M'+U+' '+(Y(0)+20)+'v'+(compact?12:7)+'H'+w*.204+'V'+(result-24)+'H'+U} fill="none" stroke={blue} strokeWidth={2.2}/>
      <Arrow x1={U} y1={result-24} x2={U} y2={result-11} width={2} color={blue}/>
    </g>}
    {back&&<g>
      {source===0&&<path d={'M'+V+' '+(Y(0)+20)+'v'+(compact?12:7)+'H'+w*.793+'V'+(result-24)+'H'+V}
        fill="none" stroke={blue} strokeWidth={2.2}/>}
      <Arrow x1={V} y1={source===0?result-24:Y(1)+20} x2={V} y2={result-11} color={blue} width={2.2}/>
    </g>}
    <Label x={w*.115} y={result+6} width={w*.208} text={zh?'读到':'Reads'} size={17} tone={blue}/>
    {[a.first,a.second].map((v,j)=><Label key={j} x={j?V:U} y={result+6} width={w*.22} size={19} tone={blue}
      id={j?'second':'first'} strong text={String(v??'—')}/>)}
    <Tag x={w*.505} y={result+6} size={17}>+</Tag>
    <Label x={w*.89} y={result+6} width={w*.218} text={'= '+(a.combined??'—')} size={19} tone={tone} strong id="combined"/>
    {back&&<Label x={w/2} y={h-(compact?62:54)} width={w-12} size={17} tone={tone} id="versions"
      text={(a.after?(zh?'跨版本':'Two snapshots'):(zh?'同一版本':'One snapshot'))+
        (zh?'　与总账相差 ':' · difference ')+(a.combined!-total)}/>}
    <Options x={5} w={w-10} y={h-18} control="isolation" selected={p.isolation!}
      items={zh?['读已提交','可重复读']:['Read committed','Repeatable read']}/>
  </g>
}
