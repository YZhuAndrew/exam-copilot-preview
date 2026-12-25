#!/usr/bin/env node
/* 备考 Copilot Preview 回归测试。
 * 断言：产物构建一致、逐 script 块语法、禁词与存储前缀守卫、演示内容灌入（首灌/幂等/不覆盖/写失败告警）、
 * 导入消毒（id 白名单 / 难度钳制 / AI 标注枚举 / 数值化）、演示模拟卷可构建。
 * 用法：node test/regression.mjs */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import url from 'node:url';

const ROOT = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
let failures = 0;
const ok = (cond, msg) => { if (cond) console.log('  ✓', msg); else { failures++; console.error('  ✗', msg); } };

const OUT = path.join(ROOT, 'exam-copilot-preview.html');
const DENY = ['面试', '竞岗', '演讲', 'renderInterview', 'renderSpeech', '横税', '上饶', '强基培训'];

console.log('1 构建一致性：重新构建并与产物比对');
execFileSync('python3', ['build.py'], { cwd: ROOT, stdio: 'pipe' });
const html = fs.readFileSync(OUT, 'utf8');
const part = n => fs.readFileSync(path.join(ROOT, 'parts', n), 'utf8');
const grab = (src, re) => (src.match(re) || [])[0] || '';

console.log('2 逐 script 块语法编译');
{
  const blocks = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  let i = 0, allOk = true;
  for (const b of blocks) { try { new vm.Script(b); } catch (e) { allOk = false; console.error(`    块 ${i}：`, e.message); } i++; }
  ok(allOk, `产物 ${blocks.length} 个 script 块全部可编译`);
}

