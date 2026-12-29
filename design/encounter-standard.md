# Fall of the Veiled Throne encounter design standard

Use this before developing or releasing any new area or encounter. Draft the complete scene, evaluate it against game design and test requirements, then implement and validate it as a whole. The current Alderwatch plaza is a sandbox, not the final campaign. Once the core systems are stable, map the complete story and ultimate goal, then 12 realms (Nonabel has nine governorates), chapters within realms, areas within chapters, quests within areas, NPCs, items, riddles, chess challenges, other puzzles and their dependencies. Do not scale the village by duplicating isolated scenes without the story tree.

## Required scene specification
- Story purpose: what happened here, why it matters, what the player can infer before receiving a quest, what changes upon resolution.
- World map: actual path/ground geometry and approach points, stateful doors and barriers, NPC positions, meaningful interior scenes, persistent items or concealed containers; visual obstruction and physical obstruction agree.
- Actors: distinct purpose, idle and moving poses, stable feet, natural independent movement and gaze/direction, speech and reactions to player proximity and choices. Never put characters on parapets, float them in water, or use frozen portraits as NPCs. Prevent pushing, collision and animation/label drift.
- Dialogue: each response follows from what the player knows and actually did; meaningful alternatives, recoverable failures, information kept in journal, completed lines retired. Villains' behavior has an in-world explanation.
- Puzzle/action: clear in-world mechanism and physical target, original solution verified for validity/uniqueness, meaningful progress and rewards; mix varied difficulty, no unnecessary beginner handholding. Illustrated objects instead of abstract signs whenever appropriate.
- State transitions: early exploration, failed attempts, leaving/returning, save/load/reload, successful completion and all visual/world/quest changes explicitly enumerated. No softlocks or loss of existing saves.

## Required acceptance gate
1. Review the full encounter design as one scene, including placement and motivations before implementation. Provide a mockup first when a substantive visual decision needs user approval.
2. Test logic, puzzle constraints, every action, all movement modes and approach routes (including before and after state changes), alternative order and retry, save/restore, and existing chapter regressions.
3. Use actual rendered browser game at a phone-sized viewport; inspect actors across multiple animation frames and locations, test interactions at their visible objects with the normal user controls, inspect full scene and resulting world changes, and test each major stage. Do not label a desktop browser test as native iPhone testing.
4. Release only after the complete encounter meets these criteria, and record what was actually verified. Collect user feedback on whole scenes, not on half-finished implementation details.

## Alderwatch bridge encounter
- Three separate characters patrol beyond the fire barrier on the eastern side of the bridge; chief nearest the gate, acolytes behind him. They walk on stone deck, shout in succession with matching gestures, return to patrol, maintain clearance and leave the central approach free. Each has six real stride frames, one idle and one shout pose.
- Bronze brazier on western/northern edge, visible from the beginning. A wall of fire spans the deck from the far parapet to the near parapet, preventing crossing under tap, joystick or keyboard. A player with an old save beyond the new barrier is placed safely at its west approach; inventory/quest progress is preserved.
- Inspect early; learn why elixir is necessary from Elara. Pour it into the bowl to change wall and brazier to sapphire blue, making the Watchfires visible. The wall remains impassable until the puzzle succeeds. The draught is marked spent and is never required again if the player leaves or reloads.
- Solving Watchfires extinguishes the wall itself and makes the Warden an active quest target; cross the bridge on foot and speak to the chief before starting the chess encounter. The Warden binds his followers' retreat to the result of the contest. Win and the three withdraw; Bram's apprentice is released. No combat before the wall is solved, no invisible wall after solving it.
