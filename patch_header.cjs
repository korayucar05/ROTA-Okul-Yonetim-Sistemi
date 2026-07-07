const fs = require('fs');
let code = fs.readFileSync('src/components/KelebekSystemAModule.tsx', 'utf8');

const targetHeader = `        <div className="flex flex-wrap items-center gap-2 bg-white/80 backdrop-blur-xs p-1.5 rounded-2xl border border-slate-100 shadow-xs">
          <span className="text-xs font-black text-slate-400 uppercase tracking-wider pl-2 pr-1">Dönem:</span>
          <select
            value={selectedTerm}
            onChange={(e) => setSelectedTerm(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-extrabold text-slate-700 focus:outline-none focus:border-violet-500 cursor-pointer"
          >
            <option value="1. Dönem">1. Dönem</option>
            <option value="2. Dönem">2. Dönem</option>
          </select>

          <span className="text-xs font-black text-slate-400 uppercase tracking-wider px-1">Yazılı:</span>
          <select
            value={selectedExamNo}
            onChange={(e) => setSelectedExamNo(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-extrabold text-slate-700 focus:outline-none focus:border-violet-500 cursor-pointer"
          >
            <option value="1. Yazılı">1. Yazılı</option>
            <option value="2. Yazılı">2. Yazılı</option>
            <option value="3. Yazılı">3. Yazılı</option>
          </select>

          <span className="text-xs font-black text-slate-800 pr-2 pl-1">Planı</span>
        </div>`;

const replacementHeader = ``;

if (code.includes(targetHeader)) {
  code = code.replace(targetHeader, replacementHeader);
  fs.writeFileSync('src/components/KelebekSystemAModule.tsx', code);
  console.log("Success header");
} else {
  console.log("Target header not found!");
}
