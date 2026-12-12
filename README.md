# tree-sitter-lucy

A [tree-sitter](https://tree-sitter.github.io/) grammar for
[Lucy](https://lucy.spooky.click/), for editors that highlight with
tree-sitter: Helix, Neovim, Zed and others.

It follows the parser in liblucy, which is the authority on the syntax. A
line that starts with `=>` is an immediate transition; the external scanner
in `src/scanner.c` tells it from the `=>` that continues a transition.

## Queries

`queries/` has highlights, injections, indents and textobjects, in Helix's
capture names.

A view's markup is injected as HTML: the pieces between its `{key}` and
`{part(name)}` values are parsed as one HTML document, and the values are
highlighted as Lucy.

## Helix

Until Lucy is in Helix itself, add it to `~/.config/helix/languages.toml`:

```toml
[[language]]
name = "lucy"
scope = "source.lucy"
file-types = ["lucy"]
comment-token = "//"
block-comment-tokens = { start = "/*", end = "*/" }
indent = { tab-width = 2, unit = "  " }
injection-regex = "^lucy$"
roots = []

[[grammar]]
name = "lucy"
source = { git = "https://github.com/lucydsl/tree-sitter-lucy", rev = "main" }
```

Then build the grammar and put the queries where Helix finds them:

```sh
hx --grammar fetch
hx --grammar build
mkdir -p ~/.config/helix/runtime/queries
cp -r queries ~/.config/helix/runtime/queries/lucy
```

`hx --health lucy` shows whether it found them.

## Development

```sh
npm install
npm test   # generates the parser and runs test/corpus
```

The corpus started from lezer-lucy's tests, with views added.
