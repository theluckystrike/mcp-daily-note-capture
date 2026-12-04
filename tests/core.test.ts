import { describe, it, expect } from 'vitest';
import { formatCaptureLine, appendUnderHeading } from '../src/core';

describe('mcp-daily-note-capture core', () => {
	it('formats task and bullet capture lines', () => {
		expect(formatCaptureLine({ text: 'Ship v1.0.0', kind: 'task', timestamp: '10:30' })).toBe('- [ ] Ship v1.0.0 (10:30)');
		expect(formatCaptureLine({ text: 'Read MCP spec', kind: 'bullet' })).toBe('- Read MCP spec');
	});

	it('appends cleanly under an existing heading', () => {
		const doc = '# Daily\n\n## Inbox\n- Existing\n\n## Log\n- Done\n';
		const out = appendUnderHeading(doc, '## Inbox', '- [ ] New task');
		expect(out).toContain('- Existing\n- [ ] New task');
	});

	it('creates missing heading at end of note', () => {
		const out = appendUnderHeading('# Daily\n', '## Captures', '- Hello');
		expect(out).toContain('## Captures\n- Hello\n');
	});
});
