/**
 * 模电按要观察的东西选图。让同一节的偏置、Q 点、交流通路、削顶用不同图。
 * 选课题时可以推荐同一器件的实验。上板时还要核接法、观察量、条件，不能借用相似电路。
 */
export interface Analog {
  kind: 'wiring' | 'bias' | 'wave' | 'equivalent' | 'function' | 'process'
  guide: 'bjtguide' | 'signalguide'
  mode: number
  models: string[]
  view: string
  blocked?: string
}

const course = /模电|模拟电子|模拟电路|电子线路|analog(?:ue)? (?:electronics|circuits)|电子技术基础/i
const transistor = /三极管|双极(?:型|结)?晶体管|共(?:发)?射(?:极)?|基极|发射极|集电极|射极跟随|NPN|\bBJT\b|common[- ]emitter|collector|base current|transistor/i
const otherDevice = /场效应|栅极|漏极|源极|共源|共漏|共栅|MOS|FET|真空管|电子管/i
const q = /静态(?:工作)?点|静态偏置点|[Qq]\s*点|直流负载线|直流工作点|\bQ[- ]?point\b|quiescent (?:point|current)|(?:dc |bias )?operating point|dc load line/i
const gain = /小信号|交流(?:通路|等效)|混合\s*(?:π|pi)|微变等效|r[_ ]?(?:π|pi|be)\b|跨导|small[- ]signal|hybrid[- ]?pi|AC equivalent/i
const clipping = /波形|削(?:顶|底)|(?:饱和|截止|非线性)失真|示波器|上下摆幅|输出摆幅|waveforms?|clipp?ing|distortion|oscilloscope|output swing/i
const collector = /共集(?:电极)?(?!中|合)|射(?:极)?跟随|射随器?|emitter[- ]follower|common[- ]collector/i
const pair = /差动放大|长尾对|差分(?:放大|输入|对|电路|管|级|共模)|尾电流|差模(?:信号|输入|增益)|differential (?:amplifier|pair|stage)|tail current/i
const inv = /(?<!非)反相(?:比例|放大|运算|运放|接法|输入放大|增益)|反向比例放大|(?<!non[- ])(?<!non)\binverting(?: op[- ]?amp| amplifier| gain| configuration)/i
const positive = /同相(?:比例|放大|运算|运放|接法|增益)|非反相|电压跟随器|non[- ]?inverting(?: op[- ]?amp| amplifier| gain| configuration)?|voltage follower/i
const half = /半波(?:整流|电路|输出)|单管整流|half[- ]wave rectif/i
const bridge = /(?:全波|桥式|整流桥).{0,5}(?:整流|电路|滤波|负载)?|full[- ]wave rectif|bridge rectif/i
const diode = /二极管|\bdiode\b/i
const special = /稳压(?:二极)?管|发光二极管|肖特基|光敏二极管|雪崩|齐纳|反向击穿|\b(?:LED|Zener|Schottky|avalanche|breakdown)\b/i
const feedback = /负反馈|negative feedback/i
const social = /用户|顾客|客户|评价|满意度|绩效|团队|软件|心理|甲状腺|激素|生态|生物|内分泌|体温|意见|customer|user feedback|regulation of|homeostasis/i
const circuit = /放大电路|放大器|基极|集电极|反馈电阻|运放|运算放大器|同相端|反相端|op[- ]?amp|amplifier|feedback resistor/i
const wiring = /接线|电路图|原理图|如何接|怎么接|接到|接在|接电源|接地|接法|连线|连到|取输出|偏置电路|直流通路|schematic|wir(?:e|ing)|connect(?:ion|ed)?|grounded|circuit diagram/i
const div = /分压(?:式)?偏置|分压电阻|分压网络|上下(?:两个|两只)电阻|voltage[- ]divider bias/i
const draw = /(?:画|看|找|沿|标|读|指|对比|对照|观察|移|拖|跟着|注意).{0,24}(?:图|曲线|波形|输出|接线|电路|负载线|通路|电阻|点|电流|半周|信号|支路|位置|特性|运放|输出端|管)|(?:这|图中|左|右|上|下|两).{0,4}(?:图|曲线|波形|电路|端|管|支路|点)|图[上中里]|(?:draw|trace|plot|sketch|see|locate|follow|mark|look at|compare) .{0,30}(?:circuit|graph|signal|terminals?|input|current|outputs?|diagram|point|curve|transistor|wave|load line|branch|shape|path)/i
const changes = /导通|截止|流经|流[入向出过]|分走|通路|偏置电路|交点|相交|截距|切换|削平|变平|倒相|反着走|同向|相反|一升一降|上移|下移|压低|抬高|升高|降低|增大|减小|正半周|负半周|正峰|负峰|取自|从.{0,8}(?:输出|取出)|current path|flows?|conducts?|intersect|reverse biased|positive half|negative half|saturates|cuts? off|clipp?ed|increas|decreas/i
const silent = /(?:不用|无需|不必|别|不要|先不|不再|暂不).{0,3}(?:配图|画|看图|看波形|看电路)|稍后|等下|下次|下一段|明天|待会|以后再|回头再|复习计划|without (?:a |the )?(?:diagram|graph)|next (?:time|part|lesson)|later we/i

