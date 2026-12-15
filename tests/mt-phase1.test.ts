import test from 'node:test';
import assert from 'node:assert/strict';
import { computeCompetitionRanks, scoreMtAttempt } from '../src/lib/mt/scoring.ts';
import { csvSafeCell, validateAndParseQuestionsCsv } from '../src/lib/mt/csv.ts';

test('scoreMtAttempt: all correct, all wrong, mixed, none answered', () => {
  const qs = [
    { id: 'q1', status: 'active' as const, correctOption: 'a' as const },
    { id: 'q2', status: 'active' as const, correctOption: 'b' as const },
    { id: 'q3', status: 'active' as const, correctOption: 'c' as const },
    { id: 'q4', status: 'active' as const, correctOption: 'd' as const },
  ];

  // All correct (+1 / -0.25)
  const allCorrect = scoreMtAttempt(
    qs,
    { q1: { o: 'a' }, q2: { o: 'b' }, q3: { o: 'c' }, q4: { o: 'd' } },
    1,
    0.25
  );
  assert.equal(allCorrect.score, 4);
  assert.equal(allCorrect.correct, 4);
  assert.equal(allCorrect.accuracy, 100);

  // All wrong
  const allWrong = scoreMtAttempt(
    qs,
    { q1: { o: 'b' }, q2: { o: 'a' }, q3: { o: 'a' }, q4: { o: 'a' } },
    1,
    0.25
  );
  assert.equal(allWrong.score, -1);
  assert.equal(allWrong.wrong, 4);
  assert.equal(allWrong.accuracy, 0);

  // Mixed: 2 right, 1 wrong, 1 blank (+1 / -0.25 -> 1.75)
  const mixed = scoreMtAttempt(qs, { q1: { o: 'a' }, q2: { o: 'b' }, q3: { o: 'a' } }, 1, 0.25);
  assert.equal(mixed.score, 1.75);
  assert.equal(mixed.unattempted, 1);

  // None answered
  const none = scoreMtAttempt(qs, {}, 1, 0.25);
  assert.equal(none.score, 0);
  assert.equal(none.unattempted, 4);
  assert.equal(none.accuracy, 0);
});

test('scoreMtAttempt: bonus, dropped, zero negative, +4 / -1 scheme', () => {
  const qs = [
    { id: 'q1', status: 'active' as const, correctOption: 'a' as const },
    { id: 'q2', status: 'bonus' as const, correctOption: 'b' as const },
    { id: 'q3', status: 'dropped' as const, correctOption: 'c' as const },
    { id: 'q4', status: 'active' as const, correctOption: 'd' as const },
  ];

  // q1 right (+4), q2 bonus (+4 even unattempted), q3 dropped (ignored), q4 wrong (-1) -> 7 / 12
  const res = scoreMtAttempt(qs, { q1: { o: 'a' }, q3: { o: 'c' }, q4: { o: 'a' } }, 4, 1);
  assert.equal(res.score, 7);
  assert.equal(res.maxMarks, 12);
  assert.equal(res.correct, 2);
  assert.equal(res.wrong, 1);

  // Negative marks 0
  const noNeg = scoreMtAttempt(qs, { q4: { o: 'a' } }, 1, 0);
  assert.equal(noNeg.score, 1); // bonus q2 gives +1, wrong q4 gives 0
});

test('computeCompetitionRanks: 190, 190, 185 gives ranks 1, 1, 3', () => {
  const ranked = computeCompetitionRanks([
    { name: 'C', score: 185 },
    { name: 'A', score: 190 },
    { name: 'B', score: 190 },
  ]);
  assert.deepEqual(
    ranked.map((r) => r.rank),
    [1, 1, 3]
  );
});

test('CSV validation and formula injection sanitization', () => {
  const csv = [
    'question_text,option_a,option_b,option_c,option_d,correct_option,explanation,subject,image_url',
    '"Q1 text","A1","B1","C1","D1",B,"Exp",Anatomy,',
    '"Q2 bad","","","","",Z,"",Physiology,',
  ].join('\n');

  const res = validateAndParseQuestionsCsv(csv);
  assert.equal(res.totalRows, 2);
  assert.equal(res.validCount, 1);
  assert.ok(res.errors.length >= 1);
  assert.equal(csvSafeCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
  assert.equal(csvSafeCell('Normal'), '"Normal"');
});
