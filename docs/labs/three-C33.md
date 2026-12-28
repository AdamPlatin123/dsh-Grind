# C33–C36  从域名到数据库

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C33 | DNS 缓存 | A 在 0 秒存下尾号 8，TTL 60 秒。第 10 秒改为 19，第 30 秒问，A 仍答 8，B 新查到 19。到第 60 秒再问 A 才重取。 | [RFC 1034](https://www.rfc-editor.org/rfc/rfc1034.html#section-5.3.3) 和 [RFC 1035](https://www.rfc-editor.org/rfc/rfc1035.html#section-3.2.1) |
| C34 | SQL 等值连接 | 左键 1、2、NULL，右键 1、1、3。第 1 行配到两行，另外两行各保留一次，LEFT JOIN 共 4 行。INNER JOIN 只留 2 行。 | [PostgreSQL Joined Tables](https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-JOIN) |
| C35 | B+ 树 | 插入 5 把 2、4、6、8 拆成 2、4 和 5、6、8。根的 5 是副本。9 次插入引发 3 次叶分裂，合计 9＋2×3＝15 页次修改。扫描 [5,12] 得 5、6、8、10、12。 | [Berkeley CS 186](https://cs186berkeley.net/notes/note4/) |
| C36 | 事务隔离 | A、B 的 100、60 一起改成 80、80。读已提交下前后分开读可能得到 100＋80＝180。可重复读沿用第一份快照，读到 100＋60＝160。 | [PostgreSQL Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html) |

DNS 使用虚构层次，A、B 分开查询，只缓存最终地址记录，收到首次答复是 0 秒。忽略网络延迟、缓存的委派、预取和过期服务。TTL 为 0 时不复用。本地计算不访问真实地址。

连接按 SQL 等号和多重集规则，NULL 比较为未知。没有 ORDER BY 就不保证演示中的顺序。B+ 树用 d＝2 到 4，每页至多 2d 个键，重复值不插入。9 个键至多形成 4 片叶子，因此只演示叶页分裂、根索引、范围扫描。普通插入记 1 页，分裂另记兄弟和根 2 页。该数是逻辑修改量，不能当成磁盘计时。事务用 PostgreSQL 普通只读查询，转账是整数加减，无锁定读取、写冲突或真实资金。
