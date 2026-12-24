/** 一次看全所有封面场景和配色。 */
import { createRoot } from 'react-dom/client'
import { Cover } from '../../src/client/ui/cover.js'
import { TutorFace, TutorFigure } from '../../src/client/ui/tutor.js'
import { UI_STYLES } from '../../src/client/ui/styles.js'

const dark = location.search.includes('dark')
if (dark) document.body.dataset.dsDarkTheme = 'dark'
document.body.style.background = dark ? '#151517' : '#fff'
const titles = ['CPU 是怎么从内存里取数据的', 'HTTP 缓存', '导数的直觉', 'Python 列表', '供给和需求', '罗马共和国', '光合作用', '英语写作', '为什么天空是蓝的', '化学键', '怎么做决定', '时间管理']
createRoot(document.getElementById('app')!).render(
  <div className="dt2-home"><style>{UI_STYLES}</style>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16 }}>
      {titles.map((t) => <button key={t} style={{ all: 'unset' }}><Cover title={t} draw={!location.search.includes("still")} /><div>{t}</div></button>)}
    </div>
    <p><TutorFace size={40} /> <TutorFace size={40} mood="talk" /> <TutorFace size={28} mood="think" /> <TutorFigure /></p>
  </div>)
