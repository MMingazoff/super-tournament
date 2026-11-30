/* Супер-турнир: приложение-ведущий. Без бэкенда, состояние в localStorage. */
'use strict';

/* ===================== НАСТРОЙКИ (правьте тут) ===================== */
const LIVES = 6;            // жизней в бильярдном «Убийце» по умолчанию (на месте можно изменить каждому)
const FINAL_LIVES = 4;      // жизней в финальной дуэли победителей столов
const MAX_START_LIVES = 30; // верхняя граница для кнопки «＋» на старте (лимита жизней в игре нет)
const DEFAULT_LAPS = 8;     // кругов в гонке по умолчанию
const DEFAULT_HOLES = 11;   // лунок на поле мини-гольфа (по данным сайта клуба)
const GOLF_TEAM_CAP = 4;    // максимум игроков в команде на поле (оплата за команду на час)
const KART_BONUS = 1;       // бонус за самый быстрый круг гонки

const LANE_CAP = 6;         // максимум игроков на одной боулинг-дорожке
const TABLE_CAP = 4;        // максимум игроков за одним бильярдным столом
const TRICK_KING_BONUS = 1; // бонус «Король трюка» за каждый выигранный трюковый фрейм
const TRICK_FRAMES = 5;     // сколько «трюковых» фреймов в боулинге
const TRICKS = [            // трюки (одинаковые для всех в этом фрейме), без заступа за линию!
  'Нерабочей рукой',
  'Из-за спины: шар катим из-за спины',
  'Двумя руками между ног, как в детстве',
  'С корточек, без подхода',
  'С закрытыми глазами (прицелились, закрыли и бросили)',
  'После разворота на 360° вокруг себя перед броском',
  'Без подхода: стоим у линии и бросаем с места'
];

const STAGES = [
  { id: 'karting', icon: '🏎️', title: 'Картинг', sub: 'Сюрприз-круг', mode: 'karting',
    rules: [
      'Едем обычную гонку, 6–8 кругов. Все гоним на каждом круге!',
      'После финиша берём распечатку времён кругов.',
      'Жмём «Бросить жребий»: у каждого выпадает случайный круг (со 2-го по последний).',
      'В зачёт идёт время только на этом круге. Меньше время — выше место.',
      `Бонус: +${KART_BONUS} очко тому, кто показал самый быстрый круг гонки (любой).`
    ]},
  { id: 'bowling', icon: '🎳', title: 'Боулинг', sub: 'Трюковые фреймы', mode: 'bowling', dir: 'high', label: 'Очки за игру',
    rules: [
      'Одна игра, 10 фреймов, считает автомат. Больше очков — выше место.',
      `Жребий выбирает ${TRICK_FRAMES} «трюковых» фрейма (с 1-го по 9-й, 10-й обычный). В каждом из них все бросают с одним и тем же трюком: нерабочей рукой, из-за спины, с корточек и так далее.`,
      'Трюк обязателен для обоих бросков фрейма. Заступать за линию нельзя.',
      `Если игроков больше ${LANE_CAP}, играем на двух соседних дорожках (жребий делит на группы). Фреймы и трюки одинаковые, результаты сравниваем вместе.`,
      `Бонус «Король трюка»: в каждом трюковом фрейме король — тот, кто выбил больше всех кеглей среди всех игроков (на обеих дорожках), при равенстве короли все. Сравниваем в конце игры по табло двух дорожек (сфотографируйте их). За каждый такой фрейм +${TRICK_KING_BONUS} очко этапа, джокер бонус не удваивает. Королей отмечаем в приложении под каждым трюковым фреймом.`,
      'Если времени мало (например, одна дорожка), договариваемся заранее играть 6–7 фреймов и сравниваем накопительный счёт на этом фрейме. Трюковые фреймы тогда берём только из сыгранных.',
      'Хорошо отыгранный трюк — повод поорать, а не подставка для споров.'
    ]},
  { id: 'golf', icon: '⛳', title: 'Мини-гольф', sub: 'Золотая лунка', mode: 'golf',
    rules: [
      `Слово «команда» нужно только клубу: на поле до ${GOLF_TEAM_CAP} человек в группе, оплата за группу на час. Если игроков больше, жребий делит на группы, они идут по полю одновременно. Зачёт у каждого свой.`,
      'Группа идёт по лункам вместе. На каждой лунке у каждого свой шар.',
      'На старте лунки бьют по очереди (первым тот, кто лучше сыграл предыдущую). Дальше бьёт тот, кто готов: строгая очередь не нужна, главное не мешать друг другу.',
      'Забил: записал число ударов и ждёшь остальных. К следующей лунке идём все вместе.',
      'Максимум 5 ударов на лунку: не забил за 5 — поднимаем шар и пишем 5.',
      'Шар вылетел за поле или упал в воду: ставим его туда, откуда били, и добавляем +1 штрафной удар (не больше 5 на лунку). Если у клуба свои правила на этот случай, берём их.',
      'Если шаров на всех нет (один на группу): играем лунку по одному, целиком. Игрок бьёт, пока не забьёт или не выйдет 5 ударов, потом шар возвращается на старт и лунку проходит следующий. Счёт тот же.',
      'Счёт по лункам ведёт один человек в группе (заметки или бланк клуба).',
      'Если час вышел, а группа не закончила: зачёт по лункам, которые прошли все группы.',
      'Перед игрой жребий выбирает «золотую лунку»: удары на ней считаются дважды.',
      'Меньше ударов — выше место.'
    ]},
  { id: 'billiards', icon: '🎱', title: 'Бильярд', sub: '«Убийца» на американке', mode: 'elim',
    rules: [
      `Цель: остаться последним в игре. У каждого по умолчанию ${LIVES} жизни. Перед игрой договариваемся, кому сколько (например, сильным игрокам меньше) и вносим в приложение.`,
      `За стол садятся не больше ${TABLE_CAP} человек (правила клуба). Если игроков больше, жребий делит всех на столы (по 3–4 человека), столы играют одновременно. Сильных игроков (если отметили) жребий разводит по разным столам. Если клуб разрешит, можно сыграть всем за одним столом (кнопка «Играть всем за одним столом»): тогда места определяет порядок вылета, финала нет.`,
      'Порядок ходов: по списку стола в приложении сверху вниз, потом по кругу. Первый в списке разбивает пирамиду.',
      `Разбой бесплатный: жизнь не снимается, что бы ни получилось. Забил шар на разбое — получаешь +1 жизнь. Потолка жизней нет. Если биток упал в лузу, следующий игрок ставит его куда хочет.`,
      'Обычный ход: нужно забить любой шар в любую лузу, заявлять ничего не надо. Забил один или несколько шаров — ход удачный, ход переходит следующему. Не забил ни одного — минус жизнь.',
      'Биток упал в лузу — минус жизнь, даже если вместе с ним упали другие шары. Они остаются в лузе, но восьмёрка возвращается на стол на центр. Следующий игрок ставит биток куда хочет.',
      'Цветной шар вылетел со стола: сам по себе это не штраф. Шар не считается забитым, ставим его обратно на центр стола. Если на этом ходу забит другой шар — ход удачный, если нет — обычный промах (−1 жизнь). Вылетел биток — штраф: −1 жизнь, следующий ставит биток куда хочет.',
      'Забил шар №8 (и биток не упал) — отними одну жизнь у любого соперника на свой выбор. На свои жизни это не влияет.',
      'Когда шаров на столе не осталось, ставим пирамиду заново. Разбивает следующий по очереди, разбой снова бесплатный.',
      'Жизни кончились — вылет. Остался один — победитель стола.',
      'Если время вышло: доигрываем круг до конца (чтобы у всех было одинаковое число ходов) и завершаем досрочно кнопкой в приложении. Места по оставшимся жизням, равные жизни делят место.',
      `Если столов несколько, победители столов играют финальную дуэль «Убийцы» (по ${FINAL_LIVES} жизни, считаются в приложении).`,
      'Места: победитель финала, финалист, потом остальные по доле внутри стола (победитель стола 100%, последний 0%): так столы на 3 и на 4 человека в равных условиях. Равные доли делят очки.'
    ]}
];
const BY_ID = Object.fromEntries(STAGES.map(s => [s.id, s]));

