const fs = require('fs');
const path = require('path');

const mappings = [
  {
    src: "C:\\Users\\sboiworks\\.gemini\\antigravity\x5cbrain\x5cf311aaa4-55e6-4c78-885f-2f6db62468b6\x5cmedia__1782320256451.jpg",
    dest: "C:\\Users\\sboiworks\\Downloads\\New folder\\asun-pasta.jpg"
  },
  {
    src: "C:\\Users\\sboiworks\\.gemini\x5cantigravity\x5cbrain\x5cf311aaa4-55e6-4c78-885f-2f6db62468b6\x5cmedia__1782320256483.png",
    dest: "C:\\Users\\sboiworks\\Downloads\\New folder\\asun-party-tray.png"
  },
  {
    src: "C:\\Users\\sboiworks\\.gemini\x5cantigravity\x5cbrain\x5cf311aaa4-55e6-4c78-885f-2f6db62468b6\x5cmedia__1782320256491.jpg",
    dest: "C:\\Users\\sboiworks\\Downloads\\New folder\\tropical-zobo-2l.jpg"
  },
  {
    src: "C:\\Users\\sboiworks\\.gemini\x5cantigravity\x5cbrain\x5cf311aaa4-55e6-4c78-885f-2f6db62468b6\x5cmedia__1782320256497.jpg",
    dest: "C:\\Users\\sboiworks\\Downloads\\New folder\\asun-tray-small.jpg"
  },
  {
    src: "C:\\Users\\sboiworks\\.gemini\x5cantigravity\x5cbrain\x5cf311aaa4-55e6-4c78-885f-2f6db62468b6\x5cmedia__1782320256509.jpg",
    dest: "C:\\Users\\sboiworks\\Downloads\\New folder\\tropical-zobo-4l.jpg"
  }
];

mappings.forEach(m => {
  try {
    fs.copyFileSync(m.src, m.dest);
    console.log(`Copied ${path.basename(m.src)} -> ${path.basename(m.dest)}`);
  } catch (err) {
    console.error(`Failed to copy ${m.src}:`, err.message);
  }
});
