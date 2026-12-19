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
