// One press is immediate. Holding repeats on simulation time, with no
// catch-up after a stall, a modal dialog or a lost pointer.
export class PushInput {
  constructor(push) {
    this.push = push;
    this.source = null;
  }
  start(source, time) {
    if (this.source !== null) return;
    this.source = source;
    this.next = time + .35;
    this.push();
  }
  release(source = this.source) {
    if (source === this.source) this.source = null;
  }
  tick(time, blocked) {
    if (blocked) return this.release();
    if (this.source !== null && time >= this.next) {
      this.next = time + .25;
      this.push();
    }
  }
}

export function bindPushInput(session, push) {
  const input = new PushInput(push);
  const button = document.querySelector('#push');
  const begin = source => {
    if (!session.paused && !session.state.isResetting) input.start(source,session.time);
  };
  button.addEventListener('pointerdown', e => {
    if (e.button || !e.isPrimary) return;
    button.setPointerCapture(e.pointerId);
    begin(e.pointerId);
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    button.addEventListener(type,e=>input.release(e.pointerId));
  }
  // Keyboard/assistive clicks have no matching pointerdown.
  button.addEventListener('click',e=>{ if (!e.detail) push(); });
  window.addEventListener('keydown', e => {
    if (e.code !== 'Space' || e.ctrlKey || e.altKey || e.metaKey || document.querySelector('dialog[open]')) return;
    if (e.target !== button && e.target.closest('button, input, select, a, summary, textarea, [contenteditable]')) return;
    e.preventDefault();
    if (!e.repeat) begin('space');
  });
  window.addEventListener('keyup', e=>{ if (e.code==='Space') input.release('space'); });
  window.addEventListener('blur',()=>input.release());
  return input;
}