/* ===================== Состояние ===================== */
const KEY = 'super-tournament-v1';
const fresh = () => ({ started: false, players: [1, 2, 3, 4, 5, 6].map(i => ({ id: 'p' + i, name: '' })), nextId: 7, stages: {}, screen: 'stages', stage: null });
function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
let S = load() || fresh();

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => Number.isInteger(n) ? String(n) : n.toFixed(1);
const pname = (p, i) => p.name.trim() || 'Игрок ' + (i + 1);
const P = id => S.players.find(p => p.id === id);
const nameOf = id => { id = String(id).replace(/^F_/, ''); const i = S.players.findIndex(p => p.id === id); return i < 0 ? '?' : pname(S.players[i], i); };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function seededGroups(pids, strong, cap) {
  const g = Math.ceil(pids.length / cap), out = Array.from({ length: g }, () => []);
  const st = shuffle(strong.filter(p => pids.includes(p))), rest = shuffle(pids.filter(p => !st.includes(p)));
  const off = rnd(0, g - 1);
  st.forEach((p, i) => out[(i + off) % g].push(p));
  rest.forEach(p => { const m = Math.min(...out.map(x => x.length)); const c = out.filter(x => x.length === m); c[rnd(0, c.length - 1)].push(p); });
  return out.map(g => shuffle(g));
}
function splitGroups(pids, cap) { const g = Math.ceil(pids.length / cap), out = Array.from({ length: g }, () => []); shuffle(pids).forEach((p, i) => out[i % g].push(p)); return out; }
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

function getSt(id) {
  const base = { done: false, skipped: false, jokers: [], vals: {}, extra: {}, order: null, draw: null, laps: DEFAULT_LAPS, holes: DEFAULT_HOLES, golden: null, bonus: '', lives: {}, elim: [], log: [], tricks: null, groups: null, lanes: null, finalWinner: '', kings: {}, single: false, singleOrder: null, early: false, startLives: {}, bonusUsed: {}, strong: [] };
  const st = S.stages[id] || (S.stages[id] = {});
  for (const k in base) if (!(k in st)) st[k] = base[k];
  return st;
}
const livesOf = (st, p) => st.lives[p] != null ? st.lives[p] : (String(p).startsWith('F_') ? FINAL_LIVES : (st.startLives[p] != null ? st.startLives[p] : LIVES));

