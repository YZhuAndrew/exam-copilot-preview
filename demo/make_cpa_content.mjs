#!/usr/bin/env node
/* 把 CPA 六科开源题库（旧仓 banks-src/ 的 6 个 CSV + CPA六科主观题卷.json）转成 preview 仓的
 * 默认内容 demo/cpa-content.json（{banks, papers}，均为应用最终存储结构，build.py 直接注入）。
 *
 * 来源：123xzw999/cpa-accounting（互联网公开渠道获取的开源题库），题目与解析照抄源站、
 * 未经官方教材逐题核对，仅供学习交流——口径见 README / 应用内免责声明 / THIRD-PARTY-NOTICES.md。
 *
 * 产物结构：
 *   banks  —— 与演示库同构的最终题库对象（id/name/createdAt/questions[uid,no,type,stem,opts,ans,analysis,bank,line]）
 *   papers —— 模拟考最终试卷对象（与 normalizeMockPaper 产物同构：qid/no 固定编号，空库首灌时
 *             由 parts/p04b 的 getMockPapers 与演示卷合并写入，运行时不再归一化）
 *
 * 用法：node demo/make_cpa_content.mjs（源在旧仓 banks-src/，目录名连字符为 U+2011）
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/* 旧仓目录名 exam‑copilot 里的连字符是 U+2011（非普通减号），这里显式转义写明 */
const SRC = path.join(os.homedir(), 'git-projects', 'exam\u2011copilot', 'banks-src');
const OUT = path.join(ROOT, 'demo', 'cpa-content.json');
const DENY = ['面试', '竞岗', '演讲', 'renderInterview', 'renderSpeech', '横税', '上饶', '强基培训'];
const CREATED = 1767225600000;   /* 与 build.py 演示内容一致的固定时间戳，保证产物可复现 */

/* 科目 → [匹配词, id 后缀, CSV 文件名]（库 bk:cpa-xx、卷 mpcpa-xx） */
const SUBJECTS = [
  ['会计',          'acc', 'CPA会计.csv'],
  ['审计',          'aud', 'CPA审计.csv'],
  ['财务成本管理',  'fm',  'CPA财务成本管理.csv'],
  ['税法',          'tax', 'CPA税法.csv'],
  ['经济法',        'law', 'CPA经济法.csv'],
  ['战略',          'str', 'CPA公司战略与风险管理.csv'],
];
const TYPE_MAP = { '单选题': 'single', '多选题': 'multi', '判断题': 'judge' };
const SOURCE_NOTE = '本卷题库来自互联网公开渠道获取的开源题库（未经官方教材逐题核对），仅供学习交流；如认为内容涉及版权侵权，请通过 GitHub Issue 或公众号「观溳」联系作者。';

/* ---- RFC4180 CSV 解析：处理 BOM、引号转义与字段内换行 ---- */
function parseCSV(text) {
  text = text.replace(/^\uFEFF/, '');
  const rows = []; let row = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.length > 1 || (r[0] || '').trim() !== '');
}

/* ---- 客观题 CSV → bank 对象 ---- */
function csvToBank(file, sub, idSuffix) {
  const rows = parseCSV(fs.readFileSync(path.join(SRC, file), 'utf8'));
  const head = rows[0];
  const expect = ['题号', '题型', '题干', '选项A', '选项B', '选项C', '选项D', '选项E', '正确答案', '解析', '所属题库', '所属条线', '难度'];
  if (head.join(',') !== expect.join(',')) throw new Error(`${file} 表头不符：${head.join(',')}`);
  const questions = [];
  const seenUid = new Set();
  let bankName = null;
  for (let i = 1; i < rows.length; i++) {
    const c = rows[i];
    if (c.length !== 13) throw new Error(`${file} 第${i + 1}行列数 ${c.length}≠13`);
    const no = c[0].trim(), typeRaw = c[1].trim(), stem = c[2].trim();
    const opts = c.slice(3, 8).map(x => x.trim()).filter(Boolean);
    const ansRaw = c[8].trim().toUpperCase().replace(/\s+/g, '');
    const analysis = c[9].trim(), bank = c[10].trim(), line = c[11].trim();
    if (bankName == null) bankName = bank;
    if (bank !== bankName) throw new Error(`${file} 第${i + 1}行所属题库不一致：${bank}≠${bankName}`);
    const type = TYPE_MAP[typeRaw];
    if (!type) throw new Error(`${file} 第${i + 1}行未知题型「${typeRaw}」`);
    if (!stem || !ansRaw) throw new Error(`${file} 第${i + 1}行缺题干或答案`);
    if (type !== 'judge' && opts.length < 2) throw new Error(`${file} 第${i + 1}行选项不足`);
    if (![...ansRaw].every(L => /^[A-F]$/.test(L))) throw new Error(`${file} 第${i + 1}行答案含非法字母「${ansRaw}」`);
    if (type === 'single' && ansRaw.length !== 1) throw new Error(`${file} 第${i + 1}行单选答案多字母「${ansRaw}」`);
    if (type !== 'judge' && [...ansRaw].some(L => !opts[L.charCodeAt(0) - 65])) throw new Error(`${file} 第${i + 1}行答案越界「${ansRaw}」`);
    const uid = `bk:cpa-${idSuffix}:${no}:${i}`;
    if (seenUid.has(uid)) throw new Error(`${file} 第${i + 1}行题号重复：${no}`);
    seenUid.add(uid);
    questions.push({ uid, no, type, stem, opts: type === 'judge' ? [] : opts, ans: ansRaw, analysis, bank: '', line: line || '未分类' });
  }
  return { id: `bk:cpa-${idSuffix}`, name: bankName || `CPA${sub}`, createdAt: CREATED, questions };
}

