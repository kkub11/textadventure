# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Project Is

A multi-game scaffold for AI-powered text adventure games built in React/Vite. The first game, **The Waking Kingdom**, casts the player as SIR ALDRIC escorting PRINCESS SERAFINE through a fairytale world inside her catatonic mind. Each puzzle repairs her psyche incrementally. The world is authored — not freeform — with fixed emotional arcs, structured puzzle stages, and a trust mechanic where *how* the player speaks matters as much as *what* they do.

A second game in development: **Clara Rowan**, a romantasy starring a 22-year-old woman from New England pulled into a fae court through a bookstore threshold.

Both games run on the same React engine (`src/App.jsx`) with different game definition files in `src/prompts/`.

---

## Tech Stack

- **Framework:** React + Vite
- **LLM:** DeepSeek via OpenRouter (`deepseek/deepseek-v3.2-20251201`)
- **API proxy:** Vite dev proxy (injects OpenRouter key server-side, never exposed to client)
- **Styling:** Inline CSS in JSX (retro terminal aesthetic, CRT scanlines, VT323 + Share Tech Mono fonts)
- **State:** React useState/useCallback (no Redux, no external state library)
- **Storage:** localStorage (game state and prompt persistence, namespaced per game)
- **Deployment target:** Itch.io (static build via `npm run build`, zip `dist/`)

---

## Project Structure

```
/
├── src/
│   ├── App.jsx              # Main game engine — all components, all state
│   └── prompts/
│       └── wakingKingdom.js # Waking Kingdom game definition (GAME object)
├── vite.config.js           # OpenRouter proxy config — API key lives here
└── dist/                    # Built output (gitignored, uploaded to Itch.io)
```

To add a new game: create a new file in `src/prompts/`, export a `GAME` object (see structure below), and swap the import in `App.jsx`.

---

## Commands

```bash
npm run dev      # Start dev server (localhost:5173)
npm run build    # Build for production (output: dist/)
npm run lint     # ESLint check
npm run preview  # Preview production build locally
```

If `vite` is not on `$PATH`, use `./node_modules/.bin/vite` directly. Run `npm install` first if `node_modules/` is missing.

---

## Architecture: The GAME Object

Each game is defined by a single default export from its prompt file. `App.jsx` imports this as `GAME` and derives everything from it. The `GAME` object shape:

```js
const GAME = {
  title: "THE WAKING KINGDOM",      // shown on splash + header
  tagline: "...",                    // splash subtitle (use \n for line breaks)
  splashDetail: "...",               // optional smaller splash text
  startLabel: "BEGIN JOURNEY",       // start button text
  gameOverWin: "✦ THE KINGDOM WAKES ✦",
  gameOverBad: "✦ THE WORLD FALLS SILENT ✦",
  storageKey: "waking_kingdom",      // localStorage namespace — unique per game
  model: "deepseek/deepseek-v3.2-20251201",
  stages: [
    {
      label: "VILLAGE",              // progress bar label
      header: `── STAGE 1: ... ──\n...`,  // stage context injected into prompt
      detectWith: ["idyllic village", "the village"],  // strings/regex to detect this stage
      puzzles: [`PUZZLE 1: ...`, `PUZZLE 2: ...`],     // puzzle descriptions
    },
    // ... one entry per stage
  ],
  characterProgression: [
    `STAGE 1 — Almost absent. ...`,  // one per stage, parallel to stages[]
  ],
  intro: `You are the narrator...`,  // opening system prompt section
  middle: `\n═══ TRAUMA RULES...`,   // injected between character state and stage
  end: `\n═══ PUZZLE DESIGN RULES...`, // closing system prompt section
};
```

**`detectWith`** entries are plain strings or regex patterns. The engine tests each with `new RegExp(p, "i").test(aiResponseText)`. No JS regex syntax required — a game author can just write the words the AI might say when entering that stage.

Adding or removing a stage requires only changing the `stages` and `characterProgression` arrays in the prompt file. The engine clamps all indices dynamically.

---

## Architecture: How the System Prompt Works

The system prompt is assembled dynamically every turn, keeping only the current stage + current puzzle:

```js
buildDynamicPrompt(stageIndex, puzzleIndex)
// → GAME.intro + GAME.characterProgression[s] + GAME.middle + stage.header + stage.puzzles[p] + GAME.end
```

`DEFAULT_SYSTEM_PROMPT` (all stages + all puzzles) is assembled once for the World Editor's reset function. When a player customizes the prompt via the World Editor, the full custom prompt is sent instead.

The World Editor's AI call uses `anthropic/claude-sonnet-4-5` (not DeepSeek) for generating proposed prompt edits.

---

## Architecture: State and Storage

All localStorage keys are derived from `GAME.storageKey`, keeping games isolated:

| Key pattern | Contents |
|---|---|
| `{storageKey}_system_prompt` | Active system prompt if player has edited it via World Editor |
| `{storageKey}_game` | Current in-progress game (lines, history, location, puzzle index) |
| `{storageKey}_saves` | Array of named save slots |
| `{storageKey}_theme` | Active theme ID (`"terminal"`, `"dark"`, `"hicontrast"`, `"amber"`, `"parchment"`) |

