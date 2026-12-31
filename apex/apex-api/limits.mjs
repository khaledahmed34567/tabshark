/* The numbers. The docs, /v1/plans and the server all read this one file.
   The limits follow the TabShark plan on the account; an unknown or expired plan is the base, never a guess upwards. */
export const LIMITS = {
  plan: "free",
  per_minute: 120,          // requests a minute, per key
  reads_per_day: 10000,     // per project
  writes_per_day: 2000,     // per project
  row_bytes: 4096,          // one row, as JSON
  rows_per_table: 5000,
  tables_per_project: 20,
  projects_per_account: 5,
  keys_per_project: 5,
  storage_bytes_per_account: 5 * 1024 * 1024,
  body_bytes: 64 * 1024,
  name_max: 40,
  table_name_max: 40,
  page_max: 1000,
  page_default: 200,
};

const PLUS = { per_minute: 300, reads_per_day: 50000, writes_per_day: 10000, row_bytes: 8192, rows_per_table: 20000, tables_per_project: 50, projects_per_account: 10, keys_per_project: 10, storage_bytes_per_account: 50 * 1024 * 1024 };
const PRO = { per_minute: 600, reads_per_day: 200000, writes_per_day: 40000, row_bytes: 16384, rows_per_table: 50000, tables_per_project: 100, projects_per_account: 20, keys_per_project: 20, storage_bytes_per_account: 200 * 1024 * 1024 };
export const TIERS = { plus: PLUS, pro: PRO };

export const FILE_MAX_BYTES = 512 * 1024;
export const FILE_LINK_SECONDS = 900;
export const FULL_SECONDS = 600;          /* keys and deletes stay open this long after the authenticator code */
export const VIEW_SECONDS = 12 * 3600;    /* the dashboard stays open this long */
export const CONSOLE_ROWS_AT_ONCE = 100;

/* The stored plan is "student5", or "student:pro" for a student whose account also holds a bigger plan. */
export const isStudent = (plan) => /^student/.test(String(plan || "").toLowerCase());

export function tierOf(plan) {
  const p = String(plan || "").toLowerCase().trim().replace(/^student:/, "");
  if (p === "basic" || p === "plus" || p === "app2" || p === "teacher" || p.startsWith("student")) return "plus";
  if (p === "pro" || p === "app4" || p.startsWith("company")) return "pro";
  if (isStudent(plan)) return "plus";
  return "free";
}

export function limitsFor(plan, env) {
  const tier = tierOf(plan);
  if (tier === "free") return { ...LIMITS, plan: "free", tier };
  if (String(env.PAID_PLANS || "").toLowerCase() !== "on") return { ...LIMITS, plan: tier, tier: "free", paid_pending: true };
  return { ...LIMITS, ...TIERS[tier], plan: tier, tier };
}

export const publicLimits = (L) => ({
  per_minute: L.per_minute, reads_per_day: L.reads_per_day, writes_per_day: L.writes_per_day, row_bytes: L.row_bytes,
  rows_per_table: L.rows_per_table, tables_per_project: L.tables_per_project, projects_per_account: L.projects_per_account,
  keys_per_project: L.keys_per_project, storage_bytes_per_account: L.storage_bytes_per_account,
});
