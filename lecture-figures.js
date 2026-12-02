(() => {
  'use strict';
  const svgNS = 'http://www.w3.org/2000/svg';
  function graphic(data) {
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 460 192');
    svg.setAttribute('aria-hidden', 'true');
    function draw(tag, attributes, label) {
      const node = document.createElementNS(svgNS, tag);
      for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
      if (label !== undefined) node.textContent = label;
      svg.append(node);
    }
    const left = 62, right = 424, top = 16, bottom = 142;
    const matrix = data.type === 'matrix', bars = data.type === 'bar';
    const points = data.rows.map((r,i) => [matrix ? +r[1] : bars ? i : +r[0], +(matrix ? r[2] : r[1])]);
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const minX = matrix || data.type === 'step' ? 0 : Math.min(...xs) - (bars ? 0.5 : 0);
    const maxX = Math.max(...xs) + (bars ? 0.5 : matrix ? 0.2 : 0);
    const minY = Math.min(0, ...ys), maxY = Math.max(...ys, 1);
    const x = n => left+(n-minX)/(maxX-minX)*(right-left);
    const y = n => bottom-(n-minY)/(maxY-minY)*(bottom-top);
    const line = (x1,y1,x2,y2,extra={}) => draw('line',{x1,y1,x2,y2,stroke:'currentColor',...extra});
    const label = (px,py,value,anchor='middle') => draw('text',{x:px,y:py,'text-anchor':anchor},value);
    line(left,top,left,bottom); line(left,y(0),right,y(0));
    for (const tick of new Set([minY, 0, maxY])) label(left-7,y(tick)+4,tick,'end');
    if (matrix) {
      line(x(1),top,x(1),bottom,{'stroke-dasharray':'4 4'}); line(left,y(10),right,y(10),{'stroke-dasharray':'4 4'});
      label(x(1),bottom+18,'1'); label(left-7,y(10)+4,'10','end');
    }
    let path = '';
    points.forEach(([a,b],i) => {
      const px=x(a),py=y(b);
      if (bars) draw('rect',{x:px-14,y:Math.min(py,y(0)),width:28,height:Math.max(1,Math.abs(py-y(0))),fill:'currentColor',opacity:0.75});
      else {
        if (data.type === 'step') path += (i ? ' H'+px : 'M'+left+' '+y(0)+' H'+px)+' V'+py;
        else path += (i?' L':'M')+px+' '+py;
        draw('circle',{cx:px,cy:py,r:4,fill:'currentColor'});
      }
      if(matrix) label(px+8,py+4,data.rows[i][0],'start');
      else label(px,bottom+18,data.rows[i][0]);
    });
    if (!matrix && !bars) draw('path',{d:path,fill:'none',stroke:'currentColor','stroke-width':2});
    label((left+right)/2,184,matrix ? data.columns[1] : data.columns[0]);
    label(left-4,10,data.columns.at(-1),'start');
    return svg;
  }
  window.renderLectureFigure = (host,data) => {
    host.replaceChildren(); host.hidden = !data;
    if (!data) return;
    const caption=document.createElement('figcaption'); caption.textContent=data.caption;
    host.append(caption);
    if(data.type!=='table') host.append(graphic(data));
    const table=document.createElement('table'), head=table.createTHead().insertRow(), body=table.createTBody();
    table.setAttribute('aria-label',data.caption);
    data.columns.forEach(name=>{const th=document.createElement('th'); th.scope='col'; th.textContent=name; head.append(th);});
    data.rows.forEach(row=>{const tr=body.insertRow(); row.forEach(value=>{tr.insertCell().textContent=value;});});
    host.append(table);
  };
})();
