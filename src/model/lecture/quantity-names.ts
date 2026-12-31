/** 连着写的量名：Vmax、Km、VBE、IC、RE。旁边的公式里下标是放低的，话里、表里、图上也放低，不然像两样东西。 */

/** 在哪儿见到都是量名的。「10 Km」是公里。 */
const EVERYWHERE = 'V(?:max|min|out|in|ref|th|pp|rms|[cC]{2}|EE|DD|SS|BB|BE|CE|CB|GS|DS)|(?<!\\d\\s?)(?:K(?:m|eq|sp|cat)|kcat)'
/** 讲电路的时候才是量名：平时 IC 是芯片、VC 是维生素、R1 可以是寄存器。 */
const IN_CIRCUIT = '[Vv](?:BEQ|CEQ|be|ce|[BCEGDbcegdioTAπ]|[1-9])|I(?:BQ|CQ|EQ|[BCEDGL]|[1-9])|i(?:[bcedo]|[1-9])|R(?:[BCEDGSLFio]|in|out|[1-9])|r(?:[iobcedπ])|gm|C(?:[ioe]|[1-9])'
const NOT_NAMES = '(?!\\s*(?:电路|耦合|滤波|低通|高通|低频|高频|网络|回路|环节|常数|时间|充电|放电|充放电|芯片|振荡|circuits?|filters?|coupl|networks?|time|chips?|oscillat))'
const AHEAD = '(?<![a-zA-Z_\\\\$.@#/-])'
const BEHIND = '(?![\\w(π-]|\\.[a-zA-Z])'
const ALWAYS = new RegExp(`${AHEAD}(?:${EVERYWHERE})${BEHIND}`, 'g')
const CIRCUIT = new RegExp(`${AHEAD}(?:${EVERYWHERE}|(?<!\\d)(?:${IN_CIRCUIT})${NOT_NAMES})${BEHIND}`, 'g')
const ABOUT_CIRCUITS = /集电极|发射极|射极|基极|三极管|晶体管|偏置|栅极|漏极|k\s?Ω|collector|emitter|transistor|\bBJT|MOSFET|(?<![a-zA-Z])V_?\{?(?:\\mathrm\{)?(?:BE|CE|CC|GS|DS)(?![a-zA-Z])/i

export const aboutCircuits = (text: string): boolean => ABOUT_CIRCUITS.test(text)
/** `write` 决定写成 `$V_{\mathrm{CC}}$` 还是图上用的 `V_(CC)`。 */
export const lowerNames = (text: string, circuit: boolean, write: (head: string, low: string) => string): string =>
  text.replace(circuit ? CIRCUIT : ALWAYS, (name: string) => write(name[0]!, name.slice(1)))
/** 图上的字。 */
export const namesOnFigure = (text: string, circuit: boolean): string => lowerNames(text, circuit, (head, low) => `${head}_(${low})`)
