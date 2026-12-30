import {Conditions,none,type Binding} from './bind-core.js'
import {normalise} from './bind-quantity.js'

const domain={symbol:[0,3,true],di:[-2,2],dq:[-2,2]} as const
const number=String.raw`([±+-]?\s*(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?)`
const volts=String.raw`(mV|V|毫伏|伏特?|volts?)(?![a-zA-Z^])`
const pair=new RegExp(String.raw`\(\s*Δ\s*([IQ])\s*,\s*Δ\s*([IQ])\s*\)\s*(?:=|为|是|is)\s*\(\s*${number}\s*,\s*${number}\s*\)\s*${volts}`,'g')
const named=new RegExp(String.raw`\b([IQ])\s*(?:和|与|and)\s*([IQ])\s*(?:分别偏移|两路偏移分别为|offsets are)\s*${number}\s*(?:${volts})?\s*(?:和|与|and)\s*${number}\s*${volts}`,'g')

// 把有轴名的两路偏移展开为独立的量。普通接收点 (I,Q) 不是 (ΔI,ΔQ)。
function labelled(input:string){
  return normalise(input).replace(/正一伏/g,'+1伏').replace(/负一伏/g,'-1伏')
    .replace(/毫秒/g,'ms').replace(/\bT\s*=/g,'Ts=').replace(/\bt\s*=/g,'sampleTime=')
    .replace(pair,(_,a,b,x,y,u)=>`Δ${a}=${x} ${u}, Δ${b}=${y} ${u}`)
    .replace(named,(_,a,b,x,u,y,v)=>`Δ${a}=${x} ${u??v}, Δ${b}=${y} ${v}`)
}

function checkCarrier(c:Conditions){
  // 题面可给周期和频率，或直接给一个符号内的周期数。采样时刻不等于周期。
  const counts=/(?:内\s*(\d+|[一二两三四])\s*(?:周|个周期)|(\d+|one|two|three|four) cycles? in\b)/gi
  let duration=false,frequency=false
  for(const m of c.text.matchAll(counts)){
    if(!/^(?:两|二|2|two)$/i.test((m[1]??m[2])!))c.fail('载波每个符号应走两周','There must be two carrier cycles per symbol')
    frequency=true
  }
  for(const q of c.facts){
    const period=/(?:符号(?:周期|时长|长度|持续)?|\bTs|\bsymbol (?:period|duration)|\bcycles in|\bfor)$/i.test(q.label)||
      /^(?:内\s*(?:两|二|2)\s*(?:周|个周期)|(?:per )?symbol\b|的?符号)/i.test(q.right)
    const sample=/(?:采样时刻|判决时刻|\bsampleTime|\bat)$/i.test(q.label)||/\bat$/i.test(q.left)
    const time=['s','ms','秒'].includes(q.rawUnit)
    if(!time&&/(?:符号(?:周期|时长|长度)|\bTs|\bsampleTime|\bsymbol (?:period|duration))$/i.test(q.label))
      c.incomplete('T')
    if((period||sample)&&time){
      if(q.ambiguous||Number(q.digits)!==(q.rawUnit==='ms'?1:.001))
        c.fail('要求完整符号，在 1 ms 判决','Decide at the end of one 1 ms symbol')
      if(period)duration=true
    }
    const carrier=/(?:载波(?:频率)?|\bfc|\bcarrier(?: frequency)?)$/i.test(q.label)
    if(carrier||q.dimension==='Hz'){
      c.fixed('fc','Hz',q,2000)
      if(carrier||/^(?:的?载波|carrier\b)/i.test(q.right)||/ms at$/i.test(q.left))frequency=true
    }
  }
  if(!duration)c.incomplete('T')
  if(!frequency)c.incomplete('fc')
}

