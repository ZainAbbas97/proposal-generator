function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function inlineFormat(value: string): string {
  return value
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

export function markdownToHtml(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const html: string[] = [];
  let inList = false;
  let inCode = false;

  for (const rawLine of lines) {
    const line = escapeHtml(rawLine);

    if (line.startsWith('```')) {
      if (!inCode) {
        html.push('<pre><code>');
      } else {
        html.push('</code></pre>');
      }
      inCode = !inCode;
      continue;
    }

    if (inCode) {
      html.push(`${line}\n`);
      continue;
    }

    if (line.trim().length === 0) {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      html.push('');
      continue;
    }

    if (line.startsWith('### ')) {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      html.push(`<h3>${inlineFormat(line.slice(4))}</h3>`);
      continue;
    }

    if (line.startsWith('## ')) {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      html.push(`<h2>${inlineFormat(line.slice(3))}</h2>`);
      continue;
    }

    if (line.startsWith('# ')) {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      html.push(`<h1>${inlineFormat(line.slice(2))}</h1>`);
      continue;
    }

    if (line.startsWith('- ') || /^\d+\.\s/.test(line)) {
      if (!inList) {
        html.push('<ul>');
        inList = true;
      }
      const itemText = line.replace(/^(-\s|\d+\.\s)/, '');
      html.push(`<li>${inlineFormat(itemText)}</li>`);
      continue;
    }

    if (inList) {
      html.push('</ul>');
      inList = false;
    }

    html.push(`<p>${inlineFormat(line)}</p>`);
  }

  if (inList) {
    html.push('</ul>');
  }

  if (inCode) {
    html.push('</code></pre>');
  }

  return html.join('\n');
}
