import React, { useState, useMemo } from "react";
import { marked } from "marked";
import sections from "./data/gcpSections.json";
import { notesByCourse } from "./notes.js";

// Each course = a label + the tabs shown in the rail. `folder` must match the
// folder name under notes/<course>/. `hasReference` courses also show the
// searchable section cards (only GCP has those for now).
const COURSES = {
  gcp: {
    label: "GCP E6(R3)",
    hasReference: true,
    categories: [
      { folder: "regulatory-role", name: "Regulatory Role" },
      { folder: "submissions", name: "Submissions" },
      { folder: "protocol-amendment", name: "Protocol Amendment" },
      { folder: "safety-reporting", name: "Safety Reporting" },
      { folder: "essential-records", name: "Essential Records" },
      { folder: "inspection-readiness", name: "Inspection Readiness" },
    ],
  },
  socra: {
    label: "SOCRA CCRP",
    hasReference: false,
    categories: [
      { folder: "start-up", name: "Start-Up (~40%)" },
      { folder: "implementation", name: "Implementation (~50%)" },
      { folder: "closure", name: "Closure (~10%)" },
    ],
  },
};

const PDF_URL = "https://database.ich.org/sites/default/files/ICH_E6(R3)_Step4_FinalGuideline_2025_0106.pdf";

function categorySlug(cat) {
  return cat.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

marked.setOptions({ gfm: true, breaks: false });

function SectionCard({ section }) {
  const slug = categorySlug(section.category);

  return (
    <div className="card">
      <div className="card-top">
        <span className="stamp" style={{ "--stamp-color": `var(--cat-${slug})` }}>
          {section.id}
        </span>
        <div className="card-title-group">
          <div className="card-category">{section.category}</div>
          <h3 className="card-title">{section.title}</h3>
        </div>
      </div>

      <p className="card-summary">{section.summary}</p>

      <a
        className="source-link"
        href={`${PDF_URL}#page=${section.sourcePage}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        ↗ {section.citation}
      </a>

      <div className="card-applies">
        <span className="card-applies-label">Applies to your role</span>
        {section.appliesToRole}
      </div>
    </div>
  );
}

function LessonNotes({ courseKey, category }) {
  const [open, setOpen] = useState(true);
  const subsections = notesByCourse[courseKey]?.[category.folder];
  const [activeSlug, setActiveSlug] = useState(subsections?.[0]?.slug);

  // reset the active subsection when switching lessons/courses
  const key = `${courseKey}/${category.folder}`;
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    setLastKey(key);
    setActiveSlug(subsections?.[0]?.slug);
  }

  const active = subsections?.find((s) => s.slug === activeSlug) || subsections?.[0];
  const html = useMemo(() => (active ? marked.parse(active.body) : ""), [active]);

  if (!subsections || subsections.length === 0) {
    return (
      <div className="lesson-notes lesson-notes-empty">
        <span className="lesson-notes-label">My notes</span>
        <p>
          No notes found here yet. Add a markdown file such as{" "}
          <code>notes/{courseKey}/{category.folder}/01-overview.md</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="lesson-notes">
      <button className="lesson-notes-header" onClick={() => setOpen((v) => !v)}>
        <span className="lesson-notes-label">✎ My notes</span>
        <span className="lesson-notes-toggle">{open ? "Hide" : "Show"}</span>
      </button>

      {open && (
        <>
          {subsections.length > 1 && (
            <div className="subtab-row">
              {subsections.map((s) => (
                <button
                  key={s.slug}
                  className={`subtab ${s.slug === active.slug ? "active" : ""}`}
                  onClick={() => setActiveSlug(s.slug)}
                >
                  {s.title}
                </button>
              ))}
            </div>
          )}

          <div className="lesson-notes-body" dangerouslySetInnerHTML={{ __html: html }} />
          <div className="lesson-notes-footer">
            Edit this in Typora or VS Code (<code>notes/{courseKey}/{category.folder}/{active.filename}</code>)
            and save — it updates here automatically.
          </div>
        </>
      )}
    </div>
  );
}

export default function App() {
  const [courseKey, setCourseKey] = useState("gcp");
  const [query, setQuery] = useState("");
  const [activeFolder, setActiveFolder] = useState("All");

  const course = COURSES[courseKey];

  function switchCourse(key) {
    setCourseKey(key);
    setQuery("");
    // GCP opens on the "All Sections" overview; note-only courses open on their first tab
    setActiveFolder(COURSES[key].hasReference ? "All" : COURSES[key].categories[0].folder);
  }

  const activeCategory = course.categories.find((c) => c.folder === activeFolder) || null;

  const counts = useMemo(() => {
    const out = {};
    sections.forEach((s) => {
      out[s.category] = (out[s.category] || 0) + 1;
    });
    return out;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sections.filter((s) => {
      const matchesCategory = !activeCategory || s.category === activeCategory.name;
      if (!matchesCategory) return false;
      if (!q) return true;
      const haystack = [s.id, s.title, s.summary, s.appliesToRole, ...(s.keywords || [])]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [query, activeCategory]);

  return (
    <div className="app">
      <nav className="tabrail">
        <div className="brand">
          <div className="brand-mark">Study Notes</div>
          <div className="brand-title">{course.label}</div>
        </div>

        <div className="course-switch">
          {Object.entries(COURSES).map(([key, c]) => (
            <button
              key={key}
              className={`tab ${key === courseKey ? "active" : ""}`}
              style={{ "--tab-color": "var(--ink)" }}
              onClick={() => switchCourse(key)}
            >
              <span className="tab-label">{c.label}</span>
            </button>
          ))}
        </div>

        {course.hasReference && (
          <button
            className={`tab ${activeFolder === "All" ? "active" : ""}`}
            style={{ "--tab-color": "var(--ink)" }}
            onClick={() => setActiveFolder("All")}
          >
            <span className="tab-dot" style={{ background: "var(--ink)" }} />
            <span className="tab-label">All Sections</span>
            <span className="tab-count">{sections.length}</span>
          </button>
        )}

        {course.categories.map((c) => (
          <button
            key={c.folder}
            className={`tab ${activeFolder === c.folder ? "active" : ""}`}
            style={{ "--tab-color": `var(--cat-${c.folder})` }}
            onClick={() => setActiveFolder(c.folder)}
          >
            <span className="tab-dot" />
            <span className="tab-label">{c.name}</span>
            {course.hasReference && <span className="tab-count">{counts[c.name] || 0}</span>}
          </button>
        ))}
      </nav>

      <main className="main">
        {course.hasReference && (
          <div className="searchbar">
            <span className="searchbar-icon">/&gt;</span>
            <input
              type="text"
              placeholder="Search e.g. 'informed consent', 'monitoring', '3.13', 'essential records'..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        )}

        {activeCategory && <LessonNotes courseKey={courseKey} category={activeCategory} />}

        {course.hasReference && (
          <>
            <div className="result-count">
              {filtered.length} section{filtered.length !== 1 ? "s" : ""}
              {activeCategory ? ` · ${activeCategory.name}` : ""}
            </div>

            {filtered.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-title">No matching sections</div>
                <div>Try a different search term or clear the category filter.</div>
              </div>
            ) : (
              <div className="cards">
                {filtered.map((s) => (
                  <SectionCard key={s.id} section={s} />
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
