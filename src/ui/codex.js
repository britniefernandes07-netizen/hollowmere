// src/ui/codex.js — "The Lantern-Keeper's Book": the interactive world map of Hollowmere (chapters, places,
// who Isolde meets where), the character directory with portraits, the creatures, the chapters, and the rules of play.
// Opened from the menu (Rulebook), the RULES button, the pause menu, or the B key.
import { portraitURL } from './comic.js';
import { portraitFor } from './portraits.js';
import { lanternGlyph, playerGlyph, LANTERN_SITES, sitePos, AW, AH } from './map.js';
import { SYM } from '../story/kit.js';

const $ = (s) => document.querySelector(s);

/* ---------------- who's who ---------------- */
const PORT = (who, e) => (['isolde', 'wick', 'barnaby'].includes(who) ? portraitURL(who, e || 'determined') : portraitFor(who, e || 'calm'));
const PEOPLE = {
  isolde: { name: 'Isolde', who: 'A young woman of Hollowmere who found the last lantern in the storm. Stubborn, frightened, and going anyway.', e: 'determined', first: 1 },
  wick: { name: 'Wick', who: 'The small white owl who lives in the lantern’s flame — one golden eye, one black. Her guide, and keeper of a secret.', e: 'determined', first: 1 },
  barnaby: { name: 'Barnaby Crane', who: 'The old harbour man — the one person in town still awake. Gruff, kind, and grieving.', e: 'determined', first: 1 },
  mortimer: { name: 'Mortimer Gloam', who: 'The lantern-maker who built all seven lanterns. Missing — only his note is left behind.', e: 'calm', first: 1 },
  silas: { name: 'Silas', who: 'The old, blind steward of Ravenscourt Hall, still keeping house for a family that is gone.', e: 'calm', first: 3 },
  edric: { name: 'Edric Ravenscourt', who: 'The young heir in the portrait above the fireplace. No one has seen him in years.', e: 'calm', first: 3 },
  rowan: { name: 'Rowan', who: 'A woodcutter of the Whispering Woods, searching for his little sister Elsie.', e: 'stern', first: 4 },
  nell: { name: 'Nell', who: 'The ferry girl of Saltmere. She rows Isolde across the black lake in her little boat.', e: 'hope', first: 5 },
  pip: { name: 'Pip', who: 'The gravedigger’s boy, hiding among the graves of Ashgrave. Braver than he thinks.', e: 'fear', first: 6 },
  watcher: { name: 'The Watcher', who: 'The shadow that takes the people of Hollowmere. A cracked white mask, and one red eye.', e: 'calm', first: 3, mystery: 7 },
  elsie: { name: 'Elsie Thorne', who: 'Rowan’s little sister. She went to the stream at dusk and never came back.', e: 'sad', first: 2, missing: true },
  tobias: { name: 'Tobias Wren', who: 'The old net-mender of the harbour. Taken from his nets.', e: 'sad', first: 2, missing: true },
  martha: { name: 'Martha Hale', who: 'The baker who pressed a star into every loaf. Taken before the dawn ovens.', e: 'sad', first: 2, missing: true },
  agnes: { name: 'Agnes Pruitt', who: 'The mother of Tanners’ Row. “Light the moon first,” she always said.', e: 'sad', first: 2, missing: true },
  edmund: { name: 'Edmund Pruitt', who: 'Agnes’s husband — and with her, their children. The whole Pruitt family vanished in one night.', e: 'sad', first: 2, missing: true },
};

/* ---------------- the seven chapters on the map ---------------- */
const CH = [
  { n: 'I', t: 'The Broken Lighthouse', place: 'Hollowmere Town and the Lighthouse', weather: 'Storm · a silent town · lightning on the cliffs', d: 'The silent town, Barnaby’s harbour, Mortimer’s lantern shop and the lighthouse on its rocky cliff. From the parapet, Ravenscourt Hall can be seen far along the coast.', cast: [['isolde', 'Wakes in a silent town with a lantern from the storm.'], ['wick', 'Appears in the flame and becomes her guide.'], ['barnaby', 'Still awake. Tells her what has happened to the town.'], ['mortimer', 'Missing. His note in the lantern shop sends her to the lighthouse.']] },
  { n: 'II', t: 'The Street of Missing Faces', place: 'Tanners’ Row', weather: 'Rain · gaslight · empty windows', d: 'The old tanners’ quarter, where whole families have vanished and their faces are fading from every photograph. The Shades walk these streets, and the Chapel of Saint Elowen waits for its candles.', cast: [['isolde', 'Brings three faces back with the lantern’s light.'], ['wick', 'Warns her of the Shade on the Row.'], ['barnaby', 'Tells her of the families who are gone.'], ['missing', 'Their photographs are fading: Elsie, Tobias, Martha, the Pruitts.']] },
  { n: 'III', t: 'The Halls of Ravenscourt', place: 'Ravenscourt Hall', weather: 'Storm outside · warm candlelight within', d: 'A great house on the cliffs: rusted gates, a courtyard of hedges and statues, a grand hall with twin staircases, the music room and the Lady’s chamber — and below it all, the cellars, the catacombs and the river tunnel.', cast: [['isolde', 'Follows the clues of the portraits to the Hall Lantern.'], ['wick', 'Reads the house with her.'], ['silas', 'The blind steward, still serving an empty house.'], ['edric', 'Seen only in a portrait — and in a mirror.']] },
  { n: 'IV', t: 'The Whispering Woods', place: 'The Forest', weather: 'No rain · green mist · soft light, then dusk', d: 'Pine woods older than any map: cottages, winding paths, a pond, the fallen-tree bridge, the old mill, the standing stones — and the Heart Tree that remembers every name.', cast: [['isolde', 'Follows the wisps to the names of the forgotten.'], ['wick', 'Hears the trees whisper.'], ['rowan', 'The woodcutter searching for his sister Elsie.'], ['creatures', 'At dusk, the Hollow Stags walk.']] },
  { n: 'V', t: 'The Drowned Bells', place: 'The Lake and the Stilt Village', weather: 'Light drizzle · mist on the water', d: 'The black lake of Saltmere and its village on stilts. A bell tower stands in the water — and far below, the drowned village still keeps its bells.', cast: [['isolde', 'Goes down in the old diving bell.'], ['wick', 'Watches her air.'], ['nell', 'Rows Isolde across the lake in her boat.']] },
  { n: 'VI', t: 'Ashgrave', place: 'The Cemetery', weather: 'Moonlit fog · no rain · a huge pale moon', d: 'Iron gates, gravestones and Celtic crosses, twisted trees and a mausoleum — and beyond the graves, an old manor with dark windows.', cast: [['isolde', 'Lights the grave-lanterns while the Shade hunts.'], ['wick', 'Keeps watch from her shoulder.'], ['pip', 'The gravedigger’s boy, hiding among the graves.'], ['mortimer', 'Freed at last from the mausoleum.']] },
  { n: 'VII', t: 'The Hollow Dark', place: 'The Watcher’s Territory', weather: 'Black land · red-grey sky · falling ash', d: 'The darkest, farthest place: broken black stone, cracked paths, halls of cages where the missing are held — and the Lantern Gate, where Isolde faces Edric.', cast: [['isolde', 'Walks into the dark itself.'], ['wick', 'Reveals he is the seventh lantern.'], ['watcher', 'Edric Ravenscourt — the shadow taking the townspeople.'], ['missing', 'Held in the cells: Elsie, Tobias, Martha, Agnes, the Pruitts and more.']] },
];
const MISSING = ['elsie', 'tobias', 'martha', 'agnes', 'edmund'];
const REUNION = ['isolde', 'wick', 'barnaby', 'rowan', 'elsie', 'nell', 'pip', 'mortimer', 'tobias', 'martha', 'agnes', 'edmund'];

/* ---------------- the creatures ---------------- */
const SHADE_SVG = `<svg viewBox="-100 -120 200 240"><defs><radialGradient id="cxs" cx="0" cy="0" r="1"><stop offset="0" stop-color="#3a2a30"/><stop offset="1" stop-color="#0a0608"/></radialGradient><filter id="cxb"><feGaussianBlur stdDeviation="3"/></filter></defs><rect x="-100" y="-120" width="200" height="240" fill="#16121a"/><path d="M-70 120 Q-60 20 -38 -30 Q-30 -95 0 -100 Q30 -95 38 -30 Q60 20 70 120 Q50 100 35 118 Q20 98 0 120 Q-20 98 -35 118 Q-50 100 -70 120Z" fill="url(#cxs)" filter="url(#cxb)"/><path d="M-22 -60 Q-24 -88 0 -90 Q24 -88 22 -60 Q20 -32 0 -24 Q-20 -32 -22 -60Z" fill="#ddd5c8"/><path d="M2 -90 L-6 -70 L6 -52 L-2 -30" stroke="#141014" stroke-width="2.5" fill="none"/><ellipse cx="-9" cy="-62" rx="6" ry="3.5" fill="#0a0606"/><circle cx="-9" cy="-62" r="2.6" fill="#ff2a14"/><circle cx="-9" cy="-62" r="9" fill="#ff2a14" opacity=".25"/><ellipse cx="9" cy="-62" rx="6" ry="3.5" fill="#0a0606"/></svg>`;
const STAG_SVG = `<svg viewBox="-100 -120 200 240"><rect x="-100" y="-120" width="200" height="240" fill="#141820"/><g fill="#06070a" stroke="#06070a"><ellipse cx="0" cy="40" rx="62" ry="30"/><path d="M30 20 Q46 -10 40 -40 L58 -40 Q62 -6 50 26Z"/><path d="M38 -44 Q48 -58 66 -52 Q74 -40 60 -36Z"/>${[-44, -18, 22, 46].map((x) => `<path d="M${x} 50 L${x - 3} 116 L${x + 5} 116 L${x + 8} 50Z"/>`).join('')}</g><g stroke="#0a0c12" stroke-width="4" fill="none" stroke-linecap="round"><path d="M46 -54 Q36 -80 44 -104 M40 -76 Q26 -82 20 -96 M44 -94 Q56 -104 54 -116"/><path d="M58 -56 Q72 -80 80 -96 M70 -76 Q84 -80 90 -90"/></g><circle cx="58" cy="-46" r="2.6" fill="#e8f0ff"/><circle cx="58" cy="-46" r="9" fill="#c8d8ff" opacity=".3"/><path d="M-100 120 L100 120 L100 90 Q0 70 -100 96Z" fill="#0c0e14" opacity=".8"/></svg>`;
const CREATURES = [
  { n: 'The Shades', svg: SHADE_SVG, d: 'Cloaked shadows in cracked white masks, with one red eye. They stalk Isolde from behind, where the light is thin. When the edges of the screen turn red, one is close — raise the lantern (F) and it flees.', where: 'Tanners’ Row · the river tunnel · Ashgrave · the Hollow Dark' },
  { n: 'The Hollow Stags', svg: STAG_SVG, d: 'Antlered shadow-deer with pale, cold eyes. They only walk at dusk in the Whispering Woods, and never near fire or the old stones. Raise the lantern (F) to drive them off.', where: 'The Whispering Woods · the Hollow Dark' },
];

