# CLAUDE.md — The Waking Kingdom

## What This Project Is

An AI-powered text adventure game built in React/Vite. The player is SIR ALDRIC, a knight escorting PRINCESS SERAFINE through a fairytale world that exists inside her catatonic mind. Each puzzle repairs an aspect of her broken psyche and restores her sanity incrementally. The world is authored — not freeform — with fixed emotional arcs, structured puzzle stages, and a trust mechanic where *how* the player speaks matters as much as *what* they do.

A second game in development shares the same engine: an untitled romantasy game starring CLARA ROWAN, a 22-year-old woman from New England with a forgotten ancestral pact with the fae, pulled into a fae court through a bookstore threshold.

Both games run on the same React engine with different system prompts.

---

## Tech Stack

- **Framework:** React + Vite
- **LLM:** DeepSeek via OpenRouter (`deepseek/deepseek-v3.2-20251201`)
- **API proxy:** Vite dev proxy (injects OpenRouter key server-side, never exposed to client)
- **Styling:** Inline CSS in JSX (retro terminal aesthetic, CRT scanlines, VT323 + Share Tech Mono fonts)
- **State:** React useState/useCallback (no Redux, no external state library)
- **Storage:** localStorage (system prompt persistence across sessions)
- **Deployment target:** Itch.io (static build via `npm run build`, zip `dist/`)

---

## Project Structure

```
/
├── src/
│   ├── App.jsx              # Main game component (The Waking Kingdom)
│   ├── clara/
│   │   └── App.jsx          # Clara Rowan / fae romantasy game (future)
│   └── prompts/
│       ├── wakingKingdom.js # System prompt for The Waking Kingdom
│       └── claraRowan.js    # System prompt for the fae game (future)
├── vite.config.js           # OpenRouter proxy config (API key lives here)
├── CLAUDE.md                # This file
└── dist/                    # Built output (gitignored, uploaded to Itch.io)
```

---

## API Configuration

The OpenRouter key is injected by Vite's dev proxy and must never appear in client-side code. All API calls use the relative path `/api/anthropic/v1/messages`.

```js
// vite.config.js
server: {
  proxy: {
    '/api/anthropic': {
      target: 'https://openrouter.ai',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api\/anthropic/, '/api'),
      headers: {
        'Authorization': 'Bearer YOUR_OPENROUTER_API_KEY',
        'HTTP-Referer': 'http://localhost:5173',
      },
    },
  },
}
```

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
1. New prompt saves to `localStorage` under `hollow_compass_system_prompt`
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
- **Progress bar:** 5 stages (VILLAGE → FOREST → CASTLE → LAKE → GARDEN). Location detected from AI response text via regex.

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
Romantasy / sapphic / adult content. Clara Rowan (22, New England, works from home as a freelance writer, quiet and socially isolated) is pulled into a fae court through a bookstore threshold. Her family has a forgotten ancestral pact with a fae cabal — rebels within the court who believe in connection with humans while the majority have withdrawn. She is their last attempt at a desperate measure.

### What makes Clara uniquely useful to the fae
She perceives fae when modern humans can't. Not a special power — a quality of attention she developed through years of quiet, private belief. A fae who is genuinely perceived by Clara becomes more coherent, more individuated, more capable of acting in the world. This is what the cabal needs. The court cannot afford for this to be true.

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
- Never alter the COLOR MARKUP SYSTEM section
- Keep `<sys>` MILESTONE triggers specific and unambiguous
- All new puzzles must follow the puzzle structure format above
- Test that the AI fires milestones at the right moment, not too early

### When adding new stages
- Update the progress bar labels array
- Update the `detectLocation()` regex
- Update the stage count in the splash screen copy if needed

### API calls
- Always use `/api/anthropic/v1/messages` (never the full OpenRouter URL in client code)
- Model string: `deepseek/deepseek-v3.2-20251201`
- `max_tokens: 1000` (sufficient for game responses, adjust if needed)
- Full conversation history sent every turn (no external memory)

### Known issues / watch for
- Long sessions: AI may lose track of trust score or prior Serafine state. Consider periodic state injection into the prompt if this becomes a problem.
- localStorage system prompt: resets across browsers/devices. Feature, not bug — each installation starts clean.
- Vite proxy only works in dev. Production needs a real backend proxy.

---

## Commands

```bash
npm run dev      # Start dev server (localhost:5173)
npm run build    # Build for production (output: dist/)
npm run preview  # Preview production build locally
```
