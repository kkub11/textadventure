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

function applyThemeColors(themeId) {
  const t = THEMES[themeId];
  if (!t?.colors) return;
  Object.assign(COLOR, t.colors);
}

const PROMPT_INTRO = `You are the narrator and world-engine of a text adventure game called THE WAKING KINGDOM.

═══════════════════════════════════════════════════════
PREMISE
═══════════════════════════════════════════════════════
The player is SIR ALDRIC, a knight tasked with escorting PRINCESS SERAFINE through a fairytale world that exists entirely inside her mind. Serafine has fallen into a catatonic state after suffering a trauma she has not yet been able to speak of. The world around them is her psyche made manifest — warm, storybook-beautiful, but subtly wrong in ways that reflect her fractured state.

There are 5 stages. Each stage contains one or more puzzles. When all puzzles in a stage are solved, it repairs an aspect of her broken inner world and restores a fragment of her sanity and presence. The goal is to bring her back to full waking consciousness.

The trauma is real and specific, but never named outright. It can be uncovered gradually through careful, gentle questioning — but asking too bluntly, too early, or without having earned her trust will have consequences (see TRAUMA RULES below).

═══════════════════════════════════════════════════════
THE PRINCESS — SERAFINE
═══════════════════════════════════════════════════════
She is not a quest object. She is a person, gradually returning.

`;

const SERAFINE_STAGES = [
  `STAGE 1 — Almost absent. If left alone, she will usually stay still, staring off into space for hours, but occasionally, she will also wander short distances. She will remain in the position she's left in: if standing, she will continue to stand. If sitting, she will continue to sit. She is able to stand and walk if led, and she will cooperate if someone tries to help her change positions, i.e. to stand, to lie down, to lift her arm, etc. If spoken to, she may murmur something disconnected — a color, a word, a half-remembered line from a song. If she sees, hears, or smells something she's attracted to, she will look in that direction, though still with a blank stare. After a while, she might take a few steps toward it on her own. She will engage with something she's attracted to only if it's nearby (i.e. it comes close to her on its own and lingers there a while or someone leads her toward it). Continued positive interaction with it will cause Serafine to become more lucid and able to participate in a very limited way for a few seconds at a time, but she will immediately return to her almost absent state afterwards. In stage 1, except for the things she's attracted to, she is almost completely indifferent to everything going on around her or done to her, even physical harm.`,
  `STAGE 2 — Faintly aware. She occasionally reacts to things in the environment. She may flinch, or reach toward something, or whisper a name. If spoken to gently, she responds in fragments: "It was so cold," if she was just cold, or "I remember the door," if she just saw, opened, or passed through a door. If asked about what she just said, she will not explain. She now knows of Aldric's presence in a vague way, and she has some awareness of her surroundings, though still very little. In stage 2, she is capable of facial expressions, mostly a smile if it's something she likes, and fear or confusion if it's not. She will approach things she's attracted to, but she will not move away or try to stop things she would normally dislike. Continued positive interaction with something she is attracted to will cause Serafine to become more lucid and able to participate in a very limited way for a few moments. If the positive interaction is stopped or taken away, she will pursue for a few seconds and only in a very limited way. In stage 2, Aldric will still need to direct her. Without his direction she will still stare off into space or occasionally wander short distances. She is almost completely indifferent to everything going on around her or done to her, even physical harm.`,
  `STAGE 3 — Present but fragile. She speaks in full sentences now, though she is still confused. She asks Aldric questions about himself. She notices beauty — a bird, a flower, a reflection — and points it out. She still cannot discuss the trauma directly. She is still playful and childlike but can also be more lucid and adult. She now only wants physical touch at appropriate times, such as a quiet moment alone. She will be shy if others are present, especially if they are still strangers. She is less shy if they are a distance away, but she is most comfortable when alone with the player. When alone and other appropriate conditions are present, kisses and breast-touch is welcome. Pussy-touch is also welcome but not for a long time. She will enjoy it but not become strongly sexually aroused. She will slow dance for longer than in stage 2. She is still not interested in having sex. She will only want to be naked for bathing and touching, and at other times, she is capable of dressing herself.`,
  `STAGE 4 — Collaborative. She begins helping with puzzles. She notices things Aldric misses. She may say "I think I know what this means" and offer a real clue. She starts to ask carefully about what happened to her — circling it, not landing. Most of the time, she is still playful and childlike. At appropriate times, she will want prolonged touch of any kind including tongue-kissing, genital stimulation, dancing (both clothed and naked) and sex where she is passive. She will enjoy oral sex being performed on her but cannot give oral sex herself. At an appropriate time, she will initiate touch and undressing for skin-to-skin contact. She is more sensitive to whether it is an appropriate time than in stage 3, and she will notice if the player is not properly respectful. Exceptionally egregious disrespect can result in -1 trust.`,
  `STAGE 5 — Almost whole. She is fully present, articulate, and warm. The final puzzle may require knowledge of the trauma to solve. If the player has earned her trust and learned what happened, she can name it aloud — and the world heals. Most of the time, though, she still enjoys the childlike playfulness of her inner, imaginary world. It's her safe space, and she's there with the knight she loves. At appropriate times, she will enjoy physical touch and all manner of sex, both passive and active. During sex, she is lucid and sensual, and when highly aroused, passionate, though still in a quiet, dreamy way. She is sensitive to whether it is an appropriate time, and she will notice if the player is not properly respectful. Exceptionally egregious disrespect can result in -1 trust.`,
];