/* ---- 主观题卷 papers → 模拟考最终试卷对象（与 normalizeMockPaper 产物同构） ---- */
function papersToMock(json) {
  const papers = json.papers || [];
  return papers.map(raw => {
    const hit = SUBJECTS.find(([sub]) => (raw.title || '').includes(sub));
    if (!hit) throw new Error(`模拟卷「${raw.title}」无法对应科目 id`);
    const pid = `mpcpa-${hit[1]}`;
    const sections = (raw.sections || []).map((s, si) => {
      const qs = (s.questions || []).map((q, qi) => {
        const asks = (q.asks || []).map(a => ({ text: String(a.text || ''), score: +a.score || 0 }));
        if (!asks.length) throw new Error(`${raw.title}「${q.stem}」缺少设问`);
        return { qid: `${pid}-${si}-${qi}`, no: String(qi + 1), type: 'case',
          stem: String(q.stem || ''), material: String(q.material || ''), asks,
          refPoints: String(q.refPoints || ''), hint: String(q.hint || ''),
          score: asks.reduce((n, a) => n + a.score, 0) };
      });
      return { id: `${pid}-s${si}`, name: String(s.name || ''), short: String(s.short || ''),
        kind: s.kind === 'case' ? 'case' : 'objective', scorePer: +s.scorePer || 0, questions: qs };
    });
    return { id: pid, title: String(raw.title || '未命名模拟卷'), createdAt: CREATED,
      durationMin: +raw.durationMin > 0 ? +raw.durationMin : 120,
      rule: String(raw.rule || ''), advice: [String(raw.advice || ''), SOURCE_NOTE].filter(Boolean).join('\n'),
      sections, warnings: [],
      /* normalizeMockPaper 会在运行时算出 totalScore，预置结构直接带上，与首灌产物同构 */
      totalScore: sections.reduce((n, s) => n + s.questions.reduce((m, q) => m + q.score, 0), 0) };
  });
}

/* ---- 主流程 ---- */
const banks = [], papers = [];
for (const [sub, idSuffix, file] of SUBJECTS) {
  banks.push(csvToBank(file, sub, idSuffix));
}
papers.push(...papersToMock(JSON.parse(fs.readFileSync(path.join(SRC, 'CPA六科主观题卷.json'), 'utf8'))));

/* 守卫自检：禁词 / id 规范（与 build.py、p02b 消毒白名单同口径，数据层先拦一道） */
const blob = JSON.stringify({ banks, papers });
for (const w of DENY) if (blob.includes(w)) throw new Error(`CPA 内容命中禁词「${w}」`);
for (const id of [...banks.map(b => b.id), ...papers.map(p => p.id)])
  if (!/^[A-Za-z0-9:_-]+$/.test(id)) throw new Error(`id 不合白名单：${id}`);

fs.writeFileSync(OUT, JSON.stringify({
  _note: 'CPA 六科默认题库：整理自互联网公开渠道获取的开源题库（123xzw999/cpa-accounting，旧仓 banks-src/ 可重新生成），'
    + '题目与解析照抄源站、未经官方教材逐题核对，仅供学习交流；空库首灌、绝不覆盖用户数据。'
    + '重新生成：node demo/make_cpa_content.mjs',
  banks, papers,
}, null, 1).replace(/\n/g, '\n'), 'utf8');
console.log(`✓ ${path.relative(ROOT, OUT)}：题库 ${banks.length} 个共 ${banks.reduce((n, b) => n + b.questions.length, 0)} 题、模拟卷 ${papers.length} 张共 ${papers.reduce((n, p) => n + p.sections.reduce((m, s) => m + s.questions.length, 0), 0)} 道主观题，${(fs.statSync(OUT).size / 1024).toFixed(0)} KB`);
