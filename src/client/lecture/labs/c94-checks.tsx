import {keysFilm,arithmetic,vectorBlocks,modeFilm,verification,digestFilm} from '../../../model/lecture/labs/messaging-primitives.js'
import {space} from './plot-paper.js'
import {spot,MathLine,Tag,Arrow,Guide,ink,muted,blue,teal,warm,paper,faint,amber,type SceneProps} from './paper.js'
import {Label,Tile,Tap,Options} from './step-paper.js'

export function Blocks({p,t,compact,zh}:SceneProps){
  const {w,h}=space(compact),{i}=modeFilm.at(p,t),ctr=!!p.counter,rows=vectorBlocks(p)
  const Y=(j:number)=>(compact?173:141)+(j-(rows.length-1)/2)*(compact?66:53)
  const box=w*.162,key=w*.346,boxEnd=w*.251,aes=w*.499,join=w*.64,out=w*.853
  return <g>
    <Label x={box} y={23} width={w*.28} text={zh?'全零块':'Zero block'} size={16} tone={muted}/>
    {ctr&&<Label x={w*.374} y={23} width={w*.2} text={zh?'计数器':'Counter'} size={16} tone={blue}/>}
    <Label x={out} y={23} width={w*.29} text={zh?'前 4 字节':'First 4 bytes'} size={16} tone={muted}/>
    {rows.map((row,j)=>{
      const y=Y(j),ready=i>j,active=i===j+1,c=ready?blue:muted,from=ctr?key+w*.046:boxEnd
      const word=(zh?'全零测试块 ':'Zero block ')+(j+1)+' · 16 B'
      const label=(zh?'处理到第 ':'Process through block ')+(j+1)+(zh?' 块':'')
      return <g key={j}>
        <Tag x={w*.034} y={y+6} size={16} color={muted}>{j+1}</Tag>
        <Tile x={box} y={y} w={w*.178} h={31} value="00 × 16" tone={teal} size={16} word={word} id={'plain'+j}/>
        {ctr&&<g>
          <path d={'M'+boxEnd+' '+y+'h6v-23H'+join} fill="none" stroke={ready?teal:faint}
            strokeWidth={2} strokeLinejoin="round"/>
          <Arrow x1={join} y1={y-23} x2={join} y2={y-11} width={2} color={ready?teal:faint}/>
          <Tile x={key} y={y} w={w*.092} h={28} value={row.context!} word={'CTR '+row.context}
            tone={blue} size={17} id={'counter'+j}/>
        </g>}
        <Arrow x1={from+1} x2={aes-w*.066-1} y1={y} y2={y} color={c} width={2}/>
        <Tile x={aes} y={y} w={w*.132} h={31} value="AES" id={'aes'+j} word="AES-128" tone={c} size={16}/>
        {ctr&&<g {...spot('xor'+j,zh?'与输入异或':'XOR with input')}>
          <Arrow x1={aes+w*.066} x2={join-11} y1={y} y2={y} width={2} color={c}/>
          <circle cx={join} cy={y} r={10.5} fill={paper} stroke={c} strokeWidth={1.8}/>
          <path d={'M'+(join-7)+' '+y+'h14m-7 -7v14'} stroke={c} strokeWidth={1.8}/>
        </g>}
        <Arrow x1={ctr?join+11:aes+w*.066} x2={out-w*.136-2} y1={y} y2={y} color={c} width={2}/>
        <Tile x={out} y={y} w={w*.272} h={34} value={ready?row.prefix:'…'} word={ready?row.prefix:'—'}
          tone={teal} empty={!ready} lit={active} size={18} id={'out'+j}/>
        <Tap x={w/2} y={y-3} w={w-8} h={compact?55:48} label={label} control="time" value={j+1}/>
      </g>
    })}
    <Label x={w/2} y={h-55} width={w-16} id="processed" size={17} strong text={(zh?'已处理 ':'Processed ')+i+
      ' / '+rows.length+(zh?' 块':' blocks')+'　'+i*16+' B'+(ctr?(zh?'　⊕ 与原块异或':'　⊕ XOR with input'):'')}/>
    <Options x={0} y={h-17} w={w} items={['ECB','CTR']} control="counter" selected={p.counter!}/>
  </g>
}

