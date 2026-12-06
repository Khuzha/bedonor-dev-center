'use client';

import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import markup from 'react-syntax-highlighter/dist/esm/languages/prism/markup';
import yaml from 'react-syntax-highlighter/dist/esm/languages/prism/yaml';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';

SyntaxHighlighter.registerLanguage('yaml', yaml);
SyntaxHighlighter.registerLanguage('markup', markup);

export function CodeBlock({ code, language }: { code: string; language: 'yaml' | 'markup' }) {
  return (
    <SyntaxHighlighter language={language} style={oneLight} customStyle={{ margin: 0, maxHeight: 560, fontSize: 12, background: 'transparent' }}>
      {code}
    </SyntaxHighlighter>
  );
}
