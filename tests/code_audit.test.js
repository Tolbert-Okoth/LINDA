import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

test('Code Audit - Zero hardcoded medical numeric literals in /src/logic/*.js', () => {
  const logicDir = path.resolve(__dirname, '../src/logic');
  const files = fs.readdirSync(logicDir).filter(f => f.endsWith('.js'));

  assert.ok(files.length > 0, 'Must audit at least 1 logic file');

  // Medical numbers that must NEVER be hardcoded directly into logic code
  // (must come from imci_thresholds.json)
  const forbiddenMedicalNumbers = [
    10, 14, 20, 24, 40, 50, 59, 60, 100, 200
  ];

  for (const file of files) {
    const filePath = path.join(logicDir, file);
    const content = fs.readFileSync(filePath, 'utf8');

    // Strip comments to only audit actual executable code
    const codeOnly = content
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*/g, '');

    for (const num of forbiddenMedicalNumbers) {
      // Look for standalone numeric literal in executable code
      const regex = new RegExp(`(?<![a-zA-Z0-9_])${num}(?![a-zA-Z0-9_])`, 'g');
      const matches = codeOnly.match(regex);

      assert.equal(
        matches,
        null,
        `Hardcoded medical numeric literal ${num} found in executable code of ${file}! All numbers must be loaded from imci_thresholds.json.`
      );
    }
  }
});
