import React, { useState, useMemo, useEffect, useCallback } from "react";
import { marked } from "marked";
import sections from "./data/gcpSections.json";
import { notesByCourse, flashcardsByCourse } from "./notes.js";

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
      // areas = which exam area(s) the chapter belongs to.
      // PLACEHOLDERS: check each against your guide / SOCRA's outline.
      { folder: "01-ethics-guidelines", name: "1. Ethical Codes & Guidelines", areas: ["start-up"] },
      { folder: "02-federal-regulation-framework", name: "2. Federal Regulation Framework", areas: ["start-up"] },
      { folder: "03-irb-and-consent", name: "3. IRB & Consent", areas: ["start-up", "implementation"] },
      { folder: "04-protocol-and-essential-documents", name: "4. Protocol & Essential Documents", areas: ["start-up"] },
      { folder: "05-ind-and-ide-applications", name: "5. IND & IDE Applications", areas: ["start-up"] },
      { folder: "06-investigator-and-sponsor-responsibilities", name: "6. Investigator vs. Sponsor", areas: ["start-up", "implementation"] },
      { folder: "07-study-implementation", name: "7. Study Implementation", areas: ["implementation"] },
      { folder: "08-safety-and-reporting", name: "8. Safety & Reporting", areas: ["implementation"] },
      { folder: "09-quality-assurance-and-monitoring", name: "9. QA & Monitoring", areas: ["implementation"] },
      { folder: "10-study-closure", name: "10. Study Closure", areas: ["closure"] },
    ],
  },
};

// Exam-area tags (SOCRA's three tested areas). The first area's color also
// colors the chapter's tab dot, so color = exam area at a glance.
const AREAS = {
  "start-up": { label: "Start-Up", color: "#2f6b62" },
  implementation: { label: "Implementation", color: "#4b2e70" },
  closure: { label: "Closure", color: "#a84f39" },
};

function AreaTags({ areas }) {
  if (!areas?.length) return null;
  return (
    <span className="area-tags">
      {areas.map(
        (a) =>
          AREAS[a] && (
            <span key={a} className="area-tag" style={{ "--area-color": AREAS[a].color }}>
              {AREAS[a].label}
            </span>
          )
      )}
    </span>
  );
}

// fallback colors for tabs that have no --cat-<folder> color in App.css
const PALETTE = ["#35608d", "#4b2e70", "#56724b", "#a84f39", "#7a5c3e", "#c98a2c"];

const PDF_URL = "https://database.ich.org/sites/default/files/ICH_E6(R3)_Step4_FinalGuideline_2025_0106.pdf";

