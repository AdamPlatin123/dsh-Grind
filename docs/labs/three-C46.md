# C46–C50 可计算性、复杂度和编程范式

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C46 | 图灵机 | 111 加 1 变 1000，3 个旧位和 1 个空格都要改。110 加 1 只改 1 格。逐格操作也能不断扩展表示范围。步骤数和能否计算要分开问。 | [Columbia 图灵机](https://www.cs.columbia.edu/~aho/cs3261/Lectures/L12-Turing_Machines.html) 和 [Stanford Encyclopedia](https://plato.stanford.edu/entries/turing-machine/) |
| C47 | 停机问题 | 假设 H 总停且总判对。D 输入自己的描述，专门反着做。H 说停，D 就不停，换成不停同样矛盾。换回照做，两次都不再构成反证。 | [UC Davis 对角线论证](https://www.cs.ucdavis.edu/~doty/ecs120slides/11c_DiagonalizationHalting-deck.html) |
| C48 | NP 与归约 | 5 点链选 0、2、4 为独立集，补集 1、3 盖住所有边。把 4 换成 3，冲突边 2–3 正好漏盖。验证一份候选失败不能断定无解。 | [OpenDSA 独立集归约](https://opendsa-server.cs.vt.edu/OpenDSA/Books/Catalog/html/independentSet_to_vertexCover.html) 和 [Illinois CS374](https://courses.grainger.illinois.edu/cs374al1/fa2026/lectures/karp-reductions.html) |
| C49 | map、filter、reduce | 1 到 4 逐项翻倍，保留不小于 5 的项，和为 14。再加上此前输入之和，从左处理得 28，从右处理放回原位得 40。用了 map 也能读写外部状态。 | [MDN map](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map) 和 [reduce](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce) |
| C50 | 动态分派 | r 声明为 Base，指向 Sub。参数 x 声明为 Shape 时执行 Sub.handle(Shape)。x 的声明改为 Circle，若子类没有重写这个重载，就回到 Base.handle(Circle)。 | [Java 语言规范 15.12](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.12) |

C46 是自己设计的二进制加一机，不用一次模拟证明计算等价。C47 只推演两种假设，不运行程序。C48 把实例 (G,k) 改写为 (G,5−k)，一般图换成顶点总数减 k。P 和 NP 是否相等尚未解决。C49 从右到左计算是假设换调度后的对照，原生 JavaScript 数组 map 的回调按升序调用。C50 限非空、公开实例方法。所有箭头、位置和读数按当步状态绘制。
