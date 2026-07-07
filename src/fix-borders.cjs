const fs = require('fs');
let file = 'src/components/DisciplineModule.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/className="bg-white mx-auto shadow-sm border border-slate-200"/g, 'className="bg-white mx-auto"');
content = content.replace(/className="bg-white text-black p-12 shadow-2xl rounded-sm w-\[210mm\] min-h-\[297mm\] flex flex-col justify-between font-serif animate-fadeIn"/g, 'className="bg-white text-black p-12 w-[210mm] min-h-[297mm] flex flex-col justify-between font-serif animate-fadeIn"');

fs.writeFileSync(file, content);
