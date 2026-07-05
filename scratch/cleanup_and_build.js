const fs = require('fs');
const path = require('path');

const indexHtml = fs.readFileSync('index.html', 'utf8');
const lines = indexHtml.split('\n');

// 1. Block A: From line 1 to line 1222 (0-indexed: 0 to 1221)
const blockA = lines.slice(0, 1222).join('\n');

// 2. Block B: From line 1223 to line 1424 (0-indexed: 1222 to 1423)
const blockB = lines.slice(1222, 1424).join('\n');

// 3. Clean About Section
const cleanAbout = `
  <!-- ══ ABOUT — story left, cobe WebGL globe right ═══ -->
  <section id="about">
    <div class="about-inner">
      <div class="about-text" id="aboutText">
        <p class="about-eyebrow" id="ab-ey">Our Story</p>
        <h2 class="about-h2" id="ab-h2">From Lagos Streets<br>to <em>Canadian Tables</em></h2>
        <p class="story-line" id="sl1">It started with a <strong>mother's recipe</strong> and an irresistible craving. When our founder landed in Toronto, she brought one suitcase — and every spice blend her grandmother had ever taught her.</p>
        <p class="story-line" id="sl2">Lagos is a city of <strong>unapologetic flavour</strong>. Smoky suya turning on roadside grills at midnight. Jollof rice with a charred bottom that tourists write home about. Egusi stew that takes an entire afternoon to make right.</p>
        <p class="story-line" id="sl3">Lasgidi Tingz Kitchen is our love letter to that city — reimagined with local Canadian ingredients and the precision of fine dining, but never losing the soul that makes Lagos food <strong>legendary</strong>.</p>
      </div>

      <!-- Stats Side Column -->
      <div class="about-stats">
        <div><span class="astat-n" id="sn1">2+</span><span class="astat-l">Years in Canada</span></div>
        <div><span class="astat-n" id="sn2" style="font-size: 2rem;">Hamilton</span><span class="astat-l">Location</span></div>
        <div><span class="astat-n" id="sn3">4.7</span><span class="astat-l">Guest Rating</span></div>
      </div>

      <!-- FAQ RHS -->
      <div class="faq-wrap" id="faqWrap"></div>
    </div>
  </section>
`;

// 4. Middle sections (Showcase, Testimonials, Experience with the Become a Lasgidian form)
const step4729Replacement = fs.readFileSync('scratch/step_4729_replacement.html', 'utf8');

// 5. Footer HTML
const footerHtml = `
  <!-- ══ FOOTER ════════════════════════════════════ -->
  <footer>
    <div class="f-brand">
      <img src="logo.png" alt="Lasgidi Tingz Kitchen logo" style="width: 36px; height: 36px; border-radius: 50%; object-fit: contain;"/>
      <div class="f-brand-name">LASGIDI TINGZ <span>KITCHEN</span></div>
    </div>
    <div class="f-links">
      <a href="#about">Our Story</a>
      <a href="menu.html">Full Menu</a>
      <a href="mailto:hello@lasgidi.ca">Contact</a>
    </div>
    <p class="f-copy">© 2026 Lasgidi Tingz Kitchen · Toronto, Canada</p>
  </footer>
`;

// 6. Block F: Scripts (from line 1680 (0-indexed: 1679) to the end of the file)
// Let's find the exact line containing "<!-- ════════════════════════════════ SCRIPTS ════ -->" or "<!-- ── MOUSE CURSOR LOGO POINTER ── -->" to avoid index offset issues.
let scriptsStartIndex = -1;
for (let i = 1660; i < lines.length; i++) {
  if (lines[i] && (lines[i].includes('SCRIPTS') || lines[i].includes('Fallback stub if GSAP CDN fails to load'))) {
    scriptsStartIndex = i;
    // Go slightly up to catch the comment if present
    if (lines[i-1] && lines[i-1].includes('SCRIPTS')) {
      scriptsStartIndex = i - 1;
    }
    break;
  }
}

if (scriptsStartIndex === -1) {
  console.error("Could not find the scripts section start index!");
  process.exit(1);
}

console.log(`Scripts start index: ${scriptsStartIndex + 1}`);
const blockF = lines.slice(scriptsStartIndex).join('\n');

// 7. Combine all parts
const finalHtml = [
  blockA,
  blockB,
  cleanAbout,
  step4729Replacement,
  footerHtml,
  blockF
].join('\n');

fs.writeFileSync('index.html', finalHtml, 'utf8');
console.log("Successfully cleaned up and rebuilt index.html!");