/* ===================== Подсчёт ===================== */
function num(v) { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : NaN; }
function parseTime(v) {
  v = String(v == null ? '' : v).trim().replace(',', '.');
  if (v.includes(':')) { const [m, s] = v.split(':'); const x = num(m) * 60 + num(s); return x; }
  return num(v);
}
// Ранжирование: ничьи делят очки поровну (среднее). Очки: 1 место = N, последнее = 1.
function rankPoints(pids, valueOf, dir) {
  const N = pids.length;
  const sorted = pids.slice().sort((a, b) => dir === 'low' ? valueOf(a) - valueOf(b) : valueOf(b) - valueOf(a));
  const out = {};
  let i = 0;
  while (i < N) {
    let j = i;
    while (j + 1 < N && valueOf(sorted[j + 1]) === valueOf(sorted[i])) j++;
    let sum = 0; for (let k = i; k <= j; k++) sum += N - k;
    for (let k = i; k <= j; k++) out[sorted[k]] = { rank: i + 1, base: sum / (j - i + 1), value: valueOf(sorted[k]) };
    i = j + 1;
  }
  return out;
}
function compute(id) {
  const def = BY_ID[id], st = getSt(id), pids = S.players.map(p => p.id);
  let missing = [], res = null;
  if (def.mode === 'karting') {
    if (!st.draw) missing.push('Бросьте жребий кругов');
    pids.forEach(p => { if (!(parseTime(st.vals[p]) > 0)) missing.push('время: ' + nameOf(p)); });
    if (!missing.length) res = rankPoints(pids, p => parseTime(st.vals[p]), 'low');
  } else if (def.mode === 'values' || def.mode === 'bowling') {
    pids.forEach(p => { if (!(num(st.vals[p]) >= 0)) missing.push(nameOf(p)); });
    if (!missing.length) res = rankPoints(pids, p => num(st.vals[p]), def.dir);
  } else if (def.mode === 'golf') {
    pids.forEach(p => { if (!(num(st.vals[p]) > 0) || !(num(st.extra[p]) >= 0)) missing.push(nameOf(p)); });
    if (!st.golden) missing.push('жребий золотой лунки');
    if (!missing.length) res = rankPoints(pids, p => num(st.vals[p]) + num(st.extra[p]), 'low');
  } else if (def.mode === 'elim') {
    const G = st.single ? [pids] : (st.groups || [pids]);
    if (st.early && G.length === 1) {
      // досрочно: живые по убыванию жизней (равные делят место), затем вылетевшие: кто вылетел позже, тот выше
      const val = p => st.elim.includes(p) ? 1000 - st.elim.indexOf(p) : -livesOf(st, p);
      res = rankPoints(pids, val, 'low');
      pids.forEach(p => { res[p].note = st.elim.includes(p) ? '💀 вылетел' : livesOf(st, p) + ' ❤️'; });
    } else if (pids.length > TABLE_CAP && !st.groups && !st.single) missing.push('жребий столов (или «играем за одним столом»)');
    else {
      let running = false; const winners = [], place = {}, share = {};
      G.forEach(g => {
        const out = st.elim.filter(p => g.includes(p));
        if (out.length < g.length - 1) { running = true; return; }
        const w = g.find(p => !st.elim.includes(p)); winners.push(w); place[w] = 1;
        out.forEach((p, i) => place[p] = g.length - i);
        g.forEach(p => share[p] = Math.round((g.length - place[p]) / (g.length - 1) * 1e6) / 1e6);
      });
      let champ = null;
      if (!running && G.length > 1) { const fa = winners.filter(w => !st.elim.includes('F_' + w)); if (fa.length === 1) champ = fa[0]; }
      if (running) missing.push('игра ещё идёт');
      else if (G.length > 1 && !champ) missing.push('финальная дуэль ещё идёт');
      else {
        // несколько столов: место внутри стола пересчитываем в долю (победитель стола 100%, последний 0%),
        // чтобы стол на 3 и стол на 4 человека были в равных условиях
        const val = p => G.length === 1 ? place[p] : (p === champ ? -2 : (place[p] === 1 ? -1 : 1 - share[p]));
        res = rankPoints(pids, val, 'low');
        pids.forEach(p => { res[p].note = G.length === 1 ? '' : (p === champ ? '🏆 финал' : (place[p] === 1 ? 'финалист' : Math.round(share[p] * 100) + '% за столом')); });
      }
    }
  }
  if (!res) return { complete: false, missing, res: {} };
  pids.forEach(p => {
    const r = res[p], j = st.jokers.includes(p);
    r.joker = j;
    r.bonus = (def.mode === 'karting' && st.bonus === p) ? KART_BONUS : (def.mode === 'bowling' ? (st.tricks || []).reduce((n, t) => n + ((st.kings[t.frame] || []).includes(p) ? 1 : 0), 0) * TRICK_KING_BONUS : 0);
    r.pts = r.base * (j ? 2 : 1) + r.bonus;
  });
  return { complete: true, missing: [], res };
}
function totals() {
  const t = {}; S.players.forEach(p => t[p.id] = { total: 0, per: {}, wins: 0 });
  STAGES.forEach(def => {
    const st = getSt(def.id);
    if (!st.done || st.skipped) return;
    const c = compute(def.id); if (!c.complete) return;
    S.players.forEach(p => { const r = c.res[p.id]; t[p.id].per[def.id] = r; t[p.id].total += r.pts; if (r.rank === 1) t[p.id].wins++; });
  });
  return t;
}
function standings() {
  const t = totals();
  const list = S.players.map((p, i) => ({ id: p.id, name: pname(p, i), ...t[p.id] }));
  list.sort((a, b) => b.total - a.total || b.wins - a.wins);
  let rank = 1;
  list.forEach((x, i) => { if (i > 0 && x.total === list[i - 1].total && x.wins === list[i - 1].wins) x.rank = list[i - 1].rank; else x.rank = i + 1; });
  return list;
}
function jokerUsedElsewhere(pid, stageId) { return STAGES.some(d => d.id !== stageId && getSt(d.id).jokers.includes(pid)); }

