import { Conditions, none } from './bind-core.js'

const controls = { inherit:[0,1,true], critical:[1,10,true], high:[1,10,true], middle:[1,10,true], work:[1,10,true] } as const
type Stamp = number | undefined

// Keep the two durations attached to their task and verb. In particular,
// "holds the lock until 5 ms" is a finish time, not 5 ms of CPU work.
const time = /(?<![\d.a-zA-Z])((?:[+-] *)?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?) *(milliseconds?|microseconds?|seconds?|ms|[μu]s|s|毫秒|微秒|秒)?(?![a-zA-Z\d])/g
function taskLine(line: string) {
  const times: Stamp[] = []
  const form = line.replace(/CPU(?=[+\-\d])/gi,'CPU ').replace(time, (_,digits:string,unit?:string) => {
    const raw = digits.replace(/ /g,'')
    const [n,e='0'] = raw.split(/[eE]/)
    const shift = !unit || /^(?:ms|毫秒|milliseconds?)$/.test(unit) ? 0 : /^(?:[μu]s|微秒|microseconds?)$/.test(unit) ? -3 : 3
    const t = Number(`${n}e${Number(e)+shift}`)
    const zero = /^[+-]?0*(?:\.0*)?$/.test(n!)
    times.push(!unit && !zero ? undefined : t === 0 && !zero ? NaN : t)
    return '#'
  }).replace(/[ ,]/g,'').toUpperCase().replace(/^(?:进程|线程|任务|PROCESS|TASK|THREAD)/,'')
  return {form,times}
}

