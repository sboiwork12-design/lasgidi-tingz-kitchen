// Simple pure JS mock of DOM structures to run slider tests

const listeners = {};

const mockWindow = {
  listeners: {},
  addEventListener(event, callback) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(callback);
  },
  removeEventListener(event, callback) {
    if (!this.listeners[event]) return;
    this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
  },
  dispatchEvent(event) {
    const type = event.type;
    if (this.listeners[type]) {
      this.listeners[type].forEach(cb => cb(event));
    }
  }
};

const mockElement = (name) => {
  const el = {
    name,
    className: '',
    style: {},
    classList: {
      add(c) { el.className = (el.className + ' ' + c).trim(); },
      remove(c) { el.className = el.className.replace(c, '').trim(); },
      contains(c) { return el.className.includes(c); }
    },
    listeners: {},
    addEventListener(event, callback) {
      if (!this.listeners[event]) this.listeners[event] = [];
      this.listeners[event].push(callback);
    },
    dispatchEvent(event) {
      const type = event.type;
      if (this.listeners[type]) {
        this.listeners[type].forEach(cb => cb(event));
      }
    },
    offsetWidth: 300,
    setPointerCapture(id) {
      this.capturedId = id;
      console.log(`Element ${name} captured pointer ${id}`);
    },
    releasePointerCapture(id) {
      this.capturedId = null;
      console.log(`Element ${name} released pointer ${id}`);
    }
  };
  return el;
};

const el = mockElement('add-slide');
const handle = mockElement('as-handle');
handle.offsetWidth = 40;
const fill = mockElement('as-fill');
const lbl = mockElement('as-lbl');

// Now run the slider script logic
let sx = 0, cx = 0, smax = 100, activePointerId = null;

function onPointerMove(e) {
  if (activePointerId !== null && e.pointerId !== activePointerId) return;
  const dx = Math.min(smax, Math.max(0, e.clientX - sx));
  cx = dx;
  handle.style.left = (3 + dx) + 'px';
  fill.style.width = (dx + 16) + 'px';
  lbl.style.opacity = dx > 30 ? '0' : '1';
  console.log(`onPointerMove: clientX=${e.clientX}, dx=${dx}, handle.left=${handle.style.left}, fill.width=${fill.style.width}`);
}

function onPointerUp(e) {
  if (e && activePointerId !== null && e.pointerId !== activePointerId) return;
  console.log('onPointerUp called');
  mockWindow.removeEventListener('pointermove', onPointerMove);
  mockWindow.removeEventListener('pointerup', onPointerUp);
  
  if (cx >= smax * 0.85) {
    el.classList.add('completed');
    console.log('Slide completed!');
  } else {
    resetSlider();
  }
}

function resetSlider() {
  handle.style.left = '3px';
  fill.style.width = '0px';
  lbl.style.opacity = '1';
  cx = 0;
  console.log('Slider reset');
}

handle.addEventListener('pointerdown', e => {
  sx = e.clientX;
  smax = el.offsetWidth - handle.offsetWidth - 6;
  activePointerId = e.pointerId;
  handle.setPointerCapture(e.pointerId);
  
  mockWindow.addEventListener('pointermove', onPointerMove);
  mockWindow.addEventListener('pointerup', onPointerUp);
  console.log(`onPointerDown: clientX=${e.clientX}, smax=${smax}, activePointerId=${activePointerId}`);
});

console.log('--- TEST 1: Normal Drag to Completion ---');
// 1. Dispatch pointerdown
handle.dispatchEvent({ type: 'pointerdown', clientX: 50, pointerId: 1 });

// 2. Dispatch pointermove (dragging right)
mockWindow.dispatchEvent({ type: 'pointermove', clientX: 150, pointerId: 1 });
mockWindow.dispatchEvent({ type: 'pointermove', clientX: 280, pointerId: 1 });

// 3. Dispatch pointerup
mockWindow.dispatchEvent({ type: 'pointerup', clientX: 280, pointerId: 1 });

console.log('--- TEST 2: Drag and Release (Snap Back) ---');
el.className = '';
resetSlider();

handle.dispatchEvent({ type: 'pointerdown', clientX: 50, pointerId: 2 });
mockWindow.dispatchEvent({ type: 'pointermove', clientX: 100, pointerId: 2 });
mockWindow.dispatchEvent({ type: 'pointerup', clientX: 100, pointerId: 2 });