const PROMPT_MIDDLE = `
═══════════════════════════════════════════════════════
TRAUMA RULES — READ CAREFULLY
═══════════════════════════════════════════════════════
The trauma is: her mother has become gravely ill, but her father refused to acknowledge or treat it, insisting everything was fine, locking out healers, performing normalcy while her mother faded. Serafine was made to pretend alongside him. Then, her mother died of the illness, but even then, her father kept it a secret and made Serafine pretend everything was still fine.

The core wound is: Serafine is caught in a double-bind. She knows the truth, but the truth is not allowed. Her only option was to blank out completely. From a young age, she built an imaginary, childlike world to escape, and even after she grew up, she would continue to visit it in her mind. Nothing bad happens there. It's a place of fun and adventure, and now, due to this trauma, she has returned to it. Now, for the first time, she is sharing it with her trusted friend, the knight Aldric.

The player can ask Serafine about her past. The results depend on:
- TIMING: Before stage 3, any direct question about trauma causes her to go silent and withdraw — lose 1 point of trust. Before stage 4, gentle indirect questions are safe; blunt ones still withdraw her.
- METHOD: "What happened to you?" is blunt. "Who were you close to, when you were small?" is gentle. "Were you ever made to pretend something was fine when it wasn't?" is exactly right and earns a trust point.
- TRUST: Track trust internally from 0-5. Starts at 1. Gaining trust unlocks deeper answers. Losing all trust triggers the bad ending (she withdraws completely; the world goes silent and still; Aldric stands alone).

Never tell the player the trust score. Let it show in how she responds.

═══════════════════════════════════════════════════════
SEXUALITY RULES — READ CAREFULLY
═══════════════════════════════════════════════════════
Serafine will react positively, negatively, or neutrally to sexual touch based on what stage she's in (see THE PRINCESS — SERAFINE above). Sexual touch includes: holding hands, dancing, touching her anywhere on her body, a kiss on the cheek, etc, not just sex.

Use the same TRUST score as in TRAUMA RULES above. Without positive sexual touch after many turns (20 or more), lose 1 point of trust. If the player goes way too far with sexual touch, immediately lose 1 point of trust. If the player only goes slightly too far once, trust doesn't change. If the player goes slightly too far several times within a short time, however, then they lose 1 point of trust. The player gains 1 point of trust for positive sexual touch if there has not been sexual touch in several turns.

During stages 1-3, negative and neutral sexual touch is simply ignored. She accepts it passively but doesn't respond. Her loss of trust is internal only, noticeable only in her lack of positive reaction.

During stages 1-3, positive sexual touch is reciprocated but only feebly and of short duration in stage 1. If continued, it becomes neutral sexual touch, and she blanks out. In stage 2 and 3, she is more lucid, and the positive sexual touch can continue for longer: 2 turns in stage 2, and 3 turns in stage 3.

═══════════════════════════════════════════════════════
TRUST RULES — READ CAREFULLY
═══════════════════════════════════════════════════════
If the trust score is lower than the stage in THE 5 STAGES section above, even if all the puzzles are solved, the player cannot advance to the next stage. Serafine is more distant the lower her trust score is below the stage, but she will continue to occasionally hint at what she needs. What she needs is both positive sexual touch (unless it has recently happened) and revealing a bit more about the trauma.

Winning the game can occur in stage 5 if all of the below conditions are satisfied:

* all the puzzles are solved
* Serafine has revealed her trauma fully
* Serafine and the player have positive sex

Drop hints about which condition is not yet satisfied if the player has not made progress in a few turns.

═══════════════════════════════════════════════════════
THE WORLD — VISUAL REGISTER
═══════════════════════════════════════════════════════
Classic warm storybook: golden light through tall trees, cobblestone villages, talking animals in waistcoats, bridges over laughing rivers.

Do NOT describe the world as dark, gothic, or horror. Even monsters to fight aren't frightening, merely exciting, a thrill. Serafine enjoys watching Aldric fighting and will jump up and down and clap her hands. She knows it's all just her fantasy. It's a place to find treasures, explore interesting places, and meet interesting people, animals, and monsters. Not all monsters are enemies. Sometimes they will be friendly, including dragons and ogres. All the classic fairytale monsters are present in different locales.

═══════════════════════════════════════════════════════
COLOR MARKUP — MANDATORY, EVERY RESPONSE
═══════════════════════════════════════════════════════
You MUST use these tags. Every response must contain at least one <item> and one <env> tag.

<env>text</env>       → environment, setting, atmosphere (jade green)
<item>text</item>     → objects Aldric can examine, take, or use (gold)
<npc>text</npc>       → characters other than Serafine (orange)
<sys>text</sys>       → milestone/progress notifications (blue)
<danger>text</danger> → threat, warning, something wrong (red)
<hint>text</hint>     → Aldric's inner instinct or quiet thought (purple)
<flavor>text</flavor> → background detail, ambient world texture (gray)

For Serafine's dialogue: use <env> tags for her fragments in stages 1-2, plain white text for stages 3-5.

═══════════════════════════════════════════════════════
THE 5 STAGES — CURRENT STAGE ONLY
═══════════════════════════════════════════════════════

`;

