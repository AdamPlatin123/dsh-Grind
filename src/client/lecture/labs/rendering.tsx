import type {ComponentType} from 'react'
import {pixel,rasterFilm,specular,axis,traceLight} from '../../../model/lecture/labs/rendering.js'
import {Arrow,Pin,Guide,Drag,spot,seq,ink,blue,teal,warm,muted,faint,paper,type SceneProps} from './paper.js'
import {Label,Tap,Options} from './step-paper.js'
import {space,clean} from './plot-paper.js'
import {Tests,Dag} from './c94-history.js'

function Sample({x,y,v,r}:{x:number;y:number;v:number;r:number}){
  if(v<0)return <circle cx={x} cy={y} r={r*.72} fill={paper} stroke={muted} strokeWidth={1.5}/>
  return v?<rect x={x-r} y={y-r} width={r*2} height={r*2} fill={warm} stroke={paper} strokeWidth={1.2}/>:
    <path d={'M'+x+' '+(y-r*1.2)+'l'+r*1.15+' '+r*2.05+'h'+(-r*2.3)+'Z'} fill={blue} stroke={paper} strokeWidth={1.2}/>
}

function Raster({p,t,compact,zh}:SceneProps){
  const {w,h}=space(compact),{now:{i}}=rasterFilm.at(p,t),k=p.pixel!,chosen=pixel(p,k,i)
  const d=compact?41:44,x=compact?9:68,y=compact?62:39,zoom=d*4,z=w-x-zoom
  const side=p.cut!-(k%4+Math.floor(k/4)),n=chosen.samples.length
  const draw=i<2?1-Number(p.first):Number(p.first),surface=draw?zh?'矩形':'Rectangle':zh?'三角形':'Triangle'
  const depth=draw?.75:p.z!,hits=chosen.samples.filter(s=>s.surface===draw).length
  const action=!i?zh?'起始深度 1，空心点尚未写入':'Clear depth 1 · hollow samples are empty':
    i===3?(zh?'每点权重 ':'Weight per sample ')+(100/n)+'%'+(zh?'，按归属混色':' · average the colors'):
    surface+'　z = '+depth+(zh?'　写入 ':'　wrote ')+hits+' / '+n
  const describe=(a:typeof chosen)=>(zh?'三角形 ':'Triangle ')+a.blue*100+'%　'+(zh?'矩形 ':'Rectangle ')+a.red*100+'%'+
    (a.empty?(zh?'　空 ':'　Empty ')+a.empty*100+'%':'')
  const diagonal=(u:number,v:number,cut:number,size:number)=>{
    if(cut<=0||cut>=2*size)return null
    const lo=Math.max(0,cut-size),hi=Math.min(size,cut),scale=zoom/size
    return <Guide x={u+scale*lo} y={v+scale*hi} u={u+scale*hi} v={v+scale*lo} color={ink} width={1.8}/>
  }
  const count=(zh?'点此切换 ':'Tap for ')+(n===4?1:4)+(zh?' 点采样':' sample'+(n===4?'':'s'))
  return <g>
    <Label x={w/2} y={24} width={w-12} text={describe(chosen)} strong id="surfaces" size={18}/>
    {i<3&&diagonal(x,y,p.cut!,4)}
    {seq(16).map(j=>{
      const u=x+d*(j%4),v=y+d*Math.floor(j/4),a=pixel(p,j,i)
      const fill=a.blue===1?blue:a.red===1?warm:'color-mix(in srgb, '+blue+' '+(100*a.blue)+'%, '+warm+')'
      return <g key={j} {...spot('pixel'+j,j+' · '+describe(a))}>
        {i===3?<rect x={u} y={v} width={d} height={d} fill={fill} opacity={.78}/>:a.samples.map(({dx,dy,surface},m)=>
          <Sample key={m} x={u+d*dx} y={v+d*dy} r={d*.135} v={surface}/>)}
        <rect x={u} y={v} width={d} height={d} fill="none" stroke={i===3?paper:faint} strokeWidth={1.5}/>
        <Tap x={u+d/2} y={v+d/2} w={d} h={d} control="pixel" value={j} label={(zh?'查看像素 ':'Pixel ')+j}/>
      </g>
    })}
    {i===3&&diagonal(x,y,p.cut!,4)}
    <rect x={x+d*(k%4)} y={y+d*Math.floor(k/4)} width={d} height={d} fill="none" stroke={ink} strokeWidth={3} pointerEvents="none"/>
    <Arrow x1={x+zoom+6} y1={y+zoom/2} x2={z-6} y2={y+zoom/2} color={muted} width={2}/>
    <rect x={z} y={y} width={zoom} height={zoom} fill="none" stroke={ink} strokeWidth={2}/>
    {n===4&&<g>
      <Guide x={z+zoom/2} u={z+zoom/2} y={y} v={y+zoom} dash={false} color={faint}/>
      <Guide x={z} u={z+zoom} y={y+zoom/2} v={y+zoom/2} dash={false} color={faint}/>
    </g>}
    {diagonal(z,y,side,1)}
    {chosen.samples.map(({dx,dy,x:sx,y:sy,surface:s,depth:dist,inside},j)=>{
      const u=z+dx*zoom,v=y+dy*zoom,tag='x+y = '+clean(sx+sy)
      const text=(zh?'深度 ':'Depth ')+clean(dist,4)
      return <g key={j} {...spot('sample'+j,tag+(inside?' ≤ ':' > ')+p.cut+'　'+text)}>
        <Label x={u} y={v-19} width={zoom*.47} size={16} text={(sx+sy===p.cut?'=':'')+clean(sx+sy)} tone={inside?blue:muted}/>
        <Sample x={u} y={v} r={11} v={s}/>
        <Label x={u} y={v+29} width={zoom*.46} size={17} tone={s<0?muted:ink} strong={i>0&&i<3&&s===draw} text={clean(dist,4)}/>
      </g>
    })}
    <Tap x={z+zoom/2} y={y+zoom/2} w={zoom} h={zoom} control="multi" value={1-p.multi!} label={count}/>
    <Label x={x+zoom/2} y={y+zoom+24} width={zoom+14} size={16} tone={muted}
      text={(zh?'像素 ':'Pixel ')+k+'　× '+n} id="pixel"/>
    <Label x={z+zoom/2} y={y+zoom+24} width={zoom+16} size={16} tone={muted}
      text={'↑ x+y ≤ '+p.cut+(zh?'　↓ 深度':'　↓ z')}/>
    <Label x={w/2} y={h-(compact?103:53)} width={w-12} text={action} size={17} strong tone={i===1||i===2?draw?warm:blue:ink} id="draw"/>
    <Options x={0} y={h-(compact?61:16)} w={compact?w:w/2} items={zh?['矩形先','三角形先']:['Rect first','Tri first']} selected={p.first!} control="first"/>
    <Options x={compact?0:w/2} y={h-16} w={compact?w:w/2} items={zh?['不查深度','检查深度']:['No depth','Depth test']} selected={p.test!} control="test"/>
  </g>
}

