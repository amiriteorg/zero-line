// Command-line helpers: zlib for PNG and PDF, and file output.
import { deflateSync, inflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const deflate = async (bytes) => new Uint8Array(deflateSync(bytes, { level: 9 }));
export const inflate = async (bytes) => new Uint8Array(inflateSync(bytes));

export function save(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
  return path;
}

/** A tiny check runner for proofs: prints each check, exits 1 when one fails. */
export function checker(title) {
  let failed = 0, passed = 0;
  console.log(`\n== ${title}`);
  return {
    check(ok, what, detail = '') {
      if (ok) { passed++; console.log(`  ok    ${what}${detail ? ` (${detail})` : ''}`); }
      else { failed++; console.log(`  FAIL  ${what}${detail ? ` (${detail})` : ''}`); }
      return ok;
    },
    done() {
      console.log(`  ${passed} passed, ${failed} failed`);
      if (failed) process.exitCode = 1;
      return failed === 0;
    },
  };
}
