import type { TeachArgs } from '../../model/lecture/schema.js'

/** A spelling question is not a request to teach the whole underlying
 * subject. Keep compound questions, revision games and examples intact. */
export function initialsOnly(topic:string){
  const keys=topic.match(/\b[A-Z]{2,7}\b/g)
  if(keys?.length!==1||/为什么|怎么用|原理|作用|区别|举例|解释|如何|怎么算|例题|考我|先猜|让我试|记忆|怎么记|画|运行|发音|读音|顺便|[；;]|how |why |example|quiz|explain|works?|draw|pronounc/i.test(topic))return
  if(/英文全称|全称(?:叫|是)|英文单词.{0,6}(?:首字母|缩写)|哪几?个?词.{0,6}缩写|字母.{0,5}(?:代表|对应|指)|哪几个(?:英文)?词|分别代表什么|what does .{2,8} stand for|expand (?:the )?acronym/i.test(topic))
    return keys[0]
}

/** Use the tutor's own complete glossary, in order. Never read quiz
 * answers, fill in a missing expansion, or replace a live exercise. */
export function spellOut(args:TeachArgs,topic:string,zh:boolean):TeachArgs|undefined{
  const name=initialsOnly(topic),card=args.card
  if(!name||args.kind!=='lesson'||card?.kind!=='keep'||args.lesson||args.covers||
     args.more||args.replan||args.correction||args.missed||args.replyTo)return
  const words=card.words.filter(w=>w.word!==name)
  if(words.length!==name.length||words.length>3)return
  const labels=words.map(w=>w.en??w.word)
  if(labels.some((v,i)=>!/^[a-z]{2,30}$/i.test(v)||v[0]!.toUpperCase()!==name[i]))return
  const hint=words.map(w=>w.en?w.word:w.plain.split(/[：:(（]/)[0]!)
  const meaning=zh&&hint.every(h=>/^[\u3400-\u9fff、]{1,12}$/.test(h))
  const expansion=labels.join(' '),steps=args.steps
  if(steps[0]&&labels.every(v=>steps[0]!.say.toLowerCase().includes(v.toLowerCase())))return
  if(!steps.some(s=>s.do?.type==='ask'||s.do?.type==='scene'||s.do?.type==='table')||
     steps.some(s=>s.do&&('guess' in s.do&&s.do.guess||['exam','picture','clip','page'].includes(s.do.type))))return
  const say=zh?name+' 是 '+expansion+' 的缩写。'+(meaning?'按顺序是'+hint.join('、')+'。':''):name+' stands for '+expansion+'.'
  const text=labels.map((v,i)=>'**'+v[0]+'**'+v.slice(1)+(meaning?'　'+hint[i]:'')).join('\n')
  if(expansion.length>46||text.length>300)return
  return {...args,title:name+' · '+expansion,card:{...card,words},
    steps:[{say,do:{type:'write',id:'spelling',text}}]}
}
