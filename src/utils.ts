import type { ColInfo, ESWColumn, ESWContentType, ESWDefaultContentType, ESWJsonSheet, ESWOptions, WorkSheet } from './types'
import { SSF, utils } from '@e965/xlsx'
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
      if (cell.v != null && cell.v !== '')
        cell.l = { Target: String(cell.v) }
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

/**
 * Upper bound for the displayed length of numbers from `min` to `max` in one format.
 * Formatting every cell would double the export time.
 */
function getFormattedLength(format: string, min: number, max: number): number {
  // A fraction covers optional decimals, as in `0.##`.
  const samples = [min, max, Math.trunc(min) - 0.123456789, Math.trunc(max) + 0.123456789]
  if (SSF.is_date(format)) {
    // Month and day names vary in length: use one full week of every month.
    for (let month = 0; month < 12; month++) {
      for (let day = 0; day < 7; day++)
        samples.push(46022.957 + month * 30.5 + day)
    }
  }
  // Readers replace this default date format with their locale's, such as 12/24/2026.
  let length = format === 'm/d/yy' ? 10 : 0
  for (const sample of samples) {
    try {
      length = Math.max(length, SSF.format(format, sample).length)
    }
    catch {
      // SheetJS also writes formats and dates it cannot display itself.
    }
  }
  return length
}

export function getWorksheetColumnWidths(worksheet: WorkSheet, extraLength: number = 1): NonNullable<ColInfo['width']>[] {
  if (!worksheet['!ref'])
    return []

  const { s, e } = utils.decode_range(worksheet['!ref'])
  const widths = Array.from({ length: e.c - s.c + 1 }, () => 0)
  const formattedRanges = widths.map(() => new Map<string, { min: number, max: number }>())
  for (const key of Object.keys(worksheet)) {
    if (!/^[A-Z]+\d+$/.test(key))
      continue
    const { c, r } = utils.decode_cell(key)
    if (c < s.c || c > e.c || r < s.r || r > e.r)
      continue
    const cell = worksheet[key]
    const formatLength = typeof cell.z === 'string' ? cell.z.length : 0
    widths[c - s.c] = Math.max(widths[c - s.c], getValueCellLength(cell.v), formatLength)
    if (formatLength && cell.z !== 'General' && Number.isFinite(cell.v)) {
      const range = formattedRanges[c - s.c].get(cell.z)
      if (!range)
        formattedRanges[c - s.c].set(cell.z, { min: cell.v, max: cell.v })
      else if (cell.v < range.min)
        range.min = cell.v
      else if (cell.v > range.max)
        range.max = cell.v
    }
  }
  formattedRanges.forEach((ranges, index) => {
    for (const [format, { min, max }] of ranges)
      widths[index] = Math.max(widths[index], getFormattedLength(format, min, max))
  })
  // Excel does not allow columns wider than 255 characters.
  return widths.map(width => Math.min(width + extraLength, 255))
}

/**
 * SheetJS uses any object as the cell itself and drops types it does not know.
 * Convert both to visible values, so row data cannot add formulas or vanish.
 */
function toCellValue(value: unknown, allowCellObject: boolean): unknown {
  if (typeof value === 'bigint') {
    // Excel keeps 15 significant digits. Longer integers are only exact as text.
    return value > -1_000_000_000_000_000n && value < 1_000_000_000_000_000n ? Number(value) : value.toString()
  }
  if (typeof value !== 'object' || value === null || value instanceof Date)
    return value
  if (allowCellObject && !Array.isArray(value) && ('t' in value || 'v' in value || 'f' in value))
    return value

  // Prefer a type's own text, such as URL, RegExp or Decimal.
  if (!Array.isArray(value) && typeof value.toString === 'function') {
    const text = String(value)
    if (!text.startsWith('[object '))
      return text
  }
  try {
    const data = value instanceof Map || value instanceof Set ? [...value] : value
    return JSON.stringify(data, (_key, item) => typeof item === 'bigint' ? item.toString() : item)
  }
  catch {
    // Circular structures have no JSON form.
    return '[object Object]'
  }
}

export function jsonSheetToWorkSheet<ContentType extends ESWContentType = ESWDefaultContentType>(jsonSheet: ESWJsonSheet<ContentType>, options: Pick<ESWOptions, 'cellPadding' | 'RTL'>): WorkSheet {
  // Positional keys keep duplicate and numeric labels in their declared slots.
  const labels = jsonSheet.columns.map(column => toCellValue(extractColumnLabel(column), false))
  const values = jsonSheet.columns.map(extractColumnValue)
  const rows = jsonSheet.content.map(row => values.map(value =>
    typeof value === 'function'
      ? toCellValue(value(row), true)
      : toCellValue(getRowPathValue(row, value), false),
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