function assignments(c: Conditions) {
  const take = (key: string, value: Stamp) => value === undefined ? c.incomplete(key) : c.add(key,value)
  const fixed = (label: string, value: Stamp, required: number) => {
    if (value === undefined) c.incomplete(label)
    else if (value !== required) c.fail(`此题固定 ${label} = ${required} ms`, `This model fixes ${label} = ${required} ms`)
  }
  // A task may share a sentence with another one. Commas *inside* a task
  // connect its arrival and work, so never collect a global list of times.
  const lines = c.text.split(/[。;!?\n]|\.(?=\s|$)|,(?= *(?:(?:进程|线程|任务|task |thread |process ) *)?[HML] *(?:从|在|于|locks|asks|requests|arrives))/i)
  let present = false
  for (const line of lines) {
    const {form:s,times} = taskLine(line)
    if (!times.length || !/^[HML]/.test(s)) continue
    const [at,work] = times
    if (/^L(?:从|在|于)#(?:开始)?(?:持锁|拿锁|获得锁|获锁)(?:工作|执行|临界区(?:需(?:要)?|耗时|用时))#$/.test(s) ||
        /^LLOCKSAT#FOR#OF(?:CPU)?WORK$/.test(s)) {
      present = true
      fixed('L start',at,0)
      take('critical',work)
    } else if (/^H(?:在|于)#(?:到达(?:并|即|就|后立即))?(?:请求|申请)(?:该|这把|同一把|互斥)?锁(?:获锁后|拿到锁后|持锁)(?:工作|执行|运行|需要)#$/.test(s) ||
        /^H(?:ASKS|REQUESTS(?:IT|THELOCK|THESAMELOCK))AT#AND(?:NEEDS|RUNSFOR)#(?:ONCEGRANTED)?$/.test(s)) {
      present = true
      take('high',at)
      fixed('H work',work,2)
    } else if (/^M(?:在|于)#到达(?:(?:只用|只需|仅用)CPU#|(?:需要|需|计算)#CPU(?:不需要|不用|不使用)锁)$/.test(s) ||
        /^MARRIVESAT#FOR#OFCPUONLY$/.test(s)) {
      present = true
      take('middle',at)
      take('work',work)
    } else if (/^(?:L(?:从|在|于)#.*(?:锁|临界区)|H(?:在|于)#(?:到达|申请|请求)|M(?:在|于)#到达|LLOCKSAT|H(?:ASKS|REQUESTS|ARRIVES)AT|MARRIVESAT)/.test(s)) {
      // Incomplete statements are not combined with workload readouts.
      c.incomplete(s[0] + ' timing')
      present = true
    }
  }
  return present
}

function policy(c: Conditions) {
  const txt = c.text.toUpperCase().replace(/ /g,'').replace(/、/g,',')
  const single = /单核|单处理器|单CPU|(?:ONE|SINGLE)(?:PREEMPTIVE)?CPU|SINGLE-?CORE/.test(txt)
  if (!single) c.incomplete('single CPU')
  if (!/抢占|PREEMPTIVE/.test(txt)) c.incomplete('preemptive')
  const ranks = txt
    .replace(/优先级(?:从)?高(?:到|至)低(?:是|为|:)?([HML]),([HML]),([HML])/g,'$1>$2>$3')
    .replace(/优先级(?:从)?低(?:到|至)高(?:是|为|:)?([HML]),([HML]),([HML])/g,'$1<$2<$3')
    .replace(/([HML])OUTRANKS([HML]),?THEN([HML])/g,'$1>$2>$3')
  let order = false
  for (const match of ranks.matchAll(/[HML][><=][HML][><=][HML]/g)) {
    if (match[0] === 'H>M>L' || match[0] === 'L<M<H') order = true
    else c.fail('固定优先级须满足 H 高于 M 高于 L', 'Tasks must have fixed priority H above M above L')
  }
  if (!order) c.incomplete('H > M > L')
  for (const part of txt.split(/[,。.;!?\n]/)) {
    const s = part.replace(/^(?:初始|开始时|只|INITIALLY|THEN)/,'')
    if (/^(?:(?:关闭|禁用|不启用|未启用|不采用|不使用)(?:优先级)?继承|(?:优先级)?继承关(?:闭)?|(?:NO|WITHOUT)PRIORITYINHERITANCE|PRIORITYINHERITANCE(?:IS)?(?:OFF|DISABLED))$/.test(s)) c.add('inherit',0)
    if (/^(?:(?:开启|启用|打开|采用|使用)(?:优先级)?继承|(?:优先级)?继承开(?:启)?|WITHPRIORITYINHERITANCE|PRIORITYINHERITANCE(?:IS)?(?:ON|ENABLED))$/.test(s)) c.add('inherit',1)
  }
}

export function priorityLock(c: Conditions) {
  if (!/(?:持锁|请求锁|优先级继承|优先级反转|\blocks?\b|priority (?:inheritance|inversion))/i.test(c.text)) return none()
  if (!assignments(c)) return none()
  policy(c)
  c.reject(/非抢占|不抢占|不可(?:被)?抢占|多核|双核|优先级上限|优先级天花板|动态优先级|时间片|轮转|自旋|non[ -]?preemptive|cooperative|(?:two|multi|dual)[ -]?(?:cores?|cpus?)|priority ceiling|round robin|spinlock/i,
    '只支持单核固定优先级抢占和一把阻塞锁', 'Requires one preemptive CPU, fixed priorities and a single blocking mutex')
  c.reject(/(?:两|多|2|第二|另一|额外一)把(?:互斥)?锁|(?:another|a second|two|multiple) (?:mutex(?:es)?|locks?)\b/i,
    '只支持一把共享锁', 'Use exactly one shared mutex')
  const costs = c.text.replace(/(?:忽略|不计|无)(?:上下文|任务|线程)?切换(?:开销|时间)|(?:no|ignore) context[ -]switch (?:cost|overhead)/gi,'')
  if (/切换(?:开销|时间|代价|用时|耗时)|context[ -]switch(?:es|ing)? (?:cost|overhead|take)/i.test(costs))
    c.fail('此演示不计切换开销', 'This model assumes zero context-switch overhead')
  c.reject(/M *(?:也|还|到达后)? *(?:申请|请求|需要|要|使用|持有)(?:这把|同一把|该)?锁|\bM (?:also )?(?:requests|uses|needs|holds) (?:the |a )?(?:lock|mutex)/i,
    '此题 M 只能使用 CPU', 'M must only use the CPU')
  c.reject(/改成|改为|换成|调成|切换(?:到|为|优先级)|再(?:开|关)|默认|任取|[~±≈]|[或至] *\d|(?:若|如果|另)(?:开启|关闭|启用|禁用)|\b(?:turn (?:on|off) priority inheritance|switch to|change to|instead|default|or \d)/i,
    '请指定一组明确的时序和继承策略', 'Use a single timing and priority inheritance policy')
  return c.finish(controls)
}
