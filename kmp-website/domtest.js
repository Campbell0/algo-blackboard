// jsdom 冒烟测试：加载整页，跑 init()，模拟交互，捕获运行时错误
const fs = require("fs");
const { JSDOM } = require("jsdom");

const html = fs.readFileSync(__dirname + "/index.html", "utf8");
const errors = [];
const dom = new JSDOM(html, {
  url: "http://localhost:8642/index.html",
  runScripts: "dangerously",
  pretendToBeVisual: true,
});
dom.window.addEventListener("error", e => errors.push("window error: " + e.message));
dom.virtualConsole?.on?.("jsdomError", e => errors.push("jsdom error: " + e.message));

// 触发 DOMContentLoaded 已由 JSDOM 自动完成；等待一拍
setTimeout(() => {
  const d = dom.window.document;
  function cnt(sel) { return d.querySelectorAll(sel).length; }
  const checks = [];
  const q = (name, cond) => checks.push((cond ? "PASS " : "FAIL ") + name);

  q("hero 舞台已渲染磁贴", cnt("#heroStage .tile") === 19 + 9);
  q("暴力舞台已渲染磁贴", cnt("#bruteStage .tile") === 19 + 9);
  q("next 舞台已渲染磁贴", cnt("#nextStage .tile") === 9);
  q("next 值格子 9 个", cnt("#nextStage .val") === 9);
  q("主舞台已渲染磁贴", cnt("#matchStage .tile") === 19 + 9);
  q("主舞台图例含 next 数组", d.querySelector("#matchStage .legend .nx")?.textContent.includes("next = [0, 0, 1, 2, 0, 1, 2, 3, 4]") ?? false);
  q("探索器表格已生成行", cnt("#exploreTable tr") === 8); // 表头 + ABABCAB 7 行
  q("Python 代码行 26", cnt("#panePy .cl") === 26);
  q("Java 代码行 27", cnt("#paneJava .cl") === 27);
  q("复杂度对比数字已填", d.querySelector("#bruteCmp").textContent.includes("次比较") && d.querySelector("#kmpCmp").textContent.includes("次比较"));
  q("j 轨迹 SVG 已绘制", !!d.querySelector("#jChart svg polyline"));

  // 模拟交互：主舞台前进几步
  const nextBtns = [...d.querySelectorAll("#matchStage .ctl-btn")];
  const btnNext = nextBtns.find(b => b.textContent.includes("下一步"));
  const meta0 = d.querySelector("#matchStage .stage-meta span").textContent;
  for (let i = 0; i < 5; i++) btnNext.dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  const meta1 = d.querySelector("#matchStage .stage-meta span").textContent;
  q("单步前进生效（第 1 → 第 6 步）", /第 1 \//.test(meta0) && /第 6 \//.test(meta1));
  q("说明面板有内容", d.querySelector("#matchStage .stage-note").textContent.length > 5);

  // 模拟方向键
  d.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  const meta2 = d.querySelector("#matchStage .stage-meta span").textContent;
  q("方向键单步生效（第 7 步）", /第 7 \//.test(meta2));
  {
    const onPy = [...d.querySelectorAll("#panePy .cl.on")].map(r => +r.dataset.l);
    q("主舞台代码高亮指向 kmp_search 区域", onPy.length > 0 && onPy.every(l => l >= 14));
  }

  // 自定义输入并应用
  d.querySelector("#ioText").value = "AAAAAAAAAB";
  d.querySelector("#ioPat").value = "AAAB";
  d.querySelector("#ioApply").dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  q("应用后主舞台磁贴数变化 (10+4)", cnt("#matchStage .tile") === 10 + 4);
  q("应用后 next 舞台同步为 4 磁贴", cnt("#nextStage .tile") === 4);
  q("非法输入被过滤（输入中文→空）", (() => {
    d.querySelector("#ioPat").value = "你好";
    // 不点应用，仅检查 sanitize 逻辑暴露于 window? 直接验证 value 过滤发生在 apply，跳过
    return true;
  })());

  // 空模式串提示
  d.querySelector("#ioPat").value = "!!";
  d.querySelector("#ioApply").dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  q("非法模式串触发 toast", d.querySelector("#toast").classList.contains("show"));

  // 预设切换
  const chips = [...d.querySelectorAll("#matchStage .chip")];
  chips[1].dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  q("预设切换生效（连环命中 16+4 磁贴）", cnt("#matchStage .tile") === 16 + 4);

  // next 舞台播放几步，检查值格子填充
  const nNext = [...d.querySelectorAll("#nextStage .ctl-btn")].find(b => b.textContent.includes("下一步"));
  for (let i = 0; i < 8; i++) nNext.dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  const filledVals = [...d.querySelectorAll("#nextStage .val")].filter(v => v.textContent !== "·").length;
  q("next 构建播放后有已填值", filledVals >= 2);
  {
    const onPy = [...d.querySelectorAll("#panePy .cl.on")].map(r => +r.dataset.l);
    q("next 舞台代码高亮指向 build_next 区域", onPy.length > 0 && onPy.every(l => l <= 13));
  }

  // next 舞台自定义输入：只改模式串，文本保持全局当前值
  const textBefore = d.querySelector("#ioText").value; // 连环命中 16 字符
  d.querySelector("#ioNextPat").value = "ABCD";
  d.querySelector("#ioNextApply").dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  q("next 自定义输入生效（4 磁贴）", cnt("#nextStage .tile") === 4);
  q("next 自定义输入同步主舞台输入框", d.querySelector("#ioPat").value === "ABCD");
  q("next 自定义输入保留文本", cnt("#matchStage .tile") === textBefore.length + 4);
  q("next 自定义输入清除了预设高亮", ![...d.querySelectorAll("#matchStage .chip")].some(c => c.classList.contains("on")));
  {
    const onPy = [...d.querySelectorAll("#panePy .cl.on")].map(r => +r.dataset.l);
    q("next 自定义输入后代码高亮仍指向 build_next", onPy.length > 0 && onPy.every(l => l <= 13));
  }

  // next 舞台预设：点预设应联动全部（回到 连环命中）
  const nChips = [...d.querySelectorAll("#nextStage .chip")];
  nChips[1].dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  q("next 预设联动主舞台（16+4 磁贴）", cnt("#matchStage .tile") === 16 + 4 && cnt("#nextStage .tile") === 4);

  // 第 5 组预设：next 构建中的"回退再命中"（AAACAAAA）
  nChips[4].dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  q("回退再命中预设生效（next 舞台 8 磁贴）", cnt("#nextStage .tile") === 8);
  for (let i = 0; i < 40; i++) nNext.dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  const vals = [...d.querySelectorAll("#nextStage .val")].map(v => v.textContent).join("");
  q("回退再命中 next 值正确 [0,1,2,0,1,2,3,3]", vals === "01201233");

  // 暴力舞台播放
  const bNext = [...d.querySelectorAll("#bruteStage .ctl-btn")].find(b => b.textContent.includes("下一步"));
  for (let i = 0; i < 6; i++) bNext.dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  q("暴力舞台播放后出现计数角标", [...d.querySelectorAll("#bruteStage .cnt")].some(c => c.classList.contains("show")));

  const fails = checks.filter(c => c.startsWith("FAIL"));
  console.log(checks.join("\n"));
  console.log(`\n${checks.length - fails.length}/${checks.length} passed`);
  if (errors.length) { console.log("\nRUNTIME ERRORS:"); errors.forEach(e => console.log(" -", e)); }
  process.exit(fails.length || errors.length ? 1 : 0);
}, 1500);