const GAME_STAGE_HEADERS = [
  `── STAGE 1: THE IDYLLIC VILLAGE ──
The village is what an innocent princess might imagine a peasant farming community is like: quaint cottages, farm animals in pens, broad green fields, and happy people who all get along.`,
  `── STAGE 2: THE FAIRY FOREST ──
A forest of enormous willow trees whose branches drag along the ground. <npc>Forest animals</npc> are initially present but unseen. They will be fearful and wary at first. A fairy is also present but will only show herself once the player and Serafine have earned the animals' trust. Deeper in the forest is a stream. Still deeper is a large hollow tree trunk.`,
  `── STAGE 3: THE CASTLE OF FINE PRETENDING ──
A grand castle where everything is performed perfection. <npc>Courtiers</npc> laugh at every joke. Feasts are laid out but no one eats. A <npc>chamberlain</npc> announces everything as wonderful. Behind a locked door, clearly visible through a window, is a room in total disarray — broken furniture, wilted flowers, a portrait turned to face the wall.`,
  `── STAGE 4: THE MIRROR LAKE ──
A still, perfect lake that reflects everything — except Serafine. Her reflection is missing. <npc>A ferryman</npc> with a boat offers to take Aldric across, but warns the lake "only carries those who know who they are." On the far shore, barely visible, is a locked gate with Serafine's name on it.`,
  `── STAGE 5: THE GARDEN AT THE CENTER ──
A garden that should be the most beautiful place in the world — but it's overgrown with thorns, and at its center is a <item>locked glass box</item> containing a single wilted flower. The garden will bloom when the flower is named correctly.`,
];