export function Keys({p,t,compact,zh}:SceneProps){
  const {w,h}=space(compact),{i}=keysFilm.at(p,t),a=arithmetic(p),rsa=!!p.rsa
  const X=(j:number)=>w*(j?.756:.244),keep=compact?67:55,prep=compact?115:95
  const wires=compact?[167,211]:[136,173],local=compact?266:214,result=compact?320:258
  const publicParams=rsa?'n=55,\\ e=3':'g=5,\\ p=23',values=rsa?[a.sent]:[a.a,a.b]
  const send=rsa?String(a.sent):a.a+' ↔ '+a.b
  const source=(j:number)=>rsa?(j?'d = 27':'m = '+p.message):j?'b = '+p.b:'a = '+p.a
  const formula=(j:number)=>rsa?p.message+'^{3}\\bmod 55='+a.sent:
    '5^{'+(j?p.b:p.a)+'}\\bmod 23='+(j?a.b:a.a)
  const power=(j:number)=>rsa?a.sent+'^{27}\\bmod55':(j?a.a:a.b)+'^{'+(j?p.b:p.a)+'}\\bmod23'
  const stage=(n:number)=>[zh?'看准备过程':'Show preparation',zh?'看传送':'Show transfer',zh?'看本地结果':'Show local result'][n-1]!
  return <g>
    <Label x={w*.27} y={23} width={w*.52} size={16} text={zh?'手算示意，不能用于通信':'Classroom integers only'} tone={muted}/>
    <MathLine x={w*.765} y={18} w={w*.44} h={32} math={publicParams} size={17}/>
    {[0,1].map(j=><g key={j}>
      <Tile x={X(j)} y={keep} w={w*.347} h={34} tone={j?teal:blue} value={source(j)} id={'private'+j} word={source(j)} size={19}/>
      {i>=1&&(!rsa||!j)&&<MathLine x={X(j)} y={prep} w={w*.47} size={compact?16:18} h={35} math={formula(j)}/>}
      {rsa&&j===1&&<Label x={X(j)} y={prep+6} width={w*.44} size={16} text={zh?'接收方保留':'Held by recipient'} tone={muted}/>}
    </g>)}
    <Tap x={w/2} y={prep-7} w={w-18} h={44} label={stage(1)} control="time" value={1}/>
    <g {...(i>=2?spot('send',send):{})}>
      {values.map((v,j)=>{
        const y=rsa?(wires[0]!+wires[1]!)/2:wires[j]!,c=i<2?faint:j?teal:blue
        const distance=compact?45:61,u=X(j)+(j?-distance:distance),to=X(1-j)+(j?distance:-distance)
        return <g key={j}>
          <Arrow x1={u} x2={to} y1={y} y2={y} color={c} width={2.5} dashed={i<2}/>
          {i>=2&&[0,1].map(k=><Label key={k} x={X(k)} y={y+6} width={distance*2-3} size={17}
            text={(j===k?zh?'发出 ':'Send ':zh?'收到 ':'Get ')+v} tone={c} strong={j!==k} id={'wire'+j+k}/>)}
        </g>
      })}
    </g>
    <Tap x={w/2} y={(wires[0]!+wires[1]!)/2} w={w-20} h={compact?78:66} label={stage(2)} control="time" value={2}/>
    {i===3?<g>
      {[0,1].map(j=>{
        const value=rsa?(j?a.returned:p.message!):j?a.bob:a.alice
        return <g key={j}>
          {rsa&&!j?<Label x={X(j)} y={local+6} width={w*.44} text={zh?'发送前的原数':'Original integer'} size={17} tone={muted}/>:
            <MathLine x={X(j)} y={local} w={w*.465} h={36} size={compact?17:19} math={power(j)}/>}
          <Tile x={X(j)} y={result} w={72} h={35} tone={teal} id={'result'+j} value={value} word={String(value)} lit={!!j||!rsa}/>
        </g>
      })}
      <Tag x={w/2} y={result+7} color={teal} strong size={23}>=</Tag>
    </g>:<Label x={w/2} y={local+20} width={w-12} text={i<2?(zh?'虚线表示尚未传送':'Dashed lines · nothing sent yet'):
      rsa?(zh?'接收方用自己的指数运算':'The recipient uses its own exponent'):
      (zh?'两边各自用收到的数和保留的指数':'Use each received share with the local exponent')} size={17} tone={muted}/>}
    <Tap x={w/2} y={(local+result)/2} w={w-22} h={compact?91:77} control="time" value={3} label={stage(3)}/>
    <Options x={0} y={h-17} w={w} items={['Diffie–Hellman','RSA']} control="rsa" selected={p.rsa!}/>
  </g>
}

