/**
 * ConsoleDrawer - A vanilla JS resizable console drawer component.
 * No external dependencies.
 */

const CSS_INJECTED = { done: false };

function injectCSS() {
  if (CSS_INJECTED.done) return;
  CSS_INJECTED.done = true;
  console.log('[ConsoleDrawer] Injecting CSS into <head>');
  const style = document.createElement('style');
  style.setAttribute('data-console-drawer', '');
  style.textContent = CONSOLE_DRAWER_CSS;
  document.head.appendChild(style);
}

// CSS will be inlined here by the build, or loaded from the CSS file
const CONSOLE_DRAWER_CSS = `/* __CSS_PLACEHOLDER__ */`;

class ConsoleDrawer {
  constructor(options = {}) {
    console.log('[ConsoleDrawer] Constructor called with options:', options);

    // Merge with defaults
    const o = { ...ConsoleDrawer.defaults, ...options };

    // Parse options
    this._container = o.container || document.body;
    this._side = o.side;
    this._hotkey = o.hotkey;
    this._showToggleButton = o.showToggleButton;
    this._toggleLabel = o.toggleLabel;
    this._behave = this._resolveBehave(o.behave);
    this._initialSize = this._parseSize(o.size);
    this._minSize = o.minSize;
    this._maxSize = o.maxSize;
    this._animation = o.animation;
    this._overlayOpacity = o.overlayOpacity;
    this._dragHandle = o.dragHandle;
    this._dragHandleSize = o.dragHandleSize;
    this._autoSetup = o.autoSetup;

    // Style configurables
    this._styles = {
      splitterColor: o.splitterColor,
      buttonBg: o.buttonBg,
      buttonBorder: o.buttonBorder,
      buttonColor: o.buttonColor,
      buttonOpacity: o.buttonOpacity,
      closeBg: o.closeBg,
      closeBorder: o.closeBorder,
      closeColor: o.closeColor,
      closeOpacity: o.closeOpacity,
    };

    this._currentSize = this._initialSize;
    this._isOpen = false;
    this._listeners = { open: [], close: [], resize: [] };
    this._boundOnKeydown = this._onKeydown.bind(this);
    this._dragState = null;

    console.log('[ConsoleDrawer] Parsed options:', {
      side: this._side,
      hotkey: this._hotkey,
      behave: this._behave,
      size: this._initialSize,
      minSize: this._minSize,
      maxSize: this._maxSize,
      animation: this._animation,
      overlayOpacity: this._overlayOpacity,
    });

    // Inject CSS if using inline styles
    this._tryInjectCSS();

    // Auto-setup container and ancestors
    if (this._autoSetup) {
      this._applyAutoSetup();
    }

    // Parse content
    this._contentSource = options.content || null;

    // Build DOM
    this._buildDOM();

    // Register hotkey
    this._registerHotkey();

    console.log('[ConsoleDrawer] Initialization complete');
  }

  // --- Public API ---

  open() {
    if (this._isOpen) return;
    console.log('[ConsoleDrawer] Opening drawer');
    this._isOpen = true;

    if (this._animation) {
      // Start at zero size, then animate to target
      this._panel.classList.remove('cd-panel--hidden');
      this._panel.classList.add('cd-panel--animating');
      this._setRawSize(0);

      // Force reflow, then set target size
      this._panel.offsetHeight;
      this._setRawSize(this._currentSize);

      const onEnd = () => {
        this._panel.removeEventListener('transitionend', onEnd);
        this._panel.classList.remove('cd-panel--animating');
        // Show splitter only after animation completes
        this._splitter.style.display = '';
        if (this._behave === 'overlay') this._updateOverlaySplitterPosition();
      };
      this._panel.addEventListener('transitionend', onEnd);
    } else {
      this._panel.classList.remove('cd-panel--hidden');
      this._splitter.style.display = '';
      if (this._behave === 'overlay') this._updateOverlaySplitterPosition();
      this._updatePanelSize(this._currentSize);
    }

    if (this._showToggleButton) {
      this._toggleBtn.classList.add('cd-toggle--hidden');
    }

    this._emit('open');
  }

