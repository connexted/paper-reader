import type { BriefingRecord } from './db.js'
import type { BriefingSelection } from './types.js'
import { escapeHtml } from './text.js'

/** Paper page that lists the articles behind one briefing section. */
export function briefingSectionUrl(base: string, briefingId: string, index: number): string {
  return `${base.replace(/\/$/, '')}/?view=briefings&briefing=${encodeURIComponent(briefingId)}&section=${index}`
}

/**
 * Indexes into selection.news in the order the HTML shows the sections.
 * Morning and evening editions put the lead first; digests keep their order.
 */
export function displayedSectionOrder(kind: BriefingRecord['kind'], selection: BriefingSelection): number[] {
  const indexes = selection.news.map((_, index) => index)
  if (kind === 'digest') return indexes
  return indexes.sort((a, b) => Number(selection.news[b].role === 'lead') - Number(selection.news[a].role === 'lead'))
}

/** Heading text (already escaped) wrapped in a link to its section page. */
export function sectionHeadingLink(innerHtml: string, url: string): string {
  // target=_top leaves the sandboxed preview frame in Paper; mail clients open a browser.
  return `<a href="${escapeHtml(url)}" target="_top" data-paper-section title="Read the articles behind this section" style="color:inherit;text-decoration:underline;text-decoration-thickness:1px;text-decoration-color:#c9c4b8;text-underline-offset:4px">${innerHtml}</a>`
}

/**
 * Adds section links to briefings stored before headings were linked.
 * Leaves the HTML untouched when it already has links or the headings do not
 * line up with the stored sections.
 */
export function linkSectionHeadings(record: Pick<BriefingRecord, 'id' | 'kind' | 'html' | 'selection'>, base: string): string {
  if (record.html.includes('data-paper-section')) return record.html
  const order = displayedSectionOrder(record.kind, record.selection)
  const headings = record.html.match(/<h2\b[^>]*>[\s\S]*?<\/h2>/g) || []
  if (!order.length || headings.length !== order.length) return record.html
  let position = 0
  return record.html.replace(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/g, (match, attributes: string, inner: string) => {
    const index = order[position++]
    if (index === undefined || /<a\b/i.test(inner)) return match
    return `<h2${attributes}>${sectionHeadingLink(inner, briefingSectionUrl(base, record.id, index))}</h2>`
  })
}
