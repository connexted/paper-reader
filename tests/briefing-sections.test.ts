import { describe, expect, it } from 'vitest'
import { briefingSectionUrl, displayedSectionOrder, linkSectionHeadings } from '../src/server/briefing-sections.js'
import { renderBriefing } from '../src/server/email.js'
import type { BriefingSelection, Entry } from '../src/server/types.js'

const article = (id: string): Entry => ({
  id, feedId: 'feed/1', feedTitle: 'Example', feedUrl: 'https://example.com', title: `Title ${id}`, author: '', url: `https://example.com/${id}`,
  contentHtml: '', excerpt: '', publishedAt: '2026-09-01T06:00:00.000Z', timestamp: 1788242400000, read: false, starred: false,
  readingMinutes: 1, thumbnailUrl: '', kind: 'article',
})

const selection: BriefingSelection = {
  news: [
    { headline: 'Brief one', summary: 'S1', entryIds: ['a'], role: 'brief' },
    { headline: 'The lead', summary: 'S2', entryIds: ['b'], role: 'lead' },
    { headline: 'Brief two', summary: 'S3', entryIds: ['c'], role: 'brief' },
  ],
  worthNoticing: [],
  social: [],
}

describe('briefing section links', () => {
  it('builds section URLs with or without a public address', () => {
    expect(briefingSectionUrl('https://paper.test/', 'id 1', 2)).toBe('https://paper.test/?view=briefings&briefing=id%201&section=2')
    expect(briefingSectionUrl('', 'b1', 0)).toBe('/?view=briefings&briefing=b1&section=0')
  })

  it('follows the rendered order: lead first for editions, stored order for digests', () => {
    expect(displayedSectionOrder('morning', selection)).toEqual([1, 0, 2])
    expect(displayedSectionOrder('digest', selection)).toEqual([0, 1, 2])
  })

  it('links each edition heading to the section it shows', () => {
    const entries = new Map(['a', 'b', 'c'].map(id => [id, article(id)]))
    const rendered = renderBriefing({ kind: 'morning', cutoff: new Date('2026-09-01T07:30:00Z'), selection, entries,
      confirmUrl: 'https://paper.test/briefings/b1/confirm?token=x', sectionUrl: index => briefingSectionUrl('https://paper.test', 'b1', index) })
    const headings = rendered.html.match(/<h2\b[\s\S]*?<\/h2>/g) || []
    expect(headings).toHaveLength(3)
    expect(headings[0]).toContain('section=1')
    expect(headings[0]).toContain('The lead')
    expect(headings[1]).toContain('section=0')
    expect(headings[0]).toContain('target="_top"')
    expect(rendered.text).toContain('All articles: https://paper.test/?view=briefings&briefing=b1&section=1')
  })

  it('adds links to briefings stored without them', () => {
    const html = '<h2 class="paper-lead-title">The lead</h2><p>x</p><h2>Brief one</h2><h2>Brief two</h2>'
    const linked = linkSectionHeadings({ id: 'b1', kind: 'evening', html, selection }, '')
    expect(linked).toContain('<h2 class="paper-lead-title"><a href="/?view=briefings&amp;briefing=b1&amp;section=1"')
    expect(linked).toContain('section=0" target="_top" data-paper-section')
    expect(linkSectionHeadings({ id: 'b1', kind: 'evening', html: linked, selection }, '')).toBe(linked)
  })

  it('leaves HTML alone when headings and sections do not line up', () => {
    const html = '<h2>Only one</h2>'
    expect(linkSectionHeadings({ id: 'b1', kind: 'digest', html, selection }, '')).toBe(html)
  })
})
