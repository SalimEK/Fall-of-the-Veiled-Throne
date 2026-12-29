# Fall of the Veiled Throne
## Character system — proposed design, for review before implementation

### Core principle
A chess RPG needs meaningful character choices outside a standard chess board. Every class can finish the main story, every original puzzle remains genuinely solvable, and neither weak stats nor losing an encounter can permanently strand the player. Classes grant different approaches, information, tools and side opportunities rather than arbitrary chess-rule advantages. Rated chess and the Adventure remain separate.

### Creation: three concise screens
1. **Class:** visual portrait gallery, tap a card to select; see that class's strengths, starting ability and example alternate route. No drop-down lists or Apply button.
2. **Identity:** name, appearance (portrait/body variation as supported), background and alignment. Class and appearance are separate, and all backgrounds and alignments are available to all classes.
3. **Attributes:** base 10 in all six attributes, class bonus +2 to each of its two specialties, then distribute six points manually using +/−, or select recommended allocation. No starting attribute above 16. Review the full sheet and confirm only once before the adventure. Allow a preview/back and a later earned respec opportunity; no changes to an existing character without the user's choice.

### Six starting classes
| Class | Specialties | Initial ability | Concrete gameplay identity |
| --- | --- | --- | --- |
| Arcanist | Intelligence, Wisdom | Detect Arcana | Wizard; reveals hidden enchantment traces, learns spellcraft and more sophisticated alchemy; may expose a hidden clue but never reveals a puzzle solution. |
| Knight | Strength, Constitution | Break Obstruction | Knight; move heavy objects, force weak barriers, protect villagers, unlock fortitude and intimidation options. |
| Ranger | Dexterity, Wisdom | Track | Discover footprints and trails, find rarer herbs and hidden safe routes, interpret environmental evidence. |
| Rogue | Dexterity, Charisma | Lockcraft | Study or bypass certain mundane locks, find concealed compartments, bluff guards and use stealth routes. |
| Mystic | Wisdom, Constitution | Protective Ward | Dispel minor curses, treat afflicted NPCs, use remedies/wards, survive hazards and explore spiritual lore. |
| Envoy | Charisma, Intelligence | Insight | Negotiation and social strategy, additional dialogue/information paths, diplomacy, bargaining and opportunities for allies. |

Every class gets its own equipment, visual options and signature skill branches. A character can learn general skills, join guilds and brew common recipes regardless of class. Classes differ in access/efficiency, not in whether they can solve a puzzle or finish the campaign.

### Backgrounds
Choose one: Scholar (research and lore), Artisan (crafting and barter), Wanderer (navigation and exploration), Former Soldier (tactics and resilience), or Courtier (etiquette and diplomacy). Background offers one starting proficiency and narrative response, not a separate class. The precise proficiency list can be refined with the story.

### Alignment
A classic 3×3 grid: Lawful / Neutral / Chaotic × Good / Neutral / Evil, with brief plain-language definitions. Chooses how the character tends to act, not what the player is allowed to do. A mercenary or ruthless character may oppose the Dominion for different reasons from a compassionate hero. Record deeds/choices and let alignment evolve gradually instead of locking it permanently. Choices alter reputation, relationships and available alternatives; neither alignment nor one failed conversation can block the main story.

### Six attributes
- Strength: force, moving objects, intimidation.
- Dexterity: locks, agility, stealth, finesse.
- Constitution: resilience, health, resistance to hazards.
- Intelligence: magical study, research and complex clues.
- Wisdom: perception, insight, tracking, medicine.
- Charisma: persuasion, negotiation, leadership and trust.

Attribute requirements are visible before a choice; checks are deterministic, or clearly indicated if an optional chance mechanism is ever introduced. Use a resource, tool, mentor or alternative route when a requirement is not met. A stat check may make a clue easier to acquire; no mathematical or tactical puzzle is reduced to an automatic stat roll. No ordinary chess move rules changed.

### Progression and resources
- Unique quests, original puzzles, encounters, discoveries, genuine conversations and accomplishments grant XP once. Repeated retries or reopening dialogs cannot farm rewards.
- Every level awards one attribute point and one skill point; stronger class abilities unlock with levels, trainers and guild rank. Skill ranks can provide alternative paths, additional contextual actions, or resource efficiency.
- The prototype's XP and current level records remain intact. Set the full campaign XP curve and level caps after approving the story tree and play length; illustration uses Level 3 for an example, not an imposed new migration.
- Health is an adventure resource. Proposed baseline health = 60 + 5 × (Constitution − 10) + 5 × (level − 1). Magic is permanent learned knowledge, governed by Arcana ranks, attributes, and contextual ingredients or artifacts, never a replenishable magic bar. Balance when hazards and spells are defined, cap resources appropriately. A tactical loss can cost time or resources and trigger recovery, retry or retreat rather than permanently blocking access. Rest and ordinary supplies restore resources.
- Equipment has separate icons and slots: main hand, off hand, head, body, hands, feet, amulet, ring(s). Gear can grant specific bonuses or unlocked actions. Quest items are separate. Equipment modifies attributes/resources, not ordinary chess rules. Potions are actually used/consumed with a visible purpose. Guild rank and reputation are independent from overall XP and levels.

