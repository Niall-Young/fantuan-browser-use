const statusBadge = document.getElementById("statusBadge");
const statusText = document.getElementById("statusText");
const showCursorToggle = document.getElementById("showCursorToggle");
const portInput = document.getElementById("portInput");
const savePortBtn = document.getElementById("savePortBtn");
const sessionCount = document.getElementById("sessionCount");
const sessionsList = document.getElementById("sessionsList");
const reconnectBtn = document.getElementById("reconnectBtn");
const cleanupAllBtn = document.getElementById("cleanupAllBtn");

const GROUP_COLOR_HEX = {
  blue: "#3b82f6",
  cyan: "#06b6d4",
  purple: "#a855f7",
  green: "#22c55e",
  orange: "#f97316",
  pink: "#ec4899",
  yellow: "#eab308",
  grey: "#94a3b8",
  red: "#ef4444",
};

function renderSessions(sessions) {
  sessionsList.innerHTML = "";
  const list = Array.isArray(sessions) ? sessions : [];
  sessionCount.textContent = String(list.length);
  cleanupAllBtn.disabled = list.length === 0;

  if (list.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.innerHTML = `
      <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2.5" />
        <path d="M3 9h18" />
        <path d="M9 4v5" />
      </svg>
      <span>No active agent Tab Groups</span>
    `;
    sessionsList.appendChild(empty);
    return;
  }

  for (const s of list) {
    const item = document.createElement("div");
    item.className = "session-item";

    const info = document.createElement("div");
    info.className = "session-info";

    const dot = document.createElement("span");
    dot.className = "group-dot";
    dot.style.background = GROUP_COLOR_HEX[s.color] || GROUP_COLOR_HEX.blue;

    const meta = document.createElement("div");
    meta.className = "session-meta";

    const title = document.createElement("div");
    title.className = "session-title";
    title.textContent = s.title || s.session || "Quick BU";

    const sub = document.createElement("div");
    sub.className = "session-sub";
    const count = Number(s.tabCount || 0);
    sub.textContent = `${count} ${count === 1 ? "tab" : "tabs"}`;

    meta.appendChild(title);
    meta.appendChild(sub);
    info.appendChild(dot);
    info.appendChild(meta);

    const btn = document.createElement("button");
    btn.className = "ghost-danger compact";
    btn.textContent = "Close";
    btn.addEventListener("click", async () => {
      btn.disabled = true;
      await chrome.runtime.sendMessage({ type: "popup:cleanup", session: s.session });
      refresh();
    });

    item.appendChild(info);
    item.appendChild(btn);
    sessionsList.appendChild(item);
  }
}

async function refresh() {
  const res = await chrome.runtime.sendMessage({ type: "popup:status" });
  if (!res) return;
  statusText.textContent = res.connected ? "Connected" : "Disconnected";
  statusBadge.className = res.connected ? "status-pill connected" : "status-pill";
  if (typeof res.showCursor === "boolean") {
    showCursorToggle.checked = res.showCursor;
  }
  if (res.port && document.activeElement !== portInput) {
    portInput.value = res.port;
  }
  renderSessions(res.sessions);
}

showCursorToggle.addEventListener("change", async () => {
  const enabled = showCursorToggle.checked;
  const res = await chrome.runtime.sendMessage({
    type: "popup:set-show-cursor",
    enabled,
  });
  if (res && typeof res.showCursor === "boolean") {
    showCursorToggle.checked = res.showCursor;
  }
});

async function savePort() {
  const port = Number(portInput.value);
  const res = await chrome.runtime.sendMessage({
    type: "popup:set-port",
    port,
  });
  if (res?.ok) {
    const prevText = savePortBtn.textContent;
    savePortBtn.textContent = "Saved";
    setTimeout(() => {
      savePortBtn.textContent = prevText;
    }, 900);
  }
  setTimeout(refresh, 300);
}

savePortBtn.addEventListener("click", savePort);
portInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    savePort();
  }
});

reconnectBtn.addEventListener("click", async () => {
  reconnectBtn.disabled = true;
  await chrome.runtime.sendMessage({ type: "popup:reconnect" });
  setTimeout(() => {
    reconnectBtn.disabled = false;
    refresh();
  }, 350);
});

cleanupAllBtn.addEventListener("click", async () => {
  cleanupAllBtn.disabled = true;
  await chrome.runtime.sendMessage({ type: "popup:cleanup", all: true });
  refresh();
});

refresh();
