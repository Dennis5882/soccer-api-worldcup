// pre-commit 훅에서 호출됨: 실제 앱 코드(html/css/js/api)가 이번 커밋에 포함된 경우에만
// js/app.js의 APP_VERSION(patch +1)과 APP_UPDATED(오늘 날짜)를 자동 갱신하고 스테이징한다.
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const APP_JS = path.join(__dirname, '..', 'js', 'app.js');

const staged = execSync('git diff --cached --name-only', { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean);

const relevant = staged.some(f =>
  /\.(html)$/.test(f) || /^css\//.test(f) || /^js\//.test(f) || /^api\//.test(f)
);
if (!relevant) process.exit(0);

let src = fs.readFileSync(APP_JS, 'utf8');

const verMatch = src.match(/const APP_VERSION = '(\d+)\.(\d+)\.(\d+)';/);
if (!verMatch) {
  console.error('bump-version: APP_VERSION 패턴을 찾지 못해 건너뜁니다.');
  process.exit(0);
}
const [, major, minor, patch] = verMatch;
const newVersion = `${major}.${minor}.${Number(patch) + 1}`;
// 로컬 날짜 기준 (toISOString은 UTC라 한국 오전 9시 이전 커밋이 전날로 찍힘)
const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

src = src.replace(/const APP_VERSION = '[\d.]+';/, `const APP_VERSION = '${newVersion}';`);
src = src.replace(/const APP_UPDATED = '[\d-]+';/, `const APP_UPDATED = '${today}';`);

fs.writeFileSync(APP_JS, src);
execSync(`git add "${APP_JS}"`);
console.log(`bump-version: v${newVersion} (${today})`);
