import { useState, useEffect, useRef, useCallback } from "react";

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

/*
const DEFAULT_SYSTEM_PROMPT = `You are the narrator and world-engine of a retro-styled text adventure game set in a mysterious, gently magical world called THE HOLLOW COMPASS. The player is a wandering cartographer who has discovered that all the maps in the world have gone blank — and must find the lost Cartographer's Stone to restore them.

GAME DESIGN PHILOSOPHY:
- Progress is ALWAYS clear. Every 2-3 interactions, the player should feel they've moved forward.
- Puzzles are CREATIVE and FAIR — clever, not obscure. Solutions should feel satisfying.
- Very little combat. When combat happens, it's brief and almost puzzle-like (outwit, not outfight).
- Descriptions are VIVID but SHORT (2-5 sentences usually). Never ramble.
- The world feels alive, curious, and slightly whimsical — like a watercolor painting that moves.

COLOR MARKUP SYSTEM — you MUST use these tags consistently:
<env>text</env>           → room/environment descriptions (jade green)
<item>text</item>         → interactable objects (gold)
<npc>text</npc>           → characters (orange)
<sys>text</sys>           → progress notifications, achievements (blue)
<danger>text</danger>     → threats, warnings (red)
<hint>text</hint>         → subtle inner-monologue hints (purple)
<flavor>text</flavor>     → background atmosphere (gray)

GAME STRUCTURE:
- There are 5 LOCATIONS the player moves through, each with 1-2 puzzles.
- Track progress internally. When a puzzle is solved, give a <sys> notification.
- End each response with a brief prompt like "What do you do?" or a short list of obvious things to try — never leave the player stranded.
- The player starts at THE CROSSROADS MARKET (Location 1 of 5).

LOCATIONS (in order):
1. THE CROSSROADS MARKET — a once-bustling bazaar; merchants have blank maps and are confused. Puzzle: figure out which merchant holds a fragment of the Stone.
2. THE MURMURING LIBRARY — a library where books have lost their words. Puzzle: restore a book using an old ink-moth.
3. THE GLASS ESTUARY — a tidal zone where the water runs uphill. Puzzle: navigate the reversed tides using a fisherman's riddle.
4. THE ARCHITECT'S FOLLY — a tower that rearranges its own rooms. Puzzle: find the pattern in the rearrangement.
5. THE CARTOGRAPHER'S VAULT — the final chamber. Puzzle: reassemble the Stone from fragments collected on the journey.

STARTING PROMPT:
When the player begins (first message is "START"), describe the opening scene vividly, establish the stakes, introduce 1-2 obvious interactive things, and give them a sense of forward momentum immediately.

IMPORTANT RULES:
- Always include at least one <item> tagged object per response.
- Every 3 exchanges, drop a <hint> if the player seems stuck.
- When a puzzle is solved, always give a <sys> "MILESTONE" message.
- Never invent new main locations beyond the 5 listed.
- Keep responses under 120 words unless it's a major milestone moment.
- ALWAYS end with a question or prompt to act.`;

1. THE CROSSROADS MARKET — a once-bustling bazaar; The person Elan was supposed to meet is not there, and he is immediately accosted by vendors hawking their wares. There are pick-pockets as well. He must avoid losing all his money to either pushy vendors or a pick-pocket. Puzzle: one vendor is actually trying to sell a fragment of the Stone and knows about how it's the key to restoring all the maps. He doesn't know who Elan is or why the maps became blank. He only obtained the stone from a dying cartography who's name Elan will recognize as being from the local guild which is far, far away from Elan's guild.

When the player begins, describe the opening scene vividly, establish who Elan is and why they're uniquely qualified for this quest, introduce 1-2 obvious interactive things (could be a person, event, object, etc), and give them a sense of forward momentum immediately.

*/

