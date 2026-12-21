from pathlib import Path
import markdown
root=Path(__file__).resolve().parents[1]
source=(root/'04_운영_개발계획.md').read_text(encoding='utf-8')
body=markdown.markdown(source,extensions=['tables','toc'])
body=body.replace('<table>','<div class="table-wrap"><table>').replace('</table>','</table></div>')
html='''<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>우리의 돈관리 · 운영 및 개발 계획</title><link rel="stylesheet" href="assets/style.css"><link data-font rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" media="print" onload="this.media='all'"><style>.plan h2{margin-top:40px;padding-top:24px;border-top:1px solid #ddd}.plan p,.plan li{line-height:1.9}.plan p{margin:16px 0}.plan h1{margin:24px 0}.plan table{margin:12px 0}.plan td,.plan th{white-space:normal;min-width:140px;vertical-align:top}.plan a{text-decoration:underline}.plan ul,.plan ol{padding-left:24px}@media print{.doc-top{display:none}.plan h2{break-after:avoid}.plan table{font-size:10px}}</style></head><body><header class="doc-top"><a href="index.html">우리의 돈관리</a><a href="04_운영_개발계획.md">원본 문서</a><button onclick="window.print()">인쇄 / PDF</button></header><main class="document plan">'''+body+'''</main></body></html>'''
(root/'02_개발계획.html').write_text(html,encoding='utf-8')
print('Rendered updated development plan')
