const fs = require('fs');
let html = fs.readFileSync('menu.html', 'utf8');

// Insert after the hero section. The hero section ends with </section>.
// Let's find the first </section> and insert <div id="menu-root"></div> there.
if (html.includes('id="menu-root"')) {
    console.log('menu-root already exists');
} else {
    html = html.replace(/(<\/section>)/, "\n    <div id=\"menu-root\" class=\"w-full max-w-7xl mx-auto px-4 py-16\"></div>\n");
    fs.writeFileSync('menu.html', html);
    console.log('Inserted menu-root successfully');
}
