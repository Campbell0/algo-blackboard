// jsdom 冒烟测试：加载整页，跑 init()，模拟交互，捕获运行时错误
const fs = require("fs");
const { JSDOM } = require("jsdom");

const html = fs.readFileSync(__dirname + "/index.html", "utf8");
const errors = [];
const dom = new JSDOM(html, {
  url: "http://localhost:8643/index.html",
  runScripts: "dangerously",
  pretendToBeVisual: true,
});
dom.window.addEventListener("error", e => errors.push("window error: " + e.message));

setTimeout(() => {
  const d = dom.window.document;
  const cnt = sel => d.querySelectorAll(sel).length;
  const checks = [];
  const q = (name, cond) => checks.push((cond ? "PASS " : "FAIL ") + name);

  q("hero 舞台 8 磁贴", cnt("#heroStage .tile") === 8);
  q("分区舞台 8 磁贴", cnt("#partStage .tile") === 8);
  q("全景舞台 8 磁贴", cnt("#fullStage .tile") === 8);
  q("Python 代码行 18", cnt("#panePy .cl") === 18);
  q("Java 代码行 19", cnt("#paneJava .cl") === 19);
  q("复杂度三卡已填", ["cmpCurrent", "cmpSorted", "cmpShuffled"].every(id => d.querySelector("#" + id).textContent.includes("次比较")));
  q("预设 chips 5 个", cnt("#partPresets .chip") === 5);

  // 分区舞台步进：进入 → 选基准 → 扫描
  const pNext = [...d.querySelectorAll("#partStage .ctl-btn")].find(b => b.textContent.includes("下一步"));
  for (let i = 0; i < 4; i++) pNext.dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  q("分区舞台单步前进（第 5 步）", /第 5 \//.test(d.querySelector("#partStage .stage-meta span").textContent));
  q("分区舞台出现 pivot 磁贴", cnt("#partStage .tile.pivot") + cnt("#partStage .tile.cur") >= 1);
  {
    const onPy = [...d.querySelectorAll("#panePy .cl.on")].map(r => +r.dataset.l);
    q("分区舞台代码高亮指向 partition 区（10-18）", onPy.length > 0 && onPy.every(l => l >= 10 && l <= 18));
  }

  // 全景舞台播放到出现树节点
  const fNext = [...d.querySelectorAll("#fullStage .ctl-btn")].find(b => b.textContent.includes("下一步"));
  for (let i = 0; i < 16; i++) fNext.dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  q("全景舞台播放后树节点出现", cnt("#fullStage .tnode") >= 1);
  q("全景舞台出现已归位磁贴", cnt("#fullStage .tile.placed") >= 1);

  // 方向键
  d.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  q("方向键单步生效", /第 18 \//.test(d.querySelector("#fullStage .stage-meta span").textContent));

  // 自定义输入
  d.querySelector("#ioArr").value = "9, 3, 3, 1";
  d.querySelector("#ioApply").dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  q("应用后磁贴数 4（两舞台）", cnt("#partStage .tile") === 4 && cnt("#fullStage .tile") === 4);

  // 非法输入
  d.querySelector("#ioArr").value = "a b c";
  d.querySelector("#ioApply").dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  q("非法输入触发 toast", d.querySelector("#toast").classList.contains("show"));

  // 预设切换（随机 8 个）
  const chips = [...d.querySelectorAll("#partPresets .chip")];
  chips[1].dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  q("随机预设生效（8 磁贴 + 输入框同步）", cnt("#partStage .tile") === 8 && d.querySelector("#ioArr").value.split(",").length === 8);

  // 全相同预设（回归递归终止）
  chips[4].dispatchEvent(new dom.window.Event("click", { bubbles: true }));
  q("全相同预设生效", d.querySelector("#ioArr").value === "5, 5, 5, 5, 5, 5, 5, 5");

  const fails = checks.filter(c => c.startsWith("FAIL"));
  console.log(checks.join("\n"));
  console.log(`\n${checks.length - fails.length}/${checks.length} passed`);
  if (errors.length) { console.log("\nRUNTIME ERRORS:"); errors.forEach(e => console.log(" -", e)); }
  process.exit(fails.length || errors.length ? 1 : 0);
}, 1500);
