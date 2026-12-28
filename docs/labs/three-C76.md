# C76–C79 从边界判断到搜索顺序

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C76 | 栈上数组与边界 | 长度 4 的数组最后一格编号 3。第 5 次写落在下标 4，纸上越界 1 格。先查边界则停在 4 次有效写入。 | [C++ Core Guidelines 边界安全](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#SS-bounds) |
| C77 | 页面与输入防护 | 同样的页面地址只改路径仍同源，端口从默认 443 变成 8443 就跨源。跨源读限制不能代替写入时的请求核验。另看正文作为文本显示，查询词只作参数。 | [MDN 同源策略](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy) 和 OWASP 的 [XSS](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)、[CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)、[SQL](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html) |
| C78 | A* 搜索 | 经 A 要 2＋2＝4，经 B 要 1＋6＝7。把 A 的剩余代价估成 8，A 排到 10 分，目标以 7 分先被取出。改回 2 就找到代价 4 的路。 | [Berkeley CS188 知情搜索](https://inst.eecs.berkeley.edu/~cs188/textbook/search/informed.html) |
| C79 | Minimax 与 α–β 剪枝 | 左边 4、8、6 最少得 4。右边先看见 2，最小值已经不超过 2。读 4 片和读 6 片都选左边。 | [Berkeley CS188 Minimax](https://inst.eecs.berkeley.edu/~cs188/textbook/games/minimax.html) |

数组是纸上格子，真实越界行为没有保证。页面模型只区分输入角色，不收外部输入，不执行代码，不发送请求。A* 为非负代价的两条有向支路，优先队列取到目标才停。博弈树限两层、完全信息、零和，平局保留左边，剪枝只看界限。
