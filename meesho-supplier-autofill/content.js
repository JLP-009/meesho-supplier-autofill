const ALLOWED_ORIGIN = "https://supplier.meesho.com",
  CATALOG_PAGE_PATTERN =
    /\/panel\/v3\/new\/cataloging\/[^\/]+\/catalogs\/single\/(add|edit)/;
function isValidDomain() {
  return window.location.origin === ALLOWED_ORIGIN;
}
function isCatalogPage() {
  return CATALOG_PAGE_PATTERN.test(window.location.pathname);
}
isValidDomain() && isCatalogPage();
let highlightOverlay = null,
  stopCaptureButton = null,
  stopAutofillButton = null,
  isCaptureMode = !1,
  isAutofilling = !1,
  shouldStopAutofill = !1,
  currentProfileId = null;
function initializeUI() {
  isValidDomain() &&
    ((highlightOverlay = createOverlay()),
    (stopCaptureButton = createStopCaptureButton()),
    (stopAutofillButton = createStopAutofillButton()));
}
function parseAndQuerySelector(e) {
  if (!e) return null;
  const t = e.split("||"),
    o = t[0],
    n = t.length > 1 ? parseInt(t[1], 10) : 0,
    i = document.querySelectorAll(o);
  return 0 === i.length ? null : i[n] || null;
}
async function findFieldBySelector(e) {
  if (!e) return null;
  if (e.startsWith("SIZE:")) {
    const t = e.split("::");
    if (t.length < 2) return null;
    const o = t[0].replace("SIZE:", ""),
      i = t[1];
    const findInRows = () => {
      const rows = document.querySelectorAll(".css-1hw3sau, tr, [class*='row']");
      for (const row of rows) {
        const labels = Array.from(row.querySelectorAll("p, span, div, h6, .css-twqx64"));
        for (const lbl of labels) {
          const txt = lbl.innerText.trim();
          // Flexible match: "L" matches "L", "L (Large)", "Size: L", or just contains "L"
          if (txt === o || txt === `Size: ${o}` || (txt.length < 10 && txt.includes(o))) {
            const target = row.querySelector(i);
            if (target) return target;
          }
        }
      }
      return null;
    };
    let found = findInRows();
    if (!found) {
      await new Promise(r => setTimeout(r, 500));
      found = findInRows();
    }
    if (found) return found;
    // For SIZE fields, DO NOT fallback to global search as it hits Row 1
    return null;
  }
  return parseAndQuerySelector(e) || await waitForElement(e);
}
function waitForElement(e, t = 300) {
  return new Promise((o) => {
    const n = () => parseAndQuerySelector(e),
      i = n();
    if (i) return o(i);
    const r = new MutationObserver((e) => {
      const t = n();
      t && (r.disconnect(), o(t));
    });
    r.observe(document.body, { childList: !0, subtree: !0 }),
      setTimeout(() => {
        r.disconnect(), o(null);
      }, t);
  });
}
function waitForTextElement(e, t = 2500) {
  return new Promise((o) => {
    const n = e.toLowerCase().trim(),
      i = () => {
        const e = document.querySelectorAll('li, div[role="option"], p, span');
        for (const t of e) {
          if (null === t.offsetParent) continue;
          const e = t.innerText ? t.innerText.toLowerCase().trim() : "";
          if (e === n) return t;
          if (e.includes(n)) return t;
        }
        return null;
      },
      r = i();
    if (r) return o(r);
    const s = new MutationObserver(() => {
      const e = i();
      e && (s.disconnect(), o(e));
    });
    s.observe(document.body, { childList: !0, subtree: !0 }),
      setTimeout(() => {
        s.disconnect(), o(null);
      }, t);
  });
}
function setNativeValue(e, t) {
  const o = Object.getOwnPropertyDescriptor(e, "value")?.set,
    n = Object.getPrototypeOf(e),
    i = Object.getOwnPropertyDescriptor(n, "value")?.set;
  (o && o !== i) || i ? i.call(e, t) : (e.value = t);
}
function createOverlay() {
  const e = document.createElement("div");
  return (
    (e.style.position = "absolute"),
    (e.style.backgroundColor = "rgba(106, 27, 154, 0.3)"),
    (e.style.border = "2px solid #6a1b9a"),
    (e.style.pointerEvents = "none"),
    (e.style.zIndex = "999999"),
    (e.style.display = "none"),
    (e.style.transition = "all 0.1s ease"),
    document.body.appendChild(e),
    e
  );
}
function showToast(e, t = !1) {
  const o = document.createElement("div");
  (o.innerText = e),
    (o.style.cssText = `\n    position: fixed;\n    bottom: 30px;\n    right: 30px;\n    background: ${t ? "rgba(255, 30, 86, 0.9)" : "rgba(106, 27, 154, 0.9)"};\n    backdrop-filter: blur(10px);\n    color: #fff;\n    padding: 14px 24px;\n    font-family: 'Outfit', sans-serif, system-ui;\n    font-size: 15px;\n    font-weight: 600;\n    border: 1px solid rgba(255, 255, 255, 0.2);\n    border-radius: 12px;\n    z-index: 1000000;\n    box-shadow: 0 8px 32px rgba(0,0,0,0.3);\n    opacity: 0;\n    transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);\n    transform: translateY(20px);\n    letter-spacing: 0.5px;\n  `),
    document.body.appendChild(o),
    requestAnimationFrame(() => {
      (o.style.opacity = "1"), (o.style.transform = "translateY(0)");
    }),
    setTimeout(() => {
      (o.style.opacity = "0"), (o.style.transform = "translateY(-10px)"), setTimeout(() => o.remove(), 400);
    }, 3e3);
}
function showFillEffect(e) {
  if (!e) return;
  e.scrollIntoView({ behavior: "instant", block: "center" });
  const rect = e.getBoundingClientRect();
  
  const box = document.createElement("div");
  box.style.cssText = `
    position: absolute;
    left: ${rect.left + window.scrollX}px;
    top: ${rect.top + window.scrollY}px;
    width: ${rect.width}px;
    height: ${rect.height}px;
    border: 3px solid #00ff66;
    box-shadow: 0 0 15px rgba(0, 255, 102, 0.6), inset 0 0 8px rgba(0, 255, 102, 0.2);
    border-radius: 4px;
    z-index: 999999;
    pointer-events: none;
    transition: all 0.3s ease;
  `;
  document.body.appendChild(box);

  const i = document.createElement("div");
  i.innerText = "FILLING...";
  i.style.cssText = `
    position: absolute;
    left: ${rect.left + window.scrollX}px;
    top: ${rect.top + window.scrollY - 28}px;
    background: rgba(0, 255, 102, 0.9);
    backdrop-filter: blur(4px);
    color: #000;
    padding: 4px 10px;
    border-radius: 6px;
    font-family: 'Outfit', sans-serif;
    font-size: 11px;
    font-weight: 800;
    border: 1px solid #00ff66;
    z-index: 1000000;
    animation: premiumFloat 1s ease-out forwards;
    pointer-events: none;
    letter-spacing: 1px;
  `;
  document.body.appendChild(i);

  setTimeout(() => {
    box.style.border = "2px solid #00e5ff";
    box.style.boxShadow = "0 0 15px rgba(0, 229, 255, 0.5)";
    i.innerText = "SYNCED";
    i.style.background = "rgba(106, 27, 154, 0.9)";
    i.style.color = "#00e5ff";
    i.style.border = "1px solid #00e5ff";
  }, 400);

  setTimeout(() => {
    box.remove();
    i.remove();
  }, 1000);
}
function showSkipEffect(e) {
  if (!e) return;
  const t = e.style.outline,
    o = e.style.boxShadow;
  (e.style.outline = "2px solid rgba(255, 255, 255, 0.3)"),
    (e.style.boxShadow = "0 0 10px rgba(255, 255, 255, 0.1)");
  const n = document.createElement("div");
  (n.innerText = "MATCHED"),
    (n.style.cssText = `\n    position: absolute;\n    left: ${e.getBoundingClientRect().left + window.scrollX}px;\n    top: ${e.getBoundingClientRect().top + window.scrollY - 28}px;\n    background: rgba(255, 255, 255, 0.1);\n    backdrop-filter: blur(4px);\n    color: #fff;\n    padding: 3px 10px;\n    border-radius: 6px;\n    font-family: 'Outfit', sans-serif;\n    font-size: 10px;\n    font-weight: 700;\n    border: 1px solid rgba(255, 255, 255, 0.2);\n    z-index: 1000000;\n    animation: premiumFloat 0.6s ease-out forwards;\n    pointer-events: none;\n    letter-spacing: 1px;\n  `),
    document.body.appendChild(n),
    setTimeout(() => {
      (e.style.outline = t), (e.style.boxShadow = o);
    }, 400),
    setTimeout(() => n.remove(), 600);
}
function showNotFoundEffect(e) {
  const t = document.createElement("div"),
    o = e.length > 30 ? "..." + e.slice(-27) : e;
  (t.innerHTML = `<span style="color:#00e5ff">\u2715</span> MISSING: ${o}`),
    (t.style.cssText =
      "\n    position: fixed;\n    top: 80px;\n    left: 50%;\n    transform: translateX(-50%);\n    background: rgba(30, 30, 30, 0.9);\n    backdrop-filter: blur(8px);\n    color: #00e5ff;\n    padding: 8px 18px;\n    border-radius: 10px;\n    font-family: 'Outfit', sans-serif;\n    font-size: 13px;\n    font-weight: 600;\n    border: 1px solid rgba(0, 229, 255, 0.3);\n    z-index: 1000000;\n    animation: premiumFade 1.2s ease-out forwards;\n    pointer-events: none;\n    white-space: nowrap;\n    max-width: 90vw;\n    overflow: hidden;\n    text-overflow: ellipsis;\n  "),
    document.body.appendChild(t),
    setTimeout(() => t.remove(), 1200);
}
function initVisualEffectStyles() {
  if (document.getElementById("seller-autofill-styles")) return;
  const e = document.createElement("style");
  (e.id = "seller-autofill-styles"),
    (e.textContent =
      "\n    @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;800&display=swap');\n    @keyframes premiumFloat {\n      0% { opacity: 0; transform: translateY(10px) scale(0.9); }\n      20% { opacity: 1; transform: translateY(0) scale(1); }\n      100% { opacity: 0; transform: translateY(-25px) scale(1.05); }\n    }\n    \n    @keyframes premiumFade {\n      0% { opacity: 0; transform: translateX(-50%) translateY(-10px); }\n      20% { opacity: 1; transform: translateX(-50%) translateY(0); }\n      80% { opacity: 1; }\n      100% { opacity: 0; transform: translateX(-50%) translateY(-5px); }\n    }\n    \n    @keyframes cyberPulse {\n      0% { border-color: rgba(0, 229, 255, 0.4); box-shadow: 0 0 10px rgba(0, 229, 255, 0.2); }\n      100% { border-color: rgba(106, 27, 154, 0.8); box-shadow: 0 0 25px rgba(106, 27, 154, 0.4); }\n    }\n  "),
    document.head.appendChild(e);
}
function hideOverlay() {
  highlightOverlay && (highlightOverlay.style.display = "none");
}
function createStopCaptureButton() {
  const e = document.createElement("button");
  return (
    (e.id = "seller-autofill-stop-btn"),
    (e.innerText = "END SCAN"),
    (e.style.cssText =
      "\n    position: fixed;\n    top: 30px;\n    right: 30px;\n    z-index: 1000001;\n    background: rgba(106, 27, 154, 0.9);\n    backdrop-filter: blur(10px);\n    color: white;\n    border: 1px solid rgba(255, 255, 255, 0.2);\n    padding: 12px 24px;\n    border-radius: 12px;\n    font-family: 'Outfit', sans-serif;\n    font-size: 14px;\n    font-weight: 700;\n    cursor: pointer;\n    box-shadow: 0 10px 30px rgba(0,0,0,0.3);\n    display: none;\n    text-transform: uppercase;\n    letter-spacing: 1.5px;\n    transition: all 0.3s ease;\n  "),
    e.addEventListener("mouseover", () => (e.style.backgroundColor = "rgba(106, 27, 154, 1)")),
    e.addEventListener("click", stopCaptureMode),
    document.body.appendChild(e),
    e
  );
}
function stopCaptureMode() {
  (isCaptureMode = !1),
    (currentProfileId = null),
    (document.body.style.cursor = "default"),
    hideOverlay(),
    stopCaptureButton && (stopCaptureButton.style.display = "none"),
    showToast("SCAN MODE: OFF");
}
function startCaptureMode(e) {
  (isCaptureMode = !0),
    (currentProfileId = e),
    (document.body.style.cursor = "crosshair"),
    stopCaptureButton && (stopCaptureButton.style.display = "block"),
    showToast("SCAN MODE: ACTIVE", !1);
}
function createStopAutofillButton() {
  const e = document.createElement("button");
  (e.id = "seller-autofill-stop-autofill-btn"),
    (e.innerText = "ABORT SYNC"),
    (e.style.cssText =
      "\n    position: fixed;\n    bottom: 40px;\n    left: 50%;\n    transform: translateX(-50%);\n    z-index: 1000001;\n    background: rgba(255, 30, 86, 0.95);\n    backdrop-filter: blur(12px);\n    color: white;\n    border: 1px solid rgba(255, 255, 255, 0.3);\n    padding: 14px 32px;\n    border-radius: 100px;\n    font-family: 'Outfit', sans-serif;\n    font-size: 15px;\n    font-weight: 800;\n    cursor: pointer;\n    box-shadow: 0 10px 40px rgba(255, 30, 86, 0.4), inset 0 1px 0 rgba(255,255,255,0.2);\n    display: none;\n    text-transform: uppercase;\n    letter-spacing: 2px;\n    animation: cyberPulse 1.5s infinite alternate;\n    transition: all 0.3s ease;\n  ");
  e.addEventListener("mouseover", () => {
    e.style.transform = "translateX(-50%) scale(1.05)";
    e.style.backgroundColor = "rgba(255, 30, 86, 1)";
  });
  e.addEventListener("mouseout", () => {
    e.style.transform = "translateX(-50%) scale(1)";
    e.style.backgroundColor = "rgba(255, 30, 86, 0.95)";
  });
  return (
    e.addEventListener("click", () => {
      (shouldStopAutofill = !0), showToast("ABORTING...", !0);
    }),
    document.body.appendChild(e),
    e
  );
}
function showStopAutofillButton() {
  stopAutofillButton && (stopAutofillButton.style.display = "block");
}
function hideStopAutofillButton() {
  stopAutofillButton && (stopAutofillButton.style.display = "none");
}
function isDropdown(e) {
  if ("SELECT" === e.tagName) return !1;
  if (e.readOnly) return !0;
  const t = e.getAttribute("role"),
    o = e.getAttribute("aria-haspopup"),
    n = e.getAttribute("aria-autocomplete");
  return "combobox" === t || "listbox" === o || "list" === n || "both" === n;
}
function waitForDropdownPopup(e = 3e3) {
  return new Promise((t) => {
    const o = [
        ".MuiPopover-paper",
        ".MuiMenu-paper",
        ".MuiPopper-root",
        'div[role="presentation"] .MuiPaper-root',
        'div[role="listbox"]',
        'ul[role="listbox"]',
      ],
      n = () => {
        for (const e of o) {
          const t = document.querySelector(e);
          if (t && null !== t.offsetParent && t.offsetWidth > 0) return t;
        }
        return null;
      },
      i = n();
    if (i) return t(i);
    const r = new MutationObserver(() => {
      const e = n();
      e && (r.disconnect(), t(e));
    });
    r.observe(document.body, { childList: !0, subtree: !0 }),
      setTimeout(() => {
        r.disconnect(), t(null);
      }, e);
  });
}
function waitForDropdownOptions(e = 2e3) {
  return new Promise((t) => {
    const o = [
        ".MuiMenuItem-root",
        ".MuiPopper-root li",
        'div[role="presentation"] li',
        ".MuiPaper-root li",
        ".MuiMenu-list li",
        'li[role="option"]',
      ],
      n = () => {
        for (const e of o) {
          const t = document.querySelectorAll(e);
          for (const e of t)
            if (
              null !== e.offsetParent &&
              e.offsetWidth > 0 &&
              e.offsetHeight > 0 &&
              !e.querySelector("input")
            )
              return e;
        }
        return null;
      },
      i = n();
    if (i) return t(i);
    const r = new MutationObserver(() => {
      const e = n();
      e && (r.disconnect(), t(e));
    });
    r.observe(document.body, { childList: !0, subtree: !0, characterData: !0 }),
      setTimeout(() => {
        r.disconnect(), t(null);
      }, e);
  });
}
async function fillField(e, t) {
  if (
    (e.scrollIntoView({ behavior: "instant", block: "center" }),
    await new Promise((e) => setTimeout(e, 50)),
    "SELECT" === e.tagName)
  )
    return (
      (e.value = t), void e.dispatchEvent(new Event("change", { bubbles: !0 }))
    );
  if (e.type === "checkbox" || e.type === "radio") {
    const isChecked = t === "CHECKED";
    if (e.checked !== isChecked) {
      e.click();
      e.checked = isChecked;
      e.dispatchEvent(new Event("change", { bubbles: !0 }));
      e.dispatchEvent(new Event("input", { bubbles: !0 }));
    }
    return;
  }
  if ("INPUT" === e.tagName && isDropdown(e)) {
    const o = t
      .split(",")
      .map((e) => e.trim())
      .filter((e) => e);
    for (const t of o) {
      if (
        (e.focus(),
        e.click(),
        e.dispatchEvent(
          new MouseEvent("mousedown", {
            bubbles: !0,
            cancelable: !0,
            view: window,
          }),
        ),
        e.dispatchEvent(
          new MouseEvent("mouseup", {
            bubbles: !0,
            cancelable: !0,
            view: window,
          }),
        ),
        !(await waitForDropdownPopup(3e3)))
      ) {
        showToast(`Error: Dropdown didn't open for "${t}"`, !0);
        continue;
      }
      await new Promise((e) => setTimeout(e, 50));
      const o = document.querySelector(
        '.MuiPopover-paper input[placeholder="Search"], .MuiMenu-paper input[placeholder="Search"], .MuiPopper-root input[placeholder="Search"], div[role="presentation"] input[placeholder="Search"]',
      );
      o &&
        (o.focus(),
        setNativeValue(o, t),
        o.dispatchEvent(new Event("input", { bubbles: !0 })),
        o.dispatchEvent(new Event("change", { bubbles: !0 })),
        await waitForDropdownOptions(2e3),
        await new Promise((e) => setTimeout(e, 100)));
      let n = null,
        i = null;
      const r = [
        ".MuiMenuItem-root",
        ".MuiPopper-root li",
        'div[role="presentation"] li',
        ".MuiPaper-root li",
        ".MuiMenu-list li",
      ];
      for (const e of r) {
        const o = document.querySelectorAll(e);
        for (const e of o)
          if (
            null !== e.offsetParent &&
            e.offsetWidth > 0 &&
            e.offsetHeight > 0
          ) {
            if (e.querySelector("input")) continue;
            if (
              (i || (i = e),
              (e.innerText ? e.innerText.trim() : "") === t.trim())
            ) {
              n = e;
              break;
            }
          }
        if (n) break;
      }
      const s = n || i;
      if (s)
        s.scrollIntoView({ behavior: "instant", block: "center" }),
          s.click(),
          await new Promise((e) => setTimeout(e, 100));
      else {
        const e = await waitForTextElement(t, 2e3);
        e
          ? (e.scrollIntoView({ behavior: "instant", block: "center" }),
            e.click(),
            await new Promise((e) => setTimeout(e, 100)))
          : showToast(`Error: Option "${t}" not found`, !0);
      }
    }
    return (
      document.body.click(), void (await new Promise((e) => setTimeout(e, 50)))
    );
  }
  return e.readOnly || e.disabled
    ? void 0
    : (e.focus(),
      e.dispatchEvent(new KeyboardEvent("keydown", { bubbles: !0, key: "Enter" })),
      setNativeValue(e, t),
      e.dispatchEvent(new Event("input", { bubbles: !0 })),
      e.dispatchEvent(new Event("change", { bubbles: !0 })),
      e.dispatchEvent(new KeyboardEvent("keyup", { bubbles: !0, key: "Enter" })),
      void e.blur());
}
function waitForTextElement(e, t = 2500) {
  return new Promise((o) => {
    const n = e.toLowerCase().trim(),
      i = () => {
        const e = document.querySelectorAll(
          'li, div[role="option"], p, span, div.MuiMenuItem-root',
        );
        for (const t of e) {
          if (null === t.offsetParent) continue;
          const e = t.innerText ? t.innerText.toLowerCase().trim() : "";
          if (e === n || e.includes(n))
            return t.closest('li, div[role="option"]') || t;
        }
        return null;
      },
      r = i();
    if (r) return o(r);
    const s = new MutationObserver(() => {
      const e = i();
      e && (s.disconnect(), o(e));
    });
    s.observe(document.body, { childList: !0, subtree: !0 }),
      setTimeout(() => {
        s.disconnect(), o(null);
      }, t);
  });
}
async function autofillProfile(e) {
  if (!e || !e.fields) return;
  if (isAutofilling) return void showToast("Autofill already running!", !0);
  (isAutofilling = !0), (shouldStopAutofill = !1), showStopAutofillButton();
  let t = !1;
  try {
    const e = Array.from(document.querySelectorAll("p, span, div")).find(
      (e) =>
        e.innerText && "Copy price details to all sizes" === e.innerText.trim(),
    );
    if (e) {
      const o = e.closest(".MuiBox-root") || e.parentElement;
      if (o) {
        const e = o.querySelector('input[type="checkbox"]');
        e && e.checked && (t = !0);
      }
    }
  } catch (e) {}
  const o = [
      "meesho_price",
      "only_wrong_return_price",
      "product_mrp",
      "inventory",
      "supplier_gst_percent",
      "hsn_code",
      "product_weight_in_gms",
      "supplier_product_id",
      "product_name",
      "color",
    ],
    n = new Set();
  let i = 0,
    r = 0;
  for (const s of e.fields) {
    if (shouldStopAutofill) {
      showToast(`STOPPED! Filled: ${i}, Skipped: ${r}`);
      break;
    }
    const e = s.selector,
      l = s.value;
    let a = null;
    const u = e.match(/id=["']([^"']+)["']/) || e.match(/#([a-zA-Z0-9_-]+)/);
    u && (a = u[1]);
    let c = null;
    if (a && o.includes(a)) {
      if (n.has(a) && !e.startsWith("SIZE:")) {
        r++;
        continue;
      }
      c = await findFieldBySelector(e);
      if (c && !e.startsWith("SIZE:")) n.add(a);
    } else {
      c = await findFieldBySelector(e);
    }
    if (c) {
      const e = c.value ? c.value.trim() : "";
      if (e === l.trim()) {
        showSkipEffect(c), r++, await new Promise((e) => setTimeout(e, 50));
        continue;
      }
      try {
        showFillEffect(c); // Highlight first
        await fillField(c, l);
        i++;
        const delay = e.startsWith("SIZE:") ? 250 : 100;
        await new Promise((e) => setTimeout(e, delay));
      } catch (e) {}
    } else showNotFoundEffect(e), r++;
  }
  shouldStopAutofill || showToast(`Done! Filled: ${i}, Skipped: ${r}`),
    (isAutofilling = !1),
    (shouldStopAutofill = !1),
    hideStopAutofillButton();
}
isValidDomain() && initVisualEffectStyles(),
  chrome.runtime.onMessage.addListener((e, t, o) => {
    if ("PING" === e.action) return o({ ready: !0 }), !0;
    if ("START_CAPTURE" === e.action) return startCaptureMode(e.profileId), o({ success: !0 }), !0;
    if ("AUTOFILL" === e.action) return stopCaptureMode(), autofillProfile(e.data), o({ success: !0 }), !0;
    if ("SMART_SCAN" === e.action) {
      handleSmartScan(e.profileId)
        .then((e) => o(e))
        .catch((e) => o({ success: !1, error: e.message }));
      return !0;
    }
  });

  async function handleSmartScan(e) {
    const t = document.querySelectorAll("input, select, textarea"),
      o = [];
    for (const n of t) {
      if (
        null === n.offsetParent ||
        n.disabled ||
        "hidden" === n.type
      )
        continue;

      let value = "";
      if (n.type === "checkbox" || n.type === "radio") {
        value = n.checked ? "CHECKED" : "UNCHECKED";
      } else {
        value = n.value ? n.value.trim() : "";
      }

      // If it has no value and isn't a checkbox, skip it unless it's a known interactive field
      if (!value && !n.id && !n.name && !n.placeholder) continue;

      const i = "function" == typeof getStableSelector ? getStableSelector(n) : null;
      if (i) {
        o.push({
          selector: i,
          type: n.type || n.tagName.toLowerCase(),
          value: value,
        });
      }
    }
    if (0 === o.length) return { success: !1, count: 0 };
    
    const result = await new Promise((t) => {
      chrome.runtime.sendMessage(
        { action: "SAVE_FIELDS_BULK", payload: { profileId: e, fields: o } },
        (e) => t(e),
      );
    });
    
    return result && result.success 
      ? { success: !0, count: result.count } 
      : { success: !1, count: 0 };
  }
  document.addEventListener("keydown", (e) => {
    "Escape" === e.key && isCaptureMode && stopCaptureMode();
  }),
  document.addEventListener("mouseover", (e) => {
    if (!isCaptureMode) return;
    const t = e.target;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) {
      const e = t.getBoundingClientRect();
      highlightOverlay &&
        ((highlightOverlay.style.width = e.width + "px"),
        (highlightOverlay.style.height = e.height + "px"),
        (highlightOverlay.style.top = window.scrollY + e.top + "px"),
        (highlightOverlay.style.left = window.scrollX + e.left + "px"),
        (highlightOverlay.style.display = "block"));
    } else hideOverlay();
  }),
  document.addEventListener(
    "click",
    async (e) => {
      if (!isCaptureMode) return;
      const t = e.target;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) {
        e.preventDefault(), e.stopPropagation();
        const o =
          "function" == typeof getStableSelector ? getStableSelector(t) : null;
        if (!o) return void showToast("Error: Selector util not loaded", !0);
        const n = t.value,
          i = prompt(`Save field: ${o}\nValue:`, n);
        null !== i &&
          chrome.runtime.sendMessage(
            {
              action: "SAVE_FIELD",
              payload: {
                profileId: currentProfileId,
                field: {
                  selector: o,
                  type: t.type || t.tagName.toLowerCase(),
                  value: i,
                },
              },
            },
            (e) => {
              showToast(e && e.success ? "Field Saved!" : "Error Saving");
            },
          );
      }
    },
    !0,
  ),
  initializeUI();