function bjt(mode: number, kind: Analog['kind'], view: string, ...models: string[]): Analog {
  return { guide: 'bjtguide', mode, kind, models, view }
}
function signal(mode: number, kind: Analog['kind'], view: string, ...models: string[]): Analog {
  return { guide: 'signalguide', mode, kind, models, view }
}
const unsupported = (a: Analog, blocked: string): Analog => ({ ...a, blocked })

function subject(text: string, scope: string): Analog | undefined {
  if (!text || /翻译|怎么拼写|单词|词义|vocabulary/i.test(text)) return
  const electronics = course.test(scope) || circuit.test(scope)
  const b = transistor.test(scope) || course.test(scope)
  if ((half.test(text) || bridge.test(text) && /整流|rectif/i.test(scope)) && !/半波片|全波片/.test(text)) {
    if (half.test(text)) return signal(1,'wave','one diode and the half-wave output','halfrect')
    return signal(5,'wave','bridge paths and the full-wave output','rectcap')
  }
  if (inv.test(text) && !positive.test(text)) return signal(2,'wiring','inverting op-amp, + grounded','invamp')
  if (positive.test(text) && !inv.test(text)) return signal(4,'wiring','non-inverting input and feedback divider','opamp')
  if (feedback.test(text) && (!social.test(text) && (electronics || /反馈(?:系数|网络)|环路增益|反馈支路|反馈信号|反馈通路/.test(text))))
    return signal(3,'process','subtraction at the feedback summing junction')
  if (diode.test(text) && !special.test(text) && !/整流|rectif|PN结|载流子|耗尽层|势垒|掺杂|发射光/i.test(text)) {
    if (/负载线|工作点|load line|operating point/i.test(text)) return signal(0,'bias','diode I–V and its load line','diodeload')
    return signal(0,'function','diode bias and I–V curve','diodeload')
  }
  if (otherDevice.test(text) || (!transistor.test(text) && otherDevice.test(scope))) return
  if (collector.test(text)) return bjt(4,'wiring','common collector, take output at E','emfollower')
  if (pair.test(text) || /^差分(?:放大)?$/.test(text) && electronics)
    return bjt(5,'wiring','matched differential pair and tail-current split','diffpair')
  if (div.test(text)) return bjt(6,'wiring','loaded voltage-divider bias with emitter resistor')
  if ((b || /共发射极|混合\s*π|hybrid[- ]?pi|共射/i.test(text)) && gain.test(text))
    return bjt(3,'equivalent','AC ground, rπ and gm·vπ','ceequiv')
  if ((b || /晶体管|静态工作点|Q点|Q[- ]?point/i.test(text)) && (q.test(text) || b && /^(?:工作点|负载线)$/.test(text)) && !diode.test(scope))
    return bjt(1,'bias','DC load line with Q on the transistor characteristics','bjtload')
  if (clipping.test(text) && (b || /共射/.test(text)) && !/音频软件|信号处理|运放|运算放大器|op[- ]?amp|整流|rectif/.test(scope))
    return bjt(2,'wave','aligned common-emitter input and output, cut-off and saturation','cescope')
  if (/固定偏置|基极偏置|偏置接法|独立偏置|固定基极|V[_ ]?BB|基极经|common[- ]emitter|共(?:发)?射(?:极)?(?:放大)?(?:器|电路)?|base bias|base resistor/i.test(text) ||
      b && /^(?:直流偏置|偏置电路|偏置)$/.test(text)) {
    if (/V[_ ]?BB|双电源|独立基极电源|separate base supply/i.test(scope)) return bjt(7,'wiring','independent base supply VBB')
    return bjt(0,'wiring','common-emitter wiring with a base resistor','cescope')
  }
}

function limits(a: Analog, text: string): Analog {
  if (a.guide === 'signalguide') {
    if (a.mode === 0 && special.test(text)) return unsupported(a,'this diode has a different I–V characteristic')
    if (a.mode === 0 && a.kind === 'bias') return { ...a, models:['diodeload'] }
    if ((a.mode === 1 || a.mode === 5) && /中心抽头|可控整流|晶闸管|三相|负半波整流|负向整流|负半周导通|负半周通过|negative half[- ]wave|center[- ]tapped|thyristor/i.test(text))
      return unsupported(a,'different rectifier topology or polarity')
    if (a.mode === 1 && /滤波|平滑电容|filter|smoothing capacitor/i.test(text)) return unsupported(a,'a half-wave filter is not a resistive half-wave load')
    if (a.mode === 2 || a.mode === 4) {
      if (/求和|加法器|积分器|微分器|移相|带宽|压摆率|参考电压|正端.{0,3}接(?:电源|偏置)|summing|integrator|slew rate|differentiator/i.test(text))
        return unsupported(a,'use the actual op-amp network and reference voltage')
    }
    return a
  }
  if (/PNP|共基极|共基放大|达林顿|多级放大|密勒|高频|结电容|输出电阻\s*r[ₒo0]|(?:考虑|计入|带有).{0,5}输出电阻|Miller|high[- ]frequency|common[- ]base|Darlington/i.test(text))
    return unsupported(a,'the simple NPN model omits this device or high-frequency branch')
  if (a.mode <= 3 && /分压(?:式)?偏置|未旁路|不旁路|射极.{0,4}负反馈|发射极.{0,5}串(?:联)?(?:有)?电阻|emitter degeneration|unbypassed/i.test(text))
    return unsupported(a,'show the divider or emitter resistor actually used in this circuit')
  return a
}

