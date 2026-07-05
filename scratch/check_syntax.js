const fs = require('fs');
const path = require('path');
const vm = require('vm');

const htmlPath = path.join(__dirname, '../index.html');
const content = fs.readFileSync(htmlPath, 'utf8');

// Extract all <script> contents (excluding src attributes)
const regex = /<script>([\s\S]*?)<\/script>/gi;
let match;
let index = 1;

while ((match = regex.exec(content)) !== null) {
  const code = match[1];
  console.log(`Checking script block #${index}...`);
  try {
    new vm.Script(code);
    console.log(`Script block #${index} compiled successfully!`);
  } catch (err) {
    console.error(`Syntax error in script block #${index}:`);
    console.error(err);
    process.exit(1);
  }
  index++;
}
console.log('All script blocks compiled successfully!');
