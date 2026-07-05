const fs = require('fs');
const vm = require('vm');

const html = fs.readFileSync('index.html', 'utf8');
const scriptRegex = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;

let match;
let scriptIndex = 0;
let hasError = false;

while ((match = scriptRegex.exec(html)) !== null) {
  const scriptContent = match[1];
  // Skip external scripts
  if (match[0].includes('src=')) continue;
  
  scriptIndex++;
  try {
    new vm.Script(scriptContent);
    console.log(`Script block #${scriptIndex}: Syntax OK`);
  } catch (err) {
    console.error(`Script block #${scriptIndex}: Syntax Error!`);
    console.error(err);
    hasError = true;
  }
}

if (!hasError) {
  console.log("No syntax errors found in any inline script block in index.html.");
} else {
  process.exit(1);
}
