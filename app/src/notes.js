// Loads every markdown file in ../../notes/<lesson-folder>/*.md (your Typora/VS
// Code notes) into the app at build/dev time. Vite re-triggers this on file
// save, so editing a .md file and rebuilding (or refreshing in dev mode)
// updates the app automatically. Files living directly in notes/ (not inside
// a lesson folder), like the template, are intentionally not matched here.
const rawModules = import.meta.glob("../../notes/*/*.md", {
  eager: true,
  query: "?raw",
  import: "default",
});

// folder name -> category label (matches the six lesson tabs)
const FOLDER_TO_CATEGORY = {
  "regulatory-role": "Regulatory Role",
  "submissions": "Submissions",
  "protocol-amendment": "Protocol Amendment",
  "safety-reporting": "Safety Reporting",
  "essential-records": "Essential Records",
  "inspection-readiness": "Inspection Readiness",
};

function parsePath(path) {
  // ".../notes/<folder>/<filename>.md"
  const parts = path.split("/");
  const filename = parts.pop();
  const folder = parts.pop();
  return { folder, filename };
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

// { "Regulatory Role": [ { slug, title, body, filename }, ... ], ... }
export const notesByCategory = Object.entries(rawModules).reduce((acc, [path, content]) => {
  const { folder, filename } = parsePath(path);
  const category = FOLDER_TO_CATEGORY[folder];
  if (!category) return acc;

  const { title, body } = extractTitle(content, filename);
  const slug = filename.replace(/\.md$/, "");

  if (!acc[category]) acc[category] = [];
  acc[category].push({ slug, title, body, filename });
  return acc;
}, {});

// keep subsections in filename order (01-overview, 02-..., etc.) within each lesson
Object.values(notesByCategory).forEach((list) => list.sort((a, b) => a.filename.localeCompare(b.filename)));
