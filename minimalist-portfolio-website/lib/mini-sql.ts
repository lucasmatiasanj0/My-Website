/**
 * A tiny, read-only SQL executor for the text-to-SQL playground.
 *
 * Supports one SELECT over in-memory tables:
 *   SELECT [DISTINCT] * | t.* | col [AS x] | COUNT(*) [AS x], ...
 *   FROM table [alias] [[INNER] JOIN table [alias] ON a.x = b.y]
 *   [WHERE cond]   -- =, !=, <>, <, >, <=, >=, LIKE, NOT LIKE, IS [NOT] NULL, AND, OR, NOT, parentheses
 *   [ORDER BY col [ASC|DESC], ...] [LIMIT n]
 * Anything else (writes, several statements, GROUP BY, subqueries…) is rejected.
 */
import type { Row, TableDef } from "./career-data";

export class SqlError extends Error {}

type Tok =
  | { t: "kw"; v: string }
  | { t: "id"; v: string }
  | { t: "str"; v: string }
  | { t: "num"; v: number }
  | { t: "op"; v: string };

const KEYWORDS = new Set([
  "SELECT", "DISTINCT", "FROM", "JOIN", "INNER", "ON", "WHERE", "AND", "OR", "NOT", "LIKE",
  "ORDER", "BY", "ASC", "DESC", "LIMIT", "AS", "COUNT", "NULL", "IS",
]);
const FORBIDDEN =
  /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|ATTACH|DETACH|PRAGMA|VACUUM|TRUNCATE|GRANT|EXEC|UNION|WITH|INTO|GROUP|HAVING)\b/i;

function tokenize(sql: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < sql.length) {
    const c = sql[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === "-" && sql[i + 1] === "-") { while (i < sql.length && sql[i] !== "\n") i++; continue; }
    if (c === "'") {
      let s = "";
      i++;
      for (;;) {
        if (i >= sql.length) throw new SqlError("Unterminated string.");
        if (sql[i] === "'" && sql[i + 1] === "'") { s += "'"; i += 2; continue; }
        if (sql[i] === "'") { i++; break; }
        s += sql[i++];
      }
      out.push({ t: "str", v: s });
      continue;
    }
    if (c === '"' || c === "`" || c === "[") {
      const close = c === "[" ? "]" : c;
      const end = sql.indexOf(close, i + 1);
      if (end < 0) throw new SqlError("Unterminated identifier.");
      out.push({ t: "id", v: sql.slice(i + 1, end) });
      i = end + 1;
      continue;
    }
    const num = /^\d+(\.\d+)?/.exec(sql.slice(i));
    if (num) { out.push({ t: "num", v: Number(num[0]) }); i += num[0].length; continue; }
    const word = /^[A-Za-z_][A-Za-z0-9_]*/.exec(sql.slice(i));
    if (word) {
      const up = word[0].toUpperCase();
      out.push(KEYWORDS.has(up) ? { t: "kw", v: up } : { t: "id", v: word[0] });
      i += word[0].length;
      continue;
    }
    const op = /^(<=|>=|!=|<>|[=<>(),.*;])/.exec(sql.slice(i));
    if (op) { out.push({ t: "op", v: op[0] }); i += op[0].length; continue; }
    throw new SqlError(`Unexpected character "${c}".`);
  }
  return out;
}

type ColRef = { table?: string; col: string };
type Operand = { kind: "col"; ref: ColRef } | { kind: "lit"; value: string | number | null };
type Cond =
  | { kind: "and" | "or"; a: Cond; b: Cond }
  | { kind: "not"; a: Cond }
  | { kind: "cmp"; op: string; l: Operand; r: Operand }
  | { kind: "like"; neg: boolean; l: Operand; r: Operand }
  | { kind: "isnull"; neg: boolean; l: Operand };
type SelectItem =
  | { kind: "star"; table?: string }
  | { kind: "col"; ref: ColRef; as?: string }
  | { kind: "count"; as?: string };

interface Query {
  distinct: boolean;
  items: SelectItem[];
  from: { table: string; alias: string };
  join?: { table: string; alias: string; l: ColRef; r: ColRef };
  where?: Cond;
  order: { ref: ColRef; desc: boolean }[];
  limit?: number;
}

