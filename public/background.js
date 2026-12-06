chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error(error));

// Pages where content scripts cannot run: browser pages (chrome://, about:, devtools, other extensions) and the Chrome Web Store
const isScannable = (url) =>
  /^(https?|file):/.test(url) && !/^https:\/\/(chromewebstore\.google\.com|chrome\.google\.com\/webstore)(\/|$)/.test(url);

// Tabs whose panel we switched off. Kept in session storage because the service worker sleeps.
const getDisabled = async () => (await chrome.storage.session.get("disabled")).disabled ?? [];

// The panel has nothing to scan on restricted pages, so close it there.
// Tabs that were never restricted are left alone: touching their options reloads the panel.
const syncPanel = async (tabId, url) => {
  if (!url) return;
  const disabled = await getDisabled();
  const wasDisabled = disabled.includes(tabId);
  try {
    if (!isScannable(url)) {
      await chrome.sidePanel.setOptions({ tabId, enabled: false });
      await chrome.sidePanel.close?.({ tabId }).catch(() => {});
      if (!wasDisabled) await chrome.storage.session.set({ disabled: [...disabled, tabId] });
    } else if (wasDisabled) {
      await chrome.sidePanel.setOptions({ tabId, enabled: true });
      await chrome.storage.session.set({ disabled: disabled.filter((id) => id !== tabId) });
    }
  } catch (error) {
    console.error(error);
  }
};

chrome.tabs.onUpdated.addListener((tabId, change, tab) => {
  if (change.url || change.status === "complete") syncPanel(tabId, tab.url);
});
chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  syncPanel(tabId, (await chrome.tabs.get(tabId)).url);
});
chrome.tabs.onRemoved.addListener(async (tabId) => {
  const disabled = await getDisabled();
  if (disabled.includes(tabId)) await chrome.storage.session.set({ disabled: disabled.filter((id) => id !== tabId) });
});

// Keyboard shortcut (Alt+Shift+H by default, changeable at chrome://extensions/shortcuts)
chrome.commands.onCommand.addListener((command, tab) => {
  if (command === "open-panel" && tab?.id) chrome.sidePanel.open({ tabId: tab.id }).catch((error) => console.error(error));
});
