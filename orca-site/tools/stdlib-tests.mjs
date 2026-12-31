// Data-structure and stdlib tests: every structure the book teaches, run for real.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["list: push and len", `let xs = List.new()\nxs.push(1)\nxs.push(2)\nsay xs.len()`, ["2"]],
  ["list: get and set", `let xs = List.from([1, 2, 3])\nxs.set(0, 9)\nsay xs.get(0)\nsay xs.get(5)`, ["9", "none"]],
  ["list: insert and remove", `let xs = List.from([1, 3])\nxs.insert(1, 2)\nsay xs\nsay xs.remove(0)\nsay xs`, ["[1, 2, 3]", "1", "[2, 3]"]],
  ["list: slice", `say List.from([1, 2, 3, 4]).slice(1, 3)`, ["[2, 3]"]],
  ["list: map filter reduce", `let xs = [1, 2, 3, 4]\nsay xs.map(|x| x * 2)\nsay xs.filter(|x| x > 2)\nsay xs.reduce(|a, b| a + b, 0)`, ["[2, 4, 6, 8]", "[3, 4]", "10"]],
  ["list: sort_by", `say [{n: 2}, {n: 1}].sort_by(|p| p.n)`, ["[{n: 1}, {n: 2}]"]],
  ["list: find and contains", `let xs = [4, 7, 9]\nsay xs.find(|x| x > 5)\nsay xs.contains(4)\nsay xs.index_of(9)`, ["7", "true", "2"]],
  ["list: is_empty and clear", `let xs = [1]\nsay xs.is_empty()\nxs.clear()\nsay xs.is_empty()`, ["false", "true"]],

  ["map: set get len", `let m = Map2.new()\nm.set("a", 1)\nm.set("b", 2)\nsay m.len()\nsay m.get("a")`, ["2", "1"]],
  ["map: keys values has", `let m = Map2.new()\nm.set("a", 1)\nsay m.keys()\nsay m.values()\nsay m.has("a")\nsay m.has("z")`, ["[a]", "[1]", "true", "false"]],
  ["map: remove and entries", `let m = Map2.new()\nm.set("a", 1)\nm.set("b", 2)\nm.remove("a")\nsay m.entries()`, ["[[b, 2]]"]],
  ["map: get_or", `let m = Map2.new()\nsay m.get_or("x", 0)`, ["0"]],

  ["set: add has len", `let s = Set.new()\ns.add(1)\ns.add(1)\ns.add(2)\nsay s.len()\nsay s.has(2)`, ["2", "true"]],
  ["set: union intersect difference", `let a = Set.from([1, 2, 3])\nlet b = Set.from([3, 4])\nsay a.union(b).to_list()\nsay a.intersect(b).to_list()\nsay a.difference(b).to_list()`, ["[1, 2, 3, 4]", "[3]", "[1, 2]"]],
  ["set: remove", `let s = Set.from([1, 2])\ns.remove(1)\nsay s.to_list()`, ["[2]"]],

  ["stack: push pop peek", `let s = Stack.new()\ns.push(1)\ns.push(2)\nsay s.peek()\nsay s.pop()\nsay s.len()\nsay s.is_empty()`, ["2", "2", "1", "false"]],
  ["stack: pop on empty", `let s = Stack.new()\nsay s.pop()`, ["none"]],

  ["queue: enqueue dequeue", `let q = Queue.new()\nq.enqueue("a")\nq.enqueue("b")\nsay q.dequeue()\nsay q.peek_front()\nsay q.peek_back()`, ["a", "b", "b"]],
  ["queue: is_empty", `let q = Queue.new()\nsay q.is_empty()\nq.enqueue(1)\nsay q.is_empty()`, ["true", "false"]],

  ["deque: both ends", `let d = Deque.new()\nd.push_front(2)\nd.push_front(1)\nd.push_back(3)\nsay d.to_list()\nsay d.pop_front()\nsay d.pop_back()`, ["[1, 2, 3]", "1", "3"]],

  ["heap: min order", `let h = MinHeap.new()\nh.push(5)\nh.push(1)\nh.push(3)\nsay h.peek()\nsay h.pop()\nsay h.pop()`, ["1", "1", "3"]],
  ["heap: max order", `let h = MaxHeap.from([5, 1, 9])\nsay h.peek()\nsay h.pop()`, ["9", "9"]],
  ["heap: to_list keeps heap shape", `let h = MinHeap.from([3, 1, 2])\nsay h.to_list()`, ["[1, 3, 2]"]],

  ["tree: insert and in_order", `let t = Tree.new()\nt.insert(5)\nt.insert(3)\nt.insert(8)\nsay t.in_order()`, ["[3, 5, 8]"]],
  ["tree: contains and height", `let t = Tree.from([5, 3, 8, 1])\nsay t.contains(3)\nsay t.contains(9)\nsay t.height()\nsay t.len()`, ["true", "false", "3", "4"]],
  ["tree: remove keeps order", `let t = Tree.from([5, 3, 8])\nt.remove(3)\nsay t.in_order()`, ["[5, 8]"]],
  ["tree: pre and post order", `let t = Tree.from([5, 3, 8])\nsay t.pre_order()\nsay t.post_order()`, ["[5, 3, 8]", "[3, 8, 5]"]],
  ["tree: min", `say Tree.from([5, 2, 9]).min()`, ["2"]],

  ["graph: add and neighbors", `let g = Graph.new()\ng.add_edge("a", "b")\ng.add_edge("a", "c")\nsay g.neighbors("a")\nsay g.len()`, ["[b, c]", "3"]],
  ["graph: bfs", `let g = Graph.new()\ng.add_edge("a", "b")\ng.add_edge("b", "c")\ng.add_edge("a", "d")\nsay g.bfs("a")`, ["[a, b, d, c]"]],
  ["graph: dfs", `let g = Graph.new()\ng.add_edge("a", "b")\ng.add_edge("b", "c")\nsay g.dfs("a")`, ["[a, b, c]"]],
  ["graph: has_path", `let g = Graph.new()\ng.add_edge("a", "b")\ng.add_edge("c", "d")\nsay g.has_path("a", "b")\nsay g.has_path("a", "d")`, ["true", "false"]],

  ["db: insert and count", `use std.db
let d = db.open("t1")
d.insert("books", {"title": "Orca"})
d.insert("books", {"title": "Data"})
say d.count("books")`, ["ok(2)"]],
  ["db: get by id", `use std.db
let d = db.open("t2")
d.insert("books", {"title": "Orca"})
say d.get("books", 1)`, ["ok({id: 1, title: Orca})"]],
  ["db: where matches fields", `use std.db
let d = db.open("t3")
d.insert("books", {"title": "Orca", "copies": 2})
d.insert("books", {"title": "Data", "copies": 0})
say d.where("books", {"copies": 0})`, ["ok([{id: 2, title: Data, copies: 0}])"]],
  ["db: update and delete", `use std.db
let d = db.open("t4")
d.insert("books", {"title": "Orca", "copies": 2})
d.update("books", 1, {"copies": 5})
say d.get("books", 1)
d.delete("books", 1)
say d.count("books")`, ["ok({id: 1, title: Orca, copies: 5})", "ok(0)"]],
  ["db: two projects stay apart", `use std.db
let a = db.open("iso-a")
let b = db.open("iso-b")
a.insert("t", {"v": 1})
say a.count("t")
say b.count("t")`, ["ok(1)", "ok(0)"]],
  ["str: split join trim", `say "a,b,c".split(",")\nsay ["x", "y"].join("-")\nsay "  hi  ".trim()`, ["[a, b, c]", "x-y", "hi"]],
  ["str: starts ends replace", `say "hello".starts_with("he")\nsay "hello".ends_with("lo")\nsay "a-b".replace("-", "+")`, ["true", "true", "a+b"]],
  ["str: format", `say str.format("{} + {} = {}", 1, 2, 3)`, ["1 + 2 = 3"]],
  ["math: basics", `say math.abs(-4)\nsay math.min(2, 7)\nsay math.max(2, 7)\nsay math.round(2.6)\nsay math.floor(2.6)\nsay math.ceil(2.1)`, ["4", "2", "7", "3", "2", "3"]],
  ["math: sqrt and pow", `say math.pow(2, 10)\nsay math.sqrt(81)`, ["1024.0", "9.0"]],
  ["json: round trip", `let text = json.stringify({a: 1})\nsay text\nsay json.parse(text)`, ["{\"a\":1}", "ok({a: 1})"]],
];

let pass = 0, fail = 0;
for (const [name, code, want] of cases) {
  let got, ok = false, detail = "";
  try {
    const r = run(code);
    if (!r.ok) { got = r.error.code + " " + r.error.message; }
    else {
      const out = (r.out || []).map(String);
      got = out.join(" / ");
      ok = out.length === want.length && want.every((w, i) => out[i] === w);
    }
  } catch (e) { got = "THROW " + (e && e.message); }
  if (ok) pass++; else { fail++; console.log(`FAIL  ${name}\n      want ${JSON.stringify(want)}\n      got  ${JSON.stringify(got)} ${detail}`); }
}
console.log(`stdlib: ${pass} passed, ${fail} failed`);