/* ---------------- the full stories of the people (opened with "View") ---------------- */
// stats: courage, wisdom, heart, mystery (1–5); skills: [symbol, name, what it does]
const PROFILE = {
  isolde: { title: 'The Lantern-Bearer', home: 'Hollowmere, Tanners’ Row', role: 'Heroine', sym: 'flame', stats: [4, 3, 5, 2], quote: 'If the whole town has forgotten, then I will remember for them.',
    hist: ['Isolde grew up above a candle-maker’s shop on Tanners’ Row, the girl who always walked home the long way, past the harbour lamps. When the faces began to fade from the photographs, she was the only one who noticed.', 'On the night of the great storm she found a lantern washed against the lighthouse rocks — and inside it, an owl made of flame.'],
    story: 'She lights the seven lanterns of Hollowmere one by one: the lighthouse, the chapel, the castle, the woods, the bells, the graveyard — and finally walks into the Hollow Dark itself to bring the missing home.',
    skills: [['flame', 'Raise the Lantern', 'Drives back Shades and Stags when they come too close (F).'], ['eye', 'Remembering Eye', 'Sees the clues others have forgotten — faces, names, marks.'], ['key', 'Keeper of Keys', 'Carries the Lantern Keys that open the Gate.']] },
  wick: { title: 'The Owl in the Flame', home: 'Mortimer’s lantern', role: 'Guide', sym: 'eye', stats: [3, 5, 4, 5], quote: 'One eye of gold for the light, one of night for the dark — so I can find my way between them.',
    hist: ['A small white owl who appears in the lantern’s flame — one golden eye, one black. He is rude, warm, and older than he looks.', 'He knows a great deal about the seven lanterns, and says rather less than he knows.'],
    story: 'He rides on Isolde’s shoulder through every chapter, reading the clues, warning her of the dark, and flying ahead to show her the way. At the Lantern Gate his secret is finally told.',
    skills: [['eye', 'Night Sight', 'Ask him with Q — he tells you where to go next.'], ['raven', 'Scout’s Flight', 'Flies a little way toward the next place.'], ['flame', 'The Seventh Light', 'What he truly is. (Revealed in Chapter VII.)']] },
  barnaby: { title: 'The Last Man Awake', home: 'The Harbour', role: 'Ally', sym: 'wave', stats: [3, 4, 4, 1], quote: 'Forty years I kept that lighthouse. Never once did I let it go dark — until now.',
    hist: ['Barnaby Crane kept the Hollowmere lighthouse for forty years. When the town fell into its strange sleep, he was the only one who stayed awake — too stubborn, he says, to dream.'],
    story: 'He is the first person Isolde meets. He tells her what has happened to the town, and sends her to Tanners’ Row where whole families have vanished.',
    skills: [['wave', 'Old Sea-Knowledge', 'Knows every street, tide and lamp in Hollowmere.'], ['sun', 'Lighthouse Keeper', 'Knows how the great lamp is built.'], ['bell', 'Town Memory', 'Remembers the names others forget.']] },
  mortimer: { title: 'The Lantern-Maker', home: 'Gloam’s Lantern Shop', role: 'Mentor', sym: 'key', stats: [3, 5, 4, 4], quote: 'The seven lanterns were made to keep the dark asleep. I built the keys long ago — in case one day they went out.',
    hist: ['Mortimer Gloam made every lantern in Hollowmere, and the seven great ones that guard it. He vanished the night the faces began to fade, leaving only a note on his shop counter.'],
    story: 'His note starts Isolde’s journey. She finds him at last in Ashgrave, chained in the Ravenscourt mausoleum — and he tells her who the Watcher really is.',
    skills: [['key', 'Keymaker', 'Built the Lantern Keys and the Lantern Gate.'], ['flame', 'Lantern-Craft', 'Knows how the seven lights hold back the dark.'], ['star', 'Old Lore', 'Knows the story of Edric Ravenscourt.']] },
  silas: { title: 'The Blind Steward', home: 'Ravenscourt Hall', role: 'Ally', sym: 'crown', stats: [2, 4, 5, 3], quote: 'I set the young master’s place at table every night. Someone ought to.',
    hist: ['Silas has served the Ravenscourt family for fifty years. His eyes failed long ago, but he still knows every stair and portrait of the hall by touch.', 'The family is gone. He keeps the house anyway.'],
    story: 'He welcomes Isolde into Ravenscourt Hall and helps her read the clues hidden behind the portraits, the clock and the fireplace.',
    skills: [['note1', 'The Old Song', 'Remembers the tune the music box plays.'], ['crown', 'House-Keeper', 'Knows every room of Ravenscourt.'], ['rose', 'Loyalty', 'Still waits for Edric to come home.']] },
  edric: { title: 'The Lost Heir', home: 'Ravenscourt Hall', role: 'Mystery', sym: 'raven', stats: [2, 4, 2, 5], quote: 'Everyone is forgotten. Every face fades. I only wanted one face that would not.',
    hist: ['The young heir of Ravenscourt, painted above the great fireplace with a small white mask in his hand. He vanished from the hall years ago, and the servants would not speak of him.'],
    story: 'Isolde first sees him only in a portrait — and then, for a moment, in the Lady’s mirror.',
    skills: [['raven', 'The Ravenscourt Name', 'Lord of the great house on the cliffs.'], ['moon', 'Fear of Forgetting', 'What drove him into the dark.'], ['eye', '???', 'Something about him is not as it seems.']] },
  rowan: { title: 'The Woodcutter', home: 'The Whispering Woods', role: 'Ally', sym: 'oak', stats: [5, 3, 4, 1], quote: 'Since she went, the trees say her name at night. So I carved it, and hung it by my door.',
    hist: ['Rowan lives alone in a hut at the edge of the Whispering Woods. A month ago his little sister Elsie went to the stream for water at dusk — he found her pail, and nothing else.'],
    story: 'He tells Isolde about the carved name-tags and the wisps, and warns her of the Hollow Stags that walk at dusk.',
    skills: [['oak', 'Woodsman', 'Knows every path through the forest.'], ['flame', 'Firekeeper', 'Fire and old stones keep the Stags away.'], ['star', 'Never Gives Up', 'Still searching for Elsie.']] },
  nell: { title: 'The Ferry Girl', home: 'Saltmere', role: 'Ally', sym: 'fish', stats: [4, 3, 4, 2], quote: 'Get in, then. Sit in the middle and don’t lean over — the lake likes to take things.',
    hist: ['Nell has rowed the black lake of Saltmere since she was small. Her gran’s old diving bell still hangs from the crane at the bell tower.'],
    story: 'She meets Isolde on the shore, rows her across the misty lake to the tower, and lowers her into the drowned village.',
    skills: [['fish', 'Boatwoman', 'Rows anywhere on the lake, in any weather.'], ['bell', 'Gran’s Diving Bell', 'Takes Isolde down to the drowned village.'], ['wave', 'Lake-Wise', 'Knows where the bubbles rise.']] },
  pip: { title: 'The Gravedigger’s Boy', home: 'Ashgrave', role: 'Ally', sym: 'moon', stats: [3, 2, 5, 1], quote: 'Nobody remembered me. That’s what the white-faced man said.',
    hist: ['Pip’s father kept the graves and grave-lanterns of Ashgrave. When the Watcher came, Pip hid among the stones — and has been hiding ever since.'],
    story: 'He gives Isolde his father’s lantern-pole and shows her where Mortimer is held.',
    skills: [['moon', 'Small and Quiet', 'Hid from the Watcher for days.'], ['key', 'Dad’s Lantern-Pole', 'Reaches the high grave-lanterns.'], ['flame', 'Brave Heart', 'Climbs the chapel tower to light the lamp.']] },
  watcher: { title: 'The Shadow That Takes', home: 'The Hollow Dark', role: 'Enemy', sym: 'eye', stats: [5, 4, 1, 5], quote: 'Lantern-bearer. You have been very busy, taking back what is mine.',
    hist: ['A tall shadow in a cracked white mask, with one red eye. Wherever it passes, people vanish and their faces fade from every photograph.'],
    story: 'It is behind every disappearance in Hollowmere. In the Hollow Dark, its true name is finally spoken.',
    skills: [['eye', 'The Red Eye', 'Sees every face — and takes them.'], ['moon', 'Servants of Shadow', 'Sends the Shades and Stags.'], ['raven', 'The Bargain', 'Made a pact with the dark itself.']] },
  elsie: { title: 'Rowan’s Sister', home: 'The Whispering Woods', role: 'Missing', sym: 'oak', stats: [2, 2, 5, 1], quote: 'I could hear the trees say my name. I thought I was dreaming it.', hist: ['A girl of nine with red-brown hair and freckles. She went to the stream for water at dusk and did not come back.'], story: 'Her name-tag hangs by Rowan’s door. Isolde finds her in the first cage of the Hollow Dark.', skills: [['oak', 'Forest Child', 'Knows the woods as well as her brother.']] },
  tobias: { title: 'The Net-Mender', home: 'The Harbour', role: 'Missing', sym: 'fish', stats: [3, 4, 3, 1], quote: 'Then I’d best go home and finish them.', hist: ['The old net-mender of Hollowmere harbour, taken from his nets on the third night.'], story: 'His face fades from the photograph on Tanners’ Row. He waits in a cage in the Hollow Dark.', skills: [['fish', 'Net-Mender', 'Fifty years of nets and knots.']] },
  martha: { title: 'The Baker', home: 'Tanners’ Row', role: 'Missing', sym: 'star', stats: [3, 3, 5, 1], quote: 'Then the ovens will be lit by morning. I promise you that.', hist: ['Martha Hale pressed a little star into every loaf she baked. She was taken before the dawn ovens were lit.'], story: 'Her photograph fades on the Row; her name-tag hangs at the old mill.', skills: [['star', 'The Baker’s Star', 'Every loaf marked with a star.']] },
  agnes: { title: 'The Mother of the Row', home: 'Tanners’ Row', role: 'Missing', sym: 'moon', stats: [3, 4, 5, 1], quote: 'Light the moon first.', hist: ['Agnes Pruitt, mother of the Pruitt children. “Light the moon first,” she always said — and it became the key to the chapel candles.'], story: 'The whole Pruitt family vanished in one night. Isolde frees her from the cages.', skills: [['moon', 'Light the Moon First', 'Her saying opens the chapel puzzle.']] },
  edmund: { title: 'The Father', home: 'Tanners’ Row', role: 'Missing', sym: 'key', stats: [4, 3, 4, 1], quote: 'In the light. Aye. We can do that.', hist: ['Edmund Pruitt, a tanner, taken with his wife and children.'], story: 'He warns Isolde that the Watcher comes to look at the prisoners’ faces every night.', skills: [['key', 'Tanner’s Hands', 'Strong, patient, careful.']] },
};
const REVEAL = { edric: { title: 'The Lost Heir · The Watcher', hist: ['Edric Ravenscourt was a sad, frightened boy who could not bear the thought of being forgotten when he died.', 'So he went down into the Hollow Dark, where the dark first came into the world, and made a bargain: he would never be forgotten — if he could keep everyone else’s memories for himself. The dark has worn him like a mask ever since.'], story: 'Isolde faces him at the Lantern Gate. When the seventh lantern wakes, the mask falls, and for a moment he is only a pale young man who smiles as if someone has finally said his name.', skills: [['raven', 'The Ravenscourt Name', 'Lord of the great house on the cliffs.'], ['moon', 'The Bargain', 'Traded his heart to the dark, to never be forgotten.'], ['eye', 'The Watcher', 'Took the people of Hollowmere and locked them away.']] } };
const ROLE_COL = { Heroine: '#b0802a', Guide: '#6a7aa0', Ally: '#4a7a4a', Mentor: '#8a6a3a', Mystery: '#6a3a5a', Enemy: '#8a2a20', Missing: '#6a6a6a' };

