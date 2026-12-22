// Local nearest-neighbour classifier. The training examples are synthetic.
// Preserves legacy 6-index classify() / infer() behavior AND adds classifyService()
// covering all 9 OniT service catalog categories via stable string IDs.

const examples = [
  'ac|air conditioner|ac repair|ac service|ac cooling nahi kar raha|ac thanda nahi kar raha|ac gas refill|water leaking from ac|split ac installation|not cooling|एसी ठंडा नहीं कर रहा|एसी की सर्विस',
  'plumbing|plumber|leaking tap|tap leak|nal se pani tapak raha hai|nal leak|pipe leakage|pipe se paani aa raha|blocked drain|flush broken|sink clogged|toilet leaking|नल से पानी टपक रहा है',
  'electrician|electrical|fan stopped working|switchboard|light bulb|wiring|socket broken|switch repair|fan not working|pankha nahi chal raha|bijli|पंखा नहीं चल रहा',
  'cleaning|deep cleaning|clean my house|bathroom cleaning|kitchen cleaning|sofa cleaning|safai|saaf karna|घर की सफाई',
  'appliances|appliance repair|washer|washing machine repair|washing machine leaking|fridge not cooling|refrigerator|microwave|water purifier|geyser|फ्रिज खराब',
  'carpenter|carpentry|broken chair|door stuck|door hinge|cabinet|wooden furniture repair|wardrobe|shelf installation|table broken|darwaza|दरवाजा खराब',
]

// Stage 3 — Extended 9-category synthetic examples keyed by stable service ID
const extendedExamples = [
  ['electrician', 'electrician|electrical|fan stopped working|switchboard|light bulb|wiring|socket broken|switch repair|fan not working|pankha nahi chal raha|bijli|पंखा नहीं चल रहा'],
  ['plumber', 'plumbing|plumber|leaking tap|tap leak|nal se pani tapak raha hai|nal leak|pipe leakage|pipe se paani aa raha|blocked drain|flush broken|sink clogged|toilet leaking|नल से पानी टपक रहा है'],
  ['carpenter', 'carpenter|carpentry|broken chair|door stuck|door hinge|cabinet|wooden furniture repair|wardrobe|shelf installation|table broken|darwaza|दरवाजा खराब'],
  ['ro-services', 'ro|ro service|water purifier|ro filter|ro membrane|purifier leaking|paani filter|tds check|aquaguard|ro installation'],
  ['kitchen-appliances', 'kitchen appliance|washing machine|washer|fridge not cooling|refrigerator|microwave|chimney|mixer|dishwasher|oven|geyser|फ्रिज खराब'],
  ['ac-services', 'ac|air conditioner|ac repair|ac service|ac cooling nahi kar raha|ac thanda nahi kar raha|ac gas refill|water leaking from ac|split ac installation|not cooling|एसी ठंडा नहीं कर रहा|एसी की सर्विस'],
  ['cctv', 'cctv|security camera|dome camera|dvr|nvr|camera not working|camera installation|surveillance|camera feed'],
  ['digital-lock', 'digital lock|smart lock|door lock keypad|fingerprint lock|smart deadbolt|lock battery|keypad not working|lock installation'],
  ['pick-and-drop', 'pick and drop|pickup and drop|pick up appliance|deliver appliance|service centre drop|return delivery|pickup service|transport appliance'],
]

const REPEAT_REGEX =
  /\b(again|repeat|same issue|last week|still|revisit|previous|warranty|phir|fir|dobara|dubara|pehle|wapas|pichle|days ago)\b|फिर|पहले|दोबारा/i

function tokens(s) {
  const words = s
    .toLowerCase()
    .replace(/\ba\.c\.?/g, 'ac')
    .replace(/[^\p{L}\p{M}0-9 ]/gu, ' ')
    .split(/\s+/)
    .filter(
      (x) =>
        x &&
        !/^(the|i|my|a|is|again|phir|se|ka|ki|ke|kar|raha|hai|nahi|not|working|broken|stopped|service|repair|please|mera|से|है|नहीं|खराब)$/.test(
          x,
        ),
    )
  return [
    ...new Set(
      words.flatMap((w) => [
        w,
        ...(w.length > 4 ? [...Array(w.length - 2)].map((_, i) => '#' + w.slice(i, i + 3)) : []),
      ]),
    ),
  ]
}

function buildIndex(rawPairs) {
  const docs = rawPairs.flatMap(([key, list]) =>
    list.split('|').map((s) => ({ key, terms: tokens(s) })),
  )
  const freq = new Map()
  for (const d of docs) for (const w of d.terms) freq.set(w, (freq.get(w) || 0) + 1)
  const weight = (w) =>
    (w[0] === '#' ? 0.12 : 1) * Math.log((1 + docs.length) / (1 + (freq.get(w) || 0))) ** 2
  const lengthSq = (v) => v.reduce((n, w) => n + weight(w), 0)
  return { docs, freq, lengthSq, keys: rawPairs.map(([key]) => key) }
}

const legacyIndex = buildIndex(examples.map((list, idx) => [idx, list]))
const catalogIndex = buildIndex(extendedExamples)

function runMatch(index, text) {
  const q = tokens(text).filter((w) => index.freq.has(w))
  const scores = new Map(index.keys.map((k) => [k, 0]))
  for (const { key, terms } of index.docs) {
    const common = terms.filter((w) => q.includes(w))
    if (!common.some((w) => w[0] !== '#') && common.length < 3) continue
    const similarity = index.lengthSq(common) / Math.sqrt(index.lengthSq(terms) * index.lengthSq(q))
    scores.set(key, Math.max(scores.get(key) || 0, similarity))
  }
  const entries = [...scores.entries()]
  const top = Math.max(...entries.map(([, v]) => v))
  const winner =
    top >= 0.31 && entries.filter(([, v]) => top - v < 0.04).length === 1
      ? entries.find(([, v]) => v === top)?.[0]
      : null
  return { winner, repeat: REPEAT_REGEX.test(text) }
}

export function classify(text) {
  const { winner, repeat } = runMatch(legacyIndex, text)
  return {
    category: winner === null || winner === undefined ? -1 : winner,
    repeat,
  }
}

export function classifyService(text) {
  const { winner, repeat } = runMatch(catalogIndex, text)
  return {
    serviceId: winner,
    repeat,
  }
}

export function infer(i, q) {
  const tests = [
    [/clean|wash|jet/i, /install|fitting/i],
    [/clog|block|drain/i, /fitting|toilet|flush/i],
    [/socket|switch/i, /wiring/i],
    [/sofa/i, /kitchen/i],
    [/fridge|refriger|फ्रिज/i, /geyser|microwave|purifier/i],
    [/furniture|chair|table/i, /shelf/i],
  ]
  if (!tests[i]) return 0
  return tests[i][0].test(q) ? 1 : tests[i][1].test(q) ? 2 : 0
}
