import { describe, it, expect } from 'vitest';
import { formatCaptureLine, appendUnderHeading } from '../src/core';

describe('mcp-daily-note-capture core', () => {
	it('formats task, bullet, and link capture lines without duplicate markers', () => {
		expect(formatCaptureLine({ text: 'Ship v1.0.0', kind: 'task', timestamp: '10:30' })).toBe('- [ ] Ship v1.0.0 (10:30)');
		expect(formatCaptureLine({ text: '- [ ] Already prefixed', kind: 'task' })).toBe('- [ ] Already prefixed');
		expect(formatCaptureLine({ text: 'Read MCP spec', kind: 'bullet', tags: ['mcp', '#docs'], source: 'cursor' })).toBe('- Read MCP spec #mcp #docs #cursor');
		expect(formatCaptureLine({ text: 'NoteMods', kind: 'link', url: 'https://notemods.com' })).toBe('- [NoteMods](https://notemods.com)');
	});

	it('appends cleanly under an existing heading and skips headings inside code fences', () => {
		const doc = '# Daily\n\n```markdown\n## Inbox\n```\n\n## Inbox\n- Existing\n\n## Log\n- Done\n';
		const out = appendUnderHeading(doc, '## Inbox', '- [ ] New task');
		expect(out).toContain('```markdown\n## Inbox\n```');
		expect(out).toContain('- Existing\n- [ ] New task');
	});

	it('deduplicates repeated captures when deduplicate option is enabled', () => {
		const doc = '# Daily\n\n## Inbox\n- [ ] New task\n';
		const out = appendUnderHeading(doc, 'Inbox', '- [ ] New task', { deduplicate: true });
		expect(out.match(/- \[ \] New task/g)).toHaveLength(1);
	});

	it('creates missing heading at end of note', () => {
		const out = appendUnderHeading('# Daily\n', '## Captures', '- Hello');
		expect(out).toContain('## Captures\n- Hello\n');
	});
});
