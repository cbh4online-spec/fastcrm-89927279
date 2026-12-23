import{o as e}from"./rolldown-runtime-C0FnF6B9.js";import{t}from"./react-eq8zrF0J.js";import{t as n}from"./jsx-runtime-BdxMnOeJ.js";import{t as r}from"./download-DIjXuZ9H.js";import{t as i}from"./printer-BpnMHokm.js";import{t as a}from"./qr-code-D4wIcvy1.js";import{t as o}from"./button-BM1-BEIE.js";import{a as s,c,n as l,t as u}from"./dialog-BOTAubTW.js";import{a as d,n as f,o as p,t as m}from"./card-CiDHflg6.js";import{t as h}from"./lib-CnKcJ6cv.js";var g=e(t(),1),_=n();function v(e,t){switch(e){case`site`:return`/dashboard/security/sites/${t}`;case`system`:return`/dashboard/security/systems/${t}`;case`device`:return`/dashboard/security/equipment/${t}`;default:return`/dashboard/security/${e}/${t}`}}var y={sm:96,md:160,lg:256};function b({entityType:e,entityId:t,label:n,sublabel:b,baseUrl:x,size:S=`md`,inline:C=!1}){let[w,T]=(0,g.useState)(!1),E=(0,g.useRef)(null),D=`${x||window.location.origin}${v(e,t)}`,O=y[S],k={site:`Local`,system:`Sistema`,device:`Dispositivo`},A=()=>{let e=E.current;if(!e)return;let t=window.open(``,`_blank`);t&&(t.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>QR Code - ${n}</title>
        <style>
          body { font-family: system-ui, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; }
          .qr-card { text-align: center; padding: 32px; border: 2px solid #e5e7eb; border-radius: 12px; max-width: 320px; }
          .qr-card h3 { margin: 16px 0 4px; font-size: 16px; }
          .qr-card p { margin: 0; color: #6b7280; font-size: 12px; }
          .qr-card .type { display: inline-block; background: #f3f4f6; padding: 2px 8px; border-radius: 4px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px; }
          .qr-card .id { font-family: monospace; font-size: 9px; color: #9ca3af; margin-top: 8px; word-break: break-all; }
          svg { display: block; margin: 0 auto; }
          @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
        </style>
      </head>
      <body>
        ${e.innerHTML}
        <script>window.onload = function() { window.print(); window.close(); }<\/script>
      </body>
      </html>
    `),t.document.close())},j=()=>{let n=E.current?.querySelector(`svg`);if(!n)return;let r=new XMLSerializer().serializeToString(n),i=new Blob([r],{type:`image/svg+xml`}),a=URL.createObjectURL(i),o=document.createElement(`a`);o.href=a,o.download=`qr-${e}-${t.slice(0,8)}.svg`,o.click(),URL.revokeObjectURL(a)};return C?(0,_.jsxs)(m,{children:[(0,_.jsx)(d,{className:`pb-2`,children:(0,_.jsxs)(p,{className:`text-base flex items-center gap-2`,children:[(0,_.jsx)(a,{className:`h-4 w-4`}),` QR Code`]})}),(0,_.jsxs)(f,{className:`flex flex-col items-center gap-3`,children:[(0,_.jsx)(`div`,{ref:E,children:(0,_.jsxs)(`div`,{className:`qr-card`,children:[(0,_.jsx)(`span`,{className:`type`,children:k[e]||e}),(0,_.jsx)(h,{value:D||``,size:O,level:`M`}),(0,_.jsx)(`h3`,{children:n}),b&&(0,_.jsx)(`p`,{children:b}),(0,_.jsx)(`p`,{className:`id`,children:t.slice(0,8)})]})}),(0,_.jsxs)(`div`,{className:`flex gap-2`,children:[(0,_.jsxs)(o,{variant:`outline`,size:`sm`,className:`gap-1.5`,onClick:A,children:[(0,_.jsx)(i,{className:`h-3.5 w-3.5`}),` Imprimir`]}),(0,_.jsxs)(o,{variant:`outline`,size:`sm`,className:`gap-1.5`,onClick:j,children:[(0,_.jsx)(r,{className:`h-3.5 w-3.5`}),` SVG`]})]})]})]}):(0,_.jsxs)(_.Fragment,{children:[(0,_.jsxs)(o,{variant:`outline`,size:`sm`,className:`gap-1.5`,onClick:()=>T(!0),children:[(0,_.jsx)(a,{className:`h-3.5 w-3.5`}),` QR Code`]}),(0,_.jsx)(u,{open:w,onOpenChange:T,children:(0,_.jsxs)(l,{className:`max-w-sm`,children:[(0,_.jsx)(s,{children:(0,_.jsxs)(c,{className:`flex items-center gap-2`,children:[(0,_.jsx)(a,{className:`h-4 w-4`}),` QR Code — `,k[e]]})}),(0,_.jsx)(`div`,{className:`flex flex-col items-center gap-4`,ref:E,children:(0,_.jsxs)(`div`,{className:`qr-card`,style:{textAlign:`center`},children:[(0,_.jsx)(`div`,{className:`mb-3`,children:(0,_.jsx)(`span`,{className:`text-[10px] uppercase tracking-wider font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded-xs`,children:k[e]})}),(0,_.jsx)(h,{value:D||``,size:200,level:`M`}),(0,_.jsx)(`h3`,{className:`mt-3 font-semibold text-sm`,children:n}),b&&(0,_.jsx)(`p`,{className:`text-xs text-muted-foreground`,children:b}),(0,_.jsx)(`p`,{className:`text-[9px] text-muted-foreground font-mono mt-2`,children:t.slice(0,8)})]})}),(0,_.jsxs)(`div`,{className:`flex justify-center gap-2`,children:[(0,_.jsxs)(o,{variant:`outline`,size:`sm`,className:`gap-1.5`,onClick:A,children:[(0,_.jsx)(i,{className:`h-3.5 w-3.5`}),` Imprimir`]}),(0,_.jsxs)(o,{variant:`outline`,size:`sm`,className:`gap-1.5`,onClick:j,children:[(0,_.jsx)(r,{className:`h-3.5 w-3.5`}),` SVG`]})]})]})})]})}function x({items:e,entityType:t}){let n={site:`Local`,system:`Sistema`,device:`Dispositivo`};return e.length===0?null:(0,_.jsxs)(o,{variant:`outline`,size:`sm`,className:`gap-1.5`,onClick:()=>{let r=window.open(``,`_blank`);if(!r)return;let i=e.map(e=>{let r=`${window.location.origin}${v(t,e.id)}`;return`
        <div class="qr-label">
          <span class="type">${n[t]}</span>
          <div class="qr-placeholder" data-url="${r}" data-id="${e.id.slice(0,8)}"></div>
          <h4>${e.label}</h4>
          ${e.sublabel?`<p>${e.sublabel}</p>`:``}
          <span class="code">${e.id.slice(0,8)}</span>
        </div>
      `}).join(``);r.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>QR Codes - ${n[t]}</title>
        <script src="https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js"><\/script>
        <style>
          body { font-family: system-ui, sans-serif; margin: 20px; }
          .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
          .qr-label { text-align: center; padding: 16px; border: 1px solid #d1d5db; border-radius: 8px; break-inside: avoid; }
          .qr-label h4 { margin: 8px 0 2px; font-size: 11px; }
          .qr-label p { margin: 0; color: #6b7280; font-size: 9px; }
          .qr-label .type { display: inline-block; background: #f3f4f6; padding: 1px 6px; border-radius: 3px; font-size: 8px; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px; }
          .qr-label .code { font-family: monospace; font-size: 8px; color: #9ca3af; }
          canvas { display: block; margin: 0 auto; }
          @media print { .grid { grid-template-columns: repeat(3, 1fr); } }
        </style>
      </head>
      <body>
        <div class="grid">${i}</div>
        <script>
          document.querySelectorAll('.qr-placeholder').forEach(function(el) {
            var canvas = document.createElement('canvas');
            QRCode.toCanvas(canvas, el.dataset.url, { width: 120, margin: 1 }, function() {});
            el.appendChild(canvas);
          });
          setTimeout(function() { window.print(); }, 500);
        <\/script>
      </body>
      </html>
    `),r.document.close()},children:[(0,_.jsx)(i,{className:`h-3.5 w-3.5`}),` Imprimir QR (`,e.length,`)`]})}export{b as n,x as t};