/* ===================== Отрисовка ===================== */
function render() {
  save();
  const root = $('#app');
  if (!S.started) { root.innerHTML = setupHTML(); return; }
  let body = '';
  if (S.screen === 'stage' && S.stage) body = stageHTML(S.stage);
  else if (S.screen === 'table') body = tableHTML();
  else if (S.screen === 'rules') body = rulesHTML();
  else if (S.screen === 'final') body = finalHTML();
  else body = stagesHTML();
  root.innerHTML = `<header><h1>🏁 Супер-турнир</h1><small>${S.players.length} игроков · очки: 1 место = ${S.players.length}, последнее = 1</small></header><main>${body}</main>${navHTML()}`;
  if (S.screen === 'stage') updatePreview();
}
function navHTML() {
  const t = (k, ic, l) => `<button class="${(S.screen === k || (k === 'stages' && S.screen === 'stage')) ? 'on' : ''}" data-act="go" data-k="${k}"><b>${ic}</b>${l}</button>`;
  return `<nav><div>${t('stages', '🎯', 'Этапы')}${t('table', '📊', 'Таблица')}${t('rules', '📖', 'Правила')}${t('final', '🏆', 'Финал')}</div></nav>`;
}
function setupHTML() {
  return `<header><h1>🏁 Супер-турнир</h1><small>Кто сегодня играет?</small></header><main>
  <div class="card"><h3>Игроки (${S.players.length})</h3>
  ${S.players.map((p, i) => `<div class="row" style="margin-bottom:8px"><input data-in="name" data-i="${i}" value="${esc(p.name)}" placeholder="Игрок ${i + 1}" maxlength="20"><button class="dng sm" data-act="delp" data-i="${i}">✕</button></div>`).join('')}
  <div class="row"><button data-act="addp" ${S.players.length >= 12 ? 'disabled' : ''}>＋ Добавить игрока</button></div></div>
  <button class="pri" style="width:100%;font-size:18px" data-act="start" ${S.players.length < 3 ? 'disabled' : ''}>Начать турнир 🚀</button>
  <p class="mut">Минимум 3 игрока. Состав можно менять до старта.</p>
  <p><a href="results/">📊 Результаты прошлых турниров</a></p></main>`;
}
function stagesHTML() {
  const jk = S.players.map(p => `<span class="chip ${STAGES.some(d => getSt(d.id).jokers.includes(p.id)) ? 'dis' : ''}">🃏 ${esc(nameOf(p.id))}</span>`).join('');
  return `<h2>Этапы</h2>` + STAGES.map(d => {
    const st = getSt(d.id); let badge = '<span class="badge">не начат</span>', extra = '';
    if (st.skipped) badge = '<span class="badge skip">пропущен</span>';
    else if (st.done) {
      badge = '<span class="badge done">завершён</span>';
      const c = compute(d.id); if (c.complete) extra = '<div class="mut">🥇 ' + S.players.filter(p => c.res[p.id].rank === 1).map(p => esc(nameOf(p.id))).join(', ') + '</div>';
    }
    return `<div class="card stage" data-act="open" data-id="${d.id}"><div class="ic">${d.icon}</div><div class="grow"><b>${d.title}</b><div class="mut">${d.sub}</div>${extra}</div>${badge}</div>`;
  }).join('') + `<div class="card"><h3>🃏 Джокеры</h3><div class="mut" style="margin-bottom:8px">У каждого один на турнир: очки этапа ×2. Серые уже потрачены.</div><div class="chips">${jk}</div></div>
  <div class="card"><details><summary>✏️ Имена игроков</summary><div style="margin-top:10px">${S.players.map((p, i) => `<div class="row" style="margin-bottom:8px"><input data-in="name" data-i="${i}" value="${esc(p.name)}" placeholder="Игрок ${i + 1}" maxlength="20"></div>`).join('')}<div class="mut">Менять имена можно в любой момент. Состав и число игроков после старта не меняются: для этого сбросьте турнир.</div></div></details></div>
  <button class="dng sm" data-act="reset">Сбросить турнир</button>`;
}
function stageHTML(id) {
  const d = BY_ID[id], st = getSt(id), locked = st.done;
  let h = `<button class="sm" data-act="go" data-k="stages">← Этапы</button><h2 style="margin-top:12px">${d.icon} ${d.title}</h2>`;
  h += `<div class="card"><details><summary>📖 Правила этапа</summary><ul>${d.rules.map(r => `<li>${r}</li>`).join('')}</ul></details></div>`;
  if (st.skipped) return h + `<div class="card">Этап пропущен.</div><button data-act="skip" data-id="${id}">Вернуть этап</button>`;
  h += `<div class="card"><h3>🃏 Джокер на этом этапе (×2)</h3><div class="chips">${S.players.map(p => {
    const on = st.jokers.includes(p.id), dis = locked || (!on && jokerUsedElsewhere(p.id, id));
    return `<span class="chip ${on ? 'on' : ''} ${dis && !on ? 'dis' : ''}" ${dis ? '' : `data-act="joker" data-pid="${p.id}"`}>${esc(nameOf(p.id))}</span>`;
  }).join('')}</div></div>`;
  const dis = locked ? 'disabled' : '';
  if (d.mode === 'karting') {
    h += `<div class="card"><h3>Результаты гонки</h3>
    <div class="row" style="margin-bottom:10px"><span class="grow">Кругов в гонке</span><input class="num" type="number" inputmode="numeric" min="3" max="30" data-in="laps" value="${st.laps}" ${dis}></div>
    <button data-act="drawLap" ${dis} style="width:100%;margin-bottom:10px">🎲 Бросить жребий кругов (после финиша!)</button>
    ${S.players.map(p => `<div class="row" style="margin-bottom:8px"><div class="grow"><b>${esc(nameOf(p.id))}</b><div class="mut">${st.draw ? 'Круг №' + st.draw[p.id] : 'круг не выпал'}</div></div><input class="num" inputmode="decimal" placeholder="сек" data-in="val" data-pid="${p.id}" value="${esc(st.vals[p.id] || '')}" ${dis}></div>`).join('')}
    <div class="mut">Время в секундах (например 42.35) или 1:02.3</div>
    <div style="margin-top:10px"><b>⚡ Самый быстрый круг гонки (+${KART_BONUS})</b><select data-in="bonus" ${dis}><option value="">— никто / не считаем —</option>${S.players.map(p => `<option value="${p.id}" ${st.bonus === p.id ? 'selected' : ''}>${esc(nameOf(p.id))}</option>`).join('')}</select></div></div>`;
  } else if (d.mode === 'bowling') {
    if (S.players.length > LANE_CAP) h += `<div class="card"><h3>Дорожки</h3><div class="mut" style="margin-bottom:8px">На одной дорожке максимум ${LANE_CAP}. Играем на двух соседних, фреймы и трюки одинаковые.</div><button data-act="drawLanes" ${dis} style="width:100%">🎲 Разбить по дорожкам</button>${st.lanes ? st.lanes.map((g, i) => `<div class="prize"><b class="acc">Дорожка ${i + 1}</b>: ${g.map(nameOf).map(esc).join(', ')}</div>`).join('') : ''}</div>`;
    const kingLabel = fr => { const k = st.kings[fr] || []; return k.length ? k.map(nameOf).map(esc).join(', ') : 'не выбран'; };
    h += `<div class="card"><h3>Трюковые фреймы</h3><button data-act="drawTricks" ${dis} style="width:100%">🎲 Бросить жребий трюков (до игры)</button>${st.tricks ? `<div style="margin-top:10px">${st.tricks.map(t => `<div class="prize"><b class="acc">Фрейм ${t.frame}</b>: ${esc(t.trick)}<details style="margin-top:6px"><summary>👑 Король трюка: <span data-kl="${t.frame}">${kingLabel(t.frame)}</span></summary><div style="margin-top:6px">${S.players.map(p => `<label class="row" style="padding:6px 0"><input type="checkbox" style="width:auto;height:22px;width:22px" data-in="king" data-frame="${t.frame}" data-pid="${p.id}" ${(st.kings[t.frame] || []).includes(p.id) ? 'checked' : ''} ${dis}> ${esc(nameOf(p.id))}</label>`).join('')}<div class="mut">Кто выбил больше всех кеглей среди всех игроков (две дорожки сравниваем по табло). При равенстве отметьте всех.</div></div></details></div>`).join('')}</div>` : '<div class="mut" style="margin-top:8px">Сначала бросьте жребий, потом под каждым фреймом можно будет отмечать короля трюка.</div>'}</div>
    <div class="card"><h3>${d.label}</h3><div class="mut" style="margin-bottom:8px">Очки за игру. Бонус «король трюка» (+${TRICK_KING_BONUS} за фрейм) считается по отметкам выше.</div>${S.players.map(p => `<div class="row" style="margin-bottom:8px"><b class="grow">${esc(nameOf(p.id))}</b><input class="num" inputmode="numeric" placeholder="очки" data-in="val" data-pid="${p.id}" value="${esc(st.vals[p.id] || '')}" ${dis}></div>`).join('')}</div>`;
  } else if (d.mode === 'golf') {
    if (S.players.length > GOLF_TEAM_CAP) h += `<div class="card"><h3>Группы на поле</h3><div class="mut" style="margin-bottom:8px">В группе до ${GOLF_TEAM_CAP} человек (так требует клуб), группы играют одновременно, зачёт личный.</div><button data-act="drawTeams" ${dis} style="width:100%">🎲 Разбить на группы</button>${st.groups ? st.groups.map((g, i) => `<div class="prize"><b class="acc">Группа ${i + 1}</b>: ${g.map(nameOf).map(esc).join(', ')}</div>`).join('') : ''}</div>`;
    h += `<div class="card"><h3>Золотая лунка</h3><div class="row" style="margin-bottom:8px"><span class="grow">Лунок на поле</span><input class="num" type="number" inputmode="numeric" min="3" max="36" data-in="holes" value="${st.holes}" ${dis}></div>
    <button data-act="drawGolden" ${dis} style="width:100%">🎲 Выбрать золотую лунку</button>${st.golden ? `<div style="margin-top:10px;font-size:22px;text-align:center" class="acc shake">Золотая лунка №${st.golden} ✨</div>` : ''}</div>
    <div class="card"><h3>Удары</h3><div class="mut" style="margin-bottom:8px">Всего ударов за игру и отдельно удары на золотой лунке (они посчитаются ещё раз).</div>
    ${S.players.map(p => `<div class="row" style="margin-bottom:8px"><b class="grow">${esc(nameOf(p.id))}</b><input class="num" inputmode="numeric" placeholder="всего" data-in="val" data-pid="${p.id}" value="${esc(st.vals[p.id] || '')}" ${dis}><input class="num" inputmode="numeric" placeholder="золот." data-in="extra" data-pid="${p.id}" value="${esc(st.extra[p.id] || '')}" ${dis}></div>`).join('')}</div>`;
  } else if (d.mode === 'elim') {
    const allIds = S.players.map(p => p.id);
    const tooMany = S.players.length > TABLE_CAP;
    const need = tooMany && !st.single;
    const one = !need;
    const ord = (st.singleOrder && st.singleOrder.length === allIds.length && allIds.every(x => st.singleOrder.includes(x))) ? st.singleOrder : allIds;
    const G = one ? [ord] : (st.groups || []);
    const started = st.log.length > 0;
    h += `<div class="card"><h3>Жизни на старте</h3><div class="mut" style="margin-bottom:8px">По умолчанию ${LIVES} (в финале ${FINAL_LIVES}). Договоритесь, кому сколько, до начала игры.</div>${S.players.map(p => { const n = st.startLives[p.id] != null ? st.startLives[p.id] : LIVES; const off = locked || started; return `<div class="row" style="margin-bottom:6px"><b class="grow">${esc(nameOf(p.id))}</b><button class="sm" data-act="lifeminus" data-pid="${p.id}" ${off || n <= 1 ? 'disabled' : ''}>−</button><b style="width:28px;text-align:center">${n}</b><button class="sm" data-act="lifeplus" data-pid="${p.id}" ${off || n >= MAX_START_LIVES ? 'disabled' : ''}>＋</button></div>`; }).join('')}</div>`;
    if (tooMany && !st.single) h += `<div class="card"><h3>Столы</h3><div class="mut" style="margin-bottom:8px">За стол не больше ${TABLE_CAP} человек. Отметьте сильных игроков (необязательно): жребий разведёт их по разным столам.</div><div class="chips" style="margin-bottom:10px">${S.players.map(p => `<span class="chip ${st.strong.includes(p.id) ? 'on' : ''}" ${locked ? '' : `data-act="strong" data-pid="${p.id}"`}>${esc(nameOf(p.id))}</span>`).join('')}</div><button data-act="drawGroups" ${dis} style="width:100%">🎲 Разбить по столам</button><div class="mut" style="margin:6px 0 10px">Повторный жребий сбросит ход игры.</div><div class="row" style="flex-wrap:wrap"><button class="sm" data-act="single" ${dis}>Играть всем за одним столом</button>${st.groups ? `<button class="sm dng" data-act="cancelGroups" ${dis}>✖ Отменить разбивку</button>` : ''}</div></div>`;
    if (tooMany && st.single) h += `<div class="card"><h3>Один стол</h3><div class="mut" style="margin-bottom:8px">Все ${S.players.length} игроков за одним столом, места определяет порядок вылета, финала нет. Учтите, что по правилам клуба за стол максимум ${TABLE_CAP} человек.</div><button class="sm" data-act="single" ${dis}>Вернуться к разбивке по столам</button></div>`;
    if (one && !locked && !started) h += `<button class="sm" data-act="shuffleOrder" style="margin-bottom:10px">🎲 Перемешать порядок игроков (первый разбивает)</button>`;
    const winners = [];
    const row = (key, out, last, idle) => { const l = livesOf(st, key); return `<div class="row" style="margin-bottom:10px;${out ? 'opacity:.45' : ''}"><div class="grow"><b>${esc(nameOf(key))}</b> ${last ? '👑' : ''}<div class="lives"><span>${l <= 0 ? '💀' : (l <= 8 ? '❤️'.repeat(l) : '❤️ × ' + l)}</span></div></div><button class="sm" data-act="bonus" data-pid="${key}" ${idle ? 'disabled' : ''}>🎯 +1</button><button class="sm dng" data-act="miss" data-pid="${key}" ${idle ? 'disabled' : ''}>−1</button></div>`; };
    G.forEach((g, gi) => {
      const alive = g.filter(p => !st.elim.includes(p));
      if (alive.length === 1) winners.push(alive[0]);
      h += `<div class="card"><h3>${G.length > 1 ? 'Стол ' + (gi + 1) : 'Игра'} <span class="mut" style="font-weight:400">🎯 +1: забил на разбое · −1: промах или штраф</span></h3>${g.map(pid => row(pid, st.elim.includes(pid), alive.length === 1 && alive[0] === pid, st.elim.includes(pid) || locked || st.early || alive.length === 1)).join('')}</div>`;
    });
    if (G.length > 1 && winners.length === G.length) {
      const fa = winners.filter(w => !st.elim.includes('F_' + w));
      h += `<div class="card"><h3>🏁 Финал победителей столов <span class="mut" style="font-weight:400">по ${FINAL_LIVES} жизни</span></h3>${winners.map(w => { const k = 'F_' + w; return row(k, st.elim.includes(k), fa.length === 1 && fa[0] === w, st.elim.includes(k) || locked || fa.length === 1); }).join('')}</div>`;
    }
    if (G.length === 1 && st.early) h += `<div class="card"><h3>🏁 Завершено досрочно</h3><div class="mut" style="margin-bottom:8px">Места по оставшимся жизням: у кого больше, тот выше, равные жизни делят место, вылетевшие в конце (кто вылетел позже, тот выше).</div><button class="sm" data-act="resumeGame" ${locked ? 'disabled' : ''}>↩ Продолжить игру</button></div>`;
    if (G.length === 1 && !st.early && st.log.length && !locked) h += `<button class="sm" data-act="earlyFinish" style="margin-bottom:10px">🏁 Завершить досрочно по оставшимся жизням</button>`;
    if (G.length) h += `<button class="sm" data-act="undo" ${st.log.length && !locked ? '' : 'disabled'} style="margin-bottom:12px">↩ Отменить последнее</button>`;
    if (st.log.length) h += `<div class="card"><details id="hist" ${S.histOpen ? 'open' : ''}><summary>📜 История (${st.log.length})</summary><div style="margin-top:8px">${st.log.map((e, i) => ({ e, i })).reverse().map(({ e, i }) => {
      if (typeof e === 'string') e = { t: 'miss', p: e };
      const n = e.n == null ? '' : e.n, fin = String(e.p).startsWith('F_') ? ' (финал)' : '';
      const txt = e.t === 'bonus' ? `<span class="ok">+1 ❤️</span> ${esc(nameOf(e.p))}${fin} (разбой)${n !== '' ? ' → стало ' + n : ''}` : `<span style="color:var(--bad)">−1 ❤️</span> ${esc(nameOf(e.p))}${fin}${n !== '' ? ' → осталось ' + Math.max(n, 0) : ''}${n !== '' && n <= 0 ? ' 💀 вылетает' : ''}`;
      return `<div class="prize"><span class="mut">${i + 1}.</span> ${txt}</div>`;
    }).join('')}</div></details></div>`;
  }
  h += `<div id="preview"></div>`;
  h += `<button class="sm" data-act="skip" data-id="${id}" style="margin-top:8px">Пропустить этап</button>`;
  return h;
}
function updatePreview() {
  const el = $('#preview'); if (!el) return;
  const id = S.stage, d = BY_ID[id], st = getSt(id), c = compute(id);
  let h = '';
  if (!c.complete) h = `<div class="card mut">Осталось заполнить: ${c.missing.map(esc).join(', ')}</div>`;
  else {
    const rows = S.players.map(p => ({ p, r: c.res[p.id] })).sort((a, b) => a.r.rank - b.r.rank);
    h = `<div class="card"><h3>Итоги этапа</h3><table><tr><th>#</th><th>Игрок</th><th>Итог</th><th>Очки</th></tr>${rows.map(({ p, r }) => `<tr><td>${r.rank}</td><td>${esc(nameOf(p.id))} ${r.joker ? '🃏' : ''}${r.bonus ? ' ⚡+' + r.bonus : ''}</td><td>${d.mode === 'elim' ? (r.note || '') : fmt(r.value)}</td><td><b>${fmt(r.pts)}</b></td></tr>`).join('')}</table></div>`;
  }
  h += st.done ? `<button style="width:100%" data-act="reopen">✏️ Открыть для правки</button>` : `<button class="pri" style="width:100%" data-act="finish" ${c.complete ? '' : 'disabled'}>✅ Завершить этап</button>`;
  el.innerHTML = h;
}
function tableHTML() {
  const list = standings();
  const active = STAGES.filter(d => !getSt(d.id).skipped);
  const medal = r => ['🥇', '🥈', '🥉'][r - 1] || r;
  const ties = list.some((x, i) => i > 0 && x.rank === list[i - 1].rank && x.rank <= 3);
  return `<h2>Таблица</h2><div class="card"><table><tr><th>#</th><th>Игрок</th>${active.map(d => `<th>${d.icon}</th>`).join('')}<th>Σ</th></tr>${list.map(x => `<tr><td>${medal(x.rank)}</td><td>${esc(x.name)}</td>${active.map(d => { const r = x.per[d.id]; return `<td>${r ? fmt(r.pts) + (r.joker ? '<span class="jk">🃏</span>' : '') : '·'}</td>`; }).join('')}<td class="tot">${fmt(x.total)}</td></tr>`).join('')}</table></div>
  ${ties ? '<div class="card">⚔️ Равенство очков на призовых местах. Нужна дуэль, подробности во вкладке «Финал».</div>' : ''}
  <div class="mut">При равенстве выше тот, у кого больше побед в этапах. 🃏 = джокер.</div>`;
}
function rulesHTML() {
  return `<h2>Правила турнира</h2><div class="card"><ul style="padding-left:20px;margin:0">
  <li>4 этапа: картинг, боулинг, мини-гольф, бильярд.</li>
  <li>За каждый этап места превращаются в очки: 1 место = ${S.players.length}, последнее = 1.</li>
  <li>Ничья делит очки поровну.</li>
  <li>🃏 У каждого один джокер на вечер: очки этапа ×2. Объявляется до начала этапа.</li>
  <li>Победитель — у кого больше очков по сумме 4 этапов.</li>
  <li>Это весёлый вечер, а не чемпионат. Спорные моменты решает камень-ножницы-бумага.</li></ul></div>
  ${STAGES.map(d => `<div class="card"><details><summary>${d.icon} ${d.title}: ${d.sub}</summary><ul>${d.rules.map(r => `<li>${r}</li>`).join('')}</ul></details></div>`).join('')}`;
}
function finalHTML() {
  const list = standings(), done = STAGES.filter(d => !getSt(d.id).skipped).every(d => getSt(d.id).done);
  const top = [1, 2, 3].map(r => list.filter(x => x.rank === r));
  let h = `<h2>🏆 Финал</h2>`;
  if (!done) h += `<div class="card mut">Не все этапы завершены. Это промежуточные итоги.</div>`;
  const cell = (cls, m, arr) => `<div class="${cls}"><div class="m">${m}</div>${arr.map(x => `<div class="n">${esc(x.name)}</div><div class="pts">${fmt(x.total)} оч.</div>`).join('')}</div>`;
  if (list.some(x => x.total > 0)) h += `<div class="pod">${cell('p2', '🥈', top[1])}${cell('p1', '🥇', top[0])}${cell('p3', '🥉', top[2])}</div>`;
  // ничьи на подиуме
  const groups = {}; list.forEach(x => (groups[x.rank] = groups[x.rank] || []).push(x));
  const tied = Object.values(groups).filter(g => g.length > 1 && g[0].rank <= 3 && g[0].total > 0);
  if (done && tied.length) h += `<div class="card"><h3>⚔️ Дуэль за место!</h3>${tied.map(g => `<div>За ${g[0].rank}-е место: <b>${g.map(x => esc(x.name)).join(' vs ')}</b></div>`).join('')}<div class="mut" style="margin-top:6px">Дуэль: по одному удару в мини-гольфе на любую лунку (или камень-ножницы-бумага). Победитель берёт место.</div></div>`;
  const facts = [];
  STAGES.forEach(d => { if (getSt(d.id).skipped) return; const w = list.filter(x => x.per[d.id] && x.per[d.id].rank === 1); if (w.length) facts.push([`${d.icon} Победитель этапа «${d.title}»`, w.map(x => x.name).join(', ')]); });
  let best = null; list.forEach(x => STAGES.forEach(d => { const r = x.per[d.id]; if (r && r.joker && (!best || r.base > best.g)) best = { x, g: r.base, d }; }));
  if (best) facts.push(['🃏 Самый выгодный джокер', `${best.x.name} (${best.d.title}, +${fmt(best.g)})`]);
  if (facts.length) h += `<div class="card"><h3>Итоги вечера</h3>${facts.map(([p, n]) => `<div class="prize"><div>${esc(p)}</div><b class="acc">${esc(n)}</b></div>`).join('')}</div>`;
  h += `<div class="card"><h3>📋 Результаты для публикации</h3><div class="mut" style="margin-bottom:8px">Копирует все данные турнира (итоги, этапы, времена, жизни, историю) одним текстом. Вставьте его в чат, чтобы выложить результаты на сайт.</div><button class="pri" data-act="export" style="width:100%">Скопировать результаты</button>${exportMsg ? `<div class="ok" style="margin-top:8px">${exportMsg}</div>` : ''}${exportText ? `<textarea readonly id="exp" rows="8" style="width:100%;margin-top:8px;font-size:12px;background:var(--bg);color:var(--tx);border:1px solid #333b66;border-radius:10px;padding:8px">${esc(exportText)}</textarea>` : ''}</div>`;
  return h;
}

