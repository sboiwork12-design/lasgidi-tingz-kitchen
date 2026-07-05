const fs = require('fs');
const html = fs.readFileSync('menu.html', 'utf8');

// We'll strip specific CSS blocks matching comments.
let newHtml = html.replace(/\/\* -- AIRBNB-STYLE STICKY NAVIGATION BAR -- \*\/[\s\S]*?\/\* -- CART MODAL -- \*\//, '/* -- CART MODAL -- */');

newHtml = newHtml.replace(/\/\* -- SCROLL-REACTIVE SIDEBAR SYSTEM -- \*\/[\s\S]*?\/\* -- DISH GRID & SECTIONS -- \*\//, '/* -- DISH GRID & SECTIONS -- */');

newHtml = newHtml.replace(/\/\* -- DISH GRID & SECTIONS -- \*\/[\s\S]*?\/\* =========================================================\s*AIRBNB-STYLE MENU GRID\s*========================================================= \*\//, '');

newHtml = newHtml.replace(/\/\* =========================================================\s*AIRBNB-STYLE MENU GRID\s*========================================================= \*\/[\s\S]*?\/\* -- Confirmation Modal -- \*\//, '/* -- Confirmation Modal -- */');

newHtml = newHtml.replace(/\/\* Sticky nav overrides since categories slider is removed \*\/[\s\S]*?\.search-container {/, '.search-container {');

fs.writeFileSync('menu.html', newHtml);
console.log('CSS sections removed');
