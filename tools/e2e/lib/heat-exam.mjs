/**
 * 走查用的几张《热学》往年卷子，自己编的，每次现做。三份文件、四张卷子，故意做成常见的几种样子：
 * 竖着一栏、题号一直往下编；横着两栏、开头有注意事项、每个大题重新编号；一份文件里装订着两年的，各带参考答案。
 */
import { execFile } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

const four = (...list) => `<p class="opt">${list.map((text, i) => `<span>${'ABCD'[i]}．${text}</span>`).join('')}</p>`
const COOL = `<svg viewBox="0 0 300 170" width="300"><path d="M30 8V150H292" fill="none" stroke="#333"/><path d="M30 22 ${Array.from({ length: 26 }, (_, i) => `L${30 + i * 10} ${(136 - 114 * Math.exp(-i / 6)).toFixed(1)}`).join(' ')}" fill="none" stroke="#222" stroke-width="2"/><path d="M30 136H292" stroke="#888" stroke-dasharray="5 5"/><text x="36" y="18" font-size="12">90 ℃</text><text x="236" y="131" font-size="12">20 ℃</text><text x="262" y="166" font-size="12">t / 分钟</text></svg>`
const TUBE = '<svg viewBox="0 0 300 150" width="280"><path d="M40 20V120Q40 138 60 138H240Q260 138 260 120V20" fill="none" stroke="#333" stroke-width="2"/><path d="M150 20V138" stroke="#333" stroke-dasharray="4 4" stroke-width="2"/><path d="M41 60H149M151 60H259" stroke="#555"/><text x="72" y="100" font-size="13">清水</text><text x="180" y="100" font-size="13">浓盐水</text><text x="122" y="14" font-size="12">半透膜</text></svg>'
const room = (mm) => `<div style="height:${mm}mm"></div>`

