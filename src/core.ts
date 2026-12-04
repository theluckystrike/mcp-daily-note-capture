export interface CaptureItem {
	text: string;
	kind?: 'task' | 'bullet' | 'link';
	heading?: string;
	timestamp?: string;
}

export function formatCaptureLine(item: CaptureItem): string {
	const clean = (item.text || '').replace(/^\ufeff/, '').replace(/\r?\n/g, ' ').trim();
	if (!clean) return '';
	const prefix = item.kind === 'task' ? '- [ ] ' : '- ';
	const suffix = item.timestamp ? ` (${item.timestamp})` : '';
	return `${prefix}${clean}${suffix}`;
}

export function appendUnderHeading(noteBody: string, heading: string, line: string): string {
	if (!line) return noteBody;
	const normalized = (noteBody || '').replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
	const target = (heading || '').trim();
	if (!target) {
		return normalized.endsWith('\n') || !normalized ? `${normalized}${line}\n` : `${normalized}\n${line}\n`;
	}
	const lines = normalized.split('\n');
	const idx = lines.findIndex((l) => l.trim().toLowerCase() === target.toLowerCase());
	if (idx === -1) {
		const sep = normalized.trim().length > 0 ? '\n\n' : '';
		return `${normalized.trimEnd()}${sep}${target}\n${line}\n`;
	}
	let insertAt = idx + 1;
	while (insertAt < lines.length && !/^#{1,6}\s/.test(lines[insertAt])) {
		insertAt++;
	}
	while (insertAt > idx + 1 && lines[insertAt - 1].trim() === '') {
		insertAt--;
	}
	lines.splice(insertAt, 0, line);
	return lines.join('\n').replace(/\n*$/, '\n');
}
