const fs = require('fs');
const readline = require('readline');

async function run() {
  const fileStream = fs.createReadStream('C:\\Users\\sboiworks\\.gemini\\antigravity\\brain\\e9dd163f-eb79-4022-869e-c63003793e6e\\.system_generated\\logs\\transcript.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  for await (const line of rl) {
    if (line.includes('lg-lname') && line.includes('gform')) {
      // Print first 5000 characters of the line
      console.log(line.substring(0, 5000));
      break;
    }
  }
}

run();
