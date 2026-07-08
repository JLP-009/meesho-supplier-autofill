# Meesho Supplier Autofill

> Chrome extension (Manifest V3) that automates catalog form filling on the Meesho Supplier Panel.  
> Capture field profiles once, replay in one click — handles React-controlled inputs, MUI portaled dropdowns, size-row fields, and bulk smart scan.

![Chrome MV3](https://img.shields.io/badge/Chrome-MV3-4285F4?logo=googlechrome&logoColor=white)
![Version](https://img.shields.io/badge/version-1.1-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)
![Domain](https://img.shields.io/badge/target-supplier.meesho.com-FF6161)

---

## Screenshots

| Extension Popup | Autofill Running |
|:-:|:-:|
| ![Popup](screenshots/popup.png) | ![Autofill in action](screenshots/autofill-demo.png) |

> **To take these screenshots:** Load the extension → open popup → screenshot it. Then open a catalog add/edit page, run autofill, and screenshot the green FILLING... badges appearing on fields.

---

## Features

- **Multi-profile system** — Create named profiles per catalog type; each stores an arbitrary field → value map
- **Training mode** — Crosshair cursor lets you click-capture any visible field on the page
- **One-click Smart Scan** — Bulk captures all visible form inputs in a single pass (no manual clicking)
- **Autofill engine** — Replays profiles with per-field visual feedback; ABORT SYNC stops mid-run
- **MUI Dropdown support** — Handles Meesho's Material UI `Autocomplete`/`Select` portaled popups
- **Size-row targeting** — Resolves S/M/L/XL fields by row context, not fragile `nth-child` indexing
- **React synthetic event bypass** — Properly triggers React fiber state updates on controlled inputs
- **Export / Import** — Transfer profiles as JSON across machines or seller accounts

---

## How to Install

### Step 1 — Download the Extension

**Option A — Clone**
```bash
git clone https://github.com/YOUR_USERNAME/meesho-supplier-autofill.git
```

**Option B — Download ZIP**  
Click the green **Code** button on this page → **Download ZIP** → extract the folder.

---

### Step 2 — Open Chrome Extensions

Open a new tab and go to:
```
chrome://extensions/
```

![Chrome Extensions Page](screenshots/chrome-extensions.png)

---

### Step 3 — Enable Developer Mode

Toggle **Developer mode** on (top-right corner of the extensions page).

![Developer Mode Toggle](screenshots/developer-mode.png)

---

### Step 4 — Load the Extension

1. Click **Load unpacked**
2. Navigate to and select the `meesho-supplier-autofill` folder
3. The **Seller Autofill** card appears in your extensions list

![Load Unpacked](screenshots/load-unpacked.png)

---

### Step 5 — Pin to Toolbar

Click the puzzle icon 🧩 in Chrome's toolbar → find **Seller Autofill** → click the pin icon.

The extension icon will now always be visible in your toolbar.

---

## Usage

### 1. Create a Profile

1. Click the extension icon in toolbar
2. Click **+ NEW** → type a profile name (e.g., `Saree Cover - Standard`)
3. Profile appears in the dropdown — select it

---

### 2. Capture Fields — Two Methods

#### Method A: One-Click Smart Scan *(recommended)*

Best for new setups. Captures all visible fields in one shot.

1. Go to `supplier.meesho.com` → open any catalog **Add** or **Edit** page
2. **Fill the form manually** with the values you want to save
3. Open the extension popup → select your profile
4. Click **✨ ONE-CLICK SMART SCAN**
5. You'll see: `SMART SCAN COMPLETE! SAVED N FIELDS`

#### Method B: Training Mode *(field-by-field)*

Use when you need precise control over which fields to capture.

1. Go to a catalog add/edit page and fill it manually
2. Open popup → select profile → click **🎯 START TRAINING**
3. Your cursor becomes a crosshair
4. Click any input/dropdown to capture it — a prompt appears to confirm/edit the value
5. Press **ESC** or click **END SCAN** when done

---

### 3. Run Autofill

1. Open a new catalog add/edit page (blank form)
2. Open the popup → select the profile you captured
3. Click **⚡ RUN AUTOFILL**
4. Watch fields fill automatically:
   - Green **FILLING...** badge = field is being written
   - Cyan **SYNCED** badge = written successfully
   - White **MATCHED** badge = value already correct, skipped
   - **✕ MISSING** notification = field selector not found on this page
5. Click **ABORT SYNC** (bottom-center) to stop mid-run

---

### 4. Export / Import Profiles

Useful for sharing profiles across machines or multiple seller accounts:

- **📥 EXPORT** — downloads all profiles as `seller-autofill-export.json`
- **📤 IMPORT** — merges a previously exported JSON file into current profiles

---

## Architecture

```
┌─────────────────┐    chrome.runtime.sendMessage    ┌──────────────────────┐
│   popup.js      │ ─────────────────────────────► │   content.js         │
│  (popup UI)     │ ◄───────────────────────────── │   (page context)     │
└────────┬────────┘                                  └──────────┬───────────┘
         │                                                       │
         │  chrome.storage.local                          DOM manipulation
         │                                               selector-utils.js
         ▼                                                       │
┌─────────────────┐    chrome.runtime.sendMessage    ┌──────────▼───────────┐
│  background.js  │ ◄────────────────────────────── │  SAVE_FIELD /        │
│  (service       │ ─────────────────────────────►  │  SAVE_FIELDS_BULK    │
│   worker)       │                                  └──────────────────────┘
└─────────────────┘
```

### File Structure

```
meesho-supplier-autofill/
├── manifest.json          # MV3 manifest — targets supplier.meesho.com only
├── content.js             # Core engine: autofill, capture mode, visual effects
├── selector-utils.js      # Stable selector generation + size-row detection
├── background.js          # Service worker: profile CRUD in chrome.storage.local
├── popup.html             # Extension popup shell
├── popup.js               # Popup controller: profiles, actions, import/export
├── styles.css             # Popup UI styles
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## Technical Deep-Dive

### React Synthetic Event Bypass

Meesho's panel is a React app using controlled inputs. Setting `input.value = 'x'` directly updates the DOM but React's internal fiber still holds the old value — the component re-renders and wipes your change.

Dispatching a plain `new Event('input')` also fails because React intercepts it via its synthetic event system and reads the value from its own internal fiber descriptor, not the raw DOM property.

The fix: write through `HTMLInputElement.prototype`'s native `value` setter — the one React itself wraps — then fire the event:

```js
function setNativeValue(element, value) {
  const nativeSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype, 'value'
  )?.set;
  nativeSetter.call(element, value);
  element.dispatchEvent(new Event('input', { bubbles: true }));
}
```

This triggers React's internal `onChange` handler correctly, updating component state.

---

### MUI Dropdown Handling

Meesho uses Material UI `Autocomplete` / `Select` components. Their options render into a **portal** (`MuiPopover-paper` → `MuiMenu-list`) — a detached DOM subtree entirely outside the input element. Standard `<select>` option-setting doesn't work here.

The autofill flow for a dropdown value:

1. `focus()` + `click()` + `mousedown/mouseup` events → triggers the popup to mount
2. `MutationObserver` waits for `.MuiPopover-paper` or `.MuiPopper-root` to appear
3. If a search `<input placeholder="Search">` exists inside the popup, type the target value using `setNativeValue` to filter options
4. Another `MutationObserver` waits for `li` items to render
5. Find the `li` whose `innerText` matches the target value; click it
6. Fall back to `waitForTextElement()` if exact match fails

---

### Stable Selector Generation

MUI auto-generates IDs like `mui-12345` and numeric IDs that change on every render. The selector strategy in `selector-utils.js`:

| Priority | Strategy | Skipped when |
|---|---|---|
| 1 | `id` attribute | Matches `/^\d{4,}$/` or `/^mui-\d+/` |
| 2 | `name` attribute | — |
| 3 | `placeholder` attribute | — |
| 4 | `data-testid` / `data-cy` | — |
| 5 | Non-Emotion class names | All classes start with `css-*` |
| 6 | DOM path (`parent > tag:nth-child(n)`) | — |

**Size-row prefix** — For fields inside a size row (S/M/L/XL), the selector is prefixed: `SIZE:L::input[id="meesho_price"]`. On replay, lookup searches by row label text first, ignoring global position — this prevents XL's price field from being filled into S's price field.

**Index disambiguation** — When a selector still resolves to multiple elements, the position index is appended as `selector||2` and resolved via `querySelectorAll()[index]`.

---

## Permissions

| Permission | Why it's needed |
|---|---|
| `storage` | Save/load profiles in `chrome.storage.local` |
| `activeTab` | Read current tab URL to validate it's on a catalog page before running |
| `scripting` | Re-inject content script if navigated away and back without full page reload |
| `host_permissions: supplier.meesho.com` | Restricts all extension activity to Meesho's supplier domain only — nothing else |

---

## Compatibility

- Chrome 112+ (Manifest V3 required)
- Targets route: `/panel/v3/new/cataloging/*/catalogs/single/(add|edit)`

---

## License

MIT — use freely, modify, redistribute.
