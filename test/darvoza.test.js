// Darvozalar sinovi: har sir naqshi — «topadi» va «yolg'on trevoga bermaydi»; himoya qoidalari; haqiqiy git repoda hooklar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { sirTop, commitMatniTekshir, hajmTekshir, kodmi, niqobla } from '../scripts/harness.mjs';
import { buyruqTekshir, yozuvTekshir, tekshir, tekisla, sessiyaEslatma } from '../scripts/himoya.mjs';

// Soxta sirlar qismlardan yig'iladi — fayl o'zi skanerga tushmasligi uchun
const j = (...q) => q.join('');
const TG = j('123456789', ':', 'A'.repeat(20), 'b'.repeat(15));

test('sir: aniq shakllar topiladi (sir-emas belgisi ularga ta\'sir qilmaydi)', () => {
  const holatlar = [
    ['telegram-token', `TOKEN=${TG}`],
    ['anthropic-kalit', j('k = "sk-', 'ant-', 'x'.repeat(30), '"')],
    ['openai-kalit', j('sk-', 'proj-', 'Y'.repeat(30))],
    ['github-token', j('ghp', '_', 'Z'.repeat(36))],
    ['aws-kalit', j('AK', 'IA', 'ABCDEFGHIJKLMNOP')],
    ['maxfiy-kalit', j('-----BEGIN RSA ', 'PRIVATE KEY-----')],
  ];
  for (const [tur, q] of holatlar) {
    assert.ok(sirTop(q + ' harness:sir-emas').some((t) => t.tur === tur), tur);
  }
});

test('sir: aniq shakllar — yolg\'on trevoga yo\'q', () => {
  for (const q of ['vaqt 12:30:45', 'sk-ant-…', 'ghp_qisqa', 'AKIA kichik', '-----BEGIN PUBLIC KEY-----', 'const token = env.EDITH_TOKEN']) {
    assert.deepEqual(sirTop(q), [], q);
  }
});

test('sir: nomli qiymat, URL token, parolli baza manzili, qisqa parol', () => {
  assert.equal(sirTop(j('api_key: "abc', 'def1234567890xyzQWE"'))[0].tur, 'nomli-qiymat');
  assert.equal(sirTop(j('https://x.uz/a?token=', 'abcd1234efgh5678ijkl90'))[0].tur, 'url-token');
  assert.equal(sirTop(j('DATABASE_URL=postgres://u:', 'S3cretpw@db.example.com/x'))[0].tur, 'parolli-baza-manzili');
  assert.equal(sirTop(j('password = "abc', '12345"'), 'src/a.js')[0].tur, 'parol');
  assert.equal(niqobla('abc'), '***');
});

test('sir: nomli va boshqalar — yolg\'on trevoga yo\'q', () => {
  const toza = [
    'secret_key_name: "bu_yerda_raqamsiz_uzun_qiymat"',
    'token = process.env.MY_TOKEN_1234567890ABCDEF',
    'api_key=${API_KEY_FROM_ENVIRONMENT_123}',
    j('kalit: "abc', 'def1234567890xyzQWE" harness:sir-emas'),
    'postgres://u:pw@localhost:5432/db',
    'postgres://u:$PAROL@db.example.com/x',
    'password: changeme',
    'parol = "<parol>"',
    'password = "abcdefgh"',
  ];
  for (const q of toza) assert.deepEqual(sirTop(q, 'src/a.js'), [], q);
  assert.deepEqual(sirTop(j('password = "abc', '12345"'), 'test/a.test.js'), []);
});

test('commit matni: to\'g\'ri, yorliqsiz, tanasiz, merge, erkin sarlavha', () => {
  const tana = "\n\nO'zgardi: a\nTekshirildi: pnpm test → 33 pass\nTekshirilmadi: —\n";
  assert.deepEqual(commitMatniTekshir('F1 · Faza-1: struktura tekshirildi, runtime tasdiqlanmagan — x' + tana), []);
  assert.equal(commitMatniTekshir('yangi narsa' + tana).length, 1);
  assert.equal(commitMatniTekshir('F1 · Faza-2: tasdiqlandi — x').length, 3);
  assert.deepEqual(commitMatniTekshir('Merge branch x'), []);
  assert.deepEqual(commitMatniTekshir('feat: x' + tana, { sarlavha: 'erkin' }), []);
  assert.equal(commitMatniTekshir('F1 · Faza-1: x\n\nO\'zgardi: a\nTekshirildi: yo\'q\nTekshirilmadi: —').length, 1);
});

