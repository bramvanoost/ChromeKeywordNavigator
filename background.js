const DEFAULT_MAPPINGS = {
  yt: "https://www.youtube.com/results?search_query={q}",
  dd: "https://drive.google.com",
  gm: "https://mail.google.com/",
  cal: "https://calendar.google.com/calendar/u/0/r",
  gh: "https://github.com/search?q={q}"
};

function getMappings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get({ mappings: DEFAULT_MAPPINGS }, (data) => {
      resolve(data.mappings || DEFAULT_MAPPINGS);
    });
  });
}

function buildUrl(template, query) {
  if (!template) return "";
  if (template.includes("{q}")) {
    return template.replaceAll("{q}", encodeURIComponent(query || ""));
  }
  return template;
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(["mappings"], (data) => {
    if (!data.mappings) {
      chrome.storage.sync.set({ mappings: DEFAULT_MAPPINGS });
    }
  });
});

chrome.omnibox.onInputChanged.addListener(async (input, suggest) => {
  const text = (input || "").trim();
  const parts = text.split(/\s+/).filter(Boolean);
  const keyPrefix = parts[0] || "";
  const query = parts.slice(1).join(" ");
  const mappings = await getMappings();

  const keys = Object.keys(mappings).sort();
  const filtered = keyPrefix
    ? keys.filter((k) => k.startsWith(keyPrefix))
    : keys;

  const suggestions = filtered.slice(0, 6).map((k) => ({
    content: query ? `${k} ${query}` : k,
    description: `${k} - ${mappings[k]}`
  }));

  if (suggestions.length) {
    suggest(suggestions);
  }
});

chrome.omnibox.onInputEntered.addListener(async (input) => {
  const text = (input || "").trim();
  if (!text) return;

  const parts = text.split(/\s+/).filter(Boolean);
  const key = parts[0];
  const query = parts.slice(1).join(" ");

  const mappings = await getMappings();
  const template = mappings[key];
  if (!template) return;

  const url = buildUrl(template, query);
  if (url) {
    chrome.tabs.create({ url });
  }
});
