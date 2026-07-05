const fs = require('fs');
const readline = require('readline');

async function run() {
  const fileStream = fs.createReadStream('C:\\Users\\sboiworks\\.gemini\\antigravity\\brain\\e9dd163f-eb79-4022-869e-c63003793e6e\\.system_generated\\logs\\transcript.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  for await (const line of rl) {
    if (line.includes('"step_index":4559')) {
      const idx = line.indexOf('gform');
      if (idx !== -1) {
        console.log(line.substring(idx - 100, idx + 1000));
      } else {
        console.log('gform not found in step 4559');
      }
      break;
    }
  }
}

run();
