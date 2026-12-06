import { App, Modal, Notice, Plugin, PluginSettingTab, Setting, TFile } from 'obsidian';
import { appendUnderHeading, formatCaptureLine, normalizeHeading } from './core';
import { renderProValueCard, PRO_TOOLS_URL, PRO_STARTER_VAULT_URL, PRO_MONTHLY_CHECKOUT_URL } from './license/pro-value-card';
export * from './core';

interface PluginSettings {
	enabled: boolean;
	defaultHeading: string;
	deduplicate: boolean;
}

const DEFAULT_SETTINGS: PluginSettings = {
	enabled: true,
	defaultHeading: '## Inbox',
	deduplicate: true,
};

export default class McpDailyNoteCapturePlugin extends Plugin {
	settings: PluginSettings = { ...DEFAULT_SETTINGS };
	private activeModal: QuickCaptureModal | null = null;

	async onload(): Promise<void> {
		let loaded: unknown = null;
		try {
			loaded = await this.loadData();
		} catch {
			loaded = null;
		}
		const record = loaded && typeof loaded === 'object' ? (loaded as Record<string, unknown>) : {};
		this.settings = {
			enabled: typeof record.enabled === 'boolean' ? record.enabled : DEFAULT_SETTINGS.enabled,
			defaultHeading: normalizeHeading(
				typeof record.defaultHeading === 'string' ? record.defaultHeading : DEFAULT_SETTINGS.defaultHeading,
			),
			deduplicate: typeof record.deduplicate === 'boolean' ? record.deduplicate : DEFAULT_SETTINGS.deduplicate,
		};

		this.addCommand({
			id: 'run-mcp-daily-note-capture',
			name: 'Open MCP Daily Note Capture',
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
			},
		});
		this.addSettingTab(new SettingsTab(this.app, this));
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}

	onunload(): void {
		if (this.activeModal) {
			this.activeModal.close();
			this.activeModal = null;
		}
		this.settings = { ...DEFAULT_SETTINGS };
	}
}

class QuickCaptureModal extends Modal {
	private plugin: McpDailyNoteCapturePlugin;
	private onDispose: () => void;
	private keydownHandler: ((evt: KeyboardEvent) => void) | null = null;

	constructor(app: App, plugin: McpDailyNoteCapturePlugin, onDispose: () => void) {
		super(app);
		this.plugin = plugin;
		this.onDispose = onDispose;
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass('mcp-capture-modal');
		contentEl.setAttr('role', 'dialog');
		contentEl.setAttr('aria-label', 'MCP Daily Note Capture');

		contentEl.createEl('h2', { text: 'MCP Daily Note Capture' });

		const activeFile = this.app.workspace.getActiveFile();
		const targetDesc = activeFile
			? `Appends to ${activeFile.basename} under the chosen heading.`
			: 'Open a Markdown note first to append a captured item.';
		contentEl.createEl('p', { text: targetDesc, cls: 'mcp-capture-subtitle' });

		let textValue = '';
		let kindValue: 'task' | 'bullet' | 'link' = 'task';
		let urlValue = '';
		let headingValue = this.plugin.settings.defaultHeading;
		let tagsValue = '';

		const statusEl = contentEl.createDiv({
			cls: 'mcp-capture-status',
			attr: { role: 'status', 'aria-live': 'polite' },
		});

		const setStatus = (msg: string, isError = false): void => {
			statusEl.setText(msg);
			statusEl.toggleClass('is-error', isError);
		};

		const inputRef: { el: HTMLInputElement | null } = { el: null };

		new Setting(contentEl)
			.setName('Item text')
			.setDesc('Task, bullet, or link title to append.')
			.addText((text) => {
				inputRef.el = text.inputEl;
				text
					.setPlaceholder('Review pull request')
					.onChange((value) => {
						textValue = value;
					});
				text.inputEl.setAttr('aria-label', 'Capture item text');
			});

		new Setting(contentEl)
			.setName('Kind')
			.addDropdown((dropdown) => {
				dropdown
					.addOption('task', 'Task')
					.addOption('bullet', 'Bullet')
					.addOption('link', 'Link')
					.setValue(kindValue)
					.onChange((value) => {
						if (value === 'task' || value === 'bullet' || value === 'link') {
							kindValue = value;
						}
					});
				dropdown.selectEl.setAttr('aria-label', 'Capture item kind');
			});

		new Setting(contentEl)
			.setName('Target heading')
			.addText((text) => {
				text
					.setPlaceholder('## Inbox')
					.setValue(headingValue)
					.onChange((value) => {
						headingValue = value;
					});
				text.inputEl.setAttr('aria-label', 'Target daily note heading');
			});

		new Setting(contentEl)
			.setName('URL (optional)')
			.addText((text) => {
				text
					.setPlaceholder('https://example.com')
					.onChange((value) => {
						urlValue = value;
					});
				text.inputEl.setAttr('aria-label', 'Optional URL');
			});

		new Setting(contentEl)
			.setName('Tags (optional)')
			.setDesc('Comma-separated tags.')
			.addText((text) => {
				text
					.setPlaceholder('mcp, inbox')
					.onChange((value) => {
						tagsValue = value;
					});
				text.inputEl.setAttr('aria-label', 'Optional comma-separated tags');
			});

		const submitCapture = async (): Promise<void> => {
			const file: TFile | null = this.app.workspace.getActiveFile();
			if (!file || file.extension !== 'md') {
				setStatus('Open a Markdown note before capturing an item.', true);
				return;
			}
			const tags = tagsValue
				.split(',')
				.map((t) => t.trim())
				.filter(Boolean);
			const line = formatCaptureLine({
				text: textValue,
				kind: kindValue,
				url: urlValue || undefined,
				tags: tags.length > 0 ? tags : undefined,
			});
			if (!line) {
				setStatus('Enter item text or a URL before appending.', true);
				inputRef.el?.focus();
				return;
			}
			const targetHeading = normalizeHeading(headingValue, this.plugin.settings.defaultHeading);
			try {
				const current = await this.app.vault.read(file);
				const updated = appendUnderHeading(current, targetHeading, line, {
					deduplicate: this.plugin.settings.deduplicate,
				});
				if (updated === current) {
					setStatus('Item already exists under that heading (deduplicated).');
					return;
				}
				await this.app.vault.modify(file, updated);
				new Notice(`Captured to ${file.basename} under ${targetHeading}.`);
				this.close();
			} catch {
				setStatus('Could not read or update the active note.', true);
			}
		};

		const actions = contentEl.createDiv({ cls: 'mcp-capture-actions' });
		const submitBtn = actions.createEl('button', {
			text: 'Append to note',
			cls: 'mod-cta',
			attr: { type: 'button', 'aria-label': 'Append captured item to active note' },
		});
		submitBtn.addEventListener('click', () => {
			void submitCapture();
		});

		const cancelBtn = actions.createEl('button', {
			text: 'Cancel',
			attr: { type: 'button', 'aria-label': 'Cancel capture' },
		});
		cancelBtn.addEventListener('click', () => this.close());

		this.keydownHandler = (evt: KeyboardEvent) => {
			if (evt.key === 'Escape') {
				evt.preventDefault();
				this.close();
			} else if (evt.key === 'Enter' && (evt.metaKey || evt.ctrlKey || document.activeElement === inputRef.el)) {
				evt.preventDefault();
				void submitCapture();
			}
		};
		contentEl.addEventListener('keydown', this.keydownHandler);
		inputRef.el?.focus();
	}

