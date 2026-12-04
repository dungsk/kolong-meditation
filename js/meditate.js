// The meditation screen: pick minutes, breathing and sound; Korong breathes with you; a bell at start and end.
// Sittings of a minute or more are logged (also when stopped early) and pay bones to the meadow.
import { SP, DURATIONS, SOUNDS, MIN_SEC } from './config.js';
import { live, put, remove } from './store.js';
import { today, monthDay, PATTERNS, breathAt, clock, minutes, boneGain, stats, newId } from './core.js';
import { $, el, toast, twoTap } from './ui.js';
import { bell, ambient, unlock } from './audio.js';
import { reward } from './bones.js';

/* ---------- choices, remembered on this device ---------- */
const PREF = 'kolong-med-prefs';
export const pref = { min: 5, pattern: 'calm', sound: 'none' };
try { Object.assign(pref, JSON.parse(localStorage.getItem(PREF)) || {}); } catch (e) {}
const savePref = () => { try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch (e) {} };

function seg(box, items, cur, pick) {
  box.replaceChildren(...items.map(([v, label]) => el('button', {
    type: 'button', 'aria-pressed': String(v === cur), onclick: () => { pick(v); savePref(); renderSetup(); },
  }, label)));
}
function renderSetup() {
  seg($('durs'), DURATIONS.map(m => [m, m + '분']), pref.min, v => { pref.min = v; });
  seg($('pats'), Object.entries(PATTERNS).map(([k, p]) => [k, p.name]), pref.pattern, v => { pref.pattern = v; });
  seg($('sounds'), SOUNDS, pref.sound, v => { pref.sound = v; });
  if (!run) { $('clock').textContent = clock(pref.min * 60); $('phase').textContent = '준비되면 시작을 눌러 줘'; }
}

/* ---------- a sitting ----------
   Time comes from Date.now(), not from counting ticks, so a phone that throttles a hidden tab still ends on time. */
let run = null; // {start, total, paused, pausedAt, id}
let raf = 0, wake = null;
const elapsed = () => !run ? 0 : ((run.pausedAt || Date.now()) - run.start - run.paused) / 1000;

async function start() {
  unlock(); bell();
  run = { start: Date.now(), total: pref.min * 60, paused: 0, pausedAt: 0, pattern: pref.pattern };
  ambient(pref.sound);
  try { wake = await navigator.wakeLock.request('screen'); } catch (e) { wake = null; }
  document.body.classList.add('sitting');
  $('setup').hidden = true; $('ctl').hidden = false; $('pauseBtn').textContent = '잠깐 멈춤';
  $('medImg').src = SP.lying;
  tick();
}
function tick() {
  if (!run) return;
  const t = elapsed(), left = run.total - t;
  if (left <= 0) return finish(true);
  const b = breathAt(PATTERNS[run.pattern].steps, t);
  $('clock').textContent = clock(left);
  $('phase').textContent = run.pausedAt ? '잠깐 쉬는 중' : `${b.label} ${b.left}`;
  $('orb').style.setProperty('--s', (0.78 + 0.22 * b.size).toFixed(3));
  raf = requestAnimationFrame(tick);
}
function pause() {
  if (!run) return;
  if (run.pausedAt) { run.paused += Date.now() - run.pausedAt; run.pausedAt = 0; $('pauseBtn').textContent = '잠깐 멈춤'; ambient(pref.sound); }
  else { run.pausedAt = Date.now(); $('pauseBtn').textContent = '이어서'; ambient('none'); }
}
function finish(complete) {
  cancelAnimationFrame(raf);
  const sec = Math.round(Math.min(elapsed(), run.total)), pattern = run.pattern;
  run = null; ambient('none');
  if (wake) { wake.release().catch(() => {}); wake = null; }
  document.body.classList.remove('sitting');
  $('setup').hidden = false; $('ctl').hidden = true;
  $('orb').style.setProperty('--s', 1);
  if (complete) bell();
  if (sec >= MIN_SEC) {
    const t = today(), prev = sessions().filter(s => s.date === t).reduce((s, x) => s + x.sec, 0), id = newId();
    put('sessions', id, { date: t, sec, pattern });
    const n = boneGain(prev, sec);
    if (n && reward(`med:${t}:${id}`, n, `명상 ${minutes(sec)}분`)) toast(`${minutes(sec)}분 기록했어요 · 평원에 뼈다귀 ${n}개`, 3);
    else toast(`${minutes(sec)}분 기록했어요`);
    $('medImg').src = SP['main-hearts']; $('phase').textContent = complete ? '잘했어. 마음이 좀 가벼워졌어?' : '여기까지도 충분해';
    setTimeout(() => { if (!run) $('medImg').src = SP.lying; }, 4000);
  } else {
    $('phase').textContent = '1분이 안 돼서 기록은 안 했어';
  }
  const msg = $('phase').textContent;
  render(); $('phase').textContent = msg; // keep Korong's last words
}
export const isRunning = () => !!run;

/* ---------- log ---------- */
const sessions = () => live('sessions');
export function render() {
  if (!run) renderSetup();
  const st = stats(sessions(), today());
  $('stToday').textContent = st.today; $('stWeek').textContent = st.week; $('stTotal').textContent = st.total; $('stStreak').textContent = st.n;
  const recent = sessions().sort((a, b) => b.updated - a.updated).slice(0, 7);
  $('recent').replaceChildren(...(recent.length ? recent.map(s => el('div', { className: 'srow' },
    el('span', {}, monthDay(s.date)), el('b', {}, minutes(s.sec) + '분'), el('small', {}, (PATTERNS[s.pattern] || {}).name || ''),
    twoTap(el('button', { type: 'button', className: 'linkbtn danger' }), '지우기', '한 번 더', () => { remove('sessions', s.key, { date: s.date }); render(); toast('지웠어요'); }),
  )) : [el('p', { className: 'empty' }, '아직 기록이 없어요. 1분부터 시작해 봐요')]));
}
export const chipText = () => {
  const st = stats(sessions(), today());
  return st.doneToday ? `${st.n}일째 · 오늘 ${st.today}분` : st.n ? `오늘 하면 ${st.n + 1}일째` : '오늘부터 명상';
};

$('startBtn').addEventListener('click', start);
$('pauseBtn').addEventListener('click', pause);
$('stopBtn').addEventListener('click', () => { if (run) finish(false); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && run) tick(); }); // catch up after the screen was off
