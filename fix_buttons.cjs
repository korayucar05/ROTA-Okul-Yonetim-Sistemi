const fs = require('fs');
let code = fs.readFileSync('src/components/SchedulePlannerModule.tsx', 'utf8');

const target1 = `onClick={() => autoDistribute()}`;
const target2 = `onClick={() => autoDistribute()}`;

// We will replace autoDistribute() calls and also add the "Optimizasyon Sihirbazı" button.

const replacement1 = `onClick={() => {
                          setSelectedScope("local");
                          setSelectedAlgorithm("backtracking");
                          setIsOptimizerOpen(true);
                        }}`;
                        
code = code.replace(target1, replacement1);
code = code.replace(target2, replacement1);

// Now let's inject a new button for "Tümünü Dağıt" (Optimizasyon Sihirbazı) in the viewType switch section, maybe near where we have the "Tekil İşlemler" header.
const headerTarget = `{/* Tekil İşlemler */}`;
const headerReplacement = `{/* Optimizasyon Sihirbazı */}
                <div className="flex flex-wrap gap-1.5 mb-2 border-b border-slate-100 pb-2">
                  <button
                    onClick={() => {
                      setSelectedScope("global");
                      setSelectedAlgorithm("backtracking");
                      setIsOptimizerOpen(true);
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm transition-all"
                  >
                    ✨ Akıllı Algoritma Sihirbazı (Tümünü Dağıt)
                  </button>
                </div>
                {/* Tekil İşlemler */}`;

if (code.includes(headerTarget)) {
  code = code.replace(headerTarget, headerReplacement);
}

fs.writeFileSync('src/components/SchedulePlannerModule.tsx', code);
console.log('Fixed buttons successfully');