/** 考的是哪个考点。只给假导师看，不印在卷子上。 */
export const COOLING = '变凉有多快', MOVING = '热怎么跑', OSMOSIS = '水往哪边走', WARMTH = '温度是什么', AMOUNT = '热量算一算'
const q = (topic, text, extra = '') => ({ topic, text, extra })
const A2022 = {
  title: '2022 年秋季学期《热学》期末考试试卷', wide: false,
  parts: [
    ['一、选择题（本大题共 6 小题，每小题 5 分，共 30 分）', [
      q(COOLING, '一杯 90 ℃ 的咖啡放在 20 ℃ 的房间里，凉得最快的时候是', four('刚倒出来时', '放了一半时间时', '快到室温时', '一直一样快')),
      q(MOVING, '铁勺放进热汤里，勺柄慢慢变烫，热主要靠的是', four('传导', '对流', '辐射', '蒸发')),
      q(OSMOSIS, '把红细胞放进很浓的盐水里，它会', four('胀大', '皱起来', '不变', '破掉')),
      q(WARMTH, '一杯水的温度升高，说明水里的分子', four('变大了', '变多了', '动得更快了', '变重了')),
      q(COOLING, '用「牛顿冷却定律」描述一杯水变凉，变凉的快慢和什么成正比？', four('水的多少', '杯子的颜色', '水和周围差多少度', '放了多久')),
      q(MOVING, '太阳晒得脸发热，这时热是靠什么传过来的？', four('传导', '对流', '辐射', '摩擦')),
    ]],
    ['二、填空题（本大题共 3 小题，每小题 6 分，共 18 分）', [
      q(COOLING, '房间 20 ℃，一杯水从 80 ℃ 凉到 50 ℃ 用了 10 分钟，再凉到 35 ℃ 还要大约 ______ 分钟。'),
      q(AMOUNT, '把 2 kg 的水从 20 ℃ 加热到 70 ℃，水吸收的热量是 ______ J。（水的比热容取 4.2×10³ J/(kg·℃)）'),
      q(OSMOSIS, '半透膜两边，一边是清水，一边是浓盐水，水总的来说往 ______ 那一边走。'),
    ]],
    ['三、计算和简答题（本大题共 3 小题，共 52 分）', [
      q(COOLING, '（18 分）一杯咖啡在 20 ℃ 的房间里变凉，温度随时间的变化如图所示。<br>（1）为什么曲线前面陡、后面平？<br>（2）曲线最后停在哪里？说说理由。', COOL),
      q(MOVING, '（16 分）保温杯有两层壁，中间抽成真空，内壁还镀了一层银。请说明它分别挡住了哪几种传热的方式。', room(26)),
      q(AMOUNT, '（18 分）把一块 0.5 kg、100 ℃ 的铁放进 1 kg、20 ℃ 的水里，不考虑热量散失，求最后的温度。（铁的比热容取 0.46×10³ J/(kg·℃)）', room(30)),
    ]],
  ],
}
const A2023 = {
  title: '2023 年秋季学期《热学》期末考试试卷', wide: true,
  notes: ['答卷前，请把姓名、学号写在答题纸上。', '选择题每题只有一个答案。', '考试结束后，把试卷和答题纸一起交回。'],
  parts: [
    ['一、选择题（每小题 4 分，共 20 分）', [
      q(OSMOSIS, '腌黄瓜时加盐，黄瓜会出水，这是因为', four('盐把水吸热了', '水从淡的一边往浓的一边走', '黄瓜被压坏了', '盐化成了水')),
      q(COOLING, '两杯同样的茶，一杯放在 0 ℃ 的室外，一杯放在 25 ℃ 的室内，刚开始时', four('室外的凉得快', '室内的凉得快', '一样快', '都不变')),
      q(MOVING, '锅里的水烧热时上下翻滚，这种传热的方式叫', four('传导', '对流', '辐射', '渗透')),
      q(COOLING, '一杯热水放得足够久，它的温度最后', four('变成 0 ℃', '停在室温', '比室温低一点', '一直往下降')),
      q(WARMTH, '下面哪一样说的是「温度」？', four('一个东西有多烫', '一个东西里有多少热', '烧水用了多少火', '水有多重')),
    ]],
    ['二、简答题（每小题 10 分，共 30 分）', [
      q(COOLING, '急着喝咖啡，牛奶是现在就加，还是等 5 分钟再加？哪一种 5 分钟后更凉？用「差得越多，凉得越快」来说明。', room(20)),
      q(OSMOSIS, '如图，半透膜隔开清水和浓盐水。过一会儿，两边的水面会怎么变？为什么？', TUBE),
      q(MOVING, '冬天摸铁栏杆比摸木头凉，可是它们的温度其实一样。这是为什么？', room(18)),
    ]],
    ['三、计算题（本大题共 2 小题，共 50 分）', [
      q(COOLING, '（25 分）房间 20 ℃，一杯水 5 分钟里从 100 ℃ 凉到 60 ℃。<br>（1）再过 5 分钟是多少度？<br>（2）大约什么时候凉到 25 ℃？', room(30)),
      q(AMOUNT, '（25 分）电热壶每秒给水 1500 J 的热。把 1.5 kg、20 ℃ 的水烧到 100 ℃，至少要多少秒？', room(26)),
    ]],
  ],
}
const small = (year, list, answers) => ({ title: `${year} 年《热学》期末考试真题`, wide: false, parts: [['一、选择题（每题 10 分）', list.slice(0, 4)], ['二、简答题（每题 15 分）', list.slice(4)]], answers })
const A2020 = small(2020, [
  q(COOLING, '关于一杯热水变凉，下面说得对的是', four('先慢后快', '先快后慢', '一直一样快', '忽快忽慢')),
  q(MOVING, '真空里也能传热的方式是', four('传导', '对流', '辐射', '都不能')),
  q(OSMOSIS, '把红细胞放进清水里，它会', four('皱起来', '胀大', '不变', '变硬')),
  q(WARMTH, '冰水混在一起时，温度是', four('100 ℃', '20 ℃', '0 ℃', '零下 10 ℃')),
  q(COOLING, '法医量体温能估出人走了多久，用的是哪条定律？说说它的大意。'),
  q(OSMOSIS, '为什么人渴了不能喝海水？'),
], ['1．B　2．C　3．B　4．C', '5．牛顿冷却定律：变凉的快慢和「比周围烫多少」成正比。', '6．海水比身体里的水更浓，喝下去以后，细胞里的水反而会往外走。'])
const A2021 = small(2021, [
  q(COOLING, '一碗 80 ℃ 的汤放在 20 ℃ 的房间里，10 分钟凉到 50 ℃。再过 10 分钟，它大约是', four('20 ℃', '30 ℃', '35 ℃', '40 ℃')),
  q(MOVING, '暖气片一般装在窗户下面、靠近地面的地方，主要是为了利用', four('传导', '对流', '辐射', '蒸发')),
  q(MOVING, '穿羽绒服暖和，是因为羽绒里的空气', four('会发热', '传热很慢', '很重', '会吸水')),
  q(OSMOSIS, '输液用的生理盐水要配成 0.9%，是因为', four('便宜', '好喝', '和血液一样浓', '能杀菌')),
  q(COOLING, '同样一杯热水，倒进大盘子里比放在杯子里凉得快。这和「差多少度」有关系吗？说说你的理由。'),
  q(WARMTH, '用分子的运动说说：为什么糖在热水里化得更快？'),
], ['1．C　2．B　3．B　4．C', '5．没有关系，刚开始差的度数一样，是接触空气的面积变大了。', '6．温度越高，分子动得越快，跑得开。'])

