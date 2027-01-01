/**
 * 语音会念错的多音字。交出去念之前，换成同音、只有一个读音的字：「奇函数」念「基函数」，不念「骑函数」。
 *
 * - 只管念，字幕不动。一个字换一个字，长短不变，读到第几个字照样对得上。
 * - 看前后的字才换：「行变换」换，「进行变换」不换；「重排」换，「权重排序」不换。拿不准的不换。
 * - 单子是用 macOS 的婷婷一个词一个词量出来的（2026-12-28）：和换成错读音的字念出来一模一样，就是念错了。
 *   「概率」「参数」「误差」「倒数」这些念得对，不用列。
 */

/** 「相」后面跟着这些，多半是「相互」的相，念 xiāng。 */
const EACH_OTHER = '对同似比等当关互应反接邻交加遇连差隔距信处符称近减乘切容干伴依继通离约传吸斥识见像较信映'
/** 「行」前面是这些，念 xíng。 */
const GOING = '进运执平可施实举飞步旅发流并串送绕航通履推盛横现品言德爬滑游穿试自骑同出暂先'
/** 「一行」「第 3 行」后面是这些，念 xíng 或者不是说矩阵的行。 */
const NOT_ROW = '为动走驶星程进人业政使文径其得不'
/** 「重」前面是这些，说的是轻重，念 zhòng。 */
const HEAVY = '体比权加轻超失称自净毛严沉载起承稳着注看尊慎贵保荷笨繁吃配总很'

/** 算式里单独一个 2 念「二」，有的声音念成「两」。「2 个」「2 米」本来就念两，不动。 */
const TWO = /(?<![\d.:/\-第])2(?![\d.:/\-])(?=\s*(?:分之|次方|的|加|减|乘|除以|等于|不等于|约等于|大于|小于|比(?!如|较|赛)|派|范数|正弦|余弦|正切|余切|根号|[a-zA-Z](?![a-zA-Z])\s*(?:[加减乘等]|的|[，。]|$)|[，。；、？！,;)]|$))/g

/** 差 chā。DeepSeek 不用这条：「方差」写成「方插」，它反而会念错。 */
const DIFFERENCE: readonly [RegExp, string] = [/(?<=[方残公位压])差(?![点一不劲])|差(?=商|集)/g, '插']

/** 数字 2 念「二」的共享规则：婷婷和 DeepSeek 都需要，「二」无多音字且不改变长度。 */
const NUMBER_READS: readonly (readonly [RegExp, string])[] = [
  [TWO, '二'],
  // DeepSeek 的声音把「第 2 个」念成「第两个」
  [/(?<=第\s?)2(?!\d|[.:/\-]\d)/g, '二'],
  // 「5 选 2 种选法」会念成「五选两种」
  [/(?<=\d\s?选\s?)2(?!\d|\.\d)/g, '二'],
]

const READINGS: readonly (readonly [RegExp, string])[] = [
  ...NUMBER_READS,
  // 奇 jī
  [new RegExp('(?<![好新惊神离传出稀猎珍])奇(?=[、和或与]?偶|数(?![学据字目])|函数|次|项|阶|度|部|圈|环|倍|排列|置换|宇称|质数|素数|整数|自然数|约数|因[子数]|延拓|校验|对称|多项式|谐|变偶|顶点|节点|映射|波函数|完全数)', 'g'), '基'],
  [/(?<=非|一|偶|(?<!不足)[为是])奇(?=非|一|时|的|且|则|[，。；、,;]|$)/g, '基'],
  // 行 háng
  [new RegExp(`(?<![${GOING}])行(?=列|向量|变换|阶梯|秩|空间|满秩|最简|等价|主元|标|指标|下标|号|数|首|末|展开|元素|[和与或、乘]列)|(?<=列[和与或、])行(?![${NOT_ROW}])`, 'g'), '杭'],
  [new RegExp(`(?<=第\\s?[\\da-zA-Z一二三四五六七八九十百几]+\\s?|\\d\\s?|(?<![a-zA-Z])[a-zA-Z]\\s?|[一二两三四五六七八九十几每各某逐按整首末隔该])行(?![${NOT_ROW}])`, 'g'), '杭'],
  // 重 chóng
  [new RegExp(`(?<![${HEAVY}])重(?=根|数(?![据字学值量])|零点|极[点限]|积分|特征|本征|因[式子]|边|图|排|构|置|采样|抽样|参数化|正化|整化|标度|定向|命名|归一|投影|赋值|铬|氮)|(?<=函数|方法|运算符|算符)重(?=载)|重(?=载(?:函数|运算符|方法))`, 'g'), '崇'],
  // 相 xiàng
  [/(?<!互)相(?=图|位(?!于|置)|平面|空间|轨|速度|律|界|移|量|平衡|态|稳定|区(?![别分])|点(?![头击名])|角(?!力))/g, '像'],
  [new RegExp(`(?<=固|液|气|晶|均|异|反|同|初|水|油|有机|流动|固定|单|多|三|超导|母|新|锁|鉴|移)相(?![${EACH_OTHER}])|(?<=两)相(?=流|共存|混合|之间)`, 'g'), '像'],
  // 倒 dào
  [/倒(?=格|易|代换|推|序)/g, '到'],
  // 缝 fèng
  [/(?<=[单双多三狭窄])缝|缝(?=宽|距|间距|数)/g, '奉'],
  [/薄(?=膜|层)/g, '博'],
  // 「多组分」「组分的浓度」换，「按组分两行」不换
  [/(?<=[单双多二三]组)分(?![成析别为给开配布类离解])|(?<=组)分(?=[的、]|浓度|含量|体系|之间)/g, '份'],
  [/累(?=乘)/g, '垒'],
  [/伽(?=[马玛])|(?<=欧米)伽/g, '嘎'],
  // μ：「缪」会念成「妙」
  [/(?<!绸)缪/g, '谬'],
]

