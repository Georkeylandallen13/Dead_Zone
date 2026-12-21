# DEAD ZONE changelog

Maintained per the project rules: version number, what changed, rollback.

| version | area | what changed | rollback |
|---|---|---|---|
| v569 | medal placement + editor | an older !important rule pinned the medal queue 150px from the right edge, which on a phone sits it by the fire button and beat every later style. a final override block puts it back under the compass, centred, and reshapes the disc into a cold war ribbon bar: small struck disc on the left, name and xp stacked beside it in a metal frame. the queue is also grabbable in the HUD editor now, it used to have no box outside a match so it looked unmovable | revert the v569 commit |
| v568 | medal style | the medal pop was a flat gold pill with the name next to an emoji. it is a cold war style medallion now: brushed metal disc with the icon struck into it, ribbon bar under it carrying the name, xp line under that, a light sweep across the metal as it lands, and a springy drop in. markup change plus css only, nothing per frame | revert the v568 commit |
| v567 | bot retargeting | every bot you hit instantly dropped what it was doing and locked onto you with a 0.25s reaction, through walls, at any range, so each exchange pulled the whole lobby onto you. a bot now only locks on if it can see you and the focus cap allows it, otherwise it walks to where the shot came from. reaction floor is 0.5s | revert the v567 commit |
| v566 | bot aiming | bots opened fire already locked on, so the first burst after spotting you hit as hard as the tenth. first half second on a fresh target is a settle burst now, aim ramps in slower, miss tracers spread wider, and the player is a less attractive target so they stop piling on. cap on how many bots may focus the player is 1 easy / 2 normal / 2 hard / 3 veteran instead of unlimited | revert the v566 commit |
| v565 | medal icon | the medal popup printed the name and XP but never the medal's own icon, so a DOUBLE KILL popped as bare text. the icon is rendered now, and the repeat counter line keeps it too | revert the v565 commit |
| v564 | killfeed + pvp medals | the medal window only ran for bots and zombies, so a double or triple kill against real players passed in silence. pvp kills now go through the same window and pop DOUBLE KILL, TRIPLE KILL, RAMPAGE, HEADSHOT and LONGSHOT. killfeed rows also got their own dark pill so they read over a bright sky instead of bare text | revert the v564 commit |
| v563 | damage numbers fix | v562 pinned each number to one screen spot, so as soon as recoil swung the camera the number drifted off the body. numbers now hold a world point and re-project every frame with the canvas rect, so they stay glued to what you hit and drift up from it. twelve pooled divs, one project each, off with ?dn562=0 | add ?dn562=0 to the url |
| v562 | damage numbers | a hit only flashed the crosshair, so you never knew if a shot did 20 or 200. numbers now pop off what you hit and float up, gold and larger on a headshot. twelve pooled divs, one CSS animation each, pellets in the same frame add into one number, nothing created mid fight. off with ?dn562=0 | add ?dn562=0 to the url |
| v561 | minimap icons by kind | power, mystery box, perk machine, trap, debris door and forge all drew the same gold square, so the map said a station was there but not which. perk is a green diamond, mystery box a white diamond with a dark core, power a yellow triangle, traps orange, debris doors tan, forge purple. cache still built once per map, same draw cost. ?mm560=0 goes back to one gold square | add ?mm560=0 to the url |
| v560 | ping markers | an off screen ping was dumped dead centre on the bottom edge whatever direction it was, so a marker to your left came up underneath you, and two markers landed on the same spot. markers now ride the screen edge in the direction they actually are and get nudged apart when they would overlap. NaN projection falls back to centre. ?pg560=0 restores the old placement | add ?pg560=0 to the url |
| v559 | weather ambience | the wind bed sat at one flat level and the distance was silent. wind now breathes on a slow swell and far thunder or a distant blast cracks behind the gunfire on outdoor maps, muffled and low. audio only, no frame cost. off with ?amb559=0 | add ?amb559=0 to the url |
| v558 | pvp death + defeat card | dying in pvp played the zombie takedown: a crowd of zombies walked up and leaned over the body and the card read YOU DIED NIGHT x. pvp now gets its own cut, down on the ground with no zombies spawned, card reads ELIMINATED. the spectator panel said YOU GOT BIT in pvp, now says ELIMINATED. losing card said MATCH OVER, now DEFEAT | revert the v558 block and the DEFEAT title |
| v557 | cover layout | the open maps had lane-to-lane sightlines with nothing to break them. chest high 1.05m cover boxes along the main lanes on six maps, with collision, kept out of the spawn ring. ?cv557=0 turns them off | add ?cv557=0 to the url |
| v556 | phone ULTRA | ULTRA on a phone was still ULTRA: 2x pixel ratio, full fog and post, which is why picking it sat at 26 fps. on a phone ULTRA now runs the HIGH quality set with a longer view distance. ?ph556=0 restores old behaviour | add ?ph556=0 to the url |
| v555 | great hall dressing | the hall had tables and a chandelier and bare walls. banners down both sides, candles and plates along the boards, hanging chains, crates in the corners. about 22 small boxes, reusing the geometries and materials already in that build, none cast shadow | delete the v555 block |
| v554 | ministry + warehouse clutter | the castle shipped 4 prop types and the warehouse leaned on shelves alone. ministry now gets crates, tool chests, shelves, jerry cans, medboxes, a gen and bins; warehouse and farm got more types and more spots. same cap, same instancing path, skipped on LOW | revert the three DRESS_M lines |
| v553 | gun tails | indoor shots get a short hard slapback, outdoor shots a longer quieter report that carries. one extra voice per unsuppressed shot, skipped on LOW. reload layering left alone, it already runs staged mag-out/mag-in sounds | delete tail553 and its one call |
| v552 | wet footsteps | streets and dead street are wet but every footstep sample is dry concrete or grass. adds a short band-passed noise splash under each step on those two maps, skipped with ninja and silent steps | delete wet552 and its one call |
| v551 | minimap ammo crates | crates shared the wall-buy blue square so they looked like a buyable gun. crates draw orange now, one colour test in the cache builder | revert the q.cr colour test |
| v550 | dead street clutter | the map shipped 5 prop types, now it pulls from 11: wrecked bus, rubble heaps, burn barrels, tyre stacks, dumpsters, broken crates on top of the cars and cones. data only, same cap, same instancing path | revert the dead:{} theme line |
| v549 | interior graffiti | one shared spray-tag texture, two tags per house on the inner walls, world placed through the house transform, no collision, skipped on LOW | delete the v549 blocks (2) |
| v548 | tutorial no longer skips itself | steps could pass instantly when their condition was already true before the step began (aim held, ammo reloading), and the hands-off timeout was 20s, which is how it walked from step 2 to 6 alone. conditions now need 0.4s inside the step, escape hatch is 45s, and tutTick can only run once per frame | none needed |
| v547 | boss material cache | the boss crown and marker built a new MeshStandardMaterial plus two new geometries every time a boss spawned, so a GPU upload and possibly a shader compile landed mid-fight. built once and reused now | none needed |
| v546 | freeze probe + texture memory | every canvas texture on HIGH was 512px, a 2.25x GPU memory jump over 384 for the same look on a 12 mini. HIGH now 384, ULTRA keeps 512. plus an opt-in freeze probe at ?nvd=1 showing live textures, geometries, heap MB, average frame and worst frame of the last 10s | none needed, probe is inert without the flag |
| v545 | remote player vertical sync | y was hard set from the newest packet while x and z were smoothed, so anyone on stairs or a ramp bobbed at packet rate. y now eases like the rest, snapping only on a real height change over 1.2 m (respawn, teleport). measured: worst single-frame vertical jump drops 0.70 m to 0.21 m | none needed |
| v544 | zombie variety + difficulty curve | type odds are widths now, not nested thresholds, so armored stops being a 1% freak and every special scales with the night (caps at 1.4x, walker share never hits zero). damage ramps 3% per night after 10 capped 1.5x, health ramps 6% per night after 10 capped 2.2x (replaces the old night-20-only jump) | none needed |
| v543 | boss presence | the boss now reads as a boss on every map, not just starfall: gold crown plus a floating gold marker you can spot across the map, and a BIG ONE INBOUND banner on every boss wave. geometry only, no lights, no per-frame work | none needed |
| v542 | spawn shield | pvp and 1v1: 1.2s of protection after respawn, cancelled the instant you fire. one timestamp, no timers, no draw calls | none (server never sees it) |
| v541 | interior detail | every house gets a rug, and on HIGH and ULTRA a coffee table, wall art, stacked boxes and a side table. rug and art are non-collider so they cannot block a doorway | ?none, map rebuild clears it; LOW skips the furniture |
| v540 | ammunition crates | the one zombie station type that never existed. up to 3 crates per zombies map, reused wall-buy prompt (HOLD F), 500 pts refills every gun you carry, refuses and charges nothing when already full. meshes disposed on map rebuild, no new timers, no new UI | none needed |
| v538 | indoor/outdoor audio | one lowpass per audio bus; sounds dull through walls indoors, open back up outdoors. no per-frame cost (writes only on threshold cross) | none needed |
| v537 | nuke cinematic wired | nkcTick was defined and never called; the blast started the cutscene overlay then froze. now the camera orbit ticks and self-terminates at 6.4s | none |
| v536 | silent map-build failures | D404 and WAN state were declared after the code that resets them, so the first build threw and the reset was skipped. hoisted both, read CP via window, every build catch now records to window.DZC | ?dbg=1 shows window.DZC |
| v535 | surface detail | texture res follows preset (512 HIGH/ULTRA, 256 LOW/MED); asphalt grain + cracks; concrete pitting + staining | none |
| v534 | doors + countdown | doors register on every shop not only opted-in maps; non-numeric cdl falls back to 5000ms; debug openW no longer throws | none |
| v533 | minimap contrast | near-black ground, bright outlined building blocks, red/white enemy dots with black rings, outlined player arrow | none |
| v532 | night fix redone as data | hooks stripped after they killed the render loop; cool sky/fog values, longer fog, one build-time light lift, golden hour never paints a night map | none |
| v529 | fog cut | clear visibility at distance, haze minimal, glare tamed | ?nv524=0 |

## Known issues

- the map's zombie station data has no ammo crate type at all; wall-buy ammo and box drops only.
- minimap does not yet draw station icons (perks, wall buy, pack-a-punch).
- high poly weapon and zombie models are asset work, not a code change.

## Rollback

Every commit on main is a working build. To go back, revert to an earlier commit:

    git revert <sha>            # undo one version
    git checkout <sha> -- 0-index.html   # restore just the game file

Debug switches that disable a pass live, without a file change:
`?nfz=1` night fixes off, `?lgt1k=0.5` lighting strength, `?pf1=0` perf pass off, `?wf1=0` weapon feel off, `?mm1=0` n/a, `?nv524=0` night lift off.
