# Console Drawer

A vanilla JS resizable console drawer component. No external dependencies.

Slides in from any side of the screen, toggled via hotkey or button. Similar to browser DevTools or terminal panels in IDEs.

## Installation

### ES Module

```js
import ConsoleDrawer from './src/console-drawer.js';
```

### Script Tag (UMD)

```html
<script src="dist/console-drawer.min.js"></script>
```

The UMD build includes CSS automatically (inlined in the JS bundle). When using the ES module, link the CSS file yourself:

```html
<link rel="stylesheet" href="src/console-drawer.css">
```

### Build

```bash
npm run build
```

Generates `dist/console-drawer.min.js` (UMD with inlined CSS) and `dist/console-drawer.min.css`.

## Quick Start

```js
const drawer = new ConsoleDrawer({
  content: document.getElementById('my-console'),
});

// Press F4 to toggle, or:
drawer.open();
```

### Using Defaults

Get a copy of all defaults and override only what you need:

```js
const opts = ConsoleDrawer.defaults;
opts.side = 'right';
opts.size = '400px';
opts.content = document.getElementById('my-console');

const drawer = new ConsoleDrawer(opts);
```

Or with spread:

```js
const drawer = new ConsoleDrawer({
  ...ConsoleDrawer.defaults,
  side: 'left',
  content: myElement,
});
```

## Configuration

### Layout Options

| Option | Type | Default | Description |
|---|---|---|---|
| `container` | `HTMLElement` | `document.body` | Element whose space the drawer shares |
| `content` | `HTMLElement\|string` | `null` | Element or HTML string for drawer content |
| `side` | `string` | `'bottom'` | `'top'`, `'bottom'`, `'left'`, or `'right'` |
| `behave` | `string` | `'auto'` | `'auto'` (push on desktop, overlay on touch), `'push'`, or `'overlay'` |
| `size` | `string\|number` | `'300px'` | Initial drawer size |
| `minSize` | `number` | `50` | Minimum size in pixels |
| `maxSize` | `string\|number` | `'80%'` | Maximum size in pixels or percentage |
| `autoSetup` | `boolean` | `true` | Automatically set required CSS on html, body, and container (see below) |

### Interaction Options

| Option | Type | Default | Description |
|---|---|---|---|
| `hotkey` | `string` | `'F4'` | Key to toggle the drawer. Supports combos like `'Ctrl+\``  or `'Ctrl+Shift+D'` |
| `showToggleButton` | `boolean` | `true` | Show the open/close toggle button |
| `toggleLabel` | `string` | `'❯'` | Label text on the toggle tab |
| `animation` | `boolean` | `true` | Animate open/close transitions |
| `overlayOpacity` | `number` | `0.9` | Panel opacity in overlay mode (0-1) |
| `dragHandle` | `string` | `'auto'` | Round drag button on splitter: `'auto'` (touch only), `'show'`, or `'hide'` |
| `dragHandleSize` | `number` | `12` | Drag handle size in `vmin` units |

### Style Options

| Option | Type | Default | Description |
|---|---|---|---|
| `splitterColor` | `string` | `'#e0e0e0'` | Splitter bar background color |
| `buttonBg` | `string` | `'rgba(85, 85, 85, 0.9)'` | Toggle tab and drag handle background |
| `buttonBorder` | `string` | `'#888'` | Toggle tab and drag handle border color |
| `buttonColor` | `string` | `'#ccc'` | Toggle tab and drag handle text/icon color |
| `buttonOpacity` | `number` | `1` | Toggle tab and drag handle opacity |
| `closeBg` | `string` | `'rgba(45, 45, 45, 0.8)'` | Close button background |
| `closeBorder` | `string` | `'#888'` | Close button border color |
| `closeColor` | `string` | `'#aaa'` | Close button text color |
| `closeOpacity` | `number` | `1` | Close button opacity |

All style options are applied via CSS custom properties, so they can also be overridden in CSS:

```css
.cd-splitter { --cd-splitter-color: #333; }
.cd-toggle   { --cd-btn-bg: rgba(0,0,0,0.8); }
.cd-panel    { --cd-close-bg: rgba(0,0,0,0.6); }
```

## Methods

```js
drawer.open();      // Open the drawer
drawer.close();     // Close the drawer
drawer.toggle();    // Toggle open/close
drawer.destroy();   // Remove the drawer and clean up
```

## Events

```js
drawer.on('open', () => { /* drawer opened */ });
drawer.on('close', () => { /* drawer closed */ });
drawer.on('resize', ({ size }) => { /* drawer resized, size in px */ });

// Remove a listener
drawer.off('resize', myCallback);
```

## Layout Requirements

The drawer needs its container (and ancestor elements) to have a defined height so the flex layout can work properly. When `autoSetup: true` (the default), the component automatically applies these styles:

- `html` - `height: 100%; margin: 0`
- `body` - `height: 100%; margin: 0`
- `container` - `height: 100%; overflow: hidden` (height only if container is not body)

These styles are reverted when you call `drawer.destroy()`.

If you set `autoSetup: false`, you must ensure these styles yourself:

```css
html, body {
  height: 100%;
  margin: 0;
}

#my-container {
  height: 100%;
  overflow: hidden;
}
```

Without these, the drawer may collapse to zero height or fail to push content correctly.

## Responsive Behavior

The component adapts to touch devices automatically:

- **`behave: 'auto'`** resolves to `push` on desktop and `overlay` on touch
- **`dragHandle: 'auto'`** shows the round drag button on touch devices only
- **Toggle button** scales from 32px on desktop to 12vmin on touch (`pointer: coarse`)
- **Close button** scales to 10vmin on touch devices
- **Touch dragging** is fully supported on the splitter and drag handle

## Example

See `example/index.html` for a full working demo. Serve the project directory:

```bash
npx serve .
```

Then open `http://localhost:3000/example/` in your browser.

## License

MIT
