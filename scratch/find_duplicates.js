const fs = require('fs');
const indexHtml = fs.readFileSync('index.html', 'utf8');
const lines = indexHtml.split('\n');

const sectionMatches = [];
lines.forEach((line, idx) => {
  if (line.includes('<section') || line.includes('id="preloader"') || line.includes('class="brand-header"') || line.includes('class="floating-menubar"')) {
    sectionMatches.push({ lineNum: idx + 1, content: line.trim() });
  }
});

console.log('Section matches in index.html:');
sectionMatches.forEach(m => {
  console.log(`Line ${m.lineNum}: ${m.content}`);
});
