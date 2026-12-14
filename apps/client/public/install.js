// The browser can offer installation before React loads or Preferences opens.
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  window.seenItPrompt = event;
});
window.addEventListener("appinstalled", () => {
  window.seenItPrompt = undefined;
  window.seenItInstalled = true;
});