class Parser {
  i = 0;
  constructor(private toks: Tok[]) {}
  peek(o = 0) { return this.toks[this.i + o]; }
  isKw(v: string, o = 0) { const t = this.peek(o); return t?.t === "kw" && t.v === v; }
  isOp(v: string, o = 0) { const t = this.peek(o); return t?.t === "op" && t.v === v; }
  kw(v: string) { if (!this.isKw(v)) throw new SqlError(`Expected ${v}.`); this.i++; }
  op(v: string) { if (!this.isOp(v)) throw new SqlError(`Expected "${v}".`); this.i++; }
  ident(): string {
    const t = this.peek();
    if (t?.t !== "id") throw new SqlError("Expected a name.");
    this.i++;
    return t.v;
  }

  colRef(): ColRef {
    const first = this.ident();
    if (this.isOp(".")) { this.i++; return { table: first, col: this.ident() }; }
    return { col: first };
  }

  alias(): string | undefined {
    if (this.isKw("AS")) { this.i++; return this.ident(); }
    if (this.peek()?.t === "id") return this.ident();
    return undefined;
  }

  query(): Query {
    this.kw("SELECT");
    const distinct = this.isKw("DISTINCT") ? (this.i++, true) : false;
    const items: SelectItem[] = [];
    do {
      if (items.length) this.op(",");
      if (this.isOp("*")) {
        this.i++;
        items.push({ kind: "star" });
      } else if (this.isKw("COUNT")) {
        this.i++; this.op("("); this.op("*"); this.op(")");
        items.push({ kind: "count", as: this.alias() });
      } else if (this.peek()?.t === "id" && this.isOp(".", 1) && this.isOp("*", 2)) {
        const table = this.ident();
        this.i += 2;
        items.push({ kind: "star", table });
      } else {
        items.push({ kind: "col", ref: this.colRef(), as: this.alias() });
      }
    } while (this.isOp(","));

    this.kw("FROM");
    const fromTable = this.ident();
    const from = { table: fromTable, alias: this.alias() ?? fromTable };

    let join: Query["join"];
    if (this.isKw("INNER") || this.isKw("JOIN")) {
      if (this.isKw("INNER")) this.i++;
      this.kw("JOIN");
      const t = this.ident();
      const alias = this.alias() ?? t;
      this.kw("ON");
      const l = this.colRef();
      this.op("=");
      const r = this.colRef();
      join = { table: t, alias, l, r };
    }

    const where = this.isKw("WHERE") ? (this.i++, this.orCond()) : undefined;

    const order: Query["order"] = [];
    if (this.isKw("ORDER")) {
      this.i++;
      this.kw("BY");
      do {
        if (order.length) this.op(",");
        const ref = this.colRef();
        let desc = false;
        if (this.isKw("ASC")) this.i++;
        else if (this.isKw("DESC")) { this.i++; desc = true; }
        order.push({ ref, desc });
      } while (this.isOp(","));
    }

    let limit: number | undefined;
    if (this.isKw("LIMIT")) {
      this.i++;
      const t = this.peek();
      if (t?.t !== "num") throw new SqlError("LIMIT needs a number.");
      this.i++;
      limit = Math.max(0, Math.floor(t.v));
    }
    if (this.isOp(";")) this.i++;
    if (this.i < this.toks.length) throw new SqlError("Only one simple SELECT statement is supported.");
    return { distinct, items, from, join, where, order, limit };
  }