const swap = (text: string, list: readonly (readonly [RegExp, string])[]): string => list.reduce((out, [word, sound]) => out.replace(word, sound), text)

/** 交给语音去念的字。长短和原来一样。 */
export const asRead = (text: string): string => swap(text, [...READINGS, DIFFERENCE])

/** 单独一个 a、e。前后是英文单词的（this is a cat）不算。 */
const LONE = /(?<![a-zA-Z])(?<![a-zA-Z]{2} )[aeAE](?![a-zA-Z])(?! [a-zA-Z]{2})/g

/**
 * 只给 Mac 自带的婷婷换（2026-12-30 念出来再听写量的）：
 * - 单独一个 a、e 会当拼音，「a₁」念成「啊 1」、「E 的旋度」念成「鹅的旋度」。换成「诶」「伊」就是字母的念法。
 * - 「卷积」念成「倦积」。「锩」少见，别的声音不一定认得，它们本来就念得对。
 */
export const asTingtingReads = (text: string): string => text.replace(/(?<![试答考问案画])卷(?=积(?![极累攒]))/g, '锩').replace(LONE, (letter) => (/a/i.test(letter) ? '诶' : '伊'))

/** 前缀树：从左往右扫一遍，同一个地方挑最长的词。 */
interface TrieNode {
  readonly next: Map<string, TrieNode>
  value?: string
}

const buildTrie = (entries: readonly (readonly [string, string])[]): { readonly root: TrieNode; readonly first: ReadonlySet<string> } => {
  const root: TrieNode = { next: new Map() }
  const first = new Set<string>()
  for (const [src, dst] of entries) {
    if (!src) continue
    first.add(src[0]!)
    let node = root
    for (const ch of src) {
      let child = node.next.get(ch)
      if (!child) {
        child = { next: new Map() }
        node.next.set(ch, child)
      }
      node = child
    }
    node.value = dst
  }
  return { root, first }
}

interface Span {
  readonly start: number
  readonly end: number
  readonly dst: string
}

const STARTS_LATIN = /^\p{Script=Latin}/u
const ENDS_LATIN = /\p{Script=Latin}$/u

/** 在原始文本上收集所有 Trie 最长匹配区间，不改原串。 */
const findTrieSpans = (text: string, trie: { readonly root: TrieNode; readonly first: ReadonlySet<string> }): Span[] => {
  const spans: Span[] = []
  const n = text.length
  let i = 0
  while (i < n) {
    if (!trie.first.has(text[i]!)) {
      i += 1
      continue
    }
    let node: TrieNode | undefined = trie.root
    let bestEnd = -1
    let bestVal: string | undefined
    let j = i
    while (j < n && node) {
      node = node.next.get(text[j]!)
      if (!node) break
      j += 1
      if (node.value !== undefined) {
        bestEnd = j
        bestVal = node.value
      }
    }
    if (bestVal !== undefined) {
      spans.push({ start: i, end: bestEnd, dst: bestVal })
      i = bestEnd
    } else {
      i += 1
    }
  }
  return spans
}

const DS_EACH_OTHER = `${EACH_OTHER}成思聚助扑逢守`
const DS_GOING = `${GOING.replace(/[出现]/g, '')}上下前修风强`
const DS_HEAVY = `${HEAVY}侧偏负厚危`
const NOT_CHAA = '(?:不多|一点(?!\\d|[零一二三四五六七八九十])|点|劲|很多|得远|极了|评|生|强人意|了(?=[一二两三四五六七八九十\\d])|[一二两三四五六七八九十\\d]+[分级个块])'

