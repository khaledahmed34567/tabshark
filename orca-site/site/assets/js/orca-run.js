/* Orca — the in-browser runner.
 *
 * DEMO CORE. This is a small tree-walking interpreter for the syntax the site's
 * lessons use today. The language's real grammar and semantics come from the Orca
 * specification; when that lands, this file is the only thing that has to change:
 * the player, the playground and the exercises all speak to run() below.
 *
 *   import { run } from "/assets/js/orca-run.js";
 *   const r = run(source);           // { ok, out: string[], error?: {message, line} }
 */

class OrcaError extends Error {
  constructor(message, line) {
    super(message);
    this.line = line;
  }
}

const KEYWORDS = new Set(["fn", "let", "var", "if", "else", "while", "for", "in", "return", "break", "continue", "true", "false", "nil", "and", "or", "not"]);
const OPS = ["==", "!=", "<=", ">=", "&&", "||", "+=", "-=", "*=", "/=", "->", "=>", "+", "-", "*", "/", "%", "=", "<", ">", "!", "(", ")", "{", "}", "[", "]", ",", ":", "."];

function lex(src) {
  const toks = [];
  let i = 0, line = 1;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === "\n") { toks.push({ t: "nl", line }); line++; i++; continue; }
    if (c === " " || c === "\t" || c === "\r") { i++; continue; }
    if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; continue; }
    if (c === "/" && src[i + 1] === "*") { i += 2; while (i < n && !(src[i] === "*" && src[i + 1] === "/")) { if (src[i] === "\n") line++; i++; } i += 2; continue; }
    if (/[0-9]/.test(c)) {
      let j = i; while (j < n && /[0-9._]/.test(src[j])) j++;
      toks.push({ t: "num", v: parseFloat(src.slice(i, j).replace(/_/g, "")), line }); i = j; continue;
    }
    if (c === '"' || c === "'") {
      const q = c; let j = i + 1; let raw = "";
      while (j < n && src[j] !== q) {
        if (src[j] === "\\") { raw += src[j] + src[j + 1]; j += 2; continue; }
        raw += src[j]; j++;
      }
      if (j >= n) throw new OrcaError("string is not closed", line);
      toks.push({ t: "str", v: raw, line }); i = j + 1; continue;
    }
    if (/[A-Za-z_\u0600-\u06FF]/.test(c)) {
      let j = i; while (j < n && /[A-Za-z0-9_\u0600-\u06FF]/.test(src[j])) j++;
      const w = src.slice(i, j);
      toks.push({ t: KEYWORDS.has(w) ? "kw" : "id", v: w, line }); i = j; continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (op) { toks.push({ t: "op", v: op, line }); i += op.length; continue; }
    throw new OrcaError(`unexpected character "${c}"`, line);
  }
  toks.push({ t: "eof", line });
  return toks;
}

class Parser {
  constructor(toks) { this.toks = toks; this.p = 0; }
  peek(k = 0) { return this.toks[this.p + k]; }
  next() { return this.toks[this.p++]; }
  isOp(v) { const t = this.peek(); return t.t === "op" && t.v === v; }
  isKw(v) { const t = this.peek(); return t.t === "kw" && t.v === v; }
  eatOp(v) { if (this.isOp(v)) { this.p++; return true; } return false; }
  expectOp(v) { if (!this.eatOp(v)) throw new OrcaError(`expected "${v}"`, this.peek().line); }
  skipNl() { while (this.peek().t === "nl") this.p++; }

  program() {
    const body = [];
    this.skipNl();
    while (this.peek().t !== "eof") { body.push(this.statement()); this.skipNl(); }
    return { k: "block", body };
  }

  block() {
    this.skipNl();
    this.expectOp("{");
    const body = [];
    this.skipNl();
    while (!this.isOp("}") && this.peek().t !== "eof") { body.push(this.statement()); this.skipNl(); }
    this.expectOp("}");
    return { k: "block", body };
  }

