import {escapeHTML as e} from './lecture-wiki.js';

function formulaHTML(f) {
  return `<div class="formula-card"><div class="formula">${f.mathml.join('')}</div>
    <p>${e(f.symbols)}</p><p><b>계산 원리</b> ${e(f.derivation)}</p>
    ${f.workedMath ? '<div class="formula">'+f.workedMath.join('')+'</div>' : ''}
    <p class="formula-check"><b>검산</b> ${e(f.check)}</p></div>`;
}

function regionHTML(region,imageSrc,anchor) {
  if (!region) return '';
  const [x,y,w,h]=region;
  return `<details class="wiki-region"><summary>이 부분 확대</summary>
    <div style="aspect-ratio:${4*w}/${3*h}"><img src="${e(imageSrc)}" loading="lazy" decoding="async"
      style="width:${10000/w}%;left:${-100*x/w}%;top:${-100*y/h}%" alt="${e(anchor)} 확대"></div></details>`;
}

export function slideGuideHTML({page, equations, annotate, imageSrc, figureHTML, inserts={}}) {
  const paragraphs=page.body.split(/\n\s*\n/);
  const figures=[page.figure,...(page.figures||[])];
  const paragraph=text=>'<p>'+annotate(text)+'</p>';
  function render(part) {
    if (typeof part==='string') return paragraph(part);
    if ('body' in part) return paragraph(paragraphs[part.body]);
    if ('element' in part) return paragraph(page.elements[part.element][1]);
    if ('detail' in part) {
      const [title,body]=page.elements[part.detail];
      return '<details class="wiki-detail"><summary>'+e(title)+'</summary>'+paragraph(body)+'</details>';
    }
    if ('mathml' in part) return '<div class="formula wiki-source-formula">'+part.mathml.join('')+'</div>';
    if ('equation' in part) return formulaHTML(equations[part.equation]);
    if ('figure' in part) return figureHTML(figures[part.figure]);
    return inserts[part.insert] || '';
  }
  return page.reading.map(({anchor,region,parts})=>
    `<section class="wiki-annotation"><h4>${e(anchor)}</h4>${regionHTML(region,imageSrc,anchor)}${parts.map(render).join('')}</section>`
  ).join('');
}