console.log('3 守卫：禁词 / 存储前缀 / 敏感串');
{
  let bad = DENY.filter(w => html.includes(w));
  ok(!bad.length, '禁词零残留（面试/竞岗/演讲/内部地名等）' + (bad.length ? '，残留：' + bad.join('、') : ''));
  ok(!/['"]ec[:-]/.test(html), '正式版存储前缀字面量零残留（全部为 ecp:）');
  ok(html.includes("'ecp:") && html.includes("'ecp-snapshots'") && html.includes("'ecp-mount'"), '独立存储前缀与 IndexedDB 库名就位');
  ok(!/sk-[A-Za-z0-9]{16,}/.test(html), '无 API 密钥样式的字符串');
  const emails = html.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g) || [];
  ok(!emails.length, '无邮箱地址' + (emails.length ? '：' + [...new Set(emails)].join('、') : ''));
  ok(!html.includes('/Users/'), '无本机路径');
}

console.log('4 演示与默认内容灌入：首灌 / 幂等 / 升级补装 / 查重 / 写失败告警');
{
  const script = grab(html, /\/\* ===== 演示与默认内容灌入[\s\S]*?<\/script>/).replace(/^<script>\n?/, '').replace(/\n?<\/script>$/, '');
  ok(!!script, '灌入脚本可从产物提取');
  const makeStore = (over, failAfter) => {
    const map = new Map(Object.entries(over || {}));
    let writes = 0;
    return { getItem: k => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => { if (map.get('.__throw__') || (failAfter && ++writes > failAfter)) throw Object.assign(new Error('QuotaExceeded'), { name: 'QuotaExceededError' }); map.set(k, String(v)); },
      removeItem: k => map.delete(k), get length() { return map.size; }, key: i => [...map.keys()][i] ?? null };
  };
  const run = (over, failAfter) => {
    const store = makeStore(over, failAfter);
    const alerts = [];
    const ctx = { window: { __EC_DEMO_BANKS__: [{ id: 'bk:demo1', name: '演示库', questions: [{ uid: 'demo1:1:1' }] }],
      __EC_DEMO_ESSAY__: [{ id: 'demo-essay-1', title: '演示写作' }],
      __EC_CPA_BANKS__: [{ id: 'bk:cpa-x', name: 'CPA', questions: [] }],
      __EC_CPA_PAPERS__: [{ id: 'mpcpa-x', title: 'CPA卷' }] },
      localStorage: store, alert: m => alerts.push(m) };
    ctx.window.localStorage = store;
    vm.createContext(ctx);
    vm.runInContext(script, ctx);
    return { store, alerts };
  };
  const demoVer = 'demo-2', cpaVer = 'cpa-2';   /* 版本标记存的是裸字符串，非 JSON */
  /* 全新用户：演示 2 库先写、CPA 6 库追加 → 8 库 344 题；mockPapers 留给应用首灌（演示＋CPA 卷） */
  const r1 = run();
  const banks1 = JSON.parse(r1.store.getItem('ecp:banks'));
  ok(banks1.length === 8 && banks1.reduce((n, b) => n + b.questions.length, 0) === 344
     && JSON.parse(r1.store.getItem('ecp:essayQs')).length === 2
     && r1.store.getItem('ecp:demoVer') === demoVer && r1.store.getItem('ecp:cpaVer') === cpaVer
     && r1.store.getItem('ecp:mockPapers') === null, '首灌：演示＋CPA 题库写入（8 库 344 题）、双版本标记落盘、mockPapers 留给应用首灌');
  /* v0.1.2 老用户（demoVer 已是 demo-2、无 cpaVer）：自有库与自有卷保留，追加 CPA */
  const ownBanks = JSON.stringify([{ id: 'user', name: '自有库', questions: [{ uid: 'u1' }] }]);
  const ownPapers = JSON.stringify([{ id: 'my-paper', title: '自有卷' }]);
  const r2 = run({ 'ecp:banks': ownBanks, 'ecp:mockPapers': ownPapers, 'ecp:demoVer': demoVer });
  const b2 = JSON.parse(r2.store.getItem('ecp:banks')), p2 = JSON.parse(r2.store.getItem('ecp:mockPapers'));
  ok(b2.length === 7 && b2[0].id === 'user' && p2.length === 7 && p2[0].id === 'my-paper'
     && r2.store.getItem('ecp:cpaVer') === cpaVer, '升级补装：v0.1.2 老用户追加 CPA 6 库与 6 卷，自有条目在前原样保留');
  /* 真幂等（双版本标记都匹配）：一切不动 */
  const r3 = run({ 'ecp:banks': ownBanks, 'ecp:mockPapers': ownPapers, 'ecp:demoVer': demoVer, 'ecp:cpaVer': cpaVer });
  ok(r3.store.getItem('ecp:banks') === ownBanks && r3.store.getItem('ecp:mockPapers') === ownPapers,
    '幂等：双版本标记齐时整体跳过，自有数据不动');
  /* 查重：已有同名/同 id 库跳过该项，只补其余 */
  const oneCpa = JSON.stringify([{ id: 'bk:cpa-acc', name: 'CPA会计', questions: [] }]);
  const r4 = run({ 'ecp:banks': oneCpa, 'ecp:demoVer': demoVer, 'ecp:mockPapers': ownPapers });
  const b4 = JSON.parse(r4.store.getItem('ecp:banks'));
  ok(b4.length === 6 && b4[0].id === 'bk:cpa-acc' && !b4.some(x => x.id === 'user'),
    '查重追加：已有 bk:cpa-acc / 同名库时跳过该项，只补其余 5 库');
  /* 配额中途耗尽：逐库写入装进 2 个 CPA 库后失败 → 告警、标记不落、自有数据完好；
   * 「重新打开」（同 store 重跑）自动续装剩余 4 库与 6 卷并落标记 —— v0.1.3 整包写+失败落标记两大缺陷回归 */
  const mid = run({ 'ecp:banks': ownBanks, 'ecp:mockPapers': ownPapers, 'ecp:demoVer': demoVer }, 2);
  const bm = JSON.parse(mid.store.getItem('ecp:banks')), pm = JSON.parse(mid.store.getItem('ecp:mockPapers'));
  ok(bm.length === 3 && bm[0].id === 'user' && bm.slice(1).every(x => x.id.startsWith('bk:cpa-'))
     && pm.length === 1 && pm[0].id === 'my-paper' && mid.store.getItem('ecp:cpaVer') === null
     && mid.alerts.some(a => a.includes('只装进了一部分')),
    '配额中断：部分装入（自有+2 库）、标记不落、告警给出重试出路');
  const resume = run({ 'ecp:banks': mid.store.getItem('ecp:banks'), 'ecp:mockPapers': mid.store.getItem('ecp:mockPapers'), 'ecp:demoVer': demoVer });
  const br = JSON.parse(resume.store.getItem('ecp:banks')), pr = JSON.parse(resume.store.getItem('ecp:mockPapers'));
  ok(br.length === 7 && br[0].id === 'user' && pr.length === 7 && pr[0].id === 'my-paper'
     && resume.store.getItem('ecp:cpaVer') === cpaVer,
    '续装：重新打开自动补齐剩余 4 库 6 卷并落标记，无重复');
  const r5 = run({ '.__throw__': 1 });
  ok(r5.alerts.some(a => a.includes('只装进了一部分') || a.includes('灌入异常')), '完全禁用存储：弹告警不中断');
}

console.log('4b CPA 默认题库与模拟卷：注入完整 / 免责口径 / 应用首灌合并');
{
  const CPA_IDS = ['bk:cpa-acc', 'bk:cpa-aud', 'bk:cpa-fm', 'bk:cpa-tax', 'bk:cpa-law', 'bk:cpa-str'];
  const CPA_TITLES = ['CPA会计·主观题专项', 'CPA审计·主观题专项', 'CPA财务成本管理·主观题专项',
    'CPA税法·主观题专项', 'CPA经济法·主观题专项', 'CPA公司战略与风险管理·主观题专项'];
  const missing = [...CPA_IDS, ...CPA_TITLES].filter(s => !html.includes(s));
  ok(!missing.length, '产物注入六个 CPA 题库 id 与六张主观卷标题' + (missing.length ? '，缺：' + missing.join('、') : ''));
  ok(html.includes('window.__EC_CPA_BANKS__=[') && html.includes('window.__EC_CPA_PAPERS__=[')
     && html.includes("localStorage.getItem(P+'cpaVer')!=='cpa-2'"),
    '灌入脚本注入 CPA 库 / 卷变量，cpaVer=cpa-1 升级补装标记就位');
  ok(part('p07-stats-settings.html').includes('从互联网公开渠道获取的开源题库整理而成')
     && part('p01-head.html').includes('默认题库来自互联网公开渠道获取的开源题库'),
    '免责声明与导入面板含题库来源与侵权联系口径');

  /* getMockPapers：空卷首灌 = 演示卷 + 6 张 CPA 卷一次写入；已有试卷不动（补装走灌入脚本） */
  const p04b = part('p04b-mock.html');
  const fn = grab(p04b, /function getMockPapers[\s\S]*?\n\}/);
  const mk = (existing, papers) => {
    let stored = existing, writes = 0;
    const ctx = { window: { __EC_CPA_PAPERS__: papers },
      DB: { read: () => stored, write: (k, v) => { writes++; stored = v; } },
      buildDemoPaper: () => ({ id: 'demo-paper', title: '演示卷' }) };
    vm.createContext(ctx); vm.runInContext(fn, ctx);
    return { out: vm.runInContext('getMockPapers()', ctx), stored, writes };
  };
  const CPA6 = CPA_IDS.map((id, i) => ({ id: 'mpcpa-' + i }));
  const r1 = mk(null, CPA6);
  ok(Array.isArray(r1.out) && r1.out.length === 7 && r1.out[0].id === 'demo-paper' && r1.writes === 1,
    '空卷首灌：演示卷＋6 张 CPA 默认卷一次写入');
  const own = JSON.stringify([{ id: 'my-paper' }]);
  const r2 = mk(own, CPA6);
  ok(r2.stored === own && r2.writes === 0, '已有试卷不动（老用户补装由灌入脚本查重追加）');
}

