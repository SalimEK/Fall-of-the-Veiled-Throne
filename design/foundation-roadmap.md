# RPG foundation before campaign expansion

Decision: retain the Phaser browser renderer; graphics rendering alone does not decide character behaviour. Develop shared systems in Alderwatch until the test village meets the gameplay, quality and narrative standards. A complete, realistic encounter is the unit of development, not single disconnected screenshots or patches. Keep the separate original preview and existing save compatibility.

## Current implementation
- Scene ground geometry, collision, depth, a camera with manual pan/zoom, controlled approach and actor gait remain renderer-independent.
- RealmNPC: authored role routines composed of meaningful stations and waits, independent timing, actual gait, role-specific idle gestures, turning to focus on a speaker, interruptible speech and retreat. Distinct roles avoid groups walking the same short line for no reason. Dialogue barks are anchored to the speaking actor and are rearmed only after leaving the encounter or a meaningful world-state change. Ordinary enemies use role titles; important characters have proper names. Never display names like First Acolyte, Second Acolyte.
- RealmQuest: data-driven quest phase IDs, objective, target, prerequisites and barriers; the saved numeric phase remains compatible with previous versions. A quest, world gate, map target, and journal must reflect the same facts. Early discovery is supported and transitions cannot arbitrarily skip prerequisites.
- Example: High Warden Malrec commands the bridge from his post; an unnamed Dominion acolyte attends the ritual, reads and inspects; the other makes deliberate sentry rounds and pauses. The three do not march as a unit. A named Warden faces the hero and issues a challenge only after the barrier is solved and physically crossed.

## Next foundation stages (before expanding)
1. Character creation, class/background/alignment and a readable character sheet; level, earned XP, meaningful attributes, skills, equipment and inventory. Agree on stat rules before adding content. Preserve existing Arcanist saves.
2. Shared NPC/dialogue profiles, named important characters, reactive decisions and consequences, knowledge and completed-topic visibility, accessible journal and no irreversible quest blocks. Reuse actor/quest controllers scene-wide.
3. Reusable encounter types (spatial chess puzzles, tactical chess fights, non-chess logic/riddles, alchemy, keyed/interlocked exploration and quests). Consistent visual feedback and a scalable catalog with tested solutions and progressive difficulty.
4. Finish and test Alderwatch gameplay as a whole. Include early exploration, different order of interactions, alternate dialogue, failed/retried puzzles, saving and loading, state changes, touch and movement, actor motion and actual device feedback.
5. Once the foundation is approved, design the entire campaign top-down: main story and objective → 12 realms, Nonabel's nine governorates → realm arcs, chapters → areas → quests, encounters, people, items and prerequisites. Do not expand the world by improvising one screen at a time.

The architecture is an ongoing foundation, not a completed RPG. No new realms or expansion content until the user is satisfied with the test village and approves the campaign tree.
