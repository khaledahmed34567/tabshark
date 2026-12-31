/* splits a .sql file into statements, without its comments */
export const statements = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/--.*$/gm, "").split(";").map((s) => s.trim()).filter(Boolean);
