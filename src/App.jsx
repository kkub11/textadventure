import { useState, useEffect, useRef, useCallback } from "react";
import GAME from "./prompts/wakingKingdom.js";

// ── Color Semantics ──────────────────────────────────────────────────────────
// #00FF9F  → environment / room descriptions (jade green)
// #FFD700  → objects / items you can interact with (gold)
// #FF6B35  → NPCs / characters (amber-orange)
// #00BFFF  → system messages / progress (electric blue)
// #FF4466  → danger / warnings / combat (rose-red)
// #C8A2FF  → inner thoughts / hints (soft purple)
// #FFFFFF  → player's own commands echoed back (white)
// #888888  → atmospheric flavor / secondary detail (dim gray)

const COLOR = {
  env:      "#00FF9F",
  item:     "#FFD700",
  npc:      "#FF6B35",
  system:   "#00BFFF",
  danger:   "#FF4466",
  hint:     "#C8A2FF",
  player:   "#FFFFFF",
  flavor:   "#888888",
};

function applyThemeColors(themeId) {
  const t = THEMES[themeId];
  if (!t?.colors) return;
  Object.assign(COLOR, t.colors);
}

// ── Prompt assembly (driven by GAME definition) ───────────────────────────

// Build the full "kitchen sink" prompt (used by the World Editor as default)
const DEFAULT_SYSTEM_PROMPT =
  GAME.intro +
  GAME.characterProgression.join("\n\n") + "\n\n" +
  GAME.middle +
  GAME.stages.map(s =>
    s.header + "\n\n" + s.puzzles.join("\n\n")
  ).join("\n\n") + "\n" +
  GAME.end;

// Build a focused prompt for the current stage + puzzle only
function buildDynamicPrompt(stageIndex, puzzleIndex) {
  const s = Math.max(0, Math.min(GAME.stages.length - 1, stageIndex));
  const stage = GAME.stages[s];
  const p = Math.max(0, Math.min(stage.puzzles.length - 1, puzzleIndex));
  return (
    GAME.intro +
    GAME.characterProgression[s] + "\n\n" +
    GAME.middle +
    stage.header + "\n\n" +
    stage.puzzles[p] + "\n" +
    GAME.end
  );
}




// localStorage keys — namespaced per game so multiple games don't collide
const STORAGE_KEY = GAME.storageKey + "_system_prompt";
const GAME_KEY    = GAME.storageKey + "_game";
const THEME_KEY   = GAME.storageKey + "_theme";

// ── Themes ────────────────────────────────────────────────────────────────────
// Each theme supplies CSS custom properties injected on .game-root[data-theme]
const THEMES = {
  terminal: {
    label: "Green Terminal",
    font: "'Share Tech Mono', monospace",
    colors: {
      env:    "#00FF9F",
      item:   "#FFD700",
      npc:    "#FF6B35",
      system: "#00BFFF",
      danger: "#FF4466",
      hint:   "#C8A2FF",
      player: "#FFFFFF",
      flavor: "#888888",
    },
    vars: {
      "--bg":          "#080c10",
      "--bg2":         "#0d1318",
      "--bg-tint":     "#00ff9f04",
      "--border":      "#00ff9f22",
      "--border2":     "#00ff9f11",
      "--accent":      "#00FF9F",
      "--accent-dim":  "#00ff9f66",
      "--accent-fade": "#00ff9f33",
      "--accent-hint": "#00ff9f44",
      "--text":        "#00FF9F",
      "--text-dim":    "#00ff9f88",
      "--player-text": "#ffffff",
      "--cursor-color":"#00FF9F",
      "--modal-border":"#C8A2FF44",
      "--modal-bg":    "#C8A2FF08",
      "--modal-accent":"#C8A2FF",
      "--modal-glow":  "#C8A2FF22",
      "--scanline":    "rgba(0,0,0,0.08)",
      "--glow-title":  "0 0 20px #00ff9f66, 0 0 40px #00ff9f33",
      "--glow-splash": "0 0 30px #00ff9f88",
    },
  },
  dark: {
    label: "Dark (Low Contrast)",
    font: "'Share Tech Mono', monospace",
    colors: {
      env:    "#88aacc",
      item:   "#aac080",
      npc:    "#cc9966",
      system: "#7799cc",
      danger: "#cc6677",
      hint:   "#9988bb",
      player: "#ccccee",
      flavor: "#666688",
    },
    vars: {
      "--bg":          "#0a0a0f",
      "--bg2":         "#111118",
      "--bg-tint":     "#8888ff04",
      "--border":      "#44446622",
      "--border2":     "#44446611",
      "--accent":      "#8888cc",
      "--accent-dim":  "#8888cc66",
      "--accent-fade": "#8888cc33",
      "--accent-hint": "#8888cc44",
      "--text":        "#aaaadd",
      "--text-dim":    "#8888cc88",
      "--player-text": "#ccccee",
      "--cursor-color":"#8888cc",
      "--modal-border":"#8888cc44",
      "--modal-bg":    "#8888cc08",
      "--modal-accent":"#aaaadd",
      "--modal-glow":  "#8888cc22",
      "--scanline":    "rgba(0,0,0,0.05)",
      "--glow-title":  "0 0 16px #8888cc44, 0 0 32px #8888cc22",
      "--glow-splash": "0 0 20px #8888cc55",
    },
  },
  hicontrast: {
    label: "High Contrast",
    font: "'Share Tech Mono', monospace",
    colors: {
      env:    "#ffffff",
      item:   "#ffff00",
      npc:    "#ff9900",
      system: "#00ffff",
      danger: "#ff4444",
      hint:   "#dd99ff",
      player: "#ffff88",
      flavor: "#aaaaaa",
    },
    vars: {
      "--bg":          "#000000",
      "--bg2":         "#0a0a0a",
      "--bg-tint":     "#ffffff04",
      "--border":      "#ffffff44",
      "--border2":     "#ffffff22",
      "--accent":      "#ffffff",
      "--accent-dim":  "#ffffffaa",
      "--accent-fade": "#ffffff66",
      "--accent-hint": "#ffffff55",
      "--text":        "#ffffff",
      "--text-dim":    "#ffffffcc",
      "--player-text": "#ffff88",
      "--cursor-color":"#ffffff",
      "--modal-border":"#ffffff55",
      "--modal-bg":    "#ffffff08",
      "--modal-accent":"#ffffff",
      "--modal-glow":  "#ffffff22",
      "--scanline":    "rgba(255,255,255,0.02)",
      "--glow-title":  "none",
      "--glow-splash": "none",
    },
  },
  amber: {
    label: "Amber CRT",
    font: "'Share Tech Mono', monospace",
    colors: {
      env:    "#ffcc44",
      item:   "#ffe066",
      npc:    "#ff9944",
      system: "#ffbb22",
      danger: "#ff5533",
      hint:   "#ffaa88",
      player: "#ffe680",
      flavor: "#aa7722",
    },
    vars: {
      "--bg":          "#0d0800",
      "--bg2":         "#180f00",
      "--bg-tint":     "#ff990004",
      "--border":      "#ff990022",
      "--border2":     "#ff990011",
      "--accent":      "#ffaa00",
      "--accent-dim":  "#ffaa0066",
      "--accent-fade": "#ffaa0033",
      "--accent-hint": "#ffaa0044",
      "--text":        "#ffaa00",
      "--text-dim":    "#ffaa0088",
      "--player-text": "#ffe680",
      "--cursor-color":"#ffaa00",
      "--modal-border":"#ffaa0044",
      "--modal-bg":    "#ffaa0008",
      "--modal-accent":"#ffaa00",
      "--modal-glow":  "#ffaa0022",
      "--scanline":    "rgba(0,0,0,0.12)",
      "--glow-title":  "0 0 20px #ffaa0066, 0 0 40px #ffaa0033",
      "--glow-splash": "0 0 30px #ffaa0088",
    },
  },
  parchment: {
    label: "Castle Parchment",
    font: "'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif",
    colors: {
      env:    "#2c5f2e",
      item:   "#8b5a00",
      npc:    "#8b2500",
      system: "#1a4a7a",
      danger: "#cc0000",
      hint:   "#5b2d8e",
      player: "#1a0a00",
      flavor: "#7a6050",
    },
    vars: {
      "--bg":          "#f5f0e8",
      "--bg2":         "#ede5d0",
      "--bg-tint":     "#8b6a2208",
      "--border":      "#8b6a2244",
      "--border2":     "#8b6a2222",
      "--accent":      "#6b3a1f",
      "--accent-dim":  "#6b3a1f99",
      "--accent-fade": "#6b3a1f55",
      "--accent-hint": "#6b3a1f44",
      "--text":        "#2c1a0e",
      "--text-dim":    "#6b3a1faa",
      "--player-text": "#1a0a00",
      "--cursor-color":"#6b3a1f",
      "--modal-border":"#8b6a2266",
      "--modal-bg":    "#8b6a2212",
      "--modal-accent":"#6b3a1f",
      "--modal-glow":  "#8b6a2222",
      "--scanline":    "rgba(0,0,0,0.0)",
      "--glow-title":  "none",
      "--glow-splash": "none",
    },
  },
};

