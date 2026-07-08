document.addEventListener("DOMContentLoaded", async () => {
  const profileSelect = document.getElementById("profileSelect");
  const btnNewProfile = document.getElementById("btnNewProfile");
  const btnEditProfile = document.getElementById("btnEditProfile");
  const btnDeleteProfile = document.getElementById("btnDeleteProfile");
  const btnCapture = document.getElementById("btnCapture");
  const btnSmartScan = document.getElementById("btnSmartScan");
  const btnAutofill = document.getElementById("btnAutofill");
  const btnExport = document.getElementById("btnExport");
  const btnImport = document.getElementById("btnImport");
  const importFile = document.getElementById("importFile");
  const statusMessage = document.getElementById("statusMessage");
  const tierBadge = document.getElementById("tierBadge");

  const CATALOG_PATTERN = /\/panel\/v3\/new\/cataloging\/[^\/]+\/catalogs\/single\/(add|edit)/;
  let profiles = {};

  // Hide settings panel and usage banner — not needed anymore

  // Always show Smart Scan
  if (btnSmartScan) btnSmartScan.style.display = "flex";

  // Update badge to show FREE (unlocked)
  if (tierBadge) {
    tierBadge.textContent = "UNLIMITED";
    tierBadge.className = "badge pro";
  }

  async function initSystem() {
    const data = await chrome.storage.local.get(["profiles"]);
    profiles = data.profiles || {};
    loadProfiles();
  }

  async function loadProfiles() {
    const data = await chrome.storage.local.get(["lastSelectedProfileId"]);
    profileSelect.innerHTML = '<option value="" disabled selected>-- Select Profile --</option>';

    Object.keys(profiles).forEach((id) => {
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = profiles[id].name;
      profileSelect.appendChild(opt);
    });

    if (data.lastSelectedProfileId && profiles[data.lastSelectedProfileId]) {
      profileSelect.value = data.lastSelectedProfileId;
    } else if (Object.keys(profiles).length > 0) {
      profileSelect.selectedIndex = 1;
    }
  }

  function showToast(text, type = "success") {
    statusMessage.textContent = text;
    statusMessage.className = `status-toast ${type}`;
    statusMessage.style.display = "flex";
    setTimeout(() => { statusMessage.style.display = "none"; }, 3000);
  }

  // --- PROFILE ACTIONS ---
  btnNewProfile.addEventListener("click", async () => {
    const name = prompt("PROFILE NAME:");
    if (!name) return;
    const id = "profile_" + Date.now();
    profiles[id] = { name, fields: [] };
    await chrome.storage.local.set({ profiles });
    await loadProfiles();
    profileSelect.value = id;
    showToast(`CREATED: ${name}`);
  });

  btnEditProfile.addEventListener("click", async () => {
    const id = profileSelect.value;
    if (!id) return showToast("SELECT PROFILE!", "error");
    const newName = prompt("NEW NAME:", profiles[id].name);
    if (!newName) return;
    profiles[id].name = newName;
    await chrome.storage.local.set({ profiles });
    await loadProfiles();
    profileSelect.value = id;
    showToast(`RENAMED TO: ${newName}`);
  });

  btnDeleteProfile.addEventListener("click", async () => {
    const id = profileSelect.value;
    if (!id || !confirm("DELETE THIS PROFILE?")) return;
    delete profiles[id];
    await chrome.storage.local.set({ profiles });
    await loadProfiles();
    showToast("PROFILE DELETED");
  });

  // --- CAPTURE ---
  btnCapture.addEventListener("click", async () => {
    const id = profileSelect.value;
    if (!id) return showToast("SELECT PROFILE FIRST!", "error");

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url.includes("supplier.meesho.com")) return showToast("GO TO SUPPLIER PANEL!", "error");
    if (!CATALOG_PATTERN.test(new URL(tab.url).pathname)) return showToast("GO TO CATALOG PAGE!", "error");

    showToast("INITIALIZING ENGINE...");
    const result = await ensureContentScript(tab.id);
    if (!result.ready) return showToast("REFRESH THE PAGE!", "error");

    try {
      await chrome.tabs.sendMessage(tab.id, { action: "START_CAPTURE", profileId: id });
      window.close();
    } catch (e) {
      showToast("CONNECTION ERROR!", "error");
    }
  });

  // --- AUTOFILL ---
  btnAutofill.addEventListener("click", async () => {
    const id = profileSelect.value;
    if (!id) return showToast("SELECT PROFILE!", "error");
    if (!profiles[id].fields.length) return showToast("NO DATA IN PROFILE!", "error");

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url.includes("supplier.meesho.com")) return showToast("GO TO SUPPLIER PANEL!", "error");

    showToast("INITIALIZING...");
    const result = await ensureContentScript(tab.id);
    if (!result.ready) return showToast("REFRESH THE PAGE!", "error");

    try {
      await chrome.tabs.sendMessage(tab.id, { action: "AUTOFILL", data: profiles[id] });
      showToast("AUTOFILL STARTED!");
    } catch (e) {
      showToast("ERROR! TRY AGAIN", "error");
    }
  });

  // --- SMART SCAN ---
  btnSmartScan.addEventListener("click", async () => {
    const id = profileSelect.value;
    if (!id) return showToast("SELECT PROFILE FIRST!", "error");

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url.includes("supplier.meesho.com")) return showToast("GO TO MEESHO!", "error");
    if (!CATALOG_PATTERN.test(new URL(tab.url).pathname)) return showToast("GO TO CATALOG PAGE!", "error");

    showToast("RUNNING SMART SCAN...");
    const result = await ensureContentScript(tab.id);
    if (!result.ready) return showToast("REFRESH THE PAGE!", "error");

    try {
      let response = null;
      let retries = 3;
      while (retries > 0) {
        try {
          response = await chrome.tabs.sendMessage(tab.id, {
            action: "SMART_SCAN",
            profileId: id
          });
          break;
        } catch (e) {
          retries--;
          if (retries === 0) throw e;
          await new Promise(r => setTimeout(r, 500));
        }
      }

      if (response && response.success) {
        showToast(`SMART SCAN COMPLETE! SAVED ${response.count} FIELDS.`, "success");
        setTimeout(initSystem, 1000);
      } else {
        showToast(response?.error || "SMART SCAN FAILED!", "error");
      }
    } catch (e) {
      showToast(`ERROR: ${e.message}`, "error");
    }
  });

  // --- EXPORT / IMPORT ---
  btnExport.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(profiles, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `seller-autofill-export.json`;
    a.click();
  });

  btnImport.addEventListener("click", () => importFile.click());
  importFile.addEventListener("change", (e) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const imported = JSON.parse(e.target.result);
        profiles = { ...profiles, ...imported };
        await chrome.storage.local.set({ profiles });
        await loadProfiles();
        showToast("IMPORT SUCCESSFUL!");
      } catch {
        showToast("INVALID FILE!", "error");
      }
    };
    reader.readAsText(e.target.files[0]);
  });

  profileSelect.addEventListener("change", () =>
    chrome.storage.local.set({ lastSelectedProfileId: profileSelect.value })
  );

  // --- HELPERS ---
  async function ensureContentScript(tabId) {
    try {
      const response = await chrome.tabs.sendMessage(tabId, { action: "PING" });
      if (response && response.ready) return { ready: true };
    } catch (e) {}
    try {
      await chrome.scripting.executeScript({ target: { tabId }, files: ["selector-utils.js", "content.js"] });
      await new Promise(r => setTimeout(r, 200));
      return { ready: true };
    } catch (e) {
      return { ready: false };
    }
  }

  initSystem();
});