  statement() {
    const t = this.peek();
    if (t.t === "kw") {
      switch (t.v) {
        case "let": case "var": {
          this.next();
          const name = this.next();
          if (name.t !== "id") throw new OrcaError("a name is expected after let", name.line);
          let expr = null;
          if (this.eatOp("=")) expr = this.expression();
          return { k: "let", name: name.v, expr, line: t.line };
        }
        case "fn": {
          this.next();
          const name = this.next();
          if (name.t !== "id") throw new OrcaError("a function needs a name", name.line);
          this.expectOp("(");
          const params = [];
          while (!this.isOp(")")) {
            const p = this.next();
            if (p.t !== "id") throw new OrcaError("a parameter name is expected", p.line);
            if (this.eatOp(":")) this.next(); // type annotation, ignored by the demo core
            params.push(p.v);
            if (!this.eatOp(",")) break;
          }
          this.expectOp(")");
          if (this.eatOp("->")) this.next(); // return type
          this.skipNl();
          const body = this.block();
          return { k: "fn", name: name.v, params, body, line: t.line };
        }
        case "if": {
          this.next();
          const cond = this.expression();
          this.skipNl();
          const then = this.block();
          let alt = null;
          const save = this.p;
          this.skipNl();
          if (this.isKw("else")) {
            this.next(); this.skipNl();
            alt = this.isKw("if") ? { k: "block", body: [this.statement()] } : this.block();
          } else this.p = save;
          return { k: "if", cond, then, alt, line: t.line };
        }
        case "while": {
          this.next();
          const cond = this.expression();
          this.skipNl();
          const body = this.block();
          return { k: "while", cond, body, line: t.line };
        }
        case "for": {
          this.next();
          const name = this.next();
          if (name.t !== "id") throw new OrcaError("a loop needs a name", name.line);
          if (!this.isKw("in")) throw new OrcaError('expected "in"', name.line);
          this.next();
          const iter = this.expression();
          this.skipNl();
          const body = this.block();
          return { k: "for", name: name.v, iter, body, line: t.line };
        }
        case "return": {
          this.next();
          let expr = null;
          if (this.peek().t !== "nl" && !this.isOp("}") && this.peek().t !== "eof") expr = this.expression();
          return { k: "return", expr, line: t.line };
        }
        case "break": this.next(); return { k: "break", line: t.line };
        case "continue": this.next(); return { k: "continue", line: t.line };
      }
    }
    const expr = this.expression();
    return { k: "expr", expr, line: t.line };
  }

