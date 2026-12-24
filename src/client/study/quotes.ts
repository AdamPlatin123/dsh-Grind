/** 主页上一天一句的话。都查得到出处，写不准来源的不收；加新的也要写上出自哪里。 */
import type { Locale } from '../../model/schema.js'

export interface Quote { readonly text: string; readonly from: string }

const zh: readonly Quote[] = [
  { text: '不积跬步，无以至千里；不积小流，无以成江海。', from: '《荀子·劝学》' },
  { text: '千里之行，始于足下。', from: '《老子》第六十四章' },
  { text: '学而不思则罔，思而不学则殆。', from: '《论语·为政》' },
  { text: '路漫漫其修远兮，吾将上下而求索。', from: '屈原《离骚》' },
  { text: '纸上得来终觉浅，绝知此事要躬行。', from: '陆游《冬夜读书示子聿》' },
  { text: '问渠那得清如许？为有源头活水来。', from: '朱熹《观书有感》' },
  { text: '锲而不舍，金石可镂。', from: '《荀子·劝学》' },
  { text: '学然后知不足，教然后知困。', from: '《礼记·学记》' },
  { text: '长风破浪会有时，直挂云帆济沧海。', from: '李白《行路难》' },
  { text: '知之为知之，不知为不知，是知也。', from: '《论语·为政》' },
  { text: '业精于勤，荒于嬉；行成于思，毁于随。', from: '韩愈《进学解》' },
  { text: '旧书不厌百回读，熟读深思子自知。', from: '苏轼《送安惇秀才失解西归》' },
  { text: '不飞则已，一飞冲天；不鸣则已，一鸣惊人。', from: '《史记·滑稽列传》' },
  { text: '合抱之木，生于毫末；九层之台，起于累土。', from: '《老子》第六十四章' },
  { text: '及时当勉励，岁月不待人。', from: '陶渊明《杂诗》' },
  { text: '博学之，审问之，慎思之，明辨之，笃行之。', from: '《礼记·中庸》' },
  { text: '古人学问无遗力，少壮工夫老始成。', from: '陆游《冬夜读书示子聿》' },
  { text: '我们必须知道，我们必将知道。', from: '希尔伯特，1930 年的演讲' },
]
const en: readonly Quote[] = [
  { text: 'If I have seen further, it is by standing on the shoulders of giants.', from: 'Isaac Newton, letter to Robert Hooke, 1675' },
  { text: 'What I cannot create, I do not understand.', from: 'Richard Feynman, on his blackboard, 1988' },
  { text: 'We must know. We will know.', from: 'David Hilbert, 1930' },
  { text: 'There is no royal road to geometry.', from: 'Euclid, as told by Proclus' },
  { text: 'Chance favours only the prepared mind.', from: 'Louis Pasteur, lecture in Lille, 1854' },
  { text: 'A journey of a thousand miles begins under one’s feet.', from: 'Laozi, chapter 64' },
  { text: 'To learn without thinking is confusion; to think without learning is danger.', from: 'Confucius, Analects 2' },
]
/** `turn` 是第几天，加上点了几次「换一句」。 */
export const quoteOf = (locale: Locale, turn: number): Quote => { const all = locale === 'zh' ? zh : en; return all[turn % all.length]! }
