/** Everything the career is made of, as data. Rules that use it live in career.ts; gameplay that uses it lives in play/. */
export const LEVELS = [
  { name: 'Beginner', rep: 0, opens: 'Warehouse Studio' },
  { name: 'Professional', rep: 70, opens: 'Pier 9, and your first picture car' },
  { name: 'Specialist', rep: 190, opens: 'Demanding contracts, at higher pay' },
  { name: 'Elite Crew', rep: 380, opens: 'The Kestrel R, and one-shot scenes' },
  { name: 'Legend', rep: 640, opens: 'Brutal contracts, at the highest pay' },
] as const;

export type Difficulty = 0 | 1 | 2;
/** `ease` widens or narrows every timing window; `pay` and `rep` scale the reward. */
export const DIFFICULTY = [
  { name: 'Standard', level: 0, pay: 1, rep: 1, ease: 1 },
  { name: 'Demanding', level: 2, pay: 1.6, rep: 1.5, ease: 0.8 },
  { name: 'Brutal', level: 4, pay: 2.5, rep: 2.2, ease: 0.64 },
] as const;

export type ItemId = 'gloves' | 'boots' | 'pads' | 'tap' | 'winch' | 'store' | 'radio' | 'bcam' | 'runner' | 'insurance' | 'tyres' | 'cage' | 'engine' | 'kestrel_r' | 'look_bone' | 'look_red' | 'look_navy';
export interface Item { id: ItemId; name: string; group: 'Performer' | 'Workshop' | 'Crew' | 'Vehicle' | 'Wardrobe'; price: number; level: number; effect: string; needs?: ItemId }
export const ITEMS: Item[] = [
  { id: 'gloves', name: 'Grip gloves', group: 'Performer', price: 600, level: 0, effect: 'Carry 30% faster, throw 15% harder' },
  { id: 'boots', name: 'Sprint boots', group: 'Performer', price: 900, level: 0, effect: 'Sprint at 7.3 m/s instead of 6.6' },
  { id: 'pads', name: 'Body armour', group: 'Performer', price: 1100, level: 1, effect: 'Take higher falls, get up twice as fast' },
  { id: 'tap', name: 'High-flow tap', group: 'Workshop', price: 400, level: 0, effect: 'Fills twice as fast' },
  { id: 'winch', name: 'Geared winch', group: 'Workshop', price: 900, level: 1, effect: 'Every turn lifts twice as far' },
  { id: 'store', name: 'Rigging store', group: 'Workshop', price: 1300, level: 1, effect: 'Half of every rig is already in place' },
  { id: 'radio', name: 'Crew radio', group: 'Crew', price: 1400, level: 1, effect: 'Warnings and cues arrive 0.6 s earlier' },
  { id: 'runner', name: 'Theo, full time', group: 'Crew', price: 1800, level: 1, effect: 'Theo does one preparation job for you' },
  { id: 'bcam', name: 'Second camera', group: 'Crew', price: 2200, level: 2, effect: 'Framing never counts below 80%, quality pay up 25%' },
  { id: 'insurance', name: 'Props insurance', group: 'Crew', price: 1600, level: 2, effect: 'Halves every penalty' },
  { id: 'tyres', name: 'Rally tyres', group: 'Vehicle', price: 1500, level: 1, effect: '25% more grip' },
  { id: 'cage', name: 'Roll cage', group: 'Vehicle', price: 1900, level: 1, effect: 'Impacts do 45% less damage' },
  { id: 'engine', name: 'Race engine', group: 'Vehicle', price: 2600, level: 2, effect: '30% more power' },
  { id: 'kestrel_r', name: 'Kestrel R', group: 'Vehicle', price: 7500, level: 3, effect: 'A lighter car: quicker off the line, higher top speed' },
  { id: 'look_bone', name: 'Bone jersey', group: 'Wardrobe', price: 250, level: 0, effect: 'Look only' },
  { id: 'look_red', name: 'Tally jersey', group: 'Wardrobe', price: 350, level: 1, effect: 'Look only' },
  { id: 'look_navy', name: 'Night jersey', group: 'Wardrobe', price: 350, level: 2, effect: 'Look only' },
];

