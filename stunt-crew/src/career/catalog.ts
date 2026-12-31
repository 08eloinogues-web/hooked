/** Everything the career is made of, as data. Rules that use it live in career.ts; gameplay that uses it lives in play/. */
export const LEVELS = [
  { name: 'Beginner', rep: 0, opens: 'Warehouse Studio' },
  { name: 'Professional', rep: 70, opens: 'Pier 9 and Alder Street' },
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

export type ItemId = 'gloves' | 'boots' | 'pads' | 'tap' | 'winch' | 'store' | 'radio' | 'bcam' | 'runner' | 'insurance' | 'tyres' | 'cage' | 'engine' | 'kestrel_r' | 'look_bone' | 'look_red' | 'look_navy' | 'belt' | 'driver' | 'wrap' | 'straps';
export type Group = 'Performer' | 'Workshop' | 'Crew' | 'Vehicle' | 'Wardrobe'; export const GROUPS: Group[] = ['Performer', 'Workshop', 'Crew', 'Vehicle', 'Wardrobe'];
/** a figure that changes: without it, with it, and the top of the scale */
export interface Stat { label: string; from: number; to: number; max: number; unit: string }
export interface Item { id: ItemId; name: string; group: Group; price: number; level: number; effect: string; /** one line on the thing itself */ text: string; /** parts of the model on the turntable */ model: string[]; stats: Stat[] }
export const ITEMS: Item[] = [
  { id: 'gloves', name: 'Grip gloves', group: 'Performer', price: 600, level: 0, effect: 'Carry 30% faster, throw 15% harder', text: 'Leather palms, rubber knuckles.', model: ['p_gloves'], stats: [{ label: 'Carrying speed', from: 3.1, to: 4.05, max: 5, unit: 'm/s' }, { label: 'Throw', from: 100, to: 115, max: 130, unit: '%' }] },
  { id: 'boots', name: 'Sprint boots', group: 'Performer', price: 900, level: 0, effect: 'Sprint at 7.3 m/s instead of 6.6', text: 'Light, grippy, already broken in.', model: ['p_boots'], stats: [{ label: 'Sprint', from: 6.6, to: 7.3, max: 8, unit: 'm/s' }] },
  { id: 'pads', name: 'Body armour', group: 'Performer', price: 1100, level: 1, effect: 'Take higher falls, get up twice as fast', text: 'Goes under the costume. Mostly.', model: ['p_pads'], stats: [{ label: 'Survivable landing', from: 9, to: 11.5, max: 14, unit: 'm/s' }, { label: 'Back on your feet', from: 1, to: 2, max: 2.5, unit: 'x' }] },
  { id: 'tap', name: 'High-flow tap', group: 'Workshop', price: 400, level: 0, effect: 'Fills twice as fast', text: 'More water, sooner.', model: ['tap'], stats: [{ label: 'Fill rate', from: 1, to: 2, max: 2.5, unit: 'x' }] },
  { id: 'winch', name: 'Geared winch', group: 'Workshop', price: 900, level: 1, effect: 'Every turn lifts twice as far', text: 'A second set of gears, so your arms can retire.', model: ['winch', 'crank'], stats: [{ label: 'Lift per turn', from: 1, to: 2, max: 2.5, unit: 'x' }] },
  { id: 'store', name: 'Rigging store', group: 'Workshop', price: 1300, level: 1, effect: 'Half of every rig is already in place', text: 'Everything racked, sorted and labelled by Theo.', model: ['p_rack'], stats: [{ label: 'Rig already in place', from: 0, to: 50, max: 100, unit: '%' }] },
  { id: 'belt', name: 'Tool belt', group: 'Workshop', price: 500, level: 0, effect: 'Reach for a screw and the right tool is in your hand', text: 'Every tool on set, on your hips.', model: ['p_belt'], stats: [{ label: 'Trips to the bench', from: 100, to: 0, max: 100, unit: '%' }] },
  { id: 'driver', name: 'Torque driver', group: 'Workshop', price: 700, level: 0, effect: 'Screws and nuts forgive you for longer', text: 'Slows down just before you ruin it.', model: ['drill'], stats: [{ label: 'Room for error', from: 100, to: 180, max: 200, unit: '%' }] },
  { id: 'wrap', name: 'Bubble wrap', group: 'Workshop', price: 450, level: 0, effect: 'Packed things survive 60% harder knocks', text: 'Do not pop it. Theo has counted the bubbles.', model: ['p_wrap'], stats: [{ label: 'Survivable knock', from: 100, to: 160, max: 200, unit: '%' }] },
  { id: 'straps', name: 'Ratchet straps', group: 'Workshop', price: 650, level: 1, effect: 'Hold a load tight without crushing it', text: 'They click politely before it is too late.', model: ['p_straps'], stats: [{ label: 'Safe tension', from: 100, to: 150, max: 200, unit: '%' }] },
  { id: 'radio', name: 'Crew radio', group: 'Crew', price: 1400, level: 1, effect: 'Warnings and cues arrive 0.6 s earlier', text: 'Dov can now warn you before it falls.', model: ['p_radio'], stats: [{ label: 'Earlier warning', from: 0, to: 0.6, max: 1, unit: 's' }] },
  { id: 'runner', name: 'Theo, full time', group: 'Crew', price: 1800, level: 1, effect: 'Theo does one preparation job for you', text: 'He was going to help anyway. Now he is allowed.', model: ['slate', 'clap'], stats: [{ label: 'Preparation done for you', from: 0, to: 1, max: 2, unit: 'job' }] },
  { id: 'bcam', name: 'Second camera', group: 'Crew', price: 2200, level: 2, effect: 'Framing never counts below 80%, quality pay up 25%', text: 'Somebody else also points a camera at you.', model: ['hero', 'head'], stats: [{ label: 'Lowest framing score', from: 0, to: 80, max: 100, unit: '%' }, { label: 'Quality pay', from: 100, to: 125, max: 150, unit: '%' }] },
  { id: 'insurance', name: 'Props insurance', group: 'Crew', price: 1600, level: 2, effect: 'Halves every penalty', text: 'Covers props, sets and one mannequin.', model: ['p_policy'], stats: [{ label: 'Penalties you pay', from: 100, to: 50, max: 100, unit: '%' }] },
  { id: 'tyres', name: 'Rally tyres', group: 'Vehicle', price: 1500, level: 1, effect: '25% more grip', text: 'Softer rubber, deeper grooves.', model: ['wheel'], stats: [{ label: 'Grip', from: 100, to: 125, max: 150, unit: '%' }] },
  { id: 'cage', name: 'Roll cage', group: 'Vehicle', price: 1900, level: 1, effect: 'Impacts do 45% less damage', text: 'Steel tube between you and the scenery.', model: ['p_cage'], stats: [{ label: 'Damage taken', from: 100, to: 55, max: 100, unit: '%' }] },
  { id: 'engine', name: 'Race engine', group: 'Vehicle', price: 2600, level: 2, effect: '30% more power', text: 'Louder than the old one. Also faster.', model: ['p_engine'], stats: [{ label: 'Power', from: 100, to: 130, max: 150, unit: '%' }] },
  { id: 'kestrel_r', name: 'Kestrel R', group: 'Vehicle', price: 7500, level: 3, effect: 'A lighter car: quicker off the line, higher top speed', text: 'The same car with everything unnecessary removed.', model: ['car'], stats: [{ label: 'Weight', from: 100, to: 86, max: 100, unit: '%' }, { label: 'Top speed', from: 100, to: 112, max: 130, unit: '%' }] },
  { id: 'look_bone', name: 'Bone jersey', group: 'Wardrobe', price: 250, level: 0, effect: 'Look only', text: 'Clean until the first take.', model: ['p_jersey'], stats: [] },
  { id: 'look_red', name: 'Tally jersey', group: 'Wardrobe', price: 350, level: 1, effect: 'Look only', text: 'Easy to spot in the rubble.', model: ['p_jersey'], stats: [] },
  { id: 'look_navy', name: 'Night jersey', group: 'Wardrobe', price: 350, level: 2, effect: 'Look only', text: 'For night shoots and hiding from Mara.', model: ['p_jersey'], stats: [] },
];

export type PlaceId = 'warehouse' | 'port' | 'alder';
export const PLACES: Record<PlaceId, { name: string; slate: string; level: number; text: string }> = {
  warehouse: { name: 'Warehouse Studio', slate: 'Stage 01', level: 0, text: 'Home. One stage, one workshop, one kettle.' }, alder: { name: 'Alder Street', slate: 'Backlot, 21:10', level: 1, text: 'A whole street with nothing behind it.' }, port: { name: 'Pier 9', slate: 'Container terminal, 18:40', level: 1, text: 'Cranes, containers and a very cold landing.' } };

export type ProductionId = 'green_thumb' | 'last_second' | 'collapsing_set' | 'big_escape' | 'wrong_hero' | 'high_speed' | 'perfect_take' | 'fragile' | 'ran_yesterday' | 'send_derek' | 'handle_with_dread' | 'night_flight' | 'other_car' | 'big_order' | 'light_street';
export interface Goal { id: string; text: string; pay: number; optional?: boolean }
export interface Contract {
  /** 'work' is done by hand and tested once; everything else is shot */
  kind?: 'work'; id: ProductionId; title: string; company: string; mark: 'leaf' | 'box' | 'arch' | 'wave' | 'mask' | 'chevron' | 'ring' | 'freight' | 'cog' | 'ramp' | 'column' | 'bird'; place: PlaceId; level: number; /** the job this one is built on, and what is different about it */ on?: ProductionId; twist?: 'rush' | 'exact' | 'heap'; /** only for people this company already trusts: jobs done for them */ exclusive?: number;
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
/** Work in other places, for other people, with something changed that changes how you do it. */
CONTRACTS.push(
  { id: 'light_street', kind: 'work', title: 'LIGHT THE STREET', company: 'Nightjar Pictures', mark: 'bird', place: 'alder', level: 1, base: 1300, rep: 54, quality: 620, par: 0, timeBonus: 0,
    pitch: 'It is a night scene. We would like to see some of it.', brief: 'Patch the lamps, aim them, place the camera. Then we roll.',
    goals: [{ id: 'main', text: 'Every mark is lit', pay: 620 }, { id: 'cam', text: 'The camera sees the whole scene', pay: 280 }, { id: 'fuse', text: 'Never blow the fuse', pay: 220, optional: true }, { id: 'dark', text: 'Keep the window dark', pay: 180, optional: true }] },
  { id: 'handle_with_dread', kind: 'work', on: 'fragile', twist: 'rush', title: 'HANDLE WITH DREAD', company: 'Palladine Museum', mark: 'column', place: 'alder', level: 1, base: 1150, rep: 50, quality: 560, par: 0, timeBonus: 0,
    pitch: 'These have survived two thousand years. The van leaves in five minutes.', brief: 'Pack for the museum before the van goes without you.',
    goals: [{ id: 'main', text: 'Everything arrives in one piece', pay: 520 }, { id: 'label', text: 'It goes to the right place', pay: 220 }, { id: 'time', text: 'Send it with a minute to spare', pay: 260, optional: true }, { id: 'neat', text: 'Tape that Mara cannot fault', pay: 180, optional: true }] },
  { id: 'night_flight', kind: 'work', on: 'send_derek', twist: 'exact', title: 'NIGHT FLIGHT', company: 'Nightjar Pictures', mark: 'bird', place: 'alder', level: 2, base: 1900, rep: 62, quality: 760, par: 0, timeBonus: 0,
    pitch: 'He has to land exactly there. Not near there. There.', brief: 'Build the ramp, then drop Derek on the mark.',
    goals: [{ id: 'main', text: 'Derek lands on the mats', pay: 700 }, { id: 'far', text: 'He lands within half a metre of the mark', pay: 520 }, { id: 'flush', text: 'Every screw flush', pay: 260, optional: true }, { id: 'waste', text: 'One cut for every board', pay: 220, optional: true }] },
  { id: 'other_car', kind: 'work', on: 'ran_yesterday', twist: 'heap', exclusive: 2, title: 'THE OTHER CAR', company: 'Calder Motor Works', mark: 'cog', place: 'alder', level: 1, base: 1600, rep: 58, quality: 700, par: 0, timeBonus: 0,
    pitch: 'You fixed the good one. This is the other one.', brief: 'Everything is wrong with it. Everything.',
    goals: [{ id: 'main', text: 'It drives, slides and stops', pay: 700 }, { id: 'smoke', text: 'Smoke during the slide', pay: 300 }, { id: 'click', text: 'Every wheel nut to the click', pay: 260, optional: true }, { id: 'tidy', text: 'Leave nothing under the bonnet', pay: 180, optional: true }] },
  { id: 'big_order', kind: 'work', on: 'fragile', twist: 'heap', exclusive: 2, title: 'THE BIG ORDER', company: 'Northgate Freight', mark: 'freight', place: 'warehouse', level: 1, base: 1500, rep: 56, quality: 660, par: 0, timeBonus: 0,
    pitch: 'You are our favourite. This is what that gets you.', brief: 'Two orders, one truck, no gnomes harmed.',
    goals: [{ id: 'main', text: 'Everything arrives in one piece', pay: 680 }, { id: 'label', text: 'It goes to the right place', pay: 300 }, { id: 'neat', text: 'Tape that Mara cannot fault', pay: 240, optional: true }, { id: 'phone', text: 'Send nobody’s phone', pay: 180, optional: true }] },
);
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

/** Everyone who might ring. `text` is the whole of what there is to know about them. */
export const COMPANIES: { name: string; mark: Contract['mark']; text: string }[] = [
  { name: 'Northgate Freight', mark: 'freight', text: 'Moves other people’s props' }, { name: 'Calder Motor Works', mark: 'cog', text: 'Picture cars, mostly running' }, { name: 'Meridian Stunts', mark: 'ramp', text: 'Second unit, first to leave' }, { name: 'Fern & Daughters', mark: 'leaf', text: 'Houseplants with ambition' }, { name: 'Blackwick Pictures', mark: 'box', text: 'Thrillers with countdowns' },
  { name: 'Marrow Lane', mark: 'arch', text: 'Period drama, falling masonry' }, { name: 'Second Lunch Comedy', mark: 'mask', text: 'Comedies, allegedly' }, { name: 'Overpass Films', mark: 'wave', text: 'Chases near water' }, { name: 'Palladine Museum', mark: 'column', text: 'Very old, very insured' }, { name: 'Nightjar Pictures', mark: 'bird', text: 'Only shoots after dark' }, { name: 'Vantage Motor Unit', mark: 'chevron', text: 'Cars, filmed from other cars' }, { name: 'Halcyon', mark: 'ring', text: 'One shot at a time' },
];

/** What a job asks of you, in the order you do it. */
export const STEPS: Record<ProductionId, string[]> = {
  green_thumb: ['Water the plants', 'Catch what falls', 'Aim the lamp', 'Frame the shot'], last_second: ['Rebuild the rig', 'Connect the power', 'Beat the clock'], collapsing_set: ['Raise the house', 'Place the bags', 'Stand in the window'], wrong_hero: ['Find the prop', 'Swap in the dummy', 'Hit the line'], perfect_take: ['Set every station', 'Frame the shot', 'One take, no mistakes'], big_escape: ['Pump the tyres', 'Fuel the car', 'Jump the slip'], high_speed: ['Prepare the camera car', 'Hold formation', 'Keep it in one piece'],
  fragile: ['Pack', 'Tape', 'Label', 'Strap'], big_order: ['Pack two orders', 'Tape', 'Label', 'Strap'], handle_with_dread: ['Pack', 'Tape', 'Label', 'Beat the van'], ran_yesterday: ['Find the fault', 'Change the wheel', 'Fit the smoke'], other_car: ['Find every fault', 'Change the wheel', 'Fit the smoke'], send_derek: ['Cut the boards', 'Screw them down', 'Patch the power', 'Launch'], night_flight: ['Cut the boards', 'Screw them down', 'Patch the power', 'Land on the mark'], light_street: ['Patch the lamps', 'Aim them', 'Place the camera', 'Roll'],
};
