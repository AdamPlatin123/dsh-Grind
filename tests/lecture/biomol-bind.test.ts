import {expect,it} from 'vitest'
import {bind} from '../../src/model/lecture/visual/bind-biomol.js'
import {models} from '../../src/model/lecture/labs/biomol.js'
import {checkModel,settings} from '../../src/model/lecture/physics/registry.js'
import {paramsAgree} from '../../src/model/lecture/visual/conditions.js'
import {examples} from '../../tools/lessons/labs/biomol.js'

type Key=keyof typeof models
function ready(model:Key,text:string,expected:Record<string,number>){
  const b=bind(model,text)
  expect(b.status,text+' '+b.reason).toBe('ready')
  const a={type:'physics' as const,id:'bio',model,params:b.params,at:'end'}
  const spec=models[model].spec
  expect(b.params.map(p=>p.key)).toEqual(spec.controls.map(c=>c.key))
  expect(checkModel(a),text).toEqual([])
  expect(settings(spec,a)).toEqual(expected)
  expect(paramsAgree(a,b)).toBe(true)
  expect(paramsAgree({...a,params:b.params.map((p,i)=>i?p:{...p,value:p.value+.0001})},b)).toBe(false)
}
function conflicts(key:Key,lines:string[]){
  for(const line of lines){
    const b=bind(key,line)
    expect(b.status,line).toBe('conflict')
    expect(b.params).toEqual([])
    expect(b.reason).toBeTruthy()
  }
}
function partial(key:Key,line:string,known:Record<string,number>){
  const b=bind(key,line)
  expect(b.status,line).toBe('partial')
  expect(Object.fromEntries(b.params.map(p=>[p.key,p.value])),line).toEqual(known)
}

