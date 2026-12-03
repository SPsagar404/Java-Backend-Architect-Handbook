const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname);
const sectionsDir = path.join(dir, 'sections');
const outputFile = path.join(dir, 'Java-8-Mastering-Guide.md');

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

# Mastering Java Streams & Functional Programming -- Complete Professional Guide

---

**Author:** Senior Java Backend Architect
**Target Audience:** Java developers with 1--5 years of experience aiming for mastery in functional programming and Java Streams
**Prerequisites:** Core Java, OOP fundamentals, Java Collections basics
**Java Version:** Java 8+ (with modern best practices up to Java 17+)

---

# Table of Contents

1. Introduction to Functional Programming in Java
2. Java Stream API Overview
3. Stream Creation Methods
4. All Intermediate Stream Operations
5. All Terminal Stream Operations
6. Collectors Deep Dive
7. Functional Interfaces (Complete Guide)
8. Method References
9. Comparable vs Comparator (Deep Guide)
10. Advanced Stream Topics
11. Real-World Use Cases
12. Optional Done Right
13. Lambdas Under the Hood
14. Default and Static Interface Methods
15. The java.time API in Production
16. CompletableFuture -- The API-Design View
17. Stream Internals -- Spliterator, Sink Chain and Flags
18. Stream Performance -- With Numbers
19. Exception Handling Strategies in Lambdas
20. Functional Design Patterns for Backend Systems
21. Streams in the Spring Stack -- Data Access, Mapping and Resource Safety
22. Java 9-21 Evolution of the Functional APIs
23. Production Incident Case Studies
24. Architect's Code Review Checklist and Decision Matrix
25. 50+ Coding Interview Problems Using Streams
26. Stream Best Practices
27. Common Interview Questions
28. Practice Section

---

`;

const files = [
    'j8-01-intro.md',
    'j8-02-streams-core.md',
    'j8-03-functional.md',
    'j8-04-advanced.md',
    'j8-06-architect-production.md',
    'j8-05-interview.md'
];

function run() {
    console.log('Starting compilation process...');
    let combined = frontmatter;

    for (const file of files) {
        const filePath = path.join(sectionsDir, file);
        if (fs.existsSync(filePath)) {
            console.log(`Reading ${file}...`);
            const content = fs.readFileSync(filePath, 'utf8');
            combined += content + '\n\n';
        } else {
            console.warn(`Warning: File not found: ${file}`);
        }
    }

    // Applying Unicode Box Drawing parsing back to ASCII exactly like other files
    combined = combined
        .replace(/\u250C/g, '+').replace(/\u2510/g, '+').replace(/\u2514/g, '+').replace(/\u2518/g, '+')
        .replace(/\u251C/g, '+').replace(/\u2524/g, '+').replace(/\u252C/g, '+').replace(/\u2534/g, '+')
        .replace(/\u2500/g, '-').replace(/\u2502/g, '|').replace(/\u253C/g, '+')
        .replace(/\u2190/g, '<-').replace(/\u2192/g, '->').replace(/\u2193/g, 'v').replace(/\u2191/g, '^')
        .replace(/\u25BA/g, '>').replace(/\u25C4/g, '<')
        .replace(/\u00D7/g, 'x')
        .replace(/\u2026/g, '...')
        .replace(/\u2013/g, '-').replace(/\u2014/g, '--')
        .replace(/\u201C/g, '"').replace(/\u201D/g, '"')
        .replace(/\u2018/g, "'").replace(/\u2019/g, "'");

    fs.writeFileSync(outputFile, combined, 'utf8');
    console.log(`Successfully created ${outputFile}`);
}

run();
