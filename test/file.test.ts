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
] as const)('saves %s in a dotted directory using the Node ESM entry', (name, expected, bookType) => {
  const directory = mkdtempSync(join(tmpdir(), 'sales.'))
  try {
    const workbook = constructWorkbook([{ content: [{ total: 42 }], columns: [['Total', 'total']] }])
    writeFile(workbook, { fileName: join(directory, name), bookType })
    expect(readdirSync(directory)).toEqual([expected])
    const file = read(readFileSync(join(directory, expected)))
    expect(file.Sheets['Sheet 1'].A2.v).toBe(42)
  }
  finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

it('accepts one options object without sheet settings in every function', () => {
  const options = { fileName: 'report', bookType: 'csv' } as const
  const sheets = [{ content: [{ total: 42 }], columns: [['Total', 'total']] as [string, string][] }]
  expect(write(constructWorkbook(sheets, options), options).toString()).toBe('\uFEFFTotal\n42')
})
