# M23–M26、M81–M82  数清楚不变量

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| M23 | 排列组合与容斥 | 从 5 人取 3 人，至少有 A、B、C 中 1 人。单算含标记者得到 18，减去 9 次两两重叠，ABC 又要加回 1 次。10 种选法可排 60 队。 | [Levin 计数](https://discrete.openmathbooks.org/dmoi3/sec_counting-addmult.html) 和 [MathWorld 容斥](https://mathworld.wolfram.com/Inclusion-ExclusionPrinciple.html) |
| M24 | 一笔画、着色和匹配 | 四点完全图的 4 点全是奇度，连通也走不完。删 AB 后从 C 走 C→B→D→A→C→D。匹配可选 BC、AD。 | [欧拉路](https://discrete.openmathbooks.org/dmoi3/sec_paths.html)、[着色](https://discrete.openmathbooks.org/dmoi3/sec_coloring.html)、[匹配](https://mathworld.wolfram.com/Matching.html) |
| M25 | 同余钟与最大公约数 | 4×1 和 4×4 除以 6 都余 4。4、6 的最大公约数是 2。只能推出 1 和 4 模 3 同余。 | [MIT 18.310](https://live.ocw.mit.edu/courses/18-310-principles-of-discrete-applied-mathematics-fall-2013/f348af83c95da4719f344b34ac310523_MIT18_310F13_Ch14.pdf) |
| M26 | 圆锥曲线 | 半通径为 1，切面平行于一条母线时得到抛物线。在 (1,√2)，到焦点 (0.5,0) 和准线 u＝−0.5 的距离同为 1.5。 | [OpenStax 7.5](https://openstax.org/books/calculus-volume-2/pages/7-5-conic-sections) 和 [MathWorld](https://mathworld.wolfram.com/ConicSection.html) |
| M81 | 数列和递推 | 1、4、9、16 之后，可以加 9 得 25，也能按另一条递推再多加 6 得 31。新规则加在前 4 项的组合数全为 0。 | [Berkeley 插值](https://persson.berkeley.edu/math128a/lecture_notes/math128a_lecture_notes_chapter_3.html) |
| M82 | 正方体的截面 | 过中心，垂直于体对角线。6 个棱中点组成正六边形。单位正方体的截面边长 √2/2，面积 3√3/4。 | [MathWorld 正方体](https://mathworld.wolfram.com/Cube.html) 和 [犹他大学截面题](https://www.math.utah.edu/high-school-program/state_math_contest_past_exams/2015_senior_exam_solutions.pdf) |

M23 不放回，空组和不可能选择均可检查。M24 在四点简单图上穷举各起点最长不重边的走法，着色检查相邻冲突，所选边检查端点是否共享。M25 为整数，按最小非负余数画钟。M81 实际逐项递推，闭式仅作核验。M26 用真切面的正交基度量，右图只画所选分支位于窗口中的一段。左图给切面在侧视图中的位置。M82 扫描 12 条棱，以经过各顶点的时刻标出接触变化。面积在切面内算，立体图采用平行投影。
