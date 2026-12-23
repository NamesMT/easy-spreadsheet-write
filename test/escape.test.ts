import { constructWorkbook, write } from '#src/index.js'
import { expect, it } from 'vitest'

const values = ['=1+1', '+84 90', '-5', '@SUM(A1)', '\t=1', '\r=1', '＝1', 'a\r=1', 'safe', '', -5]
const workbook = constructWorkbook([{ content: values.map(v => ({ v })), columns: [['=Label', 'v']] }])

it('leaves text formats unchanged by default', () => {
  expect(write(workbook, { bookType: 'csv', type: 'string' })).toContain('\n=1+1\n')
})

it('quotes and prefixes formula-like text in CSV and TXT on request', () => {
  const expected = [
    '"\'=Label"',
    '"\'=1+1"',
    '"\'+84 90"',
    '"\'-5"',
    '"\'@SUM(A1)"',
    '"\'\t=1"',
    '"\'\r=1"',
    '"\'＝1"',
    '"a\r=1"',
    '"safe"',
    '',
    '"-5"',
  ].join('\n')
  expect(write(workbook, { bookType: 'csv', type: 'string', escapeFormulae: true })).toBe(expected)
  expect(write(workbook, { bookType: 'txt', type: 'string', escapeFormulae: true })).toBe(expected)
})

it('does not change other formats or the workbook', () => {
  const before = structuredClone(workbook)
  write(workbook, { bookType: 'csv', escapeFormulae: true })
  expect(workbook).toEqual(before)
  expect(write(workbook, { bookType: 'xlsx', escapeFormulae: true })).toEqual(write(workbook, { bookType: 'xlsx' }))
})