For The Waking Kingdom, `storageKey = "waking_kingdom"`.

---

## Architecture: Theme System

Five themes defined in the `THEMES` object. Each provides:
- `colors`: overrides the `COLOR` object (used by `parseColored` and `TermLine`)
- `vars`: CSS custom properties injected as inline style on `.game-root` via `themeStyle`
- `font`: font-family for the entire game

`applyThemeColors(themeId)` must be called at startup (before first render) and when the theme changes, so that `parseColored` uses the right colors when re-parsing stored `rawText`.

---

## Architecture: Progress and Puzzle Tracking

- `location` (0 to `stages.length - 1`): current stage index, advances only forward, detected via `detectLocation()` on each AI response
- `puzzle` (0–N): current puzzle index within the stage, advances on `[PUZZLE_COMPLETE]` token in AI response, resets to 0 on stage advance
- `detectLocation()` iterates `GAME.stages` in reverse (highest wins), testing each stage's `detectWith` patterns
- Game over detected via `[GAME_OVER:win]` or `[GAME_OVER:bad]` tokens stripped from AI response before display

---

## API Configuration

The OpenRouter key lives in `vite.config.js` and is injected as an `Authorization` header by the Vite proxy. All API calls use the relative path `/api/anthropic/v1/messages` — never the full OpenRouter URL in client code.

For production (Itch.io deploy), the proxy must be replaced with a lightweight backend (Cloudflare Worker or similar) that holds the key and forwards requests.

---

## Color Semantic System

Colors carry narrative meaning and must be used consistently in all system prompts and UI:

| Color | Hex | Meaning |
|---|---|---|
| Jade green | `#00FF9F` | Environment / room descriptions |
| Gold | `#FFD700` | Interactable objects / items |
| Orange | `#FF6B35` | NPCs / characters |
| Electric blue | `#00BFFF` | Progress / system milestones |
| Rose-red | `#FF4466` | Danger / warnings |
| Soft purple | `#C8A2FF` | Inner thoughts / hints / World Editor UI |
| White | `#FFFFFF` | Player's own commands |
| Gray | `#888888` | Atmospheric flavor / background detail |

AI responses use XML tags that the parser converts to colored spans:
`<env>`, `<item>`, `<npc>`, `<sys>`, `<danger>`, `<hint>`, `<flavor>`

---

## The World Editor

Players can edit the system prompt mid-game via the ⚙ WORLD button. On approval:
1. New prompt saves to `localStorage` under `{storageKey}_system_prompt`
2. Last AI response is stripped from the terminal
3. A `[ World updated — regenerating... ]` system message appears
4. The last player command is re-sent using the new prompt
5. All future turns use the new prompt

The editor has three tabs: FEEDBACK (AI rewrites from natural language), PROPOSED CHANGES (line diff), RAW PROMPT (direct edit + reset to default).

---

## The Waking Kingdom — Design Rules

### Non-negotiable mechanics
- **Trust system (0–5):** Tracked internally by the AI. Never shown to player. Expressed through Serafine's responsiveness and depth of reply.
- **How you speak matters:** Gentle/blunt, early/late, earned/unearned — all affect trust differently. Same information asked at the wrong time costs trust.
- **Puzzle design contract:** Every puzzle must have ≥2 observable clues before solution is reachable. No arbitrary inventory. Solutions feel inevitable in retrospect.
- **Progress bar:** 5 stages (VILLAGE → FOREST → CASTLE → LAKE → GARDEN). Location detected from AI response text.

### Serafine's arc by stage
| Stage | Her state |
|---|---|
| 1 | Almost absent. Murmurs fragments. Doesn't register Aldric. |
| 2 | Faintly aware. Reacts to environment. Speaks in fragments. |
| 3 | Present but fragile. Full sentences. Still can't discuss trauma. |
| 4 | Collaborative. Helps with puzzles. Circles the trauma. |
| 5 | Fully present. Ready to name the thing if player has earned it. |

### The trauma (known to AI, never stated outright)
Serafine's mother died slowly from illness. Her father denied it, locked out healers, forced Serafine to perform normalcy. She was never allowed to grieve. Core wound: naming a true thing makes it real and dangerous. Silence is protection.

### Trust penalties
- Blunt trauma questions before stage 3: −1 trust
- Commands/pressure on Serafine: −1 trust (repeated)
- Physical presumptuousness: −1 trust
- Abandoning Serafine: −1 trust
- Trust reaches 0: bad ending (world goes silent, Aldric stands alone)

### Puzzle structure format (use for all new puzzles)
```
PUZZLE N: [title]
Emotional theme: [what this repairs in Serafine]
Clues — Ambient: [always visible]
Clues — Discovery: [revealed by specific actions]
Clues — Earned: [require prior trust/relationship milestone]
Trigger: [exact action that resolves the puzzle]
Conditions: [what must be true for trigger to work]
Resolution: [what happens, when to fire <sys> MILESTONE]
Failure states — Soft: [recoverable, no trust penalty]
Failure states — Hard: [recoverable, costs trust]
Dead ends: [false paths, not failures]
```