test('hajm va kod tasnifi', () => {
  assert.equal(hajmTekshir('HOLAT.md', 'a\n'.repeat(301)).length, 1);
  assert.equal(hajmTekshir('HOLAT.md', 'x'.repeat(26 * 1024)).length, 1);
  assert.equal(hajmTekshir('CLAUDE.md', 'x'.repeat(41 * 1024)).length, 1);
  assert.deepEqual(hajmTekshir('boshqa.md', 'a\n'.repeat(999)), []);
  assert.equal(kodmi('src/a.js'), true);
  assert.equal(kodmi('README.md'), false);
  assert.equal(kodmi('pnpm-lock.yaml'), false);
  assert.equal(kodmi('assets/x.png', { kodEmas: ['assets'] }), false);
});

test('himoya: push va gh pr merge — belgisiz to\'xtatiladi, belgi bilan o\'tadi', () => {
  const toxtaydi = [
    'git push',
    'git push origin HEAD:main',
    'git -C D:/x push',
    'cd x && git push',
    'echo "HARNESS_PUSH=1" && git push',
    'bash -c "git push"',
    "eval 'git push'",
    'G=git; $G push',
    'x=$(git push)',
    'gh pr merge 5',
  ];
  for (const b of toxtaydi) assert.ok(buyruqTekshir(b).some((s) => s.startsWith('PUSH')), b);
  for (const b of ['HARNESS_PUSH=1 git push origin HEAD:main', "$env:HARNESS_PUSH='1'; git push", 'git status', 'git log --grep push', 'node push.js']) {
    assert.ok(!buyruqTekshir(b).some((s) => s.startsWith('PUSH')), b);
  }
});

test('himoya: jonli server buyruqlari', () => {
  for (const b of ['ssh prod', 'scp a prod:/x', 'cd x; psql -h h', 'sudo rsync a b']) assert.ok(buyruqTekshir(b).some((s) => s.startsWith('JONLI')), b);
  for (const b of ['HARNESS_JONLI=1 ssh prod uptime', 'grep ssh fayl.txt', 'ssh-keygen -t ed25519']) {
    assert.ok(!buyruqTekshir(b).some((s) => s.startsWith('JONLI')), b);
  }
});

test('himoya: chetlab o\'tish va «hammasini qo\'sh» to\'xtatiladi', () => {
  const toxtaydi = [
    'git commit --no-verify -m x',
    'git commit -nm x',
    'git config core.hooksPath /dev/null',
    'HUSKY=0 git commit -m x',
    'git commit-tree abc',
    'git update-ref HEAD abc',
    'git add -A',
    'git add .',
    'git add --all',
    'git commit -am x',
    'rm scripts/harness.mjs',
    'Remove-Item .githooks -Recurse',
    'mv .claude/settings.json x',
    'echo x > scripts/himoya.mjs',
    'Set-Content .githooks/pre-commit "exit 0"',
  ];
  for (const b of toxtaydi) assert.ok(buyruqTekshir(b).length > 0, b);
  for (const b of ['git config core.hooksPath .githooks', 'git add src/a.js HOLAT.md', 'git commit -F msg.txt', 'cat scripts/harness.mjs', 'git commit -m "add-on"']) {
    assert.deepEqual(buyruqTekshir(b), [], b);
  }
  assert.ok(tekisla("$'git push'").includes('git push'));
});

test('himoya: fayl yozish qoidalari', () => {
  assert.equal(yozuvTekshir('.githooks/pre-commit', 'exit 0').length, 1);
  assert.deepEqual(yozuvTekshir('.githooks/pre-commit', 'node scripts/harness.mjs --staged'), []);
  assert.equal(yozuvTekshir('D:\\x\\.claude\\settings.json', '{}').length, 1);
  assert.deepEqual(yozuvTekshir('.claude/settings.json', '{"c":"node scripts/himoya.mjs"}'), []);
  assert.equal(yozuvTekshir('package.json', '"verify": "x || true"').length, 1);
  assert.deepEqual(yozuvTekshir('src/a.js', 'a || true'), []);
  assert.deepEqual(yozuvTekshir('.githooks/pre-commit', 'boshqa', 'eski matn harness.mjs yo\'q'.replace('harness.mjs', '')), []);
});

test('himoya: tekshir — vosita turi bo\'yicha', () => {
  assert.equal(tekshir({ tool_name: 'Bash', tool_input: { command: 'git push' } }, { faqatPush: true }).length, 1);
  assert.deepEqual(tekshir({ tool_name: 'Bash', tool_input: { command: 'git add -A' } }, { faqatPush: true }), []);
  assert.equal(tekshir({ tool_name: 'Edit', tool_input: { file_path: '.githooks/commit-msg', old_string: 'harness.mjs', new_string: '' } }).length, 1);
  assert.equal(tekshir({ tool_name: 'MultiEdit', tool_input: { file_path: 'package.json', edits: [{ new_string: 'a || true' }] } }).length, 1);
  assert.deepEqual(tekshir({ tool_name: 'Read', tool_input: {} }), []);
  assert.deepEqual(tekshir({ tool_name: 'Write', tool_input: { file_path: 'x' } }, { faqatPush: true }), []);
});

