import type {SceneAction,ScenePart} from '../scene.js'

const pair=/(?<![a-zA-Z0-9_])([a-zA-Z])\s*(?:和|与|、|,|&|\band\b)\s*([a-zA-Z])(?![a-zA-Z0-9_])/gi
const gates=/与非门|与门|非门|\b(?:NAND|AND|NOT)\s+gates?\b|\binverter\b/gi
const other=/或门|异或|或非|同或|反相输入|反相器|取反|发光|驱动|触发器|[两二三四五六七八九]个(?:与|非)|与非?门.{0,4}(?:接到|接入).{0,5}(?:电阻|灯泡)|真值表|时序|晶体管|电平|延时|延迟|波形|化简|[=¬!~0-9]|[三四五六七八九]个?输入|(?:不|别)接|互换|改为|\b(?:X?OR|X?NOR|flip.flop|transistor|delay|LED|buffer|negate|inverted|waveforms?|truth table|instead|don't)\b/i

// IEC rectangular symbols. The circle touches the actual output terminal.
// A NAND package has a single symbol, whereas AND followed by NOT has a
// visible interstage wire and an independent inverting stage.
function diagram(a:string,b:string,mode:'and'|'nand'|'cascade',id:string,zh:boolean):SceneAction{
  const parts:ScenePart[]=[]
  function ink(key:string,text:string,x:number,y:number){
    parts.push({id:key,is:'text',x,y,text})
  }
  function wire(key:string,x:number,y:number,x2:number){
    parts.push({id:key,is:'line',x,y,x2,y2:y})
  }
  function gate(key:string,symbol:string,x:number,label:string){
    parts.push({id:key,is:'shape',x,y:35,sides:4,turn:45,r:11*Math.SQRT2,text:label})
    ink(key+'Sign',symbol,x,35)
    ink(key+'Name',label,x,54)
  }
  const chain=mode==='cascade',invert=mode!=='and',first=chain?31:48
  const and=zh?'与门':'AND',not=zh?'非门':'NOT',nand=zh?'与非门':'NAND'
  ink('inA',a,7,29)
  ink('inB',b,7,41)
  wire('leadA',11,29,first-11)
  wire('leadB',11,41,first-11)
  gate('and','&',first,mode==='nand'?nand:and)
  const end=chain?76:first+11
  if(chain){
    wire('between',first+11,35,54)
    gate('not','1',65,not)
  }
  if(invert)parts.push({id:'bubble',is:'shape',x:end+2,y:35,r:2,tone:'right',text:zh?'输出取反':'Inversion'})
  wire('leadOut',end+(invert?4:0),35,86)
  ink('out',zh?'输出':'Out',93,35)
  const label=chain?and+' → '+not:invert?nand:and
  return {type:'scene',id,parts,label:a+', '+b+' → '+label}
}

export function gateDrawing(line:string,near:string,id:string,zh:boolean):SceneAction|undefined{
  if(!/与非?门|非门|逻辑电路|\b(?:gates?|logic circuit|inverter)\b/i.test(line))return
  const text=[...line.matchAll(pair)].length&&[...line.matchAll(gates)].length?line:near+'。'+line
  if(other.test(text))return
  const inputs=[...text.matchAll(pair)]
  if(inputs.length!==1)return
  const m=inputs[0]!,a=m[1]!,b=m[2]!
  const rest=text.replace(m[0],'').replace(/\ba\s+(?=NOT|NAND|logic|gate)/gi,'')
  if(a===b||/(?<![A-Za-z])[A-Za-z](?![A-Za-z])/.test(rest))return
  const seq=[...text.matchAll(gates)].map(s=>s[0].toLowerCase().split(/\s/)[0])
  const first=seq[0]
  const and=first==='与门'||first==='and'
  if(seq.length===1&&(and||first==='与非门'||first==='nand'))return diagram(a,b,and?'and':'nand',id,zh)
  if(seq.length!==2||!and||!['非门','not','inverter'].includes(seq[1]!))return
  if(!/(?:与门|and gate).{0,28}(?:输出.{0,5}接|后接|再接|然后接|接入|连到|→|->|then|followed by|feeds?|output.{0,12}to).{0,10}(?:非门|not gate|inverter)/i.test(text))return
  return diagram(a,b,'cascade',id,zh)
}
