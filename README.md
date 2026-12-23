<div align="center">

<h1>Easy Spreadsheet Write</h1>

<h3>Easy UX/DX for creating spreadsheet files!</h3>
<img src="./branding.svg" alt="Project's branding image" width="320"/>

</div>

# easy-spreadsheet-write ![TypeScript heart icon](https://img.shields.io/badge/♡-%23007ACC.svg?logo=typescript&logoColor=white)

[![npm version][npm-version-src]][npm-version-href]
[![npm downloads][npm-downloads-src]][npm-downloads-href]
[![Codecov][codecov-src]][codecov-href]
[![Bundlejs][bundlejs-src]][bundlejs-href]
[![TypeDoc][TypeDoc-src]][TypeDoc-href]

* [easy-spreadsheet-write ](#easy-spreadsheet-write-)
  * [Overview](#overview)
  * [Features](#features)
  * [Usage](#usage)
    * [Install package](#install-package)
    * [Import and use](#import-and-use)
    * [More details](#more-details)
  * [Notes](#notes)
    * [Sheets type inference constraining / limitation](#sheets-type-inference-constraining--limitation)
    * [Fork notice and credit](#fork-notice-and-credit)
  * [License](#license)

## Overview

**easy-spreadsheet-write**'s main goal is to help you easily create spreadsheet files, with modern DX and type safety.

This package currently wraps on top of [sheetjs](https://sheetjs.com/) to provide the functionalities.

## Features

+ 👌 TypeScript

## Usage

### Install package

```sh
# npm
npm install easy-spreadsheet-write

# bun
bun add easy-spreadsheet-write

# pnpm
pnpm install easy-spreadsheet-write
```

### Import and use

`writeFile` saves synchronously on Node.js 22.14+ and triggers a download in the browser. A known extension in `fileName`, such as `.csv` or `.ods`, selects the format unless you set `bookType`; without either you get `xlsx`. If the file name has no extension, the selected format is appended. Use `write` to get the bytes without saving a file.

Basic usage:
```ts
import { constructWorkbook, writeFile } from 'easy-spreadsheet-write'

writeFile(
  constructWorkbook([{
    content: [{ id: 1, regExp: /a/ }],
    columns: [
      ['ID', 'id'],
      ['RegExp string', e => e.regExp.toString()],
    ],
  }]),
  {
    fileName: `Some-Magic-RegExps`,
  },
)
```

A more detailed sample:
```ts
// ESM
import type { ESWOptions } from 'easy-spreadsheet-write'
import { browserDownloadFile, constructWorkbook, write, writeFile } from 'easy-spreadsheet-write'

const options = {
  fileName: 'MyODS', // extension will be added automatically if not provided
  cellPadding: 3, // In formats that support styling, this is the padding between the cell contents and the cell border.
  RTL: false, // Display the columns from right-to-left (defaults `false`)

  // ...sheetjsOptions, // Write options of sheetjs: https://docs.sheetjs.com/docs/api/write-options
  bookType: 'ods', // Defaults to 'xlsx'
} satisfies ESWOptions

const workbook = constructWorkbook(
  [
    {
      sheet: 'Sheet1',
      content: [
        { user: 'Luis', ghUsername: 'LuisEnMarroquin', likes: 99 },
      ],
      // The resolver function `row => ...` will automatically infer the type from `content`
      columns: [
        ['User name', 'user'], // Array syntax
        ['User name (lowercase)', row => row.user.toLowerCase()],
        { label: 'Likes count', value: 'likes' }, // Object syntax
        { label: 'GitHub URL', value: row => `https://github.com/${row.ghUsername}` },
      ],
    },
  ],
  options
)

// Similar to SheetJS's writeFile, this will write the file to disk / trigger a browser download
writeFile(workbook, options)

// There is a `browserDownloadFile` helper in case you need to defer the download:
const ssData = write(workbook, options)
// You'll have to construct a File object and provide the fileName with extension.
browserDownloadFile(new File([ssData], 'fileName.ext'))
```

### More details

You can check the [![TypeDoc][TypeDoc-src]][TypeDoc-href], or simply just hover around the functions and read the hint in your IDE.

## Notes

Workbook exports keep columns in declaration order, even when labels repeat or look like integers. Empty sheets with declared columns contain only a header row. The standalone `getJsonSheetRow` helper returns an object, so repeated labels there keep only their last value.

Arrays and plain objects are written as JSON, other objects through their `toString()`. A `bigint` becomes a number up to 15 digits, which is what Excel can hold, and text beyond that. To write a formula or another custom cell, return a [SheetJS cell object](https://docs.sheetjs.com/docs/csf/cell) from a column function, and never pass untrusted objects through one.

Text such as `=1+1` stays text in xlsx, but spreadsheet apps run it when they open a CSV file. Set `escapeFormulae: true` when you export untrusted data to `csv` or `txt`. It quotes every field and puts a `'` before text starting with `=`, `+`, `-` or `@`, so it also changes values such as `+84...`. Formula cells returned by column functions are not escaped.

### Sheets type inference constraining / limitation

If you use multiple sheets, or you want to constraint the type of the sheet, follow this example:
```ts
// Set `<any>` for constructWorkbook to allow different types for the sheets
const workbook = constructWorkbook<any>(
  [
    // Use `defineJsonSheet` to define the sheets
    defineJsonSheet({
      sheet: 'Sheet1',
      content: [
        { what: 'wut' },
      ],
      columns: [
        ['What', 'what'],
      ],
    }),
    // Constrain the type of the sheet to `string` content
    defineJsonSheet<string>({
      sheet: 'Sheet2',
      content: [
        '{"encoded":"sample"}',
      ],
      columns: [
        ['Subject type', row => JSON.parse(row).type],
      ],
    }),
  ],
)
```

### Fork notice and credit

`easy-spreadsheet-write` is a fork of [`json-as-xlsx`](https://github.com/LuisEnMarroquin/json-as-xlsx), which I've been using for a while, but it is a bit outdated and the DX isn't as modern as it could be, so I clicked the fork button, heavily rewrite it, updating the toolchain to modern standards, improving the types, adding features, and a new package name which better describes it.

Shoutout to Luis for the original work, I'd love to get this merged to upstream, will open a PR but idk if it would be accepted.

Sample for migration from `json-as-xlsx`:
```ts
// `json-as-xlsx`
xlsx(
  [{
    sheet: 'Main',
    // @ts-expect-error signature error
    content: [{ id: 1, regExp: /a/ }],
    columns: [
      { label: 'ID', value: e => e.id! },
      { label: 'RegExp string', value: (e: any) => e.regExp.toString() },
    ],
  }],
  {
    fileName: `${t('file.seatsReport.name')}`,
    writeOptions: {
      compression: true,
    },
  },
)

// `easy-spreadsheet-write`
// Type casting hacks and ignores are no longer needed and you get correct type inference DX
// compression is also enabled by default to not catch you off-guard and bloat your (client)'s disk
writeFile(
  constructWorkbook([{
    content: [{ id: 1, regExp: /a/ }],
    columns: [
      { label: 'ID', value: e => e.id },
      { label: 'RegExp string', value: e => e.regExp.toString() },
    ],
  }]),
  {
    fileName: `${t('file.seatsReport.name')}`,
  },
)
```

## Releasing

Maintainers can run [Release](https://github.com/NamesMT/easy-spreadsheet-write/actions/workflows/release.yml) on `main` with a higher version such as `1.2.3` or `1.2.3-rc.1`. Select **dry-run** to test the build, version bump and release notes without pushing or publishing.

Before the first live run, configure npm trusted publishing for this repository and `release.yml`. The workflow pushes the release commit and tag together, creates the GitHub release and publishes to npm. Prereleases use the `next` tag.

For an interrupted upload, check the exact version on npm and any pending approvals. Once you confirm publication failed, run **Release** on `main` with the existing version and **publish-only**. Combine it with **dry-run** to validate without uploading. Only the workflow and npm repository URL may differ from the tag.

## License

[![License][license-src]][license-href]

<!-- Badges -->

[npm-version-src]: https://img.shields.io/npm/v/easy-spreadsheet-write?labelColor=18181B&color=F0DB4F
[npm-version-href]: https://npmjs.com/package/easy-spreadsheet-write
[npm-downloads-src]: https://img.shields.io/npm/dm/easy-spreadsheet-write?labelColor=18181B&color=F0DB4F
[npm-downloads-href]: https://npmjs.com/package/easy-spreadsheet-write
[codecov-src]: https://img.shields.io/codecov/c/gh/namesmt/easy-spreadsheet-write/main?labelColor=18181B&color=F0DB4F
[codecov-href]: https://codecov.io/gh/namesmt/easy-spreadsheet-write
[license-src]: https://img.shields.io/github/license/namesmt/easy-spreadsheet-write.svg?labelColor=18181B&color=F0DB4F
[license-href]: https://github.com/namesmt/easy-spreadsheet-write/blob/main/LICENSE
[bundlejs-src]: https://img.shields.io/bundlejs/size/easy-spreadsheet-write?labelColor=18181B&color=F0DB4F
[bundlejs-href]: https://bundlejs.com/?q=easy-spreadsheet-write
[jsDocs-src]: https://img.shields.io/badge/Check_out-jsDocs.io---?labelColor=18181B&color=F0DB4F
[jsDocs-href]: https://www.jsdocs.io/package/easy-spreadsheet-write
[TypeDoc-src]: https://img.shields.io/badge/Check_out-TypeDoc---?labelColor=18181B&color=F0DB4F
[TypeDoc-href]: https://namesmt.github.io/easy-spreadsheet-write/
