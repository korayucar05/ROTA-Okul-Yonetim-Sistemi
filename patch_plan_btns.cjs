const fs = require('fs');
let code = fs.readFileSync('src/components/KelebekSystemAModule.tsx', 'utf8');

const targetBtns = `              {/* Button: Sınıf Dağılım Listesi */}
              <button
                type="button"
                className="w-20 h-10 sm:w-24 sm:h-11 rounded-2xl bg-violet-50 hover:bg-violet-100 border border-violet-100 hover:border-violet-200 flex flex-col items-center justify-center text-center p-1 text-violet-700 shadow-3xs transition-all cursor-pointer active:scale-95"
              >
                <Users className="w-3.5 h-3.5 text-violet-600 mb-0.5 shrink-0" />
                <p className="text-[9px] font-bold leading-none uppercase tracking-wider text-slate-400">Sınıf Dağılım</p>
                <p className="text-[10px] font-black mt-0.5 leading-none">Listesi</p>
              </button>

              {/* Button: Salon Yerleşim Planları */}
              <button
                type="button"
                className="w-20 h-10 sm:w-24 sm:h-11 rounded-2xl bg-violet-50 hover:bg-violet-100 border border-violet-100 hover:border-violet-200 flex flex-col items-center justify-center text-center p-1 text-violet-700 shadow-3xs transition-all cursor-pointer active:scale-95"
              >
                <DoorOpen className="w-3.5 h-3.5 text-violet-600 mb-0.5 shrink-0" />
                <p className="text-[9px] font-bold leading-none uppercase tracking-wider text-slate-400">Salon Yerleşim</p>
                <p className="text-[10px] font-black mt-0.5 leading-none">Planları</p>
              </button>`;

const replacementBtns = `              {/* Button: Sınıf Dağılım Listesi */}
              <button
                type="button"
                onClick={() => setPlanlarViewMode('sinif')}
                className={\`w-20 h-10 sm:w-24 sm:h-11 rounded-2xl flex flex-col items-center justify-center text-center p-1 shadow-3xs transition-all cursor-pointer active:scale-95 \${planlarViewMode === 'sinif' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-violet-50 hover:bg-violet-100 border border-violet-100 hover:border-violet-200 text-violet-700'}\`}
              >
                <Users className={\`w-3.5 h-3.5 mb-0.5 shrink-0 \${planlarViewMode === 'sinif' ? 'text-indigo-200' : 'text-violet-600'}\`} />
                <p className={\`text-[9px] font-bold leading-none uppercase tracking-wider \${planlarViewMode === 'sinif' ? 'text-indigo-200' : 'text-slate-400'}\`}>Sınıf Dağılım</p>
                <p className="text-[10px] font-black mt-0.5 leading-none">Listesi</p>
              </button>

              {/* Button: Salon Yerleşim Planları */}
              <button
                type="button"
                onClick={() => setPlanlarViewMode('salon')}
                className={\`w-20 h-10 sm:w-24 sm:h-11 rounded-2xl flex flex-col items-center justify-center text-center p-1 shadow-3xs transition-all cursor-pointer active:scale-95 \${planlarViewMode === 'salon' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-violet-50 hover:bg-violet-100 border border-violet-100 hover:border-violet-200 text-violet-700'}\`}
              >
                <DoorOpen className={\`w-3.5 h-3.5 mb-0.5 shrink-0 \${planlarViewMode === 'salon' ? 'text-indigo-200' : 'text-violet-600'}\`} />
                <p className={\`text-[9px] font-bold leading-none uppercase tracking-wider \${planlarViewMode === 'salon' ? 'text-indigo-200' : 'text-slate-400'}\`}>Salon Yerleşim</p>
                <p className="text-[10px] font-black mt-0.5 leading-none">Planları</p>
              </button>`;

if (code.includes(targetBtns)) {
  code = code.replace(targetBtns, replacementBtns);
  fs.writeFileSync('src/components/KelebekSystemAModule.tsx', code);
  console.log("Success btns");
} else {
  console.log("Target btns not found!");
}
