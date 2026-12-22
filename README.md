<div align="center">

<img src="images/icon.png" alt="" width="96" height="96">

# NullScript Intelligence

Everything [NullScript](https://nullscript.js.org) needs in VS Code: types on hover, errors in plain words, and completion that knows your code.

[Install](https://marketplace.visualstudio.com/items?itemName=nullscript-lang.nullscript-intelligence) · [Guide](https://nullscript.js.org/guide/vscode-extension) · [Playground](https://nullscript.js.org/playground)

</div>

## Hover over anything

Names show their type and documentation, also from other files, built-ins, and Node.js modules. Keywords show their JavaScript word. Symbols and regular expressions explain what they do.

<img src="images/hover.png" alt="Hovering over loadUser shows its type and documentation" width="800">

## Errors that help

Mistakes appear while you type, with what is wrong and what to write instead. Misspelled names have a quick fix.

<img src="images/error.png" alt="An error explains that limit is a constant and suggests let" width="800">

## And the rest

| Feature | Details |
| --- | --- |
| **Completion** | Names, members, imports, and keywords. Type `const` to get `constant` |
| **Parameter hints** | What a function takes, while you write the call |
| **Go to definition** | Works across files |
| **Highlighting** | Keywords, template literals, regular expressions, and more |
| **Snippets** | Functions, classes, loops, and common patterns |

You do not need `nsc` or Node.js. Everything runs inside VS Code, and nothing leaves your computer.

## Settings

| Setting | Default | Purpose |
| --- | --- | --- |
| `nullscript.hover.enabled` | `true` | Show details on hover |
| `nullscript.completion.enabled` | `true` | Show completions |
| `nullscript.validation.enabled` | `true` | Report mistakes while typing |
| `nullscript.validation.types` | `true` | Also report mistakes that need type information |

## Links

[Documentation](https://nullscript.js.org/guide/vscode-extension) · [Report a bug](https://github.com/nullscript-lang/nullscript-intelligence/issues) · [Contribute](https://github.com/nullscript-lang/nullscript-intelligence/blob/main/CONTRIBUTING.md) · [MIT license](LICENSE.md)
