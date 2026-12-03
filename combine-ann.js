const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname);
const sectionsDir = path.join(dir, 'sections');
const outputFile = path.join(dir, 'Java-Spring-Annotations-Mastering-Guide.md');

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

const files = [
    'ann-01-foundations-core.md',
    'ann-01b-custom-di-boot.md',
    'ann-02-web-data.md',
    'ann-03-cross-cutting-cloud.md',
    'ann-04-tooling-testing-reference.md',
    'ann-05-testing-realtime-reference.md'
];

const title = `# Mastering Java & Spring Annotations -- Internals, Categories, and Real-Time Enterprise Usage

---

**Author:** Senior Java Backend Architect
**Target Audience:** Java developers with ~3 years of experience aiming for senior/architect roles
**Stack:** Java 17/21, Spring Boot 3.x (jakarta.*), Hibernate 6, Spring Cloud, Kafka, JUnit 5
**How to use this guide:** Each chapter is one annotation *category*. Every chapter starts with an "At a glance" table (with a memory hook), then explains each annotation as: What -> How it works internally -> Real-time usage -> Key attributes -> Pitfalls. Chapter 27 is a one-stop memory map; Chapter 28 is interview practice.

---

`;

let body = '';
for (const file of files) {
    const p = path.join(sectionsDir, file);
    if (!fs.existsSync(p)) { console.warn('Missing: ' + file); continue; }
    body += fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n') + '\n\n';
}

// Build the table of contents from the real chapter headings (skip code fences)
const toc = [];
let inFence = false;
for (const line of body.split('\n')) {
    if (line.startsWith('```')) inFence = !inFence;
    const m = !inFence && line.match(/^# (Chapter \d+: .*)$/);
    if (m) toc.push(m[1].trim());
}
const tocMd = '# Table of Contents\n\n' + toc.map(t => '- ' + t).join('\n') + '\n\n---\n\n';

let combined = frontmatter + title + tocMd + body;

combined = combined
    .replace(/\u250C/g, '+').replace(/\u2510/g, '+').replace(/\u2514/g, '+').replace(/\u2518/g, '+')
    .replace(/\u251C/g, '+').replace(/\u2524/g, '+').replace(/\u252C/g, '+').replace(/\u2534/g, '+')
    .replace(/\u2500/g, '-').replace(/\u2502/g, '|').replace(/\u253C/g, '+')
    .replace(/\u2190/g, '<-').replace(/\u2192/g, '->').replace(/\u2193/g, 'v').replace(/\u2191/g, '^')
    .replace(/\u00D7/g, 'x').replace(/\u2026/g, '...')
    .replace(/\u2013/g, '-').replace(/\u2014/g, '--')
    .replace(/\u201C/g, '"').replace(/\u201D/g, '"')
    .replace(/\u2018/g, "'").replace(/\u2019/g, "'")
    .replace(/\u2713|\u2714|\u2705/g, '[Y]').replace(/\u2717|\u2718|\u274C/g, '[N]');

fs.writeFileSync(outputFile, combined, 'utf8');
console.log('Annotations guide combined: ' + toc.length + ' chapters -> ' + outputFile);
