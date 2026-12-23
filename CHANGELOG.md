# Changelog


## v3.1.0

[compare changes](https://github.com/NamesMT/easy-spreadsheet-write/compare/v3.0.6...v3.1.0)

### 🚀 Enhancements

- Add opt-in formula escaping for csv and txt ([8c30e65](https://github.com/NamesMT/easy-spreadsheet-write/commit/8c30e65))

### 🩹 Fixes

- Match npm provenance casing and allow verified publish-only retries ([9099249](https://github.com/NamesMT/easy-spreadsheet-write/commit/9099249))
- Invalidate cached cell text and format only populated cells ([6fc6718](https://github.com/NamesMT/easy-spreadsheet-write/commit/6fc6718))
- Write object and bigint values as text instead of live or empty cells ([a1a908e](https://github.com/NamesMT/easy-spreadsheet-write/commit/a1a908e))
- Link non-string values and skip blank ones in hyperlink columns ([f43c953](https://github.com/NamesMT/easy-spreadsheet-write/commit/f43c953))
- Size columns for displayed dates and formatted numbers ([5bf92fd](https://github.com/NamesMT/easy-spreadsheet-write/commit/5bf92fd))
- Accept the shared options object in every function's types ([4b37176](https://github.com/NamesMT/easy-spreadsheet-write/commit/4b37176))
- Choose the format from the file extension ([37df153](https://github.com/NamesMT/easy-spreadsheet-write/commit/37df153))
- Keep saving .numbers names as xlsx and survive a throwing toString ([79bed56](https://github.com/NamesMT/easy-spreadsheet-write/commit/79bed56))
- **deps:** Update @namesmt/utils to 0.5.23 ([d86b002](https://github.com/NamesMT/easy-spreadsheet-write/commit/d86b002))

### 📖 Documentation

- Say which cells escapeFormulae leaves alone ([506a342](https://github.com/NamesMT/easy-spreadsheet-write/commit/506a342))

### 🤖 CI

- Allow time for npm indexing and document manual retries ([9101539](https://github.com/NamesMT/easy-spreadsheet-write/commit/9101539))
- Run release checks on pull requests and main with read-only permissions ([e3ecf6f](https://github.com/NamesMT/easy-spreadsheet-write/commit/e3ecf6f))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))
- Trung Dang ([@NamesMT](https://github.com/NamesMT))

## v3.0.6

[compare changes](https://github.com/namesmt/easy-spreadsheet-write/compare/v3.0.5...v3.0.6)

### 🩹 Fixes

- Preserve spreadsheet column order and calculate widths in one pass ([8bedb3f](https://github.com/namesmt/easy-spreadsheet-write/commit/8bedb3f))
- Save workbooks in Node ESM and detect extensions only on filenames ([5e45fad](https://github.com/namesmt/easy-spreadsheet-write/commit/5e45fad))
- Rebuild distribution files when packing local tarballs ([7e34882](https://github.com/namesmt/easy-spreadsheet-write/commit/7e34882))
- Validate packed entry points across npm 11 and 12 ([2971939](https://github.com/namesmt/easy-spreadsheet-write/commit/2971939))

### 📦 Build

- Upgrade obuild, Vitest and TypeScript and refresh the lockfile ([763dc8e](https://github.com/namesmt/easy-spreadsheet-write/commit/763dc8e))

### 🤖 CI

- Validate release contents and publish from a manual workflow ([6a13e20](https://github.com/namesmt/easy-spreadsheet-write/commit/6a13e20))

### ❤️ Contributors

- Trung Dang ([@NamesMT](https://github.com/NamesMT))

## v3.0.5

[compare changes](https://github.com/namesmt/easy-spreadsheet-write/compare/v3.0.4...v3.0.5)

### 🩹 Fixes

- Use relative paths (drop deprecated `baseUrl`) ([d60cc95](https://github.com/namesmt/easy-spreadsheet-write/commit/d60cc95))

### 💅 Refactors

- Simplify extractColumnFormat and drop dead comment ([335db3d](https://github.com/namesmt/easy-spreadsheet-write/commit/335db3d))

### 🏡 Chore

- Migrate to pnpm 12 ([4ee5977](https://github.com/namesmt/easy-spreadsheet-write/commit/4ee5977))

### 🤖 CI

- Use pnpm/action-setup for pnpm 12 ([cc9842a](https://github.com/namesmt/easy-spreadsheet-write/commit/cc9842a))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v3.0.4

[compare changes](https://github.com/namesmt/easy-spreadsheet-write/compare/v3.0.3...v3.0.4)

### 🩹 Fixes

- Turn on compression by default ([2963d92](https://github.com/namesmt/easy-spreadsheet-write/commit/2963d92))
- Add extension ([11e3449](https://github.com/namesmt/easy-spreadsheet-write/commit/11e3449))

### 🏡 Chore

- Update test snapshot ([3fb2a37](https://github.com/namesmt/easy-spreadsheet-write/commit/3fb2a37))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v3.0.3

[compare changes](https://github.com/namesmt/easy-spreadsheet-write/compare/v3.0.2...v3.0.3)

### 📖 Documentation

- **README:** Update ([c906bbc](https://github.com/namesmt/easy-spreadsheet-write/commit/c906bbc))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v3.0.2

[compare changes](https://github.com/namesmt/easy-spreadsheet-write/compare/v3.0.1...v3.0.2)

### 💅 Refactors

- Remove declared `ResolvedWritingOptions` type ([f8b7268](https://github.com/namesmt/easy-spreadsheet-write/commit/f8b7268))

### 🏡 Chore

- Common function to resolve default options ([7e4acda](https://github.com/namesmt/easy-spreadsheet-write/commit/7e4acda))
- Turn on  `compression` by default ([238712c](https://github.com/namesmt/easy-spreadsheet-write/commit/238712c))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

## v3.0.1

[compare changes](https://github.com/namesmt/easy-spreadsheet-write/compare/v3.0.0...v3.0.1)

### 🏡 Chore

- Enable typedoc ([639bf1b](https://github.com/namesmt/easy-spreadsheet-write/commit/639bf1b))

### ❤️ Contributors

- NamesMT ([@NamesMT](https://github.com/NamesMT))

