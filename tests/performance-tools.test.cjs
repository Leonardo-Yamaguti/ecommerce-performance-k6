const { test } = require('node:test');
const assert = require('node:assert/strict');
const { classify, percentile } = require('../scripts/analyze.cjs');

test('SLO violado só é reconhecido com exit code 99 e thresholds de SLO', () => {
  assert.equal(classify(0, []), 'passed');
  assert.equal(classify(99, [{ metric: 'http_req_duration{endpoint:search}', rule: 'avg<=400' }]), 'slo_violated');
  assert.equal(classify(99, [{ metric: 'application_errors{endpoint:orders}', rule: 'rate<=0.01' }]), 'slo_violated');
  assert.equal(classify(1, [{ metric: 'http_req_duration{endpoint:search}' }]), 'test_failed');
  assert.equal(classify(99, [{ metric: 'invalid_requests' }]), 'test_failed');
  assert.equal(classify(99, [{ metric: 'dropped_iterations' }]), 'test_failed');
  assert.equal(classify(99, []), 'test_failed');
});

test('p95 usa interpolação e preserva unidade em milissegundos', () => {
  assert.equal(percentile([100, 200, 300, 400, 500], 0.95), 480);
  assert.equal(percentile([50], 0.95), 50);
});