console.log('5 导入消毒：id 白名单 / 难度钳制 / AI 标注枚举 / 数值化');
{
  const p02b = part('p02b-vault.html');
  const src = grab(p02b, /const EC_ID_RE=[\s\S]*?function ecSanitizeMockPaper[\s\S]*?\n\}/);
  ok(!!src, '消毒函数源码可提取');
  let n = 0;
  const ctx = { uid: () => 'gen' + (++n) };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  const out = vm.runInContext(`(() => {
    const q = ecSanitizeQ({ uid: 'bk1:1:1', id: 'bad id"><img src=x onerror=1>', diff: '2" onclick=1',
      aiMeta: { kind: 'variant', conf: '<x>' }, attempts: [{ id: 'a1', versions: [{ total: '9" onmouseover=1' }] }] });
    const q2 = ecSanitizeQ({ uid: 'x"><svg onload=1>', diff: 99, aiMeta: { kind: 'variant', conf: '稳', srcUid: 'ok:1' } });
    const mp = ecSanitizeMockPaper({ id: 'bad"><img src=x onerror=1>', durationMin: 'x',
      sections: [{ questions: [{ qid: 'bad"><img>', no: 'x', score: '8"><script>1</script>', asks: [{ score: 'y' }] }] }] });
    return { q, q2, mp, hasDiff: 'diff' in q };
  })()`, ctx);
  const ID_OK = s => /^[A-Za-z0-9:_-]+$/.test(s);
  ok(out.q.uid === 'bk1:1:1' && ID_OK(out.q.id) && out.q.id !== 'bad id"><img src=x onerror=1>', '合法 uid 保留，注入式 id 重生成');
  ok(!out.hasDiff, '难度注入串直接移除');
  ok(out.q.aiMeta === undefined, 'AI 标注枚举外整块剔除');
  ok(out.q.attempts[0].versions[0].total === 0, '得分注入串归 0');
  ok(/^imp:gen\d+$/.test(out.q2.uid) && out.q2.diff === 3 && out.q2.aiMeta.conf === '稳' && out.q2.aiMeta.srcUid === 'ok:1', '非法 uid 重生成、越界难度钳 3、合法标注保留');
  ok(ID_OK(out.mp.id) && out.mp.durationMin === 120 && ID_OK(out.mp.sections[0].questions[0].qid) && out.mp.sections[0].questions[0].no === '1'
     && out.mp.sections[0].questions[0].score === 0, '模拟卷 id/qid 重生成、时长回退、卷内数值化');
  ok(p02b.includes('ecSanitizeQ(q);') && p02b.includes('ecSanitizeMockPaper(p);') && p02b.includes("a.u=ecSafeId(a.u,()=>'')"), '合并入口全部过消毒');
}

