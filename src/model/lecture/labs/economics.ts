import { ctl,lab,fmt,stop,tex,clamp } from './lab-kit.js'
import type { Params } from './lab-kit.js'
import type { Collection } from './definitions.js'

export function allocation(p:Params,t:number){
  const h=p.hours!*clamp(t/5),rest=p.hours!-h,wheat=h*p.grain!,machines=rest*p.machine!
  return {h,rest,wheat,machines,cost:p.grain!/p.machine!,maxX:p.hours!*p.grain!,maxY:p.hours!*p.machine!}
}
export function demand(p:Params,t:number){
  const price=p.before!+(p.after!-p.before!)*clamp(t/2),move=p.shift!*clamp((t-2)/2)
  return {price,move,base:100-10*price,amount:100-10*price+move}
}
export function shortage(p:Params,t:number){
  const eq=p.peak!/2,cap=eq+(p.cap!-eq)*clamp(t/4),price=Math.min(cap,eq)
  const supplied=p.units!*price/p.peak!,wanted=p.units!-supplied
  return {eq,cap,price,supplied,wanted,traded:Math.min(supplied,wanted),lack:Math.max(0,wanted-supplied)}
}
const price=(key:string,label:string,en:string,x:number)=>ctl(key,label,en,1,8,x,.5,'¥')
export function elasticity(p:Params,t:number){
  const a=p.a!,b=a+(p.b!-a)*clamp(t/4),quantity=100-10*b,initial=100-10*a
  const meanPrice=(a+b)/2,meanUnits=(quantity+initial)/2
  const dp=(b-a)/meanPrice,dq=(quantity-initial)/meanUnits
  return {a,b,quantity,initial,dp,dq,ratio:a===b?undefined:10*meanPrice/meanUnits}
}
export function balance(p:Params,t:number){
  const year=Math.floor(clamp(t/5)*p.years!+1e-8)
  const index=(1+p.inflation!/100)**year,nominal=p.cash!*(1+p.interest!/100)**year
  return {year,index,nominal,real:nominal/index}
}
export function loan(p:Params,t:number){
  const n=p.periods!,rate=p.rate!/100
  const payment=rate===0?p.principal!/n:p.principal!*rate/(-Math.expm1(-n*Math.log1p(rate)))
  const k=Math.floor(clamp(t/5)*n+1e-8)
  let debt=p.principal!
  const rows=Array.from({length:n},(_,j)=>{
    const interest=debt*rate,principal=j===n-1?debt:payment-interest
    debt-=principal
    return {debt,interest,principal}
  })
  return {rows,k,payment,debt:k?rows[k-1]!.debt:p.principal!,part:k?rows[k-1]:undefined}
}
export const models:Collection={
  frontier:lab({
    cue:/机会成本.{0,14}(?:工时|生产|小麦|机器|产量)|(?:工时|生产|小麦|机器|产量).{0,14}机会成本|生产可能性(?:曲线|边界)|opportunity cost.{0,24}(?:worker|hour|produc|wheat)|production possibilit(?:y|ies) (?:curve|frontier)|\bPPF\b/i,
    title:['生产可能性边界与机会成本','Production possibilities frontier and opportunity cost'],
    why:['多造 1 台机器，放弃的是 1 小时里收的全部小麦吗？','Does one more machine cost a full hour of wheat?'],
    controls:[ctl('hours','可用工时','Time available',2,24,10,1,'h'),ctl('grain','每小时收麦（斤）','Wheat per hour (jin)',1,40,10,.5),ctl('machine','每小时造机器（台）','Machines per hour',.5,10,2,.5)],
    duration:5,compare:['machine',4,2],art:['economics/grain'],
    fields:[['pair','小麦与机器','Wheat and machines'],['cost','每台放弃的小麦（斤）','Wheat cost per machine (jin)'],['hours','收麦用时','Wheat time','h'],['lost','少造的机器（台）','Machines forgone']],
    data:(p,t)=>{const a=allocation(p,t);return [`(${fmt(a.wheat)}, ${fmt(a.machines)})`,a.cost,a.h,a.maxY-a.machines]},
    frame:(p,t,zh)=>(zh?'收麦 ':'Wheat ')+fmt(allocation(p,t).h,2)+' h',
    marks:(p,e)=>[stop('start','全造机器','Only machines',0),stop('hour','收麦 1 h','Wheat for 1 h',e/p.hours!),stop('half','各用一半','Equal time',e/2),stop('end','全收小麦','Only wheat',e)],
    hint:['沿直线拖圆点。上方看工时怎么分，下方看两种产量一起变。','Drag the dot along the line. Compare time above with both outputs below.'],
    note:['固定工时下，先算造 1 台要用多久。把这段时间换成能收的小麦，就是它的机会成本。','One machine takes the reciprocal of hourly machine output in hours. The wheat forgone in those hours is the opportunity cost.'],
    caption:['同一批工时 · 产量按可分的等效数量计算','Fixed work hours · divisible equivalent output'],
    math:[tex`x=ah,\quad y=b(H-h)`,tex`-\Delta x/\Delta y=a/b`],
    assume:['固定效率，只用工时，不另计材料。H、h 以小时计，x 为斤，y 为台，允许连续分配。a 和 b 分别为每小时的收麦量和机器产量。','Constant rates, only labor is scarce. Hours H and h, x in jin, y in machines. Divisible output, rates a and b per hour.'],
    source:'OpenStax · The production possibilities frontier',
  }),
  market:lab({
    cue:/需求曲线|需求量的?变动|需求变动|需求移动|需求与需求量|demand curve|shift in demand|quantity demanded/i,
    title:['沿需求曲线移动和整条线移动','Moving along or shifting a demand curve'],
    why:['涨价后少买了 20 份，需求曲线也要向左挪吗？','If a price rise cuts purchases by 20, must the demand curve shift left?'],
    controls:[price('before','原来单价','Initial price',4),price('after','后来单价','Next price',6),ctl('shift','同价时多买的份数','Change at each price',-20,40,20,5)],
    compare:['shift',0,20],
    fields:[['amount','需求量（份）','Quantity demanded'],['price','单价','Price','¥'],['shift','同价时多买（份）','Change at same price']],
    data:(p,t)=>{const a=demand(p,t);return [a.amount,a.price,a.move]},
    marks:(_,e)=>[stop('start','原来','Original',0),stop('along','只变价格','Price only',2),stop('end','再变需求','Demand shifts',e)],
    frame:(_,t,zh)=>t<=2?zh?'先变价格':'Price changes':zh?'保持价格':'Price held',
    hint:['拖图上的点先看价格变化，再看同一价格下的需求变化。','Drag the point through the price change, then through a shift at a fixed price.'],
    note:['价格变时，点沿原来的线走。相同价格下也会多买或少买，才要把整条线移过去。','Changing price traces the old curve. Changes in quantities at unchanged prices move the entire curve.'],
    math:[tex`Q_D=100-10P+\Delta`],
    assume:['线性例子。P 为每份价格，单位元，Q 为同一时期的份数。先只调价格，后只改截距。只画非负的量。','Linear example, yuan per item and units per period. First vary price, then shift the intercept. Only nonnegative quantities drawn.'],
    source:'OpenStax · Shifts in demand and supply',
  }),
  ceiling:lab({
    cue:/价格上限|限价与短缺|最高限价|price ceiling|binding price cap/i,
    title:['价格上限与短缺','Price ceiling and shortage'],
    why:['把最高价压下来，想买的人增加，买到的数量也一定增加吗？','Does a lower price ceiling let more people actually buy?'],
    controls:[ctl('cap','价格上限','Price cap',0,12,3,.5,'¥'),ctl('peak','需求降到 0 时的单价','Choke price',6,16,10,1,'¥'),ctl('units','免费时的需求量','Demand at zero price',20,200,100,10)],
    compare:['cap',10,3],
    fields:[['traded','最多成交（份）','Maximum traded'],['supply','供给量（份）','Supplied'],['demand','需求量（份）','Demanded'],['gap','短缺（份）','Shortage'],['price','成交单价','Price','¥']],
    data:(p,t)=>{const v=shortage(p,t);return [v.traded,v.supplied,v.wanted,v.lack,v.traded>0?v.price:'—']},
    marks:(_,e)=>[stop('start','原均衡','Original',0),stop('half','调整一半','Halfway',e/2),stop('end','新上限','New cap',e)],
    forecast:{at:'end',direct:true,label:'最多成交的份数',en:'Maximum traded quantity',unit:'',scale:p=>({min:0,max:p.units!,step:p.units!/100,start:p.units!/2}),
      read:(p,t)=>shortage(p,t).traded,explain:(p,t,zh)=>{const v=shortage(p,t)
        if(v.cap>=v.eq)return zh?'上限没有压低均衡价格，供需仍在交点相等。':'The cap does not bind. Supply and demand still meet.'
        return zh?`买家想要 ${fmt(v.wanted)} 份，还差 ${fmt(v.lack)} 份。成交量受卖家愿意拿出的数量限制。`:`Buyers want ${fmt(v.wanted)}, leaving ${fmt(v.lack)} unfilled. Supply limits sales.`}},
    given:(p,zh)=>zh?`每份最高 ${p.cap} 元。圆点是需求，方块是供给。`:`Price cap ¥${p.cap}. Circle for demand, square for supply.`,
    hint:['上下拖动限价线，超过两条线的交点再看。','Drag the cap vertically across the intersection.'],
    note:['若上限高于均衡价，成交价仍按交点算。上限低于均衡价时，短缺是需求量减去供给量。','Above equilibrium the ceiling does not bind. Below equilibrium the excess of demand over supply measures the shortage.'],
    math:[tex`Q_S=NP/P_0,\quad Q_D=N-Q_S`,tex`P=\min(P_{\rm cap},P_0/2)`],
    assume:['线性供需，N 是零价需求量，P₀ 是需求归零价格。每期以份计，价格以元计。只算最多成交量，忽略配给损耗和其他途径。','Linear curves, N units demanded at zero price, choke price P₀ in yuan. Maximum feasible trades per period, no rationing losses or secondary market.'],
    source:'OpenStax · Price ceilings and price floors',
  }),
  elasticity:lab({
    cue:/需求价格弹性|需求的价格弹性|需求弹性.{0,6}(?:中点|价格|百分比)|中点法.{0,5}(?:需求|弹性)|price elasticity of demand|midpoint elasticity/i,
    title:['需求价格弹性与中点法','Price elasticity of demand by the midpoint method'],
    why:['沿着同一条直线，斜率相同，弹性也相同吗？','Does constant slope imply constant elasticity along a straight line?'],
    controls:[price('a','起点价格','Start price',2),price('b','终点价格','End price',4)],
    compare:['a',6,2],
    fields:[['elasticity','需求价格弹性（绝对值）','Absolute elasticity'],['dp','价格变化率','Price change','%'],['dq','需求量变化率','Quantity change','%']],
    data:(p,t)=>{const a=elasticity(p,t);return [a.ratio??'—',100*a.dp,100*a.dq]},
    marks:(_,e)=>[stop('start','同一点','Same point',0),stop('end','第二个价格','Second price',e)],
    hint:['上下拖动两端，菱形表示中点。两点重合时不报弧弹性。','Drag either price. The diamond marks the midpoint. Use two distinct prices to measure arc elasticity.'],
    note:['都涨 2 元、少卖 20 份，百分比却要分别除以中点的价格和数量。两个分母都变了。','A rise of 2 yuan cuts demand by 20. Percentage changes divide by midpoint price and quantity, both of which vary.'],
    math:[tex`Q=100-10P`,tex`|E|=\left|\frac{\Delta Q/\bar Q}{\Delta P/\bar P}\right|`],
    assume:['同一条线性需求曲线上的两点，价格为每份元数，数量为份。中点法，结果取绝对值。两点重合时不把点弹性当弧弹性。','Two points on one linear curve, yuan per unit and units. Absolute midpoint arc elasticity, not evaluated at identical prices.'],
    source:'OpenStax · Price elasticity of demand',
  }),
  purchasing:lab({
    cue:/复利|名义收益|实际购买力|通胀.{0,6}(?:购买力|储蓄)|compound interest|purchasing power|real returns/i,
    title:['复利与实际购买力','Compound interest and purchasing power'],
    why:['余额每年都增加，能买到的东西就一定更多吗？','Does a growing balance always buy more?'],
    controls:[ctl('cash','起始金额','Starting amount',100,10000,1000,100,'¥'),ctl('interest','年利率','Annual interest',0,15,5,.5,'%'),ctl('inflation','年通胀率','Annual inflation',-3,15,8,.5,'%'),ctl('years','年数','Years',2,20,5,1,'yr',true)],
    duration:5,compare:['inflation',0,8],
    fields:[['real','按起初物价折算','At initial prices','¥',2],['nominal','账面余额','Nominal balance','¥',2],['index','价格倍数','Price multiple']],
    data:(p,t)=>{const a=balance(p,t);return [a.real,a.nominal,a.index]},
    marks:(p,e)=>[stop('start','存入时','Deposit',0),stop('one','满 1 年','After year 1',e/p.years!),stop('end','期末','Last year',e)],
    frame:(p,t,zh)=>balance(p,t).year+(zh?' 年':' yr'),
    hint:['拖动年份。把通胀率调得和利率相同，看看虚线。','Drag through the years. Match inflation to interest and check the dashed line.'],
    note:['把账面金额除以物价变成原来的多少倍，才可以按同一年的价格比较。','Divide by the price multiple to compare amounts at the same base-year prices.'],
    caption:['每年末结算 · 连线只连接各年末','Annual compounding · lines connect year-end values'],
    math:[tex`B_n=B_0(1+r)^n`,tex`R_n=B_n/(1+\pi)^n`],
    assume:['教学算例。固定年有效利率和通胀率，无税费和新增存取。金额为元，实际金额按第 0 年物价折算。','Hypothetical fixed effective annual rates. No fees, taxes or cash flows. Yuan, with real amounts in year-zero prices.'],
    source:'OpenStax · Compound interest / St. Louis Fed · Adjusting for inflation',
  }),
  repay:lab({
    cue:/等额本息|摊还贷款|贷款摊销|等额还款|loan amortization|amortizing loan/i,
    title:['等额本息与贷款摊销','Loan amortization with level payments'],
    why:['每期还同样的钱，欠的本金就每次少同样多吗？','Do equal payments reduce principal by equal amounts?'],
    controls:[ctl('principal','借款本金','Initial principal',100,50000,1000,100,'¥'),ctl('rate','每期利率','Rate per period',0,12,10,.5,'%'),ctl('periods','期数','Periods',2,18,3,1,'',true)],
    duration:5,compare:['rate',0,10],
    fields:[['principal','当期归还本金','Principal paid','¥',2],['interest','当期利息','Current interest','¥',2],['debt','剩余本金','Balance','¥',2],['payment','每期还款','Payment','¥',2]],
    data:(p,t)=>{const a=loan(p,t);return [a.part?.principal??0,a.part?.interest??0,a.debt,a.payment]},
    marks:(p,e)=>[stop('first','第 1 期','First payment',e/p.periods!),stop('end','最后一期','Last payment',e)],
    frame:(p,t)=>loan(p,t).k+' / '+p.periods,
    hint:['拖列下方的圆点切到另一期。把利率改成 0 再对照。','Drag the ring below the columns to pick another period. Compare with zero interest.'],
    note:['利息按期初还欠的本金算。欠得越少，固定还款额里能拿来还本金的就越多。','Interest uses the opening balance. Less outstanding debt leaves more of the payment for principal.'],
    caption:['自拟例子 · 每期等长，金额展示到分','Classroom example · equal periods, display rounded to cents'],
    math:[tex`A=Pr/(1-(1+r)^{-n}),\quad A(0)=P/n`,tex`I_k=rB_{k-1},\quad B_k=B_{k-1}+I_k-A`],
    assume:['固定每期利率，期末支付，无其他费用。P 为元，r 为每期利率。中间不舍入，仅显示时四舍五入，分项显示相加偶尔差 0.01 元。','Fixed per-period rate, end-of-period payments. No fees. Yuan. No intermediate rounding. Displayed cents may differ by one cent in a sum.'],
    source:'OpenStax · Loan amortization',
  }),
}