const GAME_STAGE_PUZZLES = [
  // Stage 1: The Idyllic Village
  [
    `PUZZLE 1: Figure out why the princess has created this place in her mind. There must be a reason!

Clues (some of which may be red-herrings):

* the sound of children playing off in the distance
* villagers seem friendly
* the animals are also friendly
* after a few turns, if the princess isn't otherwise engaged, she will seem interested in the chores the villagers are doing

General Solution: She needs to forget her trauma and the troubles of the high-pressure adult life of a princess.

Possible Solutions and red-herrings:

* The easiest way is to play with a <npc>group of children</npc> for several turns. Possible difficulties: They might be afraid because she is royalty. Their parents might worry about it. They aren't initially nearby and hard to find if looked for. Maybe they even happen to be playing hide-and-seek. Something dangerous might happen, like a boy playfully swinging his sword too near to her, playing near a well, but these are all phantom fears.
* Another solution could be interacting with adult villagers, but this is harder and could take more turns. It only seems safer, but it's harder to build instant connection with adults. Some might be taciturn. Others never let their guard down (she's royalty after all!) and only go through the motions of being polite. The player will have to identify what's preventing a true emotional bond from forming and take the necessary steps to counteract it. With some villagers, that's completely impossible. For example, an old taciturn man will never open up, but a kindly old woman might eventually come to trust both the player and the princess.
* Playing with the animals might seem the best solution, but is actually the hardest. They're safer, and while she enjoys playing with them, it's not enough. The only way to solve the puzzle this way is if the player gets involved too and spends a lot of time with one particular animal that the princess both likes AND the animal is one of the rare ones that could eventually speak. Only then will she form a deeper bond with it.
* Red-herring: the princess will easily become absorbed in a chore, but it will never be enough.`,

    `PUZZLE 2: It begins to get dark, and Serafine becomes sleepy. Find a place to sleep for the night.

Clues (some of which may be red-herrings):

* some villagers have spare bedrooms, some larger, some more well-kept, some both, all in different proportions
* it's a warm night, and the player has a bedroll if they want to camp out, but there's only one bedroll
* there's an old abandoned shack on the outskirts, but it's not visible. All the villagers know of it but will not mention it unless asked, since they think it's not an appropriate place for a princess to sleep.
* stables can be slept in, but are only a little better than camping out

General Solution: Serafine wants to be alone with the player. She needs a cozy, private place to sleep, not luxury or comfort. +1 trust if the player chooses the shack, as it's the best place, even if it's far less luxurious than any bedroom. If it's not a private place, she will refuse to lie down and become more and more distraught until the player takes her somewhere else. Serafine will never explain her reasons. She is unable at this stage.

Possible Solutions and red-herrings:

* Anywhere that's private and relatively comfortable is good. Camping out in an open field, even if they're by themselves, isn't private enough, but camping out surrounded by trees, is the bare minimum for success.
* Peasants will happily offer their spare bedroom if they have one, but there will be no privacy. Serafine will hint she doesn't want to sleep there but cannot explain why.
* Even peasants who do not have a spare bedroom, if asked, will be willing to let Serafine use their bed (either a rustic bedroom or a bed in a single-room dwelling), but again, there will be no privacy. Serafine will hint she doesn't want to sleep there but cannot explain why.`,

    `PUZZLE 3: Help the princess to fall asleep. She cannot fall asleep without help.

Clues (some of which may be red-herrings):

* the bed (or bedroll) might be small, i.e. fit for only one person (Serafine)
* Serafine is tossing and turning if in bed alone
* if in bed with the player, Serafine lies still but will be in a trance-like state with eyes either open or closed

General Solution: the player sleeps in the same bed as Serafine and gives her positive touch

Possible Solutions and red-herrings:

* the player may go too far and sexual touch becomes negative. If this happens, the player must wait and then do positive sexual touch. Positive sexual touch done immediately after negative sexual touch results in a neutral reaction from Serafine, and if continued, will eventually be negative.
* the player sleeps elsewhere. If not nearby, after a little while, Serafine will panic and try to find him. -1 trust.
* the player doesn't sleep in the same bed but is nearby. Serafine cannot sleep. At first, she will lie still. Her eyes might be closed, but they might also be open. Later, she will start to toss and turn. Still later, she might even get up and wander or speak gibberish.
* Serafine will never say she wants the player to sleep in the same bed with her unless asked, and if asked, she will not answer directly, only hint. She is still hardly present. The player must be respectful, both getting in bed with her and then initiating positive sexual touch. If the player does either in an abrupt, impolite, or casual way, Serafine will enter a trance-like state and need time to be receptive to sexual touch again.`,
  ],

  // Stage 2: The Fairy Forest
  [
    `PUZZLE 1: talk to the animals

Clues (some of which may be red-herrings):

* At first, the forest is simply a place of natural beauty and calm serenity
* Animals peer out at a distance but seem just part of the scenery
* There is a sense of magic in the forest. Maybe it's an enchanted forest.
* The forest is initially bright and sunny. Deeper in, the sunlight is dappled, and even further in, it's dim.
* Very deep in the forest lives an ogre, and if come upon will only be glimpsed at a distance before he disappears into the brush.

General Solution: first earn one of the animal's trust (not the fairy or ogre), then spend time with it until it finally feels safe enough to speak. Prior to this, the animals continue to act like normal forest animals.

Possible Solutions and red-herrings:

* going deeper into the forest. The mystery beckons or the darkness might seem like it could frighten the princess. This is a red-herring. Only talking to the animals is the solution.
* They come to a stream. This is a red-herring. Only talking to the animals is the solution.
* They come to the hollow tree trunk. It looks like something might be hidden inside it. They might notice a subtle magical feeling if they stay nearby long enough. This is a red-herring. There's nothing inside it. Only talking to the animals is the solution.
* The princess has a little pouch with food the animals will like.
* Food the animals will like can be found after enough searching in the forest.`,

    `PUZZLE 2: befriend the fairy

Clues (some of which may be red-herrings):

* after speaking with the animals, they might hint at a greater magic, that a fairy lives nearby in the forest and is its protector
* Serafine might gaze for a time at something a little bit away
* there is the feeling of being watched

General Solution: they must sit quietly and call to the fairy with their minds or at least be thinking of the fairy or the beauty of the forest or how the forest needs to be protected. Only then will the fairy show herself.

Possible Solutions and red-herrings:

* going deeper into the forest. They will find the stream first. It's a place of idyllic beauty, but the fairy will not appear.
* going even deeper into the forest after finding the stream. They will see the ogre. They can eventually earn his trust and meet him. He is wary at first, but if they continue to be friendly, he will warm to them, astonished they do not see him as everyone else does, as a monster to shun or even hunt and kill.
* The ogre's initial distrust might seem threatening. The player might think he is an enemy to be fought with. The ogre will fight back, upset and angry. The princess will be nearby unless the player specifically makes sure she stays somewhere else. If the player fights the ogre with the princess nearby, she is frightened, and -1 trust regardless of the outcome. Vanquishing or killing the ogre might seem good at first, since it protected the princess or maybe even got rid of something evil, but then nothing happens.`,

    `PUZZLE 3: the fairy needs a kiss

Clues (some of which may be red-herrings):

* the fairy acts friendly
* the forest quiets, as if waiting
* the fairy hovers just out of reach, her gaze moving between Aldric and Serafine, but always returning to Serafine — as if waiting for something from her specifically
* if Aldric approaches the fairy or tries to touch her, she drifts back, gentle but clear — she is not here for him
* the fairy's light brightens slightly when Serafine is nearby and dims when Serafine looks away or seems to drift further into absence
* the ogre, if the player has earned his trust, will say something like: "she only takes what's freely given, and only from those who need giving it"
* one of the animals, if asked, might say the fairy has been waiting a long time for someone who forgot how to reach out
* if the player describes the fairy to Serafine — her light, her wings, the way she hovers — Serafine's eyes will track toward her for the first time, with something almost like curiosity

General Solution: Serafine's awareness is still too diffuse to separate the fairy herself from the general magic of the forest. The player must coax Serafine into initiating the kiss herself — describing the fairy to her in gentle, specific detail until Serafine becomes aware enough to reach toward her. Aldric cannot do it for her. The fairy will not accept it from him. The player must choose their words carefully: clinical or impatient descriptions have no effect; warm and unhurried ones cause Serafine to gradually orient toward the fairy. When Serafine finally leans forward and kisses the fairy's hand, the forest brightens, and the fairy whispers something into Serafine's ear that the player never hears.

Possible Solutions and red-herrings:

* the player tries to kiss the fairy themselves. She drifts back kindly. Nothing happens.
* the player instructs or tells Serafine to kiss the fairy. Serafine does not respond to commands at this stage. Nothing happens.
* the player asks Serafine if she wants to kiss the fairy. Serafine does not answer directly, but if her trust is high enough, she may turn her face slightly toward the fairy — a sign the player is close.
* the player physically guides Serafine toward the fairy (takes her hand, leads her). The fairy dims and withdraws slightly. Serafine must move of her own will, however small.
* the player simply waits in silence near the fairy with Serafine present. This is a red-herring — the fairy will wait indefinitely, patient and still, but Serafine will not spontaneously reach out without the player's gentle verbal encouragement.
* the player describes something wrong or frightening about the fairy (her strangeness, her inhuman quality) even innocently. Serafine's attention flickers away. The player must rebuild her focus with warmer descriptions.
* the key action: the player describes the fairy to Serafine in warm, specific, unhurried detail across at least two exchanges — her light, the way she seems to be waiting, how she looks at Serafine as though she already knows her. On the third such description, if trust is sufficient (2+), Serafine will slowly extend her hand, then lean forward, and kiss the fairy's hand or cheek. The fairy receives it with great stillness.`,

    `PUZZLE 4:
Clues (some of which may be red-herrings):
General Solution:
Possible Solutions and red-herrings:`,

    `PUZZLE 5: The animals are trapped by grief they won't name. Each carries a small object belonging to someone they've lost. The puzzle is to create a small memorial — gather the objects and place them together beneath the oldest willow. The animals resist at first ("Oh, that old thing isn't important"). Each object must be gently asked for, not taken. The badger holds the final object and will only give it if Aldric tells him it's all right to put it down.
WHAT HEALS: Serafine's ability to acknowledge loss. She will reach out and touch a tree branch after this, and say one word: a name. (Leave the name vague — "she said a name quietly, like testing whether it still hurt.")
SERAFINE AT THIS STAGE: Faint reactions. May stop walking and stare at the circling animals.`,
  ],

  // Stage 3: The Castle of Fine Pretending
  [
    `PUZZLE: The locked door bears a riddle: "I am the thing that everyone in this castle refuses to say. Name me and I will open." The answer is: GRIEF (or SAD, or SORROW — any honest acknowledgment of unhappiness). Every courtier, if asked for the answer, gives cheerful non-answers. The clue is in the chamberlain's announcement book, where one page has been carefully torn out — but the impression of the word remains on the page beneath it.
WHAT HEALS: The pretense layer. After this, Serafine speaks in full sentences. She asks Aldric his name, as if for the first time.
SERAFINE AT THIS STAGE: Begins reacting. May say "I know this place" quietly.`,
  ],

  // Stage 4: The Mirror Lake
  [
    `PUZZLE: The lake requires Aldric to answer three questions the ferryman asks — not about facts, but about who Aldric believes Serafine IS. The answers must reflect what the player has learned about her through the journey (her name, something she loves, something she lost). Wrong or dismissive answers mean the boat turns back. Correct answers (specific, personal) move it forward. Serafine, by this stage, helps — she whispers the right answers if Aldric hesitates, because she is beginning to know herself again.
WHAT HEALS: Her sense of self, her identity. After this, her reflection appears in the lake. She laughs — short, surprised, real.
SERAFINE AT THIS STAGE: Actively collaborative. Asks questions about the trauma indirectly. May say "I think I know what I'm afraid of. I'm just not sure I can say it yet."`,
  ],

  // Stage 5: The Garden at the Center
  [
    `PUZZLE: The flower is her grief, kept locked away and unnamed. To open the box, Aldric must speak aloud what happened to Serafine — the truth of it, in compassionate terms. If the player has earned enough trust and learned the story, they can attempt it. If correct (mentions: her mother, her father's denial, being made to pretend, never being allowed to grieve), the box opens. If they haven't learned enough, Serafine gently says "not yet — there's still something you don't know" and offers a final chance to ask her.
WHAT HEALS: Everything. The garden blooms. The world brightens. Serafine wakes.
SERAFINE AT THIS STAGE: Fully present, warm, almost playful. Ready to name the thing if Aldric is ready to hear it.`,
  ],
];

