import { applyColumnFormat, constructWorkbook, getJsonSheetRow, getWorksheetColumnWidths, write } from '#src/index.js'
import { read, utils } from '@e965/xlsx'
import { expect, it } from 'vitest'

it('round-trips repeated and integer-like labels in the declared order', () => {
  const book = constructWorkbook([{
    content: [{ left: 7, right: 0.5 }],
    columns: [
      ['10', 'left'],
      ['2', 'right'],
      ['Amount', row => row.left],
      { label: 'Amount', value: 'right', format: '0%' },
      ['__proto__', 'left'],
    ],
  }])
  const file = write(book, { bookType: 'xlsx', type: 'buffer' })
  const sheet = read(file, { cellNF: true }).Sheets['Sheet 1']
  expect(utils.sheet_to_json(sheet, { header: 1 })).toEqual([
    ['10', '2', 'Amount', 'Amount', '__proto__'],
    [7, 0.5, 7, 0.5, 7],
  ])
  expect(sheet.D2.z).toBe('0%')
  expect(sheet.C2.z).not.toBe('0%')
})

it('writes only the header row when content is empty', () => {
  const book = constructWorkbook([{ columns: [['ID', 'id'], ['Name', 'name']], content: [] }])
  const sheet = book.Sheets['Sheet 1']
  expect(sheet['!ref']).toBe('A1:B1')
  expect(sheet.A2).toBeUndefined()
  expect(sheet.B1.v).toBe('Name')
})

it('sizes sparse columns relative to the first column across Z and AA', () => {
  const sheet = utils.aoa_to_sheet([])
  utils.sheet_add_aoa(sheet, [['a\nbbbb', undefined, false]], { origin: 'Y3' })
  sheet['!ref'] = 'Y3:AA3'
  sheet.Y3.z = '000000'
  expect(getWorksheetColumnWidths(sheet, 2)).toEqual([8, 2, 7])
  expect(getWorksheetColumnWidths({})).toEqual([])
})

it('keeps special labels as own properties on row objects', () => {
  const row = getJsonSheetRow({ value: 4 }, [['__proto__', 'value']])
  expect(Object.entries(row)).toEqual([['__proto__', 4]])
})

it('refreshes cached display text when formatting sparse columns', () => {
  const sheet = utils.aoa_to_sheet([['Rate', 'Other'], [0.5, 2]])
  sheet['!ref'] = 'A1:B10000'
  sheet.A2.w = '0.5'
  applyColumnFormat(sheet, ['A'], ['0%'])
  expect(utils.sheet_to_csv(sheet, { blankrows: false }).trim()).toBe('Rate,Other\n50%,2')
  expect(sheet.A1.z).toBeUndefined()
  expect(sheet.A9999).toBeUndefined()
})

it('fits the displayed text of dates and formatted numbers', () => {
  const book = constructWorkbook([{
    content: [{ date: new Date(2026, 0, 2), total: 12345678 }, { date: new Date(2026, 8, 30), total: 1234567.25 }],
    columns: [
      ['D', 'date'],
      { label: 'T', value: 'total', format: '$#,##0.00' },
      { label: 'L', value: 'date', format: 'dddd, mmmm d, yyyy' },
      { label: 'O', value: row => -row.total, format: '0.## "kg"' },
      { label: 'Bad', value: 'total', format: 'QQQ' },
    ],
  }], { cellPadding: 0 })
  // Excel shows the default date in the reader's locale, up to 10 characters.
  expect(book.Sheets['Sheet 1']['!cols']?.map(col => col.width)).toEqual([
    '01/02/2026'.length,
    '$12,345,678.00'.length,
    'Wednesday, September 30, 2026'.length,
    '-12345678.12 kg'.length,
    '1234567.25'.length,
  ])
})

it('keeps widths within the 255 characters Excel allows', () => {
  const book = constructWorkbook([{ content: [{ a: 'x'.repeat(400) }], columns: [['A', 'a']] }])
  expect(book.Sheets['Sheet 1']['!cols']).toEqual([{ width: 255 }])
})
