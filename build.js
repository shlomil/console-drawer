const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, 'dist');
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir);
}

// Read source files
const css = fs.readFileSync(path.join(__dirname, 'src', 'console-drawer.css'), 'utf8');
const js = fs.readFileSync(path.join(__dirname, 'src', 'console-drawer.js'), 'utf8');

// Copy CSS to dist
fs.writeFileSync(path.join(distDir, 'console-drawer.min.css'), css);
console.log('Written dist/console-drawer.min.css');

// Build UMD bundle with CSS inlined
let bundleJS = js
  // Replace CSS placeholder with actual CSS
  .replace('/* __CSS_PLACEHOLDER__ */', css.replace(/`/g, '\\`').replace(/\$/g, '\\$'))
  // Remove ES module export
  .replace(/export default ConsoleDrawer;\s*$/, '')
  // Remove CommonJS check (we'll add UMD wrapper)
  .replace(/if \(typeof module[\s\S]*?module\.exports = ConsoleDrawer;\s*\}\s*/, '');

// Wrap in UMD
const umd = `;(function(root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ConsoleDrawer = factory();
  }
}(typeof self !== 'undefined' ? self : this, function() {
${bundleJS}
return ConsoleDrawer;
}));
`;

fs.writeFileSync(path.join(distDir, 'console-drawer.min.js'), umd);
console.log('Written dist/console-drawer.min.js');
