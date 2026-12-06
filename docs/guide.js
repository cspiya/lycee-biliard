const guide = document.querySelector('main');
const status = document.querySelector('#status');

function mathExtension(name, level, delimiter, pattern) {
  return {
    name,
    level,
    start(source) {
      const index = source.indexOf(delimiter);
      return index < 0 ? undefined : index;
    },
    tokenizer(source) {
      const match = pattern.exec(source);
      if (match) return { type: name, raw: match[0], math: match[1] };
    },
    renderer(token) {
      const element = document.createElement(level === 'block' ? 'div' : 'span');
      element.textContent = token.math;
      return element.outerHTML;
    },
  };
}

async function loadGuide() {
  const response = await fetch(guide.dataset.source);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  // Keep TeX backslashes and underscores intact through Markdown parsing.
  const parser = new marked.Marked({
    extensions: [
      mathExtension('displayMath', 'block', '$$', /^(\$\$[\s\S]+?\$\$)[ \t]*(?:\n|$)/),
      mathExtension('inlineMath', 'inline', '$', /^(\$\$[^\n]+?\$\$|\$(?!\$)[^$\n]+\$)/),
    ],
  });
  guide.innerHTML = parser.parse(await response.text());
  renderMathInElement(guide, {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '$', right: '$', display: false },
    ],
    throwOnError: false,
  });
  status.hidden = true;
}

loadGuide().catch((error) => {
  status.textContent = status.dataset.error;
  console.error(error);
});