### Character sheet
Top: visual portrait, name/class/background/alignment, level and XP, health. Tabs: Attributes, Skills & Magic, Equipment, Journal (existing journal). Stats readable at a glance; skill points available and unlocked/learnable ranks. Named bonus sources and totals; show real equipment, equipped indicators, item details and clear Equip/Unequip. Existing Bag remains for all items. Skill tree opens only after choosing a category; no overload.

### Example encounter alternatives
Imagine a damaged gate to a locked storehouse: Knight can lever a weakened obstruction; Rogue skill can open its mundane latch; Arcanist may detect a concealed enchantment; Ranger may find a disused back trail; Mystic can calm the haunted guard; Envoy can persuade the caretaker. Any class can instead discover the normal key or complete the same original deduction. Each route has an understandable story cause and a recoverable failure. The same regional boss still requires the relevant strategy or chess encounter.

### Implementation and testing before release
1. Approve class list, identity options, alignment matrix, attributes and progression; approve mobile UI mockups.
2. Implement data-driven character definitions, allocatable points, save migration and validation. Existing Arcanist stays with original XP and records; offer a voluntary one-time character personalization/review, do not reset game or switch appearance without consent.
3. Implement character sheet using actual selectable portraits/icons and a working creator. Add enough shared abilities and meaningful test-village interactions to prove the classes play differently; clearly label unavailable future skill/gear content.
4. Test each class, different allocation and alignment, low-stat alternate paths, earned XP once, save/reload/export/import, existing quest, guild, inventory and movement, retry after loss. Verify mobile layout, text and touch targets on a phone-sized browser; user verifies native iPhone. No new realms yet.

### Revision 11 — playable foundation
Implemented six appearance sprites, class gallery, identity, portrait sheet and persistent attribute/skill progression. Equipment currently includes six slots (main hand, body, feet, amulet, ring and satchel); future slots, skill branches and campaign-wide respec remain design items. Each class has one optional contextual ability in Alderwatch. The shared quest and puzzle rules remain unchanged. Local saves migrate to an Arcanist with a voluntary one-time personalization route, preserving XP, completed quests, inventory and purchased gear. Character creation, core rules, save/load and the existing chapter regression suite pass; browser-tested class selection, identity, equipment and reload. Native iPhone playtesting remains next.

### Revision 12 — learned magic and character review
Arcana rank 1 is innate training for Arcanists and Mystics. Higher ranks unlock progressively more demanding optional magical interactions (future passages require the defined rank). Learned ranks are not spent by using skills. Older character records migrate without losing purchased gear or earned skill training. The isolated character-review URL keeps the original adventure save untouched. The review menu can return to the character creator safely.

### Creation and story acceptance rules
New characters begin with six unallocated points in Step 3; the class bonuses are fixed, and recommendation is an explicit optional button. Back retains manual allocation unless the player changes class. In the completed game, an approved story prologue with cinematic cut-scenes introduces the Veiled Dominion and hero before character creation; Chapter I begins only after creation. Every selectable background, alignment, attribute and skill must have real consequences in gameplay, including dialogue, quest alternatives, relationships or access, never merely decorative choices. Main-story completion remains available to every class. 

### Revision 14 — approved eight-class lineup
The eight classes are Fighter, Paladin, Ranger, Rogue, Wizard, Cleric, Druid and Bard. Each has its own fictional origin connecting the character's previous life to the road toward Alderwatch. Male is the default presentation; the player can switch gender while browsing all class portraits and again during identity creation. Both genders have matching portraits and real directional walking frames, with identical mechanics. Original internal IDs remain compatible (Knight→Fighter, Arcanist→Wizard, Mystic→Cleric, Envoy→Bard) and the original six appearances are not discarded. Paladin and Druid have new contextual abilities and equipment; Paladin protection promises affect renown and NPC confidence, and Druid natural knowledge prepares remedies from existing plants. The first scene is marked as a prototype introduction rather than Chapter I; the cinematic story will be designed and approved separately. Lore unlocks a contextual reading of the forge seal, Persuasion alters merchant prices, and alignment opens conditional dialogue paths; these are foundations to extend in campaign design without blocking the main route.