/** 三份文件，每份里有哪几张卷子。 */
export const EXAMS = [
  { file: '热学 2022 期末.pdf', papers: [A2022] },
  { file: '热学 2023 期末.pdf', papers: [A2023] },
  { file: '热学历年真题 2020-2021.pdf', papers: [A2020, A2021] },
]
/** 一张卷子里一题一题的考点，照先后。 */
export const topicsIn = ({ parts }) => parts.flatMap(([, list]) => list.map(({ topic }) => topic))

function paperHtml({ title, parts, notes, answers, wide }) {
  let no = 0
  const body = parts.map(([head, list]) => {
    if (wide) no = 0
    return `<h2>${head}</h2>${list.map(({ text, extra }) => `<div class="q"><p>${(no += 1)}．${text}</p>${extra}</div>`).join('')}`
  }).join('')
  return `<article class="${wide ? 'wide' : ''}"><h1>${title}</h1><p class="info">考试时间：120 分钟　满分：100 分</p>${notes ? `<div class="notes"><b>注意事项：</b>${notes.map((text, i) => `<p>${i + 1}．${text}</p>`).join('')}</div>` : ''}${body}${answers ? `<section class="key"><h1>${title.slice(0, 6)}《热学》期末考试真题 参考答案</h1>${answers.map((text) => `<p>${text}</p>`).join('')}</section>` : ''}</article>`
}
const html = (papers) => {
  const wide = papers.some((one) => one.wide)
  return `<!doctype html><html lang="zh"><meta charset="utf-8"><title>热学</title><style>@page{size:${wide ? 'A3 landscape' : 'A4'};margin:20mm ${wide ? '22mm' : '24mm'} 18mm;@bottom-center{content:"第 " counter(page) " 页 共 " counter(pages) " 页";font:12px "Songti SC",serif}}*{box-sizing:border-box}body{margin:0;font:15.5px/1.85 "Songti SC","Noto Serif CJK SC",serif;color:#111}article{break-after:page}article:last-child{break-after:auto}.wide{columns:2;column-gap:26mm}h1{margin:0 0 6px;font:700 21px/1.5 "Songti SC",serif;text-align:center}.info{margin:0 0 14px;text-align:center}.notes{margin-bottom:14px;padding:8px 14px;border:1px solid #333}.notes p{margin:0}h2{margin:18px 0 8px;font:700 16px/1.7 "Songti SC",serif;break-after:avoid}.q{margin:0 0 12px;break-inside:avoid}.q p{margin:0}.opt{display:grid;grid-template-columns:${wide ? '1fr 1fr' : 'repeat(4,1fr)'};padding-left:22px}svg{display:block;margin:8px auto}.key{break-before:page}</style>${papers.map(paperHtml).join('')}</html>`
}

/** 在 `folder` 里把三份都做出来，返回它们的位置。 */
export async function printExams(folder, exams = EXAMS) {
  return Promise.all(exams.map(async ({ file, papers }, i) => {
    const own = join(folder, `exam-${i}`)
    await mkdir(own, { recursive: true })
    const [source, out] = [join(own, 'exam.html'), join(own, file)]
    await writeFile(source, html(papers))
    await promisify(execFile)(process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${join(own, 'chrome')}`, '--no-pdf-header-footer', `--print-to-pdf=${out}`, pathToFileURL(source).href], { timeout: 40_000 })
    return out
  }))
}