---

## Clara Rowan — Game Design Notes (In Development)

### Core concept
Romantasy / sapphic or heterosexual / adult content. Clara Rowan (22, New England, works from home as a freelance writer, quiet and socially isolated) is pulled into a fae court through a bookstore threshold. Her family has a forgotten ancestral pact with the faerie realm. She is approached by an emissary from a cabal of fae — rebels within the court who believe in connection with humans while the majority have withdrawn. She is their last attempt at a desperate measure.

### What makes Clara uniquely useful to the fae
She believes in the fae in the modern world where most people do not. This makes her more capable of seeing them. Not a special power — a quality of attention she unintentionally developed after years of simply being quiet and opening to nature. A fae who is genuinely perceived by Clara becomes more coherent, more individuated, more capable of acting in the world. This is what the cabal needs. The court cannot afford for this to be true.

### The fae's alien cognition rule
Fae understand human values perfectly. They simply don't experience them as binding. A fae can hug Clara after devastating her and feel no contradiction. Warmth and accountability are completely decoupled. Write this consistently — never as coldness, always as genuine warmth with absent guilt.

### Folklore rules that function as puzzle mechanics
- **Cannot lie outright** — can deceive through technically true statements and omission
- **Bargains are absolutely binding** — letter, not spirit; default has unspecified consequences
- **True names** — power to summon/compel; fae use mask names with Clara
- **Iron weakness** — Clara's modern world is full of it; she may carry it unknowingly
- **Glamour** — nothing is necessarily what it appears; Clara must learn to see past it
- **Time differential** — hours in fae world may be days/weeks outside
- **Food/drink** — accepting binds Clara to their world
- **Hospitality rules** — refusing dangerous, accepting binding
- **Don't say thank you** — implies the gift was unexpected, implies they're ungenerous

### The cabal
A rebel faction within the court — fewer in number, weaker, moving against the tide of their entire race. Multiple possible romantic interests (player chooses), male or female. The one who becomes enemies-to-lovers was the most honest with Clara from the beginning — she misread honesty as hostility.

### The twist
The cabal doing things that look like morally grey fae behavior but are actually harmful by human standards — not evil, but operating on a framework Clara cannot accept. The moment of choice: loyalty or betrayal. Requires Clara to fully understand them first.

### Puzzle structure: Dreams sequence (Stage 1)
**Night 1:** Ordinary wake-up technique almost works, fog pulls her back. Auto-resolves. Setup only.
**Night 2:** Lucid dreaming techniques fail informatively. Fog is directional — thicker in some directions. Solution: move away from the thick.
**Night 3:** Hand flickers and points. Player must decide to follow. Meeting the emissary. Resolution: Clara repeats back what the emissary told her to remember.

**Bad ending:** Fog becomes comfortable. Clara settles. Each day she is slightly less present. By night five she doesn't try to wake up. No dramatic trap — a slow forgetting.

**Red herrings:** Approaching fog-shapes (wrong category — not people), creating dream elements (fae world has its own persistence, her constructs dissolve), following readable text (bleed-through, not messages).

---

## Development Conventions

### When modifying system prompts
- Edit `src/prompts/wakingKingdom.js` (or the relevant prompt file) — do not inline content in `App.jsx`
- Never alter the COLOR MARKUP SYSTEM section
- Keep `<sys>` MILESTONE triggers specific and unambiguous
- All new puzzles must follow the puzzle structure format above
- `detectWith` entries: plain strings are fine; regex patterns also work (tested with `new RegExp(p, "i")`)

### When adding new stages to a game
- Add the stage to `stages[]` in the prompt file with `label`, `header`, `detectWith`, and `puzzles`
- Add a matching entry to `characterProgression[]` at the same index
- The engine derives stage count, progress bar labels, and index clamping from these arrays automatically — no changes to `App.jsx` needed

### When creating a new game
1. Create `src/prompts/yourGame.js` using the GAME object structure above
2. Set a unique `storageKey` (e.g. `"clara_rowan"`) to keep localStorage separate from other games
3. Change the import in `src/App.jsx`: `import GAME from "./prompts/yourGame.js";`

### API calls
- Always use `/api/anthropic/v1/messages` (never the full OpenRouter URL in client code)
- Main game model: set via `GAME.model` in the prompt file
- World Editor model: `anthropic/claude-sonnet-4-5`
- `max_tokens: 1000` (sufficient for game responses, adjust if needed)
- Full conversation history sent every turn (no external memory)

### Hidden commands (not documented in the UI)
- `sstatus` — debug command the AI recognizes: outputs trust level and current puzzle number
- `rrreload` — client-side command handled before API call: reloads the system prompt from localStorage

### Known issues / watch for
- Long sessions: AI may lose track of trust score or prior character state. Consider periodic state injection into the prompt if this becomes a problem.
- localStorage system prompt resets across browsers/devices. Feature, not bug — each installation starts clean.
- Vite proxy only works in dev. Production needs a real backend proxy.
