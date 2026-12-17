import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('paper endpoint never selects correct_option, explanation, or mt_question_keys', () => {
  const paperPath = path.resolve(
    process.cwd(),
    'src/app/api/mt/attempts/[id]/paper/route.ts'
  );
  const src = fs.readFileSync(paperPath, 'utf8');
  assert.equal(src.includes('mt_question_keys'), false, 'Must not query mt_question_keys');
  assert.equal(src.includes('correct_option'), false, 'Must not expose correct_option');
  assert.equal(src.includes('explanation'), false, 'Must not expose explanation');
  assert.ok(src.includes(".select('id, subject, body, image_url, options, status')"));
});

test('result endpoint enforces reviewUnlocked rule before returning keys', () => {
  const resultPath = path.resolve(
    process.cwd(),
    'src/app/api/mt/attempts/[id]/result/route.ts'
  );
  const src = fs.readFileSync(resultPath, 'utf8');
  assert.ok(src.includes('reviewUnlocked'));
  assert.ok(src.includes("test.answers_release === 'after_submit'"));
  assert.ok(src.includes('if (reviewUnlocked && orderIds.length > 0)'));
});
