// Minimal deterministic PDF writer. ASCII text, built-in Helvetica, no external dependencies.
export function buildPDF(title,lines){
 const ascii=s=>String(s).normalize('NFKD').replace(/[^\x20-\x7E]/g,'-');
 const esc=s=>ascii(s).replace(/([\\()])/g,'\\$1');
 const wrap=s=>{const words=ascii(s).split(/\s+/),out=[];let line='';for(const word of words){if(line&&line.length+word.length+1>90){out.push(line);line=''}line+=(line?' ':'')+word}if(line)out.push(line);return out.length?out:['']};
 const all=lines.flatMap(wrap),pages=[];for(let i=0;i<Math.max(1,all.length);i+=43)pages.push(all.slice(i,i+43));
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'];const kids=[];
 for(let i=0;i<pages.length;i++){const id=objects.length+1; kids.push(id+' 0 R');const stream=['0.06 0.08 0.12 rg 0 716 612 76 re f','BT /F2 19 Tf 1 1 1 rg 40 754 Td ('+esc(title)+') Tj ET','BT /F1 10 Tf 1 .68 .4 rg 40 734 Td (MOONSHINE CAPITAL / DISTILLED FUNDING) Tj ET','BT /F1 10 Tf 0.1 0.13 0.18 rg 40 688 Td 14 TL',...pages[i].map((l,j)=>(j?'T* ':'')+'('+esc(l)+') Tj'),'ET','BT /F1 9 Tf 0.3 0.35 0.4 rg 40 32 Td (Illustrative estimates - not guaranteed savings | Page '+(i+1)+' of '+pages.length+') Tj ET'].join('\n');objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(id+1)+' 0 R >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream');}
 objects[1]='<< /Type /Pages /Count '+pages.length+' /Kids ['+kids.join(' ')+'] >>';let pdf='%PDF-1.4\n',offsets=[0];objects.forEach((o,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});const xref=pdf.length;pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return pdf;
}
