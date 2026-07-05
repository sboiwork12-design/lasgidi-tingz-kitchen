const fs = require('fs');
const readline = require('readline');

async function run() {
  const fileStream = fs.createReadStream('C:\\Users\\sboiworks\\.gemini\\antigravity\\brain\\e9dd163f-eb79-4022-869e-c63003793e6e\\.system_generated\\logs\\transcript_full.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  for await (const line of rl) {
    if (line.includes('"step_index":4723')) {
      const parsed = JSON.parse(line);
      const replacement = parsed.tool_calls[0].args.ReplacementContent;
      fs.writeFileSync('scratch/step_4723_replacement.html', replacement);
      console.log('Saved replacement content to scratch/step_4723_replacement.html');
      break;
    }
  }
}

run();
