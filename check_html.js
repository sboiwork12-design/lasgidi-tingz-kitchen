const fs = require('fs');
let html = fs.readFileSync('menu.html', 'utf8');
console.log('Includes menu-root:', html.includes('menu-root'));
console.log('Includes react-bundle.js:', html.includes('react-bundle.js'));