  expression() { return this.logicOr(); }
  logicOr() { let l = this.logicAnd(); while (this.isKw("or") || this.isOp("||")) { this.next(); l = { k: "or", l, r: this.logicAnd() }; } return l; }
  logicAnd() { let l = this.equality(); while (this.isKw("and") || this.isOp("&&")) { this.next(); l = { k: "and", l, r: this.equality() }; } return l; }
  equality() { let l = this.compare(); while (this.isOp("==") || this.isOp("!=")) { const op = this.next().v; l = { k: "bin", op, l, r: this.compare() }; } return l; }
  compare() { let l = this.additive(); while (this.isOp("<") || this.isOp("<=") || this.isOp(">") || this.isOp(">=")) { const op = this.next().v; l = { k: "bin", op, l, r: this.additive() }; } return l; }
  additive() { let l = this.multiplicative(); while (this.isOp("+") || this.isOp("-")) { const op = this.next().v; l = { k: "bin", op, l, r: this.multiplicative() }; } return l; }
  multiplicative() { let l = this.unary(); while (this.isOp("*") || this.isOp("/") || this.isOp("%")) { const op = this.next().v; l = { k: "bin", op, l, r: this.unary() }; } return l; }
  unary() {
    if (this.isOp("-")) { this.next(); return { k: "neg", e: this.unary() }; }
    if (this.isKw("not") || this.isOp("!")) { this.next(); return { k: "not", e: this.unary() }; }
    return this.postfix();
  }
  postfix() {
    let e = this.primary();
    for (;;) {
      if (this.isOp("(")) {
        this.next();
        const args = [];
        this.skipNl();
        while (!this.isOp(")")) {
          args.push(this.expression());
          if (!this.eatOp(",")) break;
        }
        this.expectOp(")");
        e = { k: "call", fn: e, args };
      } else if (this.isOp("[")) {
        this.next();
        const idx = this.expression();
        this.expectOp("]");
        e = { k: "index", obj: e, idx };
      } else if (this.isOp(".")) {
        this.next();
        const name = this.next();
        if (name.t !== "id") throw new OrcaError("a field name is expected", name.line);
        e = { k: "member", obj: e, name: name.v };
      } else break;
    }
    return e;
  }
  primary() {
    const t = this.next();
    if (t.t === "num") return { k: "num", v: t.v };
    if (t.t === "str") return { k: "str", v: t.v, line: t.line };
    if (t.t === "kw") {
      if (t.v === "true") return { k: "bool", v: true };
      if (t.v === "false") return { k: "bool", v: false };
      if (t.v === "nil") return { k: "nil" };
      throw new OrcaError(`"${t.v}" cannot start an expression`, t.line);
    }
    if (t.t === "id") return { k: "id", name: t.v, line: t.line };
    if (t.t === "op" && t.v === "(") { const e = this.expression(); this.expectOp(")"); return e; }
    if (t.t === "op" && t.v === "[") {
      const items = [];
      this.skipNl();
      while (!this.isOp("]")) { items.push(this.expression()); if (!this.eatOp(",")) break; this.skipNl(); }
      this.expectOp("]");
      return { k: "list", items };
    }
    if (t.t === "op" && t.v === "{") {
      const entries = [];
      this.skipNl();
      while (!this.isOp("}")) {
        const key = this.next();
        if (key.t !== "id" && key.t !== "str") throw new OrcaError("a key is expected", key.line);
        this.expectOp(":");
        entries.push([key.v, this.expression()]);
        if (!this.eatOp(",")) break;
        this.skipNl();
      }
      this.expectOp("}");
      return { k: "map", entries };
    }
    throw new OrcaError(t.t === "eof" ? "the program ends too early" : "unexpected token", t.line);
  }
}

class Env {
  constructor(parent) { this.vars = new Map(); this.parent = parent; }
  get(name) {
    let e = this;
    while (e) { if (e.vars.has(name)) return e.vars.get(name); e = e.parent; }
    throw new OrcaError(`"${name}" is not defined`);
  }
  set(name, v) {
    let e = this;
    while (e) { if (e.vars.has(name)) { e.vars.set(name, v); return; } e = e.parent; }
    throw new OrcaError(`"${name}" is not defined`);
  }
  define(name, v) { this.vars.set(name, v); }
}

function truthy(v) {
  if (v === null || v === undefined || v === false) return false;
  if (v === 0 || v === "") return false;
  return true;
}

function show(v) {
  if (v === null || v === undefined) return "nil";
  if (typeof v === "string") return v;
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  if (Array.isArray(v)) return "[" + v.map(show).join(", ") + "]";
  if (v instanceof Map) return "{" + [...v.entries()].map(([k, x]) => `${k}: ${show(x)}`).join(", ") + "}";
  if (v && v.__fn) return `<fn ${v.name || "anonymous"}>`;
  return String(v);
}

const BREAK = { signal: "break" };
const CONTINUE = { signal: "continue" };
const RETURN = (v) => ({ signal: "return", value: v });