/**
 * 只给 DeepSeek 云端声音换（基于 stella + tide 双音色声学实测）：
 * - 原 `READINGS` 中 DeepSeek 本来就稳定念对的词（如「倒格子/倒序」「累乘」「奇偶性」「行列式」「二重积分」「重构」「双缝」「相位」「固相/液相」等）不再替换。
 * - 易跨词边界误伤的 2 字多音词与动态句式用上下文正则，不再需要维护反例放行表。
 * - 所有正则和词表都在原始文本上并行定位区间、单遍合并输出，并在相邻拉丁/拼音边界自动补空格，防止「残chāqū线」黏连或阶段间互相污染。
 */
const DEEPSEEK_REGEX_READS: readonly (readonly [RegExp, string])[] = [
  // 奇 jī（「奇偶性」实测已稳定念对，不换；放行「正好奇数/恰好奇数/输出奇数」，防「出奇对称/何足为奇/并不为奇/第一奇」）
  [/(?<![新惊神离传稀猎珍])(?<!(?<![正恰])好)(?<!(?<![输得给取列])出)奇(?=[、和或与]偶|数(?![学据字目])|函数|次|项|阶|度|部|圈|环|倍|排列|置换|宇称|质数|素数|整数|自然数|约数|因[子数]|延拓|校验|对称|多项式|谐|变偶|顶点|节点|映射|波函数|完全数)/gu, 'jī'],
  [/(?<=非|偶|(?<![足以]|并不)[为是])奇(?=非|一|时|的|且|则|[，。；、,;]|$)|(?<=一)奇(?=一偶)/gu, 'jī'],
  // 行 háng（仅收录实测错/飘的搭配及动态「第 N 行」；区分「输出行向量/出现行阶梯」与「出行数据/现行指标/第一行为准则」）
  [new RegExp(`(?<![${DS_GOING}])(?<!(?<!输)出)(?<!(?<!出)现)行(?=向量|阶梯|秩|空间|满秩|最简|等价|指标|下标|数|元素|[和与或、乘]列)|(?<=列[和与或、]|首)行(?![${NOT_ROW}])`, 'gu'), 'háng'],
  [/(?<=第\s?(?:[\d零一二三四五六七八九十百几]+|(?<!\p{Script=Latin})[a-zA-Z](?:\s*[+-]\s*\d+)?)\s?)行(?!(?:动|走|驶|星|程|进|人|业|政|使|文|径|其|不行|得通|为(?:准则|规范|模式|习惯|方式|表现|艺术|科学)))/gu, 'háng'],
  // 重 chóng（仅收录实测错/飘的词；「重根/重积分/重构/重置/重载」等双语境 5/5 稳定）
  [new RegExp(`(?<![${DS_HEAVY}])重(?=零点|极[点限]|特征|本征|因[式子]|边|图|采样|抽样|参数化|标度|投影|铬|氮)`, 'gu'), 'chóng'],
  // 相 xiàng（仅收录实测错/飘的词；「两相」用正向搭配且排除「两两相」）
  [/(?<!互)相(?=图|平面|空间|轨|速度|律|界|移|量|平衡|稳定|区(?![别分])|点(?![头击名])|角(?!力))/gu, 'xiàng'],
  [new RegExp(`(?<=固|油|均|异|反|同|流动|固定|单|双|多|超导|锁|鉴|移)相(?![${DS_EACH_OTHER}])|(?<=三)相(?=点)|(?<!两两)(?<=两)相(?=流|区|共存|混合|之间|交流|接地|通电|信号|间|绕组|电|态|平衡|界|永磁|步进|曲线|转矩|转速|[，。；、]|$)`, 'gu'), 'xiàng'],
  // 差 chā（区分数学「方差太大/算出方差了/标准差一点五」与日常「出公差/对方差得远/对方差一分/官方差评/座位差极了/品位差强人意」）
  [new RegExp(`(?<![地各双配药我甲乙官]方)(?<=方)差(?!${NOT_CHAA}|我)|(?<![出办]公)(?<=公)差(?!${NOT_CHAA})|(?<![座段地这车品]位)(?<=位)差(?!${NOT_CHAA})|(?<=[残压])差(?!${NOT_CHAA})|(?<=等)差(?=数列)|(?<![各双]标准)(?<=标准)差(?!${NOT_CHAA})|差(?=商|集)`, 'gu'), 'chā'],
  // 曲 qū（放行「新曲线/单曲线/极小曲面/著名曲线」，排除「名曲/单曲线上首发/作曲面试/交响曲面对」）
  [/(?<![歌乐戏词舞金响作])(?<!(?<!著)名)曲(?=线(?!上(?:发布|首发|播放))|面)/gu, 'qū'],
  // 转 zhuàn（排除「*转矩阵/*转矩形」「*转速度/*转速率」以及「私自转账/源自转录」等）
  [/转(?=矩(?![阵形]))|(?<![旋翻偏扭运回倒逆])转(?=速(?![度率]))|(?<![各独来亲私擅出源暗]自)(?<=自)转(?![换化移弯身向告学账让发述录念])/gu, 'zhuàn'],
  // 过载 zài（放行「不过载」，排除「过载荷/载入/载于」）；载荷 hè / 光栅 shān（排除「下载荷花/搭载荷兰/阳光栅栏/灯光栅格」）
  [/(?<![通经跳]过)(?<=过)载(?![荷入明录于])/gu, 'zài'],
  [/(?<!下载)(?<=载)荷(?![花兰叶塘])/gu, 'hè'],
  [/(?<!阳光)(?<=光)栅(?![栏格])/gu, 'shān'],
  // 倒 dào / 累 lěi（双语境复测中仅「倒易」「累乘」出现飘音；「倒格子/倒代换/倒推/倒序」5/5 稳定）
  [/倒(?=易)/gu, 'dào'],
  [/累(?=乘)/gu, 'lěi'],
  // 缝 fèng（「双缝/多缝/狭缝/缝宽」双语境 5/5 稳定，排除「单缝纫机/单缝合线/缝数针」）
  [/(?<=[单窄])缝(?![纫合补织])|缝(?=距|间距|数(?![针下]))/gu, 'fèng'],
  // 薄 bó
  [/薄(?=膜|层)/gu, 'bó'],
  // 组分 fèn（排除「三组分工/小组分的/按组分的」）
  [/(?<=[单双多二三]组)分(?![成析别为给开配布类离解工])|(?<![小按]组)(?<=组)分(?=[的、]|浓度|含量|体系|之间)/gu, 'fèn'],
  // 伽 gā（同音字「嘎」在 DeepSeek 上会被念成三声 gǎ，拼音 gā 稳定一声）
  [/伽(?=[马玛])|(?<=欧米)伽/gu, 'gā'],
  // μ：缪 miù（排除「绸缪/秦缪公/姓缪/缪老师/缪教授/缪斯」）
  [/(?<![绸秦姓])缪(?![老先女同师公斯教氏])/gu, 'miù'],
]

