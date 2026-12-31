// std.time: a real clock, a DateTime value, parsing, formatting and calendars.
// Every case pins a zone or an epoch, so the file passes in any host timezone.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["time: unix seconds and ms are real", `say time.unix() > 1700000000\nsay time.unix_ms() > 1700000000000`, ["true", "true"]],
  ["time: instant ms is real", `say time.instant().ms() > 1700000000000`, ["true"]],
  ["time: now formats the current year", `say time.now().format("%Y").len()`, ["4"]],
  ["time: from_unix in utc", `say time.format(time.utc(time.from_unix(1700000000)), "%Y-%m-%d %H:%M:%S")`, ["2023-11-14 22:13:20"]],
  ["time: weekday, month and offset names", `say time.format(time.utc(time.from_unix(1700000000)), "%A %d %B %Y %z")`, ["Tuesday 14 November 2023 +0000"]],
  ["time: from_unix_ms", `say time.format(time.utc(time.from_unix_ms(1700000000000)), "%F %T")`, ["2023-11-14 22:13:20"]],
  ["time: epoch zero", `say time.format(time.utc(time.from_unix(0)), "%F %T")`, ["1970-01-01 00:00:00"]],
  ["time: a named zone", `say time.format(time.to_zone(time.from_unix(1700000000), "Africa/Cairo"), "%F %H:%M")`, ["2023-11-15 00:13"]],
  ["time: parts of a moment", `let p = time.parts(time.utc(time.from_unix(1700000000)))\nsay p.year\nsay p.month\nsay p.day\nsay p.hour\nsay p.weekday`, ["2023", "11", "14", "22", "2"]],
  ["time: parse a date", `let d = time.parse("2026-12-31", "%Y-%m-%d") catch |e| time.from_unix(0)\nsay time.format(d, "%F")`, ["2026-12-31"]],
  ["time: parse date and time", `let d = time.parse("2026-12-31 23:59:58", "%F %T") catch |e| time.from_unix(0)\nsay time.format(d, "%F %T")`, ["2026-12-31 23:59:58"]],
  ["time: parse rejects a bad day", `say time.parse("2026-02-30", "%Y-%m-%d")`, ["err(invalid date: 2026-02-30)"]],
  ["time: parse rejects loose text", `say time.parse("nope", "%Y-%m-%d")`, ["err(invalid date: nope)"]],
  ["time: add_days crosses the year", `let d = time.parse("2026-12-31", "%Y-%m-%d") catch |e| time.from_unix(0)\nsay time.format(time.add_days(d, 1), "%F")`, ["2027-01-01"]],
  ["time: add_ms", `say time.format(time.utc(time.add_ms(time.from_unix(0), 86400000)), "%F")`, ["1970-01-02"]],
  ["time: diff_ms", `say time.diff_ms(time.from_unix(60), time.from_unix(0))`, ["60000"]],
  ["time: leap years", `say time.is_leap_year(2024)\nsay time.is_leap_year(2000)\nsay time.is_leap_year(1900)\nsay time.is_leap_year(2023)`, ["true", "true", "false", "false"]],
  ["time: days in a month", `say time.days_in_month(2024, 2)\nsay time.days_in_month(2023, 2)\nsay time.days_in_month(2026, 12)\nsay time.days_in_month(2026, 4)`, ["29", "28", "31", "30"]],
  ["time: diff_ms reads the results of parse", `say time.diff_ms(time.parse("2026-01-02"), time.parse("2026-01-01"))`, ["86400000"]],
  ["time: format reads the result of parse", `say time.format(time.parse("2026-01-02"), "%F")\nsay time.format(time.add_days(time.parse("2026-01-02"), 3), "%F")`, ["2026-01-02", "2026-01-05"]],
  ["time: an err date says so", `let s = time.format(time.parse("nope"), "%F") catch |e| "clear error"\nsay s`, ["clear error"]],
  ["time: an unknown zone is a clear error", `let s = time.format(time.to_zone(time.from_unix(0), "Mars/Olympus"), "%F") catch |e| "bad zone"\nsay s`, ["bad zone"]],
  ["time: a DateTime prints as a timestamp", `say time.utc(time.from_unix(1700000000))`, ["2023-11-14 22:13:20"]],
];

let pass = 0, fail = 0;
for (const [name, code, want] of cases) {
  let got, ok = false;
  try {
    const r = run(code);
    if (!r.ok) { got = r.error.code + " " + r.error.message; }
    else {
      const out = (r.out || []).map(String);
      got = out.join(" / ");
      ok = out.length === want.length && want.every((w, i) => out[i] === w);
    }
  } catch (e) { got = "THROW " + (e && e.message); }
  if (ok) pass++; else { fail++; console.log(`FAIL  ${name}\n      want ${JSON.stringify(want)}\n      got  ${JSON.stringify(got)}`); }
}
console.log(`std.time: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
