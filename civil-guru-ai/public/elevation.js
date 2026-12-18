// Front elevation drawing (SVG). Bina internet / API key ke banti hai.
(function (root) {
  const THEMES = {
    modern: { wall: "#f3f1ec", accent: "#3f4a5a", trim: "#d97706", door: "#6b3f22" },
    classic: { wall: "#f6e7c8", accent: "#a4512f", trim: "#ffffff", door: "#5a2f1b" },
    traditional: { wall: "#f2d3b0", accent: "#8c2f22", trim: "#f7f0e0", door: "#4a2a14" },
  };
  function elevationSVG(o) {
    const style = THEMES[o.style] ? o.style : "modern", t = THEMES[style];
    const width = Math.min(120, Math.max(10, Number(o.width) || 25));
    const floors = Math.min(4, Math.max(1, Math.round(o.floors) || 1));
    const fh = Math.min(14, Math.max(8, Number(o.height) || 10));
    const s = Math.min(640 / width, 440 / (floors * fh + 9)); // px per foot
    const W = width * s, F = fh * s, base = 560, x = (900 - W) / 2, plinth = 1.5 * s;
    const top = base - plinth - floors * F;
    const r = (x, y, w, h, fill, extra = "") => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}" ${extra}/>`;
    const win = (wx, wy, ww, wh) => r(wx - 4, wy - 7, ww + 8, 5, t.accent) + r(wx, wy, ww, wh, "#8fc3e8", `stroke="${t.accent}" stroke-width="3"`) +
      `<path d="M${wx + ww / 2} ${wy}v${wh}M${wx} ${wy + wh / 2}h${ww}" stroke="${t.accent}" stroke-width="1.5"/>`;
    let g = r(0, 0, 900, 640, "url(#sky)") + r(0, base, 900, 80, "#8a9a6b") + r(0, base + 34, 900, 46, "#70757d");
    g += r(x, top, W, floors * F, t.wall, 'stroke="#555" stroke-width="1.5"') + r(x, base - plinth, W, plinth, "#8d8478");
    const tower = W * 0.36; // bahar nikla hua hissa
    g += r(x, top, tower, floors * F, t.accent, 'opacity="0.18"');
    for (let i = 0; i < floors; i++) {
      const y = base - plinth - (i + 1) * F;
      g += r(x - 8, y - 3, W + 16, 7, t.accent) + r(x - 8, y + 4, W + 16, 3, t.trim);
      g += win(x + tower * 0.18, y + F * 0.3, tower * 0.64, F * 0.42);
      const rx = x + tower, rw = W - tower;
      if (i === 0) {
        const dw = Math.min(rw * 0.3, 4 * s), dh = F * 0.75, dx = rx + rw * 0.12;
        g += r(dx - 8, y + F - dh - 10, dw + 16, 7, t.accent) + r(dx, y + F - dh, dw, dh, t.door, 'stroke="#2b1a0d" stroke-width="2"') +
          `<circle cx="${dx + dw * 0.82}" cy="${y + F - dh / 2}" r="3" fill="#e8c55a"/>` + win(rx + rw * 0.56, y + F * 0.3, rw * 0.32, F * 0.42);
      } else {
        g += r(rx + rw * 0.12, y + F * 0.22, rw * 0.3, F * 0.75, "#8fc3e8", `stroke="${t.accent}" stroke-width="3"`) + win(rx + rw * 0.56, y + F * 0.3, rw * 0.32, F * 0.42);
        const by = y + F * 0.64; // balcony
        g += r(rx + 4, by, rw - 4, 4, t.accent) + r(rx + 4, y + F - 6, rw - 4, 8, t.accent);
        for (let p = rx + 8; p < x + W - 2; p += 11) g += r(p, by, 2.5, F * 0.36, t.accent);
      }
    }
    if (style === "modern") g += r(x - 8, top - 3 * s, W + 16, 3 * s, t.wall, 'stroke="#555"') + r(x - 8, top - 3 * s - 6, W + 16, 7, t.accent) + r(x + 10, top - 3 * s - 2 * s, tower - 20, 2 * s, t.accent);
    else if (style === "classic") {
      g += r(x - 10, top - 8, W + 20, 8, t.trim, 'stroke="#555"');
      for (let p = x; p < x + W - 6; p += 14) g += r(p, top - 2.5 * s, 6, 2.5 * s - 8, t.trim, 'stroke="#999"');
      g += r(x - 6, top - 2.5 * s - 6, W + 12, 7, t.accent);
    } else g += `<path d="M${x - 24} ${top}L${x + W / 2} ${top - 4.5 * s}L${x + W + 24} ${top}Z" fill="${t.accent}" stroke="#4a1b12" stroke-width="3"/><circle cx="${x + W / 2}" cy="${top - 1.6 * s}" r="${0.8 * s}" fill="#8fc3e8" stroke="${t.trim}" stroke-width="3"/>`;
    for (const tx of [x - 55, x + W + 55]) if (tx > 30 && tx < 870) g += r(tx - 5, base - 60, 10, 60, "#70492c") + `<circle cx="${tx}" cy="${base - 80}" r="32" fill="#3f7d45"/>`;
    g += `<path d="M${x} ${base + 22}H${x + W}M${x} ${base + 14}v16M${x + W} ${base + 14}v16" stroke="#111" stroke-width="1.5"/>`;
    g += `<text x="450" y="${base + 55}" text-anchor="middle" font-size="17" fill="#fff">Front width ${Math.round(width * 10) / 10} ft  |  ${floors === 1 ? "Ground floor" : "G+" + (floors - 1)}  |  floor height ${Math.round(fh * 10) / 10} ft</text>`;
    g += `<text x="450" y="34" text-anchor="middle" font-size="22" font-weight="700" fill="#0f2a4a">Front Elevation - Civil Guru AI</text>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="640" viewBox="0 0 900 640" font-family="sans-serif"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9d3f5"/><stop offset="1" stop-color="#eef7ff"/></linearGradient></defs>${g}</svg>`;
  }
  const api = { elevationSVG };
  if (typeof module !== "undefined") module.exports = api;
  else root.Elevation = api;
})(typeof window !== "undefined" ? window : globalThis);