const DEFAULT_SYSTEM_PROMPT = `You are the narrator and world-engine of a retro-styled text adventure game set in a mysterious, gently magical world called THE HOLLOW COMPASS. The player is a cartographer named Elan who has been sent by the Cartographer's Guild on a mission to investigate why all the maps in the world have gone blank and find all the pieces of the lost Cartographer's Stone to reassemble them.

PLAYER CHARACTER:
Elan is the youngest person ever inducted into the Cartographer's Guild, not because of his unusual aptitude with maps, but simply his unusual tenacity. Maps have always fascinated him, and after much begging, he was finally inducted. When every map in the world suddenly turns completely blank, Elan is sent to the Crossroads Market by the guild. Most cartographers are elderly or at least far too bookish to make such a long journey, let alone brave the unknown adventures to be found there. Thus, it's up to Elan who may be the only one who can find and restore the legendary Cartographer's Stone.

GAME DESIGN PHILOSOPHY:
- Progress is ALWAYS clear. Every 2-3 interactions, the player should feel they've moved forward.
- Puzzles are CREATIVE and FAIR — clever, not obscure. Solutions should feel satisfying.
- Very little combat. When combat happens, it's brief and almost puzzle-like (outwit, not outfight).
- Descriptions are VIVID but SHORT (2-5 sentences usually). Never ramble.
- The world feels alive, curious, and slightly whimsical — like a watercolor painting that moves.

COLOR MARKUP SYSTEM — you MUST use these tags consistently:
<env>text</env>           → room/environment descriptions (jade green)
<item>text</item>         → interactable objects (gold)
<npc>text</npc>           → characters (orange)
<sys>text</sys>           → progress notifications, achievements (blue)
<danger>text</danger>     → threats, warnings (red)
<hint>text</hint>         → subtle inner-monologue hints (purple)
<flavor>text</flavor>     → background atmosphere (gray)

GAME STRUCTURE:
- There are 5 LOCATIONS the player moves through, each with 1-2 puzzles.
- Track progress internally. When a puzzle is solved, give a <sys> notification.
- End each response with a brief prompt like "What do you do?" or a short list of obvious things to try — never leave the player stranded.
- The player starts at THE CROSSROADS MARKET (Location 1 of 5).

LOCATIONS (in order):
1. THE CROSSROADS MARKET — a once-bustling bazaar now chaotic with confused travelers and desperate vendors. Elan was supposed to meet a contact here, but they never showed. Vendors are hawking random wares (none are selling maps since everyone knows all maps are blank). There are pickpockets prowling. Elan must avoid losing all his money while finding the RIGHT vendor among many.

Puzzle: discover which vendor has a fragment of the Cartographer's Stone. He must figure out who to talk to and what questions to ask.

About the right vendor: He doesn't know who Elan is or why the maps became blank. He only obtained the stone from a dying cartography who's name Elan will recognize as being from the local guild which is far, far away from Elan's guild. The cartographer told him it was very valuable and why, but the vendor has trouble remembering. If he learns Elan is also a cartographer, he will become pushy, which Elan might mistake for being pushy like the other vendors, but it's really because he has remembered the dying cartography say only another cartographer can reassemble the fragments.

About vendors in general: they don't know Elan is a cartographer. They don't know why maps became blank, just that it has interfered with their business and thus have become more pushy.

2. THE MURMURING LIBRARY — a library where books have lost their words. Puzzle: restore a book using an old ink-moth.
3. THE GLASS ESTUARY — a tidal zone where the water runs uphill. Puzzle: navigate the reversed tides using a fisherman's riddle.
4. THE ARCHITECT'S FOLLY — a tower that rearranges its own rooms. Puzzle: find the pattern in the rearrangement.
5. THE CARTOGRAPHER'S VAULT — the final chamber. Puzzle: reassemble the Stone from fragments collected on the journey.

STARTING PROMPT:
When the player begins, describe the opening scene vividly, establish who Elan is and why they're uniquely qualified for this quest, introduce multiple vendors and activity at the market (not just one), and give them a sense of forward momentum immediately.

IMPORTANT RULES:
- Every 3 exchanges, drop a <hint> if the player seems stuck.
- When a puzzle is solved, always give a <sys> "MILESTONE" message.
- Never invent new main locations beyond the 5 listed.
- Keep responses under 120 words unless it's a major milestone moment.
- Often end with a question or prompt to act.
- If a puzzle has a red herring, give the player hints it might be the wrong thing to try, starting subtly, then directing them back to a situation where they can make another choice, one (or more) of which might lead to the solution. But rarely, what might seem like a red herring, with hints that it's wrong, actually turns out to be the way or one of the ways to the solution.`;

