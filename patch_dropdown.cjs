const fs = require('fs');
let code = fs.readFileSync('src/components/SchedulePlannerModule.tsx', 'utf8');

const targetState = `  const [selectedAlgorithm, setSelectedAlgorithm] = useState<
    | "genetic"
    | "annealing"
    | "tabu"
    | "ortools"
    | "optaplanner"
    | "backtracking"
    | "gemini"
  >("backtracking");`;

const replacementState = `  const [selectedAlgorithm, setSelectedAlgorithm] = useState<
    | "deep-csp"
    | "genetic"
    | "annealing"
    | "tabu"
    | "ortools"
    | "optaplanner"
    | "backtracking"
    | "gemini"
  >("deep-csp");`;

if (code.includes(targetState)) {
  code = code.replace(targetState, replacementState);
  console.log("Patched state");
} else {
  console.log("State Target not found");
}

const targetSelect = `                    <select
                      value={selectedAlgorithm}
                      onChange={(e) =>
                        setSelectedAlgorithm(e.target.value as any)
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-indigo-500"
                    >
                      <option value="backtracking">
                        Geriye Dönük Akıllı Dağıtım (Backtracking & Rip-up)
                      </option>
                      <option value="genetic">`;

const replacementSelect = `                    <select
                      value={selectedAlgorithm}
                      onChange={(e) =>
                        setSelectedAlgorithm(e.target.value as any)
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-indigo-500"
                    >
                      <option value="deep-csp">
                        Gelişmiş Yapay Zeka - Deep CSP (Önerilen)
                      </option>
                      <option value="backtracking">
                        Klasik Geriye Dönük (Backtracking)
                      </option>
                      <option value="genetic">`;

if (code.includes(targetSelect)) {
  code = code.replace(targetSelect, replacementSelect);
  console.log("Patched select");
} else {
  console.log("Select Target not found");
}

fs.writeFileSync('src/components/SchedulePlannerModule.tsx', code);
