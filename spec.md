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
  behave: 'push',           // 'push' | 'overlay'
  size: '300px',            // initial size
  minSize: 50,              // min size in px
  maxSize: '80%',           // max size (px or %)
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

## Toggle Button
- When closed: half-circle tab button on the edge of the screen (position depends on `side`)
- When open: X button in the drawer header area
- Controlled by `showToggleButton: true` (default)

## Hotkey
- Default: F4
- Supports simple keys like 'F4', 'Escape'
- Supports combos like 'Ctrl+`', 'Ctrl+Shift+D'

## Splitter Drag
- mousedown/mousemove/mouseup on splitter bar
- Updates flex-basis (push) or width/height (overlay) of drawer panel
- Respects minSize and maxSize constraints
- Cursor changes to col-resize or row-resize during drag

## Events
- `open` - fired when drawer opens
- `close` - fired when drawer closes
- `resize` - fired when drawer is resized via splitter drag
