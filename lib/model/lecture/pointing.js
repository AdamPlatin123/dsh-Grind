/** 「表示」「线索」「格式」「这一点很重要」里的字不是板上的东西。 */
const THING = '(?:点(?!子|头|评|击)|线(?!索|性|程)|曲线|直线|箭头|方[框块]|框(?!架)|格(?!式|外|局)|圈(?!子)|图(?!书)|表(?![示达明现面])|柱|阴影|区域|数轴|分子|电路|光线)';
const LOOKS = '[红蓝绿黄橙紫黑白灰色的虚实粗细大小新左右上下高低长短第一二三四]{0,5}';
const ZH = new RegExp([
    `[这那][一两几三]?[个条根块格张幅段组片处些]${LOOKS}${THING}`,
    `[看瞧盯][^，。！？；]{0,5}(?:(?<!一)点(?!子|头|评|击)|线(?!索|性|程)|箭头|框(?!架)|图(?!书)|表(?![示达明现面])|左边|右边|上面|下面|板)`,
    '(?:图|表|板)[上里中]', '曲线的?[上下内外里]', '[横纵]轴', '坐标轴', '如图', '(?<!到)[这那][里儿](?!说|讲)', '[圈涂标][出红起]来?',
].join('|'));
const EN_THING = '(?:points?|dots?|lines?|curves?|arrows?|box(?:es)?|cells?|rows?|columns?|graphs?|plots?|charts?|pictures?|diagrams?|tables?|bars?|areas?|regions?|circles?|ax[ie]s|board)';
const EN = new RegExp([
    `\\b(?:this|that|these|those)\\s+(?:[a-z]+\\s+){0,2}${EN_THING}\\b`, `\\b(?:look|looking) at\\b`, `\\b(?:on|in|inside|above|below|under|along) the (?:[a-z]+\\s+)?${EN_THING}\\b`,
    '\\b(?:right|over|up|down) (?:here|there)\\b', '\\b(?:circled|shaded|highlighted)\\b',
].join('|'), 'i');
export const pointsAt = (text) => ZH.test(text) || EN.test(text);
/** 换掉指着空处说的那句。照实说没画出来，不装作画面正常。 */
export const LOST_SAY = {
    zh: '这一步的画面没画出来，我们先往下讲。',
    en: 'This picture did not come out, so we will move on for now.',
};
//# sourceMappingURL=pointing.js.map