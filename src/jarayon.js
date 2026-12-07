// Tashqi dasturni ishga tushirish (gallery-dl, ffmpeg, claude) — vaqt chegarasi bilan.
import { spawn } from 'node:child_process';

/**
 * @returns {Promise<{kod: number|null, stdout: string, stderr: string, vaqtTugadi: boolean}>}
 */
export function ishgaTushir(dastur, argumentlar, { cwd, env, vaqt = 300_000, kirish } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(dastur, argumentlar, { cwd, env: env || process.env, windowsHide: true });
    let stdout = '';
    let stderr = '';
    let vaqtTugadi = false;
    const taymer = setTimeout(() => {
      vaqtTugadi = true;
      p.kill('SIGKILL');
    }, vaqt);
    p.stdout.setEncoding('utf8').on('data', (d) => (stdout += d));
    p.stderr.setEncoding('utf8').on('data', (d) => (stderr += d));
    p.on('error', (e) => {
      clearTimeout(taymer);
      reject(new Error(`${dastur} ishga tushmadi: ${e.message}`));
    });
    p.on('close', (kod) => {
      clearTimeout(taymer);
      resolve({ kod, stdout, stderr, vaqtTugadi });
    });
    if (kirish !== undefined) p.stdin.end(kirish);
    else p.stdin.end();
  });
}
