import { describe, it, expect } from 'vitest';
import { formatCaptureLine, appendUnderHeading, normalizeHeading } from '../src/core';
import {
	TIER2_CUTOFF_MS,
	PRO_VALUE_HEADLINE,
	PRO_SPONSOR_CHECKOUT_URL,
	PRO_MONTHLY_CHECKOUT_URL,
	PRO_MONTHLY_CTA_TEXT,
	isTier2ThresholdMet,
} from '../src/license/pro-value-card';

describe('mcp-daily-note-capture core', () => {
	it('formats task, bullet, and link capture lines without duplicate markers', () => {
		expect(formatCaptureLine({ text: 'Ship v1.0.0', kind: 'task', timestamp: '10:30' })).toBe('- [ ] Ship v1.0.0 (10:30)');
		expect(formatCaptureLine({ text: '- [ ] Already prefixed', kind: 'task' })).toBe('- [ ] Already prefixed');
		expect(formatCaptureLine({ text: 'Read MCP spec', kind: 'bullet', tags: ['mcp', '#docs'], source: 'cursor' })).toBe('- Read MCP spec #mcp #docs #cursor');
		expect(formatCaptureLine({ text: 'NoteMods', kind: 'link', url: 'https://notemods.com' })).toBe('- [NoteMods](https://notemods.com)');
	});

	it('handles nullish, empty, BOM, and URL-only capture inputs defensively', () => {
		expect(formatCaptureLine(null)).toBe('');
		expect(formatCaptureLine(undefined)).toBe('');
		expect(formatCaptureLine({ text: '   ' })).toBe('');
		expect(formatCaptureLine({ text: '', kind: 'link', url: 'https://notemods.com' })).toBe('- <https://notemods.com>');
		expect(formatCaptureLine({ text: '\ufeffLine 1\r\nLine 2', kind: 'bullet', tags: ['  ', '#a b'] })).toBe('- Line 1 Line 2 #a-b');
	});

	it('normalizes target headings safely with fallback', () => {
		expect(normalizeHeading('')).toBe('## Inbox');
		expect(normalizeHeading('   \n  ')).toBe('## Inbox');
		expect(normalizeHeading('Captures')).toBe('## Captures');
		expect(normalizeHeading('### Daily Log')).toBe('### Daily Log');
		expect(normalizeHeading('Inbox\nExtra')).toBe('## Inbox Extra');
	});

	it('appends cleanly under an existing heading and skips headings inside code fences', () => {
		const doc = '# Daily\n\n```markdown\n## Inbox\n```\n\n## Inbox\n- Existing\n\n## Log\n- Done\n';
		const out = appendUnderHeading(doc, '## Inbox', '- [ ] New task');
		expect(out).toContain('```markdown\n## Inbox\n```');
		expect(out).toContain('- Existing\n- [ ] New task');
	});

	it('handles tilde code fences, BOM, and CRLF line endings', () => {
		const doc = '\ufeff# Daily\r\n\r\n~~~\r\n## Inbox\r\n~~~\r\n\r\n## Inbox\r\n- First\r\n';
		const out = appendUnderHeading(doc, '## Inbox', '- Second');
		expect(out).toContain('~~~\n## Inbox\n~~~');
		expect(out).toContain('- First\n- Second\n');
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

describe('pro value card checkout configuration', () => {
	it('exposes $29 lifetime and $9/mo recurring checkout links and 278+ copy', () => {
		expect(PRO_SPONSOR_CHECKOUT_URL).toContain('tier_id=690565&frequency=one-time');
		expect(PRO_MONTHLY_CHECKOUT_URL).toContain('tier_id=690564&frequency=recurring');
		expect(PRO_MONTHLY_CTA_TEXT.toLowerCase()).toContain('cancel anytime');
		expect(PRO_VALUE_HEADLINE).toContain('278+');
		expect(PRO_SPONSOR_CHECKOUT_URL).not.toContain('666162');
		expect(PRO_MONTHLY_CHECKOUT_URL).not.toContain('666162');
	});

	it('enforces TIER2_CUTOFF_MS pricing thresholds accurately', () => {
		expect(TIER2_CUTOFF_MS).toBe(Date.parse('2026-12-04T00:00:00Z'));
		expect(isTier2ThresholdMet(15, true, TIER2_CUTOFF_MS - 1000)).toBe(true);
		expect(isTier2ThresholdMet(5, false, TIER2_CUTOFF_MS - 1000)).toBe(true);
		expect(isTier2ThresholdMet(15, true, TIER2_CUTOFF_MS)).toBe(false);
		expect(isTier2ThresholdMet(29, true, TIER2_CUTOFF_MS)).toBe(true);
		expect(isTier2ThresholdMet(9, false, TIER2_CUTOFF_MS)).toBe(true);
	});
});
