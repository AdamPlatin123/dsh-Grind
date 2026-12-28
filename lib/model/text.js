/** 只修复整段被多转义的围栏文本，保留转义字符本身就是考点的题目。 */
export function normalizeModelText(text) {
    if (!text.includes('```') || /[\r\n]/.test(text))
        return text;
    return text.replaceAll('\\r\\n', '\n').replaceAll('\\n', '\n').replaceAll('\\t', '\t');
}
//# sourceMappingURL=text.js.map