/* ---------------- how to play: topics, with keys drawn like real keys ---------------- */
const K = (k) => `<kbd>${k}</kbd>`;
const RULES = [
  { ic: 'star', t: 'Moving', s: 'Walk, run and look around', b: `<div class="kRow">${K('W')}${K('A')}${K('S')}${K('D')}<span>walk</span></div><div class="kRow">${K('Shift')}<span>run (hold)</span></div><div class="kRow"><kbd class="mouse">🖱 drag</kbd><span>look around</span></div><p class="tip">The controls hint at the bottom of the screen fades away once you start walking.</p>` },
  { ic: 'key', t: 'Using Things', s: 'Doors, clues, people', b: `<div class="kRow">${K('E')}<span>use · open · take · speak</span></div><div class="demo"><span class="ePill"><b>E</b> Read the note on the counter</span></div><p>When something is close enough to use, a round <b>E</b> sign appears in the middle of the screen with what it does. Walk up to people, doors and anything that glows.</p>` },
  { ic: 'flame', t: 'The Lantern', s: 'Your only weapon', b: `<div class="kRow">${K('F')}<span>raise the lantern</span></div><p>The lantern’s light opens sealed doors, brings fading faces back, and drives away the things in the dark.</p><p class="tip">When the edges of the screen turn red — <b>press F at once.</b></p>` },
  { ic: 'eye', t: 'Ask Wick', s: 'Never get lost', b: `<div class="kRow">${K('Q')}<span>ask Wick for a hint</span></div><p>Wick tells you exactly where to go next — and flies a little way toward it so you can follow.</p>` },
  { ic: 'sun', t: 'Objectives', s: 'Always know the next step', b: `<div class="demo obj"><i>CHAPTER III · THE HALLS OF RAVENSCOURT</i><b>Open the gate of Ravenscourt</b></div><p>Your current task is always written at the <b>top-left</b>. When it changes, a <b>New Objective</b> banner appears.</p><div class="demo"><span class="beamDemo"></span><span>A <b>column of golden light</b> rises from the next place you need to reach.</span></div>` },
  { ic: 'moon', t: 'The Map', s: 'Where Isolde is', b: `<div class="kRow">${K('M')}<span>open the map</span></div><p>The round map in the corner shows where Isolde is in every place. On the full map, the <b style="color:#7a1c18">red arrow</b> is Isolde and the <b>glowing lanterns</b> are where to go.</p><div class="kRow">${K('B')}<span>this book · world map & characters</span></div>` },
  { ic: 'raven', t: 'Dangers', s: 'Shades and Stags', b: `<div class="demo warn">RAISE YOUR LANTERN <kbd>F</kbd></div><p>Shades and Hollow Stags hunt where the light is thin. Stay close to fires, lit lanterns and old stones — they never come into the light.</p><p class="tip">If one catches you, nothing is lost: you wake a little way back.</p>` },
  { ic: 'rose', t: 'Puzzles', s: 'Rings of symbols', b: `<div class="demo ring">${['moon', 'star', 'wave', 'eye', 'flame'].map((s, i) => `<span class="${i < 2 ? 'on' : ''}"><svg viewBox="-16 -16 32 32">${SYM[s]}</svg>${i < 2 ? `<em>${['I', 'II'][i]}</em>` : ''}</span>`).join('')}</div><p>Locks are rings of symbols. The clues — photographs, name-tags, carvings, songs — tell you the order. Touch the symbols in that order.</p><p class="tip">Stuck? Press <b>Ask Wick</b> inside the puzzle.</p>` },
  { ic: 'key', t: 'Keys & Saving', s: 'Seven lanterns', b: `<div class="kRow">${K('I')}<span>satchel — items and keys</span></div><div class="kRow">${K('Esc')}<span>pause · save · settings</span></div><p>Each chapter ends with a <b>Lantern Key</b>, and the next chapter opens. The game saves by itself — choose <b>Continue</b> on the main menu to carry on.</p>` },
];

