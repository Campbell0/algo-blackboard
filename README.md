# 算法黑板课 · Algo Blackboard

> 一块黑板，一门算法，一页讲义。
> 交互式中文算法课程 —— 每个算法都是一次**可以亲手逐步执行的动画课**。

**Algo Blackboard** 是一个中文交互式算法教学系列。它的理念和市面上"工具型"的算法可视化网站不同：不追求覆盖所有算法，而是**每门算法精讲成一门课**——像黑板课一样，用一页页「讲义」把思路、动画、复杂度分析、真实代码串成一条完整的认知路径。

纯静态 · 零依赖 · 双击即用。

---

## 📚 课程列表

| 课程 | 课时 | 内容 | 入口 |
|------|------|------|------|
| 🧵 **KMP 字符串匹配** | 6 节 | 暴力法为什么慢 → 前后缀直觉 → next 数组构建动画 → 匹配主流程（可单步/变速/换输入）→ 与暴力法真实比较计数 → Python + Java 代码逐行高亮 | [kmp-website](kmp-website/) |
| ⚡ **快速排序** | 5 节 | 分治思想 → Lomuto 分区动画（不变式色带）→ 递归全景 + 递归树生长 → 三种输入实测比较次数 → Python + Java 代码逐行高亮 | [quicksort-website](quicksort-website/) |
| 🗂 **课程目录** | — | 黑板风目录页，迷你动画卡片 | [index.html](index.html) |

每一门课都包含：

- 🎬 **可逐步执行的动画**：`上一步 / 下一步 / 播放 / 变速`，像翻讲义一样逐步理解
- 🔍 **亲手实验**：KMP 可输入任意文本/模式串（42/14 字符），快速排序可输入自定义数组
- 📉 **真实数据**：复杂度分析不止是公式，是实测的比较次数曲线
- 💻 **真实代码**：Python + Java 双版本，播放动画时代码逐行同步高亮
- ♿ **无障碍**：支持 `prefers-reduced-motion`，动画可完全关闭

---

## 🚀 如何运行

**方式一：直接双击**（推荐，零依赖）

打开任意 `index.html` 即可，无需服务器、无需构建、无需安装。

**方式二：静态服务器**

```bash
python -m http.server 8000
# 然后访问 http://localhost:8000
```

**方式三：GitHub Pages**

本仓库所有链接均为**相对路径**，天然兼容 GitHub Pages 子路径部署：

```
https://campbell0.github.io/algo-blackboard/
```

---

## 🎨 设计体系

黑板 + 讲义的双材质风格：

- **深绿黑板 + 粉笔字**：SVG 手绘 chalk 下划线、feTurbulence 黑板噪点、粉笔纹理
- **打孔教案纸**：代码讲义采用教案纸材质
- **手写标题**：LXGW WenKai（霞鹜文楷）
- **统一设计 token**：CSS 自定义属性（`--board` / `--chalk` / `--cy` / `--cp` 等颜色变量），所有课程共用同一套视觉语言

### 技术架构

所有课程遵循同一个可复用的"快照动画"范式：

> **算法先生成完整的状态快照数组 → UI 只负责渲染第 k 张快照**

这让上一步/下一步/播放/变速/键盘控制全部变得 trivial，且动画逻辑与 UI 完全解耦、可离线测试。

每个站点配套两套零依赖测试：

- `selftest.js`：算法逻辑测试（含模糊测试），纯 Node 运行
- `domtest.js`：DOM/交互冒烟测试（jsdom）

```bash
cd kmp-website
node selftest.js    # 14 项断言，含 3000 组模糊测试
npm install         # 仅 domtest 需要 jsdom
node domtest.js
```

---

## 🛠 贡献

想贡献一门新课程？欢迎！每门课只需要遵循 **一个目录 + `index.html` + `selftest.js` + `domtest.js`** 的约定。

详见 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [ROADMAP.md](ROADMAP.md)。

---

## 📄 字体许可

本系列使用以下开源字体（全部为 SIL Open Font License）：

- **LXGW WenKai（霞鹜文楷）** — 手写标题字体（CDN 加载）
- **Noto Sans SC** — 正文字体（Google Fonts）
- **JetBrains Mono** — 代码等宽字体（Google Fonts）

字体由 CDN 加载，网站在离线/无网络环境下仍可正常使用，仅字体回退为系统字体。

---

## 📃 License

[MIT](LICENSE) © 2026 Campbell (@Campbell0)

---

*粉笔会擦掉，算法不会。*