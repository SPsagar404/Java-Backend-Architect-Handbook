const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname);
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


const files = [
    'mt-01-intro.md',
    'mt-02-sync.md',
    'mt-03-executors.md',
    'mt-04-advanced.md',
    'mt-06-architect-production.md',
    'mt-05-interview.md'
];

let combined = frontmatter;

for (const file of files) {
    const content = fs.readFileSync(path.join(sectionsDir, file), 'utf8');
    combined += content + '\n\n';
}

// Replace Unicode box-drawing characters with simple ASCII equivalents
combined = combined
    .replace(/┌/g, '+').replace(/┐/g, '+').replace(/└/g, '+').replace(/┘/g, '+')
    .replace(/├/g, '+').replace(/┤/g, '+').replace(/┬/g, '+').replace(/┴/g, '+')
    .replace(/─/g, '-').replace(/│/g, '|').replace(/┼/g, '+')
    .replace(/←/g, '<-').replace(/→/g, '->').replace(/↓/g, 'v').replace(/↑/g, '^')
    .replace(/►/g, '>').replace(/◄/g, '<')
    .replace(/×/g, 'x')
    .replace(/☆/g, '*').replace(/⭐/g, '*')
    .replace(/✓/g, '[Y]').replace(/✗/g, '[N]').replace(/✅/g, '[Y]').replace(/❌/g, '[N]')
    .replace(/☐/g, '[ ]').replace(/☑/g, '[x]')
    .replace(/≈/g, '~=').replace(/≤/g, '<=').replace(/≥/g, '>=')
    .replace(/•/g, '-').replace(/μ/g, 'u')
    .replace(/✘/g, '[N]').replace(/✔/g, '[Y]');

fs.writeFileSync(path.join(dir, 'Java-Multithreading-Mastering-Guide.md'), combined, 'utf8');
console.log('Combined file written successfully with frontmatter and fixed characters.');
