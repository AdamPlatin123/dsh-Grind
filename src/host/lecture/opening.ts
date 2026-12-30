/** A direct question at the start of a *new standalone lesson* can look like
 * an interruption to the tutor. Only the host can disambiguate this case.
 * Never reinterpret anything attached to an existing session or an answer
 * carrying a learner reference. Check again inside the serialized write. */
import type { TeachArgs } from '../../model/lecture/schema.js'
import type { LectureView } from '../../model/lecture/types.js'

export function untouchedBoard({lecture:l,segments}:LectureView):boolean {
  return !segments.length&&!l.background&&!l.cursor&&!l.hands?.length&&!l.handCount&&!l.raised&&!l.asked&&
    !l.question&&!l.point&&!l.mends&&!l.early&&!l.retells?.length&&!l.past?.length&&!l.from&&!l.want&&!l.heardTo
}

const question=/[?？]|怎么|为什么|怎样|能不能|如何|求解|哪[个条里种]|多少|请解释|\b(?:why|how|where|which|what|find|solve|explain)\b/i
const figures=new Set(['chalk','physics','circuit','schematic','molecule','plane','ray','diagram','timeline','bars','plot','scene'])
export function openingAnswer(view:LectureView,args:TeachArgs):boolean {
  if(args.kind!=='answer'||args.replyTo||args.correction||args.more||args.missed||args.replan||args.covers||
    args.lesson||args.last||!untouchedBoard(view)||!question.test(view.lecture.topic))return false
  if(args.steps.length<2||!args.steps.some(s=>s.do&&figures.has(s.do.type)))return false
  return !args.steps.some(({say,do:a})=>a?.type==='exam'||a?.type==='clip'||a?.type==='page'||
    /你刚才(?:圈|选|答|写|说)|你圈(?:住|的)|你的(?:选项|作答)|your (?:answer|choice|selection)|you (?:picked|circled|wrote)/i.test(say))
}

// A Latin name plus a conventional suffix is already unambiguous. Keep all
// supplied translations. Never use this to translate an arbitrary Chinese word.
const physicalNames=new Map([
  ['入射角','angle of incidence'],['折射角','angle of refraction'],['反射角','angle of reflection'],
  ['全反射','total internal reflection'],['折射率','refractive index'],['光的折射','refraction of light'],
  ['匀速圆周运动','uniform circular motion'],['圆周运动','circular motion'],['向心力','centripetal force'],['向心加速度','centripetal acceleration'],['切线','tangent line'],
  ['加速度','acceleration'],['合力','net force'],['电势差','potential difference'],
  ['邻接矩阵','adjacency matrix'],['邻接表','adjacency list'],['有向图','directed graph'],['无向图','undirected graph'],
])
const suffixes=new Map([['算法','algorithm'],['变换','transform'],['滤波器','filter'],['函数','function'],['分布','distribution']])
export function namedCard(args:TeachArgs):TeachArgs {
  if(!args.card?.words.some(term=>!term.en))return args
  const words=args.card.words.map(term=>{
    if(term.en)return term
    const en=physicalNames.get(term.word.trim())
    if(en)return {...term,en}
    const m=term.word.trim().match(/^([a-zA-Z][a-zA-Z0-9-]{1,29})\s*(算法|变换|滤波器|函数|分布)$/)
    const suffix=m&&suffixes.get(m[2]!)
    return m&&suffix?{...term,en:m[1]+' '+suffix}:term
  })
  return {...args,card:{...args.card,words}}
}

/** Formulas belong to the final notes (or a board action). Moving them into a
 * preparatory vocabulary list must not prevent a valid classroom drawing. */
export function cardWords(raw:unknown):unknown {
  if(!Array.isArray(raw))return raw
  return raw.map(entry=>{
    if(!entry||typeof entry!=='object'||Array.isArray(entry))return entry
    const {tex,...rest}=entry
    // A supplied compact gloss ("reader: …") can serve as the plain name.
    // Do not generate a definition for a word, or copy a technical formula.
    if(!('plain' in rest)&&typeof rest.word==='string'&&typeof rest.def==='string'){
      const gloss=rest.def.split(/[:：,，。;；(（]/)[0]?.trim()
      if(gloss&&gloss!==rest.word&&gloss.length<=44&&!/[$\\^={}]/.test(gloss))return {...rest,plain:gloss}
    }
    return typeof tex==='string'?rest:entry
  })
}

/** Reuse the teacher's own short paraphrase in a beginner's question. Do not
 * rewrite student text, definitions on file, formulae, tests or spoken words. */
export function earlyWords(args:TeachArgs,topic:string):TeachArgs {
  if(!args.card||args.kind!=='lesson')return args
  const names=args.card.words.map(w=>w.word)
  const drawing=args.steps[0]?.do
  // A concrete opening question can replace a heading that uses the
  // entire unexplained vocabulary of a calculation. Keep answer keys intact.
  if(drawing?.type==='chalk'&&drawing.domain==='motion'&&drawing.parts.some(p=>p.kind==='body')&&
     names.some(w=>!topic.includes(w)&&args.title.includes(w))){
    const title=topic.split(/[。！；，]/).at(-1)?.trim()
    if(title&&title.length<=44&&/[?？]$/.test(title)&&!/[\\$/\n]/.test(title))args={...args,title}
    if(names.includes('加速度')&&!topic.includes('加速度')){
      const steps=args.steps.map(s=>s.do?.type==='ask'&&/加速度变不变/.test(s.say)&&!s.do.question.includes('加速度')?
        {...s,say:s.say.replace('加速度变不变','每秒的速度变化是不是一样')}:s)
      args={...args,steps}
    }
  }
  const wonder=args.wonder?.map(line=>{
    let clean=line
    for(const {word,plain} of args.card!.words){
      if(!/^[\u3400-\u9fff]{2,8}$/.test(word)||topic.includes(word)||!/^[\u3400-\u9fff]{3,15}$/.test(plain)||
         names.some(n=>plain.includes(n))||!clean.includes(word)||/[$“”]/.test(clean))continue
      const next=clean.replaceAll(word,'“'+plain+'”')
      if(next.length<=60)clean=next
    }
    return clean
  })
  if(names.includes('合力')&&!topic.includes('合力')){
    const steps=args.steps.map((s,i)=>{
      const a=s.do
      if(i>=4||a?.type!=='term'||a.word!=='加速度'||!a.def.includes('合力')||s.say.includes('合力'))return s
      const def=a.def.replace(/作用在物体上的合力|物体所受的合力|合力/g,'物体所受各力按方向相加的结果')
      return def.length<=300?{...s,do:{...a,def}}:s
    })
    return {...args,wonder,steps}
  }
  return {...args,wonder}
}
