async function handleSaveField(e) {
  try {
    const { profileId: r, field: t } = e;
    if (!r || !t) return !1;
    let s = (await chrome.storage.local.get(["profiles"])).profiles || {};
    if (!s[r]) return !1;
    const i = s[r].fields.findIndex((e) => e.selector === t.selector);
    return (
      i > -1 ? (s[r].fields[i] = t) : s[r].fields.push(t),
      await chrome.storage.local.set({ profiles: s }),
      !0
    );
  } catch (e) {
    return !1;
  }
}
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if ("SAVE_FIELD" === request.action) {
    handleSaveField(request.payload).then((e) => {
      sendResponse({ success: e });
    });
    return true;
  } else if (request.action === "SAVE_FIELDS_BULK") {
    const { profileId, fields } = request.payload;
    chrome.storage.local.get(["profiles"], (data) => {
      const profiles = data.profiles || {};
      if (profiles[profileId]) {
        profiles[profileId].fields = [...profiles[profileId].fields, ...fields];
        chrome.storage.local.set({ profiles }, () => {
          sendResponse({ success: true, count: fields.length });
        });
      } else {
        sendResponse({ success: false, error: "Profile not found" });
      }
    });
    return true;
  }
});
