import type { ESWColumn } from '#src/index.js'
import { constructWorkbook, write } from '#src/index.js'
import { read } from '@e965/xlsx'
import { expect, it } from 'vitest'

function sheetOf(content: any[], columns: ESWColumn<any>[]) {
  const book = constructWorkbook([{ content, columns }])
  return read(write(book, { type: 'buffer' }), { cellNF: true }).Sheets['Sheet 1']
}

it('writes objects found through a path as text, never as a live cell', () => {
  const name = { t: 's', v: 'Invoice', f: 'HYPERLINK("http://evil.example","Invoice")', l: { Target: 'http://evil.example' } }
  const { A2 } = sheetOf([{ name }], [['Name', 'name']])
  expect(A2.f).toBeUndefined()
  expect(A2.l).toBeUndefined()
  expect(A2.v).toBe(JSON.stringify(name))
})

it('writes label objects as text, never as a live cell', () => {
  const { A1 } = sheetOf([{ a: 1 }], [[{ t: 's', v: 'A', f: '1+1' } as any, 'a']])
  expect(A1.f).toBeUndefined()
})

it('still accepts a SheetJS cell built by a value function', () => {
  const { A2 } = sheetOf([{ n: 2 }], [['Double', row => ({ t: 'n', v: row.n * 2, f: `${row.n}*2` })]])
  expect(A2).toMatchObject({ t: 'n', v: 4, f: '2*2' })
})

it.each([
  ['a small bigint', 42n, 42],
  // Excel keeps 15 significant digits, so longer IDs must be text.
  ['a 15-digit bigint', 999_999_999_999_999n, 999_999_999_999_999],
  ['a 16-digit bigint', 1_000_000_000_000_001n, '1000000000000001'],
  ['a negative 16-digit bigint', -1_000_000_000_000_001n, '-1000000000000001'],
  ['an array', ['a', 'b'], '["a","b"]'],
  ['a plain object', { a: { b: 1n } }, '{"a":{"b":"1"}}'],
  ['an object without a prototype', Object.assign(Object.create(null), { a: 1 }), '{"a":1}'],
  ['an object with a fake toString', { toString: 'x' }, '{"toString":"x"}'],
  ['an object with a throwing toString', { toString() { throw new Error('no text') } }, '[object Object]'],
  ['a regular expression', /a/g, '/a/g'],
  ['a URL', new URL('https://example.com/a'), 'https://example.com/a'],
  ['a Set', new Set([1, 2]), '[1,2]'],
  ['a Map', new Map([['a', 1]]), '[["a",1]]'],
])('exports %s from paths and functions', (_name, value, expected) => {
  const { A2, B2 } = sheetOf([{ value }], [['Path', 'value'], ['Function', row => row.value]])
  expect([A2?.v, B2?.v]).toEqual([expected, expected])
})

it('does not fail on circular values', () => {
  const value: Record<string, unknown> = {}
  value.self = value
  expect(sheetOf([{ value }], [['Value', 'value']]).A2.v).toBe('[object Object]')
})

it('keeps dates, numbers, booleans and empty values unchanged', () => {
  const date = new Date(2026, 11, 24)
  const book = constructWorkbook([{
    content: [{ date, n: 1.5, b: false, empty: null }],
    columns: [['Date', 'date'], ['N', 'n'], ['B', 'b'], ['Path', 'empty'], ['Function', row => row.empty]],
  }])
  const { A2, B2, C2, D2, E2 } = book.Sheets['Sheet 1']!
  expect([A2.v, B2.v, C2.v, D2.v]).toEqual([46380, 1.5, false, ''])
  expect(E2.v).toBeNull()
})

it('writes hyperlinks for non-string values and skips blank ones', () => {
  const rows = [{ url: 'https://example.com' }, { url: 5 }, { url: null }]
  const sheet = sheetOf(rows, [{ label: 'URL', value: 'url', format: 'hyperlink' }, { label: 'Fn', value: row => row.url, format: 'hyperlink' }])
  expect([sheet.A2.l.Target, sheet.A3.l.Target, sheet.B3.l.Target]).toEqual(['https://example.com', '5', '5'])
  expect([sheet.A4?.l, sheet.B4?.l]).toEqual([undefined, undefined])
})
