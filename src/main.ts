import { App, Notice, Plugin, PluginSettingTab } from 'obsidian';
import { renderProValueCard, PRO_TOOLS_URL, PRO_STARTER_VAULT_URL, PRO_MONTHLY_CHECKOUT_URL } from './license/pro-value-card';
export * from './core';

interface PluginSettings {
	enabled: boolean;
}

const DEFAULT_SETTINGS: PluginSettings = { enabled: true };

export default class McpDailyNoteCapturePlugin extends Plugin {
	settings: PluginSettings = { ...DEFAULT_SETTINGS };

	async onload(): Promise<void> {
		const loaded = await this.loadData();
		this.settings = Object.assign({}, DEFAULT_SETTINGS, loaded && typeof loaded === 'object' ? loaded : {});
		this.addCommand({
			id: 'run-mcp-daily-note-capture',
			name: 'Open MCP Daily Note Capture',
			callback: () => {
				new Notice('MCP Daily Note Capture is ready in your vault.');
			},
		});
		this.addSettingTab(new SettingsTab(this.app, this));
	}

	onunload(): void {
		this.settings = { ...DEFAULT_SETTINGS };
	}
}

class SettingsTab extends PluginSettingTab {
	plugin: McpDailyNoteCapturePlugin;

	constructor(app: App, plugin: McpDailyNoteCapturePlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();
		containerEl.createEl('h2', { text: 'MCP Daily Note Capture' });
		renderProValueCard(containerEl, {
			pluginId: 'mcp-daily-note-capture',
			surface: 'settings',
			proFeatures: ["Route captured items under custom daily note headings", "Auto-tag captured tasks with source agent and timestamp", "Protect vault notes with strict append-only write guards"],
		});
		const links = containerEl.createDiv({ cls: 'pf-notemods-links' });
		links.createEl('a', { text: 'Free Obsidian web tools', href: PRO_TOOLS_URL });
		links.createEl('span', { text: ' | ' });
		links.createEl('a', { text: 'Starter vaults', href: PRO_STARTER_VAULT_URL });
		links.createEl('span', { text: ' | ' });
		links.createEl('a', { text: 'Monthly option ($9)', href: PRO_MONTHLY_CHECKOUT_URL });
	}
}
