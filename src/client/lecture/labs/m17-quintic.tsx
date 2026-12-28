import {permutations} from '../../../model/lecture/labs/constructions-roots.js'
import {Tag,Guide,Arrow,MathLine,spot,seq,ink,muted,blue,teal,warm,faint,paper,type SceneProps} from './paper.js'
import {Label,Options,Tap} from './step-paper.js'
import {space,plane} from './plot-paper.js'

// 左图只画数值根。右图的箭头连接的是编号，底下一行逐步保留 3 号根的像。
export function Quintic({p,t,compact,zh}:SceneProps){
  const {w,h}=space(compact),a=permutations(p,t),unity=!!p.unity
  const depth=Math.min(5,Math.floor(t)),last=Number(a.perm[3]),done=t>=6
  const g=plane(w,h,-1.88,1.88,-1.8,1.8,{equal:true,left:4,right:w*.519,top:compact?91:73,bottom:compact?159:114})
  const {X,Y}=g,real=a.points.filter(v=>v.y===0).length
  const mid=w*.744,dx=Math.min(57,w*.096),x=(j:number)=>mid+(j-2)*dx
  const y=compact?147:95,z=compact?201:159,trail=compact?291:247
  const pad=compact?109:142,skip=(w-pad-9)/6,U=(k:number)=>pad+skip*(k+.5)
  const dir=(zh?'跟着 3 号':'Track 3'),images=[3]
  for(let j=0;j<depth;j++)images.push(Number(a.map[images[j]!]))
  const at=(k:number)=>zh?'做 '+k+' 次':'Step '+k
  const count=(zh?'共 '+a.points.length+' 个根，'+real+' 个实根':a.points.length+' roots · '+real+' real')
  const series=(zh?'导出列的阶数   ':'Derived orders   ')+a.orders.join('  →  ')
  const result=a.solvable?(zh?'只剩恒等，根式可解':'Identity reached · solvable by radicals'):
    (zh?'停在 '+a.orders.at(-1)+'，根式不可解':'Stuck at '+a.orders.at(-1)+' · no solution by radicals')
  return <g>
    <Options x={4} y={23} w={compact?w-8:w*.569} control="operation" at="keep" selected={p.operation!}
      items={zh?['共轭','循环生成元','恒等']:['Conjugate','Generator','Identity']}/>
    <Options x={compact?3:w*.588} y={compact?66:23} w={compact?195:w*.404} control="unity" selected={p.unity!}
      items={zh?['含一次项','单位根']:['Linear term','Unity']}/>
    <MathLine x={compact?300:w*.244} y={compact?60:55} w={compact?190:280} h={31} size={17}
      math={unity?'x^5-1=0':'x^5-4x+2=0'}/>
    <Guide x={g.l} y={Y(0)} u={g.r} v={Y(0)} dash={false}/>
    <Guide x={X(0)} y={g.t} u={X(0)} v={g.b} dash={false}/>
    <Tag x={g.r-7} y={Y(0)+20} color={muted} size={15}>Re</Tag>
    <Tag x={X(0)-(compact?27:29)} y={g.t+(compact?4:14)} color={muted} size={15}>Im</Tag>
    {unity&&<circle cx={X(0)} cy={Y(0)} r={g.sx} stroke={faint} fill="none" strokeWidth={1.7}/>}
    {p.operation===0&&a.points.map((v,i)=>v.y>0&&<Guide key={i} x={X(v.x)} y={Y(v.y)}
      u={X(v.x)} v={Y(-v.y)} color={i===3||a.map[i]==='3'?teal:faint}/>)}
    {a.points.map((v,i)=>{
      const cx=X(v.x),cy=Y(v.y),on=i===3,hit=i===last
      const tone=on?blue:hit?teal:ink
      const shift=v.y===0?0:unity&&v.x<0?-19:19
      const title=(zh?'根 ':'Root ')+i+'  ('+Number(v.x.toFixed(6))+', '+Number(v.y.toFixed(6))+')'
      return <g key={i} {...spot('root'+i,title)}>
        {hit&&<circle cx={cx} cy={cy} r={10} stroke={teal} fill="none" strokeWidth={2.4}/>}
        <circle cx={cx} cy={cy} r={on||hit?6:4.8} stroke={paper} strokeWidth={1.3} fill={tone}/>
        <Tag x={cx+shift} y={cy+(shift?6:hit?-14:-9)} size={17} strong={on||hit} color={tone}>{i}</Tag>
      </g>
    })}
    <Label x={mid} y={compact?106:59} width={w*.47} text={zh?'做 '+depth+' 次，'+a.fixed+' 个不动':depth+'× · fixed '+a.fixed+' / 5'}
      size={17} tone={ink} id="fixed"/>
    {seq(5).map(i=>{
      const j=Number(a.perm[i]),follow=i===3
      return <g key={i} {...spot('image'+i,i+' → '+j)}>
        <Arrow x1={x(i)} y1={y+15} x2={x(j)} y2={z-15} color={follow?blue:i===j?muted:teal}
          width={follow?3.4:i===j?1.6:2.3} dashed={i!==j&&!follow}/>
        {follow&&<circle cx={x(i)} cy={y} r={14} fill={blue}/>}
        {last===i&&<circle cx={x(i)} cy={z} r={14} fill={teal} fillOpacity={.1} stroke={teal} strokeWidth={2.2}/>}
        <Tag x={x(i)} y={y+6} size={18} color={follow?paper:ink} strong={follow}>{i}</Tag>
        <Tag x={x(i)} y={z+6} size={18} color={last===i?teal:ink} strong={last===i}>{i}</Tag>
      </g>
    })}
    <Label x={w*.243} y={compact?256:224} width={w*.464} text={count} tone={ink} size={16} id="count"/>
    <Label x={mid} y={compact?254:211} width={w*.46} text={(zh?'3 号送到 ':'3 maps to ')+last} id="follow"
      tone={teal} size={18} strong/>
    <Label x={pad/2} y={trail+6} width={pad-8} text={dir} size={17} tone={blue}/>
    {seq(6).map(i=>{
      const mark=images[i],here=i===depth,cx=U(i)
      return <g key={i}>
        {i>0&&<Arrow x1={U(i-1)+14} y1={trail} x2={cx-14} y2={trail}
          width={1.9} color={i<=depth?blue:faint} dashed={i>depth}/>}
        {here&&<circle cx={cx} cy={trail} r={14} fill={teal} fillOpacity={.09} stroke={teal} strokeWidth={2}/>}
        {mark===undefined?<circle cx={cx} cy={trail} r={4} fill={faint}/>:
          <Tag x={cx} y={trail+6} size={18} color={here?teal:blue} strong id={'move'+i} word={at(i)+' · 3 → '+mark}>{mark}</Tag>}
        <Tap x={cx} y={trail} value={i} label={at(i)} control="time" w={skip-2} h={39}/>
      </g>
    })}
    {done?<g>
      <Label x={compact?w/2:w*.26} y={compact?342:h-21} size={17} width={compact?w-16:w*.494}
        text={series} id="series" tone={ink}/>
      <Label x={compact?w/2:w*.75} y={compact?h-16:h-21} size={17} width={compact?w-18:w*.487} strong
        text={result} tone={a.solvable?teal:warm} id="radical"/>
    </g>:<g>
      <Label x={compact?w/2:w*.26} y={compact?340:h-21} width={compact?w-15:w*.5} size={16} tone={muted}
        text={zh?'点编号回看每次置换':'Tap the row to replay a step'}/>
      <Label x={compact?w/2:w*.75} y={compact?h-16:h-21} width={compact?w-15:w*.48} size={17} tone={blue}
        text={zh?'检验整个群  →':'Test the whole group  →'} strong/>
      <Tap x={compact?w/2:w*.75} y={h-21} w={w*.56} h={38} value={7} control="time"
        label={zh?'检验整个群':'Test the whole group'}/>
    </g>}
  </g>
}
