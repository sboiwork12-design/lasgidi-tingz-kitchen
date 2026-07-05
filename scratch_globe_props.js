const fs = require('fs');
const readline = require('readline');

const logPath = 'C:\\Users\\sboiworks\\.gemini\\antigravity\\brain\\e9dd163f-eb79-4022-869e-c63003793e6e\\.system_generated\\logs\\transcript_full.jsonl';

const rl = readline.createInterface({
  input: fs.createReadStream(logPath),
  output: process.stdout,
  terminal: false
});

rl.on('line', (line) => {
  if (line.includes('interface GlobeProps')) {
    try {
      const obj = JSON.parse(line);
      console.log("Found matching line for GlobeProps! type: ", obj.type, "step_index:", obj.step_index);
      fs.writeFileSync('C:\\Users\\sboiworks\\.gemini\\antigravity\\brain\\e9dd163f-eb79-4022-869e-c63003793e6e\\scratch\\react_globe_extracted.txt', obj.content);
      console.log("Successfully wrote content to react_globe_extracted.txt");
      process.exit(0);
    } catch(e) {
      console.error(e);
    }
  }
});