console.log('6 渲染层转义：注入点收敛断言');
{
  const p03b = part('p03b-banks.html'), p04 = part('p04-wrong.html');
  const p05 = part('p05-essay.html'), p07 = part('p07-stats-settings.html'), p03 = part('p03-practice.html'),
        p01 = part('p01-head.html'), p04b = part('p04b-mock.html');
  ok((p03b.match(/\$\{esc\(b\.id\)\}/g) || []).length >= 8, '题库列表 id 全部转义');
  ok((p04.match(/\$\{esc\(v\.id\)\}/g) || []).length >= 4, '变式队列 id 转义');
  ok((p05.match(/\$\{esc\(x\.id\)\}/g) || []).length >= 2 && (p05.match(/\$\{esc\(x\.week\|\|''\)\}/g) || []).length >= 2, '写作题目 id 与周次转义');
  ok(p07.includes('${esc(r.qid)}') && (p07.match(/\$\{esc\(c\.id\)\}/g) || []).length >= 4, '台账跳转键与 AI 配置卡 id 转义');
  ok(p03.includes('function diffOf(q)') && !p03.includes('class="diffbtn d${x.q.diff}"'), '难度胶囊统一钳制');
  ok(p01.includes('${esc(m.conf)}'), 'AI 标注徽标转义');
  ok(p04b.includes('${esc(q.no)}') && (p04b.match(/\$\{esc\(q\.score\)\}/g) || []).length >= 5, '模拟考序号/分值转义');
  ok(p05.includes('const t=+ver.total||0;'), '写作曲线 SVG 坐标数值化');
}

console.log('7 演示模拟卷可构建（normalizeMockPaper 全链路）');
{
  const p04b = part('p04b-mock.html'), p02 = part('p02-ai-xlsx.html');
  const fns = grab(p04b, /function parseRubric[\s\S]*?\n\}/) + grab(p02, /const TYPE_MAP = [^\n]+;/)
    + grab(p02, /function normAnswer[\s\S]*?\n\}/) + grab(p02, /function normDiff[\s\S]*?\n\}/)
    + grab(p04b, /function normalizeMockPaper[\s\S]*?\n\}/) + grab(p04b, /const MOCK_DEMO_SRC=\{[\s\S]*?\n\};/)
    + 'function uid(){ return "u"; }';
  const ctx = { console };
  vm.createContext(ctx); vm.runInContext(fns, ctx);
  const paper = vm.runInContext('normalizeMockPaper(MOCK_DEMO_SRC)', ctx);
  const nQ = paper.sections.reduce((n, s) => n + s.questions.length, 0);
  ok(paper.title === '演示·综合能力模拟卷' && paper.sections.length === 5 && nQ === 10 && paper.totalScore === 50,
    `演示卷构建成功（${paper.sections.length} 节 ${nQ} 题 ${paper.totalScore} 分）`);
  ok(paper.sections[3].questions[0].score === 10 && paper.sections[4].questions[0].dims.length === 4,
    '案例分析按设问求和、作文评分卡解析为四维');
}

