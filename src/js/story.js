import * as THREE from 'three';
import { A } from './audio.js';
import { UI } from './ui.js';
import { BOOTH } from './exterior.js';
import { U } from './materials.js';

const RP = { x: 9.5, y: 1.1, z: -4.05 }, FD = { x: -2.75, y: 1.3, z: 0 }, BASE = 'МЫС', IL = 'ВОРОНОВ';
export function story(G) {
  const { player: pl, W, X, ui, ilya } = G; const wait = G.wait, until = G.until; const S = G.flags; const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const think = async (t, d) => { d = d ?? Math.max(2.2, t.length * .062 + 1); ui.sub(t, '', d); await wait(d + .15); };
  const say = async (who, id, text, o = {}) => { ui.sub(text, who); await Promise.race([A.voice(id, o), G.fast ? wait(.2) : new Promise(r => setTimeout(r, 14000))]); await wait(o.after ?? .5); ui.sub(''); };
  const radio = (id, t, o) => say(BASE, id, t, { radio: true, p: RP, gain: 1.5, ref: 2.4, ...o });
  const act = (id, label, fn, o = {}) => { G.acts[id] = { label, fn, ...o }; }; const off = (...ids) => ids.forEach(i => delete G.acts[i]);
  const fade = (to, d) => G.tween(v => { G.post.f.uFade.value = v; }, G.post.f.uFade.value, to, d);
  const lamps = async (on, step = .16) => { for (const l of W.lamps) { l.on = on; l.fl = on ? 1.1 : .5; l.dim = 1; A.click({ x: l.x, y: l.y, z: l.z }, .3); await wait(step); } G.garland = on ? 1 : 0; };
  const power = on => { W.lamps.forEach(l => { l.on = on; l.k = on ? 1 : 0; l.dim = 1; }); G.garland = on ? 1 : 0; G.radioOn = on ? 1 : 0; G.dieselOn = on; A.gen = on ? 1 : 0; };
  const save = n => { try { localStorage.setItem('chapter', n); } catch { } };

  // мелочи, доступные внутри
  const small = () => {
    act('mirror', 'Посмотреть', () => think('Стекло в инее. Себя не разглядеть.'), { free: 1 });
    act('tea', 'Осмотреть', () => think('Чай горячий. Кружка одна.'), { free: 1 });
    act('calendar', 'Посмотреть', () => think('Двадцатое обведено красным. Дальше он дни не зачёркивал.'), { free: 1 });
    act('clock', 'Посмотреть', () => think('Стоят. На пяти минутах пятого.'), { free: 1 });
    act('photo', 'Посмотреть', () => think('Мы с Ильёй. Сентябрь, первый борт.'), { free: 1 });
    act('bedV', 'Осмотреть', () => think('Постель Ильи. Он тут давно не спал.'), { free: 1 });
    act('box', 'Осмотреть', async () => { S.box = 1; await think('Это моя кровать. Матрас свёрнут, вещи в коробке.'); await think('«Передать жене»… Что за шутки?'); }, { free: 1 });
    if (!S.chess) act('chess', 'Сделать ход', async () => { off('chess'); S.chess = 1; const k = W.dyn.knight; A.click({ x: 2.3, y: .8, z: -3.1 }, .4); await G.tween(v => { k.o.position.lerpVectors(k.from, k.to, v); k.o.position.y = Math.sin(v * Math.PI) * .07; }, 0, 1, .7); A.click({ x: 2.3, y: .8, z: -3.1 }, .8); await think('Конь на f3. Я всегда так начинаю.'); }, { free: 1 });
    act('door_lab', 'Открыть', async () => { A.latch({ x: 14, y: 1, z: 0 }); if (!S.lab) { S.lab = 1; ui.sub('Заперто изнутри. За дверью кто-то дышит.', '', 3); await wait(3); await say('ЗА ДВЕРЬЮ', 'i1', 'Никого нет… Никого нет… Здесь никого нет.', { p: { x: 14.8, y: 1.3, z: 0 }, lp: 620, gain: 1.6 }); await think('Илья?.. Это же я.'); } else await think('Заперто изнутри.'); }, { free: 1 });
    act('door_front', 'Открыть', () => think('Там пурга. Хватит с меня.'), { free: 1 });
  };
  const note = async (title, text) => { A.paper(); G.frozen = true; pl.lock = true; pl.look = false; await ui.note(title, text); A.paper(); pl.lock = pl.look = false; G.frozen = false; };
  const P1 = 'Лист из тетради Воронова';
  const page1 = () => note(P1, '11 декабря. Ночь теперь круглые сутки.\nЛебедев снова начал конём на f3. Говорю: тебя же любой школьник прочитает. Смеётся.\nНарядили ёлку. До Нового года три недели, но он сказал — пусть горит, с ней как-то не так пусто.\n19 декабря. Расставили новую партию. Ход его. Доиграем, когда вернётся со смены.');
  const page2 = () => note(P1, '20 декабря. Пурга вторые сутки. Лебедев вышел к будке в 01:40. Обещал — двадцать минут.\n02:00. Нет.\n02:30. Нет.\n03:00. Дошёл с фонарём до третьей вешки. Дальше не видно собственной руки. Вернулся.\n03:40. Закрыл дверь на засов.\nНе знаю зачем.');
  const page3 = () => note(P1, '20 декабря, позже. В четыре утра постучали.\nТри удара. Потом ещё три. Он кричал: «Илья, это я».\nДва с лишним часа на минус сорока семи. После такого не ходят и не кричат. Я погасил свет и ждал, когда оно уйдёт.\nСтучало сорок минут.\nУтром я открыл.\nОн там и сидит. Я не смог его занести.');
  const page4 = () => note(P1, '25 декабря.\n02:10 — сам завёлся дизель. Я не выходил из лаборатории.\n02:25 — кто-то сидел у рации.\n' + (S.chess ? '02:40 — на доске конь стоит на f3. Я его туда не ставил.\n' : '02:40 — у моей кружки на клеёнке иней. В форме ладони.\n') + '03:05 — вставлен предохранитель.\nОн чинит станцию. Он ходит и зовёт меня по имени.\nОн не знает.\nГосподи, он не знает.');

  const ch = {
    async 1() {
      G.setZone('out'); G.weather('storm', 1); ilya.hide(); pl.tp(BOOTH.x + 3.2, BOOTH.z - 1.2, 1.2, 0); pl.lock = true; G.post.f.uFade.value = 0; A.windK = .5; X.win.uniforms.uK.value = 1; X.win.uniforms.uS.value = 2;
      if (!G.fast) await ui.cards([['Полярная станция «Полынья»', 2.2], ['25 декабря 1986 года', 1.8], ['01:40', 1.6, 'time']]);
      A.windK = 1.25; ui.hud(true); pl.lock = false; fade(1, 3.5); await wait(1.5); await think('Пурга. Двадцать минут до метеобудки и обратно — так мы договорились.');
      ui.hint('WASD — идти    Shift — быстрее    E — действие'); ui.task('Снять показания с метеобудки'); let done = 0;
      act('booth', 'Открыть будку', async () => { off('booth'); A.creak(.1, X.items.booth.p); const d = X.dyn.boothDoor; await G.tween(v => { d.rotation.y = v; }, 0, 1.9, .9); await think('Минус сорок семь.'); await think('Странно. Совсем не холодно.'); done = 1; }); await until(() => done);
      ui.task('Вернуться на станцию по вешкам'); think('Теперь назад. По флажкам, и не терять верёвку.');
      let sh = 0; until(() => pl.pos.x < -8 && pl.pos.x > -25).then(async () => { sh = 1; think('Свет горит. Илья не спит.'); const u = X.win.uniforms.uS; await G.tween(v => { u.value = v; }, .85, .05, 3.4); await wait(3.2); await G.tween(v => { u.value = v; }, .05, -.9, 3); });
      let st = 0; act('door_front', 'Открыть', async () => {
        if (st === 0) { st = 1; A.latch(FD); await think('Заперто. Изнутри.'); G.acts.door_front.label = 'Постучать'; ui.task('Постучать'); return; }
        A.knock(FD, .8); await wait(1.5); if (st === 1) { st = 2; await think('Илья! Открой, это я!'); return; } if (st === 2) { st = 3; await think('Илья! Я здесь!'); return; }
        off('door_front'); pl.lock = true; ui.task(''); await wait(1); A.pop({ x: 0, y: 1.4, z: -3.3 }); X.win.uniforms.uK.value = 0; await think('…Почему он погасил свет?'); A.knock(FD, .8); G.tween(v => { G.frostScr = v; }, 0, .85, 7); A.windK = 1.9; A.drone = .8; await wait(2.2); A.knock(FD, .7); await wait(2); A.knock(FD, .5); fade(0, 3); await wait(1.9); A.knock(FD, .3); await wait(2); st = 9; }); await until(() => st === 9); ui.sub('');
      ui.hud(false); A.windK = .4; A.drone = .3; await ui.cards([['Я стучал, пока не перестал чувствовать руки.', 2.6], ['А потом я оказался внутри.', 2.6]]); G.frostScr = 0; await ch[2]();
    },
    async 2() {
      save(2); G.setZone('in'); G.weather('storm', 1); power(false); ilya.hide(); pl.tp(-1.6, .1, -Math.PI / 2, 0); pl.lock = true; G.post.f.uFade.value = 0; X.win.uniforms.uK.value = 0; A.windK = 1; A.drone = .25; G.acts = {}; small(); G.slit = 1; ui.hud(true); await wait(.8); fade(1, 3); pl.lock = false;
      await think('Тамбур. Кто-то всё-таки открыл.'); await think('Илья?'); ui.task('Найти Илью'); ui.hint('F — погасить или зажечь фонарь'); await until(() => pl.pos.x > 1.2); await wait(.6); think('Темно. Дизель встал.'); ui.task('Запустить дизель');
      until(() => pl.pos.x > 5.5 && pl.pos.z < 1).then(async () => { G.slitShadow = 1; A.step('wood', { x: 14.6, y: 0, z: 0 }, 1.4); await wait(.7); A.step('wood', { x: 15, y: 0, z: .4 }, 1.2); });
      let v = 0, r = 0; const dy = W.dyn; const tryStart = () => think('Не схватывает. Сначала кран на топливном баке.');
      act('start', 'Пустить дизель', () => tryStart(), { free: 1 });
      act('valve', 'Открыть кран', async () => { off('valve'); v = 1; think('Топливо пошло.'); act('start', 'Крутить стартер', async () => { off('start'); r = 1; }, { hold: 2.6, tick: 'crank' }); }, { hold: 1.3, prog: k => { dy.valve.rotation.x = k * 4; }, tick: 'creak' });
      await until(() => r); A.gen = 1; G.dieselOn = true; pl.shake = .4; await wait(1.4); await lamps(true, .22); await wait(1); await think('Завёлся сразу. Тёплый — его заглушили недавно.'); await ch[3](1);
    },
    async 3(seq) {
      save(3); if (!seq) { G.setZone('in'); G.weather('storm', 1); power(true); ilya.hide(); pl.tp(10.6, 1.9, 0); G.acts = {}; small(); G.slit = 1; ui.hud(true); fade(1, 1.5); await wait(1.5); }
      G.radioOn = 1; A.static_ = 1; ui.task('Ответить базе из радиорубки'); await radio('b1a', 'Полынья, Полынья, я Мыс. Ответьте.'); let s = 0; act('radio', 'Ответить', () => { off('radio'); s = 1; }); let n = 0; (async () => { while (!s) { await wait(11); if (!s) await radio('b1a', 'Полынья, Полынья, я Мыс. Ответьте.'); } })(); await until(() => s); pl.lock = true;
      await wait(.4); await radio('b1b', 'Полынья, я Мыс. Слышу вас плохо. Доложите состав. Сколько вас на станции?'); const c = await ui.choice(['Двое. Я и Воронов.', 'Я один. Не могу найти Воронова.']); A.click(RP); ui.sub(c ? '— Я один. Не могу найти Воронова.' : '— Двое. Я и Воронов.', '', 2.6); await wait(3);
      await radio('b1c', 'Полынья, вас не слышно. Только ветер. Повторите: сколько вас на станции?'); await think('— Мыс, это Лебедев! Как слышите?', 2.4); A.whisper({ x: 11, y: 1.5, z: -2 }, .10); await wait(2.6); await radio('b1d', 'Принято, Воронов. Один.', { after: 1.1 }); await radio('b1e', 'Держитесь, Илья Сергеевич. Борт будет, как только стихнет.'); A.static_ = .25; await think('Воронов?.. Я ничего не слышал. С кем она говорит?'); await think('Значит, он на станции. И у него вторая рация.'); pl.lock = false;
      const T = () => ui.task(S.p1 && S.p2 ? 'Найти Илью' : S.p1 ? 'Осмотреть спальню' : S.p2 ? 'Осмотреть кают-компанию' : 'Осмотреть кают-компанию и спальню'); T();
      act('page1', 'Прочитать', async () => { await page1(); S.p1 = 1; T(); if (!S.p2) await think('Новая партия стоит нетронутая. Мой ход.'); }, { free: 1 }); act('page2', 'Прочитать', async () => { await page2(); S.p2 = 1; T(); await think('Двадцатого?.. Сегодня же двадцатое.'); }, { free: 1 });
      await until(() => S.p1 && S.p2 && !G.busy); await until(() => Math.abs(pl.pos.z) < .85, 9); await wait(.5); await ch[4](1);
    },
    async 4(seq) {
      save(4); if (!seq) { G.setZone('in'); G.weather('storm', 1); power(true); ilya.hide(); pl.tp(2.7, 2.2, 0); G.acts = {}; small(); ui.hud(true); fade(1, 1.2); S.p1 = S.p2 = 1; await wait(1.6); }
      ui.task(''); A.swell(2.2, .7); await wait(2.1); const L = W.lamps; for (const i of [2, 1, 0]) { L[i].on = false; L[i].k = 0; A.pop({ x: L[i].x, y: 2.1, z: 0 }); pl.shake = .3; await wait(i === 2 ? .7 : .45); } L.forEach(l => { l.on = false; l.k = 0; }); G.garland = 0; G.radioOn = 0; A.static_ = 0; A.drone = .9; A.heart = .5; await think('Пробки. Предохранитель выбило.', 2.4);
      off('door_lab'); G.slit = 0; const lab = W.doors.lab; lab.locked = false; lab.noUse = true; G.setDoor(lab, true, true); A.slam({ x: 14, y: 1, z: 0 }, .8); await wait(.5); G.hunt = true; ilya.start(); await say('ФИГУРА', 'i2', 'Кто здесь?', { p: { x: 13.4, y: 1.6, z: 0 }, gain: 1.3 }); await think('Это не Илья. Илья так не ходит.', 2.6); ui.task('Взять предохранитель в кладовой'); ui.hint('Не попадай на его свет. F — погасить фонарь', 9);
      let f = 0; act('fuse', 'Взять предохранитель', async () => { off('fuse'); W.dyn.fuse.visible = false; A.click(null, .5); await think('Есть. Под коробкой — ещё лист.', 1.8); await page3(); f = 1; }); act('page3', 'Прочитать', async () => { await page3(); }, { free: 1 }); await until(() => f); ui.task('Вставить предохранитель в щиток у тамбура'); think('Я был снаружи. Я стучал. Это был я!'); let d = 0; act('panel', 'Вставить предохранитель', () => { off('panel'); d = 1; }, { hold: 1.6 }); await until(() => d); G.hunt = false;
      A.latch({ x: .6, y: 1.4, z: .8 }); ilya.lit = 0; await wait(.35); ilya.hide(); lab.noUse = true; G.setDoor(lab, false, true); A.slam({ x: 14, y: 1, z: 0 }, 1.1); G.slit = 1; A.heart = 0; A.drone = .35; await lamps(true, .12); G.radioOn = 1; await wait(.8); await think('Никого. Дверь лаборатории снова закрыта.'); await ch[5](1);
    },
    async 5(seq) {
      save(5); if (!seq) { G.setZone('in'); G.weather('storm', 1); power(true); ilya.hide(); pl.tp(1.2, 0, -Math.PI / 2); G.acts = {}; small(); W.dyn.fuse.visible = false; G.slit = 1; ui.hud(true); fade(1, 1.2); await wait(1.5); }
      A.static_ = 1; ui.task('Ответить базе из радиорубки'); await radio('b2a', 'Полынья, я Мыс. Воронов, успокойтесь. Повторите медленно: кто ходит по станции?'); let s = 0; act('radio', 'Ответить', () => { off('radio'); s = 1; }); await until(() => s); pl.lock = true; await wait(.5);
      await radio('b2b', 'Илья Сергеевич. Лебедев погиб пять суток назад. Вы сами передали радиограмму.', { after: .8 }); await radio('b2c', 'На станции только вы.'); const c = await ui.choice(['Это ошибка. Лебедев — это я.', 'Я здесь. Я живой. Слышите?']); ui.sub(c ? '— Я здесь. Я живой. Слышите?' : '— Это ошибка. Лебедев — это я.', '', 2.6); A.drone = .7; await wait(3.4); A.static_ = .3; await wait(1.4); await radio('b2d', 'Воронов… Я слышу второй голос.', { after: 1 }); W.lamps.forEach(l => { l.fl = 6; }); await radio('b2e', 'Сколько вас?.. Вас двое?', { after: .9 });
      W.lamps.forEach(l => { l.on = l.room === 'vest'; l.dim = l.room === 'vest' ? .32 : 1; }); G.garland = 0; A.gen = 0; G.dieselOn = false; await wait(1.6); A.knock(FD, 1.5); pl.shake = .25; await wait(2.6); A.knock(FD, 1.5); await wait(1.7); await radio('b2f', 'Воронов. Кто у вас стучит?'); A.static_ = 0; G.radioOn = 0; pl.lock = false; await ch[6](1);
    },
    async 6(seq) {
      save(6); ilya.hide(); if (!seq) { G.setZone('in'); power(false); W.lamps[0].on = true; W.lamps[0].dim = .32; pl.tp(8.8, -1.9, Math.PI); pl.yaw = Math.PI; G.acts = {}; small(); W.dyn.fuse.visible = false; ui.hud(true); fade(1, 1.2); }
      off('mirror', 'door_lab', 'door_front'); G.slit = 0; A.drone = .6; A.windK = .5; ui.task('Стучат. Открыть входную дверь'); G.finale = true; G.tween(v => { pl.flameK = v; }, 1, .62, 12); G.setDoor(W.doors.inner, false, true); W.doors.lab.locked = false; W.doors.lab.noUse = true; G.setDoor(W.doors.lab, true, true); G.showIlyaSit(true); G.tween(v => { U.uFrost.value = v; }, 0, 1, 16);
      let end = 0; (async () => { while (!end) { await wait(9.5); if (!end && !G.frozen && !G.busy) A.knock(FD, pl.pos.x < 0 ? 1.7 : 1.2); } })();
      let p4 = 0; until(() => pl.pos.x < 8.2 && Math.abs(pl.pos.z) < .9).then(() => say(IL, 'i7', 'Там никого нет… Это ветер… Это просто ветер.', { p: { x: 6.7, y: .8, z: .5 }, gain: 1.3 }));
      act('ilya', 'Позвать', async () => { await think('— Илья. Илья, посмотри на меня.', 2.4); await wait(.6); await think('Он не слышит. Он смотрит сквозь меня.'); }, { free: 1 }); act('page4', 'Поднять лист', async () => { off('page4'); G.page4.visible = false; await page4(); p4 = 1; A.music(true, .45); await think('…Не знает чего?', 2.2); G.mirrorOn(true); act('mirror', 'Посмотреть', async () => { await think('Фонарь отражается. Стены. Дверь.'); await think('Меня нет.'); S.mir = 1; }, { free: 1 }); });
      G.doorGate = () => { if (p4) return false; think('У Ильи на полу лист. Сначала прочту.'); return true; };
      let ch2 = -1; act('door_front', 'Дверь', async () => { off('door_front'); pl.lock = true; ch2 = await ui.choice(['Открыть', 'Задвинуть засов']); }); await until(() => ch2 >= 0); end = 1; ui.task(''); A.music(false); await wait(.4); await (ch2 ? ch.B() : ch.A());
    },
    async A() {
      G.weather('clear', 0); A.windK = .12; G.setZone('both'); X.win.uniforms.uK.value = 0; G.body.visible = true; pl.lock = true; A.latch(FD); await G.tween(v => { W.dyn.bolt.position.z = v; }, 0, 1.0, .7); G.setDoor(W.doors.front, true); A.drone = 0; W.lamps[0].dim = .15; await wait(1.6); A.music(true, 1); pl.lock = false; await think('Тихо. Ветра нет.'); await think('Он сидит у порога. Рука так и примёрзла к двери.'); await think('Мои рукавицы. Мой фонарь.'); await think('Двадцать минут, я сказал.');
      ui.task('Снять показания'); await until(() => pl.pos.x < -4.6); G.tween(v => { pl.flameK = v; }, .62, 0, 6); await think('Вот почему было не холодно.'); await until(() => pl.pos.x < -10); G.showIlyaSit(false); ilya.floor = 0; ilya.pose(-2.95, -.03, .30, -Math.PI / 2, 0); say(IL, 'i8', 'Андрей?.. Прости меня.', { p: { x: -3, y: 1.6, z: .3 }, gain: 2.4, ref: 6 });
      let d = 0; X.dyn.boothDoor.rotation.y = 0; act('booth', 'Снять показания', async () => { off('booth'); pl.lock = true; ui.task(''); await G.tween(v => { X.dyn.boothDoor.rotation.y = v; }, 0, 1.9, .9); await think('Минус сорок семь. Ясно.'); await think('Смена сдана.'); d = 1; }); await until(() => d); pl.look = false; const y0 = pl.yaw, p0 = pl.pitch; const ty = y0 + Math.atan2(Math.sin(-1.0 - y0), Math.cos(-1.0 - y0)); G.tween(v => { pl.yaw = y0 + (ty - y0) * v; pl.pitch = p0 + (.62 - p0) * v; pl.down = v; }, 0, 1, 6); ui.hud(false); await wait(5); const far = { radio: true, gain: 1.1 };
      await say(BASE, 'b3a', 'Полынья, я Мыс. Сколько вас на станции?', far); await wait(.8); await say(IL, 'i9', 'Полынья на связи. Я один… Теперь один.', far); await say(BASE, 'b3b', 'Принято, Полынья. Один.', far); await wait(1.5); fade(0, 7); await wait(4.5); ui.title(true, 'Воронова забрали второго января.\nВ журнале наблюдений за 25 декабря стоят две подписи.'); await wait(13); ui.title(false); A.mute(2.5); await wait(2.5); save(0); G.toMenu('A');
    },
    async B() {
      pl.lock = true; await G.tween(v => { W.dyn.bolt.position.z = v; }, .55, 0, .8); A.latch(FD); A.slam(FD, .5); await wait(.8); await think('Там никого нет. Это просто ветер.'); A.knock(FD, 1.4); await wait(2.4); A.knock(FD, .7); await wait(2.4); A.knock(FD, .25); await wait(2.2); A.drone = 0; fade(0, 3); await wait(3.4); G.showIlyaSit(false); U.uFrost.value = 0; await say(BASE, 'b3a', 'Полынья, я Мыс. Сколько вас на станции?', { radio: true }); await wait(1); ui.hud(false); await ui.cards([['01:40', 1.8, 'time']]);
      G.setZone('out'); G.weather('storm', 1); A.windK = 1.3; X.win.uniforms.uK.value = 1; X.dyn.boothDoor.rotation.y = 0; pl.tp(BOOTH.x + 3.2, BOOTH.z - 1.2, 1.2, 0); fade(1, 3); await wait(2.5); await think('Пурга. Двадцать минут до метеобудки и обратно — так мы договорились.'); await wait(1); fade(0, 2.5); await wait(2.4); ui.title(true, 'Дверь можно открыть.'); await wait(8); ui.title(false); A.mute(2); await wait(2.4); save(6); G.toMenu('B');
    },
  };
  return ch;
}
