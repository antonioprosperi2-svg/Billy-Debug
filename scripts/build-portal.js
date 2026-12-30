// Makes dist/portal/, the folder to zip for a game portal: portal.html as index.html,
// with only the files the game loads. Run with `npm run build:portal`.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist', 'portal');

const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const list = (folder) => fs.readdirSync(path.join(root, folder), { withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => `${folder}/${entry.name}`);

function copy(file, as = file) {
  const target = path.join(out, as);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(root, file), target);
}

// The engine files that are imported, starting from the ones the game asks for.
function engineFiles(starts) {
  const found = new Set();
  const visit = (file) => {
    if (found.has(file)) return;
    found.add(file);
    for (const match of read(file).matchAll(/^\s*(?:import|export)\s(?:[^'";]*?\sfrom\s+)?['"](\.[^'"]+)['"]/gm)) {
      visit(path.posix.join(path.posix.dirname(file), match[1]));
    }
  };
  starts.forEach(visit);
  return [...found];
}

const pageFiles = list('src');
const maps = list('maps').filter((file) => file.endsWith('.json'));
// An asset is needed when the code or a map names it, with or without its extension.
const text = ['portal.html', ...pageFiles, ...maps].map(read).join('\n');
const named = (file) => {
  const name = path.posix.basename(file);
  const stem = name.slice(0, -path.posix.extname(name).length);
  return text.includes(name) || text.includes(`'${stem}'`) || text.includes(`"${stem}"`);
};
const assets = [...list('assets'), ...list('assets/audio')];
const needed = assets.filter(named);

const files = [
  ...pageFiles,
  ...maps,
  ...needed,
  ...engineFiles([
    'node_modules/beeengine/BeeEngine.js',
    'node_modules/beeengine/src/plugins/index.js',
    'node_modules/beeengine/src/plugins/BeeTransition.js'
  ]),
  'node_modules/beeengine/LICENSE'
];

fs.rmSync(out, { recursive: true, force: true });
copy('portal.html', 'index.html');
files.forEach((file) => copy(file));

const bytes = ['index.html', ...files].reduce((sum, file) => sum + fs.statSync(path.join(out, file)).size, 0);
console.log(`Portal build: ${files.length + 1} files, ${(bytes / 1024 / 1024).toFixed(1)} MB, in ${out}`);
const skipped = assets.filter((file) => !needed.includes(file));
if (skipped.length > 0) console.log(`Left out, not used by the game: ${skipped.join(', ')}`);