function loadTheme() {
  try { return localStorage.getItem(THEME_KEY) || "terminal"; }
  catch { return "terminal"; }
}
function saveTheme(id) {
  try { localStorage.setItem(THEME_KEY, id); } catch {}
}

// Apply saved theme colors before first render
applyThemeColors(loadTheme());

function loadPrompt() {
  try { return localStorage.getItem(STORAGE_KEY) || DEFAULT_SYSTEM_PROMPT; }
  catch { return DEFAULT_SYSTEM_PROMPT; }
}
function savePrompt(p) {
  try { localStorage.setItem(STORAGE_KEY, p); } catch {}
}

// ── Parse colored markup from AI response ─────────────────────────────────────
const TAG_NAMES = "env|item|npc|sys|danger|hint|flavor";
const STRAY_TAGS = /<\/?[a-z][a-z0-9]*>/gi;

function tagColor(name) {
  return { env: COLOR.env, item: COLOR.item, npc: COLOR.npc, sys: COLOR.system, danger: COLOR.danger, hint: COLOR.hint, flavor: COLOR.flavor }[name];
}

function parseColored(text, inheritColor) {
  if (inheritColor === undefined) inheritColor = COLOR.env;
  const parts = [];
  const regex = new RegExp(`<(${TAG_NAMES})>([\\s\\S]*?)<\\/\\1>`, "g");
  let last = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) {
      const plain = text.slice(last, match.index).replace(STRAY_TAGS, "");
      if (plain) parts.push({ text: plain, color: inheritColor });
    }
    const color = tagColor(match[1]);
    const tag = match[1];
    // Recurse: inner tags inside this tag get their own color; plain text inside inherits this tag's color
    const inner = parseColored(match[2], color);
    // Promote plain inner segments to this tag's color/tag so highlight styles apply
    inner.forEach(p => parts.push(p.tag ? p : { ...p, color, tag }));
    last = regex.lastIndex;
  }
  if (last < text.length) {
    const plain = text.slice(last).replace(STRAY_TAGS, "");
    if (plain) parts.push({ text: plain, color: inheritColor });
  }
  return parts;
}

const SAVES_KEY = GAME.storageKey + "_saves";
const STAGE_LABELS = GAME.stages.map(s => s.label);

function serializeLines(lines) {
  return lines.map(l =>
    l.isPlayer
      ? { isPlayer: true, text: l.text, timestamp: l.timestamp }
      : { isPlayer: false, rawText: l.rawText, timestamp: l.timestamp }
  );
}

function deserializeLines(lines) {
  return lines.map(l => l.isPlayer ? l : { ...l, parts: parseColored(l.rawText) });
}

function makePreview(lines) {
  for (let i = lines.length - 1; i >= 0; i--) {
    const l = lines[i];
    if (!l.isPlayer && l.rawText) {
      const text = l.rawText.replace(/<[^>]+>/g, "").trim();
      if (text) return text.slice(0, 80) + (text.length > 80 ? "…" : "");
    }
  }
  return "";
}

// ── Game persistence ──────────────────────────────────────────────────────────
function saveGame(state) {
  try {
    localStorage.setItem(GAME_KEY, JSON.stringify({
      id: state.id,
      started: state.started,
      location: state.location,
      puzzle: state.puzzle ?? 0,
      history: state.history,
      cmdHistory: state.cmdHistory,
      lines: serializeLines(state.lines),
    }));
  } catch {}
}

function loadGame() {
  try {
    const raw = localStorage.getItem(GAME_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    return { ...s, lines: deserializeLines(s.lines) };
  } catch { return null; }
}

function loadSaves() {
  try { return JSON.parse(localStorage.getItem(SAVES_KEY) || "[]"); }
  catch { return []; }
}

function upsertSave(slot) {
  const saves = loadSaves();
  const idx = saves.findIndex(s => s.id === slot.id);
  if (idx >= 0) saves[idx] = slot;
  else saves.unshift(slot);
  try { localStorage.setItem(SAVES_KEY, JSON.stringify(saves)); } catch {}
}

function deleteSave(id) {
  const saves = loadSaves().filter(s => s.id !== id);
  try { localStorage.setItem(SAVES_KEY, JSON.stringify(saves)); } catch {}
}

// ── Inline markdown: **bold** and *italic* ────────────────────────────────────
function renderInlineMarkdown(text, baseKey) {
  const segments = [];
  const regex = /(\*\*(.+?)\*\*|\*(.+?)\*)/g;
  let last = 0, i = 0, match;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) segments.push(<span key={`${baseKey}-t${i++}`}>{text.slice(last, match.index)}</span>);
    if (match[2] !== undefined) segments.push(<strong key={`${baseKey}-b${i++}`}>{match[2]}</strong>);
    else                        segments.push(<em     key={`${baseKey}-e${i++}`}>{match[3]}</em>);
    last = regex.lastIndex;
  }
  if (last < text.length) segments.push(<span key={`${baseKey}-t${i}`}>{text.slice(last)}</span>);
  return segments;
}

