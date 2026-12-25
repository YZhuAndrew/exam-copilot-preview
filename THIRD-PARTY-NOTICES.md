# 第三方组件声明（Third-Party Notices）

本仓库的单文件产物内嵌了以下第三方组件与预置内容，感谢原作者：

## 预置题库内容（CPA 六科默认题库）

- 来源：https://github.com/123xzw999/cpa-accounting （CPA 六科静态刷题站，互联网公开渠道获取）
- 内容：客观题 328 题（单选 / 多选，六科 CSV）与主观题模拟卷 6 份（80 题），随应用预置分发
- 许可证：该项目未附明确的再许可声明，题库内容的著作权归原作者所有
- 说明：题目与解析照抄源站，未经官方教材逐题核对，仅供学习交流使用；本仓库仅将其用于非商业的学习交流演示场景。如权利人认为上述内容的使用构成侵权，请通过 GitHub Issue 或公众号「观溳」联系仓库作者，核实后将在下一版本中移除相关内容。

## ts-fsrs

- 来源：https://github.com/open-spaced-repetition/ts-fsrs
- 用途：FSRS 间隔重复调度内核（错题复习排期），经 esbuild 打包为 IIFE 内嵌于 `parts/p01b-fsrs.html`
- 许可证：MIT License
- 说明：下方许可证文本按上游仓库公开的许可证条款转写，版权归属与完整声明以原仓库 LICENSE 原文为准。

```
MIT License

Copyright (c) 2023-present open-spaced-repetition

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Lucide Icons

- 来源：https://lucide.dev
- 用途：界面 SVG 图标（以 `<symbol>` 雪碧图形式内嵌于 `parts/p01-head.html`）
- 许可证：ISC License
- 说明：下方许可证文本按上游仓库公开的许可证条款转写，版权归属与完整声明以原仓库 LICENSE 原文为准。

```
ISC License

Copyright (c) Lucide Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
```
