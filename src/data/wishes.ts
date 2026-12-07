export interface AdventWish {
  day: number;
  title: string;
  blessing: string;
  ritual: string;
  seal: 'pine' | 'cedar' | 'anise';
}

export const DECEMBER_WISHES: AdventWish[] = [
  {
    day: 1,
    title: 'First frost',
    blessing: 'May December open slowly, with quiet mornings and warm hands.',
    ritual: 'Light a single beeswax taper at dusk before turning on any lamps.',
    seal: 'pine',
  },
  {
    day: 2,
    title: 'Cedar & hearth',
    blessing: 'Wishing you rooms that hold warmth long after the snow settles outside.',
    ritual: 'Steep dried orange peel and a cinnamon stick on low heat for an hour.',
    seal: 'cedar',
  },
  {
    day: 3,
    title: 'Unrushed hours',
    blessing: 'May you find an evening this week with nowhere else to be.',
    ritual: 'Leave your phone in another room while finishing a warm mug.',
    seal: 'anise',
  },
  {
    day: 4,
    title: 'Small kindnesses',
    blessing: 'May the quiet thought you send someone today return tenfold.',
    ritual: 'Write two honest sentences to an old friend you have missed.',
    seal: 'pine',
  },
  {
    day: 5,
    title: 'Winter table',
    blessing: 'Wishing you good bread, clear glasses, and easy conversation.',
    ritual: 'Set the table even for a simple weeknight supper.',
    seal: 'cedar',
  },
  {
    day: 6,
    title: 'Early twilight',
    blessing: 'May the short northern days feel like an invitation to rest.',
    ritual: 'Walk outside for five minutes just as the streetlights wake.',
    seal: 'anise',
  },
  {
    day: 7,
    title: 'Candlelit stillness',
    blessing: 'Wishing you peace that stays steady through every busy afternoon.',
    ritual: 'Play one slow piano record while the kettle comes to a simmer.',
    seal: 'pine',
  },
  {
    day: 8,
    title: 'Evergreen boughs',
    blessing: 'May what matters most stay green through the coldest weeks.',
    ritual: 'Place a fresh spruce sprig in a glass of cold water by the window.',
    seal: 'pine',
  },
  {
    day: 9,
    title: 'Soft snowfall',
    blessing: 'Wishing you the hush that falls over a street under fresh snow.',
    ritual: 'Watch the window for a full minute without reaching for anything.',
    seal: 'cedar',
  },
  {
    day: 10,
    title: 'Warm wool',
    blessing: 'May comfort find you in every small detail of the week.',
    ritual: 'Warm a heavy blanket before settling in for the evening.',
    seal: 'anise',
  },
  {
    day: 11,
    title: 'Shared laughter',
    blessing: 'Wishing you the kind of laughter that lingers past midnight.',
    ritual: 'Call someone whose voice always makes a winter day lighter.',
    seal: 'pine',
  },
  {
    day: 12,
    title: 'Midwinter glow',
    blessing: 'May steady light meet you wherever December feels dark.',
    ritual: 'Cluster three candles of different heights on a ceramic plate.',
    seal: 'cedar',
  },
  {
    day: 13,
    title: 'Star anise & clove',
    blessing: 'Wishing your kitchen the unmistakable scent of the holidays.',
    ritual: 'Warm spiced apple cider slowly with star anise and whole cloves.',
    seal: 'anise',
  },
  {
    day: 14,
    title: 'Paper & ink',
    blessing: 'May your wishes travel far and arrive right when they are needed.',
    ritual: 'Seal a handwritten note for someone across the miles.',
    seal: 'pine',
  },
  {
    day: 15,
    title: 'Clear winter sky',
    blessing: 'Wishing you crisp air, bright stars, and a clear mind.',
    ritual: 'Step onto the porch after dark and look up before heading to bed.',
    seal: 'cedar',
  },
  {
    day: 16,
    title: 'Gentle pace',
    blessing: 'May nothing on your list steal the joy of the season itself.',
    ritual: 'Cross off one unnecessary obligation and keep the evening free.',
    seal: 'anise',
  },
  {
    day: 17,
    title: 'Old songs',
    blessing: 'Wishing you familiar melodies that bring back the best winters.',
    ritual: 'Queue a favourite holiday album from childhood while cooking.',
    seal: 'pine',
  },
  {
    day: 18,
    title: 'Open doors',
    blessing: 'May every guest who crosses your threshold feel immediately at ease.',
    ritual: 'Keep extra tea, clementines, and a spare pair of slippers ready.',
    seal: 'cedar',
  },
  {
    day: 19,
    title: 'Quiet gratitude',
    blessing: 'Wishing you space to name the quiet gifts this year has brought.',
    ritual: 'Write down three small moments from this year worth keeping.',
    seal: 'anise',
  },
  {
    day: 20,
    title: 'Longest shadow',
    blessing: 'May you rest well as the winter solstice draws near.',
    ritual: 'Turn down the lights an hour earlier than usual tonight.',
    seal: 'pine',
  },
  {
    day: 21,
    title: 'Winter solstice',
    blessing: 'From tonight onward, the light quietly begins its return.',
    ritual: 'Toast the turning of the year with whatever warms your glass.',
    seal: 'cedar',
  },
  {
    day: 22,
    title: 'Last ribbons',
    blessing: 'Wishing you calm hands for the final preparations.',
    ritual: 'Tie gifts in kraft paper and cotton twine with a pine needle tucked in.',
    seal: 'anise',
  },
  {
    day: 23,
    title: 'The hush before',
    blessing: 'May the eve of the eve feel tender, unhurried, and bright.',
    ritual: 'Take a slow evening stroll past lit windows in the neighbourhood.',
    seal: 'pine',
  },
  {
    day: 24,
    title: 'Christmas Eve',
    blessing: 'Merry Christmas. May your home be filled with warmth, peace, and love.',
    ritual: 'Gather close, raise a glass at midnight, and welcome Christmas morning.',
    seal: 'cedar',
  },
];

export const EVENING_NOTES = [
  {
    time: '18:00',
    heading: 'Hearth & spiced aperitif',
    detail: 'Warm cider, roasted chestnuts, and the first taper lit at twilight.',
  },
  {
    time: '20:00',
    heading: 'Candlelight Christmas supper',
    detail: 'Long linen table, pine boughs, and unhurried stories passed around.',
  },
  {
    time: '23:30',
    heading: 'Midnight snowfall toast',
    detail: 'Quiet wishes spoken at the window as Christmas morning arrives.',
  },
];

export interface SealOption {
  id: 'pine' | 'cedar' | 'anise';
  label: string;
  inscription: string;
}

export const SEAL_OPTIONS: SealOption[] = [
  { id: 'pine', label: 'Nordic pine', inscription: 'Peace & evergreen light' },
  { id: 'cedar', label: 'Warm cedar', inscription: 'Hearth, warmth & home' },
  { id: 'anise', label: 'Star anise', inscription: 'Quiet joy this Christmas' },
];
