export interface CaptureItem {
	text: string;
	kind?: 'task' | 'bullet' | 'link';
	heading?: string;
	timestamp?: string;
	url?: string;
	tags?: string[];
	source?: string;
}

export interface AppendOptions {
	deduplicate?: boolean;
}

function normalizeTag(tag: string): string {
	if (typeof tag !== 'string') return '';
	const cleaned = tag.trim().replace(/^#+/, '').replace(/\s+/g, '-');
	return cleaned ? `#${cleaned}` : '';
}

function stripLeadingMarker(text: string): string {
	return text.replace(/^(?:[-*+]\s+\[[ xX]\]\s+|[-*+]\s+)/, '').trim();
}

export function normalizeHeading(heading: string | null | undefined, fallback = '## Inbox'): string {
	const raw = typeof heading === 'string' ? heading.replace(/^\ufeff/, '').replace(/\r?\n/g, ' ').trim() : '';
	if (!raw) return fallback;
	const parsed = parseHeadingLine(raw);
	return parsed ? parsed.raw : `## ${raw}`;
}

export function formatCaptureLine(item: CaptureItem | null | undefined): string {
	if (!item || typeof item !== 'object') return '';
	const raw = (typeof item.text === 'string' ? item.text : '').replace(/^\ufeff/, '').replace(/\r?\n/g, ' ').trim();
	const clean = stripLeadingMarker(raw);
	const cleanUrl = (typeof item.url === 'string' ? item.url : '').trim();
	if (!clean && !cleanUrl) return '';

	let body = clean;
	if (item.kind === 'link' && cleanUrl) {
		body = clean ? `[${clean}](${cleanUrl})` : `<${cleanUrl}>`;
	} else if (cleanUrl && !clean.includes(cleanUrl)) {
		body = clean ? `${clean} (${cleanUrl})` : `<${cleanUrl}>`;
	}

	const prefix = item.kind === 'task' ? '- [ ] ' : '- ';
	const cleanTimestamp = typeof item.timestamp === 'string' ? item.timestamp.trim() : '';
	const suffix = cleanTimestamp ? ` (${cleanTimestamp})` : '';
	const sourceTag = typeof item.source === 'string' && item.source.trim() ? normalizeTag(item.source) : '';
	const rawTags = Array.isArray(item.tags) ? item.tags : [];
	const tags = [...new Set([...rawTags.map(normalizeTag), sourceTag].filter(Boolean))];
	const tagSuffix = tags.length > 0 ? ` ${tags.join(' ')}` : '';
	return `${prefix}${body}${suffix}${tagSuffix}`;
}

function parseHeadingLine(line: string): { level: number; title: string; raw: string } | null {
	const match = /^(#{1,6})\s+(.+?)\s*#*$/.exec(line.trim());
	if (!match) return null;
	return { level: match[1].length, title: match[2].trim(), raw: line.trim() };
}

export function appendUnderHeading(
	noteBody: string,
	heading: string,
	line: string,
	options: AppendOptions = {},
): string {
	if (!line) return noteBody;
	const normalized = (noteBody || '').replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
	const target = (heading || '').trim();
	if (!target) {
		if (options.deduplicate && normalized.split('\n').some((l) => l.trim() === line.trim())) {
			return normalized.endsWith('\n') || !normalized ? normalized : `${normalized}\n`;
		}
		return normalized.endsWith('\n') || !normalized ? `${normalized}${line}\n` : `${normalized}\n${line}\n`;
	}

	const targetParsed = parseHeadingLine(target);
	const targetHeadingText = targetParsed ? targetParsed.raw : `## ${target}`;
	const targetTitleLower = (targetParsed ? targetParsed.title : target).toLowerCase();

	const lines = normalized.split('\n');
	let inFence = false;
	let fenceChar = '';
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
				fenceChar = '';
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
		const sep = normalized.trim().length > 0 ? '\n\n' : '';
		return `${normalized.trimEnd()}${sep}${targetHeadingText}\n${line}\n`;
	}

	let insertAt = idx + 1;
	inFence = false;
	fenceChar = '';
	while (insertAt < lines.length) {
		const trimmed = lines[insertAt].trim();
		const fenceMatch = /^(`{3,}|~{3,})/.exec(trimmed);
		if (fenceMatch) {
			if (!inFence) {
				inFence = true;
				fenceChar = fenceMatch[1][0];
			} else if (trimmed.startsWith(fenceChar.repeat(3))) {
				inFence = false;
				fenceChar = '';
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
				return lines.join('\n').replace(/\n*$/, '\n');
			}
		}
	}

	while (insertAt > idx + 1 && lines[insertAt - 1].trim() === '') {
		insertAt--;
	}
	lines.splice(insertAt, 0, line);
	return lines.join('\n').replace(/\n*$/, '\n');
}