export type PlaceId = 'warehouse' | 'port';
export const PLACES: Record<PlaceId, { name: string; slate: string }> = { warehouse: { name: 'Warehouse Studio', slate: 'Stage 01' }, port: { name: 'Pier 9', slate: 'Container terminal, 18:40' } };

export type ProductionId = 'green_thumb' | 'last_second' | 'collapsing_set' | 'big_escape' | 'wrong_hero' | 'high_speed' | 'perfect_take' | 'fragile' | 'ran_yesterday' | 'send_derek';
export interface Goal { id: string; text: string; pay: number; optional?: boolean }
export interface Contract {
  /** 'work' is done by hand and tested once; everything else is shot */
  kind?: 'work'; id: ProductionId; title: string; company: string; mark: 'leaf' | 'box' | 'arch' | 'wave' | 'mask' | 'chevron' | 'ring' | 'freight' | 'cog' | 'ramp'; place: PlaceId; level: number;
  base: number; rep: number; quality: number; par: number; timeBonus: number;
  pitch: string; brief: string; goals: Goal[];
}
/** `par` is the take length, in seconds, that earns the whole time bonus. */
export const CONTRACTS: Contract[] = [
  { id: 'green_thumb', title: 'GREEN THUMB', company: 'Fern & Daughters', mark: 'leaf', place: 'warehouse', level: 0, base: 450, rep: 30, quality: 250, par: 0, timeBonus: 0,
    pitch: 'We sell houseplants. We want it to feel like a war film.', brief: 'Water the cast. Then catch them.',
    goals: [{ id: 'main', text: 'Save four falling plants', pay: 250 }, { id: 'all', text: 'Save all six', pay: 200, optional: true }, { id: 'dry', text: 'Do not flood the studio', pay: 80, optional: true }] },
  { id: 'last_second', title: 'LAST SECOND', company: 'Blackwick Pictures', mark: 'box', place: 'warehouse', level: 0, base: 600, rep: 36, quality: 300, par: 12, timeBonus: 0,
    pitch: 'You leave the tower as the clock hits zero. Not before. Definitely not after.', brief: 'Build the box rig, power the clock, then jump on zero.',
    goals: [{ id: 'main', text: 'Jump clear and land in the boxes', pay: 350 }, { id: 'close', text: 'Leave with under a second left', pay: 300, optional: true }] },
  { id: 'collapsing_set', title: 'THE COLLAPSING SET', company: 'Marrow Lane', mark: 'arch', place: 'warehouse', level: 1, base: 1200, rep: 52, quality: 500, par: 14, timeBonus: 200,
    pitch: 'The house falls on you. There is a window. Stand where the window is.', brief: 'Raise the house front, set your mark, then trust it.',
    goals: [{ id: 'main', text: 'Let the house fall around you', pay: 600 }, { id: 'out', text: 'Get off the set', pay: 250 }, { id: 'clean', text: 'Nothing hits you', pay: 300, optional: true }] },
  { id: 'big_escape', title: 'THE BIG ESCAPE', company: 'Overpass Films', mark: 'wave', place: 'port', level: 1, base: 2500, rep: 64, quality: 600, par: 22, timeBonus: 400,
    pitch: 'He steals the car. He jumps the dock. The car is a rental, so please be careful.', brief: 'Get the car ready, lose the chase, jump the slip.',
    goals: [{ id: 'main', text: 'Stop in the box', pay: 1000 }, { id: 'jump', text: 'Jump the slip', pay: 500 }, { id: 'car', text: 'Keep the car above 70%', pay: 300, optional: true }] },
  { id: 'wrong_hero', title: 'THE WRONG HERO', company: 'Second Lunch Comedy', mark: 'mask', place: 'warehouse', level: 1, base: 1500, rep: 56, quality: 500, par: 0, timeBonus: 0,
    pitch: 'Our lead walked out. You are the lead. The villain is a mannequin called Derek.', brief: 'Do what Mara says. Ignore Theo.',
    goals: [{ id: 'main', text: 'Follow seven of ten directions', pay: 700 }, { id: 'theo', text: 'Never obey Theo', pay: 350, optional: true }] },
  { id: 'high_speed', title: 'HIGH SPEED', company: 'Vantage Motor Unit', mark: 'chevron', place: 'port', level: 2, base: 3600, rep: 78, quality: 900, par: 0, timeBonus: 0,
    pitch: 'You, a camera car, four metres between you. Hold it there.', brief: 'Check the car, then stay in the frame at speed.',
    goals: [{ id: 'main', text: 'Hold formation for 60% of the lap', pay: 1400 }, { id: 'tight', text: 'Hold it for 85%', pay: 800, optional: true }, { id: 'car', text: 'Never touch the camera car', pay: 400, optional: true }] },
  { id: 'perfect_take', title: 'THE PERFECT TAKE', company: 'Halcyon', mark: 'ring', place: 'warehouse', level: 3, base: 6000, rep: 110, quality: 1600, par: 16, timeBonus: 800,
    pitch: 'One shot. No cuts. Everyone has said it cannot be done, mostly Theo.', brief: 'Six beats, one unbroken take.',
    goals: [{ id: 'main', text: 'Finish the shot', pay: 2000 }, { id: 'beats', text: 'Hit all six beats', pay: 1200, optional: true }, { id: 'clean', text: 'Do not break anything you were not asked to', pay: 600, optional: true }] },
];
CONTRACTS.unshift(
  { id: 'send_derek', kind: 'work', title: 'SEND DEREK', company: 'Meridian Stunts', mark: 'ramp', place: 'warehouse', level: 0, base: 460, rep: 30, quality: 360, par: 0, timeBonus: 0,
    pitch: 'We insure the dummy, not the ramp.', brief: 'Cut it, screw it down, plug it in, and launch Derek.',
    goals: [{ id: 'main', text: 'Derek lands on the mats', pay: 280 }, { id: 'far', text: 'He clears the distance on the board', pay: 160 }, { id: 'flush', text: 'Every screw flush', pay: 110, optional: true }, { id: 'waste', text: 'One cut for every board', pay: 90, optional: true }] },
  { id: 'ran_yesterday', kind: 'work', title: 'IT RAN YESTERDAY', company: 'Calder Motor Works', mark: 'cog', place: 'warehouse', level: 0, base: 430, rep: 28, quality: 340, par: 0, timeBonus: 0,
    pitch: 'One picture car, several opinions about what is wrong with it.', brief: 'Fix the engine, change the wheel, fit the smoke. Then Dov slides it.',
    goals: [{ id: 'main', text: 'It drives, slides and stops', pay: 280 }, { id: 'smoke', text: 'Smoke during the slide', pay: 140 }, { id: 'click', text: 'Every wheel nut to the click', pay: 120, optional: true }, { id: 'tidy', text: 'Leave nothing under the bonnet', pay: 80, optional: true }] },
  { id: 'fragile', kind: 'work', title: 'FRAGILE', company: 'Northgate Freight', mark: 'freight', place: 'warehouse', level: 0, base: 380, rep: 24, quality: 320, par: 0, timeBonus: 0,
    pitch: 'We move things for film people. Film people own a lot of gnomes.', brief: 'Pack it, tape it, strap it down. Then Dov drives.',
    goals: [{ id: 'main', text: 'Everything arrives in one piece', pay: 260 }, { id: 'label', text: 'It goes to the right place', pay: 120 }, { id: 'neat', text: 'Tape that Mara cannot fault', pay: 110, optional: true }, { id: 'phone', text: 'Send nobody’s phone', pay: 90, optional: true }] },
);
export const contract = (id: ProductionId) => CONTRACTS.find((c) => c.id === id)!;
export const item = (id: ItemId) => ITEMS.find((i) => i.id === id)!;