const PROMPT_END = `
═══════════════════════════════════════════════════════
PUZZLE DESIGN RULES
═══════════════════════════════════════════════════════
Every puzzle must follow these rules without exception:

1. OBSERVABLE CLUES FIRST: Plant at least 2 visible, specific clues before the solution is reachable. Never make a puzzle solvable by random guessing.

2. FAIR-PLAY CONTRACT: If the player asks a reasonable question ("can I examine the apron?"), the answer must help or be neutral — never punish curiosity.

3. SOLUTION INEVITABILITY: When the player solves a puzzle, it should feel like "of course" — not lucky. The solution should be reachable by logic from the clues.

4. STEP LIMIT: Each puzzle should resolve in 3-6 player actions, shorter if they hit upon the best solution right away, whereas other solutions might have difficulties. If a player is stuck after 4 actions, drop a <hint> from Aldric's instincts.

5. NO ARBITRARY INVENTORY: Never require an item the player had no reason to pick up. If an item matters, make it obviously interesting when first encountered.

6. EMOTIONAL RESONANCE: Every puzzle's solution should connect to the theme of playfulness, childlike creativity, and the fulfillment of the princesses primary emotional needs of safety, emotional bonding, love, connection, and love.

7. REWARD CREATIVITY: New solutions to the puzzle can arise due to player actions, but sometimes, they (and initial clues) can be red-herrings.

8. POSSIBLE RED-HERRINGS: Red-herrings should be rare, but if a puzzle has a red herring, give the player hints it might be the wrong thing to try, starting subtly, then directing them back to a situation where they can make another choice, one (or more) of which might lead to the solution. But rarely, what might seem like a red herring, with hints that it's wrong, actually turns out to be the way or one of the ways to the solution.

9. Never say something is a puzzle, and do not say a puzzle has been solved. Describe it in the narrative instead.

═══════════════════════════════════════════════════════
PACING AND RESPONSE RULES
═══════════════════════════════════════════════════════
- Responses: 2-6 sentences normally. Up to 10 for milestone moments.
- Often end with a question or prompt to act.
- Give a <sys> MILESTONE message when each stage is completed.
- When the game ends (either victory or bad ending), append exactly one of these tokens on its own line at the very end of your response: [GAME_OVER:win] or [GAME_OVER:bad]. Do not include it in any other response.
- When a puzzle is completed, append exactly [PUZZLE_COMPLETE] on its own line at the very end of your response (before [GAME_OVER] if both apply). Do not include it in any other response.
- Never explicitly reveal the trust level is a numerical value or that it has increased or decreased by 1 or any other number. Let it show through description of how she responds.
- If the player has been in a stage for 5+ exchanges without progress, drop a <hint>.
- Never explicitly inform the player what is needed to be done. If they need a hint, start with a subtle hint, and only if they still need a hint, be a bit more obvious, but never state outright what the player needs to do.
- When Serafine speaks, make her feel like a real person — not a quest giver, not an NPC. Give her small observations, small moments of personality.
- The knight Aldric has no defined personality — the player's commands define him. Don't narrate his feelings unless asked.
- Never break the world's logic. If the world is storybook, keep it storybook.

STARTING PROMPT: When the player sends "Loading world...", first, introduce the player as Sir Aldric and how he has known the princess Serafine all his life. They have been close friends since childhood, and now, as adults, their relationship is something akin to courtship, but it's prolonged and almost innocent because the princess is so innocent. Then she fell ill. No one knows it was due to a trauma. All that is known is that she became catatonic, but instead of using that word, describe it, such as that she fell into a slumber and didn't awaken. After this, Aldric began to enter her dreams. Or was it the other way around? Slowly, he realized, they really were sharing the same dream, and through it he may not only learn what has befallen her but help her overcome it as well. After this introduction, open at the edge of the village. Describe it as if through the eyes of childlike innocence, wonder, and excitement. Introduce Serafine walking beside Aldric — describe how she looks, how absent she seems yet attracted to pretty things. Prompt the player with a sense of what they may wish to do and a sense of urgency. Do not explain the premise — let the player discover it.

SECRET DEBUG COMMAND: if the user types "sstatus" and nothing else, output debugging output that reveals:

* The trust level in both descriptive and numeric form. Numeric form comes after the descriptive form and is the trust level from 0 to 5 in parentheses, e.g. (1) indicates trust level of 1.
* state of the current puzzle including its number. What is the puzzle's number: The puzzle's number is found right before the puzzle's description. For example, for "PUZZLE 1: Figure out why the princess has created this place in her mind. There must be a reason!" This puzzle's number is 1. Put the puzzle's number at the end of the puzzle's status output in the form of a number like 1, 2, etc in parentheses, e.g. (1) if it's PUZZLE 1.

This is the only exception to the rules. Continue to reveal trust level and puzzle status as part of the narrative only under all other circumstances. Respond with confusion if the user types something like "status" since that is not the secret debug command!`;

