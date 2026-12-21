import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isApiUrl } from '../app/utils/apiUrl.ts'

const base = 'https://api.example.com'

test('relative targets are API calls', () => {
  assert.equal(isApiUrl('/login', base), true)
  assert.equal(isApiUrl('admin/employees', base), true)
})

test('same origin absolute URLs are API calls', () => {
  assert.equal(isApiUrl('https://api.example.com/x', base), true)
  assert.equal(isApiUrl('https://api.example.com', base), true)
})

test('look-alike and other origins are not', () => {
  assert.equal(isApiUrl('https://api.example.com.evil.net/x', base), false)
  assert.equal(isApiUrl('https://evil.net/x', base), false)
  assert.equal(isApiUrl('//evil.net/x', base), false)
  assert.equal(isApiUrl('http://api.example.com/x', base), false)
  assert.equal(isApiUrl('https://api.example.com:8443/x', base), false)
  assert.equal(isApiUrl('data:text/plain,x', base), false)
})

test('base path is matched at a boundary', () => {
  const b = 'http://localhost:8000/api'
  assert.equal(isApiUrl('http://localhost:8000/api/me', b), true)
  assert.equal(isApiUrl('http://localhost:8000/api', b), true)
  assert.equal(isApiUrl('http://localhost:8000/apix/me', b), false)
  assert.equal(isApiUrl('http://localhost:8000/other', b), false)
})

test('a URL object is read by its href, not as "undefined"', () => {
  // How api.ts turns a request into a string (URL has no .url, so String() is used).
  const target = (request) => typeof request === 'string' ? request : request?.url ?? String(request)

  assert.equal(isApiUrl(target(new URL('https://evil.net/x')), base), false)
  assert.equal(isApiUrl(target(new URL('https://api.example.com/x')), base), true)
  // The old reading gave "undefined", which looks relative and so counts as our API.
  assert.equal(isApiUrl(String(undefined), base), true)
})