/** 无跨词边界歧义的专有名词前缀树，不需要反例放行表。 */
const DEEPSEEK_PINYIN_TERMS: readonly (readonly [string, string])[] = [
  // 化学与生物
  ['乙二胺', '乙二àn'], ['脂肪胺', '脂肪àn'], ['伯胺', '伯àn'], ['仲胺', '仲àn'], ['叔胺', '叔àn'],
  ['甲胺', '甲àn'], ['酰胺', '酰àn'], ['亚胺', '亚àn'], ['羟胺', 'qiǎng胺'],
  ['多肽', '多tài'], ['高锰酸钾', '高měng酸钾'], ['氯化铵', '氯化ǎn'], ['硝酸铵', '硝酸ǎn'],
  ['噻吩', 'sāi吩'], ['吡咯', '吡luò'], ['嘌呤', 'piào呤'],
  // 文科高频
  ['赋比兴', '赋比xìng'],
]

const DEEPSEEK_TRIE = buildTrie(DEEPSEEK_PINYIN_TERMS)

/** 交给 DeepSeek 云端声音去念的字：彻底与婷婷同音字表解耦，单遍合并区间并处理拉丁边界空格。会变长，只能交出去念，不能拿来数念到第几个字。 */
export const asDeepSeekReads = (text: string): string => {
  const base = swap(text, NUMBER_READS)
  const spans = findTrieSpans(base, DEEPSEEK_TRIE)
  for (const [re, dst] of DEEPSEEK_REGEX_READS) {
    re.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = re.exec(base)) !== null) {
      spans.push({ start: match.index, end: match.index + match[0].length, dst })
    }
  }
  if (spans.length === 0) return base

  spans.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start))

  let out = ''
  let pos = 0
  let prevWasPinyin = false
  for (const span of spans) {
    if (span.start < pos) continue
    if (span.start > pos) {
      const chunk = base.slice(pos, span.start)
      if (prevWasPinyin && STARTS_LATIN.test(chunk)) out += ' '
      out += chunk
      prevWasPinyin = false
    }
    if (ENDS_LATIN.test(out) && STARTS_LATIN.test(span.dst)) out += ' '
    out += span.dst
    prevWasPinyin = ENDS_LATIN.test(span.dst)
    pos = span.end
  }
  if (pos < base.length) {
    const tail = base.slice(pos)
    if (prevWasPinyin && STARTS_LATIN.test(tail)) out += ' '
    out += tail
  }
  return out
}
