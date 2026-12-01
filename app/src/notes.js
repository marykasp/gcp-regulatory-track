// Loads every markdown file in ../../notes/<course>/<topic-folder>/*.md
// (your Typora / VS Code notes) into the app at build/dev time.
//
//   notes/gcp/regulatory-role/01-overview.md
//   notes/socra/start-up/01-protocol-development.md
//
// Files directly in notes/ or notes/<course>/ (READMEs, templates) are
// intentionally not matched by the glob.
const rawModules = import.meta.glob("../../notes/*/*/*.md", {
  eager: true,
  query: "?raw",
  import: "default",
});

function parsePath(path) {
  // ".../notes/<course>/<folder>/<filename>.md"
  const parts = path.split("/");
  const filename = parts.pop();
  const folder = parts.pop();
  const course = parts.pop();
  return { course, folder, filename };
}

function extractTitle(content, filename) {
  const match = content.match(/^#\s+(.+)\s*$/m);
  if (match) {
    return { title: match[1].trim(), body: content.replace(match[0], "").trimStart() };
  }
  // fallback: derive from filename, e.g. "02-irb-iec-responsibilities.md" -> "Irb Iec Responsibilities"
  const slug = filename.replace(/\.md$/, "").replace(/^\d+-/, "");
  const title = slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return { title, body: content };
}

// { gcp: { "regulatory-role": [ {slug,title,body,filename}, ... ] }, socra: { "start-up": [...] } }
export const notesByCourse = Object.entries(rawModules).reduce((acc, [path, content]) => {
  const { course, folder, filename } = parsePath(path);
  const { title, body } = extractTitle(content, filename);
  const slug = filename.replace(/\.md$/, "");

  acc[course] ??= {};
  acc[course][folder] ??= [];
  acc[course][folder].push({ slug, title, body, filename });
  return acc;
}, {});

// keep subsections in filename order (01-..., 02-...) within each folder
Object.values(notesByCourse).forEach((folders) =>
  Object.values(folders).forEach((list) => list.sort((a, b) => a.filename.localeCompare(b.filename)))
);
