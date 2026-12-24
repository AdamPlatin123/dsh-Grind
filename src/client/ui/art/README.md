# 插画的出处和授权

这个文件夹里的画是二次创作，**不适用**仓库的 MIT 授权。

| 谁 | 做了什么 |
| --- | --- |
| B 站 UP 主 上善无形 | 原创角色「溟月」 |
| B 站 UP 主 ZipZipPipe（<https://space.bilibili.com/4168597>） | DeepSeek 女仆鲸鱼娘的设计 |
| 本项目 | 二次创作的导师和主题封面，用 Codex 的生图功能绘制 |

授权：[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans)

- 要写上两位原作者的名字，说明是二次创作。
- 不能商用。
- 分享这些画，或者拿它们再创作，要用同样的授权。

**公开发布前要再核对一次：** 上面的授权来自萌娘百科「DeepSeek娘」词条的转述，还没有直接看到两位作者的原声明。

## 换图、加图

- 封面是 8:5 的 `webp`，宽 880；头像是 176 见方，三张表情的头要对齐；`tutor.webp` 是抠掉背景的导师全身。
- 图会原样写进 `client.js`，加起来不要超过 1.5 MB（`tests/art.test.tsx` 会查）。
- 加一个学科：放一张图，再在 `../cover.tsx` 的 `PICTURES` 里加一行。
