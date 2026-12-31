## Standard library

Ten modules in the language itself, with no outside packages. Import them with `use`.

| Module | What it does | Main functions |
| --- | --- | --- |
| `text` | Strings, splitting, joining, searching, Unicode-correct lengths | `len` `split` `join` `trim` `upper` `lower` `contains` `replace` `chars` `graphemes` |
| `list` | Ordered collections with map, filter, fold and slicing | `map` `filter` `fold` `sort` `reverse` `slice` `push` `pop` `find` `enumerate` |
| `map` | Key/value maps that keep insertion order | `get` `set` `has` `remove` `keys` `values` `entries` `len` |
| `math` | Numbers, rounding, powers and the expected constants | `abs` `floor` `ceil` `round` `min` `max` `pow` `sqrt` `PI` `E` |
| `json` | Parse and build JSON with typed field access | `parse` `build` `field` `array` `stringify` |
| `time` | Instants, durations and formatting | `now` `sleep` `duration` `format` `parse` |
| `fs` | Read, write and walk files | `read` `write` `append` `exists` `list` `remove` |
| `http` | An HTTP client and a small server | `get` `post` `server` `request` `response` |
| `test` | Assertions and test discovery | `assert` `assert_eq` `test` `expect` |
| `os` | Arguments, environment and paths | `args` `env` `cwd` `exit` `path` |

### Notes

- **`fs` and `http.server` are CLI only** — not available in the browser playground. Code that uses them runs when you run it on your machine.
- **`text` counts Unicode correctly** — `len` counts graphemes, not bytes, so Arabic text is never cut mid-word.
- **`map` keeps order** — iterating the keys gives the insertion order back.
- **`test` is what `orca test` runs** — the same runner, not an outside framework.

### The full page

The detailed module list is on the [standard library page](/en/stdlib/), and outside packages are on the [packages page](/en/packages/).
