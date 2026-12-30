import type {Conditions} from './bind-core.js'

// A binding describes one setup. An instruction to vary an input needs
// the tutor to decide which experiment to draw, even without a new number.
export function fixedSetup(c:Conditions){
  c.reject(/(?:改|换|调|变|增|升|减|降)(?:为|成|至|到)|(?:增大|减小|增加|降低|提高)(?= *[一两\d])|翻倍|加倍|减半|反转|反向|分别取|再将|再把|改变|逐渐|正弦变化|→|\b(?:changed? (?:to|from)|(?:in|de)crease[sd]? (?:to|by)|instead of|double[sd]?|halv(?:e[sd]?|ing)|reverse[sd]?|varying|variable|sinusoidal)\b/i,
    '只能绑定一组不变的输入','A single unchanged setup is required')
}

const question=/(?:请从|问(?!题)|试判|求|是否|判断|\b(?:determine|find|does|would|which|how|what)\b)/i
export function statements(text:string){
  // “Is it solid?” cannot justify r = 0. Changes are still checked
  // against the complete condition text, even if phrased as questions.
  return text.split(/(?<=[,;。!?\n])|(?<=\.)(?=\s|$)/)
    .filter(s=>!s.endsWith('?')).map(s=>s.split(question)[0]).join(' ')
}
