# Console Drawer - Specification

## Overview
A vanilla JS "console drawer" component - a resizable panel that slides in from any side of the screen, toggled via hotkey or button. Similar to browser DevTools or terminal panels in IDEs. No external dependencies.

## API

```js
const drawer = new ConsoleDrawer({
  container: document.getElementById('app'),  // default: document.body
  content: document.getElementById('my-console'), // element or HTML string
  side: 'bottom',           // 'top' | 'bottom' | 'left' | 'right'
  hotkey: 'F4',             // key identifier
  showToggleButton: true,   // show open/close buttons
  toggleLabel: '❯',         // label text for the toggle tab
  behave: 'auto',           // 'auto' | 'push' | 'overlay'
  size: '300px',            // initial size
  minSize: 50,              // min size in px
  maxSize: '80%',           // max size (px or %)
  animation: true,          // animate open/close transitions
  overlayOpacity: 0.9,      // panel opacity in overlay mode (0-1)
  dragHandle: 'auto',       // 'auto' | 'show' | 'hide' - round drag button on splitter
  dragHandleSize: 12,       // drag handle size in vmin units
  autoSetup: true,          // auto-apply required CSS on html/body/container
});

// Methods
drawer.open();
drawer.close();
drawer.toggle();
drawer.destroy();

// Events
drawer.on('open', callback);
drawer.on('close', callback);
drawer.on('resize', callback);
```

## Layout

### Push Mode (default)
The drawer shares space with the container content using flexbox:

```
[flex-wrapper]
  [main-content-area (flex:1)]
  [splitter-bar (4-8px draggable)]
  [drawer-panel (flex: 0 0 Xpx)]
```

Flex direction is based on `side`: row for left/right, column for top/bottom.
The drawer appears after the splitter in DOM order for bottom/right, before for top/left.

### Overlay Mode
The drawer is position:fixed, overlaying on top of content. Splitter bar is still draggable to resize.

### Auto Mode (default)
Resolves to `push` on desktop (fine pointer) and `overlay` on touch devices.

## Toggle Button
- When closed: round button on the edge of the screen, half hidden off-screen (position depends on `side`)
- When open: floating X close button in the top-right corner of the panel (no header bar)
- Controlled by `showToggleButton: true` (default)
- Tab label configurable via `toggleLabel` (default: `'❯'`)
- Responsive sizing: 32px on desktop, 12vmin on touch devices (`pointer: coarse`)
- Close button: compact on desktop, 10vmin round on touch devices

## Hotkey
- Default: F4
- Supports simple keys like 'F4', 'Escape'
- Supports combos like 'Ctrl+`', 'Ctrl+Shift+D'

## Splitter Drag
- Mouse support: mousedown/mousemove/mouseup on splitter bar
- Touch support: touchstart/touchmove/touchend for mobile dragging
- Updates flex-basis (push) or width/height (overlay) of drawer panel
- Respects minSize and maxSize constraints
- Cursor changes to col-resize or row-resize during drag
- `touch-action: none` on splitter to prevent browser gesture interference
- Optional round drag handle button (⣿) centered on splitter for touch devices
  - `dragHandle: 'auto'` (default) - shows on touch screens, hidden on desktop
  - `dragHandle: 'show'` - always visible
  - `dragHandle: 'hide'` - never visible
  - `dragHandleSize: 12` (default) - size in vmin units
  - ⣿ icon rotated 90deg for top/bottom sides
  - Slightly transparent (92% opacity)

## Animation
- Open/close transitions animated via CSS transitions (0.2s ease) on flex-basis/width/height
- Splitter hidden during animation, appears only after open animation completes
- Controlled by `animation: true` (default), set to `false` to disable

## Overlay Opacity
- In overlay mode, the panel opacity is configurable via `overlayOpacity` (default: `0.9`)
- Only applies when `behave: 'overlay'`

## Events
- `open` - fired when drawer opens
- `close` - fired when drawer closes
- `resize` - fired when drawer is resized via splitter drag
