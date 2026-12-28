import {Tag,Guide,PlaceOnAxis,useMark,warm,muted,blue,spot} from './paper.js'

export function ProbabilityLine({w,y,answer}:{w:number;y:number;answer?:number|undefined}){
  const mark=useMark(),pred=mark?.value??0,X=(v:number)=>34+v*(w-68)/100
  return <g>
    <Guide x={X(0)} y={y} u={X(100)} v={y} color={muted} dash={false}/>
    {[0,25,50,75,100].map(v=><Tag x={X(v)} y={y+21} key={v} size={16} color={muted}>{v}%</Tag>)}
    {mark&&(mark.set||mark.value!==undefined)&&<circle data-mark="" cx={X(pred)} cy={y} r={12} fill="none" stroke={warm} strokeDasharray="5 3" strokeWidth={2.6} {...spot('guess',mark.describe(pred))}/>}
    {answer!==undefined&&<path data-answer="" fill={blue} d={`M${X(answer)} ${y-9}l9 9-9 9-9-9Z`}/>}
    <PlaceOnAxis x={22} y={y-22} width={w-44} height={51} zero={34} unit={(w-68)/100}/>
  </g>
}