/* ---------------- the book: a parchment journal ---------------- */
const css = document.createElement('style');
css.textContent = `
#codex{position:fixed;inset:0;z-index:60;background:radial-gradient(ellipse at 50% 30%,rgba(40,28,18,.94),rgba(6,4,3,.97));display:flex;align-items:center;justify-content:center;font:16px/1.5 Pag,Georgia,serif}
#codex.hide{display:none}
#cxBook{position:relative;width:min(1360px,96vw);height:min(860px,93vh);display:flex;flex-direction:column;background:#e9dcbc;border-radius:16px;box-shadow:0 30px 80px rgba(0,0,0,.7),inset 0 0 0 3px #b89a62,inset 0 0 0 9px #e9dcbc,inset 0 0 0 11px #7a5a30,inset 0 0 90px rgba(120,80,30,.35);color:#3a2614}
#cxBook:before{content:'';position:absolute;inset:0;border-radius:16px;pointer-events:none;background:repeating-radial-gradient(circle at 30% 20%,rgba(120,80,30,.035) 0 2px,transparent 2px 6px)}
#cxTop{display:flex;align-items:flex-end;gap:16px;padding:0 26px;height:66px;flex:none;position:relative}
#cxTop h2{margin:0 10px 12px 0;font:italic 30px Chorus,PagI,serif;color:#5a2a10;font-weight:400;white-space:nowrap}
#cxTabs{display:flex;gap:4px;align-self:flex-end;margin-bottom:-2px}
#cxTabs button{border:2px solid #7a5a30;border-bottom:none;border-radius:12px 12px 0 0;padding:9px 18px 8px;font:14px Pag,serif;letter-spacing:.2em;text-transform:uppercase;cursor:pointer;color:#3a2614;background:#cdb888;transform:translateY(4px);transition:transform .15s}
#cxTabs button[data-t=map]{background:#a8b878}#cxTabs button[data-t=chars]{background:#c0a8d0}#cxTabs button[data-t=beasts]{background:#d0a090}#cxTabs button[data-t=chaps]{background:#d8c088}#cxTabs button[data-t=rules]{background:#a8c0c8}
#cxTabs button.on{transform:translateY(0);box-shadow:0 -3px 10px rgba(0,0,0,.18);filter:brightness(1.08);font-weight:700}
#cxStat{margin-left:auto;display:flex;align-items:center;gap:16px;margin-bottom:12px;font-size:13px;color:#6a4a2a}
#cxStat .k{display:flex;gap:2px}#cxStat .k svg{width:15px;height:21px}
#cxStat .obj{max-width:300px;font:italic 14px PagI,serif;color:#3a2614;text-align:right;line-height:1.25}
#cxStat .obj i{display:block;font:11px Pag,serif;letter-spacing:.24em;color:#8a3a14;font-style:normal}
#cxX{background:#5a2a10;border:none;color:#f0e0b8;width:34px;height:34px;border-radius:50%;font-size:22px;cursor:pointer;line-height:1}
#cxBody{flex:1;position:relative;overflow:hidden;margin:0 14px 14px;border:2px solid #7a5a30;border-radius:0 10px 10px 10px;background:#efe4c8}
.cxPane{position:absolute;inset:0;overflow:auto;padding:22px 30px}
.cxPane.hide{display:none}
.cxPane::-webkit-scrollbar{width:10px}.cxPane::-webkit-scrollbar-thumb{background:#b89a62;border-radius:6px}
#cxP_map{padding:0;background:#0b0807}
#cxMapC{position:absolute;inset:0;width:100%;height:100%;cursor:grab}
#cxInfo{position:absolute;right:14px;top:14px;bottom:14px;width:390px;background:#efe4c8;border:2px solid #7a5a30;border-radius:12px;padding:18px 20px;overflow:auto;box-shadow:0 10px 40px rgba(0,0,0,.6);color:#3a2614}
#cxInfo.hide{display:none}
#cxInfo .n{font:12px Pag,serif;letter-spacing:.3em;color:#8a3a14}
#cxInfo h3{margin:2px 0;font:400 26px Pag,serif;color:#3a1a0a}
#cxInfo .pl{font:italic 15px PagI,serif;color:#6a4a2a}
#cxInfo .wx{margin:8px 0 10px;font-size:13px;color:#3a5a6a}
#cxInfo .st{display:inline-block;font:11px Pag,serif;letter-spacing:.2em;padding:3px 9px;border-radius:20px;margin:6px 0;border:1.5px solid}
#cxInfo .st.done{color:#2a6a2a;border-color:#4a8a40}#cxInfo .st.cur{color:#8a4a10;border-color:#b07a30}#cxInfo .st.lock{color:#6a6058;border-color:#8a8070}
#cxInfo p{margin:6px 0 12px;font-size:15px}
.cxCast{display:flex;flex-direction:column;gap:8px;margin-top:6px}
.cxC{display:flex;gap:12px;align-items:center;background:rgba(255,250,235,.6);border:1.5px solid #c8aa72;border-radius:10px;padding:7px}
.cxC img{width:64px;height:64px;object-fit:cover;object-position:50% 30%;border-radius:8px;border:2px solid #5a3a1a;flex:none}
.cxC b{display:block;font:400 17px Pag,serif;color:#3a1a0a}.cxC span{font-size:13.5px;color:#5a4028;line-height:1.35}
.cxC .grp{display:flex;gap:3px;flex:none}.cxC .grp img{width:40px;height:52px}
.cxPhoto{filter:sepia(.85) contrast(1.05) brightness(.95)}
.cxGo{margin-top:14px;width:100%;padding:11px;background:linear-gradient(#e8c06a,#b08a3a);color:#2a1808;border:2px solid #7a5a30;border-radius:8px;font:15px Pag,serif;letter-spacing:.18em;cursor:pointer}
.cxGo[disabled]{background:#d8ccb0;color:#8a7e70;border-color:#b8a888;cursor:default}
#cxLegend{position:absolute;left:14px;bottom:14px;background:rgba(239,228,200,.95);border:2px solid #7a5a30;border-radius:10px;padding:8px 14px;font-size:13px;color:#3a2614;display:flex;gap:16px;align-items:center}
#cxLegend i{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:6px;vertical-align:-1px}
#cxZoom{position:absolute;left:14px;top:14px;display:flex;gap:6px}
#cxZoom button{background:#efe4c8;border:2px solid #7a5a30;color:#5a2a10;width:38px;height:38px;border-radius:8px;font-size:20px;cursor:pointer}
.cxH{font:italic 30px Chorus,PagI,serif;color:#5a2a10;margin:0 0 4px;display:flex;align-items:baseline;gap:14px}
.cxH small{font:italic 15px PagI,serif;color:#7a5a3a}
.orn{height:14px;margin:4px 0 16px;background:linear-gradient(90deg,transparent,#a07a40 15%,#a07a40 85%,transparent) center/100% 1.5px no-repeat;position:relative}
.orn:after{content:'❦';position:absolute;left:50%;top:-9px;transform:translateX(-50%);background:#efe4c8;padding:0 10px;color:#8a5a2a;font-size:18px}
/* characters: journal cards */
.cxGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:16px}
.pc{position:relative;background:#f6eedb;border:2px solid #8a6a3a;border-radius:12px;overflow:hidden;box-shadow:0 4px 10px rgba(90,60,20,.18);transition:transform .15s,box-shadow .15s}
.pc:hover{transform:translateY(-4px);box-shadow:0 10px 22px rgba(90,60,20,.3)}
.pc .ph{height:190px;position:relative;overflow:hidden;border-bottom:2px solid #8a6a3a}
.pc .ph img{width:100%;height:100%;object-fit:cover;object-position:50% 25%}
.pc .rl{position:absolute;left:8px;top:8px;font:11px Pag,serif;letter-spacing:.18em;color:#fff;padding:3px 9px;border-radius:12px;text-transform:uppercase;box-shadow:0 2px 6px rgba(0,0,0,.4)}
.pc .tx{padding:10px 12px 12px}.pc b{font:400 19px Pag,serif;color:#3a1a0a;display:block}.pc small{font:italic 13.5px PagI,serif;color:#7a5a3a}
.pc .view{margin-top:10px;width:100%;padding:8px;border:2px solid #7a5a30;background:linear-gradient(#e8c06a,#c09a4a);border-radius:8px;font:13px Pag,serif;letter-spacing:.24em;color:#2a1808;cursor:pointer}
.pc .view:hover{filter:brightness(1.1)}
.pc.unk .ph img{filter:brightness(0) opacity(.35)}.pc.unk .view{background:#d8ccb0;color:#8a7e70;cursor:default;border-color:#b8a888}
.pc.miss .ph img{filter:sepia(.85) contrast(1.05)}
/* character profile (opened with View) */
#cxProf{position:absolute;inset:0;z-index:3;background:#16100c;display:flex;overflow:hidden}
#cxProf.hide{display:none}
#cxProf .art{width:44%;position:relative;overflow:hidden;flex:none}
#cxProf .art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 22%}
#cxProf .art:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent 60%,#16100c 99%),linear-gradient(0deg,rgba(22,16,12,.85),transparent 35%)}
#cxProf .art .nm{position:absolute;left:24px;bottom:18px;z-index:2;color:#f6e6c0}
#cxProf .art .nm .tt{font:12px Pag,serif;letter-spacing:.32em;color:#e8c06a}
#cxProf .art .nm h1{margin:2px 0 0;font:400 54px Chorus,PagI,serif;line-height:1;text-shadow:0 4px 18px #000}
#cxProf .art .nm .ttl{font:italic 18px PagI,serif;color:#e9d6b0}
#cxProf .info{flex:1;overflow:auto;padding:62px 34px 26px 22px;color:#e9dcc2}
#cxProf .attrs{display:grid;grid-template-columns:repeat(2,1fr);gap:8px 18px;padding:12px 16px;border:1px solid rgba(232,192,106,.35);border-radius:10px;background:rgba(255,240,210,.04)}
#cxProf .attrs div{font-size:14px;color:#cbb990}#cxProf .attrs b{display:block;font:11px Pag,serif;letter-spacing:.24em;color:#e8c06a;font-weight:400}
#cxProf .stats{display:grid;grid-template-columns:repeat(2,1fr);gap:6px 18px;margin:14px 0 4px}
#cxProf .stats div{display:flex;justify-content:space-between;font-size:14px;color:#cbb990}
#cxProf .stats i{font-style:normal;color:#e8c06a;letter-spacing:2px}#cxProf .stats i u{text-decoration:none;color:#4a3e30}
#cxProf .sec{margin-top:18px}
#cxProf .sec h4{margin:0 0 6px;font:400 21px Pag,serif;color:#ffe2a6;display:flex;align-items:center;gap:12px}
#cxProf .sec h4 em{font:italic 26px Chorus,serif;color:#e8c06a;width:34px;height:34px;border:1.5px solid #e8c06a;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal}
#cxProf .sec p{margin:0 0 8px;font-size:15.5px;line-height:1.55;color:#e0d2b4}
#cxProf .skills{display:flex;gap:10px;flex-wrap:wrap}
#cxProf .sk{flex:1 1 170px;background:rgba(255,240,210,.05);border:1px solid rgba(232,192,106,.35);border-radius:10px;padding:10px 12px;display:flex;gap:10px}
#cxProf .sk .si{width:42px;height:42px;flex:none;border-radius:10px;background:linear-gradient(#5a4a7a,#3a2e52);border:1.5px solid #e8c06a;display:flex;align-items:center;justify-content:center;color:#ffe2a6}
#cxProf .sk .si svg{width:28px;height:28px}#cxProf .sk b{display:block;color:#ffe2a6;font:400 15px Pag,serif}#cxProf .sk span{font-size:13px;color:#cbb990;line-height:1.35}
#cxProf .quote{margin-top:18px;padding:14px 18px;border-left:3px solid #e8c06a;font:italic 17px PagI,serif;color:#f0e2c4;background:rgba(232,192,106,.06)}
#cxProf .nav{position:absolute;right:16px;top:14px;display:flex;gap:6px;z-index:4}
#cxProf .nav button{background:rgba(22,16,12,.85);border:1.5px solid #e8c06a;color:#e8c06a;padding:7px 14px;border-radius:8px;font:13px Pag,serif;letter-spacing:.18em;cursor:pointer}
/* creatures */
.bc{display:flex;gap:18px;background:#f6eedb;border:2px solid #8a6a3a;border-radius:12px;overflow:hidden;margin-bottom:16px}
.bc .bi{width:260px;flex:none}.bc .bi svg{width:100%;height:100%;display:block}
.bc .tx{padding:16px 18px}.bc b{font:400 24px Pag,serif;color:#3a1a0a}.bc small{display:block;font:11px Pag,serif;letter-spacing:.22em;color:#8a3a14;margin:4px 0 8px}.bc p{margin:0 0 8px;font-size:15.5px}
/* how to play: topic list + page */
.rb{display:flex;gap:18px;height:100%}
.rbL{width:270px;flex:none;display:flex;flex-direction:column;gap:6px;overflow:auto;padding-right:4px}
.rbL button{display:flex;gap:10px;align-items:center;text-align:left;background:#f6eedb;border:1.5px solid #b89a62;border-radius:10px;padding:8px 10px;cursor:pointer;color:#3a2614;font:15px Pag,serif}
.rbL button .ic{width:34px;height:34px;flex:none;border-radius:8px;background:#e0cfa4;border:1.5px solid #8a6a3a;display:flex;align-items:center;justify-content:center;color:#5a2a10}.rbL button .ic svg{width:22px;height:22px}
.rbL button small{display:block;font:italic 12.5px PagI,serif;color:#7a5a3a}
.rbL button.on{background:#a8b878;border-color:#5a6a30;box-shadow:0 3px 8px rgba(60,70,20,.25)}.rbL button.on .ic{background:#f6eedb}
.rbR{flex:1;background:#f6eedb;border:2px solid #8a6a3a;border-radius:12px;padding:22px 28px;overflow:auto;position:relative}
.rbR h3{margin:0;font:italic 34px Chorus,PagI,serif;color:#5a2a10;font-weight:400}.rbR .sub{font:italic 15px PagI,serif;color:#7a5a3a;margin-bottom:8px}
.rbR p{font-size:16.5px;margin:10px 0}.rbR b{color:#8a2a10}
.rbR .tip{background:#efe0b8;border-left:4px solid #c08a2a;padding:8px 12px;border-radius:0 8px 8px 0;font-size:15px}
.rbR .bigic{position:absolute;right:24px;top:18px;width:70px;height:70px;color:#c8aa72;opacity:.8}
kbd{display:inline-flex;align-items:center;justify-content:center;min-width:44px;height:44px;padding:0 10px;margin-right:6px;border-radius:8px;background:linear-gradient(#fffaf0,#e0d2b0);border:2px solid #5a3a1a;border-bottom-width:5px;font:700 18px Pop,sans-serif;color:#3a1a0a;box-shadow:0 3px 0 rgba(0,0,0,.15)}
kbd.mouse{font:600 14px Pop,sans-serif;min-width:90px}
.kRow{display:flex;align-items:center;margin:10px 0}.kRow span{margin-left:10px;font-size:17px;color:#3a2614}
.demo{display:flex;align-items:center;gap:12px;margin:12px 0;padding:12px 14px;background:#2a2026;border-radius:10px;color:#e9dcc2}
.demo .ePill{display:flex;align-items:center;gap:10px;font:16px Pag,serif}.demo .ePill b{width:30px;height:30px;border-radius:50%;background:radial-gradient(#ffe2a6,#b08a3a);color:#2a1808;display:flex;align-items:center;justify-content:center}
.demo b{color:#ffd27a}.demo.obj{flex-direction:column;align-items:flex-start;gap:2px}.demo.obj i{font:11px Pag,serif;letter-spacing:.24em;color:#e8c06a;font-style:normal}.demo.obj b{color:#fff;font:400 20px Pag,serif}
.beamDemo{width:14px;height:60px;border-radius:7px;background:linear-gradient(0deg,#ffc870,rgba(255,200,112,0));box-shadow:0 0 18px #ffb040;flex:none}
.demo.warn{justify-content:center;font:400 20px Pag,serif;letter-spacing:.18em;color:#ffd9c8;text-shadow:0 0 14px #ff2a14;background:radial-gradient(ellipse,#2a1618 50%,#6a0c08)}
.demo.warn kbd{height:34px;min-width:34px;font-size:15px;margin:0 0 0 10px}
.demo.ring{justify-content:center;gap:16px;background:#15110d}
.demo.ring span{position:relative;width:52px;height:52px;border-radius:50%;border:2.5px solid #8a6a3a;display:flex;align-items:center;justify-content:center;color:#c9a66a}
.demo.ring span svg{width:28px;height:28px}.demo.ring span.on{border-color:#ffd27a;color:#ffe2a6;box-shadow:0 0 16px #ffb040}
.demo.ring em{position:absolute;top:-20px;font:15px Pag,serif;color:#ffd27a;font-style:normal}
/* chapters */
.chL{display:flex;flex-direction:column;gap:10px}
.chR{display:flex;gap:16px;align-items:center;background:#f6eedb;border:2px solid #8a6a3a;border-radius:12px;padding:10px 16px}
.chR .num{font:400 32px Pag,serif;color:#8a5a2a;width:54px;height:54px;border-radius:50%;border:2px solid #8a6a3a;display:flex;align-items:center;justify-content:center;flex:none;background:#efe0b8}
.chR b{font:400 21px Pag,serif;color:#3a1a0a}.chR .s{font-size:13.5px;color:#7a5a3a}
.chR .faces{display:flex;gap:4px;margin-left:auto}.chR .faces img{width:44px;height:44px;border-radius:8px;object-fit:cover;object-position:50% 30%;border:1.5px solid #5a3a1a}
.chR .tag{font:11px Pag,serif;letter-spacing:.2em;padding:5px 12px;border-radius:14px;white-space:nowrap}
.chR.done .num{background:#a8c890;color:#2a4a1a}.chR.done .tag{background:#4a7a3a;color:#fff}
.chR.cur{border-color:#c08a2a;box-shadow:0 0 0 3px rgba(232,192,106,.4)}.chR.cur .num{background:#e8c06a;color:#3a1a0a}.chR.cur .tag{background:#b07a20;color:#fff}
.chR.next .tag{background:#5a6a8a;color:#fff}
.chR.lock{background:#ddd0b0;opacity:.75}.chR.lock .num{color:#9a8a70}.chR.lock b{color:#8a7a60}.chR.lock .tag{background:#9a8a70;color:#f6eedb}

/* ---- gothic dark theme (overrides the parchment) ---- */
#cxBook{background:#14100d;color:#e9dcc2;box-shadow:0 30px 80px rgba(0,0,0,.8),inset 0 0 0 1px rgba(201,166,96,.45),inset 0 0 0 8px #14100d,inset 0 0 0 9px rgba(201,166,96,.2),inset 0 0 120px rgba(0,0,0,.6)}
#cxBook:before{display:none}
#cxTop h2{color:#e8c06a}
#cxTabs button,#cxTabs button[data-t]{background:transparent;color:#cbb990;border:1px solid rgba(201,166,96,.4);border-bottom:none;font-size:13px;transform:none}
#cxTabs button.on{background:rgba(232,192,106,.14);color:#ffe2a6;border-color:#e8c06a;filter:none;box-shadow:none}
#cxStat{color:#bba98a}#cxStat .obj{color:#e9dcc2}#cxStat .obj i{color:#e8c06a}
#cxX{background:none;border:1px solid rgba(201,166,96,.5);color:#e8c06a}
#cxBody{background:#1a1410;border:1px solid rgba(201,166,96,.35)}
.cxPane::-webkit-scrollbar-thumb{background:#4a3a22}
.cxH{color:#e8c06a;font:400 26px Pag,serif;letter-spacing:.04em}.cxH small{color:#a89a80}
.orn{background:linear-gradient(90deg,transparent,rgba(201,166,96,.55) 15%,rgba(201,166,96,.55) 85%,transparent) center/100% 1px no-repeat}.orn:after{background:#1a1410;color:#c9a660}
.pc{background:#211912;border:1px solid rgba(201,166,96,.3);box-shadow:none}.pc:hover{box-shadow:0 10px 24px rgba(0,0,0,.5);border-color:#e8c06a}
.pc .ph{border-bottom:1px solid rgba(201,166,96,.3)}
.pc b{color:#ffe2a6}.pc small{color:#bba98a}
.pc .rl{background:rgba(10,8,6,.8)!important;color:#e8c06a;border:1px solid rgba(232,192,106,.6);box-shadow:none}
.pc .view{background:transparent;border:1px solid #e8c06a;color:#e8c06a}.pc .view:hover{background:rgba(232,192,106,.15);filter:none}
.pc.unk .view{background:transparent;color:#5a5048;border-color:#3a3028}
.pc.unk .ph img{filter:brightness(0) opacity(.5)}.pc.unk .ph:after{content:'?';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:400 90px Chorus,serif;color:rgba(232,192,106,.35)}
.bc{background:#211912;border:1px solid rgba(201,166,96,.3)}.bc b{color:#ffe2a6}.bc small{color:#e8c06a}.bc p{color:#d8c8a8}
.chR{background:#211912;border:1px solid rgba(201,166,96,.3)}
.chR .num{background:transparent;color:#e8c06a;border:1px solid rgba(201,166,96,.6)}
.chR b{color:#ffe2a6}.chR .s{color:#a89a80}
.chR .faces img{border:1px solid rgba(201,166,96,.4)}
.chR .tag{background:transparent!important;border:1px solid}
.chR.done .num{background:rgba(232,192,106,.15);color:#ffd27a}.chR.done .tag{color:#a8d0a0;border-color:#5a7a50}
.chR.cur{border-color:#e8c06a;box-shadow:0 0 0 1px #e8c06a,0 0 24px rgba(232,192,106,.15)}.chR.cur .num{background:#e8c06a;color:#1a1208}.chR.cur .tag{color:#ffd27a;border-color:#b08a3a}
.chR.next .tag{color:#cbb990;border-color:#8a7a5a}
.chR.lock{background:#15100c;opacity:.55}.chR.lock .num{color:#5a5048;border-color:#3a3028}.chR.lock b{color:#6a6058}.chR.lock .tag{color:#6a6058;border-color:#3a3028}
.cxGo{background:transparent;border:1px solid #e8c06a;color:#e8c06a}.cxGo:hover{background:rgba(232,192,106,.15)}.cxGo[disabled]{background:transparent;color:#6a6058;border-color:#3a3028}
#cxInfo{background:rgba(18,13,10,.95);border:1px solid rgba(201,166,96,.45);color:#e9dcc2}#cxInfo .n{color:#e8c06a}#cxInfo h3{color:#ffe9c0}#cxInfo .pl{color:#cbb990}#cxInfo .wx{color:#9fb4c8}
#cxInfo .st.done{color:#a8e0a0;border-color:#5a8a50}#cxInfo .st.cur{color:#ffd27a;border-color:#b08a3a}
.cxC{background:rgba(255,240,210,.04);border:1px solid rgba(201,166,96,.2)}.cxC b{color:#ffe2a6}.cxC span{color:#d8c8a8}.cxC img{border-color:#2a2018}
#cxLegend,#cxZoom button{background:rgba(18,13,10,.9);border:1px solid rgba(201,166,96,.4);color:#cbb990}#cxZoom button{color:#e8c06a}
/* how to play: everything on one page */
.rg{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:16px}
.rc{background:#211912;border:1px solid rgba(201,166,96,.3);border-radius:12px;padding:16px 18px;position:relative}
.rc h3{margin:0 0 2px;display:flex;align-items:center;gap:12px;font:400 21px Pag,serif;color:#ffe2a6}
.rc h3 .ic{width:38px;height:38px;border-radius:50%;border:1px solid #e8c06a;display:flex;align-items:center;justify-content:center;color:#e8c06a;flex:none}.rc h3 .ic svg{width:22px;height:22px}
.rc .sub{font:italic 13.5px PagI,serif;color:#a89a80;margin:0 0 8px 50px}
.rc p{font-size:15px;margin:8px 0;color:#d8c8a8}.rc b{color:#ffd27a;font-weight:400}
.rc .tip{background:rgba(232,192,106,.08);border-left:3px solid #e8c06a;padding:7px 11px;border-radius:0 6px 6px 0;font-size:14px}
.rc kbd{min-width:38px;height:38px;font-size:15px;background:linear-gradient(#3a3028,#221a14);border:1px solid #8a6a3a;border-bottom-width:4px;color:#ffe2a6;box-shadow:none}
.rc kbd.mouse{min-width:84px;font-size:13px}
.rc .kRow{margin:7px 0}.rc .kRow span{font-size:15px;color:#e9dcc2}
.rc .demo{background:#0e0a08;border:1px solid rgba(201,166,96,.2);margin:8px 0;padding:10px 12px}
@media(max-width:900px){#cxInfo{left:10px;right:10px;width:auto;top:auto;height:55%}#cxStat .obj{display:none}#cxProf{flex-direction:column}#cxProf .art{width:100%;height:40%}.rb{flex-direction:column}.rbL{width:auto;flex-direction:row;flex-wrap:wrap}}
`;
document.head.appendChild(css);
document.body.insertAdjacentHTML('beforeend', `<div id="codex" class="hide"><div id="cxBook">
  <div id="cxTop"><h2>The Lantern-Keeper’s Book</h2>
    <div id="cxTabs"><button data-t="map">Map</button><button data-t="chars">Characters</button><button data-t="beasts">Creatures</button><button data-t="chaps">Chapters</button><button data-t="rules">How to Play</button></div>
    <div id="cxStat"><div class="obj" id="cxObj"></div><div class="k" id="cxKeys"></div><button id="cxX" title="Close (Esc)">×</button></div></div>
  <div id="cxBody">
    <div class="cxPane" id="cxP_map"><canvas id="cxMapC"></canvas><div id="cxZoom"><button id="cxZin">+</button><button id="cxZout">−</button></div>
      <div id="cxLegend"><span><i style="background:#ffd27a;box-shadow:0 0 8px #ffb040"></i>Lit · key found</span><span><i style="background:#ff8a3a"></i>Where Isolde is</span><span><i style="background:#4a4238"></i>Still in the dark</span><span style="color:#7a5a3a">Click a place to read about it</span></div>
      <div id="cxInfo" class="hide"></div></div>
    <div class="cxPane hide" id="cxP_chars"></div>
    <div class="cxPane hide" id="cxP_beasts"></div>
    <div class="cxPane hide" id="cxP_chaps"></div>
    <div class="cxPane hide" id="cxP_rules"></div>
    <div id="cxProf" class="hide"></div>
  </div></div></div>`);