/* ===================== Экспорт ===================== */
let exportText = '', exportMsg = '';
function buildExport() {
  const idName = {}; S.players.forEach(p => idName[p.id] = nameOf(p.id));
  const stand = standings();
  const out = { app: 'super-tournament', exportedAt: new Date().toISOString(), players: idName,
    standings: stand.map(x => ({ rank: x.rank, name: x.name, total: x.total, wins: x.wins, perStage: Object.fromEntries(Object.entries(x.per).map(([k, r]) => [k, { rank: r.rank, base: r.base, pts: r.pts, joker: r.joker, bonus: r.bonus, value: r.value, note: r.note || '' }])) })),
    stages: {} };
  STAGES.forEach(d => {
    const st = getSt(d.id), c = compute(d.id);
    out.stages[d.id] = { title: d.title, done: st.done, skipped: st.skipped, jokers: st.jokers.map(p => idName[p]),
      results: c.complete ? S.players.map(p => ({ name: idName[p.id], rank: c.res[p.id].rank, pts: c.res[p.id].pts, joker: c.res[p.id].joker, bonus: c.res[p.id].bonus, value: c.res[p.id].value, note: c.res[p.id].note || '' })) : null,
      raw: JSON.parse(JSON.stringify(st)) };
  });
  return JSON.stringify(out, null, 1);
}

