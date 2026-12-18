// Ghar ka material aur kharcha estimate. Saara hisaab formulas se (thumb rules), AI se nahi.
(function (root) {
  const RATES = {
    cement: ["Cement (50 kg bag)", "bag", 370], steel: ["Sariya / TMT steel", "kg", 65], sand: ["Ret (sand)", "cft", 70],
    aggregate: ["Gitti (aggregate)", "cft", 50], bricks: ["Eent (bricks)", "nag", 8], tiles: ["Floor + bathroom tiles", "sqft", 60],
    paint: ["Putty + paint (material)", "sqft", 14], door: ["Darwaza (frame ke saath)", "nag", 9000], window: ["Khidki (grill ke saath)", "nag", 6500],
    electric: ["Bijli fitting", "sqft built-up", 150], plumbing: ["Plumbing + sanitary (per bathroom)", "set", 40000],
    water: ["Waterproofing, hardware, anya", "sqft built-up", 100], labour: ["Mazdoori (labour)", "sqft built-up", 400],
  };
  const QUALITY = { basic: 0.8, standard: 1, premium: 1.5 }; // sirf finishing items par
  const FINISH = ["tiles", "paint", "door", "window", "electric", "plumbing", "water"];

  function estimate(input, rates) {
    const k = input.unit === "m" ? 3.28084 : 1;
    const L = input.length * k, B = input.breadth * k, H = input.height * k;
    const floors = Math.round(input.floors), rooms = Math.round(input.rooms), baths = Math.round(input.baths);
    if (!(L >= 6 && L <= 500 && B >= 6 && B <= 500)) throw new Error("Length aur breadth 6 se 500 feet ke beech daalein.");
    if (!(H >= 7 && H <= 20)) throw new Error("Floor height 7 se 20 feet ke beech daalein.");
    if (!(floors >= 1 && floors <= 4)) throw new Error("Floors 1 se 4 ke beech daalein.");
    if (!(rooms >= 1 && rooms <= 20 && baths >= 0 && baths <= 10)) throw new Error("Rooms (1-20, har floor) aur bathroom (0-10, har floor) sahi daalein.");

    const A = L * B, built = A * floors;
    // deewar: bahar 9 inch, andar 4.5 inch (rooms grid mein)
    const cols = Math.ceil(Math.sqrt(rooms)), rows = Math.ceil(rooms / cols);
    const ext = 2 * (L + B), inner = (cols - 1) * Math.min(L, B) + (rows - 1) * Math.max(L, B) + baths * 12;
    const brickwork = floors * (ext * H * 0.75 + inner * H * 0.375) * 0.85 + ext * 3 * 0.375; // 15% darwaze-khidki, + parapet
    // RCC M20: slab 5", beam/column/lintel/seedhi slab ka 60%, footing
    const rcc = floors * A * (5 / 12) * 1.6 + A * 0.25 * Math.max(1, floors * 0.75);
    const pcc = A * 0.25;
    const plasterArea = floors * (2 * inner * H + ext * H * 2 + A) * 0.9;
    const mortar = brickwork * 0.3; // dry mortar 1:6

    const qty = {
      cement: (rcc * 0.228 + mortar / 7 / 1.226 + plasterArea * 0.0075 + pcc * 0.097 + built * 0.015) * 1.05,
      sand: (rcc * 0.42 + mortar * 6 / 7 + plasterArea * 0.055 + pcc * 0.47 + built * 0.08) * 1.05,
      aggregate: (rcc * 0.84 + pcc * 0.95) * 1.05,
      steel: rcc * 3.2,
      bricks: brickwork * 11.5,
      tiles: built * 0.95 + floors * baths * 150,
      paint: plasterArea,
      door: floors * (rooms + baths) + 1,
      window: floors * (Math.ceil(rooms * 1.5) + baths),
      electric: built,
      plumbing: floors * baths,
      water: built,
      labour: built,
    };
    const q = QUALITY[input.quality] || 1;
    const items = Object.keys(RATES).map((id) => {
      const [name, unit, def] = RATES[id];
      const given = rates && rates[id];
      const rate = Number.isFinite(given) && given >= 0 ? given : def;
      const quantity = Math.ceil(qty[id]);
      const eff = FINISH.includes(id) ? rate * q : rate;
      return { id, name, unit, quantity, rate: Math.round(eff * 100) / 100, amount: Math.round(quantity * eff) };
    });
    const subtotal = items.reduce((a, i) => a + i.amount, 0);
    const extra = Math.round(subtotal * 0.05);
    const total = subtotal + extra;
    return { items, subtotal, extra, total, built: Math.round(built), perSqft: Math.round(total / built) };
  }

  const api = { estimate, RATES };
  if (typeof module !== "undefined") module.exports = api;
  else root.Estimator = api;
})(typeof window !== "undefined" ? window : globalThis);