export function Digest({p,t,compact,zh}:SceneProps){
  const {w,h}=space(compact),a=verification(p),i=digestFilm.at(p,t).now.i
  const X=(j:number)=>w*(j?.73:.228),input=compact?92:78,digest=compact?168:140
  const split=compact?209:172,check=compact?271:221,verdict=compact?330:267
  const heading=zh?'SHA-256　比完整摘要，只显示前 4 字节':'SHA-256 · full check, first 4 bytes shown'
  const verifyTitle=zh?'Ed25519　验原文签名，不加盐':'Ed25519 · verify the unsalted message'
  const outcome=i<4?(zh?'待验签':'Pending'):a.verifies?(zh?'✓ 签名有效':'✓ Valid signature'):(zh?'× 签名不匹配':'× Signature mismatch')
  return <g>
    <Label x={w/2} y={22} width={w-15} size={16.5} tone={muted} text={heading}/>
    {[0,1].map(j=>{
      const x=X(j),text=j?a.message:'blue',word=a.salt+text,ready=i>j,color=j?teal:blue
      const value=ready?j?a.received:a.original:'—',prefix=!!a.salt,start=x+(prefix?w*.05:0)
      return <g key={j}>
        <Label x={x} y={input-26} text={j?zh?'收到的文字':'Candidate':zh?'原文':'Original'} width={w*.39} tone={color} size={17}/>
        <g {...spot('text'+j,word)}>
          {prefix&&<g>
            <rect x={x-w*.176} y={input-17} width={w*.094} height={34} rx={5} fill={amber}/>
            <Tag x={x-w*.129} y={input+6} color={ink} size={17} strong>{a.salt}</Tag>
          </g>}
          <rect x={start-w*.116} y={input-17} width={w*.232} height={34} rx={5}
            stroke={j&&!a.matched?warm:color} fill={paper} strokeWidth={j?2.2:1.5}/>
          <Tag x={start} y={input+7} size={20} strong><tspan fill={j&&!a.matched?warm:color}>{text[0]}</tspan>{text.slice(1)}</Tag>
        </g>
        <path d={'M'+(x-w*.174)+' '+(input+20)+'v4h'+w*.34+'v-4'} fill="none" stroke={color} strokeWidth={1.4}/>
        <Arrow x1={x} y1={input+25} x2={x} y2={digest-19} color={ready?color:muted} width={2.2} dashed={!ready}/>
        <Tile x={x} y={digest} value={value} word={value} id={'hash'+j} tone={color} w={w*.36} h={35} empty={!ready} size={18}/>
        {j===1&&<Tap x={start} y={input} w={w*.246} h={44} label={zh?'换首字母':'Change case'} control="changed" value={p.changed?0:1}/>}
      </g>
    })}
    {i>=3&&<Tag x={w*.48} y={digest+7} color={a.matched?teal:warm} strong size={23}
      id="match" word={a.matched?'=':'≠'}>{a.matched?'=':'≠'}</Tag>}
    <Tap x={w*.48} y={digest} w={w*.89} h={42} control="time" value={3} label={zh?'核对完整摘要':'Compare full digests'}/>
    <Guide x={w*.04} u={w*.912} y={split} v={split} color={faint} dash={false}/>
    <Label x={w*.482} y={split+24} width={w*.9} text={verifyTitle} tone={muted} size={16.5}/>
    <path d={'M'+(X(1)+w*(a.salt?.166:.116))+' '+input+'H'+w*.962+'V'+check}
      stroke={teal} strokeWidth={2} fill="none"/>
    <Arrow x1={w*.962} y1={check} x2={w*.865} y2={check} color={teal} width={2}/>
    <Label x={w*.29} y={check+6} width={w*.56} text={zh?'原签名 + 可信公钥':'Signature + public key'} size={17}/>
    <Tag x={w*.574} y={check+6} color={muted} size={17}>+</Tag>
    <Tile x={X(1)} y={check} w={w*.246} h={33} value={a.message} word={a.message} id="verifyInput" tone={teal} size={18}/>
    <Label x={w/2} y={verdict} width={w-16} text={outcome} strong tone={i<4?muted:a.verifies?teal:warm} id="result"/>
    <Tap x={w/2} y={verdict-6} w={w*.61} h={39} control="time" value={4} label={zh?'查看验签结果':'Check signature'}/>
    <Options x={0} y={h-17} w={w} control="salt" selected={p.salt!} items={zh?['不加盐','盐 S1','盐 S2']:['No salt','Salt S1','Salt S2']}/>
  </g>
}
