const $ = s => document.querySelector(s); let subT = 0, gen = 0;
export const UI = {
  sub(t, who = '', d = 0) { const e = $('#sub'); if (!t) { e.classList.remove('on'); return; } e.innerHTML = ''; if (who) { const b = document.createElement('b'); b.textContent = who; e.append(b); } const s = document.createElement('span'); s.textContent = t; s.className = who ? 'v' : 'th'; e.append(s); e.classList.add('on'); clearTimeout(subT); if (d) subT = setTimeout(() => e.classList.remove('on'), d * 1000); },
  task(t) { const e = $('#task'); if (this._t === t) return; this._t = t; e.classList.remove('on'); if (t) setTimeout(() => { if (this._t !== t) return; e.querySelector('span').textContent = t; e.classList.add('on'); }, 450); },
  hint(t, d = 6) { const e = $('#hint'); e.textContent = t; e.classList.add('on'); clearTimeout(this._h); this._h = setTimeout(() => e.classList.remove('on'), d * 1000); },
  prompt(t, k = 'E', prog = 0) { const e = $('#prompt'); if (!t) { e.classList.remove('on'); $('#dot').classList.remove('hot'); return; } if (this._p !== k + t) { this._p = k + t; e.querySelector('i').textContent = k; e.querySelector('span').textContent = t; } e.classList.add('on'); $('#dot').classList.add('hot'); e.style.setProperty('--p', prog); },
  hud(on) { document.body.classList.toggle('hud', on); },
  // карточки на чёрном
  async cards(list) { const g = ++gen; const e = $('#cards'); e.classList.add('on'); for (const [t, d, c] of list) { e.innerHTML = ''; const p = document.createElement('p'); p.className = c || ''; p.textContent = t; e.append(p); await new Promise(r => setTimeout(r, 60)); p.classList.add('in'); await new Promise(r => setTimeout(r, (d + 1) * 1000 * this.speed)); p.classList.remove('in'); await new Promise(r => setTimeout(r, 1000 * this.speed)); if (g !== gen) return; } e.classList.remove('on'); },
  speed: 1,
  note(title, text) { this.sub(''); const e = $('#note'); e.querySelector('h3').textContent = title; const b = e.querySelector('div.t'); b.innerHTML = ''; for (const l of text.split('\n')) { const p = document.createElement('p'); p.textContent = l; b.append(p); } e.classList.add('on'); this.noteOpen = true; return new Promise(r => { this._nr = r; }); },
  closeNote() { if (!this.noteOpen) return; $('#note').classList.remove('on'); this.noteOpen = false; this._nr && this._nr(); },
  choice(list) { const e = $('#choice'); e.innerHTML = ''; list.forEach((t, i) => { const d = document.createElement('div'); const k = document.createElement('i'); k.textContent = i + 1; const s = document.createElement('span'); s.textContent = t; d.append(k, s); e.append(d); }); e.classList.add('on'); this.choosing = list.length; return new Promise(r => { this._cr = r; }); },
  pick(i) { if (!this.choosing || i >= this.choosing) return; this.choosing = 0; $('#choice').classList.remove('on'); this._cr(i); },
  title(on, sub = '') { $('#title').classList.toggle('on', on); $('#title small').textContent = sub; },
  screen(n) { for (const s of ['menu', 'pause', 'settings', 'load']) $('#' + s).classList.toggle('on', s === n); document.body.classList.toggle('cursor', !!n); this.cur = n; }, $,
};