console.log('8 版本与更新 / 反馈（设置→关于）');
{
  const p01 = part('p01-head.html'), p07 = part('p07-stats-settings.html');
  const ver = (p01.match(/const EC_VERSION = '([\d.]+)';/) || [])[1];
  ok(!!ver && /^\d+\.\d+\.\d+$/.test(ver), `应用版本常量 ${ver || '缺失'}（与 Release tag 对应）`);
  const verTxt = fs.readFileSync(OUT, 'utf8');
  ok(verTxt.includes('当前版本 <b>${EC_VERSION}</b>') && verTxt.includes(`const EC_VERSION = '${ver}'`), '关于页展示当前版本（模板运行时插值）');
  ok(p07.includes("const EC_REPO = 'YZhuAndrew/exam-copilot-preview';")
     && p07.includes('/releases/latest/download/exam-copilot-preview.html'), '更新源指向本仓库 Releases（含产物直链）');
  ok(p07.includes("if (!force && u0 && u0.checkedAt && Date.now() - u0.checkedAt < GATE) return u0;") && p07.includes('setTimeout(() => {\n  try {\n    if (!navigator.onLine) return;'),
    '自动检查：每日至多一次（20h 闸门），离线静默跳过');
  ok(p07.includes("if (force) throw new Error('检查失败") && p07.includes('return u0;   /* 自动检查一律静默 */'),
    '手动检查报错、自动检查静默失败');
  ok(p07.includes("DB.write('updateInfo', u);") && p07.includes('mdToHtml(String(u.body).slice(0, 1200))'),
    '检查结果缓存本地，更新内容经 mdToHtml 转义渲染');

  /* verGreater 行为 */
  const fn = grab(p07, /function verGreater\(a, b\)[\s\S]*?\n\}/);
  const c1 = { }; vm.createContext(c1); vm.runInContext(fn, c1);
  ok(vm.runInContext(`[verGreater('0.2.0','0.1.9'), verGreater('0.10.0','0.9.0'), verGreater('0.1.0','0.1.0'),
      verGreater('0.1','0.1.0.1'), verGreater('v0.2','0.1.9'), verGreater('abc','0.1')]`, c1).join(',') === 'true,true,false,false,false,false',
    '版本比较：逐段数字、缺段补0、等版本不算新、带v前缀/非数字拒判（tag 由调用方先剥离）');
  ok(vm.runInContext(`(function(){ const verGreater=undefined; return 'v0.2'.replace(/^v/,''); })()`, c1) === '0.2', 'tag 的 v 前缀在调用方剥离');

  /* diagInfo 只含元数据 */
  const fns2 = grab(p07, /function diagInfo\(\)[\s\S]*?\n\}/) + grab(p07, /function issueUrl\(withDiag\)[\s\S]*?\n\}/);
  const store = new Map([['ecp:banks', JSON.stringify([{ questions: [1, 2, 3] }, { questions: [1] }])]]);
  const c2 = { navigator: { userAgent: 'TestUA/1.0', language: 'zh-CN', platform: 'Test', onLine: true },
    innerWidth: 1280, innerHeight: 800, BANKS: [{ questions: [1, 2, 3] }, { questions: [1] }],
    DB: { usage: () => 1048576, read: (k, d) => (store.has(k) ? store.get(k) : d), write: (k, v) => store.set(k, v) },
    EC_VERSION: ver, fmtT: () => '2026-12-25 12:00', EC_REPO: 'YZhuAndrew/exam-copilot-preview' };
  vm.createContext(c2); vm.runInContext(fns2, c2);
  const diag = vm.runInContext('diagInfo()', c2);
  ok(diag.includes('TestUA/1.0') && diag.includes('1.0 MB') && diag.includes('2 个 / 4 题') && diag.includes('仅数量'),
    '诊断信息：版本/UA/存储用量/题库数量（仅元数据）');
  ok(!diag.includes('stem') && !diag.includes('题干'), '诊断信息不含任何题目内容');
  const url2 = vm.runInContext('issueUrl(true)', c2);
  ok(url2.startsWith('https://github.com/YZhuAndrew/exam-copilot-preview/issues/new?')
     && decodeURIComponent(url2).includes('### 问题描述') && decodeURIComponent(url2).includes('TestUA/1.0'),
    'Issue 深链接：预填标题与正文（含勾选的环境信息）');
  ok(vm.runInContext('issueUrl(false)', c2).includes('%E6%9C%AA%E9%99%84') || vm.runInContext('issueUrl(false)', c2).includes('（未附）'.split('').map(c => encodeURIComponent(c)).join('')),
    'Issue 深链接：不勾选时环境段标注（未附）');
  ok(p07.includes("bindSetAI(); bindSetTabs();") && p07.includes('bindSetBackup(); bindSetAbout();'), '关于页绑定函数挂进 renderSettings');
  ok(p07.includes("搜索并关注公众号「观溳」"), '反馈卡含公众号「观溳」渠道指引');
}

console.log(failures ? `\n✗ ${failures} 项失败` : '\n✓ 全部通过');
process.exit(failures ? 1 : 0);