it('四课八套中英原题从文字完整回填，正式模型校验，不借用开场值',()=>{
  for(const [key,example] of Object.entries(examples)){
    if(!example.setup||!example.ask||!example.p)throw Error('Incomplete lesson '+key)
    for(const i of [0,1] as const)ready(key as Key,example.setup[i]+'\n'+example.ask[i],example.p)
  }
})
it('氨基酸的种类、精细 pH 与模型固定的酸度常数分开读取',()=>{
  ready('aminocharge','画出甘氨酸在 pH=0 时的平均净电荷。',{amino:0,ph:0})
  ready('aminocharge','天冬氨酸，pH 2.765014，画出电荷曲线。',{amino:1,ph:2.765014})
  ready('aminocharge','Plot lysine at pH 10.51. The pKa values are 2.18, 8.95 and 10.53.',{amino:2,ph:10.51})
  ready('aminocharge','Glycine pH 6.2, which is larger: pK₁ or pK₂?',{amino:0,ph:6.2})
  ready('aminocharge','甘氨酸 pK₁=2.34，pK₂=9.60。\n从 pH 0 扫到 5.97，标出电荷。',{amino:0,ph:5.97})
  ready('aminocharge','甘氨酸 pH=７.１４２，图中显示 pH=2.34。',{amino:0,ph:7.142})
  partial('aminocharge','甘氨酸只给出 ΔpH=2',{amino:0})
  partial('aminocharge','赖氨酸在等电点带电吗？',{amino:2})
  partial('aminocharge','氨基酸在 pH 7 的电荷是多少？',{ph:7})
  partial('aminocharge','甘氨酸在图中读到 pH=7.4。',{amino:0})
  conflicts('aminocharge',[
    '甘氨酸和天冬氨酸在 pH 7 时的平均电荷','二肽中甘氨酸在 pH=7 的电荷','甘氨酸 pH 7 或 8',
    '甘氨酸 pKa1=2.3、pKa2=9.6，pH 7','赖氨酸 pH=-1','Glycine pH=14.0001',
    'Glycine pH 7 ± .1','Gly pH 6.8–7.3','Gly pH 7 mM','Gly pH 7.\nGly pH 8.',
    '甘氨酸 pH=7 vs 8','甘氨酸 pH=7，随后改为 6','Asp at pH 7 inside the active site',
    'pH=7.0\n换甘氨酸，pH 从 4 到6。','pH=7，甘氨酸与甲硫氨酸的电荷对比',
    '甘氨酸，默认取 pH 7，画电荷曲线','甘氨酸 pH 7.2 + .1',
  ])
})
it('缓冲负荷有方向，初始比有次序，水项的温度固定',()=>{
  ready('bufferpair','pKa 6.834, C = 0.0201 mol/L, [A−]/[HA]=1.2, q=+5000 μM',
    {total:20.1,pka:6.834,ratio:1.2,load:5})
  ready('bufferpair','pKa=6.5，C=10mM，初始比=1:2，净酸当量 3.2 mmol/L',
    {total:10,pka:6.5,ratio:.5,load:-3.2})
  ready('bufferpair','一元弱酸，HA 与 A⁻ 起始等浓度，pKa=7，总浓度=90 mmol/L，q=0',
    {total:90,pka:7,ratio:1,load:0})
  ready('bufferpair','缓冲溶液总浓度 100 毫摩尔每升，初始[HA]=50 mM，pKa=7，[A⁻]/[HA]=1，q=3mM，Kw=10⁻¹⁴。',
    {total:100,pka:7,ratio:1,load:3})
  partial('bufferpair','缓冲对，pKa=7，C=10mM，初始比=1，净碱当量为5',{total:10,pka:7,ratio:1})
  partial('bufferpair','缓冲对初始 pH 为 6，pKa 为 5，q = +1 mmol/L',{pka:5,load:1})
  const initial='缓冲容量，pKa=7，C=10mM，初始比=1，q=+5mM。'
  conflicts('bufferpair',[initial+'初始 pH=8',initial+'30°C',initial+'q=−5mM',initial+'初始[HA]=9mM',
    initial+'温度为310 K',initial+'K_w=10⁻¹⁵',initial+'净酸当量 q=+5mM',initial+'稀释后',initial+'[HA]/[A⁻]=2',
    'pKa=7, C=10mM，初始比=1，q=3 mg','pKa=7, C=10mM，初始比=1，q=41mM',
    'pKa=7, C=10和20 mM，初始比=1，q=5 mM','pKa=7, C=10 mM，初始比=1:0，q=5 mM'])
})
it('氧分压、Hb 的半饱和分压、Mb 的固定常数和无单位的 n 不串用',()=>{
  ready('oxybind','血红蛋白 P₅₀=26.12 Torr，Hill 系数 n=2.78，氧分压为13.25 Torr。',
    {pressure:13.25,p50:26.12,hill:2.78})
  ready('oxybind','Hb P50=20 Torr, n=2, Mb P50=2.8 Torr. pO2=23.4 Torr',{pressure:23.4,p50:20,hill:2})
  ready('oxybind','Hb P50=26 Torr, Hill exponent 2.8, oxygen partial pressure 0',{pressure:0,p50:26,hill:2.8})
  partial('oxybind','Hb P50=26 Torr, n=2.8, ΔpO2=30 Torr',{p50:26,hill:2.8})
  partial('oxybind','肌红蛋白 P50=2.8 Torr, n=1, pO2=2.8 Torr',{pressure:2.8})
  partial('oxybind','血红蛋白，半饱和氧分压为26 Torr，n=1',{p50:26,hill:1})
  partial('oxybind','Hb P50=26, n=2.8, pO2=26',{hill:2.8})
  conflicts('oxybind',['Hb P50=20 Torr, n=2.8 Torr, pO2=20 Torr','Mb P50=1.4 Torr. Hb P50=26 Torr. n=2.8. pO2=13 Torr',
    'Hb P50=26 mM, n=2, pO2=13 Torr','Hb P50=26 Torr, n=2.8, pO2=30 Torr，Mb 的 P50 固定为 6 Torr',
    'Hb P50=26 Torr, n=2.8, pO2=13 Torr，n变为1','Hb is a single chain, P50=26 Torr, n=2.8, pO2=25 Torr','Hb P50=26 Torr, Hill coefficient=5, oxygen pressure=13 Torr',
    'Hb and Mb P50=26 Torr. n=2.8. pO2=13 Torr','Hb P50=26 Torr, n=2.8, pO2=13 Torr or 26 Torr'])
})
it('只有明确给出的抑制类型才给出必然等式，精确区分 α 与 α′、底物与速率单位',()=>{
  const base={s:2,km:2,vmax:120}
  const text='[S] = Km = 2 mM，Vmax 为 120 μM/s，'
  for(const [phrase,alpha,prime] of [
    ['无抑制',1,1],['竞争性抑制 α=3',3,1],['反竞争性抑制 α′=2.5',1,2.5],
    ['纯非竞争性抑制 α=2.2',2.2,2.2],['混合抑制 α′=2.7，α=2.7001',2.7001,2.7],
    ['competitive inhibition, alpha=1.5',1.5,1],['uncompetitive inhibition, alpha prime=1.1',1,1.1],
    [String.raw`\alpha=2, \alpha^\prime=1`,2,1],
  ] as const)ready('enzrate',text+phrase,{...base,alpha,prime})
  for(const rate of ['7200 μmol/L/min','120 μmol·L⁻¹·s⁻¹','0.12 mM/s','1.2×10⁻⁴ mol/L/s']){
    ready('enzrate','[S]=1.988mM;Km=2220 μM;Vmax='+rate+'; α=1.234; α′=1.7',
      {s:1.988,km:2.22,vmax:120,alpha:1.234,prime:1.7})
  }
  ready('enzrate',String.raw`[S] =2 mM K_m=2mM V_{\max}=120 微摩尔每升每秒，无抑制`,{...base,alpha:1,prime:1})
  ready('enzrate',text+'[I]=2 μM，Ki=1 μM，α=3，α′=1',{...base,alpha:3,prime:1})
  partial('enzrate',text+'画出初速曲线',base)
  partial('enzrate',text+'竞争性抑制',{...base,prime:1})
  partial('enzrate','Km′=4mM，Vmax′=60μM/s，[S]=2mM，α=2，α′=2',{s:2,alpha:2,prime:2})
  conflicts('enzrate',[text+'反竞争性抑制 α=1.5，α′=2',text+'纯非竞争性抑制 α=3，α′=2',
    text+'竞争性抑制 α=1',text+'α=2，α′=0.9',text+'不可逆抑制',text+'[S]=3.2mM',text+'α=2，α′=1，非竞争性抑制',
    text+'[I]=4 μM，Ki=1 μM，α=2，α′=1',text+'α=2，α′=1，Km 变为 3 mM',
    '表观 Km=2 mM，[S]=2 mM，Vmax=120 μM/s，α=2，α′=1',
    ...['120 μM','120 μM·s','120 mM/s²','120 μg/s','120 μM/s⁻¹'].map(v=>'Km=2mM,[S]=1mM,α=1,α′=1,Vmax='+v)])
})
it('未涉该学科或模型时完全让出',()=>{
  expect(bind('buoyancy','甘氨酸 pH 7').status).toBe('none')
  expect(bind('constructor','底物浓度=1mM').status).toBe('none')
  expect(bind('bufferpair','What is the TCP buffer capacity in bytes?').status).toBe('none')
  expect(bind('oxybind','256 MB memory binding').status).toBe('none')
  expect(bind('enzrate','1 km是多少米？').status).toBe('none')
  for(const m of Object.keys(models))expect(bind(m,'弹簧质量是 3 kg，画出振动图。').status).toBe('none')
})