  close() {
    if (!this._isOpen) return;
    console.log('[ConsoleDrawer] Closing drawer');
    this._isOpen = false;

    if (this._animation) {
      this._splitter.style.display = 'none';
      this._panel.classList.add('cd-panel--animating');
      this._setRawSize(0);

      const onEnd = () => {
        this._panel.removeEventListener('transitionend', onEnd);
        this._panel.classList.remove('cd-panel--animating');
        this._panel.classList.add('cd-panel--hidden');
        this._splitter.style.display = 'none';
      };
      this._panel.addEventListener('transitionend', onEnd);
    } else {
      this._panel.classList.add('cd-panel--hidden');
      this._splitter.style.display = 'none';
    }

    if (this._showToggleButton) {
      this._toggleBtn.classList.remove('cd-toggle--hidden');
    }

    this._emit('close');
  }

  toggle() {
    console.log('[ConsoleDrawer] Toggle, currently open:', this._isOpen);
    if (this._isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  destroy() {
    console.log('[ConsoleDrawer] Destroying instance');
    document.removeEventListener('keydown', this._boundOnKeydown);

    if (this._toggleBtn && this._toggleBtn.parentNode) {
      this._toggleBtn.parentNode.removeChild(this._toggleBtn);
    }

    if (this._behave === 'push') {
      // Unwrap: move children back from cd-main to container
      const main = this._wrapper.querySelector('.cd-main');
      if (main) {
        while (main.firstChild) {
          this._container.appendChild(main.firstChild);
        }
      }
      if (this._wrapper.parentNode) {
        this._wrapper.parentNode.removeChild(this._wrapper);
      }
    } else {
      if (this._panel.parentNode) this._panel.parentNode.removeChild(this._panel);
      if (this._splitter.parentNode) this._splitter.parentNode.removeChild(this._splitter);
    }

    this._revertAutoSetup();
  }

  on(event, callback) {
    if (this._listeners[event]) {
      this._listeners[event].push(callback);
    }
  }

  off(event, callback) {
    if (this._listeners[event]) {
      this._listeners[event] = this._listeners[event].filter(cb => cb !== callback);
    }
  }

  // --- Private ---

  _applyAutoSetup() {
    console.log('[ConsoleDrawer] Applying auto-setup styles');
    this._autoSetupRestores = [];

    // Ensure html and body have height: 100% and no margin
    const html = document.documentElement;
    const body = document.body;

    const applyIfNeeded = (el, prop, value) => {
      const prev = el.style[prop];
      if (el.style[prop] !== value) {
        el.style[prop] = value;
        this._autoSetupRestores.push({ el, prop, prev });
      }
    };

    applyIfNeeded(html, 'height', '100%');
    applyIfNeeded(html, 'margin', '0');
    applyIfNeeded(body, 'height', '100%');
    applyIfNeeded(body, 'margin', '0');

    // Ensure the container has height 100% and overflow hidden
    if (this._container !== body) {
      applyIfNeeded(this._container, 'height', '100%');
    }
    applyIfNeeded(this._container, 'overflow', 'hidden');
  }

  _revertAutoSetup() {
    if (!this._autoSetupRestores) return;
    console.log('[ConsoleDrawer] Reverting auto-setup styles');
    for (const { el, prop, prev } of this._autoSetupRestores) {
      el.style[prop] = prev;
    }
    this._autoSetupRestores = null;
  }

  _resolveBehave(behave) {
    if (behave === 'push' || behave === 'overlay') return behave;
    // auto: overlay on touch, push on desktop
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    console.log('[ConsoleDrawer] behave auto resolved to:', isTouch ? 'overlay' : 'push');
    return isTouch ? 'overlay' : 'push';
  }

  _shouldShowDragHandle() {
    if (this._dragHandle === 'show') return true;
    if (this._dragHandle === 'hide') return false;
    // auto: show on touch devices
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }

  _emit(event, data) {
    console.log('[ConsoleDrawer] Emitting event:', event, data);
    (this._listeners[event] || []).forEach(cb => cb(data));
  }

  _parseSize(size) {
    if (typeof size === 'number') return size;
    if (typeof size === 'string' && size.endsWith('px')) return parseInt(size, 10);
    return parseInt(size, 10) || 300;
  }

  _tryInjectCSS() {
    // Check if CSS is already linked externally
    const existing = document.querySelector('style[data-console-drawer], link[href*="console-drawer"]');
    if (existing) {
      console.log('[ConsoleDrawer] CSS already present, skipping injection');
      return;
    }

    // If the placeholder is still there, we need to fetch or the user should link the CSS
    if (CONSOLE_DRAWER_CSS.includes('__CSS_PLACEHOLDER__')) {
      console.log('[ConsoleDrawer] CSS placeholder detected - loading CSS file');
      this._loadCSSFile();
      return;
    }

    injectCSS();
  }

  _loadCSSFile() {
    // Try to load the CSS file relative to the script
    if (CSS_INJECTED.done) return;
    CSS_INJECTED.done = true;

    const link = document.createElement('link');
    link.rel = 'stylesheet';

    // Try to find our script tag to determine base path
    const scripts = document.querySelectorAll('script[src]');
    let basePath = '';
    for (const s of scripts) {
      if (s.src.includes('console-drawer')) {
        basePath = s.src.substring(0, s.src.lastIndexOf('/') + 1);
        break;
      }
    }

    link.href = basePath ? basePath + 'console-drawer.css' : 'src/console-drawer.css';
    console.log('[ConsoleDrawer] Loading CSS from:', link.href);
    document.head.appendChild(link);
  }

  _buildDOM() {
    console.log('[ConsoleDrawer] Building DOM, behave:', this._behave);

    // Create the panel
    this._panel = document.createElement('div');
    this._panel.className = `cd-panel cd-panel--${this._side} cd-panel--hidden`;

    // Apply style configurables as CSS custom properties
    const s = this._styles;
    this._panel.style.setProperty('--cd-close-bg', s.closeBg);
    this._panel.style.setProperty('--cd-close-border', s.closeBorder);
    this._panel.style.setProperty('--cd-close-color', s.closeColor);
    this._panel.style.setProperty('--cd-close-opacity', s.closeOpacity);

    // Floating close button
    const closeBtn = document.createElement('button');
    closeBtn.className = 'cd-panel__close';
    closeBtn.innerHTML = '&times;';
    closeBtn.title = 'Close';
    closeBtn.addEventListener('click', () => {
      console.log('[ConsoleDrawer] Close button clicked');
      this.close();
    });
    this._panel.appendChild(closeBtn);

    // Panel body
    const body = document.createElement('div');
    body.className = 'cd-panel__body';

    if (this._contentSource) {
      if (typeof this._contentSource === 'string') {
        body.innerHTML = this._contentSource;
      } else if (this._contentSource instanceof HTMLElement) {
        body.appendChild(this._contentSource);
      }
    }

    this._panel.appendChild(body);

    // Create the splitter
    this._splitter = document.createElement('div');
    this._splitter.className = 'cd-splitter';
    this._splitter.style.display = 'none';
    this._splitter.style.setProperty('--cd-splitter-color', s.splitterColor);
    this._splitter.style.setProperty('--cd-btn-bg', s.buttonBg);
    this._splitter.style.setProperty('--cd-btn-border', s.buttonBorder);
    this._splitter.style.setProperty('--cd-btn-color', s.buttonColor);
    this._splitter.style.setProperty('--cd-btn-opacity', s.buttonOpacity);

    // Drag handle button
    if (this._shouldShowDragHandle()) {
      this._splitter.style.setProperty('--cd-handle-size', this._dragHandleSize + 'vmin');
      this._dragHandleEl = document.createElement('div');
      this._dragHandleEl.className = 'cd-splitter__handle';
      this._splitter.appendChild(this._dragHandleEl);
    }

    this._setupDrag();

    if (this._behave === 'push') {
      this._buildPushLayout();
    } else {
      this._buildOverlayLayout();
    }

    // Toggle button
    if (this._showToggleButton) {
      this._buildToggleButton();
    }
  }

  _buildPushLayout() {
    console.log('[ConsoleDrawer] Building push layout');

    this._wrapper = document.createElement('div');
    this._wrapper.className = `cd-wrapper cd-wrapper--${this._side}`;

    // Move existing container children into the main area
    const main = document.createElement('div');
    main.className = 'cd-main';

    while (this._container.firstChild) {
      main.appendChild(this._container.firstChild);
    }

    // Assemble: for top/left, drawer comes first; for bottom/right, drawer comes last
    if (this._side === 'top' || this._side === 'left') {
      this._wrapper.appendChild(this._panel);
      this._wrapper.appendChild(this._splitter);
      this._wrapper.appendChild(main);
    } else {
      this._wrapper.appendChild(main);
      this._wrapper.appendChild(this._splitter);
      this._wrapper.appendChild(this._panel);
    }

    this._container.appendChild(this._wrapper);
  }

  _buildOverlayLayout() {
    console.log('[ConsoleDrawer] Building overlay layout');
    this._panel.classList.add('cd-panel--overlay');
    this._panel.style.opacity = this._overlayOpacity;
    this._splitter.classList.add('cd-splitter--overlay', `cd-splitter--${this._side}`);
    document.body.appendChild(this._splitter);
    document.body.appendChild(this._panel);
  }

  _buildToggleButton() {
    console.log('[ConsoleDrawer] Building toggle button');
    this._toggleBtn = document.createElement('button');
    this._toggleBtn.className = `cd-toggle cd-toggle--${this._side}`;
    this._toggleBtn.textContent = this._toggleLabel;
    const s = this._styles;
    this._toggleBtn.style.setProperty('--cd-btn-bg', s.buttonBg);
    this._toggleBtn.style.setProperty('--cd-btn-border', s.buttonBorder);
    this._toggleBtn.style.setProperty('--cd-btn-color', s.buttonColor);
    this._toggleBtn.style.setProperty('--cd-btn-opacity', s.buttonOpacity);
    this._toggleBtn.addEventListener('click', () => {
      console.log('[ConsoleDrawer] Toggle button clicked');
      this.open();
    });
    document.body.appendChild(this._toggleBtn);
  }

  _setRawSize(sizePx) {
    const isHorizontal = this._side === 'left' || this._side === 'right';
    const dim = isHorizontal ? 'width' : 'height';
    if (this._behave === 'push') {
      this._panel.style.flexBasis = sizePx + 'px';
    } else {
      this._panel.style[dim] = sizePx + 'px';
    }
  }

  _updatePanelSize(sizePx) {
    const isHorizontal = this._side === 'left' || this._side === 'right';
    const dim = isHorizontal ? 'width' : 'height';
    const maxPx = this._resolveMaxSize();

    sizePx = Math.max(this._minSize, Math.min(sizePx, maxPx));
    this._currentSize = sizePx;

    console.log('[ConsoleDrawer] Updating panel size:', sizePx, 'px');

    if (this._behave === 'push') {
      this._panel.style.flexBasis = sizePx + 'px';
    } else {
      this._panel.style[dim] = sizePx + 'px';
      this._updateOverlaySplitterPosition();
    }
  }

  _updateOverlaySplitterPosition() {
    if (this._behave !== 'overlay' || !this._isOpen) return;
    const isHorizontal = this._side === 'left' || this._side === 'right';

    if (this._side === 'bottom') {
      this._splitter.style.bottom = this._currentSize + 'px';
      this._splitter.style.height = '6px';
    } else if (this._side === 'top') {
      this._splitter.style.top = this._currentSize + 'px';
      this._splitter.style.height = '6px';
    } else if (this._side === 'left') {
      this._splitter.style.left = this._currentSize + 'px';
      this._splitter.style.width = '6px';
    } else if (this._side === 'right') {
      this._splitter.style.right = this._currentSize + 'px';
      this._splitter.style.width = '6px';
    }

    // Set cursor
    this._splitter.style.cursor = isHorizontal ? 'col-resize' : 'row-resize';
  }

  _resolveMaxSize() {
    const isHorizontal = this._side === 'left' || this._side === 'right';
    let containerDim;

    if (this._behave === 'push') {
      const rect = this._wrapper.getBoundingClientRect();
      containerDim = isHorizontal ? rect.width : rect.height;
    } else {
      containerDim = isHorizontal ? window.innerWidth : window.innerHeight;
    }

    if (typeof this._maxSize === 'number') return this._maxSize;
    if (typeof this._maxSize === 'string' && this._maxSize.endsWith('%')) {
      return containerDim * (parseInt(this._maxSize, 10) / 100);
    }
    return this._parseSize(this._maxSize);
  }

  // --- Drag logic ---

  _setupDrag() {
    const getPos = (e) => {
      const isHorizontal = this._side === 'left' || this._side === 'right';
      if (e.touches) {
        return isHorizontal ? e.touches[0].clientX : e.touches[0].clientY;
      }
      return isHorizontal ? e.clientX : e.clientY;
    };

    const onDragStart = (e) => {
      e.preventDefault();
      console.log('[ConsoleDrawer] Drag start');

      const isHorizontal = this._side === 'left' || this._side === 'right';

      this._dragState = {
        startPos: getPos(e),
        startSize: this._currentSize,
      };

      this._splitter.classList.add('cd-splitter--active');

      // Add overlay to prevent iframe interference (mouse only)
      if (!e.touches) {
        this._dragOverlay = document.createElement('div');
        this._dragOverlay.className = 'cd-drag-overlay';
        this._dragOverlay.style.cursor = isHorizontal ? 'col-resize' : 'row-resize';
        document.body.appendChild(this._dragOverlay);
      }

      document.addEventListener('mousemove', onDragMove);
      document.addEventListener('mouseup', onDragEnd);
      document.addEventListener('touchmove', onDragMove, { passive: false });
      document.addEventListener('touchend', onDragEnd);
    };

    const onDragMove = (e) => {
      if (!this._dragState) return;
      if (e.cancelable) e.preventDefault();

      const currentPos = getPos(e);
      const delta = currentPos - this._dragState.startPos;

      let newSize;
      if (this._side === 'bottom' || this._side === 'right') {
        newSize = this._dragState.startSize - delta;
      } else {
        newSize = this._dragState.startSize + delta;
      }

      this._updatePanelSize(newSize);
      this._emit('resize', { size: this._currentSize });
    };

    const onDragEnd = () => {
      console.log('[ConsoleDrawer] Drag end, final size:', this._currentSize);
      this._dragState = null;
      this._splitter.classList.remove('cd-splitter--active');

      if (this._dragOverlay && this._dragOverlay.parentNode) {
        this._dragOverlay.parentNode.removeChild(this._dragOverlay);
        this._dragOverlay = null;
      }

      document.removeEventListener('mousemove', onDragMove);
      document.removeEventListener('mouseup', onDragEnd);
      document.removeEventListener('touchmove', onDragMove);
      document.removeEventListener('touchend', onDragEnd);
    };

    this._splitter.addEventListener('mousedown', onDragStart);
    this._splitter.addEventListener('touchstart', onDragStart, { passive: false });
  }

  // --- Hotkey ---

  _registerHotkey() {
    console.log('[ConsoleDrawer] Registering hotkey:', this._hotkey);
    document.addEventListener('keydown', this._boundOnKeydown);
  }

  _onKeydown(e) {
    if (this._matchesHotkey(e)) {
      console.log('[ConsoleDrawer] Hotkey triggered:', this._hotkey);
      e.preventDefault();
      this.toggle();
    }
  }

  _matchesHotkey(e) {
    const parts = this._hotkey.split('+').map(p => p.trim().toLowerCase());
    const key = parts[parts.length - 1];
    const modifiers = parts.slice(0, -1);

    const needCtrl = modifiers.includes('ctrl');
    const needShift = modifiers.includes('shift');
    const needAlt = modifiers.includes('alt');
    const needMeta = modifiers.includes('meta');

    if (needCtrl !== e.ctrlKey) return false;
    if (needShift !== e.shiftKey) return false;
    if (needAlt !== e.altKey) return false;
    if (needMeta !== e.metaKey) return false;

    // Match key
    return e.key.toLowerCase() === key || e.code.toLowerCase() === key;
  }

  static get defaults() {
    return {
      side: 'bottom',
      hotkey: 'F4',
      showToggleButton: true,
      toggleLabel: '❯',
      behave: 'auto',
      size: '300px',
      minSize: 50,
      maxSize: '80%',
      animation: true,
      overlayOpacity: 0.9,
      dragHandle: 'auto',
      dragHandleSize: 12,
      autoSetup: true,
      splitterColor: '#e0e0e0',
      buttonBg: 'rgba(85, 85, 85, 0.9)',
      buttonBorder: '#888',
      buttonColor: '#ccc',
      buttonOpacity: 1,
      closeBg: 'rgba(45, 45, 45, 0.8)',
      closeBorder: '#888',
      closeColor: '#aaa',
      closeOpacity: 1,
    };
  }
}

// Support both ES module and script tag usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ConsoleDrawer;
}

export default ConsoleDrawer;
