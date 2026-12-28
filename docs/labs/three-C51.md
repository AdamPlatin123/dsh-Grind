# C51–C55 语言的含义和编译器

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C51 | λ 演算和变量捕获 | (λx. λy. x y) y 先把内层 y 换成 z，得 λz. y z。给它 w 得 y w。直接照抄会把自由 y 绑住，错误地得到 w w。 | [Cornell 避免捕获的替换](https://courses.cs.cornell.edu/cs3110/2021sp/textbook/interp/subst_lambda.html) |
| C52 | 类型推导和型变 | 由 Cat[] 匹配 T[] 得 T＝Cat，读第 1 项可当 Animal。若接口还能写任意 Animal，写 Dog 就会出错。即使改写 Cat 成功，接口仍缺少静态保证。 | [Cornell 类型推导](https://courses.cs.cornell.edu/cs4120/2026sp/notes.html?id=typeinf) 和 [JLS 10.5](https://docs.oracle.com/javase/specs/jls/se24/html/jls-10.html#jls-10.5) |
| C53 | token、语法树和中间代码 | x 取 2。x＋3×4 的根是加号，先得 12，输出 14。给前 2 项加括号，根变成乘号，先得 5，输出 20。 | [Cornell 文法和解析](https://courses.cs.cornell.edu/cs4120/2026sp/notes.html?id=grammars) |
| C54 | 常量折叠和寄存器分配 | a＝2、b＝3，先算出 2×3＝6。只观察 r，5 行可降为 3 行，值仍是 8×7＝56。1 个寄存器要临时存入和读回 u 各 1 次，2 个足够同时保留 u、v。 | [Cornell 寄存器分配](https://courses.cs.cornell.edu/cs4120/2026sp/notes.html?id=regalloc) 和 [课程讲义](https://www.cs.cornell.edu/courses/cs4120/2026sp/notes/) |
| C55 | 标记清除和引用计数 | A→B、B↔C、C→D，无根。移除 A 后 B、C、D 各剩 1 个引用。普通计数收不掉这 3 个对象，追踪从根出发可判明 4 个对象都不可达。 | [CMU 15-411](https://www.cs.cmu.edu/~janh/courses/411/24/lectures/22-gc.pdf) 和 [Cornell CS312](https://www.cs.cornell.edu/courses/cs312/2004fa/lectures/lecture23.htm) |

C51 是固定项族，错误的字面替换只用作反例。C52 只推断非空数组索引表达式的元素类型，用读写要求解释协变、逆变和不变。Java 执行写入时另查数组实际类型。C53 的输入来自固定模板，不接受可执行文本。C54 是整数直线程序，操作数可以来自内存，不计原来就要读取的输入。C55 不考虑弱引用、并发修改或终结器。箭头、词和槽位都跟随当步的计算。
