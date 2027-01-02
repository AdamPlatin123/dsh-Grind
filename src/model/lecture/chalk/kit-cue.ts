/**
 * 在一段话里认素材的关键词。中文照写的认；英文单个词另有三条规矩，不然 process 里会认出 ROC，since 里会认出 sinc：
 * 从词头认起；缩写要整个词都对上；日常也用的词，旁边得有本行的话才算。
 */
const NEVER = '(?!)'
/** 日常也用的词，和旁边该有的话。写成 NEVER 的是缩写，小写出现时只是普通词。 */
const PLAIN: readonly (readonly [words: string, near: string])[] = [
  ['camp nap leverage leveraged sublime westerner westernize westernization wagnerian convoluted calvinism calvinist calvinistic censorship censorious discriminatory stratagem trenchant dwelling dwelled boosterism', NEVER],
  ['sir', 'epidemic|infect|susceptible'], ['rest', '\\bAPI|\\bHTTP|endpoint|resource'], ['decoder', '74|address|select|demultiplex|logic|译码|地址|逻辑|片选'], ['page', '\\bgel|protein|\\bSDS|凝胶|蛋白|电泳'], ['western', 'blot|antibod|protein'], ['alt ast got', 'liver|enzyme|transamin|amino'], ['cop', 'refrigerat|heat pump|carnot'], ['cow', '\\bfork|\\bcopy'], ['fat', 'file|cluster|\\bdisk'], ['fin', '\\bTCP|\\bACK|\\bSYN'],
  ['rip', 'rout|hop|distance vector'], ['raid', '\\bdisk|parity|stripe'], ['scan', '\\bdisk|\\bseek'], ['join joins joined', '\\bSQL|table|inner|outer|\\brows'], ['nor', '\\bgate|\\bNAND'], ['react', 'agent|thought|\\btool'], ['cart', '\\btree|split|gini'], ['moe', 'expert|router'], ['pal', 'array|\\bgate|logic'], ['asa', 'triangle|congru|\\bSAS'],
  ['ami', '\\bcode|bipolar'], ['pam', '\\bcas9|crispr|guide'], ['cam cams', 'follower|profile|\\blift|dwell'], ['rope', 'position|embed|attention'], ['fir', '\\bIIR|filter|impulse'], ['lasso', 'regulari|penalty|ridge|coefficient'], ['transformer transformers', 'attention|encoder|decoder|token|\\bGPT|language model|\\bhead|architecture|block|from bottom to top'],
  // 计算机
  ['promise promises promised', 'async|await|javascript|\\bjs\\b|callback|\\.then|timer|queue'], ['finally', '\\btry\\b|\\bcatch|except'], ['margin margins padding', '\\bcss\\b|border|\\bbox\\b'], ['pivot pivotal', 'table|quicksort|partition|\\brow'],
  ['branching', '\\bif\\b|\\belse|condition'], ['yield yields yielded', 'generator|python|iterator|\\bnext\\('], ['collision collisions', 'hash|bucket|probing|key'], ['forwarding pipeline pipelines', 'instruction|processor|\\bCPU|hazard|stall|operand|stage|cycle'],
  ['flooding', 'switch|frame|\\bMAC\\b|router'], ['fork forked', 'process|child|parent|copy|system call|page table'], ['segmentation', 'memory|paging|segment table|fault'], ['socket sockets', '\\bTCP|\\bUDP|client|server|bind|network'], ['tunneling tunnelling', 'packet|\\bVPN|\\bIP\\b|protocol'],
  ['encapsulate encapsulated encapsulation', 'packet|frame|header|layer|protocol'], ['reducer', 'gear|speed|shaft'], ['constructor', 'class|object|instance'], ['accumulator', 'loop|variable|\\+=|sum'], ['adam', 'optimi[sz]|momentum|gradient|learning rate'], ['dropout dropouts', 'neural|layer|overfit|neuron|train'],
  ['pruning', 'minimax|alpha|game|search'], ['contrastive', 'learn|loss|embedding'], ['dice', 'coefficient|score|loss|overlap|mask'], ['generalization', 'model|train|error|data'], ['residual residuals', 'regress|fit|least squares|predict|line'], ['bagging', 'tree|forest|model|sample'],
  ['spool', 'print|queue|disk'], ['thrashing', 'page|memory|process'], ['latch', 'flip|gate|\\bSR\\b|circuit|output'],
  // 数学、物理、电
  ['chord chords', 'circle|radius|line|cent(?:er|re)|arc'], ['combination combinations permutation permutations', 'choose|order|count|arrange|\\bnCr|\\bC\\('], ['locus loci', 'point|moves|distance|equidistant'], ['curl circulation', 'vector|field|divergence|stokes|line integral'],
  ['congruent congruence', 'mod|remainder|integer'], ['constellation', '\\bQAM|\\bPSK|symbol|modulat'], ['butterfly', '\\bFFT|fourier|stage'], ['envelope', 'carrier|modulat|signal|\\bAM\\b'], ['breakaway', 'locus|pole|root'], ['manchester', 'cod(?:e|ing)|encod|bit'], ['moore mealy', 'machine|state'],
  ['boost buck chopper chopped', 'converter|voltage|duty|inductor'], ['reluctance', 'magnet|flux|core|gap'], ['generator generators', 'coil|\\bemf\\b|magnet|\\bAC\\b|turbine|current'], ['resolve resolved resolves', 'aperture|diffract|rayleigh|telescope|microscope'], ['glare', 'polar|brewster|reflect'],
  ['irreversible irreversibly', 'entropy|thermodynam|gas|process|heat'], ['controllable observable uncontrollable unobservable', 'state|system|matrix|controllab|observab'], ['impulse', 'response|function|momentum|force|signal|dirac|pulse|slope'], ['superposition', 'layer|strata|rock'], ['weber', 'flux|magnet|tesla'], ['discontinuity', 'limit|function|jump'],
  ['mason', 'gain|signal|graph|loop'], ['discriminator', 'generator|\\bGAN|adversar'], ['bode', 'plot|diagram|gain|phase'], ['multistage', 'amplif|gain'], ['elevator', 'scale|weight|accelerat'], ['inverter', '\\bDC\\b|\\bAC\\b|gate|voltage|\\bPWM'],
  // 化学和生命科学
  ['axial equatorial', 'chair|hexane|substituent|bond|position'], ['staggered eclipsed conformation', 'ethane|butane|newman|bond|dihedral|front group|staggered|eclipsed'], ['elimination', '\\bE[12]\\b|alkene|\\bbase\\b|halide|leaving|消除反应|烯|卤代|离去'], ['rearrangement', 'carbocation|hydride|shift'], ['disconnection', 'synthe|target|bond'], ['suspension suspensions', 'colloid|solution|particle|settle'],
  ['filtering', 'funnel|paper|solid|crystal'], ['multiplicity', '\\bNMR|signal|proton|peak|splitting'], ['hardy', 'weinberg'], ['cascade', 'enzyme|kinase|signal|clot|receptor'], ['booster', 'dose|shot|vaccin|antibod'], ['potency efficacy', 'drug|dose|agonist|receptor'], ['antagonist antagonists', 'drug|receptor|agonist|dose'],
  ['susceptible', 'infect|recover|epidemic'], ['censor censored censoring', 'surviv|patient|data|follow-up'], ['cleavage', 'zygote|embryo|blast|egg'], ['cycling', 'cell|phase|mitosis'], ['promoter', 'gene|\\bRNA|\\bDNA|operon|transcri'], ['primer primers', '\\bPCR|\\bDNA|strand|anneal|polymerase'], ['knockout', 'gene|mouse|mice|cell'],
  ['vector vectors', 'plasmid|clon|insert|restriction|ligase|质粒|克隆|重组|酶切|载体'], ['inversion translocation', 'chromosom|karyotype|gene|segment'], ['tertiary quaternary subunit subunits', 'protein|structure|fold|polypeptide'], ['unfolded unfolding', 'protein|denatur|heat'], ['accommodation', '\\beye|lens|focus|ciliary'],
  ['sympathetic', 'nerv|autonomic|heart rate|adrenal'], ['stroke strokes', 'brain|arter|clot|patient|blood|weak|paraly'], ['fracture fractures', 'bone|heal|callus|cast'],
  // 工程和地学
  ['fatigue', 'metal|crack|cycle|stress|steel|limit|\\blife'], ['settlement settlements', 'soil|foundation|clay|consolidat|footing'], ['deviation deviations', 'toleranc|shaft|hole|\\bfit'], ['flatness straightness roundness circularity parallelism perpendicularity', 'toleranc|datum|surface'], ['hatching sleeve bushing', 'shaft|section|drawing|hole'], ['dwell follower followers', '\\bcam\\b|rise|return'],
  ['cylinder cylinders', 'disk|track|sector'], ['dislocation dislocations', 'crystal|lattice|slip|burgers|plane'], ['necking', 'tensile|stress|strain|specimen'], ['dendrite dendrites dendritic', 'grain|solidif|crystal|alloy|melt'], ['streamline streamlined streamlines', 'flow|fluid|cylinder|pressure'], ['manning', 'channel|flow|roughness|slope'], ['moody', 'friction|pipe|reynolds|chart'],
  ['trench trenches', 'plate|ocean|subduct'], ['strata', 'rock|layer|sediment|fossil'], ['terminator', '\\bday\\b|night|sunlight|\\bEarth'], ['placer', 'deposit|gold|river|ore'], ['delta deltas', 'river|sediment|mouth|sea'], ['crater eruption', 'volcan|lava|magma|impact|moon'],
]
/** 好几门课都叫这个名字，夹在中文里也得有旁边的话：向量和基因载体都叫 vector，页框和凝胶都写 page。 */
const SHARED: ReadonlySet<string> = new Set(['vector', 'vectors', 'page', 'elimination', 'decoder'])
/** 公式里的命令只有函数名算数：\pi 不是等电点 pI，\pm 不是 pM，\delta 不是三角洲。 */
const FUNCTION = /^(?:sin|cos|tan|ln|log|exp|lim|int)/
const near = new Map(PLAIN.flatMap(([words, with_]) => words.split(' ').map((word) => [word, new RegExp(with_, 'i')] as const)))
const CJK = /[\u3040-\u30ff\u3400-\u9fff]/, LETTER = /[A-Za-z]/
/** 短词后面只许跟变化的词尾：biot 后面跟 ic 就不是毕渥了。 */
const ENDING = /^(?:'?s|es|d|ed|ing|ers?|n)$/i

const everywhere = new WeakMap<RegExp, RegExp>()
const globalOf = (cue: RegExp): RegExp => { const have = everywhere.get(cue) ?? new RegExp(cue.source, 'gi'); everywhere.set(cue, have); return have }
const capitals = (word: string): boolean => (word.match(/[A-Z]/g) ?? []).length >= 2
/** 关键词里写的就是缩写：每一处都至少两个大写字母。 */
function shortFor(cue: RegExp, word: string): boolean {
  const spelled = cue.source.replace(/\\[A-Za-z]/g, ' ').match(new RegExp(`(?<![A-Za-z])${word}(?![a-z])`, 'gi'))
  return !!spelled && spelled.every(capitals)
}

function counts(cue: RegExp, text: string, hit: string, at: number): boolean {
  if (CJK.test(hit)) return true
  if (LETTER.test(hit[0]!) && (LETTER.test(text[at - 1] ?? '') || (text[at - 1] === '\\' && !FUNCTION.test(hit)))) return false
  if (!/^[A-Za-z]+$/.test(hit)) return true
  const tail = /^(?:'s\b|[A-Za-z]*)/.exec(text.slice(at + hit.length))![0], short = shortFor(cue, hit)
  if (tail && (short ? !/^'?s$/.test(tail) : hit.length <= 5 && !ENDING.test(tail))) return false
  // 夹在中文里的英文就是在说这个术语
  const word = (hit + tail).toLowerCase(), shared = SHARED.has(word)
  if ((!shared && CJK.test(text.slice(Math.max(0, at - 8), at + hit.length + 8))) || (short && capitals(hit))) return true
  const need = near.get(word)
  return !need || need.test(text.slice(Math.max(0, at - 60), at)) || need.test(text.slice(at + hit.length, at + hit.length + 60))
}

/** 关键词在这段话里第一次真的出现在哪；没有就是 -1。 */
export function cueAt(cue: RegExp, text: string): number {
  const all = globalOf(cue)
  all.lastIndex = 0
  for (let hit = all.exec(text); hit; hit = all.exec(text)) {
    if (hit[0] && counts(cue, text, hit[0], hit.index)) return hit.index
    all.lastIndex = hit.index + 1
  }
  return -1
}
export const cued = (cue: RegExp, text: string): boolean => cueAt(cue, text) >= 0
