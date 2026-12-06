import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Markdown } from './Markdown';

describe('Markdown', () => {
  it('renders emphasis, lists and code that grill text uses', () => {
    const html = renderToStaticMarkup(<Markdown>{'**bold** and `code`\n\n- one\n- two'}</Markdown>);
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<code>code</code>');
    expect(html).toContain('<li>one</li>');
  });
  it('never renders raw HTML from the text', () => {
    const html = renderToStaticMarkup(<Markdown>{'<img src=x onerror=alert(1)> <script>alert(1)</script>'}</Markdown>);
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<script');
  });
  it('inline mode keeps paragraphs out of the markup so it can sit in a label', () => {
    const html = renderToStaticMarkup(<Markdown inline>{'Use **pnpm**'}</Markdown>);
    expect(html).not.toContain('<p>');
    expect(html).toContain('<strong>pnpm</strong>');
  });
});
