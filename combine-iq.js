const fs = require('fs');
const path = require('path');

const dir = __dirname;
const sectionsDir = path.join(dir, 'sections');

const frontmatter = `---
pdf_options:
  format: A4
  margin:
    top: 12mm
    bottom: 12mm
    left: 11mm
    right: 11mm
  printBackground: true
---

<style>
body { font-family: 'Segoe UI', Tahoma, sans-serif; font-size: 9.5pt; line-height: 1.42; color: #1f2328; }
p, ul, ol { margin: 4px 0 6px; }
li { margin: 1px 0; }
h1 { color: #1a237e; border-bottom: 2px solid #1a237e; padding-bottom: 4px; margin: 18px 0 8px; font-size: 17pt; break-after: avoid; }
h2 { color: #283593; margin: 14px 0 6px; font-size: 13pt; break-after: avoid; }
h3 { color: #3949ab; margin: 10px 0 4px; font-size: 11pt; break-after: avoid; }
h4 { color: #5c6bc0; margin: 8px 0 3px; font-size: 10pt; break-after: avoid; }
code { font-family: 'Consolas', 'Courier New', monospace; font-size: 8.2pt; }
pre { background: #f6f8fa; border: 1px solid #e0e0e0; border-radius: 4px; padding: 6px 9px; margin: 6px 0; overflow-x: auto; font-size: 8pt; line-height: 1.3; white-space: pre-wrap; }
pre code { font-family: 'Consolas', 'Courier New', monospace; }
table { border-collapse: collapse; width: 100%; margin: 6px 0; font-size: 8.6pt; }
th { background: #1a237e; color: white; padding: 4px 7px; text-align: left; }
td { border: 1px solid #e0e0e0; padding: 3px 7px; vertical-align: top; }
tr { break-inside: avoid; }
tr:nth-child(even) { background: #f5f5f5; }
blockquote { border-left: 4px solid #ff9800; background: #fff3e0; padding: 4px 12px; margin: 6px 0; }
hr { border: 0; border-top: 1px solid #ddd; margin: 8px 0; }
pre, .markdown-body pre { padding: 6px 9px !important; margin: 6px 0 !important; border-radius: 4px !important; }
pre code, pre code.hljs, .hljs { padding: 0 !important; background: transparent !important; font-size: 8pt !important; }
:not(pre) > code { padding: 0 3px !important; font-size: 8.2pt !important; }
table th, table td { padding: 3px 7px !important; }
.markdown-body, body { max-width: none !important; }
</style>

`;

const files = ['iq-01-intro-core-java.md', 'iq-02-collections-threads-java8.md', 'iq-03-spring-boot-jpa.md',
               'iq-04-microservices.md', 'iq-05-database-sql.md', 'iq-06-experience-rapid.md'];
let body = '';
for (const file of files) {
    body += fs.readFileSync(path.join(sectionsDir, file), 'utf8') + '\n\n';
}
// Auto-build TOC from "# Chapter N: ..." headings (skip code fences) with question ranges
const toc = [];
let inFence = false, current = null;
for (const line of body.split('\n')) {
    if (line.startsWith('```')) inFence = !inFence;
    if (inFence) continue;
    const m = line.match(/^# (Chapter \d+: .*)$/);
    if (m) { current = { title: m[1], qs: [] }; toc.push(current); continue; }
    const q = line.match(/^### Q(\d+)\./);
    if (q && current) current.qs.push(+q[1]);
}
const tocText = toc.map(c => '- ' + c.title + (c.qs.length ? ` (Q${c.qs[0]}-Q${c.qs[c.qs.length - 1]})` : '')).join('\n');
body = body.replace('TOC_PLACEHOLDER', tocText);
let combined = frontmatter + body;
combined = combined
    .replace(/→/g, '->').replace(/←/g, '<-').replace(/…/g, '...').replace(/–/g, '-').replace(/—/g, '--');
fs.writeFileSync(path.join(dir, 'Java-Backend-Interview-Questions-Guide.md'), combined, 'utf8');
console.log('Interview questions guide combined: ' + toc.length + ' chapters.');
