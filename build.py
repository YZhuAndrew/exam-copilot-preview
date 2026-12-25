#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""备考 Copilot Preview 一键构建。

产物：exam-copilot-preview.html —— 零依赖单文件（parts/ 按文件名序合并 + 演示内容注入）。
- 无部署产物、无密码门、无个人种子：数据全部存浏览器本地，存储前缀 ecp:（IndexedDB 库名
  ecp-snapshots / ecp-mount），与正式版（ec:）在同一浏览器 file:// 下互不相通。
- 演示内容（demo/demo-content.json）为自编演示数据，仅用于展示功能：空库时一次性灌入，
  本机已有题库/写作题则整体跳过，绝不覆盖用户数据。
- 默认题库（demo/cpa-content.json，由 demo/make_cpa_content.mjs 从旧仓 banks-src/ 的 CPA 六科
  开源题库生成）与演示内容一并注入：题库并入 ecp:banks 首灌，模拟卷由 parts/p04b 的
  getMockPapers 在空卷时与演示卷合并写入。来源与免责口径见 README / THIRD-PARTY-NOTICES.md。

用法：
  python3 build.py

守卫：代码级禁词（面试/竞岗/演讲等已删模块字样、内部地名）零残留、正式版存储前缀字面量
（'ec: / 'ec-）零残留，任一命中即中止构建、不出产物。
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'exam-copilot-preview.html')
DEMO_PATH = os.path.join(ROOT, 'demo', 'demo-content.json')
CPA_PATH = os.path.join(ROOT, 'demo', 'cpa-content.json')
DEMO_VER = 'demo-2'
# CPA_VER 升编号即触发重试：v0.1.3(cpa-1) 写失败后标记已落盘的用户，靠 cpa-2 重新补装救回
CPA_VER = 'cpa-2'
DENY = ('面试', '竞岗', '演讲', 'renderInterview', 'renderSpeech', '横税', '上饶', '强基培训')

INJECT = """<script>
/* ===== 演示与默认内容灌入（build.py 生成，勿手改）：存储前缀 ecp:，只补空缺 / 查重追加，绝不覆盖已有数据。
 * 关键口径：逐项写入（能装几项装几项）、写入失败绝不落版本标记——下次打开自动重试续装 ===== */
window.__EC_DEMO_BANKS__=__DEMO_BANKS__;
window.__EC_DEMO_ESSAY__=__ESSAY__;
window.__EC_CPA_BANKS__=__CPA_BANKS__;
window.__EC_CPA_PAPERS__=__CPA_PAPERS__;
(function(){
  var P='ecp:';
  function arr(k){ try{ var v=JSON.parse(localStorage.getItem(k)||'null'); return Array.isArray(v)?v:null; }catch(e){ return null; } }
  /* 逐项查重追加（nameOf 给出时库按 id 与名称双查重）：每装一项立即落盘，返回剩余未装数量 */
  function mergeIn(k, items, nameOf){
    var cur=arr(k)||[], have={}, pend=[], i, x;
    for(i=0;i<cur.length;i++){ x=cur[i]; if(x){ have[x.id||'']=1; if(nameOf) have['n:'+(x[nameOf]||'')]=1; } }
    for(i=0;i<(items||[]).length;i++){
      x=items[i];
      if(x&&!have[x.id||'']&&(!nameOf||!have['n:'+(x[nameOf]||'')])) pend.push(x);
    }
    for(i=0;i<pend.length;i++){
      try{ localStorage.setItem(k, JSON.stringify(cur.concat(pend.slice(0,i+1)))); }
      catch(e){ return pend.length-i; }
    }
    return 0;
  }
  try{
    /* 演示内容：demoVer 驱动，只补空缺；写失败静默（下次打开重试），不打扰 */
    if(localStorage.getItem(P+'demoVer')!=='%DEMO_VER%'){
      var f1=0, f2=0, b=arr(P+'banks'), s=arr(P+'essayQs');
      if((!b||!b.length)&&window.__EC_DEMO_BANKS__&&window.__EC_DEMO_BANKS__.length) f1=mergeIn(P+'banks', window.__EC_DEMO_BANKS__, 'name');
      if((!s||!s.length)&&window.__EC_DEMO_ESSAY__&&window.__EC_DEMO_ESSAY__.length){
        try{ localStorage.setItem(P+'essayQs', JSON.stringify(window.__EC_DEMO_ESSAY__)); }catch(e){ f2=1; }
      }
      if(!f1&&!f2) localStorage.setItem(P+'demoVer','%DEMO_VER%');
    }
    /* CPA 默认题库：独立 cpaVer 驱动，跨版本补装；逐库逐卷查重追加，全部装完才落标记 */
    if(localStorage.getItem(P+'cpaVer')!=='%CPA_VER%'){
      var mp=arr(P+'mockPapers');
      var f3=mergeIn(P+'banks', window.__EC_CPA_BANKS__, 'name');
      var f4=(mp!==null)?mergeIn(P+'mockPapers', window.__EC_CPA_PAPERS__):0;
      if(!f3&&!f4) localStorage.setItem(P+'cpaVer','%CPA_VER%');
      else alert('CPA 题库只装进了一部分：本浏览器未允许本地存储，或存储空间被占满（同一浏览器打开的本地 HTML 共用同一份存储配额）。已装进的库不受影响；清理空间或换 Chrome/Edge 普通窗口后重新打开本文件，会自动补齐剩余题库。');
    }
  }catch(e){
    alert('演示内容灌入异常：'+e.message+'\\n若题库为空，请换 Chrome/Edge 普通窗口重新打开。');
  }
})();
</script>
"""