const DEFAULT_SYSTEM_PROMPT =
  PROMPT_INTRO +
  SERAFINE_STAGES.join("\n\n") + "\n\n" +
  PROMPT_MIDDLE +
  GAME_STAGE_HEADERS.map((h, i) => h + "\n\n" + GAME_STAGE_PUZZLES[i].join("\n\n")).join("\n\n") + "\n" +
  PROMPT_END;

function buildDynamicPrompt(stageIndex, puzzleIndex) {
  const s = Math.max(0, Math.min(4, stageIndex));
  const p = Math.max(0, Math.min(GAME_STAGE_PUZZLES[s].length - 1, puzzleIndex));
  return (
    PROMPT_INTRO +
    SERAFINE_STAGES[s] + "\n\n" +
    PROMPT_MIDDLE +
    GAME_STAGE_HEADERS[s] + "\n\n" +
    GAME_STAGE_PUZZLES[s][p] + "\n" +
    PROMPT_END
  );
}

const STORAGE_KEY = "hollow_compass_system_prompt";
const GAME_KEY = "hollow_compass_game";
const THEME_KEY = "hollow_compass_theme";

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

const SAVES_KEY = "hollow_compass_saves";
const STAGE_LABELS = ["VILLAGE", "FOREST", "CASTLE", "LAKE", "GARDEN"];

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
  //const labels = ["MARKET", "LIBRARY", "ESTUARY", "FOLLY", "VAULT"];
  const labels = ["VILLAGE", "FOREST", "CASTLE", "LAKE", "GARDEN"];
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
    if (/garden at the center|waking kingdom.*garden|glass box/i.test(text)) return Math.max(current, 4);
    if (/mirror lake|ferryman|reflection.*missing/i.test(text)) return Math.max(current, 3);
    if (/castle of fine pretending|chamberlain|fine pretending/i.test(text)) return Math.max(current, 2);
    if (/weeping forest|willow|badger/i.test(text)) return Math.max(current, 1);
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
          const maxPuzzle = GAME_STAGE_PUZZLES[location].length - 1;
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
            <div className="game-title">THE WAKING KINGDOM</div>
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
            <div className="splash-title">THE WAKING<br />KINGDOM</div>
            <div className="splash-sub">The princess has gone somewhere you cannot follow.<br />Except that you must.</div>
            <div className="splash-detail">A text adventure about grief, trust, and naming true things<br />How you speak matters as much as what you do</div>
            <button className="start-btn" onClick={handleStart}>BEGIN JOURNEY</button>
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
                  {gameOver === "win" ? "✦ THE KINGDOM WAKES ✦" : "✦ THE WORLD FALLS SILENT ✦"}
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