// ── Single line of terminal output ───────────────────────────────────────────
function TermLine({ parts, isPlayer, timestamp }) {
  if (isPlayer) {
    return (
      <div className="term-line player-line">
        <span style={{ color: COLOR.flavor, marginRight: "8px", fontSize: "0.8em" }}>
          {timestamp}
        </span>
        <span style={{ color: COLOR.flavor, marginRight: "4px" }}>{">"}</span>
        <span style={{ color: COLOR.player, fontWeight: "bold" }}>{parts}</span>
      </div>
    );
  }
  return (
    <div className="term-line narrator-line">
      {parts.map((p, i) => {
        const isHighlight = p.tag === "sys" || p.tag === "danger";
        return (
          <span
            key={i}
            style={{
              color: p.color,
              fontWeight: isHighlight ? "bold" : "normal",
              textShadow: p.tag === "sys"
                ? `0 0 12px ${COLOR.system}88`
                : p.tag === "danger"
                ? `0 0 12px ${COLOR.danger}88`
                : p.tag === "item"
                ? `0 0 8px ${COLOR.item}44`
                : "none",
              display: "inline",
            }}
          >
            {renderInlineMarkdown(p.text, i)}
          </span>
        );
      })}
    </div>
  );
}

// ── Color legend ──────────────────────────────────────────────────────────────
function ColorLegend({ visible, onToggle }) {
  const entries = [
    { color: COLOR.env,    label: "Environment" },
    { color: COLOR.item,   label: "Item / Object" },
    { color: COLOR.npc,    label: "Character" },
    { color: COLOR.system, label: "Progress / System" },
    { color: COLOR.danger, label: "Danger" },
    { color: COLOR.hint,   label: "Inner Thought" },
    { color: COLOR.flavor, label: "Atmosphere" },
    { color: COLOR.player, label: "Your Command" },
  ];
  return (
    <div className="legend-container">
      <button className="legend-toggle" onClick={onToggle}>
        {visible ? "▼ LEGEND" : "▶ LEGEND"}
      </button>
      {visible && (
        <div className="legend-body">
          {entries.map(e => (
            <div key={e.label} className="legend-row">
              <span className="legend-swatch" style={{ background: e.color }} />
              <span style={{ color: "#aaa", fontSize: "0.75em" }}>{e.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Progress bar ─────────────────────────────────────────────────────────────
function ProgressBar({ location }) {
  return (
    <div className="progress-bar">
      {STAGE_LABELS.map((l, i) => (
        <div key={l} className={`progress-node ${i < location ? "done" : i === location ? "current" : "future"}`}>
          <div className="progress-dot" />
          <div className="progress-label">{l}</div>
        </div>
      ))}
      <div className="progress-line" style={{ width: `${(location / (STAGE_LABELS.length - 1)) * 100}%` }} />
    </div>
  );
}

// ── World Editor Panel ────────────────────────────────────────────────────────
function WorldEditor({ systemPrompt, onApprove, onClose, isModified }) {
  const [feedback, setFeedback] = useState("");
  const [draft, setDraft] = useState(null);     // proposed new prompt
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [view, setView] = useState("feedback"); // "feedback" | "diff" | "raw"

  const requestEdit = async () => {
    if (!feedback.trim()) return;
    setLoading(true); setError(""); setDraft(null);
    try {
      const res = await fetch("/api/anthropic/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "anthropic/claude-sonnet-4-5",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: `You are a game designer assistant. The player has feedback about the text adventure game world.

CURRENT SYSTEM PROMPT:
${systemPrompt}

PLAYER FEEDBACK:
${feedback}

Rewrite the system prompt to incorporate this feedback. Keep all the COLOR MARKUP SYSTEM rules and tag definitions EXACTLY as-is — never change those. Keep the overall structure. Only change what the feedback asks for. Return ONLY the new system prompt text, nothing else, no preamble, no explanation.`
          }]
        })
      });
      const data = await res.json();
      const text = data.content?.map(b => b.text || "").join("") || "";
      if (!text) throw new Error("Empty response");
      setDraft(text);
      setView("diff");
    } catch (e) {
      setError("Failed to generate edit: " + e.message);
    }
    setLoading(false);
  };

  // Simple line-level diff
  function renderDiff(oldText, newText) {
    const oldLines = oldText.split("\n");
    const newLines = newText.split("\n");
    const maxLen = Math.max(oldLines.length, newLines.length);
    const rows = [];
    for (let i = 0; i < maxLen; i++) {
      const o = oldLines[i] ?? "";
      const n = newLines[i] ?? "";
      if (o === n) {
        rows.push(<div key={i} className="diff-same">{n || " "}</div>);
      } else {
        if (o) rows.push(<div key={`o${i}`} className="diff-removed">− {o}</div>);
        if (n) rows.push(<div key={`n${i}`} className="diff-added">+ {n}</div>);
      }
    }
    return rows;
  }

  return (
    <div className="editor-overlay">
      <div className="editor-panel">
        <div className="editor-header">
          <span className="editor-title">⚙ WORLD EDITOR</span>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            {isModified && <span className="modified-badge">MODIFIED</span>}
            <button className="editor-close" onClick={onClose}>✕</button>
          </div>
        </div>

        <div className="editor-tabs">
          <button className={`etab ${view === "feedback" ? "active" : ""}`} onClick={() => setView("feedback")}>FEEDBACK</button>
          <button className={`etab ${view === "diff" ? "active" : ""}`} onClick={() => setView("diff")} disabled={!draft}>PROPOSED CHANGES</button>
          <button className={`etab ${view === "raw" ? "active" : ""}`} onClick={() => setView("raw")}>RAW PROMPT</button>
        </div>

        {view === "feedback" && (
          <div className="editor-body">
            <p className="editor-hint">
              Describe what feels off. Be specific — e.g. <em>"the market feels too modern"</em>, <em>"puzzles are too easy"</em>, <em>"I want more NPC dialogue"</em>.
            </p>
            <textarea
              className="editor-textarea"
              value={feedback}
              onChange={e => setFeedback(e.target.value)}
              placeholder="What would you like to change about the world?"
              rows={5}
            />
            {error && <div className="editor-error">{error}</div>}
            <div className="editor-actions">
              <button className="editor-btn primary" onClick={requestEdit} disabled={loading || !feedback.trim()}>
                {loading ? "THINKING..." : "GENERATE EDIT"}
              </button>
            </div>
          </div>
        )}

        {view === "diff" && draft && (
          <div className="editor-body">
            <p className="editor-hint">Review the proposed changes. Green = added/changed, red = removed.</p>
            <div className="diff-view">
              {renderDiff(systemPrompt, draft)}
            </div>
            <div className="editor-actions">
              <button className="editor-btn secondary" onClick={() => { setDraft(null); setView("feedback"); }}>
                REVISE FEEDBACK
              </button>
              <button className="editor-btn primary" onClick={() => onApprove(draft)}>
                ✓ APPROVE &amp; REGENERATE
              </button>
            </div>
          </div>
        )}

        {view === "raw" && (
          <div className="editor-body">
            <p className="editor-hint">Current active system prompt. You can edit directly — changes save on approval.</p>
            <textarea
              className="editor-textarea"
              value={draft ?? systemPrompt}
              onChange={e => setDraft(e.target.value)}
              rows={16}
            />
            <div className="editor-actions">
              <button className="editor-btn secondary" onClick={() => onApprove(DEFAULT_SYSTEM_PROMPT)}>
                RESET TO DEFAULT
              </button>
              <button className="editor-btn primary" onClick={() => onApprove(draft ?? systemPrompt)}>
                ✓ APPROVE &amp; REGENERATE
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Saves Panel ───────────────────────────────────────────────────────────────
function SavesPanel({ onClose, onLoad }) {
  const [saves, setSaves] = useState(() => loadSaves());

  const handleDelete = (id) => {
    deleteSave(id);
    setSaves(loadSaves());
  };

  return (
    <div className="editor-overlay">
      <div className="saves-panel">
        <div className="editor-header">
          <span className="editor-title">◈ SAVED GAMES</span>
          <button className="editor-close" onClick={onClose}>✕</button>
        </div>
        <div className="editor-body">
          {saves.length === 0 && (
            <p className="editor-hint">No saved games yet. Start a new game to create a save.</p>
          )}
          {saves.map(slot => (
            <div key={slot.id} className="save-slot">
              <div className="save-meta">
                <span className="save-date">{slot.savedAt}</span>
                <span className="save-stage">{STAGE_LABELS[slot.location] ?? `STAGE ${slot.location}`}</span>
                {slot.gameOver && (
                  <span className={`save-completed save-completed--${slot.gameOver}`}>
                    {slot.gameOver === "win" ? "✦ COMPLETED" : "✦ ENDED"}
                  </span>
                )}
              </div>
              <div className="save-preview">{slot.preview || "(no preview)"}</div>
              <div className="save-actions">
                <button className="editor-btn primary" onClick={() => { onLoad(slot); onClose(); }}>LOAD</button>
                <button className="editor-btn secondary" onClick={() => handleDelete(slot.id)}>DELETE</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Theme Panel ───────────────────────────────────────────────────────────────
function ThemePanel({ current, onSelect, onClose }) {
  return (
    <div className="editor-overlay">
      <div className="theme-panel">
        <div className="editor-header">
          <span className="editor-title">◐ THEME</span>
          <button className="editor-close" onClick={onClose}>✕</button>
        </div>
        <div className="editor-body" style={{ gap: 8 }}>
          {Object.entries(THEMES).map(([id, theme]) => (
            <button
              key={id}
              className={`theme-option ${current === id ? "active" : ""}`}
              onClick={() => { onSelect(id); onClose(); }}
            >
              <span className="theme-swatch" data-theme={id} />
              <span className="theme-label">{theme.label}</span>
              {current === id && <span className="theme-check">✓</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Main Game ─────────────────────────────────────────────────────────────────
const _savedGame = loadGame();

export default function TextAdventure() {
  const [lines, setLines] = useState(_savedGame?.lines ?? []);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(_savedGame?.started ?? false);
  const [gameOver, setGameOver] = useState(_savedGame?.gameOver ?? null); // null | "win" | "bad"
  const [location, setLocation] = useState(_savedGame?.location ?? 0);
  const [puzzle, setPuzzle] = useState(_savedGame?.puzzle ?? 0);
  const [saveId, setSaveId] = useState(_savedGame?.id ?? null);
  const [legendOpen, setLegendOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [savesOpen, setSavesOpen] = useState(false);
  const [themeId, setThemeId] = useState(loadTheme);
  const [themeOpen, setThemeOpen] = useState(false);
  const [history, setHistory] = useState(_savedGame?.history ?? []);
  const [cmdHistory, setCmdHistory] = useState(_savedGame?.cmdHistory ?? []);
  const [cmdIndex, setCmdIndex] = useState(-1);
  const [systemPrompt, setSystemPrompt] = useState(loadPrompt);
  const isModified = systemPrompt !== DEFAULT_SYSTEM_PROMPT;

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines]);

  useEffect(() => {
    if (started) inputRef.current?.focus();
  }, [started]);

  // Focus on mount if resuming a saved game (started is already true)
  useEffect(() => {
    if (started) inputRef.current?.focus();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-focus after each AI response (input was disabled during loading)
  useEffect(() => {
    if (!loading && started) inputRef.current?.focus();
  }, [loading, started]);

  useEffect(() => {
    if (!loading && started && saveId) {
      saveGame({ id: saveId, started, location, puzzle, gameOver, history, cmdHistory, lines });
      const savedAt = new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
      upsertSave({ id: saveId, savedAt, location, puzzle, gameOver, preview: makePreview(lines), started, history, cmdHistory, lines: serializeLines(lines) });
    }
  }, [loading, gameOver]); // eslint-disable-line react-hooks/exhaustive-deps

  const getTime = () =>
    new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });

  const detectLocation = useCallback((text, current) => {
    for (let i = GAME.stages.length - 1; i > 0; i--) {
      const patterns = GAME.stages[i].detectWith;
      if (patterns.some(p => new RegExp(p, "i").test(text))) return Math.max(current, i);
    }
    return current;
  }, []);

	/* From when old deepseek stopped working so maybe unnecessary extra stuff but keep cuz maybe better
  const callAPI = useCallback(async (msgs, prompt) => {
    try {
      // 1. Ensure you are targeting an OpenAI/OpenRouter compatible backend route 
      // If your backend proxy transforms the object, make sure it maps to OpenRouter's URL
      //const res = await fetch("/api/openrouter/v1/chat/completions", {
      const res = await fetch("/api/anthropic/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // 2. Use a valid OpenRouter model slug (e.g., deepseek-v4-flash or deepseek-v4-pro)
          model: "deepseek/deepseek-v4-flash",
          max_tokens: 1000,
          // 3. OpenRouter expects the system prompt inside the messages array, not a top-level 'system' key
          messages: [
            ...(prompt ? [{ role: "system", content: prompt }] : []),
            ...msgs
          ],
        }),
      });

      if (!res.ok) {
        // Expose the raw error from your proxy/OpenRouter instead of failing silently
        const errorText = await res.text();
        throw new Error(`API Error (${res.status}): ${errorText}`);
      }

      const data = await res.json();
    
      // 4. OpenRouter uses standard OpenAI response format parsing
      return data.choices?.[0]?.message?.content || "(No response)";

    } catch (error) {
      console.error("Connection or API Failure:", error);
      return `Error: ${error.message}`;
    }
  }, []);

*/
  const callAPI = useCallback(async (msgs, prompt) => {
    const res = await fetch("/api/anthropic/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: GAME.model,
        max_tokens: 1000,
        system: prompt,
        messages: msgs,
      }),
    });
    const data = await res.json();
    return data.content?.map(b => b.text || "").join("") || "(No response)";
  }, []);

  const sendMessage = useCallback(async (userText, overrideHistory = null, overridePrompt = null) => {
    if (loading) return;
    const ts = getTime();
    const activeHistory = overrideHistory ?? history;
    const activePrompt =
      overridePrompt ??
      (systemPrompt === DEFAULT_SYSTEM_PROMPT
        ? buildDynamicPrompt(location, puzzle)
        : systemPrompt);
    const newHistory = [...activeHistory, { role: "user", content: userText }];

    if (!overrideHistory) {
      setHistory(newHistory);
      setLines(prev => [...prev, { isPlayer: true, text: userText, timestamp: ts }]);
    }
    setLoading(true);

    try {
      const rawResponse = await callAPI(newHistory, activePrompt);
      const endMatch = rawResponse.match(/\[GAME_OVER:(win|bad)\]/);
      const puzzleComplete = /\[PUZZLE_COMPLETE\]/.test(rawResponse);
      const aiText = rawResponse
        .replace(/\[GAME_OVER:(win|bad)\]\s*/g, "")
        .replace(/\[PUZZLE_COMPLETE\]\s*/g, "")
        .trimEnd();
      const updatedHistory = [...newHistory, { role: "assistant", content: aiText }];
      setHistory(updatedHistory);

      const parts = parseColored(aiText);
      setLines(prev => [...prev, { isPlayer: false, parts, rawText: aiText, timestamp: getTime() }]);
      const newLocation = detectLocation(aiText, location);
      const stageAdvanced = newLocation !== location;
      setLocation(newLocation);
      if (stageAdvanced) {
        setPuzzle(0);
      } else if (puzzleComplete) {
        setPuzzle(prev => {
          const maxPuzzle = GAME.stages[location].puzzles.length - 1;
          return prev < maxPuzzle ? prev + 1 : prev;
        });
      }
      if (endMatch) setGameOver(endMatch[1]);
    } catch (err) {
      setLines(prev => [...prev, {
        isPlayer: false,
        parts: [{ text: `[Connection lost: ${err.message}]`, color: COLOR.danger }],
        timestamp: getTime()
      }]);
    }
    setLoading(false);
  }, [loading, history, systemPrompt, location, puzzle, callAPI, detectLocation]);

  const handleStart = () => {
    const newId = String(Date.now());
    setSaveId(newId);
    setSystemPrompt(DEFAULT_SYSTEM_PROMPT);
    savePrompt(DEFAULT_SYSTEM_PROMPT);
    setStarted(true);
    sendMessage("Loading world...", null, DEFAULT_SYSTEM_PROMPT);
  };

  const handleNewGame = useCallback(() => {
    const newId = String(Date.now());
    setSaveId(newId);
    try { localStorage.removeItem(GAME_KEY); } catch {}
    setSystemPrompt(DEFAULT_SYSTEM_PROMPT);
    savePrompt(DEFAULT_SYSTEM_PROMPT);
    setLines([]);
    setHistory([]);
    setCmdHistory([]);
    setCmdIndex(-1);
    setLocation(0);
    setPuzzle(0);
    setGameOver(null);
    setStarted(true);
    sendMessage("Loading world...", [], DEFAULT_SYSTEM_PROMPT);
    setTimeout(() => inputRef.current?.focus(), 0);
  }, [sendMessage]);

  const handleLoad = useCallback((slot) => {
    const restoredLines = deserializeLines(slot.lines);
    setSaveId(slot.id);
    setLines(restoredLines);
    setHistory(slot.history);
    setCmdHistory(slot.cmdHistory ?? []);
    setCmdIndex(-1);
    setLocation(slot.location);
    setPuzzle(slot.puzzle ?? 0);
    setGameOver(slot.gameOver ?? null);
    setStarted(true);
    saveGame({ id: slot.id, started: true, location: slot.location, puzzle: slot.puzzle ?? 0, gameOver: slot.gameOver ?? null, history: slot.history, cmdHistory: slot.cmdHistory ?? [], lines: slot.lines });
    setTimeout(() => inputRef.current?.focus(), 0);
  }, []);

  const handleSubmit = () => {
    const cmd = input.trim();
    if (!cmd || loading) return;
    if (cmd === "rrreload") {
      setInput("");
      const fresh = loadPrompt();
      setSystemPrompt(fresh);
      setLines(prev => [...prev, {
        isPlayer: false,
        rawText: `[ System prompt reloaded (${fresh === DEFAULT_SYSTEM_PROMPT ? "default" : "custom"}) ]`,
        parts: [{ text: `[ System prompt reloaded (${fresh === DEFAULT_SYSTEM_PROMPT ? "default" : "custom"}) ]`, color: COLOR.system, tag: "sys" }],
        timestamp: getTime(),
      }]);
      return;
    }
    setCmdHistory(prev => [cmd, ...prev.slice(0, 49)]);
    setCmdIndex(-1);
    setInput("");
    sendMessage(cmd);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") { handleSubmit(); return; }
    if (e.key === "ArrowUp") {
      const next = Math.min(cmdIndex + 1, cmdHistory.length - 1);
      setCmdIndex(next);
      setInput(cmdHistory[next] || "");
    }
    if (e.key === "ArrowDown") {
      const next = Math.max(cmdIndex - 1, -1);
      setCmdIndex(next);
      setInput(next === -1 ? "" : cmdHistory[next] || "");
    }
  };

  // Called when player approves a new prompt from the editor
  const handleApprovePrompt = useCallback(async (newPrompt) => {
    setEditorOpen(false);
    savePrompt(newPrompt);
    setSystemPrompt(newPrompt);

    // Find the last player command in history to regenerate from
    const lastPlayerIdx = [...history].reverse().findIndex(m => m.role === "user");
    if (lastPlayerIdx === -1 || history.length === 0) return;

    const lastPlayerCommand = [...history].reverse()[lastPlayerIdx].content;
    const historyUpToLastCommand = history.slice(0, history.length - 1 - lastPlayerIdx);

    // Strip the last AI response from lines and add a system note
    setLines(prev => {
      const withoutLastAI = prev.filter((_, i) => {
        // Remove lines after last player command
        const lastPlayerLineIdx = [...prev].map(l => l.isPlayer).lastIndexOf(true);
        return i <= lastPlayerLineIdx;
      });
      return [
        ...withoutLastAI,
        { isPlayer: false, rawText: "[ World updated — regenerating... ]", parts: [{ text: "[ World updated — regenerating... ]", color: COLOR.system, tag: "sys" }], timestamp: getTime() }
      ];
    });

    setHistory(historyUpToLastCommand);

    // Small delay so the note renders
    await new Promise(r => setTimeout(r, 400));
    await sendMessage(lastPlayerCommand, historyUpToLastCommand, newPrompt);
  }, [history, sendMessage]);

  const theme = THEMES[themeId] ?? THEMES.terminal;
  const themeStyle = Object.fromEntries(Object.entries(theme.vars).map(([k, v]) => [k, v]));
  themeStyle["--font"] = theme.font;

  const handleSelectTheme = (id) => {
    applyThemeColors(id);
    setThemeId(id);
    saveTheme(id);
    // Re-parse stored rawText so part colors reflect new theme
    setLines(prev => prev.map(l =>
      l.isPlayer ? l : { ...l, parts: parseColored(l.rawText) }
    ));
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=VT323&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        body, html {
          background: var(--bg);
          color: var(--text);
          font-family: var(--font);
          height: 100%;
        }

        .game-root {
          height: 100vh;
          display: flex;
          flex-direction: column;
          background: var(--bg);
          background-image:
            radial-gradient(ellipse at 50% 0%, var(--accent-fade) 0%, transparent 70%),
            repeating-linear-gradient(
              0deg,
              transparent,
              transparent 2px,
              var(--bg-tint) 2px,
              var(--bg-tint) 4px
            );
          overflow: hidden;
        }

        .header {
          border-bottom: 1px solid var(--border);
          padding: 12px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
          flex-shrink: 0;
          background: var(--bg);
          z-index: 10;
        }

        .title-block { display: flex; flex-direction: column; }

        .game-title {
          font-family: var(--font);
          font-size: 2em;
          color: var(--accent);
          text-shadow: var(--glow-title);
          letter-spacing: 3px;
          line-height: 1;
        }

        .game-sub {
          font-size: 0.65em;
          color: var(--accent-dim);
          letter-spacing: 4px;
          margin-top: 2px;
        }

        .header-right {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .status-dot {
          width: 8px; height: 8px; border-radius: 50%;
          background: var(--accent);
          box-shadow: 0 0 8px var(--accent);
          animation: pulse 2s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }

        .editor-btn-header {
          background: transparent; border: 1px solid var(--accent-hint); color: var(--text-dim);
          font-family: var(--font); font-size: 0.7em; letter-spacing: 2px;
          padding: 4px 12px; cursor: pointer; transition: all 0.2s; position: relative;
        }
        .editor-btn-header:hover { border-color: var(--accent); color: var(--accent); }
        .editor-btn-header.modified { border-color: var(--modal-accent); color: var(--modal-accent); opacity: 0.7; }
        .editor-btn-header.modified:hover { opacity: 1; }
        .modified-pip {
          position: absolute; top: -3px; right: -3px;
          width: 6px; height: 6px; border-radius: 50%;
          background: var(--modal-accent); box-shadow: 0 0 6px var(--modal-accent);
        }

        /* Progress bar */
        .progress-bar {
          display: flex;
          align-items: center;
          position: relative;
          padding: 10px 24px;
          border-bottom: 1px solid var(--border2);
          background: var(--bg-tint);
          overflow: hidden;
          flex-shrink: 0;
        }

        .progress-line {
          position: absolute;
          left: 24px;
          top: 50%;
          height: 1px;
          background: linear-gradient(90deg, var(--accent), var(--accent-fade));
          transition: width 1s ease;
          z-index: 0;
        }

        .progress-node {
          display: flex;
          flex-direction: column;
          align-items: center;
          flex: 1;
          z-index: 1;
          gap: 4px;
        }

        .progress-dot {
          width: 10px; height: 10px;
          border-radius: 50%;
          border: 2px solid var(--accent-hint);
          background: var(--bg);
          transition: all 0.5s;
        }

        .progress-node.done .progress-dot {
          background: var(--accent);
          border-color: var(--accent);
          box-shadow: 0 0 8px var(--accent);
        }

        .progress-node.current .progress-dot {
          background: transparent;
          border-color: var(--accent);
          box-shadow: 0 0 12px var(--accent);
          animation: pulse 1.2s infinite;
        }

        .progress-label {
          font-size: 0.55em;
          letter-spacing: 1px;
          color: var(--accent-hint);
          transition: color 0.5s;
        }

        .progress-node.done .progress-label { color: var(--accent-dim); }
        .progress-node.current .progress-label { color: var(--accent); }

        /* Terminal */
        .terminal {
          flex: 1;
          overflow-y: auto;
          padding: 20px 24px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          scrollbar-width: thin;
          scrollbar-color: var(--border) transparent;
          min-height: 0;
        }

        .terminal::-webkit-scrollbar { width: 4px; }
        .terminal::-webkit-scrollbar-thumb { background: var(--accent-fade); border-radius: 2px; }

        .term-line {
          line-height: 1.6;
          font-size: 0.92em;
          max-width: 800px;
          animation: fadein 0.3s ease;
        }

        @keyframes fadein {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: none; }
        }

        .player-line {
          opacity: 0.9;
          margin-top: 4px;
        }

        /* Splash */
        .splash {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          gap: 20px;
          padding: 40px;
        }

        .splash-title {
          font-family: var(--font);
          font-size: 4em;
          color: var(--accent);
          text-shadow: var(--glow-splash);
          letter-spacing: 6px;
          line-height: 1;
        }

        .splash-sub {
          color: var(--text-dim);
          font-size: 0.85em;
          letter-spacing: 3px;
          max-width: 480px;
          line-height: 1.7;
        }

        .splash-detail {
          font-size: 0.72em;
          color: var(--accent-hint);
          max-width: 400px;
          line-height: 1.8;
        }

        .start-btn {
          background: transparent;
          border: 1px solid var(--accent);
          color: var(--accent);
          font-family: var(--font);
          font-size: 1em;
          letter-spacing: 4px;
          padding: 12px 40px;
          cursor: pointer;
          transition: all 0.2s;
          text-shadow: 0 0 8px var(--accent);
          box-shadow: 0 0 16px var(--accent-fade);
          margin-top: 8px;
        }

        .start-btn:hover {
          background: var(--bg-tint);
          box-shadow: 0 0 32px var(--accent-hint);
        }

        /* Input area */
        .input-area {
          border-top: 1px solid var(--border);
          padding: 12px 24px;
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--bg-tint);
          flex-shrink: 0;
        }

        .prompt-arrow {
          color: var(--accent);
          font-size: 1.2em;
          text-shadow: 0 0 8px var(--accent);
          flex-shrink: 0;
        }

        .cmd-input {
          flex: 1;
          background: transparent;
          border: none;
          outline: none;
          color: var(--player-text);
          font-family: var(--font);
          font-size: 0.95em;
          caret-color: var(--cursor-color);
        }

        .cmd-input::placeholder { color: var(--accent-fade); }

        .send-btn {
          background: transparent;
          border: 1px solid var(--accent-fade);
          color: var(--text-dim);
          font-family: var(--font);
          font-size: 0.75em;
          letter-spacing: 2px;
          padding: 6px 14px;
          cursor: pointer;
          transition: all 0.2s;
          flex-shrink: 0;
        }

        .send-btn:hover:not(:disabled) {
          border-color: var(--accent);
          color: var(--accent);
        }

        .send-btn:disabled { opacity: 0.3; cursor: not-allowed; }

        /* Loading cursor */
        .loading-cursor {
          display: inline-block;
          width: 10px; height: 1.1em;
          background: var(--accent);
          animation: blink 0.7s step-end infinite;
          vertical-align: text-bottom;
          margin-left: 4px;
        }

        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }

        /* Legend */
        .legend-container {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
        }

        .legend-toggle {
          background: transparent;
          border: none;
          color: var(--accent-hint);
          font-family: var(--font);
          font-size: 0.7em;
          letter-spacing: 2px;
          cursor: pointer;
          padding: 2px 0;
        }

        .legend-toggle:hover { color: var(--accent); }

        .legend-body {
          display: flex;
          flex-direction: column;
          gap: 3px;
          margin-top: 6px;
          background: var(--bg2);
          border: 1px solid var(--border);
          padding: 8px 12px;
          border-radius: 2px;
        }

        .legend-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .legend-swatch {
          width: 8px; height: 8px;
          border-radius: 50%;
          flex-shrink: 0;
        }

        /* Scanline overlay */
        .game-root::after {
          content: '';
          pointer-events: none;
          position: fixed;
          inset: 0;
          background: repeating-linear-gradient(
            0deg,
            transparent,
            transparent 3px,
            var(--scanline) 3px,
            var(--scanline) 4px
          );
          z-index: 999;
        }

        .help-strip {
          font-size: 0.68em;
          color: var(--accent-fade);
          letter-spacing: 2px;
          padding: 0 24px 8px;
        }

        /* ── Modals (World Editor, Saves, Theme) ── */
        .editor-overlay {
          position: fixed; inset: 0; background: rgba(0,0,0,0.75);
          display: flex; align-items: center; justify-content: center; z-index: 1000;
          backdrop-filter: blur(4px); animation: fadein 0.15s ease;
        }
        .editor-panel {
          background: var(--bg2); border: 1px solid var(--modal-border);
          box-shadow: 0 0 40px var(--modal-glow); width: min(720px, 95vw);
          max-height: 85vh; display: flex; flex-direction: column;
          font-family: var(--font);
        }
        .editor-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 12px 20px; border-bottom: 1px solid var(--modal-border);
          background: var(--modal-bg);
        }
        .editor-title { color: var(--modal-accent); font-size: 0.85em; letter-spacing: 3px; text-shadow: 0 0 12px var(--modal-glow); }
        .editor-close {
          background: transparent; border: none; color: var(--modal-accent); opacity: 0.5;
          font-size: 1em; cursor: pointer; padding: 0 4px;
        }
        .editor-close:hover { opacity: 1; }
        .modified-badge {
          font-size: 0.65em; letter-spacing: 2px; color: var(--modal-accent); opacity: 0.7;
          border: 1px solid var(--modal-border); padding: 2px 8px;
        }
        .editor-tabs { display: flex; border-bottom: 1px solid var(--modal-border); }
        .etab {
          background: transparent; border: none; border-right: 1px solid var(--modal-border);
          color: var(--modal-accent); opacity: 0.4; font-family: var(--font);
          font-size: 0.72em; letter-spacing: 2px; padding: 8px 16px; cursor: pointer; transition: all 0.15s;
        }
        .etab:hover { opacity: 0.7; }
        .etab.active { opacity: 1; background: var(--modal-bg); border-bottom: 1px solid var(--modal-accent); }
        .etab:disabled { opacity: 0.2; cursor: not-allowed; }
        .editor-body { padding: 16px 20px; display: flex; flex-direction: column; gap: 12px; overflow-y: auto; }
        .editor-hint { font-size: 0.75em; color: var(--modal-accent); opacity: 0.5; line-height: 1.6; }
        .editor-hint em { opacity: 0.8; font-style: normal; }
        .editor-textarea {
          background: var(--bg); border: 1px solid var(--modal-border); color: var(--text);
          font-family: var(--font); font-size: 0.8em; padding: 10px;
          resize: vertical; outline: none; line-height: 1.6; min-height: 80px;
        }
        .editor-textarea:focus { border-color: var(--modal-accent); opacity: 0.7; }
        .editor-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 4px; }
        .editor-btn {
          background: transparent; font-family: var(--font);
          font-size: 0.75em; letter-spacing: 2px; padding: 8px 20px; cursor: pointer; transition: all 0.2s;
        }
        .editor-btn.primary { border: 1px solid var(--modal-accent); color: var(--modal-accent); }
        .editor-btn.primary:hover:not(:disabled) { background: var(--modal-bg); box-shadow: 0 0 16px var(--modal-glow); }
        .editor-btn.secondary { border: 1px solid var(--modal-border); color: var(--modal-accent); opacity: 0.5; }
        .editor-btn.secondary:hover { opacity: 0.8; }
        .editor-btn:disabled { opacity: 0.3; cursor: not-allowed; }
        .editor-error { color: #FF4466; font-size: 0.75em; }

        .diff-view {
          background: var(--bg); border: 1px solid var(--modal-border); padding: 10px;
          font-size: 0.78em; line-height: 1.7; overflow-y: auto; max-height: 340px;
          white-space: pre-wrap; word-break: break-word;
        }
        .diff-same { color: var(--modal-accent); opacity: 0.25; }
        .diff-added { color: var(--accent); background: var(--bg-tint); }
        .diff-removed { color: #FF4466; background: #ff446610; text-decoration: line-through; }

        /* Saves */
        .save-slot {
          border: 1px solid var(--modal-border); padding: 12px 14px;
          display: flex; flex-direction: column; gap: 6px;
          transition: border-color 0.15s;
        }
        .save-slot:hover { border-color: var(--modal-accent); opacity: 0.8; }
        .save-meta { display: flex; gap: 12px; align-items: center; }
        .save-date { font-size: 0.72em; color: var(--modal-accent); opacity: 0.7; letter-spacing: 1px; }
        .save-stage {
          font-size: 0.65em; letter-spacing: 2px; color: var(--accent);
          border: 1px solid var(--accent-fade); padding: 1px 7px; opacity: 0.8;
        }
        .save-preview { font-size: 0.75em; color: var(--text-dim); line-height: 1.5; }
        .save-actions { display: flex; gap: 8px; margin-top: 4px; }
        .save-completed {
          font-size: 0.65em; font-weight: bold; letter-spacing: 1px;
          padding: 2px 8px; border-radius: 99px;
          background: #f5d90a; color: #111; border: none;
        }
        .save-completed--bad { background: #d0d0d0; }

        /* Saves panel */
        .saves-panel {
          background: var(--bg2);
          border: 2px solid var(--modal-accent);
          border-radius: 14px;
          box-shadow: 0 12px 48px rgba(0,0,0,0.7);
          width: min(480px, 92vw);
          max-height: 80vh;
          display: flex; flex-direction: column;
          font-family: var(--font);
          overflow: hidden;
        }
        .saves-panel .editor-header {
          background: var(--bg);
          border-bottom: 1px solid var(--modal-accent);
        }
        .saves-panel .editor-body {
          overflow-y: auto;
        }

        /* Theme picker */
        .theme-panel {
          background: var(--bg2);
          border: 2px solid var(--modal-accent);
          border-radius: 14px;
          box-shadow: 0 12px 48px rgba(0,0,0,0.7);
          width: min(320px, 92vw);
          display: flex; flex-direction: column;
          font-family: var(--font);
          overflow: hidden;
        }
        .theme-panel .editor-header {
          background: var(--bg);
          border-bottom: 1px solid var(--modal-accent);
        }
        .theme-option {
          display: flex; align-items: center; gap: 12px;
          background: transparent; border: none; border-top: 1px solid var(--modal-border);
          color: var(--text); font-family: var(--font); font-size: 0.8em;
          letter-spacing: 1px; padding: 11px 16px; cursor: pointer;
          transition: all 0.15s; text-align: left; width: 100%;
        }
        .theme-option:first-child { border-top: none; }
        .theme-option:hover { background: var(--modal-bg); color: var(--modal-accent); }
        .theme-option.active { background: var(--modal-bg); color: var(--modal-accent); }
        .theme-label { flex: 1; }
        .theme-check { color: var(--modal-accent); font-size: 0.9em; }
        .theme-swatch {
          width: 14px; height: 14px; border-radius: 50%; flex-shrink: 0; border: 1px solid #fff2;
        }
        .theme-swatch[data-theme="terminal"] { background: #00FF9F; }
        .theme-swatch[data-theme="dark"]     { background: #8888cc; }
        .theme-swatch[data-theme="hicontrast"]{ background: #ffffff; }
        .theme-swatch[data-theme="amber"]    { background: #ffaa00; }
        .theme-swatch[data-theme="parchment"]{ background: #6b3a1f; }

        /* Game over bar */
        .game-over-bar {
          border-top: 1px solid var(--modal-accent);
          padding: 16px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          background: var(--modal-bg);
          flex-shrink: 0;
          flex-wrap: wrap;
        }
        .game-over-label {
          color: var(--modal-accent);
          font-size: 0.85em;
          letter-spacing: 4px;
          text-shadow: 0 0 12px var(--modal-glow);
        }
        .game-over-actions {
          display: flex;
          gap: 10px;
        }
      `}</style>

      <div className="game-root" style={themeStyle} onClick={() => !editorOpen && !savesOpen && !themeOpen && inputRef.current?.focus()}>
        <div className="header">
          <div className="title-block">
            <div className="game-title">{GAME.title}</div>
            <div className="game-sub">A TEXT ADVENTURE · AI WORLD ENGINE</div>
          </div>
          <div className="header-right">
            {started && <div className="status-dot" />}
            {started && (
              <button
                className={`editor-btn-header ${isModified ? "modified" : ""}`}
                onClick={() => setEditorOpen(true)}
              >
                ⚙ WORLD
                {isModified && <span className="modified-pip" />}
              </button>
            )}
            {started && (
              <button className="editor-btn-header" onClick={handleNewGame}>
                ↺ NEW GAME
              </button>
            )}
            <button className="editor-btn-header" onClick={() => setSavesOpen(true)}>
              ◈ SAVES
            </button>
            <button className="editor-btn-header" onClick={() => setThemeOpen(true)}>
              ◐ THEME
            </button>
            <ColorLegend visible={legendOpen} onToggle={() => setLegendOpen(v => !v)} />
          </div>
        </div>

        {started && <ProgressBar location={location} />}

        {!started ? (
          <div className="splash">
            <div className="splash-title" style={{ whiteSpace: "pre-line" }}>{GAME.title}</div>
            <div className="splash-sub" style={{ whiteSpace: "pre-line" }}>{GAME.tagline}</div>
            {GAME.splashDetail && <div className="splash-detail" style={{ whiteSpace: "pre-line" }}>{GAME.splashDetail}</div>}
            <button className="start-btn" onClick={handleStart}>{GAME.startLabel}</button>
          </div>
        ) : (
          <>
            <div className="terminal">
              {lines.map((line, i) =>
                line.isPlayer
                  ? <TermLine key={i} isPlayer timestamp={line.timestamp} parts={line.text} />
                  : <TermLine key={i} parts={line.parts} timestamp={line.timestamp} />
              )}
              {loading && (
                <div className="term-line narrator-line" style={{ color: COLOR.env }}>
                  <span className="loading-cursor" />
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {gameOver ? (
              <div className="game-over-bar">
                <span className="game-over-label">
                  {gameOver === "win"
                    ? (GAME.gameOverWin ?? "✦ VICTORY ✦")
                    : (GAME.gameOverBad ?? "✦ THE WORLD FALLS SILENT ✦")}
                </span>
                <div className="game-over-actions">
                  <button className="editor-btn primary" onClick={handleNewGame}>↺ NEW GAME</button>
                  <button className="editor-btn secondary" onClick={() => { setStarted(false); setGameOver(null); setLines([]); setHistory([]); setCmdHistory([]); setLocation(0); setPuzzle(0); try { localStorage.removeItem(GAME_KEY); } catch {} }}>⌂ MAIN MENU</button>
                </div>
              </div>
            ) : (
              <>
                <div className="help-strip">
                  ↑↓ command history &nbsp;·&nbsp; try: look, examine [thing], talk to [person], ask Serafine about [topic] &nbsp;·&nbsp; ⚙ WORLD to edit the world
                </div>
                <div className="input-area">
                  <span className="prompt-arrow">›</span>
                  <input
                    ref={inputRef}
                    className="cmd-input"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="what do you do?"
                    disabled={loading}
                    autoFocus
                  />
                  <button
                    className="send-btn"
                    onClick={handleSubmit}
                    disabled={loading || !input.trim()}
                  >
                    ENTER
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>

      {editorOpen && (
        <WorldEditor
          systemPrompt={systemPrompt}
          isModified={isModified}
          onClose={() => setEditorOpen(false)}
          onApprove={handleApprovePrompt}
        />
      )}
      {savesOpen && (
        <SavesPanel
          onClose={() => setSavesOpen(false)}
          onLoad={handleLoad}
        />
      )}
      {themeOpen && (
        <ThemePanel
          current={themeId}
          onSelect={handleSelectTheme}
          onClose={() => setThemeOpen(false)}
        />
      )}
    </>
  );
}
