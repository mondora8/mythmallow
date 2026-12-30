/* Only in the Android app: loaded before the game's own scripts. MythApp is the native side (MainActivity). */
if (!('speechSynthesis' in window)) {
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  window.speechSynthesis = { getVoices: () => [], cancel: () => MythApp.hush(), speak: u => { if (!MythApp.speak(u.text, u.pitch || 1, u.rate || 1, u.volume || 1)) sfx.babble(5); } };
}
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(Array.isArray(r) ? r[0] : r || 0, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
/* The app knows its match server, so it keeps trying even when the phone starts without a connection. */
addEventListener('load', () => { if (Net.state === 'none') { Net.state = 'off'; Net.open(); } });
/* The phone's back button. Returns false when the app should go to the background. */
function appBack() {
  if (!document.getElementById('modal').hidden) { closeModal(); return true; }
  if (!document.getElementById('emos').hidden) { emos(false); return true; }
  if (scene === 'home') return false;
  if (scene === 'match') document.getElementById('quit').click(); else if (scene !== 'vs') home();
  return true;
}