/** 课堂当句最优先。短标题不能只凭“模电”断定是共射；列多个课题的课程名也不决定本句。 */
export function analogTopic(text: string, scope: string): Analog | undefined {
  const a = subject(text,scope)
  return a && limits(a,text)
}

export function analogNeed(line: string, context: readonly string[], pointed = false): Analog | undefined {
  const spoken = line.normalize('NFKC')
  if (silent.test(spoken) || (social.test(spoken) && !circuit.test(spoken))) return
  const scope = [spoken,...context].join(' ')
  const direct = draw.test(spoken) || wiring.test(spoken)
  const change = changes.test(spoken) || clipping.test(spoken) && /饱和|截止|削顶|失真|saturat|clipp/i.test(spoken)
  const simple = /(?:等效为|交流地|正端|负端|虚短|虚地|接成|通路|标出|失真|电流源|压降|电压增益|输入电阻|输出电阻|负载线|波形|反馈点|伏安特性|正偏|反偏|load line|virtual ground|equivalent circuit|wiring|waveform|small[- ]signal model)/i.test(spoken)
  if (!direct && !pointed && !change && !simple) return
  if (!direct && !pointed && !change && /是指|指的是|定义为|叫做|指.{0,8}状态|称为|means |is defined/i.test(spoken)) return
  // 例如“沿着二极管看”要看的是整流通路，不能只给一张孤立的伏安曲线。
  const nearby = context.findIndex(t => subject(t,scope) !== undefined)
  const prior = nearby < 0 ? undefined : subject(context[nearby]!,scope)
  let a = subject(spoken,scope)
  if (!a || a.mode === 0 && a.guide === 'signalguide' && prior?.guide === 'signalguide' && [1,5].includes(prior.mode) ||
    a.guide === 'bjtguide' && a.mode === 0 && prior?.guide === 'bjtguide' && [6,7].includes(prior.mode) ||
    a.guide === 'signalguide' && a.mode === 3 && prior?.guide === 'signalguide' && [2,4].includes(prior.mode) && wiring.test(spoken)) a = prior
  if (!a || (!direct && !simple && !pointed && !circuit.test(spoken) && !/电流|电压|集电极|基极|管|增益|信号|正半周|负半周|截止|导通|饱和|input|output|current|voltage|diode|conducts?/i.test(spoken))) return
  if (a.guide === 'bjtguide' && a.mode === 0 && /反相|正峰|下沿|上沿|摆幅|反着走|inverted|swing/i.test(spoken))
    a = bjt(2,'wave','aligned input and output, including both limits','cescope')
  const assumptions = [spoken, ...context.slice(0,3).filter(t=>t.length<240 && !/[、；]/.test(t))].join(' ')
  return limits(a,assumptions)
}

/** 只约束这一小组的候选，别让相近器件挤掉当下要看的图。 */
const family = new Set(['bjtguide','signalguide','invamp','halfrect','ceequiv','emfollower','diffpair','opamp','bjtload','cescope','rectcap','diodeload'])
export const analogModel = (name: string): boolean => family.has(name)

export function compatibleAnalog(name: string, text: string, scope: string): boolean {
  if (!family.has(name)) return true
  const a = analogTopic(text.split('、')[0]!, scope)
  if (!a) return true
  if (a.blocked) return false
  if (a.guide === name || a.models.includes(name)) return true
  // 课名只说共射时，可能是工作点，也可能是失真；不替导师预选一个数值接法。
  return a.guide === 'bjtguide' && a.mode === 0 && name === 'bjtload'
}

/** 只推荐能用的图。题目没有数时，导师可用同接法的纯符号图。 */
export function analogOffers(text: string, scope: string): string[] {
  const a = analogTopic(text, scope)
  if (!a || a.blocked) return []
  if (a.guide === 'signalguide' && a.mode === 0 && a.kind === 'bias') return a.models
  if (a.guide === 'signalguide' && a.mode === 5 && /滤波|纹波|filter|ripple/i.test(text)) return a.models
  if (a.guide === 'bjtguide' && a.mode === 0 && wiring.test(text)) return [a.guide]
  return [...a.models,a.guide]
}
