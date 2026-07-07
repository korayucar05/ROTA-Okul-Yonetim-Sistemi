const fs = require('fs');
let code = fs.readFileSync('src/components/SchedulePlannerModule.tsx', 'utf8');

const target1 = `onClick={() => {
                          setSelectedScope("local");
                          setSelectedAlgorithm("backtracking");
                          setIsOptimizerOpen(true);
                        }}
                        className="bg-rose-50`;

const target2 = `onClick={() => {
                          setSelectedScope("local");
                          setSelectedAlgorithm("backtracking");
                          setIsOptimizerOpen(true);
                        }}
                        className="bg-indigo-50`;

if (code.includes('✨ Akıllı Algoritma Sihirbazı (Tümünü Dağıt)')) {
  console.log('Buttons already added!');
}

