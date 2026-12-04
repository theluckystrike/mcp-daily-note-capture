"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  appendUnderHeading: () => appendUnderHeading,
  default: () => McpDailyNoteCapturePlugin,
  formatCaptureLine: () => formatCaptureLine
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");

// src/license/pro-value-card.ts
var TIER2_CUTOFF_MS = Date.parse("2026-12-04T00:00:00Z");
var PRO_VALUE_HEADLINE = "One $29 payment unlocks lifetime Pro across 260+ NoteMods plugins";
var PRO_VALUE_CTA_TEXT = "Unlock lifetime Pro ($29 once)";
var PRO_VALUE_PRICE_LOCK = "Current price is $29 once (next tier $49, final $79) or $9 a month.";
var PRO_SPONSOR_CHECKOUT_URL = "https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690565";
var PRO_MONTHLY_CHECKOUT_URL = "https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690564&frequency=recurring";
var PRO_BRAT_CTA_TEXT = "Install 123+ Bases and MCP plugins via BRAT";
var PRO_BRAT_INSTALL_URL = "https://notemods.com/install-now/";
var PRO_TOOLS_URL = "https://notemods.com/tools/";
var PRO_STARTER_VAULT_URL = "https://notemods.com/starter-vault/";
var PRO_GO_BASE_URL = "https://notemods.com/pro/go";
function proValueCardUrl(pluginId, surface = "settings") {
  const p = pluginId.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 60) || "site";
  const s = surface.toLowerCase().replace(/[^a-z0-9_-]/g, "-").slice(0, 32) || "settings";
  return `${PRO_GO_BASE_URL}?p=${p}&s=${s}`;
}
function renderProValueCard(containerEl, options) {
  const card = containerEl.createDiv({ cls: "pf-pro-value-card" });
  card.createEl("p", { text: PRO_VALUE_HEADLINE, cls: "pf-pro-value-card-headline" });
  if (options.proFeatures && options.proFeatures.length > 0) {
    const ul = card.createEl("ul", { cls: "pf-pro-value-card-features" });
    for (const feat of options.proFeatures) {
      ul.createEl("li", { text: feat });
    }
  }
  card.createEl("p", { text: PRO_VALUE_PRICE_LOCK, cls: "pf-pro-value-card-price-lock" });
  card.createEl("a", {
    text: PRO_VALUE_CTA_TEXT,
    cls: "pf-pro-value-card-cta-primary",
    href: PRO_SPONSOR_CHECKOUT_URL,
    attr: { target: "_blank", rel: "noopener noreferrer" }
  });
  card.createEl("a", {
    text: "Compare all 260+ Pro plugins",
    cls: "pf-pro-value-card-cta",
    href: proValueCardUrl(options.pluginId, options.surface ?? "settings"),
    attr: { target: "_blank", rel: "noopener noreferrer" }
  });
  card.createEl("p", {
    text: "Activate instantly with GitHub sign-in below after sponsoring. No license keys to copy.",
    cls: "pf-pro-value-card-activate"
  });
  card.createEl("a", {
    text: PRO_BRAT_CTA_TEXT,
    cls: "pf-pro-value-card-brat",
    href: PRO_BRAT_INSTALL_URL,
    attr: { target: "_blank", rel: "noopener noreferrer" }
  });
  return card;
}

// src/core.ts
function formatCaptureLine(item) {
  const clean = (item.text || "").replace(/^\ufeff/, "").replace(/\r?\n/g, " ").trim();
  if (!clean) return "";
  const prefix = item.kind === "task" ? "- [ ] " : "- ";
  const suffix = item.timestamp ? ` (${item.timestamp})` : "";
  return `${prefix}${clean}${suffix}`;
}
function appendUnderHeading(noteBody, heading, line) {
  if (!line) return noteBody;
  const normalized = (noteBody || "").replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
  const target = (heading || "").trim();
  if (!target) {
    return normalized.endsWith("\n") || !normalized ? `${normalized}${line}
` : `${normalized}
${line}
`;
  }
  const lines = normalized.split("\n");
  const idx = lines.findIndex((l) => l.trim().toLowerCase() === target.toLowerCase());
  if (idx === -1) {
    const sep = normalized.trim().length > 0 ? "\n\n" : "";
    return `${normalized.trimEnd()}${sep}${target}
${line}
`;
  }
  let insertAt = idx + 1;
  while (insertAt < lines.length && !/^#{1,6}\s/.test(lines[insertAt])) {
    insertAt++;
  }
  while (insertAt > idx + 1 && lines[insertAt - 1].trim() === "") {
    insertAt--;
  }
  lines.splice(insertAt, 0, line);
  return lines.join("\n").replace(/\n*$/, "\n");
}

// src/main.ts
var DEFAULT_SETTINGS = { enabled: true };
var McpDailyNoteCapturePlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.settings = { ...DEFAULT_SETTINGS };
  }
  async onload() {
    const loaded = await this.loadData();
    this.settings = Object.assign({}, DEFAULT_SETTINGS, loaded && typeof loaded === "object" ? loaded : {});
    this.addCommand({
      id: "run-mcp-daily-note-capture",
      name: "Open MCP Daily Note Capture",
      callback: () => {
        new import_obsidian.Notice("MCP Daily Note Capture is ready in your vault.");
      }
    });
    this.addSettingTab(new SettingsTab(this.app, this));
  }
  onunload() {
    this.settings = { ...DEFAULT_SETTINGS };
  }
};
var SettingsTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "MCP Daily Note Capture" });
    renderProValueCard(containerEl, {
      pluginId: "mcp-daily-note-capture",
      surface: "settings",
      proFeatures: ["Route captured items under custom daily note headings", "Auto-tag captured tasks with source agent and timestamp", "Protect vault notes with strict append-only write guards"]
    });
    const links = containerEl.createDiv({ cls: "pf-notemods-links" });
    links.createEl("a", { text: "Free Obsidian web tools", href: PRO_TOOLS_URL });
    links.createEl("span", { text: " | " });
    links.createEl("a", { text: "Starter vaults", href: PRO_STARTER_VAULT_URL });
    links.createEl("span", { text: " | " });
    links.createEl("a", { text: "Monthly option ($9)", href: PRO_MONTHLY_CHECKOUT_URL });
  }
};
