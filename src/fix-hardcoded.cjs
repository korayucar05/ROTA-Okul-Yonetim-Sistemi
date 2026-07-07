const fs = require('fs');

let disc = fs.readFileSync('src/components/DisciplineModule.tsx', 'utf8');

disc = disc.replace(/T\.C\.<br>\s*ORDU VALİLİĞİ<br>\s*\$\{schoolNameLine\.toUpperCase\(\)\}/g, '${getHeaderLines().map(l => l.toUpperCase()).join("<br>")}');

fs.writeFileSync('src/components/DisciplineModule.tsx', disc);

let st = fs.readFileSync('src/components/StudentRegisterForm.tsx', 'utf8');
st = st.replace(/\{schoolHeader\[1\] \|\| "ORDU VALİLİĞİ"\}/g, '{schoolHeader[1] || ""}');
st = st.replace(/\{schoolHeader\[2\] \|\| "ORDU LİSESİ MÜDÜRLÜĞÜ"\}/g, '{schoolHeader[2] || ""}');
fs.writeFileSync('src/components/StudentRegisterForm.tsx', st);
