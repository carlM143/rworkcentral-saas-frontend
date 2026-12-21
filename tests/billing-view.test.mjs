import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dueBanner, usage } from '../app/utils/billingView.ts'

test('dueBanner is null without a date or more than 7 days away', () => {
  assert.equal(dueBanner(null, '2026-12-21', 3999), null)
  assert.equal(dueBanner('2026-12-29', '2026-12-21', 3999), null) // 8 days
})

test('dueBanner is info from 7 days before', () => {
  const b = dueBanner('2026-12-28', '2026-12-21', 3999) // 7 days
  assert.equal(b?.tone, 'info')
  assert.match(b.text, /3,999/)
})

test('dueBanner is warn on the due day', () => {
  const b = dueBanner('2026-12-21', '2026-12-21', 3999)
  assert.equal(b?.tone, 'warn')
})

test('dueBanner works without an amount', () => {
  assert.equal(dueBanner('2026-12-23', '2026-12-21', null)?.tone, 'info')
})

test('usage computes percent and limit', () => {
  assert.deepEqual(usage(19, 100), { label: '19 of 100', pct: 19, atLimit: false })
  assert.equal(usage(100, 100).atLimit, true)
  assert.equal(usage(100, 100).pct, 100)
})

test('usage with limit 0 is unlimited', () => {
  assert.deepEqual(usage(5, 0), { label: 'Unlimited', pct: 0, atLimit: false })
})
