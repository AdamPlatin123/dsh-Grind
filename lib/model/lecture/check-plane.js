export function noteVector(planes, action) {
    if (action.type === 'plane')
        planes.set(action.id, [...action.vectors]);
    if (action.type !== 'vector')
        return;
    const list = planes.get(action.target);
    if (!list)
        return;
    const at = list.findIndex(({ name }) => name === action.name);
    if (at < 0)
        list.push(action);
    else
        list[at] = action;
}
export function planesOf(actions) {
    const planes = new Map();
    for (const action of actions)
        noteVector(planes, action);
    return planes;
}
/** `others` 按画上去的顺序排。已经在图上的箭头只能用排在它前面的，免得两支箭头互相等。 */
export function checkVector(vector, others) {
    const at = others.findIndex(({ name }) => name === vector.name);
    const names = (at < 0 ? others : others.slice(0, at)).map(({ name }) => name);
    const issues = [];
    const given = [vector.x, vector.y].filter((value) => value !== undefined).length;
    if (vector.combo ? given > 0 : given < 2)
        issues.push('give both x and y, or give combo and leave x and y out');
    for (const name of [...(vector.combo ?? []).map(({ of }) => of), ...(vector.from === undefined ? [] : [vector.from])]) {
        if (!names.includes(name))
            issues.push(`"${name}" is not a vector drawn before this one; available: ${names.map((known) => `"${known}"`).join(', ') || 'none'}`);
    }
    return issues;
}
//# sourceMappingURL=check-plane.js.map