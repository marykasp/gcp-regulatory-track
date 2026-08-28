import React, { useState, useMemo } from "react";
import { marked } from "marked";
import sections from "./data/gcpSections.json";
import { notesByCategory } from "./notes.js";

const CATEGORY_ORDER = [
  "Regulatory Role",
  "Submissions",
  "Protocol Amendment",
  "Safety Reporting",
  "Essential Records",
  "Inspection Readiness",
];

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

function LessonNotes({ category }) {
  const [open, setOpen] = useState(true);
  const subsections = notesByCategory[category];
  const [activeSlug, setActiveSlug] = useState(subsections?.[0]?.slug);

  // reset the active subsection when switching lessons
  const [lastCategory, setLastCategory] = useState(category);
  if (category !== lastCategory) {
    setLastCategory(category);
    setActiveSlug(subsections?.[0]?.slug);
  }

  if (!subsections || subsections.length === 0) {
    const folderSlug = categorySlug(category);
    return (
      <div className="lesson-notes lesson-notes-empty">
        <span className="lesson-notes-label">Lesson notes</span>
        <p>
          No notes found for this lesson. Expected a folder at{" "}
          <code>notes/{folderSlug}/</code> containing at least a{" "}
          <code>01-overview.md</code>.
        </p>
      </div>
    );
  }

  const active = subsections.find((s) => s.slug === activeSlug) || subsections[0];
  const html = useMemo(() => marked.parse(active.body), [active.body]);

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
            Edit this in Typora or VS Code (<code>notes/{categorySlug(category)}/{active.filename}</code>)
            and save — it updates here automatically.
          </div>
        </>
      )}
    </div>
  );
}

export default function App() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const categories = useMemo(() => {
    const counts = {};
    sections.forEach((s) => {
      counts[s.category] = (counts[s.category] || 0) + 1;
    });
    return CATEGORY_ORDER.filter((c) => counts[c]).map((c) => ({ name: c, count: counts[c] }));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sections.filter((s) => {
      const matchesCategory = activeCategory === "All" || s.category === activeCategory;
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
          <div className="brand-mark">ICH E6(R3)</div>
          <div className="brand-title">GCP Lookup</div>
        </div>

        <button
          className={`tab ${activeCategory === "All" ? "active" : ""}`}
          style={{ "--tab-color": "var(--ink)" }}
          onClick={() => setActiveCategory("All")}
        >
          <span className="tab-dot" style={{ background: "var(--ink)" }} />
          <span className="tab-label">All Sections</span>
          <span className="tab-count">{sections.length}</span>
        </button>

        {categories.map((c) => {
          const slug = categorySlug(c.name);
          return (
            <button
              key={c.name}
              className={`tab ${activeCategory === c.name ? "active" : ""}`}
              style={{ "--tab-color": `var(--cat-${slug})` }}
              onClick={() => setActiveCategory(c.name)}
            >
              <span className="tab-dot" />
              <span className="tab-label">{c.name}</span>
              <span className="tab-count">{c.count}</span>
            </button>
          );
        })}
      </nav>

      <main className="main">
        <div className="searchbar">
          <span className="searchbar-icon">/&gt;</span>
          <input
            type="text"
            placeholder="Search e.g. 'informed consent', 'monitoring', '3.13', 'essential records'..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {activeCategory !== "All" && <LessonNotes category={activeCategory} />}

        <div className="result-count">
          {filtered.length} section{filtered.length !== 1 ? "s" : ""}
          {activeCategory !== "All" ? ` \u00b7 ${activeCategory}` : ""}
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
      </main>
    </div>
  );
}
