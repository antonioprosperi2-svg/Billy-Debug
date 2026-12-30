// Makes the three portal builds, each in a folder and in a zip to upload, with only the files the game loads:
//   Yandex Games: portal.html as index.html, in dist/portal/ and dist/billy-debug-yandex.zip
//   GameMonetize: gamemonetize.html as index.html, in dist/gamemonetize/ and dist/billy-debug-gamemonetize.zip
//   GamePix: gamepix.html as index.html, in dist/gamepix/ and dist/billy-debug-gamepix.zip
// Run with `npm run build:portal`.
const fs = require('fs');
const path = require('path');
const { writeZip } = require('./zip.js');

const root = path.resolve(__dirname, '..');
// `sdk` is the only page file that a build does not share with the others.
const BUILDS = [
  { name: 'Yandex Games', page: 'portal.html', sdk: 'src/yandex.js', folder: 'portal', zip: 'billy-debug-yandex.zip' },
  { name: 'GameMonetize', page: 'gamemonetize.html', sdk: 'src/gamemonetize.js', folder: 'gamemonetize', zip: 'billy-debug-gamemonetize.zip' },
  { name: 'GamePix', page: 'gamepix.html', sdk: 'src/gamepix.js', folder: 'gamepix', zip: 'billy-debug-gamepix.zip' }
];

const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const list = (folder) => fs.readdirSync(path.join(root, folder), { withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => `${folder}/${entry.name}`);

// The portals accept only usual web files: nothing without an extension, no .md.
const WEB_FILE = /\.(html|js|css|json|png|jpg|webp|gif|svg|mp3|ogg)$/;
// The engine goes into the build's lib folder: no node_modules in the zip.
const ENGINE = 'node_modules/beeengine/';
const inBuild = (file) => file.replace(ENGINE, 'lib/beeengine/');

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

function build({ name, page, sdk, folder, zip: zipName }) {
  const out = path.join(root, 'dist', folder);
  const zip = path.join(root, 'dist', zipName);

  // The page and the code point at the engine where it is in the build.
  function copy(file, as = inBuild(file)) {
    const target = path.join(out, as);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    if (/\.(html|js)$/.test(as) && !file.startsWith(ENGINE)) {
      fs.writeFileSync(target, read(file).replaceAll(ENGINE, 'lib/beeengine/'));
    } else {
      fs.copyFileSync(path.join(root, file), target);
    }
  }

  const otherSdks = BUILDS.map((entry) => entry.sdk).filter((file) => file !== sdk);
  const pageFiles = list('src').filter((file) => !otherSdks.includes(file));
  const maps = list('maps').filter((file) => file.endsWith('.json'));
  // An asset is needed when the code or a map names it, with or without its extension.
  const text = [page, ...pageFiles, ...maps].map(read).join('\n');
  const named = (file) => {
    const base = path.posix.basename(file);
    const stem = base.slice(0, -path.posix.extname(base).length);
    return text.includes(base) || text.includes(`'${stem}'`) || text.includes(`"${stem}"`);
  };
  const assets = [...list('assets'), ...list('assets/audio')];
  const needed = assets.filter(named);

  const sources = [
    ...pageFiles,
    ...maps,
    ...needed,
    ...engineFiles([
      'node_modules/beeengine/BeeEngine.js',
      'node_modules/beeengine/src/plugins/index.js',
      'node_modules/beeengine/src/plugins/BeeTransition.js'
    ])
  ].filter((file) => WEB_FILE.test(file));
  const files = sources.map(inBuild);

  fs.rmSync(out, { recursive: true, force: true });
  copy(page, 'index.html');
  sources.forEach((file) => copy(file));

  // Yandex Games refuses spaces and Cyrillic letters in names.
  const badName = files.find((file) => !/^[\w./-]+$/.test(file));
  if (badName) throw new Error(`Rename this file, the portals do not accept its name: ${badName}`);

  // index.html is at the root of the zip.
  writeZip(zip, ['index.html', ...files].map((entry) => ({ name: entry, data: fs.readFileSync(path.join(out, entry)) })));

  const bytes = ['index.html', ...files].reduce((sum, file) => sum + fs.statSync(path.join(out, file)).size, 0);
  console.log(`${name}: ${files.length + 1} files, ${(bytes / 1024 / 1024).toFixed(1)} MB, in ${out}`);
  console.log(`Zip to upload: ${(fs.statSync(zip).size / 1024 / 1024).toFixed(1)} MB, ${zip}`);
  const skipped = assets.filter((file) => !needed.includes(file));
  if (skipped.length > 0) console.log(`Left out, not used by the game: ${skipped.join(', ')}`);
}

BUILDS.forEach(build);
