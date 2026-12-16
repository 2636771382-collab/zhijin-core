import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  exactArithmetic, formatRatio, makeDepartmentConditionQuestion, makeVerifiedPracticeQuestion,
  makeMentalPractice, MENTAL_KINDS, verifyMathQuestion, summarizeArchiveAttempts, attemptTiming
} from '../index.js';

test('exact fractions, decimals, percentages and invalid expressions', () => {
  for (const [input, answer] of [['0.1+0.2','3/10'], ['3!×25%','3/2'], ['(1/3+1/6)÷2','1/4']]) {
    assert.equal(formatRatio(exactArithmetic(input)), answer);
  }
  for (const input of ['1/0', '(2+3', '61!', 'abc']) assert.throws(() => exactArithmetic(input));
});

test('one changed premise changes the answer while choices stay fixed', () => {
  const full = makeDepartmentConditionQuestion(true);
  const open = makeDepartmentConditionQuestion(false);
  assert.deepEqual(full.options, open.options);
  assert.equal(full.stem.replace('，每岗至少一人', ''), open.stem);
  assert.deepEqual([full.answer, open.answer], ['A','B']);
  assert.deepEqual([full.mathCheck.exact, open.mathCheck.exact], ['84','108']);
});

test('a wrong key, conflicting explanation or duplicate correct option is rejected', () => {
  const q = makeDepartmentConditionQuestion(true);
  const wrong = verifyMathQuestion({...q, answer:'B'});
  assert.equal(wrong.status, 'rejected');
  assert.equal(wrong.correctLabel, 'A');
  assert.equal(verifyMathQuestion({...q, explanation:'故选B'}).status, 'rejected');
  assert.equal(verifyMathQuestion({...q, options:['84种','84种','36种','72种']}).status, 'rejected');
  assert.throws(() => { q.mathCheck.steps.push('invalid'); });
  assert.equal(verifyMathQuestion(q).status,'verified');
});

test('unsupported questions do not receive a pass', () => {
  const q = makeDepartmentConditionQuestion(true);
  assert.equal(verifyMathQuestion({...q,stem:'哪个岗位？'}).status, 'pending');
  assert.equal(verifyMathQuestion({...q,module:'言语理解'}), undefined);
  assert.throws(() => makeVerifiedPracticeQuestion('missing', 1), RangeError);
  assert.throws(() => makeMentalPractice('missing', 1), RangeError);
});

const families = ['counting','quality','growth','geometry','work','arithmetic','probability'];
for (const kind of [...families, ...MENTAL_KINDS]) {
  test(kind + ' · 100 seeds, both original and deliberately wrong keys', () => {
    const generate = families.includes(kind) ? makeVerifiedPracticeQuestion : makeMentalPractice;
    for (let seed=0; seed<100; seed++) {
      const q = generate(kind, seed);
      assert.equal(q.mathCheck.status,'verified');
      assert.equal(new Set(q.options).size,4);
      const answer = q.answer === 'A' ? 'B' : 'A';
      assert.equal(verifyMathQuestion({...q, answer}).status, 'rejected', kind+' #'+seed);
    }
  });
}

test('closed-book evidence is stricter than a recorded correct answer', () => {
  const row = {outcome:'correct', response_origin:'genuine', evaluation_validity:'valid', aid_status:'closed_book'};
  const result = summarizeArchiveAttempts([row, {...row, aid_status:'hint'}, {outcome:'correct'},
    {...row, response_origin:'forced_guess'}, {outcome:'skipped'}, {outcome:'incorrect'}, {}]);
  assert.deepEqual(result, {correct:3, incorrect:1, skipped:1, unknown:1, excluded:1,
    assisted:1, answeredGraded:4, closedBookCorrect:1});
});

test('partial and missing timings cannot silently become full durations', () => {
  assert.deepEqual(attemptTiming({elapsedMs:9200,timingPartial:true}),
    {elapsedMs:null, partialMs:9200, timingMode:'unknown', timingPartial:true});
  assert.equal(attemptTiming({elapsedMs:0}).elapsedMs,null);
  assert.equal(attemptTiming({elapsedMs:100,timingMode:'off'}).elapsedMs,null);
});
