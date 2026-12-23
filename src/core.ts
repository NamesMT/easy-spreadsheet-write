import type { BookType, CellObject, WorkBook } from '@e965/xlsx'
import type { Buffer } from 'node:buffer'
import type { ESWContentType, ESWDefaultContentType, ESWJsonSheet, ESWOptions } from './types'
import { write as sWrite, writeFile as sWriteFile, utils } from '@e965/xlsx'
import { jsonSheetToWorkSheet } from './utils'

export function constructWorkbook<ContentType extends ESWContentType = ESWDefaultContentType>(jsonSheets: Array<ESWJsonSheet<ContentType>>, options: ESWOptions = {}): WorkBook {
  if (jsonSheets.length === 0)
    throw new Error('No sheets provided')

  const workbook = utils.book_new()
  jsonSheets.forEach((actualSheet, actualIndex) => {
    const worksheet = jsonSheetToWorkSheet(actualSheet, options)
    const worksheetName = actualSheet.sheet ?? `Sheet ${actualIndex + 1}`
    utils.book_append_sheet(workbook, worksheet, worksheetName)
  })

  const RTL = Boolean(options.RTL)
  workbook.Workbook ??= {}
  workbook.Workbook.Views ??= [{}]
  workbook.Workbook.Views.forEach((view) => {
    view.RTL = RTL
  })

  return workbook
}

export function write<O extends ESWOptions>(workbook: WorkBook, options?: O | undefined):
O['type'] extends 'buffer'
  ? (Uint8Array | Buffer)
  : O['type'] extends 'string' | 'base64' | 'binary'
    ? string
    : any {
  const resolvedOptions = resolveOptions(options)

  const data = sWrite(prepareWorkbook(workbook, resolvedOptions), resolvedOptions)

  return data
}

export function writeFile(workbook: WorkBook, options?: ESWOptions): void {
  const resolvedOptions = resolveOptions(options)

  // SheetJS ESM has no filesystem by default. Avoid changing its global
  // filesystem adapter or bundling a Node import into browser builds.
  // eslint-disable-next-line node/prefer-global/process
  const fs = 'document' in globalThis ? undefined : globalThis.process?.getBuiltinModule?.('fs')
  if (fs) {
    const data = sWrite(prepareWorkbook(workbook, resolvedOptions), { ...resolvedOptions, type: 'buffer' })
    fs.writeFileSync(resolvedOptions.fileName, data)
    return
  }

  return sWriteFile(prepareWorkbook(workbook, resolvedOptions), resolvedOptions.fileName, resolvedOptions)
}

// Spreadsheet apps run text such as `=1+1` when they open a plain text file.
const formulaStart = /^[=+\-@\t\r\n＝＋－＠]/

function prepareWorkbook(workbook: WorkBook, options: ESWOptions): WorkBook {
  if (!options.escapeFormulae || (options.bookType !== 'csv' && options.bookType !== 'txt'))
    return workbook

  const escapeCell = (cell: CellObject): CellObject => {
    if (cell?.t !== 's' || !formulaStart.test(String(cell.v)))
      return cell
    // Drop the cached text, which SheetJS would write instead of the value.
    const { w, ...rest } = cell
    return { ...rest, v: `'${cell.v}` }
  }
  // Copy, so the caller can still write the same workbook to other formats.
  const Sheets = Object.fromEntries(Object.entries(workbook.Sheets).map(([name, sheet]) => [
    name,
    Object.fromEntries(Object.entries(sheet).map(([key, value]) => {
      if (key === '!data')
        return [key, (value as CellObject[][]).map(row => row?.map(escapeCell))]
      return [key, key.startsWith('!') ? value : escapeCell(value)]
    })),
  ]))
  return { ...workbook, Sheets }
}

const extensionBookTypes: Record<string, BookType> = {
  xlsx: 'xlsx',
  xlsm: 'xlsm',
  xlsb: 'xlsb',
  xls: 'xls',
  xla: 'xla',
  xml: 'xlml',
  ods: 'ods',
  fods: 'fods',
  csv: 'csv',
  txt: 'txt',
  htm: 'html',
  html: 'html',
  slk: 'sylk',
  sylk: 'sylk',
  dif: 'dif',
  rtf: 'rtf',
  prn: 'prn',
  eth: 'eth',
  dbf: 'dbf',
  numbers: 'numbers',
}

// eslint-disable-next-line ts/explicit-function-return-type
function resolveOptions(options?: ESWOptions) {
  const fileName = options?.fileName ?? 'output'
  // In names like `Report v1.2` or `Q1 vs. Q2` the last dot does not start an extension.
  const extension = /[^/\\]\.([a-z]\w*)$/i.exec(fileName)?.[1]?.toLowerCase()
  const rO = {
    ...options,
    bookType: options?.bookType ?? extensionBookTypes[extension ?? ''] ?? 'xlsx',
    fileName,
    type: options?.type ?? 'buffer',
    compression: options?.compression ?? true,
    // An unquoted carriage return could start a new row, and so a formula.
    ...(options?.escapeFormulae && { forceQuotes: true }),
  } satisfies ESWOptions & { forceQuotes?: boolean }

  if (!extension)
    rO.fileName += `.${rO.bookType}`

  return rO
}