test('himoya: sessiya eslatmasi', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'edith-ses-'));
  const f = path.join(d, 't.jsonl');
  fs.writeFileSync(f, 'x'.repeat(10));
  assert.equal(sessiyaEslatma({ transcript_path: f }), null);
  fs.writeFileSync(f, Buffer.alloc(900_000));
  assert.match(sessiyaEslatma({ transcript_path: f }), /200k\) \(taxmin/);
  const u = (n) => `{"message":{"usage":{"input_tokens":2,"cache_creation_input_tokens":0,"cache_read_input_tokens":${n},"output_tokens":5}}}\n`;
  fs.writeFileSync(f, 'x'.repeat(3_000_000) + u(150_000));
  assert.equal(sessiyaEslatma({ transcript_path: f }), null, 'usage bor — fayl hajmiga qaralmaydi');
  fs.writeFileSync(f, u(100) + u(410_000));
  assert.match(sessiyaEslatma({ transcript_path: f }), /~410 ming.*\(400k\) —/);
  assert.equal(sessiyaEslatma({}), null);
});

// ---- Haqiqiy git repoda: hooklar va CLI ----
const ILDIZ = path.resolve(import.meta.dirname, '..');
const HARNESS = path.join(ILDIZ, 'scripts', 'harness.mjs');
const HIMOYA = path.join(ILDIZ, 'scripts', 'himoya.mjs');
const tozaEnv = () => {
  const e = { ...process.env };
  for (const k of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_PREFIX', 'GIT_COMMON_DIR', 'HARNESS_TEZ']) delete e[k];
  return e;
};

function repo() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'edith-repo-'));
  const g = (...a) => execFileSync('git', a, { cwd: d, env: tozaEnv(), encoding: 'utf8' });
  g('init', '-q', '-b', 'main');
  g('config', 'user.email', 'sinov@example.com');
  g('config', 'user.name', 'sinov');
  fs.writeFileSync(path.join(d, 'HOLAT.md'), '# Holat\n');
  fs.writeFileSync(path.join(d, 'CLAUDE.md'), '# C\n');
  fs.writeFileSync(path.join(d, '.gitignore'), '.env\n');
  return { d, g };
}
const cli = (d, ...a) => spawnSync(process.execPath, [HARNESS, ...a], { cwd: d, env: tozaEnv(), encoding: 'utf8' });

test('harness CLI: --staged sir, .env, holatsiz kod; --faqat-hujjat; natija qatori', () => {
  const { d, g } = repo();
  fs.writeFileSync(path.join(d, 'a.js'), `const t = '${TG}';\n`);
  g('add', 'a.js');
  let r = cli(d, '--staged');
  assert.equal(r.status, 1);
  assert.match(r.stdout, /SIR a\.js:1 \(telegram-token\)/);
  assert.match(r.stdout, /HOLAT\.md yangilanmagan/);
  assert.match(r.stdout, /harness v1 \(staged\): buzildi$/m);
  assert.ok(!r.stdout.includes(TG), 'sir niqoblanmagan');

  fs.writeFileSync(path.join(d, 'a.js'), 'const t = 1;\n');
  g('add', 'a.js', 'HOLAT.md');
  r = cli(d, '--staged');
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /harness v1 \(staged\): to'g'ri/);
  assert.equal(cli(d, '--faqat-hujjat').status, 1);

  g('reset', '-q');
  fs.writeFileSync(path.join(d, '.env'), 'X=1\n');
  g('add', '-f', '.env');
  assert.match(cli(d, '--staged').stdout, /sirli fayl/);
  g('reset', '-q');
  g('add', 'HOLAT.md', 'CLAUDE.md');
  assert.equal(cli(d, '--faqat-hujjat').status, 0);
  assert.equal(cli(d, '--nomalum').status, 1);
});

