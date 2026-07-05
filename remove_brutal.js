const fs = require('fs');
let html = fs.readFileSync('menu.html', 'utf8');
const lines = html.split('\n');

// We will recreate the file excluding lines that contain '.dcard', '.dish-grid', 'menuMain', 'sticky-menu-nav' and related blocks.
// Wait, CSS blocks span multiple lines. Let's just find the start and end indices.

let newLines = [];
let inCssBlock = false;
let inJsBlock = false;

for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.includes('/* =========================================================') && lines[i+1] && lines[i+1].includes('AIRBNB-STYLE MENU GRID')) {
        inCssBlock = true;
    }

    if (inCssBlock && line.includes('/* -- Confirmation Modal -- */')) {
        inCssBlock = false;
        // Don't skip this line
    }
    
    if (inCssBlock) continue;

    // Sticky nav CSS
    if (line.includes('.sticky-menu-nav') || 
        line.includes('/* -- AIRBNB-STYLE STICKY NAVIGATION BAR -- */') ||
        line.includes('/* Sticky nav overrides since categories slider is removed */')) {
        continue; // skip single lines
    }

    // JS remnants
    if (line.includes('const cards = [...document.querySelectorAll')) {
        inJsBlock = true;
    }
    if (inJsBlock && line.includes('renderCards();')) {
        inJsBlock = false;
        continue;
    }
    if (inJsBlock) continue;

    if (line.includes('const cardImg = el.closest')) continue;
    if (line.includes('const name = el.parentNode.querySelector')) continue;
    if (line.includes('const price = +el.parentNode.querySelector')) continue;
    if (line.includes('const desc = el.parentNode.querySelector')) continue;
    if (line.includes('document.getElementById(\'menuMain\').scrollIntoView')) continue;

    newLines.push(line);
}

fs.writeFileSync('menu.html', newLines.join('\n'));
console.log('Final brutal cleanup applied');
