{
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// いま見ている場所を、下のメニューに示す
const links = [...document.querySelectorAll('#dock a')], parts = links.map(a => document.querySelector(a.hash)), order = links.map((_, i) => i).sort((a, b) => parts[a].compareDocumentPosition(parts[b]) & 4 ? -1 : 1);
const top = document.querySelector('.hero');
const where = () => { document.body.classList.toggle('past', top.getBoundingClientRect().bottom < innerHeight * .8); let now = -1; for (const i of order) if (parts[i].getBoundingClientRect().top < innerHeight * .5) now = i; links.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
addEventListener('scroll', where, { passive: true }); where();

// 雪と、砕けた星
const air = $('air'), ax = air.getContext('2d'), star = $('star'), scene = star.parentElement, hint = $('hint'); let W, H, flakes = [], bits = [], broken = 0;
const soft = document.createElement('canvas'); soft.width = soft.height = 32;
{ const c = soft.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(.35, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }
const size = () => {
  const b = air.getBoundingClientRect(), k = Math.min(devicePixelRatio, 2); W = b.width; H = b.height; air.width = W * k; air.height = H * k; ax.setTransform(k, 0, 0, k, 0, 0);
  flakes = Array.from({ length: W < 900 ? 34 : 80 }, () => { const z = Math.random() ** 2; return { x: Math.random() * W, y: Math.random() * H, s: 2 + z * 5, v: 14 + z * 46, p: Math.random() * 6, a: .35 + .5 * Math.random() }; });
  if (still) paint(0, 0);
};
const paint = (t, dt) => {
  ax.clearRect(0, 0, W, H);
  for (const f of flakes) { f.y += f.v * dt; if (f.y > H) f.y = -10; ax.globalAlpha = f.a; ax.drawImage(soft, f.x + Math.sin(t / 1700 + f.p) * 14, f.y, f.s, f.s); }
  bits = bits.filter(b => (b.l -= dt) > 0);
  for (const b of bits) { b.vy += 330 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.w * dt; ax.save(); ax.translate(b.x, b.y); ax.rotate(b.r); ax.globalAlpha = Math.min(1, b.l * 1.8); ax.fillStyle = b.c; ax.beginPath(); ax.moveTo(0, -b.s); ax.lineTo(b.s * .8, b.s * .5); ax.lineTo(-b.s * .7, b.s * .6); ax.fill(); ax.restore(); }
};
// 星は、こわしても戻る
const said = ['こわれて、戻った', '何度でも、戻る', 'こわしつづけたら…？'];
star.addEventListener('click', () => {
  if (star.classList.contains('gone')) return;
  const a = star.getBoundingClientRect(), h = air.getBoundingClientRect(), cx = a.x - h.x + a.width / 2, cy = a.y - h.y + a.height / 2;
  if (!still) for (let i = 0; i < 150; i++) { const g = Math.random() * 6.28, q = Math.random() * a.width * .42, v = 30 + Math.random() ** 2 * 380; bits.push({ x: cx + Math.cos(g) * q, y: cy + Math.sin(g) * q, vx: Math.cos(g) * v, vy: Math.sin(g) * v - 90, s: a.width * (.012 + Math.random() ** 2 * .06), l: 1.2 + Math.random() * .9, r: g, w: Math.random() * 10 - 5, c: ['#ffd98a', '#fff0c8', '#f0a93c'][i % 3] }); }
  star.classList.add('gone'); scene.classList.add('gone');
  setTimeout(() => { star.classList.remove('gone'); scene.classList.remove('gone'); hint.textContent = said[Math.min(broken++, 2)]; }, still ? 300 : 1500);
});
let last = 0, seen = true;
new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(air);
const frame = t => { const dt = Math.min((t - last) / 1000, .05); last = t; if (seen) paint(t, dt); requestAnimationFrame(frame); };
let wide = 0; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; size(); } }); wide = innerWidth; size(); if (!still) requestAnimationFrame(frame);