/* ===================== События ===================== */
document.addEventListener('input', e => {
  const t = e.target, f = t.dataset && t.dataset.in; if (!f) return;
  if (f === 'name') { S.players[+t.dataset.i].name = t.value; save(); return; }
  const st = getSt(S.stage);
  if (f === 'king') {
    const fr = t.dataset.frame, list = st.kings[fr] || (st.kings[fr] = []), i = list.indexOf(t.dataset.pid);
    if (t.checked && i < 0) list.push(t.dataset.pid); else if (!t.checked && i >= 0) list.splice(i, 1);
    const el = document.querySelector(`[data-kl="${fr}"]`); if (el) el.innerHTML = list.length ? list.map(x => esc(nameOf(x))).join(', ') : 'не выбран';
    save(); updatePreview(); return;
  }
  if (f === 'val') st.vals[t.dataset.pid] = t.value;
  else if (f === 'extra') st.extra[t.dataset.pid] = t.value;
  else if (f === 'laps') st.laps = Math.max(3, Math.min(30, parseInt(t.value) || DEFAULT_LAPS));
  else if (f === 'holes') st.holes = Math.max(3, Math.min(36, parseInt(t.value) || DEFAULT_HOLES));
  save(); updatePreview();
});
document.addEventListener('toggle', e => { if (e.target && e.target.id === 'hist') { S.histOpen = e.target.open; save(); } }, true);
document.addEventListener('change', e => {
  const t = e.target; if (t.dataset && t.dataset.in === 'bonus') { getSt(S.stage).bonus = t.value; save(); updatePreview(); }
  if (t.dataset && t.dataset.in === 'final') { getSt(S.stage).finalWinner = t.value; save(); updatePreview(); }
});
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, d = el.dataset;
  const st = S.stage ? getSt(S.stage) : null;
  if (a === 'addp') { S.players.push({ id: 'p' + S.nextId++, name: '' }); }
  else if (a === 'delp') { S.players.splice(+d.i, 1); }
  else if (a === 'start') { S.started = true; S.screen = 'stages'; }
  else if (a === 'go') { S.screen = d.k; if (d.k !== 'stage') S.stage = S.stage; }
  else if (a === 'open') { S.stage = d.id; S.screen = 'stage'; }
  else if (a === 'order') { st.order = shuffle(S.players.map(p => p.id)); }
  else if (a === 'joker') { const i = st.jokers.indexOf(d.pid); i >= 0 ? st.jokers.splice(i, 1) : st.jokers.push(d.pid); }
  else if (a === 'drawLap') { st.draw = {}; S.players.forEach(p => st.draw[p.id] = rnd(2, Math.max(2, st.laps))); }
  else if (a === 'drawTricks') {
    const frames = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, TRICK_FRAMES).sort((x, y) => x - y);
    const tr = shuffle(TRICKS);
    st.tricks = frames.map((f, i) => ({ frame: f, trick: tr[i] })); st.kings = {};
  }
  else if (a === 'drawTeams') { st.groups = splitGroups(S.players.map(p => p.id), GOLF_TEAM_CAP); }
  else if (a === 'drawLanes') { st.lanes = splitGroups(S.players.map(p => p.id), LANE_CAP); }
  else if (a === 'drawGroups') {
    if (!st.log.length || confirm('Жизни и ход игры сбросятся. Продолжить?')) { st.groups = seededGroups(S.players.map(p => p.id), st.strong, TABLE_CAP); st.lives = {}; st.bonusUsed = {}; st.elim = []; st.log = []; st.finalWinner = ''; }
  }
  else if (a === 'drawGolden') { st.golden = rnd(1, st.holes); }
  else if (a === 'lifeminus' || a === 'lifeplus') { const n = (st.startLives[d.pid] != null ? st.startLives[d.pid] : LIVES) + (a === 'lifeplus' ? 1 : -1); st.startLives[d.pid] = Math.max(1, Math.min(MAX_START_LIVES, n)); }
  else if (a === 'single') {
    if (!st.log.length || confirm('Ход игры сбросится. Продолжить?')) { st.single = !st.single; st.lives = {}; st.elim = []; st.log = []; st.finalWinner = ''; st.groups = null; if (st.single) st.singleOrder = shuffle(S.players.map(p => p.id)); st.early = false; }
  }
  else if (a === 'cancelGroups') {
    if (!st.log.length || confirm('Разбивка по столам и ход игры (жизни, история) сбросятся. Продолжить?')) { st.groups = null; st.lives = {}; st.elim = []; st.log = []; st.finalWinner = ''; }
  }
  else if (a === 'export') {
    exportText = buildExport(); exportMsg = '';
    try { navigator.clipboard.writeText(exportText).then(() => { exportMsg = 'Скопировано ✅ Вставьте в чат.'; render(); }, () => { exportMsg = 'Не удалось скопировать автоматически, выделите текст ниже и скопируйте вручную.'; render(); }); }
    catch (e) { exportMsg = 'Выделите текст ниже и скопируйте вручную.'; }
  }
  else if (a === 'earlyFinish') {
    if (confirm('Завершить игру досрочно? Места определятся по оставшимся жизням (у кого больше, тот выше). Ходов должно быть сыграно целое число кругов.')) st.early = true;
  }
  else if (a === 'resumeGame') { st.early = false; }
  else if (a === 'shuffleOrder') { st.singleOrder = shuffle(S.players.map(p => p.id)); }
  else if (a === 'strong') { const i = st.strong.indexOf(d.pid); i >= 0 ? st.strong.splice(i, 1) : st.strong.push(d.pid); }
  else if (a === 'miss') {
    const p = d.pid, l = livesOf(st, p) - 1; st.lives[p] = l; st.log.push({ t: 'miss', p, n: l });
    if (l <= 0) st.elim.push(p);
  } else if (a === 'bonus') {
    const p = d.pid; { st.lives[p] = livesOf(st, p) + 1; st.log.push({ t: 'bonus', p, n: st.lives[p] }); }
  } else if (a === 'undo') {
    const e = st.log.pop();
    if (e) {
      const p = typeof e === 'string' ? e : e.p, t = typeof e === 'string' ? 'miss' : e.t;
      if (t === 'bonus') { st.lives[p] = livesOf(st, p) - 1; }
      else { st.lives[p] = livesOf(st, p) + 1; if (st.elim[st.elim.length - 1] === p) st.elim.pop(); }
      st.finalWinner = '';
    }
  } else if (a === 'finish') { st.done = true; S.screen = 'stages'; }
  else if (a === 'reopen') { st.done = false; }
  else if (a === 'skip') { const s2 = getSt(d.id); s2.skipped = !s2.skipped; if (s2.skipped) { s2.done = false; S.screen = 'stages'; } }
  else if (a === 'reset') { if (confirm('Сбросить весь турнир и начать заново?')) S = fresh(); }
  render();
  if (['go', 'open', 'finish', 'start', 'reset'].includes(a)) window.scrollTo(0, 0);
});
render();
