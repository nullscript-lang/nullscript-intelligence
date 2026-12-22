# NullScript Intelligence

Support for [NullScript](https://nullscript.js.org) in VS Code.

- **Highlighting** for `.ns` files
- **Completion** for every keyword. You can type the JavaScript word: `const` suggests `constant`
- **Hover** over a keyword to see its JavaScript word, how to remember it, and an example
- **Snippets** for functions, classes, loops, and common patterns

```js
func greet(name) {
  terminal.log(`Hello, ${name}`);
}

greet("World");
```

The extension does not check your code. Run `nsc dev src` in a terminal to see errors as you save.

## Settings

| Setting | Default | Purpose |
| --- | --- | --- |
| `nullscript.completion.enabled` | `true` | Show completions |
| `nullscript.hover.enabled` | `true` | Show documentation on hover |

## Links

[Documentation](https://nullscript.js.org/guide/vscode-extension) · [Report a bug](https://github.com/nullscript-lang/nullscript-intelligence/issues) · [Contribute](https://github.com/nullscript-lang/nullscript-intelligence/blob/main/CONTRIBUTING.md)
