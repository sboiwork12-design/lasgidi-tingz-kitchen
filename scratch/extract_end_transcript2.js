const fs = require('fs');
const readline = require('readline');

async function run() {
  const fileStream = fs.createReadStream('C:\\Users\\sboiworks\\.gemini\\antigravity\\brain\\e9dd163f-eb79-4022-869e-c63003793e6e\\.system_generated\\logs\\transcript.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let startPrinting = false;
  for await (const line of rl) {
    const parsed = JSON.parse(line);
    if (parsed.step_index === 4735) {
      startPrinting = true;
    }
    if (startPrinting) {
      console.log(`Step ${parsed.step_index}: source=${parsed.source}, type=${parsed.type}, status=${parsed.status}`);
      if (parsed.tool_calls) {
        console.log(`  Tool Calls: ${JSON.stringify(parsed.tool_calls.map(tc => ({name: tc.name, args: {TargetFile: tc.args.TargetFile, StartLine: tc.args.StartLine, EndLine: tc.args.EndLine, Instruction: tc.args.Instruction}})))}`);
      }
      if (parsed.content && (parsed.content.includes('error') || parsed.content.includes('Error') || parsed.content.includes('failed'))) {
        console.log(`  Content snippet: ${parsed.content.substring(0, 300)}`);
      }
    }
  }
}

run();
