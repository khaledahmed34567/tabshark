## Command line

The `orca` toolchain runs, builds and tests your files. It is in a closed beta handed out in waves; these are the commands the lessons teach.

### Running

```
orca run hello.orca
orca run path/to/file.orca
```

`run` takes a file path. If the file is in another folder, pass the full path.

### Tests

```
orca test
```

Runs the tests in parallel and isolated from each other, so one failing test does not affect the next.

### Building and shipping

```
orca build
orca build --lib --c-header
orca build --target wasm32
```

`build` produces an executable. `--lib --c-header` produces a library with a C header. `--target wasm32` emits a `.wasm` module plus JS glue.

### Export

```
orca export --python
orca export --java
```

Exports the code to another language. The exported unit is placed inside a project of the target language.

### Documentation

```
orca doc
orca doc --serve
```

`doc` builds HTML documentation from your code comments. `--serve` previews it locally. Every public item needs its documentation.

### Format and lint

```
orca fmt
orca lint
orca lint --perf
```

`fmt` fixes formatting, `lint` checks for common mistakes, and `--perf` warns about things that cost performance.

### REPL and measurement

```
orca repl
orca repl --types
orca bench
```

`repl` runs code line by line, and `--types` shows the type of every expression: the fastest way to learn the type system. `bench` measures run time.

### Packages

```
orca add
```

Adds a package to the project and records it in the project file.

### A note on waves

The beta goes out in waves, and each wave comes with the list of commands supported on your system. If a command is missing for you, your wave has not arrived yet.
