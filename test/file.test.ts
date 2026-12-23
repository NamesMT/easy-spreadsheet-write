import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { constructWorkbook, write, writeFile } from '#src/index.js'
import { read } from '@e965/xlsx'
import { expect, it } from 'vitest'

it.each([
  ['report', 'report.xlsx', 'xlsx'],
  ['.hidden', '.hidden.ods', 'ods'],
  ['report.final.ods', 'report.final.ods', 'ods'],
  ['data.tsv', 'data.tsv', 'csv'],
  ['Report v1.2', 'Report v1.2.xlsx', 'xlsx'],
  ['Q1 vs. Q2', 'Q1 vs. Q2.xlsx', undefined],
  ['sales.2026-12-24', 'sales.2026-12-24.xlsx', undefined],
  ['Acme Inc.', 'Acme Inc..xlsx', undefined],
] as const)('saves %s in a dotted directory using the Node ESM entry', (name, expected, bookType) => {
  const directory = mkdtempSync(join(tmpdir(), 'sales.'))
  try {
    const workbook = constructWorkbook([{ content: [{ total: 42 }], columns: [['Total', 'total']] }])
    writeFile(workbook, { fileName: join(directory, name), ...(bookType && { bookType }) })
    expect(readdirSync(directory)).toEqual([expected])
    const file = read(readFileSync(join(directory, expected)))
    expect(file.Sheets[file.SheetNames[0]!].A2.v).toBe(42)
  }
  finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

it('takes the format from a known file extension unless bookType is set', () => {
  const workbook = constructWorkbook([{ content: [{ total: 42 }], columns: [['Total', 'total']] }])
  const start = (options: Parameters<typeof write>[1]) => write(workbook, options).subarray(0, 4).toString('latin1')
  const zip = 'PK\x03\x04'

  expect(write(workbook, { fileName: 'report.CSV' }).toString()).toBe('\uFEFFTotal\n42')
  expect(read(write(workbook, { fileName: 'report.ods' })).bookType).toBe('ods')
  expect(start({ fileName: 'report.xls' })).toBe('\xD0\xCF\x11\xE0')
  expect(start({ fileName: 'report.csv', bookType: 'xlsx' })).toBe(zip)
  expect(start({ fileName: 'report.dat' })).toBe(zip)
  expect(start({ fileName: 'report.numbers' })).toBe(zip)

  const directory = mkdtempSync(join(tmpdir(), 'sales.'))
  try {
    writeFile(workbook, { fileName: join(directory, 'report.csv') })
    expect(readFileSync(join(directory, 'report.csv'), 'utf8')).toBe('\uFEFFTotal\n42')
  }
  finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

it('accepts one options object without sheet settings in every function', () => {
  const options = { fileName: 'report', bookType: 'csv' } as const
  const named = { fileName: 'report.csv' }
  const sheets = [{ content: [{ total: 42 }], columns: [['Total', 'total']] as [string, string][] }]
  expect(write(constructWorkbook(sheets, options), options).toString()).toBe('\uFEFFTotal\n42')
  expect(write(constructWorkbook(sheets, named), named).toString()).toBe('\uFEFFTotal\n42')
})