export function run(source, opts = {}) {
  const out = [];
  const limit = opts.maxSteps || 3000000;
  let steps = 0;
  const print = (...args) => { if (out.length < 400) out.push(args.map(show).join(" ")); };

  const builtins = new Map(Object.entries({
    print: { __fn: true, name: "print", arity: -1, native: print },
    len: { __fn: true, name: "len", native: (v) => (typeof v === "string" ? [...v].length : Array.isArray(v) ? v.length : v instanceof Map ? v.size : 0) },
    str: { __fn: true, name: "str", native: (v) => show(v) },
    int: { __fn: true, name: "int", native: (v) => Math.trunc(Number(v)) || 0 },
    float: { __fn: true, name: "float", native: (v) => Number(v) || 0 },
    abs: { __fn: true, name: "abs", native: (v) => Math.abs(Number(v)) },
    min: { __fn: true, name: "min", native: (a, b) => Math.min(a, b) },
    max: { __fn: true, name: "max", native: (a, b) => Math.max(a, b) },
    sum: { __fn: true, name: "sum", native: (a) => (Array.isArray(a) ? a.reduce((x, y) => x + Number(y), 0) : 0) },
    range: { __fn: true, name: "range", native: (a, b) => { const s = b === undefined ? 0 : a; const e = b === undefined ? a : b; const r = []; for (let i = s; i < e; i++) r.push(i); return r; } },
    push: { __fn: true, name: "push", native: (a, v) => { if (!Array.isArray(a)) throw new OrcaError("push needs a list"); a.push(v); return a; } },
    keys: { __fn: true, name: "keys", native: (m) => (m instanceof Map ? [...m.keys()] : []) },
    upper: { __fn: true, name: "upper", native: (s) => String(s).toUpperCase() },
    lower: { __fn: true, name: "lower", native: (s) => String(s).toLowerCase() },
    split: { __fn: true, name: "split", native: (s, d) => String(s).split(d ?? " ") },
    join: { __fn: true, name: "join", native: (a, d) => a.map(show).join(d ?? "") },
    sort: { __fn: true, name: "sort", native: (a) => [...a].sort((x, y) => (x > y ? 1 : x < y ? -1 : 0)) },
    type_of: { __fn: true, name: "type_of", native: (v) => (v === null ? "Nil" : typeof v === "number" ? (Number.isInteger(v) ? "Int" : "Float") : typeof v === "string" ? "Str" : typeof v === "boolean" ? "Bool" : Array.isArray(v) ? "List" : v instanceof Map ? "Map" : v && v.__fn ? "Fn" : "Any") },
  }));

  const globals = new Env(null);
  for (const [k, v] of builtins) globals.define(k, v);

  function evalString(raw, env, line) {
    if (!raw.includes("{")) return raw.replace(/\\n/g, "\n").replace(/\\t/g, "\t").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
    let res = "";
    let i = 0;
    while (i < raw.length) {
      const c = raw[i];
      if (c === "\\") { const nx = raw[i + 1]; res += nx === "n" ? "\n" : nx === "t" ? "\t" : nx; i += 2; continue; }
      if (c === "{") {
        let depth = 1, j = i + 1;
        while (j < raw.length && depth > 0) { if (raw[j] === "{") depth++; else if (raw[j] === "}") depth--; j++; }
        const inner = raw.slice(i + 1, j - 1);
        try {
          const ast = new Parser(lex(inner)).program();
          const v = ast.body.length ? evalNode(ast.body[0].expr || ast.body[0], env) : "";
          res += show(v);
        } catch { res += "{" + inner + "}"; }
        i = j; continue;
      }
      res += c; i++;
    }
    return res;
  }

  function evalNode(node, env) {
    if (++steps > limit) throw new OrcaError("the program ran too long (loop guard)");
    switch (node.k) {
      case "num": return node.v;
      case "str": return evalString(node.v, env, node.line);
      case "bool": return node.v;
      case "nil": return null;
      case "id": return env.get(node.name);
      case "list": return node.items.map((x) => evalNode(x, env));
      case "map": { const m = new Map(); for (const [k, v] of node.entries) m.set(k, evalNode(v, env)); return m; }
      case "neg": return -Number(evalNode(node.e, env));
      case "not": return !truthy(evalNode(node.e, env));
      case "or": { const l = evalNode(node.l, env); return truthy(l) ? l : evalNode(node.r, env); }
      case "and": { const l = evalNode(node.l, env); return truthy(l) ? evalNode(node.r, env) : l; }
      case "bin": {
        const l = evalNode(node.l, env), r = evalNode(node.r, env);
        switch (node.op) {
          case "+": if (typeof l === "string" || typeof r === "string") return show(l) + show(r); return Number(l) + Number(r);
          case "-": return Number(l) - Number(r);
          case "*": return Number(l) * Number(r);
          case "/": return Number(l) / Number(r);
          case "%": return Number(l) % Number(r);
          case "==": return show(l) === show(r);
          case "!=": return show(l) !== show(r);
          case "<": return l < r;
          case "<=": return l <= r;
          case ">": return l > r;
          case ">=": return l >= r;
        }
        throw new OrcaError(`unknown operator ${node.op}`);
      }
      case "index": {
        const o = evalNode(node.obj, env), i = evalNode(node.idx, env);
        if (Array.isArray(o)) { const k = Number(i); if (k < 0 || k >= o.length) throw new OrcaError(`index ${k} is outside the list (length ${o.length})`); return o[k]; }
        if (o instanceof Map) return o.get(i) ?? null;
        if (typeof o === "string") return [...o][Number(i)] ?? "";
        throw new OrcaError("that value cannot be indexed");
      }
      case "member": {
        const o = evalNode(node.obj, env);
        if (o instanceof Map) return o.get(node.name) ?? null;
        if (typeof o === "string" && node.name === "len") return [...o].length;
        if (Array.isArray(o) && node.name === "len") return o.length;
        return null;
      }
      case "call": {
        const fn = evalNode(node.fn, env);
        const args = node.args.map((a) => evalNode(a, env));
        if (!fn || !fn.__fn) throw new OrcaError("that is not a function");
        if (fn.native) return fn.native(...args);
        const local = new Env(fn.closure);
        fn.params.forEach((p, i) => local.define(p, args[i] ?? null));
        const r = execBlock(fn.body, local);
        if (r && r.signal === "return") return r.value;
        return null;
      }
      case "block": { const r = execBlock(node, env); return r && r.signal === "return" ? r.value : null; }
      default: throw new OrcaError("this line cannot be evaluated");
    }
  }

  function execBlock(block, env) {
    for (const st of block.body) {
      const r = exec(st, env);
      if (r) return r;
    }
    return null;
  }

  function exec(st, env) {
    if (++steps > limit) throw new OrcaError("the program ran too long (loop guard)");
    switch (st.k) {
      case "let": env.define(st.name, st.expr ? evalNode(st.expr, env) : null); return null;
      case "fn": {
        const fn = { __fn: true, name: st.name, params: st.params, body: st.body, closure: env };
        env.define(st.name, fn); return null;
      }
      case "if": {
        if (truthy(evalNode(st.cond, env))) return execBlock(st.then, new Env(env));
        if (st.alt) return execBlock(st.alt, new Env(env));
        return null;
      }
      case "while": {
        let guard = 0;
        while (truthy(evalNode(st.cond, env))) {
          if (++guard > 200000) throw new OrcaError("this loop never ends (loop guard)");
          const r = execBlock(st.body, new Env(env));
          if (r === BREAK) break;
          if (r && r.signal === "return") return r;
        }
        return null;
      }
      case "for": {
        const it = evalNode(st.iter, env);
        const list = Array.isArray(it) ? it : typeof it === "string" ? [...it] : it instanceof Map ? [...it.keys()] : [];
        for (const v of list) {
          const local = new Env(env);
          local.define(st.name, v);
          const r = execBlock(st.body, local);
          if (r === BREAK) break;
          if (r && r.signal === "return") return r;
        }
        return null;
      }
      case "return": return RETURN(st.expr ? evalNode(st.expr, env) : null);
      case "break": return BREAK;
      case "continue": return CONTINUE;
      case "expr": {
        const v = evalNode(st.expr, env);
        return null;
      }
      default: return null;
    }
  }

  try {
    const ast = new Parser(lex(source)).program();
    const r = execBlock(ast, globals);
    return { ok: true, out, error: null };
  } catch (e) {
    if (e instanceof OrcaError) {
      return { ok: false, out, error: { message: e.message, line: e.line || null } };
    }
    return { ok: false, out, error: { message: String(e && e.message ? e.message : e), line: null } };
  }
}

if (typeof window !== "undefined") window.OrcaRun = { run };
