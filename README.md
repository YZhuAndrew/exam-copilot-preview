<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="观溳备考 Preview——单文件零依赖的 AI 备考工作台，数据全在本机">
</p>

<p align="center">
  <a href="https://github.com/YZhuAndrew/exam-copilot-preview/releases/latest"><img src="https://img.shields.io/github/v/release/YZhuAndrew/exam-copilot-preview?label=%E6%9C%80%E6%96%B0%E7%89%88&color=1e4e79" alt="最新版"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-8f5d06" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/%E4%BE%9D%E8%B5%96-%E9%9B%B6%E5%A4%96%E9%93%BE-15803d" alt="零外部依赖">
  <img src="https://img.shields.io/badge/%E6%95%B0%E6%8D%AE-%E5%85%A8%E6%9C%AC%E6%9C%BA-1e4e79" alt="数据全在本机">
</p>

**观溳备考 Preview** 是一个单文件、零依赖的 AI 备考工具：客观题刷题、错题按 FSRS 记忆曲线自动排期、限时模拟考、写作练习与素材库、数据统计看板。出题、解析、评分、问答等 AI 功能全部可选配，不配置 AI 也完全可用。

全部数据保存在浏览器本地，不连接任何服务器；下载一个 HTML 文件，双击就能用。

> 本工具原名「备考 Copilot」，2027 年 1 月因商标原因更名为「观溳备考」，功能与数据不变。

## 界面一览

<table>
  <tr>
    <td width="50%"><img src="./assets/readme/shot-practice.jpg" alt="客观题练习：键盘作答与逐题解析"><br><sub>客观题练习——键盘作答（A–F / 1–6）、选项乱序、逐题解析、AI 追问</sub></td>
    <td width="50%"><img src="./assets/readme/shot-wrong.jpg" alt="错题本：FSRS 调度与弱点看板"><br><sub>错题本——FSRS 自动排期（忘了 / 模糊 / 记得）、弱点看板、AI 补解析与变式题</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="./assets/readme/shot-mock.jpg" alt="模拟考试：限时作答与答题卡"><br><sub>模拟考试——限时作答、客观题自动判分、案例分析 / 材料作文 AI 评分</sub></td>
    <td width="50%"><img src="./assets/readme/shot-stats.jpg" alt="数据统计：正确率与练习台账"><br><sub>数据统计——正确率、AI 用量、练习台账、AI 备考周报</sub></td>
  </tr>
</table>

*截图即真实界面：内置两个自编演示题库、一张演示模拟卷与注会六科默认题库，首次打开自动灌入，绝不覆盖已有数据。*

## 快速开始

1. 从官网 <https://exam.yzhu.host> 的「更新与反馈」下载（国内直连，无需访问 GitHub），或从 [最新 Release](https://github.com/YZhuAndrew/exam-copilot-preview/releases/latest) 下载 `exam-copilot-preview.html`（备用）；
2. 用 Chrome / Edge / Safari 打开（双击即可，无需安装、无需联网）；
3. 演示内容与默认题库自动就位，开箱即刷——内置注会（CPA）六科默认题库：328 道客观题＋6 张主观题模拟卷，整理自互联网公开渠道获取的开源题库，仅供学习交流，题目与解析未经官方教材逐题核对。想刷自己的题，把整理好的 CSV / XLSX 拖进「题库管理」即可。

配置 AI（可选）：「设置 → AI 接口」填入任意 OpenAI 兼容接口（如智谱、DeepSeek），API Key 只保存在本机浏览器；导出备份时会自动剥离 Key。

## 功能

| 模块 | 说明 |
| --- | --- |
| 客观题练习 | 单选 / 多选 / 判断；选项乱序、键盘作答、逐题解析、AI 问答 |
| 题库管理 | CSV / XLSX 导入（列名自动识别）、同库去重合并、启用开关、拖拽排序、导出 |
| 错题本 | FSRS 间隔复习、卡片模式、AI 补逐项解析、AI 变式题、薄弱点看板、导出 Anki |
| 模拟考试 | 内置演示卷与 CPA 六科主观题默认卷、试卷 JSON 导入、客观题自动判分、主观题 AI 评分 |
| 试卷打印 | 按筛选抽题组卷，试卷 / 答案卷 / 试卷＋答案三种版式，浏览器打印即 PDF |
| 写作练习 | 申论题库、AI 出题 / 补写范文 / 评分、版本曲线、素材库联动收藏 |
| 素材库 | 亮点金句收集，按标签管理，一键复制 |
| 数据统计 | 练习进度、题库正确率、AI 用量、作答台账、AI 备考周报 |

## 更新与反馈