  orCond(): Cond {
    let a = this.andCond();
    while (this.isKw("OR")) { this.i++; a = { kind: "or", a, b: this.andCond() }; }
    return a;
  }
  andCond(): Cond {
    let a = this.notCond();
    while (this.isKw("AND")) { this.i++; a = { kind: "and", a, b: this.notCond() }; }
    return a;
  }
  notCond(): Cond {
    if (this.isKw("NOT")) { this.i++; return { kind: "not", a: this.notCond() }; }
    if (this.isOp("(")) { this.i++; const c = this.orCond(); this.op(")"); return c; }
    const l = this.operand();
    if (this.isKw("IS")) {
      this.i++;
      const neg = this.isKw("NOT") ? (this.i++, true) : false;
      this.kw("NULL");
      return { kind: "isnull", neg, l };
    }
    if (this.isKw("NOT") && this.isKw("LIKE", 1)) { this.i += 2; return { kind: "like", neg: true, l, r: this.operand() }; }
    if (this.isKw("LIKE")) { this.i++; return { kind: "like", neg: false, l, r: this.operand() }; }
    const t = this.peek();
    if (t?.t === "op" && ["=", "!=", "<>", "<", ">", "<=", ">="].includes(t.v)) {
      this.i++;
      return { kind: "cmp", op: t.v, l, r: this.operand() };
    }
    throw new SqlError("Expected a comparison (=, !=, <, >, <=, >=, LIKE).");
  }
  operand(): Operand {
    const t = this.peek();
    if (t?.t === "str" || t?.t === "num") { this.i++; return { kind: "lit", value: t.v }; }
    if (t?.t === "kw" && t.v === "NULL") { this.i++; return { kind: "lit", value: null }; }
    return { kind: "col", ref: this.colRef() };
  }
}

function parse(sql: string): Query {
  const trimmed = sql.trim();
  if (!trimmed) throw new SqlError("Empty query.");
  if (FORBIDDEN.test(trimmed.replace(/'([^']|'')*'/g, "''"))) {
    throw new SqlError("Only simple read-only SELECT queries are allowed.");
  }
  const toks = tokenize(trimmed);
  const semis = toks.filter((t) => t.t === "op" && t.v === ";").length;
  const last = toks[toks.length - 1];
  if (semis > 1 || (semis === 1 && !(last?.t === "op" && last.v === ";"))) {
    throw new SqlError("Only one statement is allowed.");
  }
  if (!(toks[0]?.t === "kw" && toks[0].v === "SELECT")) throw new SqlError("Only SELECT queries are allowed.");
  return new Parser(toks).query();
}

type Scope = Map<string, Row>; // alias -> row

export interface Result {
  columns: string[];
  rows: (string | number | null)[][];
}

