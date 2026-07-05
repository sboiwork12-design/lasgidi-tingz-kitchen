const fs = require('fs');
const readline = require('readline');

async function run() {
  const fileStream = fs.createReadStream('C:\\Users\\sboiworks\\.gemini\\antigravity\\brain\\e9dd163f-eb79-4022-869e-c63003793e6e\\.system_generated\\logs\\transcript.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  for await (const line of rl) {
    const parsed = JSON.parse(line);
    if (parsed.step_index >= 4720 && parsed.step_index <= 4735) {
      console.log(`Step ${parsed.step_index}: source=${parsed.source}, type=${parsed.type}, status=${parsed.status}`);
      if (parsed.content) console.log(`  Content: ${parsed.content.substring(0, 300)}`);
      if (parsed.tool_calls) console.log(`  Tool Calls: ${JSON.stringify(parsed.tool_calls)}`);
      console.log('---');
    }
  }
}

run();