- **检查更新**：应用内「设置 → 关于」手动检查，或启动后每日静默自检一次——这是全应用唯一的联网点，仅访问 GitHub Releases，不上传任何数据。有新版时给出更新内容与下载直链，替换 HTML 文件即完成更新，本机数据不受影响。
- **反馈**：应用内「设置 → 关于」一键生成环境信息（仅版本 / 浏览器 / 存储用量 / 题库数量，不含任何题目与作答数据），然后[提 Issue](https://github.com/YZhuAndrew/exam-copilot-preview/issues/new)；没有 GitHub 账号，可以复制环境信息后到微信公众号「**观溳**」直接发消息。

## 数据与备份

- 全部数据存浏览器本地（独立存储前缀 `ecp:`），题目、作答、进度不出本机；
- 「设置 → 版本备份」：IndexedDB 版本快照，破坏性操作前自动创建；
- 「设置 → 数据管理」：导出 JSON 备份（自动剥离 API Key）、增量合并导入、AES-256-GCM 加密保险库。

⚠️ 导入文件会被解析并展示：**只导入可信来源的文件**。应用对导入数据做了消毒与转义（id 白名单、难度钳制、AI 标注枚举、渲染层统一转义），这是纵深防御而非许可放宽。

<details>
<summary><b>从源码构建（维护者）</b></summary>

```bash
python3 build.py        # 合并 parts/ 并注入演示内容与默认题库 → exam-copilot-preview.html
node test/regression.mjs
```

- `parts/` 是源码分片（按文件名序合并），改代码只改这里；
- `demo/demo-content.json` 是自编演示内容，构建时注入，空库时灌入、绝不覆盖用户数据；
- `demo/cpa-content.json` 是 CPA 六科默认题库（由 `demo/make_cpa_content.mjs` 从旧仓 `banks-src/` 的开源题库 CSV 重新生成，见 `demo/cpa-content.json` 的 `_note`），构建时一并注入，题库并入首灌、模拟卷在空卷时写入，同样不覆盖用户数据；
- 发版：改 `parts/p01-head.html` 里的 `EC_VERSION` → 构建 → 回归 → `gh release create vX.Y.Z exam-copilot-preview.html`（附件名固定，应用内「下载新版」直链才生效）→ 同步官网下载副本：到官网仓 `exam-copilot-web`（私有）跑 `./sync-preview.sh` 并推送，官网「下载到本机 / 在线打开」读的是那里的副本。

</details>

## 免责声明

<details>
<summary>点开阅读</summary>

**一、功能边界与预置内容。** 观溳备考 Preview（原名「备考 Copilot」，2027-01 更名；下称「本应用」）是一个离线单文件工具，提供题目练习、错题复习、组卷打印、统计等软件功能。应用预置内容分两类：演示题目与写作题为作者自编，仅用于展示功能；默认题库（注册会计师六科客观题与主观题模拟卷）为作者从互联网公开渠道获取的开源题库整理而成，题目与解析未经官方教材逐题核对，仅供学习交流，请自行甄别。预置题库内容版权归原作者所有；如权利人认为相关内容构成侵权，请通过 [GitHub Issue](https://github.com/YZhuAndrew/exam-copilot-preview/issues/new) 或公众号「观溳」联系作者，核实后立即移除。

**二、导入内容与版权。** 使用者通过导入、粘贴等方式加入本应用的题目、材料、解析等内容（下称「导入内容」），其来源、准确性、合法性与版权由使用者自行确认并承担相应责任。本应用不审查、不背书导入内容，也不将其上传至任何服务器；使用者应确保导入内容仅用于个人学习等合法用途，并遵守相关法律法规及所在单位的规定。

**三、按现状提供。** 本应用按「现状」提供，在法律允许的最大范围内，作者不对本应用作出任何明示或默示的保证（包括但不限于适销性、特定用途适用性、不侵犯第三方权利、数据不丢失）；因使用或无法使用本应用所造成的任何直接或间接损失，作者在法律允许的范围内不承担赔偿责任。

**四、AI 相关功能。** 涉及人工智能的功能（出题、解析、评分、问答等）需使用者自行配置第三方模型接口；生成内容由算法自动产出，可能存在错误，须自行核对后再使用；由此产生的接口费用与合规责任由使用者自行承担。

**五、数据与备份。** 本应用的全部数据保存在浏览器本地存储中。请定期使用「版本备份 / 数据管理」导出备份；因浏览器清理、存储配额、设备故障等原因导致的数据丢失，作者不承担责任。

</details>

## 许可证

[MIT](LICENSE)。内嵌第三方组件：[ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)（MIT）、[Lucide](https://lucide.dev)（ISC）；预置的默认题库为互联网公开渠道获取的开源题库整理（[123xzw999/cpa-accounting](https://github.com/123xzw999/cpa-accounting)），声明见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
