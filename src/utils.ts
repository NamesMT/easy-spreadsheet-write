import type { ColInfo, ESWColumn, ESWContentType, ESWDefaultContentType, ESWJsonSheet, ESWOptions, WorkSheet } from './types'
import { utils } from '@e965/xlsx'
import { objectGet } from '@namesmt/utils'

export { browserDownloadFile } from '@namesmt/utils'

export function defineJsonSheet<ContentType extends ESWDefaultContentType = ESWDefaultContentType>(jsonSheet: ESWJsonSheet<ContentType>): ESWJsonSheet<ContentType> {
  return jsonSheet
}

export const getRowPathValue = <ContentType = ESWDefaultContentType>(row: ContentType, path: string): any => objectGet(row, path) ?? ''

export function getJsonSheetRow<ContentType extends ESWContentType = ESWDefaultContentType>(row: ContentType, columns: ESWColumn<ContentType>[]): Record<string, any> {
  return Object.fromEntries(columns.map((column) => {
    const value = extractColumnValue(column)
    return [extractColumnLabel(column), typeof value === 'function' ? value(row) : getRowPathValue(row, value)]
  }))
}

export function applyColumnFormat(worksheet: WorkSheet, columnIds: string[], columnFormats: Array<string | null>): void {
  if (!worksheet['!ref'])
    return

  const formats = new Map<number, string>()
  columnIds.forEach((id, index) => {
    const format = columnFormats[index]
    if (format)
      formats.set(utils.decode_col(id), format)
  })
  if (!formats.size)
    return

  // Visit populated cells only. A sparse sheet can span a million rows.
  const { s, e } = utils.decode_range(worksheet['!ref'])
  for (const ref of Object.keys(worksheet)) {
    if (!/^[A-Z]+\d+$/.test(ref))
      continue
    const { r, c } = utils.decode_cell(ref)
    if (r <= s.r || r > e.r || c < s.c || c > e.c)
      continue
    const format = formats.get(c)
    const cell = worksheet[ref]
    if (!format || !cell)
      continue
    if (format === 'hyperlink') {
      cell.l = { Target: cell.v }
    }
    else {
      cell.z = format
      // SheetJS uses cached text in CSV exports until it is invalidated.
      delete cell.w
    }
  }
}

export function getWorksheetColumnIds(worksheet: WorkSheet): string[] {
  if (!worksheet['!ref'])
    return []
  const columnRange = utils.decode_range(worksheet['!ref'])

  // Column letters present in the workbook, e.g. A, B, C
  const columnIds: string[] = []
  for (let C = columnRange.s.c; C <= columnRange.e.c; C++) {
    const address = utils.encode_col(C)
    columnIds.push(address)
  }

  return columnIds
}

export function getValueCellLength(object: unknown): number {
  if (typeof object === 'string') {
    return Math.max(...object.split('\n').map(string => string.length))
  }
  if (typeof object === 'number') {
    return object.toString().length
  }
  if (typeof object === 'boolean') {
    return object ? 'true'.length : 'false'.length
  }
  if (object instanceof Date) {
    return object.toString().length
  }
  return 0
}

export function getWorksheetColumnWidths(worksheet: WorkSheet, extraLength: number = 1): NonNullable<ColInfo['width']>[] {
  if (!worksheet['!ref'])
    return []

  const { s, e } = utils.decode_range(worksheet['!ref'])
  const widths = Array.from({ length: e.c - s.c + 1 }, () => 0)
  for (const key of Object.keys(worksheet)) {
    if (!/^[A-Z]+\d+$/.test(key))
      continue
    const { c, r } = utils.decode_cell(key)
    if (c < s.c || c > e.c || r < s.r || r > e.r)
      continue
    const cell = worksheet[key]
    const formatLength = typeof cell.z === 'string' ? cell.z.length : 0
    widths[c - s.c] = Math.max(widths[c - s.c], getValueCellLength(cell.v), formatLength)
  }
  return widths.map(width => width + extraLength)
}

export function jsonSheetToWorkSheet<ContentType extends ESWContentType = ESWDefaultContentType>(jsonSheet: ESWJsonSheet<ContentType>, options: Pick<ESWOptions, 'cellPadding' | 'RTL'>): WorkSheet {
  // Positional keys keep duplicate and numeric labels in their declared slots.
  const labels = jsonSheet.columns.map(extractColumnLabel)
  const values = jsonSheet.columns.map(extractColumnValue)
  const rows = jsonSheet.content.map(row => values.map(value =>
    typeof value === 'function' ? value(row) : getRowPathValue(row, value),
  ))
  const worksheet = utils.json_to_sheet([labels, ...rows], { skipHeader: true })
  const worksheetColumnIds = getWorksheetColumnIds(worksheet)

  const worksheetColumnFormats = jsonSheet.columns.map(col => extractColumnFormat(col) ?? null)
  applyColumnFormat(worksheet, worksheetColumnIds, worksheetColumnFormats)

  worksheet['!cols'] = getWorksheetColumnWidths(worksheet, options.cellPadding)
    .map(width => ({ width }))

  return worksheet
}

export function extractColumnLabel(column: ESWColumn<any>): string {
  if (Array.isArray(column))
    return column[0]

  if (typeof column === 'object' && 'label' in column)
    return column.label

  throw new Error('Invalid column format')
}

export function extractColumnValue(column: ESWColumn<any>): string | ((row: any) => any) {
  if (Array.isArray(column))
    return column[1]

  if (typeof column === 'object' && 'value' in column)
    return column.value

  throw new Error('Invalid column format')
}

export function extractColumnFormat(column: ESWColumn<any>): string | null {
  if (Array.isArray(column))
    return null

  return column.format ?? null
}
