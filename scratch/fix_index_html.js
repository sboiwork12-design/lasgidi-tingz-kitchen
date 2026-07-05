const fs = require('fs');
const path = require('path');

const indexHtml = fs.readFileSync('index.html', 'utf8');

// 1. Remove the broken apple-btn block around line 1910
const dupBlockMarker = `      });\r\n    });\r\n\r\n    document.querySelectorAll('.apple-btn').forEach(btn => {`;
const dupBlockMarkerLF = `      });\n    });\n\n    document.querySelectorAll('.apple-btn').forEach(btn => {`;

let cleaned = indexHtml;
let startIdx = indexHtml.indexOf(dupBlockMarker);
if (startIdx === -1) {
  startIdx = indexHtml.indexOf(dupBlockMarkerLF);
}

if (startIdx !== -1) {
  // Let's find the closing of this block: "    });\r\n\r\n    function updateAuthWidget()" or similar
  const endMarker = '    });\r\n\r\n    function updateAuthWidget()';
  const endMarkerLF = '    });\n\n    function updateAuthWidget()';
  let endIdx = indexHtml.indexOf(endMarker, startIdx);
  if (endIdx === -1) {
    endIdx = indexHtml.indexOf(endMarkerLF, startIdx);
  }
  if (endIdx !== -1) {
    console.log(`Found duplicate block indices: ${startIdx} to ${endIdx}`);
    cleaned = indexHtml.substring(0, startIdx) + indexHtml.substring(endIdx + 7); // include "    });"
  } else {
    console.warn("Could not find end marker for duplicate block!");
  }
} else {
  console.warn("Could not find start marker for duplicate block!");
}

// 2. Reconstruct end of file using index_footer.txt
const splitToken = '    ScrollTrigger.create({\r\n    <div class="auth-modal">';
const splitTokenLF = '    ScrollTrigger.create({\n    <div class="auth-modal">';

let parts = cleaned.split(splitToken);
if (parts.length < 2) {
  parts = cleaned.split(splitTokenLF);
}

if (parts.length < 2) {
  console.error("Could not find the split token in index.html!");
  process.exit(1);
}

const headerPart = parts[0];
const footerPart = fs.readFileSync(path.join('scratch', 'index_footer.txt'), 'utf8');

const result = headerPart + footerPart;
fs.writeFileSync('index.html', result, 'utf8');
console.log("Successfully rebuilt index.html!");
