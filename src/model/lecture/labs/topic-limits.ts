/** 提问里明确给出的对象或假设与这个实验不符。换普通板书，不改学生题目。 */
export const otherExample: Readonly<Record<string, RegExp>> = {
  simplebeam: /悬臂|均布|分布荷载|分布载荷|三角形荷载|力偶|斜向载荷|(?:三|3)个?集中力|计入自重|考虑自重|cantilever|distributed (?:load|force)|applied (?:couple|moment)|three point loads/i,
  beam: /简支梁|simply[- ]supported beam/i,
  recursion: /斐波那契|斐波纳契|汉诺塔|快(?:速)?排序|快排|归并排序|二分查找|树的?遍历|fibonacci|towers? of hanoi|quick\s*sort|merge sort|binary search/i,
  linked: /双向的|换成双向|换成循环链|改成双向|倒转|就地逆序|\bdoubly\b/i,
  pressure: /(?:换成|改成|考虑|换作)(?:了)?(?:固体|气体)|(?:固体|气体)(?:呢|怎么办)|solid pressure/i,
  attention: /多头|掩码|因果注意力|multi[- ]?head|(?:causal|masked) (?:self[- ])?attention/i,
  titration: /醋酸|乙酸|碳酸|硫酸|磷酸|氨水|H2SO4|H3PO4|CH3COOH|acetic acid|sulf(?:uric|urous) acid/i,
  balancing: /过氧化氢|双氧水|氧化镁|氧化铜|碳酸|氯化|硫酸|燃烧镁|铁生锈|H2O2|Fe2O3|MgO|NaOH|CuO|H2SO4/i,
}
