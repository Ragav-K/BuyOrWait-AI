// Zips the solution for submission: code/ (this solver), the React demo app's source, and
// top-level project files — never node_modules, dataset/, data/, dist/, or the solver's cache.
// Run with: npx tsx code/package-submission.ts
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, '..');
const outPath = path.join(repoRoot, 'code.zip');

const EXCLUDE_DIRS = new Set(['node_modules', 'dataset', 'data', 'dist', '.git', '.cache']);

function shouldInclude(relPath: string): boolean {
  return !relPath.split(path.sep).some((s) => EXCLUDE_DIRS.has(s));
}

function collectFiles(dir: string, base: string, out: string[]) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(base, full);
    if (!shouldInclude(rel)) continue;
    if (entry.isDirectory()) collectFiles(full, base, out);
    else out.push(rel);
  }
}

async function main() {
  const zip = new JSZip();
  const files: string[] = [];

  collectFiles(path.join(repoRoot, 'code'), repoRoot, files);
  collectFiles(path.join(repoRoot, 'src'), repoRoot, files);
  for (const f of [
    'README.md', 'package.json', 'package-lock.json', 'tsconfig.json', 'vite.config.ts',
    '.env.example', 'AGENTS.md', 'problem_statement.md', 'server.ts', 'index.html', 'metadata.json',
  ]) {
    if (fs.existsSync(path.join(repoRoot, f))) files.push(f);
  }

  for (const rel of files) {
    zip.file(rel.split(path.sep).join('/'), fs.readFileSync(path.join(repoRoot, rel)));
  }

  const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 9 } });
  fs.writeFileSync(outPath, buffer);

  const sizeMb = (buffer.length / 1024 / 1024).toFixed(2);
  console.log(`Wrote ${outPath} (${files.length} files, ${sizeMb} MB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