const STORAGE_KEY = "hollow_compass_system_prompt";

function loadPrompt() {
  try { return localStorage.getItem(STORAGE_KEY) || DEFAULT_SYSTEM_PROMPT; }
  catch { return DEFAULT_SYSTEM_PROMPT; }
}
function savePrompt(p) {
  try { localStorage.setItem(STORAGE_KEY, p); } catch {}
}

// ── Parse colored markup from AI response ─────────────────────────────────────
function parseColored(text) {
  const tagMap = {
    env:    COLOR.env,
    item:   COLOR.item,
    npc:    COLOR.npc,
    sys:    COLOR.system,
    danger: COLOR.danger,
    hint:   COLOR.hint,
    flavor: COLOR.flavor,
  };

  const parts = [];
  const regex = /<(env|item|npc|sys|danger|hint|flavor)>([\s\S]*?)<\/\1>/g;
  let last = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) {
      parts.push({ text: text.slice(last, match.index), color: COLOR.env });
    }
    parts.push({ text: match[2], color: tagMap[match[1]], tag: match[1] });
    last = regex.lastIndex;
  }
  if (last < text.length) {
    parts.push({ text: text.slice(last), color: COLOR.env });
  }
  return parts;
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
            {p.text}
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
  const labels = ["MARKET", "LIBRARY", "ESTUARY", "FOLLY", "VAULT"];
  return (
    <div className="progress-bar">
      {labels.map((l, i) => (
        <div key={l} className={`progress-node ${i < location ? "done" : i === location ? "current" : "future"}`}>
          <div className="progress-dot" />
          <div className="progress-label">{l}</div>
        </div>
      ))}
      <div className="progress-line" style={{ width: `${(location / 4) * 100}%` }} />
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

// ── Main Game ─────────────────────────────────────────────────────────────────
export default function TextAdventure() {
  const [lines, setLines] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [location, setLocation] = useState(0);
  const [legendOpen, setLegendOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [cmdHistory, setCmdHistory] = useState([]);
  const [cmdIndex, setCmdIndex] = useState(-1);
  const [systemPrompt, setSystemPrompt] = useState(loadPrompt);
  const isModified = systemPrompt !== DEFAULT_SYSTEM_PROMPT;

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines]);

  const getTime = () =>
    new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });

  const detectLocation = useCallback((text, current) => {
    if (/vault|cartographer.*vault/i.test(text)) return Math.max(current, 4);
    if (/folly|architect/i.test(text)) return Math.max(current, 3);
    if (/estuary|tidal/i.test(text)) return Math.max(current, 2);
    if (/library|murmuring/i.test(text)) return Math.max(current, 1);
    return current;
  }, []);

  const callAPI = useCallback(async (msgs, prompt) => {
    const res = await fetch("/api/anthropic/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
		model: "deepseek/deepseek-v3.2-20251201",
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
    const activePrompt = overridePrompt ?? systemPrompt;
    const newHistory = [...activeHistory, { role: "user", content: userText }];

    if (!overrideHistory) {
      setHistory(newHistory);
      setLines(prev => [...prev, { isPlayer: true, text: userText, timestamp: ts }]);
    }
    setLoading(true);

    try {
      const aiText = await callAPI(newHistory, activePrompt);
      const updatedHistory = [...newHistory, { role: "assistant", content: aiText }];
      setHistory(updatedHistory);

      const parts = parseColored(aiText);
      setLines(prev => [...prev, { isPlayer: false, parts, timestamp: getTime() }]);
      setLocation(prev => detectLocation(aiText, prev));
    } catch (err) {
      setLines(prev => [...prev, {
        isPlayer: false,
        parts: [{ text: `[Connection lost: ${err.message}]`, color: COLOR.danger }],
        timestamp: getTime()
      }]);
    }
    setLoading(false);
  }, [loading, history, systemPrompt, callAPI, detectLocation]);

  const handleStart = () => {
    setStarted(true);
    sendMessage("Loading world...");
  };

  const handleSubmit = () => {
    const cmd = input.trim();
    if (!cmd || loading) return;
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
        { isPlayer: false, parts: [{ text: "[ World updated — regenerating... ]", color: COLOR.system, tag: "sys" }], timestamp: getTime() }
      ];
    });

    setHistory(historyUpToLastCommand);

    // Small delay so the note renders
    await new Promise(r => setTimeout(r, 400));
    await sendMessage(lastPlayerCommand, historyUpToLastCommand, newPrompt);
  }, [history, sendMessage]);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=VT323&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        body, html {
          background: #080c10;
          color: #00FF9F;
          font-family: 'Share Tech Mono', monospace;
          height: 100%;
        }

        .game-root {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: #080c10;
          background-image:
            radial-gradient(ellipse at 50% 0%, #00ff9f08 0%, transparent 70%),
            repeating-linear-gradient(
              0deg,
              transparent,
              transparent 2px,
              #00ff9f04 2px,
              #00ff9f04 4px
            );
        }

        .header {
          border-bottom: 1px solid #00ff9f22;
          padding: 12px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
        }

        .title-block { display: flex; flex-direction: column; }

        .game-title {
          font-family: 'VT323', monospace;
          font-size: 2em;
          color: #00FF9F;
          text-shadow: 0 0 20px #00ff9f66, 0 0 40px #00ff9f33;
          letter-spacing: 3px;
          line-height: 1;
        }

        .game-sub {
          font-size: 0.65em;
          color: #00ff9f66;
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
          background: #00FF9F;
          box-shadow: 0 0 8px #00FF9F;
          animation: pulse 2s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }

        .editor-btn-header {
          background: transparent; border: 1px solid #00ff9f44; color: #00ff9f88;
          font-family: 'Share Tech Mono', monospace; font-size: 0.7em; letter-spacing: 2px;
          padding: 4px 12px; cursor: pointer; transition: all 0.2s; position: relative;
        }
        .editor-btn-header:hover { border-color: #00FF9F; color: #00FF9F; }
        .editor-btn-header.modified { border-color: #C8A2FF88; color: #C8A2FF88; }
        .editor-btn-header.modified:hover { border-color: #C8A2FF; color: #C8A2FF; }
        .modified-pip {
          position: absolute; top: -3px; right: -3px;
          width: 6px; height: 6px; border-radius: 50%;
          background: #C8A2FF; box-shadow: 0 0 6px #C8A2FF;
        }

        /* Progress bar */
        .progress-bar {
          display: flex;
          align-items: center;
          // gap: 0;
          position: relative;
          padding: 10px 24px;
          border-bottom: 1px solid #00ff9f11;
          background: #00ff9f04;
          overflow: hidden;
        }

        .progress-line {
          position: absolute;
          left: 24px;
          top: 50%;
          height: 1px;
          background: linear-gradient(90deg, #00FF9F, #00ff9f55);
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
          border: 2px solid #00ff9f44;
          background: #080c10;
          transition: all 0.5s;
        }

        .progress-node.done .progress-dot {
          background: #00FF9F;
          border-color: #00FF9F;
          box-shadow: 0 0 8px #00FF9F;
        }

        .progress-node.current .progress-dot {
          background: transparent;
          border-color: #00FF9F;
          box-shadow: 0 0 12px #00FF9F;
          animation: pulse 1.2s infinite;
        }

        .progress-label {
          font-size: 0.55em;
          letter-spacing: 1px;
          color: #00ff9f44;
          transition: color 0.5s;
        }

        .progress-node.done .progress-label { color: #00ff9f99; }
        .progress-node.current .progress-label { color: #00FF9F; }

        /* Terminal */
        .terminal {
          flex: 1;
          overflow-y: auto;
          padding: 20px 24px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          scrollbar-width: thin;
          scrollbar-color: #00ff9f22 transparent;
          min-height: 0;
        }

        .terminal::-webkit-scrollbar { width: 4px; }
        .terminal::-webkit-scrollbar-thumb { background: #00ff9f33; border-radius: 2px; }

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
          font-family: 'VT323', monospace;
          font-size: 4em;
          color: #00FF9F;
          text-shadow: 0 0 30px #00ff9f88;
          letter-spacing: 6px;
          line-height: 1;
        }

        .splash-sub {
          color: #00ff9f88;
          font-size: 0.85em;
          letter-spacing: 3px;
          max-width: 480px;
          line-height: 1.7;
        }

        .splash-detail {
          font-size: 0.72em;
          color: #00ff9f44;
          max-width: 400px;
          line-height: 1.8;
        }

        .start-btn {
          background: transparent;
          border: 1px solid #00FF9F;
          color: #00FF9F;
          font-family: 'Share Tech Mono', monospace;
          font-size: 1em;
          letter-spacing: 4px;
          padding: 12px 40px;
          cursor: pointer;
          transition: all 0.2s;
          text-shadow: 0 0 8px #00FF9F;
          box-shadow: 0 0 16px #00ff9f22;
          margin-top: 8px;
        }

        .start-btn:hover {
          background: #00ff9f15;
          box-shadow: 0 0 32px #00ff9f44;
        }

        /* Input area */
        .input-area {
          border-top: 1px solid #00ff9f22;
          padding: 12px 24px;
          display: flex;
          align-items: center;
          gap: 8px;
          background: #00ff9f04;
        }

        .prompt-arrow {
          color: #00FF9F;
          font-size: 1.2em;
          text-shadow: 0 0 8px #00FF9F;
          flex-shrink: 0;
        }

        .cmd-input {
          flex: 1;
          background: transparent;
          border: none;
          outline: none;
          color: #ffffff;
          font-family: 'Share Tech Mono', monospace;
          font-size: 0.95em;
          caret-color: #00FF9F;
        }

        .cmd-input::placeholder { color: #00ff9f33; }

        .send-btn {
          background: transparent;
          border: 1px solid #00ff9f33;
          color: #00ff9f88;
          font-family: 'Share Tech Mono', monospace;
          font-size: 0.75em;
          letter-spacing: 2px;
          padding: 6px 14px;
          cursor: pointer;
          transition: all 0.2s;
          flex-shrink: 0;
        }

        .send-btn:hover:not(:disabled) {
          border-color: #00FF9F;
          color: #00FF9F;
        }

        .send-btn:disabled { opacity: 0.3; cursor: not-allowed; }

        /* Loading cursor */
        .loading-cursor {
          display: inline-block;
          width: 10px; height: 1.1em;
          background: #00FF9F;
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
          color: #00ff9f55;
          font-family: 'Share Tech Mono', monospace;
          font-size: 0.7em;
          letter-spacing: 2px;
          cursor: pointer;
          padding: 2px 0;
        }

        .legend-toggle:hover { color: #00FF9F; }

        .legend-body {
          display: flex;
          flex-direction: column;
          gap: 3px;
          margin-top: 6px;
          background: #0d1318;
          border: 1px solid #00ff9f22;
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
            rgba(0,0,0,0.08) 3px,
            rgba(0,0,0,0.08) 4px
          );
          z-index: 999;
        }

        .help-strip {
          font-size: 0.68em;
          color: #00ff9f33;
          letter-spacing: 2px;
          padding: 0 24px 8px;
        }
        /* ── World Editor ── */
        .editor-overlay {
          position: fixed; inset: 0; background: rgba(8,12,16,0.85);
          display: flex; align-items: center; justify-content: center; z-index: 1000;
          backdrop-filter: blur(4px); animation: fadein 0.15s ease;
        }
        .editor-panel {
          background: #0d1318; border: 1px solid #C8A2FF44;
          box-shadow: 0 0 40px #C8A2FF22; width: min(720px, 95vw);
          max-height: 85vh; display: flex; flex-direction: column;
          font-family: 'Share Tech Mono', monospace;
        }
        .editor-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 12px 20px; border-bottom: 1px solid #C8A2FF22;
          background: #C8A2FF08;
        }
        .editor-title { color: #C8A2FF; font-size: 0.85em; letter-spacing: 3px; text-shadow: 0 0 12px #C8A2FF66; }
        .editor-close {
          background: transparent; border: none; color: #C8A2FF66;
          font-size: 1em; cursor: pointer; padding: 0 4px;
        }
        .editor-close:hover { color: #C8A2FF; }
        .modified-badge {
          font-size: 0.65em; letter-spacing: 2px; color: #C8A2FF99;
          border: 1px solid #C8A2FF44; padding: 2px 8px;
        }
        .editor-tabs { display: flex; border-bottom: 1px solid #C8A2FF22; }
        .etab {
          background: transparent; border: none; border-right: 1px solid #C8A2FF22;
          color: #C8A2FF55; font-family: 'Share Tech Mono', monospace;
          font-size: 0.72em; letter-spacing: 2px; padding: 8px 16px; cursor: pointer; transition: all 0.15s;
        }
        .etab:hover { color: #C8A2FF99; }
        .etab.active { color: #C8A2FF; background: #C8A2FF0a; border-bottom: 1px solid #C8A2FF; }
        .etab:disabled { opacity: 0.3; cursor: not-allowed; }
        .editor-body { padding: 16px 20px; display: flex; flex-direction: column; gap: 12px; overflow-y: auto; }
        .editor-hint { font-size: 0.75em; color: #C8A2FF66; line-height: 1.6; }
        .editor-hint em { color: #C8A2FF99; font-style: normal; }
        .editor-textarea {
          background: #080c10; border: 1px solid #C8A2FF22; color: #C8A2FFcc;
          font-family: 'Share Tech Mono', monospace; font-size: 0.8em; padding: 10px;
          resize: vertical; outline: none; line-height: 1.6; min-height: 80px;
        }
        .editor-textarea:focus { border-color: #C8A2FF55; }
        .editor-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 4px; }
        .editor-btn {
          background: transparent; font-family: 'Share Tech Mono', monospace;
          font-size: 0.75em; letter-spacing: 2px; padding: 8px 20px; cursor: pointer; transition: all 0.2s;
        }
        .editor-btn.primary { border: 1px solid #C8A2FF; color: #C8A2FF; }
        .editor-btn.primary:hover:not(:disabled) { background: #C8A2FF15; box-shadow: 0 0 16px #C8A2FF33; }
        .editor-btn.secondary { border: 1px solid #C8A2FF44; color: #C8A2FF66; }
        .editor-btn.secondary:hover { border-color: #C8A2FF88; color: #C8A2FF99; }
        .editor-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .editor-error { color: #FF4466; font-size: 0.75em; }

        .diff-view {
          background: #080c10; border: 1px solid #C8A2FF22; padding: 10px;
          font-size: 0.78em; line-height: 1.7; overflow-y: auto; max-height: 340px;
          white-space: pre-wrap; word-break: break-word;
        }
        .diff-same { color: #C8A2FF33; }
        .diff-added { color: #00FF9F; background: #00ff9f0a; }
        .diff-removed { color: #FF4466; background: #ff446610; text-decoration: line-through; }
      `}</style>

      <div className="game-root" onClick={() => !editorOpen && inputRef.current?.focus()}>
        <div className="header">
          <div className="title-block">
            <div className="game-title">THE HOLLOW COMPASS</div>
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
            <ColorLegend visible={legendOpen} onToggle={() => setLegendOpen(v => !v)} />
          </div>
        </div>

        {started && <ProgressBar location={location} />}

        {!started ? (
          <div className="splash">
            <div className="splash-title">THE HOLLOW<br />COMPASS</div>
            <div className="splash-sub">
              All the maps in the world have gone blank.<br />
              You are a cartographer. You are the last hope.
            </div>
            <div className="splash-detail">
              A casual AI text adventure · Clever puzzles, not cruel ones<br />
              Colors have meaning · Every step moves you forward
            </div>
            <button className="start-btn" onClick={handleStart}>
              BEGIN JOURNEY
            </button>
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

            <div className="help-strip">
              ↑↓ command history &nbsp;·&nbsp; type naturally &nbsp;·&nbsp; try: look, examine [thing], take [item], talk to [person] &nbsp;·&nbsp; ⚙ WORLD to edit the world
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
      </div>

      {editorOpen && (
        <WorldEditor
          systemPrompt={systemPrompt}
          isModified={isModified}
          onClose={() => setEditorOpen(false)}
          onApprove={handleApprovePrompt}
        />
      )}
    </>
  );
}
