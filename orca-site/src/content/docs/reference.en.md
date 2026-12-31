## Language reference

A quick summary of the language as the lessons teach it. Each part here has a full chapter in the book and lessons that go through it.

### First program

```
say "hello"
```

`say` prints a line. A program lives in a `.orca` file and runs with `orca run`.

### Values and names

- The type comes from the first value, and there is no implicit conversion.
- `const` for values that do not change, `let` for the rest.
- You can write the type out when the contract matters.

### Types

- Base types for numbers, text and truth values.
- `struct` to group data, `enum` for alternatives.
- Sum types and pattern matching are part of the language, so a wrong case is a compile error rather than a test you forgot to write.
- Generics let one function work across many types without losing the type.

### Errors

Errors are values that come back, not hidden exceptions. `?` propagates an error upward instead of you writing the check every time.

### Composition and iteration

- `struct` and `enum` for data, `trait` for shared behaviour: composition, not inheritance.
- Lists and maps are in the standard library, with `map`, `filter` and `fold`.
- Iterators and pipelines let you chain the transformations in one flow.

### Concurrency

Async tasks (`async` / `task`) are part of the language, not bolted on by a library.

### Memory

Chapter 13 is about memory: how values move and when you need to manage them yourself.

### Modules and packages

- `use` imports a module from your project or from the standard library.
- `orca add` adds a package, and `use` brings it in.

### Tests

`orca test` runs the tests in parallel and isolated. Assertions live in the `test` module (`assert`, `assert_eq`).

### Interop

- `orca export --python` and `--java` to export code.
- `orca build --lib --c-header` for a library with a C header.
- `orca build --target wasm32` for a WebAssembly module.

### Tooling

`fmt` to format, `lint` to check, `doc` to document, `bench` to measure, and `repl --types` to see the type of any expression.
