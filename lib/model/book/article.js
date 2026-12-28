export const PART_ID = /^[fte][A-Z]?\d{1,3}(?:\.\d{1,3})?$/;
export const clippingKey = ({ book, part, page, from, to }) => JSON.stringify([book, part, page, from, to]);
/** 「图 1」「表 2」「式 (3)」。 */
export function partName({ kind, no }, locale = 'zh') {
    if (locale === 'zh')
        return kind === 'figure' ? `图 ${no}` : kind === 'table' ? `表 ${no}` : `式 (${no})`;
    return kind === 'figure' ? `Figure ${no}` : kind === 'table' ? `Table ${no}` : `Equation (${no})`;
}
export const countParts = (parts) => {
    const of = (kind) => parts.filter((part) => part.kind === kind).length;
    return { figure: of('figure'), table: of('table'), formula: of('formula') };
};
/** 主页上露个头的那几张：图和表比公式好认，先挑它们。 */
export const showcase = (parts, most) => [...parts.filter(({ kind }) => kind === 'figure').slice(0, most - 1), ...parts.filter(({ kind }) => kind === 'table'), ...parts.filter(({ kind }) => kind === 'formula'), ...parts.filter(({ kind }) => kind === 'figure').slice(most - 1)].slice(0, most);
//# sourceMappingURL=article.js.map