def merge_parts():
    parts = sorted(glob.glob(os.path.join(ROOT, 'parts', '*.html')))
    if not parts:
        sys.exit('parts/ 下没有源文件')
    html = ''.join(open(p, encoding='utf-8').read() for p in parts)
    print(f'✓ parts 合并完成（{len(parts)} 片，{len(html) / 1024:.0f} KB）')
    return html


def guard(html):
    for w in DENY:
        if w in html:
            i = html.index(w)
            sys.exit(f'禁词「{w}」残留：…{html[max(0, i - 60):i + 60]}…')
    m = re.search(r"['\"]ec[:-]", html)
    if m:
        i = m.start()
        sys.exit(f'正式版存储前缀字面量残留：…{html[max(0, i - 50):i + 50]}…')
    print('✓ 守卫通过（禁词 / 存储前缀）')


def load_demo():
    if not os.path.exists(DEMO_PATH):
        print('⚠ 未找到 demo/demo-content.json，产物不含演示内容')
        return None, None
    d = json.load(open(DEMO_PATH, encoding='utf-8'))
    TM = {'单选题': 'single', '多选题': 'multi', '判断题': 'judge'}
    banks = []
    for i, b in enumerate(d.get('banks') or []):
        qs = []
        for j, q in enumerate(b.get('questions') or []):
            u = f'demo{i + 1}:{q.get("no") or j + 1}:{j + 1}'
            qs.append({'uid': u, 'no': str(q.get('no') or j + 1), 'type': TM[q['type']],
                       'stem': q['stem'], 'opts': [x for x in (q.get('opts') or []) if x],
                       'ans': q['ans'], 'analysis': q.get('analysis') or '',
                       'bank': '', 'line': q.get('line') or '演示',
                       **({'diff': q['diff']} if q.get('diff') else {})})
        banks.append({'id': f'bk:demo{i + 1}', 'name': b['name'], 'createdAt': 1767225600000, 'questions': qs})
    essay = []
    for q in d.get('essay') or []:
        essay.append({'id': q.get('id') or f'demo-essay-{len(essay) + 1}', 'at': 1767225600000,
                      'week': q.get('week') or '演示', 'title': q['title'],
                      'hotTopic': q.get('hotTopic') or '', 'material': q.get('material') or '',
                      'question': q['question'], 'focus': q.get('focus') or '',
                      'ref': q.get('ref') or None, 'unlockedRef': False, 'attempts': []})
    return banks, essay


def load_cpa():
    """CPA 六科默认题库（demo/make_cpa_content.mjs 生成）：已是最终存储结构，直接注入。"""
    if not os.path.exists(CPA_PATH):
        print('⚠ 未找到 demo/cpa-content.json，产物不含 CPA 默认题库')
        return [], []
    d = json.load(open(CPA_PATH, encoding='utf-8'))
    return d.get('banks') or [], d.get('papers') or []


def inject(html, demo_banks, essay, cpa_banks, cpa_papers):
    def comp(v):
        return json.dumps(v, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') if v else 'null'
    script = (INJECT.replace('__DEMO_BANKS__', comp(demo_banks)).replace('__ESSAY__', comp(essay))
              .replace('__CPA_BANKS__', comp(cpa_banks)).replace('__CPA_PAPERS__', comp(cpa_papers))
              .replace('%DEMO_VER%', DEMO_VER).replace('%CPA_VER%', CPA_VER))
    marker = '<meta charset="UTF-8">'
    out = html.replace(marker, marker + '\n' + script, 1)
    if out == html:
        sys.exit('演示内容注入失败：未找到 <meta charset="UTF-8">（注入点必须在字符集声明之后）')
    return out


if __name__ == '__main__':
    html = merge_parts()
    guard(html)
    demo_banks, essay = load_demo()
    cpa_banks, cpa_papers = load_cpa()
    total = sum(len(b['questions']) for b in demo_banks) + sum(len(b['questions']) for b in cpa_banks)
    if demo_banks or cpa_banks:
        print(f'✓ 演示与默认内容：题库 {len(demo_banks) + len(cpa_banks)} 个共 {total} 题'
              f'（演示 {len(demo_banks)} 库 ＋ CPA 默认 {len(cpa_banks)} 库）、'
              f'写作题 {len(essay)} 道、默认模拟卷 {len(cpa_papers)} 张（cpaVer={CPA_VER} 升级补装）')
    html = inject(html, demo_banks, essay, cpa_banks, cpa_papers)
    open(OUT, 'w', encoding='utf-8').write(html)
    print(f'✓ {os.path.basename(OUT)} 生成（{len(html) / 1024:.0f} KB）')
