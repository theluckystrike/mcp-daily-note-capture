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
  formatCaptureLine: () => formatCaptureLine,
  normalizeHeading: () => normalizeHeading
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");

// src/core.ts
function normalizeTag(tag) {
  if (typeof tag !== "string") return "";
  const cleaned = tag.trim().replace(/^#+/, "").replace(/\s+/g, "-");
  return cleaned ? `#${cleaned}` : "";
}
function stripLeadingMarker(text) {
  return text.replace(/^(?:[-*+]\s+\[[ xX]\]\s+|[-*+]\s+)/, "").trim();
}
function normalizeHeading(heading, fallback = "## Inbox") {
  const raw = typeof heading === "string" ? heading.replace(/^\ufeff/, "").replace(/\r?\n/g, " ").trim() : "";
  if (!raw) return fallback;
  const parsed = parseHeadingLine(raw);
  return parsed ? parsed.raw : `## ${raw}`;
}
function formatCaptureLine(item) {
  if (!item || typeof item !== "object") return "";
  const raw = (typeof item.text === "string" ? item.text : "").replace(/^\ufeff/, "").replace(/\r?\n/g, " ").trim();
  const clean = stripLeadingMarker(raw);
  const cleanUrl = (typeof item.url === "string" ? item.url : "").trim();
  if (!clean && !cleanUrl) return "";
  let body = clean;
  if (item.kind === "link" && cleanUrl) {
    body = clean ? `[${clean}](${cleanUrl})` : `<${cleanUrl}>`;
  } else if (cleanUrl && !clean.includes(cleanUrl)) {
    body = clean ? `${clean} (${cleanUrl})` : `<${cleanUrl}>`;
  }
  const prefix = item.kind === "task" ? "- [ ] " : "- ";
  const cleanTimestamp = typeof item.timestamp === "string" ? item.timestamp.trim() : "";
  const suffix = cleanTimestamp ? ` (${cleanTimestamp})` : "";
  const sourceTag = typeof item.source === "string" && item.source.trim() ? normalizeTag(item.source) : "";
  const rawTags = Array.isArray(item.tags) ? item.tags : [];
  const tags = [...new Set([...rawTags.map(normalizeTag), sourceTag].filter(Boolean))];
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

// src/license/pro-value-card.ts
var TIER2_CUTOFF_MS = Date.parse("2026-12-04T00:00:00Z");
var PRO_VALUE_HEADLINE = "One $29 payment unlocks lifetime Pro across 278+ NoteMods plugins";
var PRO_VALUE_CTA_TEXT = "Unlock lifetime Pro ($29 once)";
var PRO_MONTHLY_CTA_TEXT = "Or $9/mo (cancel anytime)";
var PRO_VALUE_PRICE_LOCK = "Current price is $29 once (next tier $49, final $79) or $9/mo (cancel anytime).";
var PRO_SPONSOR_CHECKOUT_URL = "https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690565&frequency=one-time";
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
  const card = containerEl.createDiv({
    cls: "pf-pro-value-card",
    attr: { role: "region", "aria-label": "NoteMods Pro upgrade options" }
  });
  card.createEl("p", { text: PRO_VALUE_HEADLINE, cls: "pf-pro-value-card-headline" });
  if (options.proFeatures && options.proFeatures.length > 0) {
    const ul = card.createEl("ul", { cls: "pf-pro-value-card-features" });
    for (const feat of options.proFeatures) {
      ul.createEl("li", { text: feat });
    }
  }
  card.createEl("p", { text: PRO_VALUE_PRICE_LOCK, cls: "pf-pro-value-card-price-lock" });
  const actions = card.createDiv({ cls: "pf-pro-value-card-actions" });
  actions.createEl("a", {
    text: PRO_VALUE_CTA_TEXT,
    cls: "pf-pro-value-card-cta-primary",
    href: PRO_SPONSOR_CHECKOUT_URL,
    attr: {
      target: "_blank",
      rel: "noopener noreferrer",
      "aria-label": "Unlock lifetime Pro for $29 one-time on GitHub Sponsors"
    }
  });
  actions.createEl("a", {
    text: PRO_MONTHLY_CTA_TEXT,
    cls: "pf-pro-value-card-cta-secondary",
    href: PRO_MONTHLY_CHECKOUT_URL,
    attr: {
      target: "_blank",
      rel: "noopener noreferrer",
      "aria-label": "Subscribe to Pro for $9 per month on GitHub Sponsors, cancel anytime"
    }
  });
  actions.createEl("a", {
    text: "Compare all 278+ Pro plugins",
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

// src/main.ts
var DEFAULT_SETTINGS = {
  enabled: true,
  defaultHeading: "## Inbox",
  deduplicate: true
};
var McpDailyNoteCapturePlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.settings = { ...DEFAULT_SETTINGS };
    this.activeModal = null;
  }
  async onload() {
    let loaded = null;
    try {
      loaded = await this.loadData();
    } catch {
      loaded = null;
    }
    const record = loaded && typeof loaded === "object" ? loaded : {};
    this.settings = {
      enabled: typeof record.enabled === "boolean" ? record.enabled : DEFAULT_SETTINGS.enabled,
      defaultHeading: normalizeHeading(
        typeof record.defaultHeading === "string" ? record.defaultHeading : DEFAULT_SETTINGS.defaultHeading
      ),
      deduplicate: typeof record.deduplicate === "boolean" ? record.deduplicate : DEFAULT_SETTINGS.deduplicate
    };
    this.addCommand({
      id: "run-mcp-daily-note-capture",
      name: "Open MCP Daily Note Capture",
      callback: () => {
        if (this.activeModal) {
          this.activeModal.close();
        }
        const modal = new QuickCaptureModal(this.app, this, () => {
          if (this.activeModal === modal) {
            this.activeModal = null;
          }
        });
        this.activeModal = modal;
        modal.open();
      }
    });
    this.addSettingTab(new SettingsTab(this.app, this));
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  onunload() {
    if (this.activeModal) {
      this.activeModal.close();
      this.activeModal = null;
    }
    this.settings = { ...DEFAULT_SETTINGS };
  }
};
var QuickCaptureModal = class extends import_obsidian.Modal {
  constructor(app, plugin, onDispose) {
    super(app);
    this.keydownHandler = null;
    this.plugin = plugin;
    this.onDispose = onDispose;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("mcp-capture-modal");
    contentEl.setAttr("role", "dialog");
    contentEl.setAttr("aria-label", "MCP Daily Note Capture");
    contentEl.createEl("h2", { text: "MCP Daily Note Capture" });
    const activeFile = this.app.workspace.getActiveFile();
    const targetDesc = activeFile ? `Appends to ${activeFile.basename} under the chosen heading.` : "Open a Markdown note first to append a captured item.";
    contentEl.createEl("p", { text: targetDesc, cls: "mcp-capture-subtitle" });
    let textValue = "";
    let kindValue = "task";
    let urlValue = "";
    let headingValue = this.plugin.settings.defaultHeading;
    let tagsValue = "";
    const statusEl = contentEl.createDiv({
      cls: "mcp-capture-status",
      attr: { role: "status", "aria-live": "polite" }
    });
    const setStatus = (msg, isError = false) => {
      statusEl.setText(msg);
      statusEl.toggleClass("is-error", isError);
    };
    const inputRef = { el: null };
    new import_obsidian.Setting(contentEl).setName("Item text").setDesc("Task, bullet, or link title to append.").addText((text) => {
      inputRef.el = text.inputEl;
      text.setPlaceholder("Review pull request").onChange((value) => {
        textValue = value;
      });
      text.inputEl.setAttr("aria-label", "Capture item text");
    });
    new import_obsidian.Setting(contentEl).setName("Kind").addDropdown((dropdown) => {
      dropdown.addOption("task", "Task").addOption("bullet", "Bullet").addOption("link", "Link").setValue(kindValue).onChange((value) => {
        if (value === "task" || value === "bullet" || value === "link") {
          kindValue = value;
        }
      });
      dropdown.selectEl.setAttr("aria-label", "Capture item kind");
    });
    new import_obsidian.Setting(contentEl).setName("Target heading").addText((text) => {
      text.setPlaceholder("## Inbox").setValue(headingValue).onChange((value) => {
        headingValue = value;
      });
      text.inputEl.setAttr("aria-label", "Target daily note heading");
    });
    new import_obsidian.Setting(contentEl).setName("URL (optional)").addText((text) => {
      text.setPlaceholder("https://example.com").onChange((value) => {
        urlValue = value;
      });
      text.inputEl.setAttr("aria-label", "Optional URL");
    });
    new import_obsidian.Setting(contentEl).setName("Tags (optional)").setDesc("Comma-separated tags.").addText((text) => {
      text.setPlaceholder("mcp, inbox").onChange((value) => {
        tagsValue = value;
      });
      text.inputEl.setAttr("aria-label", "Optional comma-separated tags");
    });
    const submitCapture = async () => {
      const file = this.app.workspace.getActiveFile();
      if (!file || file.extension !== "md") {
        setStatus("Open a Markdown note before capturing an item.", true);
        return;
      }
      const tags = tagsValue.split(",").map((t) => t.trim()).filter(Boolean);
      const line = formatCaptureLine({
        text: textValue,
        kind: kindValue,
        url: urlValue || void 0,
        tags: tags.length > 0 ? tags : void 0
      });
      if (!line) {
        setStatus("Enter item text or a URL before appending.", true);
        inputRef.el?.focus();
        return;
      }
      const targetHeading = normalizeHeading(headingValue, this.plugin.settings.defaultHeading);
      try {
        const current = await this.app.vault.read(file);
        const updated = appendUnderHeading(current, targetHeading, line, {
          deduplicate: this.plugin.settings.deduplicate
        });
        if (updated === current) {
          setStatus("Item already exists under that heading (deduplicated).");
          return;
        }
        await this.app.vault.modify(file, updated);
        new import_obsidian.Notice(`Captured to ${file.basename} under ${targetHeading}.`);
        this.close();
      } catch {
        setStatus("Could not read or update the active note.", true);
      }
    };
    const actions = contentEl.createDiv({ cls: "mcp-capture-actions" });
    const submitBtn = actions.createEl("button", {
      text: "Append to note",
      cls: "mod-cta",
      attr: { type: "button", "aria-label": "Append captured item to active note" }
    });
    submitBtn.addEventListener("click", () => {
      void submitCapture();
    });
    const cancelBtn = actions.createEl("button", {
      text: "Cancel",
      attr: { type: "button", "aria-label": "Cancel capture" }
    });
    cancelBtn.addEventListener("click", () => this.close());
    this.keydownHandler = (evt) => {
      if (evt.key === "Escape") {
        evt.preventDefault();
        this.close();
      } else if (evt.key === "Enter" && (evt.metaKey || evt.ctrlKey || document.activeElement === inputRef.el)) {
        evt.preventDefault();
        void submitCapture();
      }
    };
    contentEl.addEventListener("keydown", this.keydownHandler);
    inputRef.el?.focus();
  }
  onClose() {
    if (this.keydownHandler) {
      this.contentEl.removeEventListener("keydown", this.keydownHandler);
      this.keydownHandler = null;
    }
    this.contentEl.empty();
    this.onDispose();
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
    const statusEl = containerEl.createDiv({
      cls: "mcp-capture-settings-status",
      attr: { role: "status", "aria-live": "polite" }
    });
    new import_obsidian.Setting(containerEl).setName("Default capture heading").setDesc("Heading under which MCP agents append new daily note items.").addText((text) => {
      text.setPlaceholder("## Inbox").setValue(this.plugin.settings.defaultHeading).onChange(async (value) => {
        const normalized = normalizeHeading(value, "## Inbox");
        this.plugin.settings.defaultHeading = normalized;
        await this.plugin.saveSettings();
        statusEl.setText(`Default heading saved: ${normalized}`);
      });
      text.inputEl.setAttr("aria-label", "Default capture heading");
    });
    new import_obsidian.Setting(containerEl).setName("Deduplicate repeated captures").setDesc("Skip appending an item when an identical line already exists under the target heading.").addToggle((toggle) => {
      toggle.setValue(this.plugin.settings.deduplicate).onChange(async (value) => {
        this.plugin.settings.deduplicate = value;
        await this.plugin.saveSettings();
        statusEl.setText(value ? "Deduplication enabled." : "Deduplication disabled.");
      });
    });
    renderProValueCard(containerEl, {
      pluginId: "mcp-daily-note-capture",
      surface: "settings",
      proFeatures: [
        "Route captured items under custom daily note headings",
        "Auto-tag captured tasks with source agent and timestamp",
        "Protect vault notes with strict append-only write guards"
      ]
    });
    const links = containerEl.createDiv({ cls: "pf-notemods-links" });
    links.createEl("a", {
      text: "Free Obsidian web tools",
      href: PRO_TOOLS_URL,
      attr: { target: "_blank", rel: "noopener noreferrer" }
    });
    links.createEl("span", { text: " | " });
    links.createEl("a", {
      text: "Starter vaults",
      href: PRO_STARTER_VAULT_URL,
      attr: { target: "_blank", rel: "noopener noreferrer" }
    });
    links.createEl("span", { text: " | " });
    links.createEl("a", {
      text: "Monthly option ($9/mo, cancel anytime)",
      href: PRO_MONTHLY_CHECKOUT_URL,
      attr: { target: "_blank", rel: "noopener noreferrer" }
    });
  }
};