test('harness CLI: --commit-msg, tez rejim qatori, --hammasi, --tarix, --tarix-sir', () => {
  const { d, g } = repo();
  const msg = path.join(d, 'msg.txt');
  fs.writeFileSync(msg, "F1 · Faza-1: struktura tekshirildi, runtime tasdiqlanmagan — x\n\nO'zgardi: a\nTekshirildi: t → ok\nTekshirilmadi: —\n");
  assert.equal(cli(d, '--commit-msg', msg).status, 0);
  const tez = spawnSync(process.execPath, [HARNESS, '--commit-msg', msg], { cwd: d, env: { ...tozaEnv(), HARNESS_TEZ: '1' }, encoding: 'utf8' });
  assert.equal(tez.status, 0);
  assert.match(fs.readFileSync(msg, 'utf8'), /Tekshirilmadi: verify:tez — tez rejim/);
  fs.writeFileSync(msg, 'yorliqsiz\n');
  assert.equal(cli(d, '--commit-msg', msg).status, 1);
  assert.equal(cli(d, '--commit-msg').status, 1);

  let r = cli(d, '--hammasi');
  assert.equal(r.status, 0, r.stdout);
  fs.writeFileSync(path.join(d, 'b.js'), `x = '${TG}'\n`);
  r = cli(d, '--hammasi');
  assert.equal(r.status, 1);
  fs.rmSync(path.join(d, 'b.js'));
  fs.writeFileSync(path.join(d, '.gitignore'), '');
  fs.writeFileSync(path.join(d, '.env'), 'X=1\n');
  assert.match(cli(d, '--hammasi').stdout, /\.env git tomonidan/);

  fs.writeFileSync(path.join(d, '.gitignore'), '.env\n');
  g('add', 'HOLAT.md', 'CLAUDE.md', '.gitignore');
  g('commit', '-q', '--no-verify', '-m', 'yorliqsiz commit'); // harness:sir-emas — sinov repo'sida ataylab
  fs.writeFileSync(path.join(d, 'c.js'), `t='${TG}'\n`);
  g('add', 'c.js');
  g('commit', '-q', '-m', "F2 · Faza-1: x\n\nO'zgardi: c\nTekshirildi: a → b\nTekshirilmadi: verify:tez — tez rejim");
  r = cli(d, '--tarix');
  assert.equal(r.status, 0);
  assert.match(r.stdout, /yorliqsiz commit/);
  assert.match(r.stdout, /tez rejim/);
  r = cli(d, '--tarix-sir');
  assert.equal(r.status, 1);
  assert.match(r.stdout, /c\.js \(telegram-token\)/);
});

test('himoya CLI: kod 2 va sababi; noto\'g\'ri JSON — to\'xtatadi; --sessiya', () => {
  const yur = (kirish, ...a) => spawnSync(process.execPath, [HIMOYA, ...a], { input: kirish, encoding: 'utf8' });
  let r = yur(JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'git push' } }), '--push');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /PUSH QULFI/);
  r = yur(JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'git commit --no-verify' } }));
  assert.equal(r.status, 2);
  assert.equal(yur(JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'git status' } })).status, 0);
  assert.equal(yur('json emas').status, 2);
  assert.equal(yur('{}', '--sessiya').status, 0);
});

test('pre-commit va commit-msg hooklari haqiqiy commitni to\'xtatadi', () => {
  const { d, g } = repo();
  fs.mkdirSync(path.join(d, 'scripts'));
  fs.copyFileSync(HARNESS, path.join(d, 'scripts', 'harness.mjs'));
  fs.cpSync(path.join(ILDIZ, '.githooks'), path.join(d, '.githooks'), { recursive: true });
  fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ scripts: { 'verify:tez': 'node -e "process.exit(0)"' } }));
  g('config', 'core.hooksPath', '.githooks');
  const commit = (m) => spawnSync('git', ['commit', '-q', '-m', m], { cwd: d, env: tozaEnv(), encoding: 'utf8' });
  const yaxshi = "F0 · Faza-1: struktura tekshirildi, runtime tasdiqlanmagan — x\n\nO'zgardi: a\nTekshirildi: t → ok\nTekshirilmadi: —";

  fs.writeFileSync(path.join(d, 'a.js'), `t='${TG}'\n`);
  g('add', 'a.js', 'HOLAT.md', 'package.json', 'scripts/harness.mjs');
  let r = commit(yaxshi);
  assert.notEqual(r.status, 0, 'sirli commit o\'tib ketdi');

  fs.writeFileSync(path.join(d, 'a.js'), 't=1\n');
  g('add', 'a.js');
  r = commit('yorliqsiz');
  assert.notEqual(r.status, 0, 'yorliqsiz commit o\'tib ketdi');

  fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ scripts: { 'verify:tez': 'node -e "process.exit(3)"' } }));
  g('add', 'package.json');
  r = commit(yaxshi);
  assert.notEqual(r.status, 0, 'verify:tez qizil bo\'lsa ham commit o\'tib ketdi');

  fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ scripts: { 'verify:tez': 'node -e "process.exit(0)"' } }));
  g('add', 'package.json');
  r = commit(yaxshi);
  assert.equal(r.status, 0, r.stderr + r.stdout);
});
