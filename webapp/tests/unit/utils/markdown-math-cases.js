/**
 * @name            jPulse Framework / WebApp / Tests / Unit / Utils / Markdown Math Cases
 * @tagline         Shared case table for the markdown math dollar rule
 * @description     Each case: input markdown and the math spans expected from findSpans and from marked
 * @file            webapp/tests/unit/utils/markdown-math-cases.js
 * @repository      https://github.com/jpulse-net/jpulse-framework
 * @author          Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @copyright       2025-2026 Peter Thoeny, https://twiki.org & https://github.com/peterthoeny/
 * @license         BUSL-1.1 -- see LICENSE file; for commercial use: team@jpulse.net
 * @genai           80%, Devin
 */

const i = (tex, display = false) => ({ tex, display, block: false });
const b = (tex) => ({ tex, display: true, block: true });

export const mathCases = [
    { name: 'inline math', input: 'a $x^2$ b', spans: [i('x^2')] },
    { name: 'dollar amounts stay text', input: 'costs $5 and $10 today', spans: [] },
    { name: 'dollar amount at end', input: 'it costs $5', spans: [] },
    { name: 'letter before dollar', input: 'a$x$ b', spans: [] },
    { name: 'digit before dollar', input: '5$x$ b', spans: [] },
    { name: 'unicode letter before dollar', input: 'é$x$ b', spans: [] },
    { name: 'parenthesis around math', input: '($x$)', spans: [i('x')] },
    { name: 'math inside strong', input: '**$x$**', spans: [i('x')] },
    { name: 'math then period', input: 'so $x$.', spans: [i('x')] },
    { name: 'display inline', input: '$$E=mc^2$$', spans: [i('E=mc^2', true)] },
    { name: 'escaped dollar', input: 'pay \\$5 now', spans: [] },
    { name: 'escaped dollar not closing', input: '$a \\$ b$ c', spans: [i('a \\$ b')] },
    { name: 'span at line start', input: '$a$ is first', spans: [i('a')] },
    { name: 'span at line end', input: 'last is $a$', spans: [i('a')] },
    { name: 'two spans on one line', input: '$a$ and $b$ end', spans: [i('a'), i('b')] },
    { name: 'spaces trimmed', input: 'x $ a+b $ y', spans: [i('a+b')] },
    { name: 'unclosed dollar', input: 'x $a b', spans: [] },
    { name: 'three dollars', input: '$$$a$$$', spans: [] },
    { name: 'underscores inside math', input: '$a_b * c_d$ ok', spans: [i('a_b * c_d')] },
    { name: 'block math', input: 'text\n\n$$\na+b\n$$\n\nafter', spans: [b('a+b')] },
    { name: 'block math multi line', input: '$$\na\nb\n$$', spans: [b('a\nb')] },
    { name: 'block math trailing spaces', input: '$$  \nx\n$$ \t\n', spans: [b('x')] },
    { name: 'unclosed block', input: '$$\nx\ny', spans: [] },
    { name: 'single dollar line is no block', input: '$\nx\n$', spans: [] },
    { name: 'fenced code', input: '```\n$x$\n```\n$y$', spans: [i('y')] },
    { name: 'tilde fence', input: '~~~\n$x$\n~~~\n$y$', spans: [i('y')] },
    { name: 'indented code', input: 'para\n\n    $x$\n\n$y$', spans: [i('y')] },
    { name: 'inline code', input: '`$x$` and $y$', spans: [i('y')] },
    { name: 'link destination', input: '[a](http://e.com/$x$) $y$', spans: [i('y')] },
    { name: 'autolink', input: '<http://e.com/$x$> $y$', spans: [i('y')] },
    { name: 'html tag attribute', input: '<span title="$x$">a</span> $y$', spans: [i('y')] },
    { name: 'math in list item', input: '- item $x$ here\n- two', spans: [i('x')] },
    { name: 'math in table cell', input: '| a | b |\n|---|---|\n| $x$ | y |', spans: [i('x')] }
];
