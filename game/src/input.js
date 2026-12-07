// Starlight Salvage — keyboard and mouse input.
// One clear job: turn keys and clicks into game intents, with edge detection.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const clicks = [];

  const keyMap = {
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    Space: 'mine',
    KeyE: 'scan',
    KeyP: 'pause',
    KeyM: 'mute',
    KeyR: 'restart',
    Enter: 'confirm',
  };

  function onKeyDown(event) {
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    const action = keyMap[event.code];
    if (!action) return;
    if (!keys.has(action)) pressed.add(action);
    keys.add(action);
  }

  function onKeyUp(event) {
    const action = keyMap[event.code];
    if (action) keys.delete(action);
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    clicks.push({
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    get up() { return keys.has('up'); },
    get down() { return keys.has('down'); },
    get left() { return keys.has('left'); },
    get right() { return keys.has('right'); },
    get mineHeld() { return keys.has('mine'); },
    consume(action) {
      if (pressed.has(action)) {
        pressed.delete(action);
        return true;
      }
      return false;
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    clearEdges() {
      pressed.clear();
    },
  };
}