function categorySlug(cat) {
  return cat.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

marked.setOptions({ gfm: true, breaks: false });

// Callouts: a blockquote whose first line is   > 💡 **Some title**
// is shown as a highlighted box. In Typora it is just a normal quote.
marked.use({
  renderer: {
    blockquote(quote) {
      const m = quote.match(/^\s*<p>\s*💡\s*<strong>([^<]+)<\/strong>\s*(?:<br\s*\/?>)?\s*([\s\S]*?)<\/p>([\s\S]*)$/);
      if (!m) return `<blockquote>${quote}</blockquote>\n`;
      const [, title, firstLine, rest] = m;
      const intro = firstLine.trim() ? `<p>${firstLine.trim()}</p>` : "";
      return (
        `<aside class="callout">` +
        `<div class="callout-title"><span class="callout-icon" aria-hidden="true">💡</span>${title}</div>` +
        `<div class="callout-body">${intro}${rest}</div>` +
        `</aside>\n`
      );
    },
  },
});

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

function LessonNotes({ courseKey, category, activeSlug, onPick }) {
  const [open, setOpen] = useState(true);
  const subsections = notesByCourse[courseKey]?.[category.folder];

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
        <span className="lesson-notes-title">
          <span className="lesson-notes-label">✎ My notes</span>
          <AreaTags areas={category.areas} />
        </span>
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
                  onClick={() => onPick(s.slug)}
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

function shuffled(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Flashcard mode. Remount with a new `key` (course + deck) to reset the session.
function Flashcards({ cards, deckLabel, areas }) {
  const [queue, setQueue] = useState(() => shuffled(cards));
  const [flipped, setFlipped] = useState(false);
  const [gotIt, setGotIt] = useState(0);
  const total = cards.length;

  const current = queue[0];

  const answer = useCallback(
    (correct) => {
      if (!current) return;
      setQueue((q) => (correct ? q.slice(1) : [...q.slice(1), q[0]])); // missed cards come back at the end
      if (correct) setGotIt((n) => n + 1);
      setFlipped(false);
    },
    [current]
  );

  const restart = () => {
    setQueue(shuffled(cards));
    setGotIt(0);
    setFlipped(false);
  };

  // keyboard: Space/Enter = flip, 1 = missed, 2 = got it
  useEffect(() => {
    function onKey(e) {
      if (["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && e.key === "1") answer(false);
      else if (flipped && e.key === "2") answer(true);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipped, answer]);

  if (total === 0) {
    return (
      <div className="fc-empty">
        <div className="fc-empty-title">No flashcards in {deckLabel} yet</div>
        <p>
          At the bottom of any note, add a <code>## Flashcards</code> section with one card per
          line, written as <code>Question :: Answer</code>. Save the file and the cards appear here.
        </p>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="fc-done">
        <div className="fc-done-title">Deck finished</div>
        <p>
          You got all {total} card{total !== 1 ? "s" : ""} in {deckLabel}.
        </p>
        <button className="fc-btn fc-btn-primary" onClick={restart}>
          Study again
        </button>
      </div>
    );
  }

  return (
    <div className="fc">
      <div className="fc-meta">
        <span>
          {deckLabel} · {gotIt} of {total} learned · {queue.length} left <AreaTags areas={areas} />
        </span>
        <button className="fc-link" onClick={restart}>
          Shuffle &amp; restart
        </button>
      </div>
      <div className="fc-bar">
        <div className="fc-bar-fill" style={{ width: `${(gotIt / total) * 100}%` }} />
      </div>

      <button
        className={`fc-card ${flipped ? "flipped" : ""}`}
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? "Show question" : "Show answer"}
      >
        <span className="fc-side">{flipped ? "Answer" : "Question"}</span>
        <span
          className="fc-text"
          dangerouslySetInnerHTML={{ __html: marked.parseInline(flipped ? current.a : current.q) }}
        />
        <span className="fc-from">From: {current.from}</span>
      </button>

      {flipped ? (
        <div className="fc-actions">
          <button className="fc-btn" onClick={() => answer(false)}>
            Missed it (1)
          </button>
          <button className="fc-btn fc-btn-primary" onClick={() => answer(true)}>
            Got it (2)
          </button>
        </div>
      ) : (
        <div className="fc-actions">
          <button className="fc-btn fc-btn-primary" onClick={() => setFlipped(true)}>
            Show answer (Space)
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [courseKey, setCourseKey] = useState("gcp");
  const [query, setQuery] = useState("");
  const [activeFolder, setActiveFolder] = useState("All");
  const [mode, setMode] = useState("notes"); // "notes" | "cards"
  const [areaFilter, setAreaFilter] = useState(null); // null = all exam areas
  // sidebar section lists: which chapters are expanded, and which section is open in each chapter
  const [expanded, setExpanded] = useState({}); // { "socra/01-ethics-guidelines": true }
  const [activeSlugs, setActiveSlugs] = useState({}); // { "socra/01-ethics-guidelines": "02-nuremberg-code" }

  const course = COURSES[courseKey];
  const hasAllTab = course.hasReference || mode === "cards";
  const hasAreas = course.categories.some((c) => c.areas?.length);
  // chapters shown in the rail (filtered by the exam-area chips)
  const visibleCategories = course.categories.filter((c) => !areaFilter || c.areas?.includes(areaFilter));

  function switchCourse(key) {
    setCourseKey(key);
    setQuery("");
    setAreaFilter(null);
    // GCP opens on the "All Sections" overview; note-only courses open on their first tab
    setActiveFolder(COURSES[key].hasReference || mode === "cards" ? "All" : COURSES[key].categories[0].folder);
  }

  const chapterKey = (folder) => `${courseKey}/${folder}`;

  // click a chapter: open it, and expand its section list
  function selectChapter(folder) {
    setActiveFolder(folder);
    setExpanded((e) => ({ ...e, [chapterKey(folder)]: true }));
  }

  // click a section in the sidebar (or a sub-tab): open that note
  function pickSection(folder, slug) {
    setActiveFolder(folder);
    setActiveSlugs((a) => ({ ...a, [chapterKey(folder)]: slug }));
    setExpanded((e) => ({ ...e, [chapterKey(folder)]: true }));
  }

  function toggleExpanded(folder) {
    setExpanded((e) => ({ ...e, [chapterKey(folder)]: !e[chapterKey(folder)] }));
  }

  function pickArea(area) {
    setAreaFilter(area);
    const visible = course.categories.filter((c) => !area || c.areas?.includes(area));
    if (activeFolder !== "All" && !visible.some((c) => c.folder === activeFolder)) {
      setActiveFolder(visible[0]?.folder ?? (course.hasReference || mode === "cards" ? "All" : ""));
    }
  }

  function switchMode(next) {
    setMode(next);
    // note-only courses have no "All" view in notes mode, so fall back to the first tab
    if (next === "notes" && !course.hasReference && activeFolder === "All") {
      setActiveFolder(course.categories[0].folder);
    }
  }

  // flashcards for the selected deck ("All" = every folder in this course)
  const deckCards = useMemo(() => {
    const byFolder = flashcardsByCourse[courseKey] || {};
    if (activeFolder === "All") return visibleCategories.flatMap((c) => byFolder[c.folder] || []);
    return byFolder[activeFolder] || [];
  }, [courseKey, activeFolder, course, areaFilter]);

  const cardCount = (folder) => (flashcardsByCourse[courseKey]?.[folder] || []).length;
  const totalCards = visibleCategories.reduce((n, c) => n + cardCount(c.folder), 0);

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

        <div className="mode-switch" role="tablist" aria-label="Study mode">
          <button className={`mode-btn ${mode === "notes" ? "active" : ""}`} onClick={() => switchMode("notes")}>
            Notes
          </button>
          <button className={`mode-btn ${mode === "cards" ? "active" : ""}`} onClick={() => switchMode("cards")}>
            Flashcards
          </button>
        </div>

        {hasAreas && (
          <div className="area-filter" role="group" aria-label="Filter chapters by exam area">
            <button className={`area-chip ${areaFilter === null ? "active" : ""}`} onClick={() => pickArea(null)}>
              All areas
            </button>
            {Object.entries(AREAS).map(([key, a]) => (
              <button
                key={key}
                className={`area-chip ${areaFilter === key ? "active" : ""}`}
                style={{ "--area-color": a.color }}
                onClick={() => pickArea(areaFilter === key ? null : key)}
                aria-pressed={areaFilter === key}
              >
                {a.label}
              </button>
            ))}
          </div>
        )}

        {hasAllTab && (
          <button
            className={`tab ${activeFolder === "All" ? "active" : ""}`}
            style={{ "--tab-color": "var(--ink)" }}
            onClick={() => setActiveFolder("All")}
          >
            <span className="tab-dot" style={{ background: "var(--ink)" }} />
            <span className="tab-label">{mode === "cards" ? (areaFilter ? "All decks in area" : "All decks") : "All Sections"}</span>
            <span className="tab-count">{mode === "cards" ? totalCards : sections.length}</span>
          </button>
        )}

        {visibleCategories.map((c, i) => {
          const color = AREAS[c.areas?.[0]]?.color ?? `var(--cat-${c.folder}, ${PALETTE[i % PALETTE.length]})`;
          const notes = notesByCourse[courseKey]?.[c.folder] || [];
          const canExpand = mode === "notes" && notes.length > 1;
          const isOpen = canExpand && !!expanded[chapterKey(c.folder)];
          const openSlug = activeSlugs[chapterKey(c.folder)] || notes[0]?.slug;
          return (
            <div key={c.folder} className="chapter" style={{ "--tab-color": color }}>
              <button
                className={`tab ${activeFolder === c.folder ? "active" : ""} ${canExpand ? "has-chev" : ""}`}
                style={{ "--tab-color": color }}
                onClick={() => selectChapter(c.folder)}
              >
                <span className="tab-dot" />
                <span className="tab-main">
                  <span className="tab-label">{c.name}</span>
                  <AreaTags areas={c.areas} />
                </span>
                {mode === "cards" ? (
                  <span className="tab-count">{cardCount(c.folder)}</span>
                ) : (
                  course.hasReference && <span className="tab-count">{counts[c.name] || 0}</span>
                )}
              </button>

              {canExpand && (
                <button
                  className={`chev ${isOpen ? "open" : ""}`}
                  onClick={() => toggleExpanded(c.folder)}
                  aria-expanded={isOpen}
                  aria-label={`${isOpen ? "Collapse" : "Expand"} sections in ${c.name}`}
                >
                  ▸
                </button>
              )}

              {isOpen && (
                <ul className="subnav">
                  {notes.map((n) => (
                    <li key={n.slug}>
                      <button
                        className={`subnav-item ${activeFolder === c.folder && n.slug === openSlug ? "active" : ""}`}
                        onClick={() => pickSection(c.folder, n.slug)}
                      >
                        {n.title}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
        {areaFilter && visibleCategories.length === 0 && (
          <div className="rail-empty">No chapters are tagged {AREAS[areaFilter].label} yet.</div>
        )}
      </nav>

      <main className="main">
        {mode === "cards" && (
          <Flashcards
            key={`${courseKey}/${activeFolder}/${areaFilter}`}
            cards={deckCards}
            deckLabel={
              activeCategory
                ? activeCategory.name
                : areaFilter
                ? `${AREAS[areaFilter].label} chapters (all decks)`
                : `${course.label} (all decks)`
            }
            areas={activeCategory?.areas}
          />
        )}

        {mode === "notes" && course.hasReference && (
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

        {mode === "notes" && activeCategory && (
          <LessonNotes
            courseKey={courseKey}
            category={activeCategory}
            activeSlug={activeSlugs[chapterKey(activeCategory.folder)]}
            onPick={(slug) => pickSection(activeCategory.folder, slug)}
          />
        )}

        {mode === "notes" && course.hasReference && (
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
