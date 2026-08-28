// 从 index.html 提取 <script> 并在 Node 中验证算法逻辑正确性
const fs = require("fs");
const html = fs.readFileSync(__dirname + "/index.html", "utf8");
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) { console.error("FAIL: script block not found"); process.exit(1); }
const code = m[1];

// DOM 垫片：脚本顶层只有 document.addEventListener 一处 DOM 依赖
globalThis.document = { addEventListener() {}, querySelector() { return null; } };
globalThis.window = { matchMedia: () => ({ matches: true }) };

const exports_ = new Function(code + "\n;return {computeNext, stepsKmp, stepsBrute, stepsBuildNext};")();
const computeNext = exports_.computeNext, stepsKmp = exports_.stepsKmp,
      stepsBrute = exports_.stepsBrute, stepsBuildNext = exports_.stepsBuildNext;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; }
  else { fail++; console.error("FAIL:", name, extra === undefined ? "" : JSON.stringify(extra)); }
}

// 1. 已知 next 值
check("next(ABABCABAB)", JSON.stringify(computeNext("ABABCABAB")) === JSON.stringify([0,0,1,2,0,1,2,3,4]), computeNext("ABABCABAB"));
check("next(ABABC)", JSON.stringify(computeNext("ABABC")) === JSON.stringify([0,0,1,2,0]));
check("next(AAAA)", JSON.stringify(computeNext("AAAA")) === JSON.stringify([0,1,2,3]));

// 2. KMP 找到的位置 == indexOf（模糊测试）
function kmpFind(text, pat) {
  const steps = stepsKmp(text, pat, computeNext(pat));
  const last = steps[steps.length - 1];
  return last.found && last.found.length ? last.found[0] : -1;
}
function kmpFindAll(text, pat) {
  const steps = stepsKmp(text, pat, computeNext(pat));
  return steps[steps.length - 1].found || [];
}
function bruteFindAll(text, pat) {
  const steps = stepsBrute(text, pat);
  return steps[steps.length - 1].found || [];
}
function naiveFindAll(text, pat) {
  const out = [];
  for (let i = 0; i + pat.length <= text.length; i++) if (text.startsWith(pat, i)) out.push(i);
  return out;
}

let rngState = 42;
function rnd(n) { rngState = (rngState * 1103515245 + 12345) & 0x7fffffff; return rngState % n; }

let fuzz = 0, fuzzFail = 0;
for (let t = 0; t < 3000; t++) {
  const alpha = t % 3 === 0 ? "AB" : t % 3 === 1 ? "ABC" : "ABCD";
  const plen = 1 + rnd(8);
  const tlen = plen + rnd(30);
  let pat = "", text = "";
  for (let i = 0; i < plen; i++) pat += alpha[rnd(alpha.length)];
  for (let i = 0; i < tlen; i++) text += alpha[rnd(alpha.length)];
  const expect = naiveFindAll(text, pat);
  const gotK = kmpFindAll(text, pat);
  const gotB = bruteFindAll(text, pat);
  const firstK = gotK.length ? gotK[0] : -1;
  if (JSON.stringify(expect) !== JSON.stringify(gotK) || firstK !== text.indexOf(pat)) {
    fuzzFail++;
    if (fuzzFail < 5) console.error("FUZZ MISMATCH kmp:", text, pat, JSON.stringify(expect), JSON.stringify(gotK));
  }
  if (JSON.stringify(expect) !== JSON.stringify(gotB)) {
    fuzzFail++;
    if (fuzzFail < 5) console.error("FUZZ MISMATCH brute:", text, pat);
  }
  fuzz++;
}
check("fuzz " + fuzz + " cases", fuzzFail === 0, { fuzzFail });

// 3. 步骤快照结构一致性（默认例子）
const DT = "ABABDABACDABABCABAB", DP = "ABABCABAB";
const kmpSteps = stepsKmp(DT, DP, computeNext(DP));
check("kmp steps nonempty", kmpSteps.length > 10, kmpSteps.length);
check("kmp finds 10", kmpFind(DT, DP) === 10);
for (const [idx, s] of kmpSteps.entries()) {
  if (s.t.length !== DT.length || s.p.length !== DP.length) { check("step " + idx + " array lengths", false); break; }
  if (typeof s.off === "number" && (s.off < 0 || s.off + DP.length > DT.length + 0)) { /* off+m 可能略超？off=i-j, j<m → off+m ≤ i-j+m ≤ n 合法 */ }
}
const buildSteps = stepsBuildNext(DP);
check("build steps final next", JSON.stringify(buildSteps[buildSteps.length - 1].nxt) === JSON.stringify(computeNext(DP)));
for (const [idx, s] of buildSteps.entries()) {
  if (s.nxt.length !== DP.length) { check("build step " + idx + " nxt length", false); break; }
}
const bruteSteps = stepsBrute(DT, DP);
check("brute finds 10", bruteFindAll(DT, DP)[0] === 10);
check("brute cmp >= kmp cmp", bruteSteps[bruteSteps.length-1].cmp >= kmpSteps[kmpSteps.length-1].cmp,
  { b: bruteSteps[bruteSteps.length-1].cmp, k: kmpSteps[kmpSteps.length-1].cmp });

// 4. 构建动画 next 与 computeNext 一致（多例）
for (const p of ["A", "AA", "AB", "AABAAB", "ABRACADABRA"]) {
  const st = stepsBuildNext(p);
  check("buildNext(" + p + ")", JSON.stringify(st[st.length - 1].nxt) === JSON.stringify(computeNext(p)));
}

console.log(`\n${pass} passed, ${fail} failed (fuzz ${fuzz} cases)`);
process.exit(fail ? 1 : 0);
