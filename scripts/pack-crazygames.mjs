import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'crazygames-dist');
const outZip = path.join(rootDir, 'crazygames-upload.zip');

if (!fs.existsSync(distDir)) {
  console.error('crazygames-dist does not exist. Run vite build first.');
  process.exit(1);
}

if (fs.existsSync(outZip)) {
  fs.unlinkSync(outZip);
}

if (process.platform === 'win32') {
  execSync(
    `powershell -NoProfile -Command "Compress-Archive -Path '${distDir}\\*' -DestinationPath '${outZip}' -Force"`,
    { stdio: 'inherit' },
  );
} else {
  execSync(`cd "${distDir}" && zip -r "${outZip}" .`, { stdio: 'inherit' });
}

console.log(`Created CrazyGames HTML5 upload package: ${outZip}`);