function checkAxes(c:Conditions){
  const mapped=new Set<string>()
  for(const q of c.facts){
    const bit=q.left.match(/(?<![\d.])([01])\s*(?:对应|映(?:射)?(?:为|到)|→|↦|->|(?:maps? )?to)\s*$/i)?.[1]
    if(bit){
      const v=c.number(bit,'V',q)
      if(v===undefined)continue
      if(v!==(bit==='0'?1:-1))c.fail('每轴 0 对应 +1 V，1 对应 −1 V','Each axis needs 0 → +1 V and 1 → −1 V')
      mapped.add(bit)
      continue
    }
    const label=q.label.match(/(?:Δ\s*([IQ])|(?<![a-z])([IQ])\s*(?:路)?(?:偏移(?:量)?|offset))$/i)
    if(!label){
      if(q.dimension==='V')c.incomplete('ΔI, ΔQ')
      continue
    }
    // I + ΔI = ... 是接收坐标，−ΔI 和 2ΔI 也都不是 ΔI 本身。
    const key=(label[1]??label[2])!.toUpperCase()==='I'?'di':'dq'
    if(/[\d+\-*/×÷^=]$/.test(q.label.slice(0,label.index).trimEnd()))c.incomplete(key)
    else c.take(key,'V',q)
  }
  if(mapped.size!==2)c.incomplete('0/1 → V')
}

function checkTie(c:Conditions){
  const k=c.value('symbol')
  if(k===undefined)return
  const tied=c.value('di')===(k<2?-1:1)||c.value('dq')===(k%2?-1:1)
  const rule=/(?:平局|投影为[零0]|零投影|zero projection|tie[ds]?)[^,.;。\n]{0,22}?(?:取|判为|bit|choose|use)\s*([01])|(?:use|choose)\s*(?:bit )?([01]) on a tie/gi
  let specified=false
  for(const m of c.text.matchAll(rule)){
    if((m[1]??m[2])!=='0')c.fail('投影为零时只支持该位取 0','A tied axis must select bit 0')
    specified=true
  }
  if(tied&&!specified)c.incomplete('tie → bit')
}

export function bindIQ(input:string):Binding{
  if(!/\bQPSK\b|四相移相键控|正交相移键控/i.test(input))return none()
  const c=new Conditions(labelled(input)),s=c.text
  c.reject(/非相干|差分|非同步|相位偏差|频偏|误码率|正弦为正|\+\s*Q?\s*sin\b|(?:non[- ]?|not )coherent|differential|offset QPSK|frequency offset|phase (?:error|offset)|bit error rate|\b(?:BER|[OD]QPSK|BPSK|QAM)\b/i,
    '这里只判一个同频同相的 QPSK 符号，正交基为 cos 和 −sin','One coherent QPSK symbol using cosine and negative sine is required')
  c.reject(/(?:改|换|调|变)(?:为|成|到|至|用)|时变|随时间|加倍|减半|默认|任选|或者|选项|\b(?:default|option|change[ds]?|switch|instead|or|time[- ]varying|vary with time)\b/i,
    '请确定一组发送比特和固定偏移','Specify one transmitted symbol and fixed offsets')
  c.reject(/先\s*Q\s*后\s*I|\bQ (?:bit )?first\b/i,'第一位必须是 I 位','The I bit must come first')
  c.reject(/最远点|不(?:按|取|选|用)最近|半个符号(?:时|就)?判决|farthest|decide halfway|not (?:the )?nearest/i,
    '只在完整符号末判到最近点','Decide by nearest point at the end of the symbol')
  if(!/相干|\bcoherent\b/i.test(s))c.incomplete('coherent QPSK')
  if(!/先\s*I\s*后\s*Q|\bI (?:bit )?first\b/i.test(s))c.incomplete('I/Q')
  if(!/最近(?:的)?(?:点|星座点)|最小距离|nearest|minimum distance/i.test(s))c.incomplete('nearest')
  const sent=/(?:发(?:送|出)?(?:比特|符号)?|\b(?:send|sent|transmit(?:ted)?)(?: (?:the )?(?:symbol|bits?))?)\s*(?:为|是|=|:|is)?\s*(\d+)/gi
  for(const m of s.matchAll(sent)){
    const tail=s.slice(m.index+m[0].length)
    if(!/^[01]{2}$/.test(m[1]!)||/^(?:\.\d|\s*(?:或|和|与|、|,|\/|and)\s*[01]{2}(?!\d))/i.test(tail))
      c.fail('只支持一对发送比特','Supply one transmitted bit pair')
    else c.add('symbol',parseInt(m[1]!,2))
  }
  checkCarrier(c)
  checkAxes(c)
  checkTie(c)
  return c.finish(domain)
}
