// Build a release APK for the given API URL and publish it as a GitHub pre-release.
// Usage: node scripts/release-apk.mjs v1.2.0 https://your-service.onrender.com
import { execFileSync, execSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const [tag, baseUrl] = process.argv.slice(2);
if (!tag || !baseUrl) {
  console.error('Usage: node scripts/release-apk.mjs <tag> <api-url>');
  process.exit(1);
}

const apiUrl = `${baseUrl.replace(/\/$/, '').replace(/\/api$/, '')}/api`;
const env = { ...process.env, VITE_API_BASE_URL: apiUrl };
const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: 'inherit', env });

console.log(`Building ${tag} against ${apiUrl}`);
run('npm run build');
run('npx cap sync android');
run('gradlew.bat :app:assembleRelease', 'android');

const apk = 'android/app/build/outputs/apk/release/app-release.apk';
if (!existsSync(apk)) throw new Error(`Missing ${apk}`);

const head = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
execFileSync(
  'gh',
  [
    'release',
    'create',
    tag,
    `${apk}#app-release.apk`,
    '--target',
    head,
    '--prerelease',
    '--title',
    `Cafébara Mobile ${tag.replace(/^v/, '')}`,
    '--notes',
    `Built from ${head.slice(0, 7)}. API: ${apiUrl}`,
  ],
  { stdio: 'inherit' },
);
console.log(`Published ${tag} with ${apk}`);
