/* One place that keeps the playground's projects. Today they live in this
   browser's localStorage; when projects move to the account or to GitHub,
   only this file changes and the rest of the page keeps calling the same
   functions. */

const KEY = "orca.pg.v2";
const OLD = "orca.pg.files.v1";   /* the single-file playground this replaces */
const MAX = 20;

const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const db = JSON.parse(raw);
      if (db && Array.isArray(db.projects) && db.projects.length) return db;
    }
  } catch {}
  return null;
}

function write(db) {
  try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch { return false; }
}

/* A browser that used the old playground keeps that work: it becomes project one. */
function migrate() {
  let files = [{ name: "main.orca", code: "" }], active = 0;
  try {
    const raw = localStorage.getItem(OLD);
    if (raw) {
      const old = JSON.parse(raw);
      if (old && Array.isArray(old.files) && old.files.length) { files = old.files; active = old.active || 0; }
    }
  } catch {}
  const project = { id: uid(), name: "My project", files, active, at: Date.now() };
  const db = { projects: [project], currentId: project.id };
  write(db);
  try { localStorage.removeItem(OLD); } catch {}
  return db;
}

export function db() { return read() || migrate(); }

export function list() {
  return db().projects.map((p) => ({ id: p.id, name: p.name, at: p.at, files: p.files.length }));
}

export function current() {
  const d = db();
  return d.projects.find((p) => p.id === d.currentId) || d.projects[0];
}

export function open(id) {
  const d = db();
  const p = d.projects.find((x) => x.id === id);
  if (!p) return current();
  d.currentId = id;
  write(d);
  return p;
}

export function save(project) {
  const d = db();
  project.at = Date.now();
  const i = d.projects.findIndex((p) => p.id === project.id);
  if (i < 0) d.projects.push(project); else d.projects[i] = project;
  d.currentId = project.id;
  return write(d);
}

export function create(name) {
  const d = db();
  if (d.projects.length >= MAX) return null;
  const p = { id: uid(), name: name || `Project ${d.projects.length + 1}`, files: [{ name: "main.orca", code: "" }], active: 0, at: Date.now() };
  d.projects.push(p);
  d.currentId = p.id;
  write(d);
  return p;
}

export function rename(id, name) {
  const d = db();
  const p = d.projects.find((x) => x.id === id);
  if (!p || !name) return false;
  p.name = String(name).slice(0, 60);
  return write(d);
}

/* Removing the project that is open moves to the one before it; the last
   project is never removed, so the page always has somewhere to save. */
export function remove(id) {
  const d = db();
  if (d.projects.length <= 1) return false;
  const i = d.projects.findIndex((p) => p.id === id);
  if (i < 0) return false;
  d.projects.splice(i, 1);
  if (d.currentId === id) d.currentId = d.projects[Math.max(0, i - 1)].id;
  return write(d);
}

export function clear() {
  try { localStorage.removeItem(KEY); localStorage.removeItem(OLD); } catch {}
}
