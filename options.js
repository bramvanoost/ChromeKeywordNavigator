const DEFAULT_MAPPINGS = {
  yt: "https://www.youtube.com/results?search_query={q}",
  dd: "https://duckduckgo.com/?q={q}",
  gm: "https://mail.google.com/",
  cal: "https://calendar.google.com/calendar/u/0/r",
  gh: "https://github.com/search?q={q}"
};

const textarea = document.getElementById("json");
const status = document.getElementById("status");
const saveBtn = document.getElementById("save");
const resetBtn = document.getElementById("reset");
const addBtn = document.getElementById("add");
const keyInput = document.getElementById("key");
const urlInput = document.getElementById("url");
const listBody = document.getElementById("list");

let currentMappings = {};

function setStatus(message, isError = false) {
  status.textContent = message;
  status.style.color = isError ? "#b00020" : "#0a6";
  if (message) {
    setTimeout(() => {
      status.textContent = "";
    }, 2000);
  }
}

function normalizeKey(value) {
  return (value || "").trim();
}

function renderList() {
  listBody.textContent = "";
  const keys = Object.keys(currentMappings).sort();
  if (!keys.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 3;
    cell.className = "muted";
    cell.textContent = "No shortcuts yet.";
    row.appendChild(cell);
    listBody.appendChild(row);
    return;
  }

  for (const key of keys) {
    const url = currentMappings[key];
    const row = document.createElement("tr");

    const keyCell = document.createElement("td");
    keyCell.textContent = key;

    const urlCell = document.createElement("td");
    const code = document.createElement("code");
    code.textContent = url;
    urlCell.appendChild(code);

    const actionsCell = document.createElement("td");
    const actions = document.createElement("div");
    actions.className = "actions";

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => {
      keyInput.value = key;
      urlInput.value = url;
      keyInput.focus();
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Remove";
    deleteBtn.addEventListener("click", () => {
      delete currentMappings[key];
      persistMappings();
    });

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);
    actionsCell.appendChild(actions);

    row.appendChild(keyCell);
    row.appendChild(urlCell);
    row.appendChild(actionsCell);
    listBody.appendChild(row);
  }
}

function updateJsonEditor() {
  textarea.value = JSON.stringify(currentMappings, null, 2);
}

function persistMappings() {
  chrome.storage.sync.set({ mappings: currentMappings }, () => {
    updateJsonEditor();
    renderList();
    setStatus("Saved.");
  });
}

function loadMappings() {
  chrome.storage.sync.get({ mappings: DEFAULT_MAPPINGS }, (data) => {
    currentMappings = data.mappings || DEFAULT_MAPPINGS;
    updateJsonEditor();
    renderList();
  });
}

addBtn.addEventListener("click", () => {
  const key = normalizeKey(keyInput.value);
  const url = (urlInput.value || "").trim();

  if (!key || !url) {
    setStatus("Key and URL are required.", true);
    return;
  }

  currentMappings = { ...currentMappings, [key]: url };
  persistMappings();
  keyInput.value = "";
  urlInput.value = "";
});

saveBtn.addEventListener("click", () => {
  let parsed;
  try {
    parsed = JSON.parse(textarea.value || "{}");
    if (typeof parsed !== "object" || Array.isArray(parsed) || parsed === null) {
      throw new Error("JSON must be an object.");
    }
  } catch (err) {
    setStatus(`Invalid JSON: ${err.message}`, true);
    return;
  }

  currentMappings = parsed;
  persistMappings();
});

resetBtn.addEventListener("click", () => {
  currentMappings = { ...DEFAULT_MAPPINGS };
  chrome.storage.sync.set({ mappings: currentMappings }, () => {
    updateJsonEditor();
    renderList();
    setStatus("Reset to defaults.");
  });
});

loadMappings();
