// src/ui/intro.js — the intro film: preloads while the town builds, shows a spinner if the video ever has to wait,
// un-sticks itself if the picture freezes, can be skipped (button or Esc), then shows the chapter card.
import { SETTINGS } from '../core/settings.js';

const $ = (s) => document.querySelector(s);
const show = (s, on = true) => (typeof s === 'string' ? $(s) : s).classList.toggle('hide', !on);
const VIDEO_URL = '/video/intro.mp4';

// small extra styles for the "waiting" spinner (kept here so you don't have to edit the CSS file)
const css = document.createElement('style');
css.textContent = `
#introWait{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:14px;pointer-events:none;transition:opacity .4s}
#introWait i{width:46px;height:46px;border-radius:50%;border:3px solid rgba(232,192,106,.18);border-top-color:#e8c06a;animation:introSpin 1s linear infinite}
#introWait span{font:13px Pag,serif;letter-spacing:.3em;color:rgba(233,220,194,.7)}
#introPlay{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:16px Pag,serif;letter-spacing:.3em;color:#e8c06a;background:rgba(10,8,8,.7);border:1px solid #e8c06a;padding:16px 30px;cursor:pointer}
@keyframes introSpin{to{transform:rotate(360deg)}}`;
document.head.appendChild(css);

let video = null, done = null, watchdog = null, lastT = -1, stuckFor = 0, running = false;

/* call once at start-up: the browser starts downloading the film while the town is being built */
export function preloadIntro() {
  video = $('#vid');
  video.preload = 'auto'; video.playsInline = true; video.poster = '/images/intro-poster.jpg';
  video.src = VIDEO_URL; video.load();
  const box = $('#intro');
  box.insertAdjacentHTML('beforeend', '<div id="introWait" class="hide"><i></i><span>LOADING</span></div><button id="introPlay" class="hide">▶ PLAY</button>');
  // the spinner appears only when the video really has to wait for data
  video.addEventListener('waiting', () => running && show('#introWait', true));
  video.addEventListener('stalled', () => running && show('#introWait', true));
  for (const ev of ['playing', 'canplay', 'timeupdate']) video.addEventListener(ev, () => { if (!video.paused) show('#introWait', false) });
  video.addEventListener('ended', finish);
  video.addEventListener('error', () => running && finish());
  $('#skip').onclick = finish;
  $('#introPlay').onclick = () => { show('#introPlay', false); start() };
  addEventListener('keydown', (e) => { if (running && (e.code === 'Escape')) finish() });
}

function start() {
  video.volume = Math.min(1, SETTINGS.music / 100 + 0.2);
  const p = video.play();
  // if the browser refuses to autoplay with sound, show a big PLAY button instead of a frozen picture
  if (p && p.catch) p.catch(() => { show('#introWait', false); show('#introPlay', true) });
}

/* plays the film; resolves when it ends or is skipped */
export function playIntro() {
  return new Promise((resolve) => {
    done = resolve; running = true;
    show('#intro', true); show('#introPlay', false);
    if (video.readyState < 3) show('#introWait', true);
    video.currentTime = 0; start();
    // watchdog: if the picture hasn't moved for 2.5 s although we have data, nudge it forward
    lastT = -1; stuckFor = 0; clearInterval(watchdog);
    watchdog = setInterval(() => {
      if (!running || video.paused || video.ended) return;
      if (Math.abs(video.currentTime - lastT) < 0.01) {
        stuckFor += 0.5;
        if (stuckFor >= 2.5 && video.readyState >= 3) { video.currentTime = video.currentTime + 0.05; video.play().catch(() => 0); stuckFor = 0 }
      } else { stuckFor = 0; show('#introWait', false) }
      lastT = video.currentTime;
    }, 500);
  });
}

function finish() {
  if (!running) return; running = false; clearInterval(watchdog);
  video.pause(); show('#introWait', false); show('#introPlay', false); show('#intro', false);
  const d = done; done = null; d && d();
}

/* the "CHAPTER I · The Broken Lighthouse" card */
export function titleCard(k = 'CHAPTER I', t = 'The Broken Lighthouse', s = 'Hollowmere · the first night', ms = 3200) {
  $('#cardK').textContent = k; $('#cardT').textContent = t; $('#cardS').textContent = s;
  show('#card', true);
  return new Promise((r) => setTimeout(() => { show('#card', false); r() }, ms));
}
