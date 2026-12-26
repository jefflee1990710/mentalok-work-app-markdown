import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import Preview from '../src/Preview';

test('renders Markdown but no active HTML or URL-bearing elements', () => {
  const html = renderToStaticMarkup(<Preview text={'# Heading\n\n![img](https://example.org) [go](javascript:alert)\n\n<script>alert(1)</script>\n<img src="https://example.org">'} />);
  expect(html).toContain('<h1 id="heading-0">Heading</h1>');
  expect(html).not.toMatch(/<script|<img|href=|src=|example.org/);
});