let H = null, ART = null, open = false, tab = 'map', sel = -1, raf = 0;
const MV = { x: AW / 2, y: AH / 2, z: 0.5 };
const FOGP = Array.from({ length: 34 }, (_, i) => ({ x: Math.random() * AW, y: Math.random() * AH, r: 120 + Math.random() * 220, v: 6 + Math.random() * 10, a: Math.random() * 6 }));
const ASH = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random() }));
const keyIco = (on) => `<svg viewBox="0 0 64 64"><circle cx="32" cy="18" r="10" fill="none" stroke="${on ? '#f0c86a' : '#4a4238'}" stroke-width="5"/><path d="M32 28V58M32 46h9M32 54h7" stroke="${on ? '#f0c86a' : '#4a4238'}" stroke-width="5"/></svg>`;

// st = { reached: highest chapter reachable, cur: current chapter, cleared: [..], keys, objective }
function status(i, st) { const c = i + 1; if (st.cleared.includes(c) || c < st.cur || (c === st.cur && st.done)) return 'done'; if (c === st.cur) return 'cur'; if (c <= st.reached) return 'open'; return 'lock' }
const known = (who, st) => { const p = PEOPLE[who]; return p && p.first <= st.reached };

function castCard(who, role, st, small = false) {
  if (who === 'missing') { const ims = MISSING.slice(0, 4).map((w) => `<img class="cxPhoto" src="${PORT(w, 'sad')}" alt="">`).join(''); return `<div class="cxC" style="flex-wrap:wrap"><div class="grp">${ims}</div><div><b>The Missing</b><span>${role}</span></div></div>` }
  if (who === 'creatures') return `<div class="cxC"><div class="grp"><div style="width:44px;height:58px;border-radius:6px;overflow:hidden">${SHADE_SVG}</div><div style="width:44px;height:58px;border-radius:6px;overflow:hidden">${STAG_SVG}</div></div><div><b>The Shades & the Stags</b><span>${role}</span></div></div>`;
  const p = PEOPLE[who];
  const mysterious = who === 'watcher' && st.reached < 7;
  const nm = who === 'watcher' ? (mysterious ? 'The Watcher' : 'Edric Ravenscourt · The Watcher') : p.name;
  const img = who === 'mortimer' && st.reached < 6 ? `<img class="cxPhoto" src="${PORT('mortimer', 'calm')}" alt="">` : `<img src="${PORT(who, p.e)}" alt="">`;
  return `<div class="cxC">${img}<div><b>${nm}</b><span>${role}</span></div></div>`;
}
function showInfo(i) {
  const st = H.state(); sel = i; const c = CH[i], s = status(i, st);
  const box = $('#cxInfo'); box.classList.remove('hide');
  if (s === 'lock') { box.innerHTML = `<div class="n">CHAPTER ${c.n}</div><h3>???</h3><div class="pl">Somewhere in the dark</div><span class="st lock">LOCKED</span><p>The way here is not known yet. Finish Chapter ${CH[i - 1].n} and find its key, and the fog over this place will lift.</p><button class="cxGo" disabled>Locked</button>`; return }
  const btn = s === 'done' ? `<button class="cxGo" disabled>Complete ✓ · Key ${c.n} found</button>` : s === 'cur' ? (st.menu ? `<button class="cxGo" id="cxCont">Continue the journey</button>` : `<button class="cxGo" disabled>Isolde is here now</button>`) : `<button class="cxGo" id="cxPlay">Begin Chapter ${c.n}</button>`;
  box.innerHTML = `<div class="n">CHAPTER ${c.n}</div><h3>${c.t}</h3><div class="pl">${c.place}</div><span class="st ${s === 'done' ? 'done' : 'cur'}">${s === 'done' ? 'COMPLETE · KEY ' + c.n + ' FOUND' : s === 'cur' ? 'ISOLDE IS HERE' : 'THE WAY IS OPEN'}</span><div class="wx">${c.weather}</div><p>${c.d}</p><div class="n" style="margin-top:6px">WHO ISOLDE MEETS</div><div class="cxCast">${c.cast.map(([w, r]) => castCard(w, r, st)).join('')}</div>${btn}`;
  const k = $('#cxCont'); if (k) k.onclick = () => { closeCodex(true); H.cont() };
  const b = $('#cxPlay'); if (b) b.onclick = () => { closeCodex(true); H.play(i + 1) };
}
function drawMap(t) {
  const c = $('#cxMapC'); const W = c.clientWidth, Hh = c.clientHeight; if (c.width !== W || c.height !== Hh) { c.width = W; c.height = Hh }
  const x = c.getContext('2d'), st = H.state(); x.fillStyle = '#0b0807'; x.fillRect(0, 0, W, Hh);
  const ox = (sel >= 0 && W > 900 ? -210 : 0);
  x.save(); x.translate(W / 2 + ox, Hh / 2); x.scale(MV.z, MV.z); x.translate(-MV.x, -MV.y);
  x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 50; x.drawImage(ART, 0, 0); x.shadowBlur = 0;
  // the Hollow Dark: a stain of black and red over the far north
  const [dx, dy] = sitePos(LANTERN_SITES[6]); const dg = x.createRadialGradient(dx, dy + 40, 30, dx, dy + 40, 330); dg.addColorStop(0, 'rgba(30,4,4,.85)'); dg.addColorStop(0.55, 'rgba(60,10,8,.45)'); dg.addColorStop(1, 'rgba(60,10,8,0)'); x.fillStyle = dg; x.fillRect(dx - 340, dy - 300, 680, 680);
  for (const a of ASH) { const ax = dx - 300 + a.x * 600, ay = dy - 220 + ((a.y * 520 + t * 14 * a.s) % 520); x.fillStyle = `rgba(${a.s > 1 ? '255,120,80' : '120,110,110'},.55)`; x.fillRect(ax, ay, 3 * a.s, 3 * a.s) }
  // the moon over Ashgrave
  const [ax6, ay6] = sitePos(LANTERN_SITES[5]); const mg = x.createRadialGradient(ax6 + 70, ay6 - 90, 4, ax6 + 70, ay6 - 90, 70); mg.addColorStop(0, 'rgba(255,255,240,.8)'); mg.addColorStop(0.3, 'rgba(230,236,255,.35)'); mg.addColorStop(1, 'rgba(230,236,255,0)'); x.fillStyle = mg; x.beginPath(); x.arc(ax6 + 70, ay6 - 90, 70, 0, 7); x.fill();
  // the journey: a dotted road through the places reached
  x.setLineDash([10, 9]); x.lineWidth = 4; x.strokeStyle = 'rgba(122,28,24,.75)'; x.beginPath();
  for (let i = 0; i < Math.min(7, st.reached); i++) { const [sx, sy] = sitePos(LANTERN_SITES[i]); i ? x.lineTo(sx, sy) : x.moveTo(sx, sy) } x.stroke(); x.setLineDash([]);
  // the places
  LANTERN_SITES.forEach((s, i) => {
    const [sx, sy] = sitePos(s); const S = status(i, st);
    if (S === 'lock') { // covered by drifting fog
      for (let k = 0; k < 5; k++) { const fx = sx + Math.sin(t * 0.3 + k * 1.7 + i) * 40, fy = sy + Math.cos(t * 0.25 + k * 2.1) * 26; const fg = x.createRadialGradient(fx, fy, 4, fx, fy, 120); fg.addColorStop(0, 'rgba(20,16,14,.55)'); fg.addColorStop(1, 'rgba(20,16,14,0)'); x.fillStyle = fg; x.fillRect(fx - 120, fy - 120, 240, 240) }
      lanternGlyph(x, sx, sy, 2.4, false, t); x.fillStyle = '#c9b88e'; x.font = '26px Pag, Georgia'; x.textAlign = 'center'; x.fillText('?', sx, sy + 60);
    } else {
      if (S === 'cur') { x.strokeStyle = `rgba(255,140,60,${0.5 + 0.4 * Math.sin(t * 3)})`; x.lineWidth = 4; x.beginPath(); x.arc(sx, sy, 46 + 8 * Math.sin(t * 3), 0, 7); x.stroke() }
      lanternGlyph(x, sx, sy, 2.6, S === 'done' || S === 'cur', t);
      x.font = '22px Pag, Georgia'; x.textAlign = 'center'; x.fillStyle = 'rgba(234,218,182,.92)'; const lw = x.measureText(CH[i].t).width + 26; x.fillRect(sx - lw / 2, sy + 44, lw, 32); x.strokeStyle = '#3a2410'; x.lineWidth = 1.5; x.strokeRect(sx - lw / 2, sy + 44, lw, 32);
      x.fillStyle = '#2a1608'; x.fillText(`${s.n} · ${CH[i].t}`.length > 34 ? CH[i].t : `${s.n} · ${CH[i].t}`, sx, sy + 67);
      if (S === 'done') { x.fillStyle = '#3a6a30'; x.font = 'bold 26px Pag, Georgia'; x.fillText('✓', sx + 34, sy - 22) }
    }
    if (i === sel) { x.strokeStyle = '#ffe2a6'; x.lineWidth = 3; x.beginPath(); x.arc(sx, sy, 58, 0, 7); x.stroke() }
  });
  // Isolde
  if (!st.menu) { const [px, py] = sitePos(LANTERN_SITES[st.cur - 1]); playerGlyph(x, px - 46, py + 6, Math.PI / 2, 1.6) }
  // a little fog over the whole parchment
  for (const f of FOGP) { const fx = (f.x + t * f.v) % AW, fy = f.y + Math.sin(t * 0.2 + f.a) * 20; const g = x.createRadialGradient(fx, fy, 0, fx, fy, f.r); g.addColorStop(0, 'rgba(240,230,210,.07)'); g.addColorStop(1, 'rgba(240,230,210,0)'); x.fillStyle = g; x.fillRect(fx - f.r, fy - f.r, f.r * 2, f.r * 2) }
  x.restore();
}
function loop() { if (!open) return; raf = requestAnimationFrame(loop); if (tab === 'map') drawMap(performance.now() / 1000) }
function hitSite(e) {
  const c = $('#cxMapC'), r = c.getBoundingClientRect(); const ox = (sel >= 0 && c.width > 900 ? -210 : 0);
  const mx = (e.clientX - r.left - c.width / 2 - ox) / MV.z + MV.x, my = (e.clientY - r.top - c.height / 2) / MV.z + MV.y;
  let best = -1, bd = 90; LANTERN_SITES.forEach((s, i) => { const [sx, sy] = sitePos(s); const d = Math.hypot(sx - mx, sy - my); if (d < bd) { bd = d; best = i } }); return best;
}
{
  let drag = null, moved = 0; const c = $('#cxMapC');
  c.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; moved = 0; c.setPointerCapture(e.pointerId) });
  c.addEventListener('pointermove', (e) => { if (!drag) { c.style.cursor = hitSite(e) >= 0 ? 'pointer' : 'grab'; return } moved += Math.abs(e.clientX - drag[0]) + Math.abs(e.clientY - drag[1]); MV.x -= (e.clientX - drag[0]) / MV.z; MV.y -= (e.clientY - drag[1]) / MV.z; drag = [e.clientX, e.clientY] });
  c.addEventListener('pointerup', (e) => { if (drag && moved < 6) { const i = hitSite(e); if (i >= 0) showInfo(i); else { sel = -1; $('#cxInfo').classList.add('hide') } } drag = null });
  c.addEventListener('wheel', (e) => { e.preventDefault(); MV.z = Math.max(0.25, Math.min(2.5, MV.z * (e.deltaY > 0 ? 0.88 : 1.14))) }, { passive: false });
  $('#cxZin').onclick = () => (MV.z = Math.min(2.5, MV.z * 1.25)); $('#cxZout').onclick = () => (MV.z = Math.max(0.25, MV.z / 1.25));
}
/* ---------------- characters: journal cards, and a full page for each ---------------- */
const ORDER = ['isolde', 'wick', 'barnaby', 'mortimer', 'silas', 'edric', 'rowan', 'nell', 'pip', 'watcher'];
const ALL = [...ORDER, ...MISSING];
function cardOf(who, st) {
  const p = PEOPLE[who], pr = PROFILE[who], k = known(who, st), myst = who === 'watcher' && st.reached < 7;
  const nm = !k ? '???' : who === 'watcher' && !myst ? 'The Watcher' : p.name;
  const img = who === 'watcher' ? PORT('watcher', 'calm') : PORT(who, p.e);
  return `<div class="pc ${k ? '' : 'unk'} ${p.missing ? 'miss' : ''}"><div class="ph"><img src="${img}">${k ? `<span class="rl" style="background:${ROLE_COL[pr.role]}">${pr.role}</span>` : ''}</div><div class="tx"><b>${nm}</b><small>${k ? (who === 'edric' && st.reached >= 7 ? REVEAL.edric.title : pr.title) : 'Not met yet'}</small><button class="view" data-w="${who}" ${k ? '' : 'disabled'}>${k ? 'VIEW' : 'LOCKED'}</button></div></div>`;
}
function renderChars() {
  const st = H.state();
  let h = `<div class="cxH">The People of Hollowmere <small>everyone Isolde meets on her way through the seven lanterns</small></div><div class="orn"></div><div class="cxGrid">${ORDER.map((w) => cardOf(w, st)).join('')}</div>`;
  h += `<div class="cxH" style="margin-top:28px">The Missing <small>their faces are fading from every photograph in town</small></div><div class="orn"></div><div class="cxGrid">${MISSING.map((w) => cardOf(w, st)).join('')}</div>`;
  if (st.finished) h += `<div class="cxH" style="margin-top:28px">Hollowmere Remembers <small>home again, at dawn</small></div><div class="orn"></div><div class="cxGrid">${REUNION.map((w) => `<div class="pc"><div class="ph" style="height:140px"><img src="${PORT(w, w === 'isolde' || w === 'wick' || w === 'barnaby' ? 'determined' : 'hope')}"></div><div class="tx"><b>${PEOPLE[w].name}</b><small>${w === 'wick' ? 'The seventh lantern.' : PEOPLE[w].missing ? 'Home again.' : 'Waiting at the harbour.'}</small></div></div>`).join('')}</div>`;
  $('#cxP_chars').innerHTML = h;
  document.querySelectorAll('#cxP_chars .view').forEach((b) => !b.disabled && (b.onclick = () => openProfile(b.dataset.w)));
}
const stars = (n) => '★'.repeat(n) + `<u>${'★'.repeat(5 - n)}</u>`;
function openProfile(who) {
  const st = H.state(), p = PEOPLE[who], revealed = st.reached >= 7;
  let pr = PROFILE[who]; if (who === 'edric' && revealed) pr = { ...pr, ...REVEAL.edric };
  const myst = who === 'watcher' && !revealed;
  const nm = who === 'watcher' ? (revealed ? 'The Watcher' : 'The Watcher') : p.name;
  const img = who === 'watcher' ? PORT('watcher', 'angry') : PORT(who, p.e);
  const met = CH[p.first - 1];
  const hist = myst ? [...pr.hist, 'Who is behind the mask? Not even Wick will say.'] : who === 'watcher' ? [...pr.hist, 'Its true name is Edric Ravenscourt — the lost heir of Ravenscourt Hall.'] : pr.hist;
  const known_ = ALL.filter((w) => known(w, st)); const i = known_.indexOf(who);
  $('#cxProf').innerHTML = `<div class="nav"><button id="pfPrev">‹ PREV</button><button id="pfNext">NEXT ›</button><button id="pfBack">BACK TO ALL</button></div>
    <div class="art"><img class="${p.missing ? 'cxPhoto' : ''}" src="${img}"><div class="nm"><div class="tt">${pr.role.toUpperCase()}</div><h1>${nm}</h1><div class="ttl">${pr.title}</div></div></div>
    <div class="info">
      <div class="attrs"><div><b>HOME</b>${pr.home}</div><div><b>FIRST MET</b>Chapter ${met.n} · ${met.t}</div><div><b>ROLE</b>${pr.role}</div><div><b>SIGN</b><svg viewBox="-16 -16 32 32" style="width:20px;height:20px;vertical-align:-4px;color:#e8c06a">${SYM[pr.sym]}</svg> ${pr.sym[0].toUpperCase() + pr.sym.slice(1)}</div></div>
      <div class="stats">${['Courage', 'Wisdom', 'Heart', 'Mystery'].map((t, k) => `<div>${t}<i>${stars(pr.stats[k])}</i></div>`).join('')}</div>
      <div class="sec"><h4><em>I</em>Who ${p.missing ? 'they were' : 'they are'}</h4>${hist.map((t) => `<p>${t}</p>`).join('')}</div>
      <div class="sec"><h4><em>II</em>In the story</h4><p>${pr.story}</p></div>
      <div class="sec"><h4><em>III</em>${pr.role === 'Enemy' ? 'Powers' : 'Skills'}</h4><div class="skills">${pr.skills.map(([s, n, d]) => `<div class="sk"><div class="si"><svg viewBox="-16 -16 32 32">${SYM[s]}</svg></div><div><b>${n}</b><span>${d}</span></div></div>`).join('')}</div></div>
      <div class="quote">“${pr.quote}”</div>
    </div>`;
  $('#cxProf').classList.remove('hide'); $('#cxProf .info').scrollTop = 0;
  $('#pfBack').onclick = () => $('#cxProf').classList.add('hide');
  $('#pfPrev').onclick = () => openProfile(known_[(i - 1 + known_.length) % known_.length]);
  $('#pfNext').onclick = () => openProfile(known_[(i + 1) % known_.length]);
}
function renderBeasts() {
  $('#cxP_beasts').innerHTML = `<div class="cxH">The Things in the Dark <small>what hunts Isolde where the light is thin</small></div><div class="orn"></div>${CREATURES.map((c) => `<div class="bc"><div class="bi">${c.svg.replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ')}</div><div class="tx"><b>${c.n}</b><small>SEEN IN: ${c.where.toUpperCase()}</small><p>${c.d}</p><p style="display:flex;align-items:center;gap:8px"><kbd style="height:34px;min-width:34px;font-size:15px">F</kbd> raise the lantern to drive it away</p></div></div>`).join('')}`;
}
/* ---------------- chapters: the journey so far, in order ---------------- */
function renderChaps() {
  const st = H.state();
  $('#cxP_chaps').innerHTML = `<div class="cxH">The Seven Chapters <small>each lantern opens the way to the next</small></div><div class="orn"></div><div class="chL">${CH.map((c, i) => {
    const s = status(i, st), lock = s === 'lock';
    const tag = s === 'done' ? `✓ COMPLETE · KEY ${c.n}` : s === 'cur' ? 'ISOLDE IS HERE' : s === 'open' ? 'THE WAY IS OPEN' : '🔒 LOCKED';
    const sub = lock ? `Finish Chapter ${CH[i - 1].n} to find the way here.` : `${c.place} · ${c.weather}`;
    const act = s === 'open' ? `<button class="cxGo" style="width:auto;margin:0 0 0 8px;padding:8px 14px" data-c="${i + 1}">Begin</button>` : s === 'cur' && st.menu ? `<button class="cxGo cont" style="width:auto;margin:0 0 0 8px;padding:8px 14px">Continue</button>` : '';
    return `<div class="chR ${s === 'done' ? 'done' : s === 'cur' ? 'cur' : s === 'open' ? 'next' : 'lock'}"><div class="num">${c.n}</div><div><b>${lock ? '???' : c.t}</b><div class="s">${sub}</div></div><div class="faces">${lock ? '' : c.cast.filter(([w]) => PEOPLE[w]).map(([w]) => `<img src="${PORT(w, PEOPLE[w].e)}">`).join('')}</div><span class="tag">${tag}</span>${act}</div>`;
  }).join('')}</div><p style="margin-top:16px;font:italic 15px PagI,serif;color:#7a5a3a;text-align:center">The story is told in order: each chapter opens only when the one before it is complete.</p>`;
  document.querySelectorAll('#cxP_chaps .cxGo[data-c]').forEach((b) => (b.onclick = () => { closeCodex(true); H.play(+b.dataset.c) }));
  const k = document.querySelector('#cxP_chaps .cont'); if (k) k.onclick = () => { closeCodex(true); H.cont() };
}
/* ---------------- how to play ---------------- */
function renderRules() {
  $('#cxP_rules').innerHTML = `<div class="cxH">How to Play <small>the rules of the lantern, as Mortimer Gloam wrote them down</small></div><div class="orn"></div><div class="rg">${RULES.map((r) => `<div class="rc"><h3><span class="ic"><svg viewBox="-16 -16 32 32">${SYM[r.ic]}</svg></span>${r.t}</h3><div class="sub">${r.s}</div>${r.b}</div>`).join('')}</div>`;
}
function setTab(t) {
  tab = t; document.querySelectorAll('#cxTabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
  for (const k of ['map', 'chars', 'beasts', 'chaps', 'rules']) $('#cxP_' + k).classList.toggle('hide', k !== t);
  $('#cxProf').classList.add('hide');
  if (t === 'chars') renderChars(); if (t === 'beasts') renderBeasts(); if (t === 'chaps') renderChaps(); if (t === 'rules') renderRules();
}
document.querySelectorAll('#cxTabs button').forEach((b) => (b.onclick = () => setTab(b.dataset.t)));
$('#cxX').onclick = () => closeCodex();

// hooks = { state(): {...}, play(n), onClose(), art }
export function initCodex(hooks) { H = hooks }
export function openCodex(t = 'map') {
  ART = H.art(); const st = H.state(); open = true; $('#codex').classList.remove('hide');
  $('#cxObj').innerHTML = st.objective ? `<i>CURRENT OBJECTIVE</i>${st.objective}` : '';
  $('#cxKeys').innerHTML = Array.from({ length: 7 }, (_, i) => keyIco(i < st.keys)).join('');
  const c = $('#cxMapC'); MV.z = Math.min(c.clientWidth / AW, c.clientHeight / AH) * 1.05 || 0.5; MV.x = AW / 2; MV.y = AH / 2;
  sel = -1; $('#cxInfo').classList.add('hide'); setTab(t); cancelAnimationFrame(raf); loop();
  if (t === 'map') setTimeout(() => showInfo(Math.max(0, Math.min(6, st.cur - 1))), 60);
}
export function closeCodex(silent) { if (!open) return; open = false; cancelAnimationFrame(raf); $('#codex').classList.add('hide'); if (!silent) H.onClose() }
export const codexOpen = () => open;
export const codexBack = () => { if (!$('#cxProf').classList.contains('hide')) { $('#cxProf').classList.add('hide'); return true } return false };
