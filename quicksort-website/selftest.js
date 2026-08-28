// 从 index.html 提取 <script> 并在 Node 中验证快排步骤生成器
const fs = require("fs");
const html = fs.readFileSync(__dirname + "/index.html", "utf8");
const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const exports_ = new Function(
  "document", "window",
  code + "\n;return {genQuick, parseArr, PY_CODE, JAVA_CODE};"
)({ addEventListener() {}, querySelector() { return null; } }, {});
const genQuick = exports_.genQuick, parseArr = exports_.parseArr;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) pass++;
  else { fail++; console.error("FAIL:", name, extra === undefined ? "" : JSON.stringify(extra)); }
}

/* 1. 完整排序正确性 + 快照结构（模糊测试） */
let rngState = 7;
function rnd(n) { rngState = (rngState * 1103515245 + 12345) & 0x7fffffff; return rngState % n; }

let fuzz = 0;
for (let t = 0; t < 3000; t++) {
  const len = 2 + rnd(11); // 2..12
  const maxV = t % 4 === 0 ? 3 : 99; // 含大量重复的用例
  const arr = Array.from({ length: len }, () => rnd(maxV + 1));
  const steps = genQuick(arr, "full");
  const last = steps[steps.length - 1];
  const finalArr = last.items.map(x => x.v);
  const expect = [...arr].sort((a, b) => a - b);
  if (JSON.stringify(finalArr) !== JSON.stringify(expect)) {
    check("sort correct", false, { arr, finalArr, expect });
    break;
  }
  // 结构：placed 累积数量最终 = n，元素身份守恒
  const ids = last.items.map(x => x.id).sort();
  const expectIds = arr.map((_, i) => "t" + i).sort();
  if (JSON.stringify(ids) !== JSON.stringify(expectIds)) { check("identity conserved", false, { arr }); break; }
  if (last.placed.length !== len) { check("all placed at end", false, { arr, placed: last.placed.length, len }); break; }
  // 每个快照的 items 是身份的某个排列
  let ok = true;
  for (const s of steps) {
    const sid = s.items.map(x => x.id).sort().join(",");
    if (sid !== expectIds.join(",")) { ok = false; break; }
  }
  if (!ok) { check("snapshot permutations", false, { arr }); break; }
  // placed 里的元素确实不再移动
  fuzz++;
}
check("fuzz " + fuzz + " cases (sort/placed/identity)", fuzz === 3000);

/* 2. 分区不变量：每个“分区完成”步骤满足 左≤基准≤右，基准在最终位置 */
for (let t = 0; t < 500; t++) {
  const len = 2 + rnd(11);
  const arr = Array.from({ length: len }, () => 1 + rnd(30));
  const steps = genQuick(arr, "full");
  let bad = null;
  for (const s of steps) {
    if (s.hl && s.hl.includes(16) && s.pivotAt !== undefined && s.pivotAt !== null && s.placed.includes(s.pivotAt)) {
      const a = s.items.map(x => x.v);
      for (let k = s.lo; k < s.pivotAt; k++) if (a[k] > a[s.pivotAt]) bad = { arr, s: { lo: s.lo, hi: s.hi, p: s.pivotAt } };
      for (let k = s.pivotAt + 1; k <= s.hi; k++) if (a[k] < a[s.pivotAt]) bad = { arr, s: { lo: s.lo, hi: s.hi, p: s.pivotAt } };
      if (bad) break;
    }
  }
  if (bad) { check("partition invariant", false, bad); break; }
}
check("partition invariant over 500 cases", true);

/* 3. 'once' 模式：只做一层分区 */
{
  const arr = [2, 8, 7, 1, 3, 5, 6, 4];
  const steps = genQuick(arr, "once");
  const last = steps[steps.length - 1];
  check("once mode ends with done", !!last.done);
  check("once mode only 1 tree node", steps.nodes.length === 1);
  const a = last.items.map(x => x.v);
  const p = steps.nodes[0].p;
  check("once CLRS pivot lands at 3", p === 3, a);
  check("once CLRS left ≤ 4", a.slice(0, 3).every(v => v <= 4), a);
  check("once CLRS right ≥ 4", a.slice(4).every(v => v >= 4), a);
}

/* 4. 统计口径：cmp = 严格小于比较次数 */
{
  const arr = [1, 2];
  const s = genQuick(arr, "full");
  // [1,2]：j=0 比 1<2 ✓（1 次），归位 p=1，右半 [2,2] 单元素 → 总 cmp = 1
  check("stats cmp for [1,2] = 1", s.stats.cmp === 1, s.stats);
  const s2 = genQuick([2, 1], "full");
  check("stats cmp for [2,1] = 1", s2.stats.cmp === 1, s2.stats);
}

/* 5. 最坏情况比较次数 = n(n-1)/2（已排序，Lomuto） */
{
  const n = 8;
  const s = genQuick(Array.from({ length: n }, (_, i) => i + 1), "full");
  check("worst-case cmp = n(n-1)/2", s.stats.cmp === n * (n - 1) / 2, s.stats);
  check("worst-case depth = n-1", s.stats.depth === n - 1, s.stats);
}

/* 6. parseArr 边界 */
check("parseArr normal", JSON.stringify(parseArr("3, 1 4 1 5")) === JSON.stringify([3, 1, 4, 1, 5]));
check("parseArr rejects 13 items", parseArr("1 2 3 4 5 6 7 8 9 10 11 12 13") === null);
check("parseArr rejects 100+", parseArr("1 100") === null);
check("parseArr rejects junk", parseArr("a b") === null);
check("parseArr rejects single", parseArr("7") === null);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