function Highlight({p,t,compact,zh}:SceneProps){
  const {w,h}=space(compact),a=traceLight(p,t),r=compact?40:49,cx=compact?w/2:157,cy=compact?160:186
  const X=(x:number)=>cx+r*x,Y=(y:number)=>cy-r*y
  const x=X(a.n[0]),y=Y(a.n[1]),u=X(a.origin[0]),v=Y(a.origin[1])
  const tip=(vec:number[],m:number)=>[x+r*vec[0]!*m,y-r*vec[1]!*m] as const
  const [lx,ly]=tip(a.light,Math.abs(p.view!-p.light!)<15?1.02:1.28)
  const [rx,ry]=tip(a.reflection,Math.abs(a.theta-p.light!)<10?.76:1.04),[ax,ay]=tip(a.view,1.16)
  const left=compact?27:333,right=w-26,top=compact?261:88,bottom=compact?313:194
  const U=(angle:number)=>left+(right-left)*(angle+165)/330,V=(brightness:number)=>bottom-(bottom-top)*brightness
  const curve=(shine:number)=>[...seq(331).map(i=>i-165),a.peak].sort((m,n)=>m-n)
    .map(th=>U(th)+','+V(specular({...p,shine},th).brightness)).join(' ')
  const intensity=clean(a.brightness,4),ref=p.shine!==16
  return <g>
    <Label x={w/2} y={23} width={w-16} text={(zh?'光源 ':'Light ')+p.light+'°　'+(zh?'观察 ':'View ')+p.view+'°　'+
      (zh?'峰值法线 ':'Peak normal ')+a.peak+'°'} strong size={17} id="peak"/>
    <circle cx={cx} cy={cy} r={r-3} fill={faint} stroke={muted} strokeWidth={1.8}/>
    {seq(180).map(j=>{
      const th=j*2-180,pt=axis(th),s=specular(p,th)
      return <circle key={j} cx={X(pt[0])} cy={Y(pt[1])} r={3.4} fill={s.visible?blue:muted} opacity={.16+.84*s.brightness}/>
    })}
    <Guide x={cx} y={cy} u={cx} v={cy-r*1.33} color={muted}/>
    <Guide x={cx} y={cy} u={X(a.n[0]*1.34)} v={Y(a.n[1]*1.34)} color={ink} dash={false} width={2}/>
    <Guide x={ax} y={ay} u={x} v={y} color={blue}/>
    <Arrow x1={u} y1={v} x2={ax} y2={ay} color={blue} width={2.6}/>
    {a.hit>1e-12&&<g>
      <Arrow x1={lx} y1={ly} x2={x} y2={y} color={warm} width={2.6}/>
      <Arrow x1={x} y1={y} x2={rx} y2={ry} color={teal} width={3}/>
      <rect x={lx-5} y={ly-5} width={10} height={10} fill={warm}/>
    </g>}
    <Pin x={x} y={y} id="intersection" word={(zh?'法向角 ':'Normal ')+clean(a.theta)+'°'} r={5.5} color={ink}/>
    <Pin x={u} y={v} id="view" word={(zh?'观察方位 ':'View ')+p.view+'°'} r={9} color={blue} outline/>
    <Drag cx={u} cy={v} r={22} control="view" fixed at="keep"
      value={(i,j)=>p.view!+(Math.atan2(i-cx,cy-j)-Math.atan2(u-cx,cy-v))*180/Math.PI}/>
    <g {...spot('profile',(zh?'亮度随法向角变化':'Brightness by normal angle')+'　s = '+p.shine)}>
      <Guide x={left} u={right} y={bottom} v={bottom} dash={false} color={muted}/>
      <Guide x={left} u={right} y={top} v={top} color={faint}/>
      <Guide x={U(a.peak)} u={U(a.peak)} y={top} v={bottom} color={muted}/>
      {ref&&<polyline points={curve(16)} fill="none" stroke={muted} strokeWidth={1.8} strokeDasharray="4 3"/>}
      <polyline points={curve(p.shine!)} fill="none" stroke={blue} strokeWidth={2.5}/>
      <Pin x={U(a.theta)} y={V(a.brightness)} id="brightness" word={'I = '+intensity} color={teal} r={6}/>
      {[-165,0,165].map(th=><Label key={th} x={U(th)} y={bottom+21} text={th+'°'} size={16} width={51} tone={muted}/>)}
      <Label x={(left+right)/2} y={top-16} width={right-left+16} tone={blue} size={16}
        text={(zh?'高光强度 I　指数 ':'Intensity I　s = ')+p.shine+(ref?(zh?'　虚线 16':'　Dashed 16'):'')}/>
      <Tap x={U(a.peak)} y={top+11} w={46} h={38} label={zh?'回到最亮处':'Return to peak'} control="time" value={2.5}/>
    </g>
    <Label x={compact?w/2:(left+right)/2} y={compact?361:257} width={compact?w-16:right-left+13} tone={ink} strong size={17}
      text={(zh?'当前法线 ':'Normal ')+clean(a.theta,4)+'°　I = '+intensity} id="normal"/>
    {(zh?['○ 视线','■ 照明','→ 反射']:['○ View ray','■ Light','→ Reflection']).map((name,i)=>
      <Label key={i} x={w*(i+.5)/3} y={h-12} width={w*.32} text={name} tone={[blue,warm,teal][i]!} size={17}/>)}
  </g>
}
export const views:Record<string,ComponentType<SceneProps>>={raster:Raster,lightpath:Highlight,testcut:Tests,gitgraph:Dag}
