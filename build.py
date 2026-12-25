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
DENY = ('面试', '竞岗', '演讲', 'renderInterview', 'renderSpeech', '横税', '上饶', '强基培训')

INJECT = """<script>
/* ===== 演示内容灌入（build.py 生成，勿手改）：存储前缀 ecp:，空库时一次性写入，绝不覆盖已有数据 ===== */
window.__EC_DEMO_BANKS__=__BANKS__;
window.__EC_DEMO_ESSAY__=__ESSAY__;
window.__EC_DEMO_PAPERS__=__PAPERS__;
(function(){
  var P='ecp:';
  function hasReal(k){ try{ var v=JSON.parse(localStorage.getItem(k)||'null'); return Array.isArray(v)&&v.length>0; }catch(e){ return false; } }
  try{
    if(localStorage.getItem(P+'demoVer')==='%DEMO_VER%') return;
    var b=window.__EC_DEMO_BANKS__;
    if(b&&b.length&&!hasReal(P+'banks')){
      try{ localStorage.setItem(P+'banks', JSON.stringify(b)); }
      catch(e){ alert('演示题库写入失败：浏览器未允许本地存储（常见于无痕模式或隐私设置）。\\n请改用普通窗口打开本文件。'); }
    }
    var s=window.__EC_DEMO_ESSAY__;
    if(s&&s.length&&!hasReal(P+'essayQs')){
      try{ localStorage.setItem(P+'essayQs', JSON.stringify(s)); }catch(e){}
    }
    localStorage.setItem(P+'demoVer','%DEMO_VER%');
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


def inject(html, banks, essay, papers):
    b_compact = json.dumps(banks, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') if banks else 'null'
    s_compact = json.dumps(essay, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') if essay else 'null'
    p_compact = json.dumps(papers, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') if papers else 'null'
    script = (INJECT.replace('__BANKS__', b_compact).replace('__ESSAY__', s_compact)
              .replace('__PAPERS__', p_compact).replace('%DEMO_VER%', DEMO_VER))
    marker = '<meta charset="UTF-8">'
    out = html.replace(marker, marker + '\n' + script, 1)
    if out == html:
        sys.exit('演示内容注入失败：未找到 <meta charset="UTF-8">（注入点必须在字符集声明之后）')
    return out


if __name__ == '__main__':
    html = merge_parts()
    guard(html)
    banks, essay = load_demo()
    cpa_banks, cpa_papers = load_cpa()
    banks = (banks or []) + cpa_banks
    papers = cpa_papers
    if banks:
        print(f'✓ 演示与默认内容：题库 {len(banks)} 个共 {sum(len(b["questions"]) for b in banks)} 题'
              f'（演示 {len(banks) - len(cpa_banks)} 库 ＋ CPA 默认 {len(cpa_banks)} 库）、'
              f'写作题 {len(essay)} 道、默认模拟卷 {len(papers)} 张')
    html = inject(html, banks, essay, papers)
    open(OUT, 'w', encoding='utf-8').write(html)
    print(f'✓ {os.path.basename(OUT)} 生成（{len(html) / 1024:.0f} KB）')
