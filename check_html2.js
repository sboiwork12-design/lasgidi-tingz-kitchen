const fs = require('fs');
let html = fs.readFileSync('menu.html', 'utf8');
console.log('Includes </section>:', html.includes('</section>'));
