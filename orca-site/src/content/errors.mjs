/* One program for each error a learner meets, and the same program put right. tools/plus-tests.mjs runs both. */
export const ERRORS = [
  ["E1301", `let count = 3\nsay coutn`, `let count = 3\nsay count`],
  ["E1302", `const limit = 10\nlimit = 20`, `let limit = 10\nlimit = 20`],
  ["E1305", `let people = 0\nsay 100 // people`, `let people = 0\nif people > 0\n    say 100 // people\nelse\n    say "nobody came"`],
  ["E1210", `let n = 5\nsay match n\n    1 then "one"\n    2 then "two"`, `let n = 5\nsay match n\n    1 then "one"\n    2 then "two"\n    _ then "something else"`],
  ["E1202", `let n = 5\nif n\n    say "yes"`, `let n = 5\nif n != 0\n    say "yes"`],
  ["E1505", `struct Box\n    n: Int\nimpl Box\n    fn up(self)\n        self.n += 1\nlet b = Box(n = 1)\nb.up()`, `struct Box\n    n: Int\nimpl Box\n    fn up(mut self)\n        self.n += 1\nlet b = Box(n = 1)\nb.up()`],
  ["E1211", `let [x, y] = [1, 2, 3]`, `let [x, y, ...rest] = [1, 2, 3]\nsay rest`],
  ["E1304", `let ages = {"Sara": 21}\nsay ages["Omar"] + 1`, `let ages = {"Sara": 21}\nsay (ages["Omar"] ?? 0) + 1`],
].map(([id, code, fixed]) => ({ id, code, fixed }));
