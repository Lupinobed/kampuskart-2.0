const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const p = path.join(dir, file);
    const stat = fs.statSync(p);
    if (stat && stat.isDirectory()) results = results.concat(walk(p));
    else if (/\.(js|jsx|ts|tsx)$/.test(file)) results.push(p);
  });
  return results;
}

function read(file) { return fs.readFileSync(file, 'utf8'); }

function getExports(src) {
  const exports = new Set();
  // export function NAME
  src.replace(/export\s+function\s+([A-Za-z0-9_$]+)/g, (_, n) => exports.add(n));
  // export const|let|var NAME
  src.replace(/export\s+(?:const|let|var|class)\s+([A-Za-z0-9_$]+)/g, (_, n) => exports.add(n));
  // export { a, b as c }
  src.replace(/export\s*\{([^}]+)\}/g, (_, list) => {
    list.split(',').forEach(item => {
      const m = item.trim().split(/\s+as\s+/);
      exports.add(m[0].trim());
    });
  });
  // export default ... (mark as default)
  if (/export\s+default\s+/g.test(src)) exports.add('default');
  return exports;
}

function getImports(src) {
  const imports = [];
  // import { A, B as C } from './x'
  const re1 = /import\s*\{([^}]+)\}\s*from\s*["']([^"']+)["']/g;
  let m;
  while ((m = re1.exec(src))) {
    const names = m[1].split(',').map(s => s.trim().split(/\s+as\s+/)[0].trim());
    imports.push({ names, from: m[2], default: false });
  }
  // import DefaultName from './x'
  const re2 = /import\s+([A-Za-z0-9_$]+)\s+from\s*["']([^"']+)["']/g;
  while ((m = re2.exec(src))) {
    imports.push({ names: ['default'], from: m[2], default: true, local: m[1] });
  }
  // import * as X from './x' -> skip
  return imports;
}

const projectRoot = path.resolve(__dirname, '..');
const srcDir = path.join(projectRoot, 'src');
const files = walk(srcDir);

const fileExports = {};
files.forEach(f => {
  try {
    const src = read(f);
    fileExports[f] = getExports(src);
  } catch (e) { fileExports[f] = new Set(); }
});

function resolveImport(fromFile, impPath) {
  if (!impPath.startsWith('.')) return null; // external
  const base = path.dirname(fromFile);
  const candidates = [impPath, impPath + '.js', impPath + '.jsx', impPath + '/index.js', impPath + '/index.jsx'];
  for (const c of candidates) {
    const full = path.resolve(base, c);
    if (fs.existsSync(full)) return full;
  }
  return null;
}

const mismatches = [];

files.forEach(f => {
  const src = read(f);
  const imports = getImports(src);
  imports.forEach(imp => {
    const resolved = resolveImport(f, imp.from);
    if (!resolved) return; // skip external or unresolved
    const exports = fileExports[resolved] || new Set();
    imp.names.forEach(name => {
      if (!exports.has(name)) {
        mismatches.push({ file: f.replace(projectRoot+'\\',''), from: imp.from, resolved: resolved.replace(projectRoot+'\\',''), name });
      }
    });
  });
});

if (mismatches.length === 0) {
  console.log('No obvious import/export mismatches found.');
  process.exit(0);
}

console.log('Found import->export mismatches:');
mismatches.forEach(m => {
  console.log(`- ${m.file} imports '${m.name}' from '${m.from}' -> resolved ${m.resolved} which does not export it`);
});
process.exit(1);
