import {Tag,Guide,Pin,PlaceOnAxis,spot,seq,useMark,waitingForMark,blue,muted,warm,type SceneProps} from './paper.js'
import {space} from './plot-paper.js'

// 同一根 0–100% 尺上保留学生的空心圈。待猜时连圈问信息也不写入答案。
export function Chance({compact,percent,word,id='correct',mine='my'}:Pick<SceneProps,'compact'>&{
  percent:number;word:string;id?:string;mine?:string
}){
  const m=useMark(),{w,h}=space(compact),y=h-40,X=(n:number)=>32+(w-64)*n/100
  return <g>
    <Guide x={X(0)} y={y} u={X(100)} v={y} dash={false}/>
    {seq(5).map(i=><g key={i}>
      <path d={'M'+X(25*i)+' '+(y-4)+'v8'} stroke={muted}/>
      <Tag x={X(25*i)} y={y+29} size={16} color={muted}>{25*i}%</Tag>
    </g>)}
    {m?.value!==undefined&&<g data-mark="">
      <Pin x={X(m.value)} y={y} r={12} outline id={mine} word={m.describe(m.value)} color={warm}/>
    </g>}
    {!waitingForMark(m)&&<circle data-answer="" cx={X(percent)} cy={y} r={6} fill={blue} {...spot(id,word)}/>}
    <PlaceOnAxis x={13} y={y-21} width={w-26} height={57} zero={X(0)} unit={(w-64)/100}/>
  </g>
}
