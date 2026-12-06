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
function normalizeTag(tag) {
  const cleaned = tag.trim().replace(/^#+/, "").replace(/\s+/g, "-");
  return cleaned ? `#${cleaned}` : "";
}
function stripLeadingMarker(text) {
  return text.replace(/^(?:[-*+]\s+\[[ xX]\]\s+|[-*+]\s+)/, "").trim();
}
function formatCaptureLine(item) {
  const raw = (item.text || "").replace(/^\ufeff/, "").replace(/\r?\n/g, " ").trim();
  const clean = stripLeadingMarker(raw);
  const cleanUrl = (item.url || "").trim();
  if (!clean && !cleanUrl) return "";
  let body = clean;
  if (item.kind === "link" && cleanUrl) {
    body = clean ? `[${clean}](${cleanUrl})` : `<${cleanUrl}>`;
  } else if (cleanUrl && !clean.includes(cleanUrl)) {
    body = `${clean} (${cleanUrl})`;
  }
  const prefix = item.kind === "task" ? "- [ ] " : "- ";
  const suffix = item.timestamp ? ` (${item.timestamp.trim()})` : "";
  const sourceTag = item.source ? normalizeTag(item.source) : "";
  const tags = [...new Set([...(item.tags ?? []).map(normalizeTag), sourceTag].filter(Boolean))];
  const tagSuffix = tags.length > 0 ? ` ${tags.join(" ")}` : "";
  return `${prefix}${body}${suffix}${tagSuffix}`;
}
function parseHeadingLine(line) {
  const match = /^(#{1,6})\s+(.+?)\s*#*$/.exec(line.trim());
  if (!match) return null;
  return { level: match[1].length, title: match[2].trim(), raw: line.trim() };
}
function appendUnderHeading(noteBody, heading, line, options = {}) {
  if (!line) return noteBody;
  const normalized = (noteBody || "").replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
  const target = (heading || "").trim();
  if (!target) {
    if (options.deduplicate && normalized.split("\n").some((l) => l.trim() === line.trim())) {
      return normalized.endsWith("\n") || !normalized ? normalized : `${normalized}
`;
    }
    return normalized.endsWith("\n") || !normalized ? `${normalized}${line}
` : `${normalized}
${line}
`;
  }
  const targetParsed = parseHeadingLine(target);
  const targetHeadingText = targetParsed ? targetParsed.raw : `## ${target}`;
  const targetTitleLower = (targetParsed ? targetParsed.title : target).toLowerCase();
  const lines = normalized.split("\n");
  let inFence = false;
  let fenceChar = "";
  let idx = -1;
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    const fenceMatch = /^(`{3,}|~{3,})/.exec(trimmed);
    if (fenceMatch) {
      if (!inFence) {
        inFence = true;
        fenceChar = fenceMatch[1][0];
      } else if (trimmed.startsWith(fenceChar.repeat(3))) {
        inFence = false;
        fenceChar = "";
      }
      continue;
    }
    if (inFence) continue;
    if (trimmed.toLowerCase() === target.toLowerCase()) {
      idx = i;
      break;
    }
    const parsed = parseHeadingLine(lines[i]);
    if (parsed && (!targetParsed || parsed.level === targetParsed.level) && parsed.title.toLowerCase() === targetTitleLower) {
      idx = i;
      break;
    }
  }
  if (idx === -1) {
    const sep = normalized.trim().length > 0 ? "\n\n" : "";
    return `${normalized.trimEnd()}${sep}${targetHeadingText}
${line}
`;
  }
  let insertAt = idx + 1;
  inFence = false;
  fenceChar = "";
  while (insertAt < lines.length) {
    const trimmed = lines[insertAt].trim();
    const fenceMatch = /^(`{3,}|~{3,})/.exec(trimmed);
    if (fenceMatch) {
      if (!inFence) {
        inFence = true;
        fenceChar = fenceMatch[1][0];
      } else if (trimmed.startsWith(fenceChar.repeat(3))) {
        inFence = false;
        fenceChar = "";
      }
      insertAt++;
      continue;
    }
    if (!inFence && /^#{1,6}\s/.test(lines[insertAt])) {
      break;
    }
    insertAt++;
  }
  if (options.deduplicate) {
    for (let i = idx + 1; i < insertAt; i++) {
      if (lines[i].trim() === line.trim()) {
        return lines.join("\n").replace(/\n*$/, "\n");
      }
    }
  }
  while (insertAt > idx + 1 && lines[insertAt - 1].trim() === "") {
    insertAt--;
  }
  lines.splice(insertAt, 0, line);
  return lines.join("\n").replace(/\n*$/, "\n");
}

// src/main.ts
var DEFAULT_SETTINGS = { enabled: true, defaultHeading: "## Inbox" };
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
        new import_obsidian.Notice(`MCP Daily Note Capture is ready (target heading: ${this.settings.defaultHeading}).`);
      }
    });
    this.addSettingTab(new SettingsTab(this.app, this));
  }
  async saveSettings() {
    await this.saveData(this.settings);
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
    new import_obsidian.Setting(containerEl).setName("Default capture heading").setDesc("Heading under which MCP agents append new daily note items.").addText(
      (text) => text.setPlaceholder("## Inbox").setValue(this.plugin.settings.defaultHeading).onChange(async (value) => {
        this.plugin.settings.defaultHeading = value.trim() || "## Inbox";
        await this.plugin.saveSettings();
      })
    );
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
