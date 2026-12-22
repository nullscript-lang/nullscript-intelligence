# Changelog

All notable changes to this extension are listed here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.0.0] - 2026-12-22

### Upgrade notes

- The extension now supports NullScript 3. Its keywords differ from version 2, so run `nsc upgrade src/` on older files.

### Added

- Hover shows the type and documentation of every name, including names from other files, built-ins, and Node.js modules. Keywords, symbols, numbers, and regular expressions are explained too.
- Errors and warnings appear while you type, in the same words as `nsc check`.
- Quick fixes for misspelled names and JavaScript keywords.
- Completion for names, members, and imports.
- Parameter hints and go to definition, also across files.
- Settings to turn off validation, or only the checks that need type information.

### Changed

- Keywords, snippets, and highlighting follow NullScript 3.
- The `.ns` file icon matches the built-in language icons, and the extension has a new icon.
- The compiler and the language service are bundled, so nothing else has to be installed.
