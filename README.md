<img src="images/icon.png" alt="" width="64" height="64">

# NullScript Intelligence

Support for [NullScript](https://nullscript.js.org) in VS Code.

- **Hover** over anything: names show their type and documentation, keywords their JavaScript word, symbols and regular expressions what they do
- **Problems** in plain words while you type, with quick fixes
- **Completion** for names, members, imports, and keywords. You can type the JavaScript word: `const` suggests `constant`
- **Parameter hints** and **Go to definition** across files
- **Highlighting** and **snippets**

```js
func greet(name) {
  terminal.log(`Hello, ${name}`);
}

greet("World");
```

You do not need `nsc` or Node.js. Everything runs inside VS Code, and nothing leaves your computer.

## Settings

| Setting | Default | Purpose |
| --- | --- | --- |
| `nullscript.hover.enabled` | `true` | Show details on hover |
| `nullscript.completion.enabled` | `true` | Show completions |
| `nullscript.validation.enabled` | `true` | Report mistakes while typing |
| `nullscript.validation.types` | `true` | Also report mistakes that need type information |

## Links

[Documentation](https://nullscript.js.org/guide/vscode-extension) · [Report a bug](https://github.com/nullscript-lang/nullscript-intelligence/issues) · [Contribute](https://github.com/nullscript-lang/nullscript-intelligence/blob/main/CONTRIBUTING.md)
