// src/ui/hud.js — HUD layout: the 7 keys (the main goal) sit at the top-centre under the compass;
// the controls hint appears when play begins and fades away once the player starts moving.
const $ = (s) => document.querySelector(s);

const css = document.createElement('style');
css.textContent = `
#hud #keys{left:50%;top:66px;bottom:auto;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:10px 20px;
  background:rgba(16,12,20,.72);border:1px solid rgba(201,166,96,.35);border-radius:14px;box-shadow:0 8px 26px rgba(0,0,0,.45);backdrop-filter:blur(4px)}
#hud #keys .lab{font:13px Pag,serif;letter-spacing:.32em;color:#e8c06a;margin-right:8px}
#hud #keys svg{width:26px;height:34px}
#hud #hint{left:50%;bottom:30px;transform:translate(-50%,0);padding:13px 28px;white-space:nowrap;
  font:17px Pag,serif;letter-spacing:.02em;color:#e9dcc2;background:rgba(16,12,20,.82);border:1px solid rgba(201,166,96,.4);border-radius:14px;
  box-shadow:0 8px 26px rgba(0,0,0,.5);opacity:0;transition:opacity .9s ease,transform .9s ease;pointer-events:none}
#hud #hint b{color:#e8c06a;font-weight:400}
#hud #hint.on{opacity:1}
#hud #hint.gone{opacity:0;transform:translate(-50%,14px)}
body.touch #hud #hint{display:none}
@media(max-width:1250px) and (min-width:701px){#hud #keys{top:100px}}
@media(max-width:700px){#hud #keys{display:flex;top:auto;bottom:18px;padding:6px 12px;gap:5px}#hud #keys .lab{display:none}#hud #keys svg{width:18px;height:24px}}
`;
document.head.appendChild(css);

const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
let waiting = false, timer = null;

/* show the controls hint; it stays until the player starts walking, then fades out */
export function showControlsHint() {
  const h = $('#hint');
  h.innerHTML = '<b>WASD</b> move · <b>Shift</b> run · <b>drag</b> to look · <b>E</b> interact · <b>Q</b> ask Wick · <b>M</b> map · <b>B</b> book';
  clearTimeout(timer); h.classList.remove('gone'); h.classList.add('on'); waiting = true;
}
export function hideControlsHint() {
  waiting = false; clearTimeout(timer);
  const h = $('#hint'); h.classList.add('gone'); h.classList.remove('on');
}
// the first steps hide it (a moment after she starts moving, so the player still sees it)
function moved() { if (!waiting) return; waiting = false; timer = setTimeout(hideControlsHint, 1800) }
addEventListener('keydown', (e) => { if (MOVE_KEYS.includes(e.code)) moved() });
addEventListener('pointerdown', (e) => { if (e.target.closest && e.target.closest('#joy')) moved() });