export function execute(sql: string, tables: Record<string, TableDef>, maxRows = 100): Result {
  const q = parse(sql);
  const getTable = (name: string) => {
    const def = tables[name.toLowerCase()];
    if (!def) throw new SqlError(`Unknown table "${name}". Tables: ${Object.keys(tables).join(", ")}.`);
    return def;
  };
  const aliases = new Map<string, TableDef>();
  const fromAlias = q.from.alias.toLowerCase();
  aliases.set(fromAlias, getTable(q.from.table));
  const joinAlias = q.join?.alias.toLowerCase();
  if (q.join && joinAlias) {
    if (aliases.has(joinAlias)) throw new SqlError("Use different aliases for the joined tables.");
    aliases.set(joinAlias, getTable(q.join.table));
  }

  const resolve = (ref: ColRef): { alias: string; col: string } => {
    const col = ref.col.toLowerCase();
    if (ref.table) {
      const a = ref.table.toLowerCase();
      const def = aliases.get(a);
      if (!def) throw new SqlError(`Unknown table or alias "${ref.table}".`);
      if (!def.columns.some((c) => c.name === col)) throw new SqlError(`Unknown column "${ref.table}.${ref.col}".`);
      return { alias: a, col };
    }
    const matches = [...aliases].filter(([, def]) => def.columns.some((c) => c.name === col));
    if (!matches.length) throw new SqlError(`Unknown column "${ref.col}".`);
    if (matches.length > 1) throw new SqlError(`Column "${ref.col}" is ambiguous; prefix it with a table name.`);
    return { alias: matches[0][0], col };
  };
  const value = (scope: Scope, op: Operand) => {
    if (op.kind === "lit") return op.value;
    const { alias, col } = resolve(op.ref);
    return scope.get(alias)?.[col] ?? null;
  };
  const likeToRegex = (pattern: string) =>
    new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\*]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".")}$`, "is");
  const compare = (a: unknown, b: unknown) => {
    if (typeof a === "number" && typeof b === "number") return a - b;
    return String(a).localeCompare(String(b), "en", { numeric: true, sensitivity: "base" });
  };
  const test = (scope: Scope, c: Cond): boolean => {
    switch (c.kind) {
      case "and": return test(scope, c.a) && test(scope, c.b);
      case "or": return test(scope, c.a) || test(scope, c.b);
      case "not": return !test(scope, c.a);
      case "isnull": return (value(scope, c.l) === null) !== c.neg;
      case "like": {
        const l = value(scope, c.l);
        const r = value(scope, c.r);
        if (l === null || r === null) return false;
        return likeToRegex(String(r)).test(String(l)) !== c.neg;
      }
      case "cmp": {
        const l = value(scope, c.l);
        const r = value(scope, c.r);
        if (l === null || r === null) return false;
        const d = compare(l, r);
        switch (c.op) {
          case "=": return d === 0;
          case "!=": case "<>": return d !== 0;
          case "<": return d < 0;
          case ">": return d > 0;
          case "<=": return d <= 0;
          default: return d >= 0;
        }
      }
    }
  };
  const colOp = (ref: ColRef): Operand => ({ kind: "col", ref });

  // Validate every column reference up front, so errors are clear even on empty tables.
  const checkCond = (c: Cond): void => {
    switch (c.kind) {
      case "and":
      case "or":
        checkCond(c.a);
        checkCond(c.b);
        return;
      case "not":
        checkCond(c.a);
        return;
      case "isnull":
        if (c.l.kind === "col") resolve(c.l.ref);
        return;
      default:
        for (const o of [c.l, c.r]) if (o.kind === "col") resolve(o.ref);
    }
  };
  if (q.where) checkCond(q.where);
  if (q.join) { resolve(q.join.l); resolve(q.join.r); }
  q.order.forEach((o) => resolve(o.ref));

  // Rows (with optional join), then filter.
  let scopes: Scope[] = aliases.get(fromAlias)!.rows.map((r) => new Map([[fromAlias, r]]));
  if (q.join && joinAlias) {
    const jrows = aliases.get(joinAlias)!.rows;
    const { l, r } = q.join;
    scopes = scopes.flatMap((s) =>
      jrows
        .map((jr) => new Map([...s, [joinAlias, jr]]) as Scope)
        .filter((sc) => {
          const a = value(sc, colOp(l));
          const b = value(sc, colOp(r));
          return a !== null && b !== null && compare(a, b) === 0;
        }),
    );
  }
  if (q.where) scopes = scopes.filter((s) => test(s, q.where!));

  if (q.items.some((i) => i.kind === "count")) {
    if (q.items.length > 1) throw new SqlError("COUNT(*) can't be mixed with other columns (there's no GROUP BY here).");
    const item = q.items[0] as { kind: "count"; as?: string };
    return { columns: [item.as ?? "COUNT(*)"], rows: [[scopes.length]] };
  }

  for (const o of [...q.order].reverse()) {
    scopes.sort((a, b) => {
      const d = compare(value(a, colOp(o.ref)) ?? "", value(b, colOp(o.ref)) ?? "");
      return o.desc ? -d : d;
    });
  }

  const proj: { label: string; get: (s: Scope) => string | number | null }[] = [];
  const allAliases = [fromAlias, ...(joinAlias ? [joinAlias] : [])];
  for (const item of q.items) {
    if (item.kind === "star") {
      const list = item.table ? [item.table.toLowerCase()] : allAliases;
      for (const a of list) {
        const def = aliases.get(a);
        if (!def) throw new SqlError(`Unknown table or alias "${item.table}".`);
        for (const c of def.columns) {
          proj.push({ label: joinAlias ? `${a}.${c.name}` : c.name, get: (s) => s.get(a)?.[c.name] ?? null });
        }
      }
    } else if (item.kind === "col") {
      const { alias, col } = resolve(item.ref);
      proj.push({ label: item.as ?? col, get: (s) => s.get(alias)?.[col] ?? null });
    }
  }
  let rows = scopes.map((s) => proj.map((p) => p.get(s)));
  if (q.distinct) {
    const seen = new Set<string>();
    rows = rows.filter((r) => {
      const k = JSON.stringify(r);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  if (q.limit !== undefined) rows = rows.slice(0, q.limit);
  return { columns: proj.map((p) => p.label), rows: rows.slice(0, maxRows) };
}
