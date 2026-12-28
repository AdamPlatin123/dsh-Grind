# C88–C91 逐点检查与版本关系

| 编号 | 实验 | 最容易想错的地方和手算 | 资料 |
| --- | --- | --- | --- |
| C88 | 光栅化与深度 | 9 号像素 4 个样本的 x＋y 为 3.5、4、4、4.5。三角形包含边界，深度 0.25，保住前三点，后画的矩形深度 0.75，只占 25%。 | LearnOpenGL 的[深度测试](https://learnopengl.com/Advanced-OpenGL/Depth-testing)和[抗锯齿](https://learnopengl.com/Advanced-OpenGL/Anti-Aliasing) |
| C89 | 光线追踪与高光 | 灯在 −40°，观察方位 40° 时高光法线 0°。换到 20° 时，平分方向变为 −10°。改变指数影响高光宽度。 | [Ray Tracing in One Weekend](https://raytracing.github.io/books/RayTracingInOneWeekend.html) 和 [Phong 光照](https://learnopengl.com/Lighting/Basic-Lighting) |
| C90 | 覆盖与版本二分 | 至少 10。9 和 11 已覆盖两条分支，仍漏掉把大于等于改成大于的错误。用 10 检查，4 通过、6 失败、5 失败，定位第 5 版。 | [Google 测试实践](https://testing.googleblog.com/2020/08/code-coverage-best-practices.html) 和 [Git bisect](https://git-scm.com/docs/git-bisect) |
| C91 | Git 提交图 | 两个文件版本同为 21。合并产生 2 个父提交，重放后的末项只有 1 个。把分支移回 B 时，soft、mixed、hard 在暂存区和工作区分别留下 20/20、10/20、10/10。 | Pro Git 的[变基](https://git-scm.com/book/en/v2/Git-Branching-Rebasing)和[重置](https://git-scm.com/book/en/v2/Git-Tools-Reset-Demystified) |

C88 各点独立比较，等深不覆盖。合成只示意等权采样的颜色占比。C89 以单位球正交投影的首个交点计算法线和镜面项，不演环境光或漫反射。C90 在 9 个自编版本里只引入一次持续的错误，不执行输入。C91 只构造内存中的提交关系，不调用 Git。