	onClose(): void {
		if (this.keydownHandler) {
			this.contentEl.removeEventListener('keydown', this.keydownHandler);
			this.keydownHandler = null;
		}
		this.contentEl.empty();
		this.onDispose();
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

		const statusEl = containerEl.createDiv({
			cls: 'mcp-capture-settings-status',
			attr: { role: 'status', 'aria-live': 'polite' },
		});

		new Setting(containerEl)
			.setName('Default capture heading')
			.setDesc('Heading under which MCP agents append new daily note items.')
			.addText((text) => {
				text
					.setPlaceholder('## Inbox')
					.setValue(this.plugin.settings.defaultHeading)
					.onChange(async (value) => {
						const normalized = normalizeHeading(value, '## Inbox');
						this.plugin.settings.defaultHeading = normalized;
						await this.plugin.saveSettings();
						statusEl.setText(`Default heading saved: ${normalized}`);
					});
				text.inputEl.setAttr('aria-label', 'Default capture heading');
			});

		new Setting(containerEl)
			.setName('Deduplicate repeated captures')
			.setDesc('Skip appending an item when an identical line already exists under the target heading.')
			.addToggle((toggle) => {
				toggle
					.setValue(this.plugin.settings.deduplicate)
					.onChange(async (value) => {
						this.plugin.settings.deduplicate = value;
						await this.plugin.saveSettings();
						statusEl.setText(value ? 'Deduplication enabled.' : 'Deduplication disabled.');
					});
			});

		renderProValueCard(containerEl, {
			pluginId: 'mcp-daily-note-capture',
			surface: 'settings',
			proFeatures: [
				'Route captured items under custom daily note headings',
				'Auto-tag captured tasks with source agent and timestamp',
				'Protect vault notes with strict append-only write guards',
			],
		});

		const links = containerEl.createDiv({ cls: 'pf-notemods-links' });
		links.createEl('a', {
			text: 'Free Obsidian web tools',
			href: PRO_TOOLS_URL,
			attr: { target: '_blank', rel: 'noopener noreferrer' },
		});
		links.createEl('span', { text: ' | ' });
		links.createEl('a', {
			text: 'Starter vaults',
			href: PRO_STARTER_VAULT_URL,
			attr: { target: '_blank', rel: 'noopener noreferrer' },
		});
		links.createEl('span', { text: ' | ' });
		links.createEl('a', {
			text: 'Monthly option ($9/mo, cancel anytime)',
			href: PRO_MONTHLY_CHECKOUT_URL,
			attr: { target: '_blank', rel: 'noopener noreferrer' },
		});
	}
}