// 出演者と、始まるまでの時間
const link = u => /^https:\/\/([\w-]+\.)*tiktok\.com\//.test(u);
fetch('data/cast.json', { cache: 'no-cache' }).then(r => r.json()).then(d => {
  for (const n of d.nights) {
    const box = el('section'), h = el('h2'), when = el('span'), ul = el('ul');
    when.append(el('b', '', n.day + '曜'), el('b', '', new Date(n.start).toLocaleTimeString('ja-JP', { timeZone: 'Asia/Tokyo', hour: 'numeric', minute: '2-digit' })));
    h.append(el('strong', '', n.date.replace('月', '/').replace('日', '')), when);
    for (const id of n.cast) {
      const p = d.people[id], ok = link(p.url), a = el(ok ? 'a' : 'div'), li = el('li');
      if (ok) a.href = p.url;
      if (p.icon) a.append(Object.assign(el('img'), { src: p.icon, alt: '', width: 120, height: 120 }));
      const who = el('span', '', p.name); if (ok) who.append(el('small', '', 'TikTok LIVE')); a.append(who); li.append(a); ul.append(li);
    }
    box.append(h, ul); $('nights').append(box);
  }
  where();
  const tick = () => {
    const now = Date.now(); let text = '2夜の配信は終わりました。ありがとうございました';
    for (const n of d.nights) {
      const m = Math.ceil((Date.parse(n.start) - now) / 60000);
      if (m > 0) { const days = Math.floor(m / 1440), h = Math.floor(m / 60) % 24; text = `${n.title}まで あと${days ? days + '日' : ''}${days || h ? h + '時間' : ''}${m % 60}分`; break; }
      if (m > -300) { text = `${n.title}、開催中です`; break; }
    }
    $('count').textContent = text;
  };
  tick(); setInterval(tick, 15000);
});

// ギフト一覧。data/gifts.json を差し替えると、開いたままの画面も1分ほどで変わる
const kinds = {
  help: ['助ける', 'follower heartme cookie milk snowman cake dog snowarmy'],
  trouble: ['邪魔する', 'snowball coal icicle frozen mini killerbunny ginger prison grinch giant hotpotato cracker shuffle launch mobgacha visit'],
  luck: ['ガチャ', 'minigift deal gobi toolgacha dare gacha_rare gacha_ultra goldengift'],
  mark: ['名前が残る', 'ornament toy wreath statue party skyname pet'],
  all: ['みんなで', 'minion snowfight starride']
};
const kindOf = k => Object.keys(kinds).find(n => kinds[n][1].split(' ').includes(k)) || 'other';
let gifts = [], pick = '', stamp = '', open = false;
const few = () => innerWidth < 620 ? 6 : 9;
// 最初に見せるぶんは、どの種類からも順に選ぶ
const sample = (all, n) => { const by = {}; for (const g of all) (by[kindOf(g.key)] ??= []).push(g); const out = []; for (let i = 0; out.length < n && i < all.length; i++) for (const k in by) if (by[k][i] && out.length < n) out.push(by[k][i]); return all.filter(g => out.includes(g)); };
const draw = () => {
  const names = { '': 'すべて', ...Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, v[0]])), other: 'そのほか' };
  $('tabs').replaceChildren(...Object.entries(names).filter(([k]) => !k || gifts.some(g => kindOf(g.key) === k)).map(([k, v]) => {
    const b = el('button', '', v); b.type = 'button'; b.setAttribute('aria-pressed', k === pick); b.onclick = () => { pick = k; draw(); const n = $('tabs').querySelector('[aria-pressed=true]'); n.focus({ preventScroll: true }); }; return b;
  }));
  const shown = gifts.filter(g => !pick || kindOf(g.key) === pick), part = !pick && !open && shown.length > few() ? sample(shown, few()) : shown;
  $('more').hidden = part.length === shown.length; $('more').textContent = `残り${shown.length - part.length}種類も見る`;
  $('list').replaceChildren(...part.map(g => {
    const li = el('li'), i = el('img'), t = el('div', 't'), k = kindOf(g.key), c = el('div', 'c', g.coins ? g.coins.toLocaleString('ja-JP') : '無料');
    Object.assign(i, { src: `img/gift/${encodeURIComponent(g.key)}.webp`, alt: '', width: 160, height: 160, loading: 'lazy' }); i.onerror = () => { i.onerror = null; i.src = 'img/gift/goldengift.webp'; };
    if (g.coins) c.append(el('small', '', 'コイン')); t.append(el('span', `k ${k}`, names[k]), el('b', '', g.label), el('span', 'g', g.gift)); li.append(i, t, c); return li;
  }));
};
$('more').onclick = () => { open = true; draw(); };
const load = () => fetch('data/gifts.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw r.status; return r.json(); }).then(d => {
  if (d.updated === stamp) return; stamp = d.updated; gifts = d.gifts; draw();
  $('gnote').textContent = d.final ? '配信中に送ると、その人のゲームの中ですぐに起こります。' : '配信中に送ると、その人のゲームの中ですぐに起こります。いまは準備中の内容で、本番までに変わることがあります。';
  $('gtime').textContent = `最終更新 ${new Date(d.updated).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`;
}).catch(() => { if (!gifts.length) $('gnote').textContent = 'ギフト一覧を読みこめませんでした。ページを開き直してください。'; });
load(); setInterval(() => document.hidden || load(), 60000);
document.addEventListener('visibilitychange', () => document.hidden || load());
}
