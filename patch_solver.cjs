const fs = require('fs');
let code = fs.readFileSync('src/utils/schedulingSolvers.ts', 'utf8');

const replacement1 = `export interface SolverCallbacks {
  onProgress?: (progress: number, unplacedCount: number, unplacedDetails: any[]) => void;
  shouldPause?: () => Promise<void>;
  shouldCancel?: () => boolean;
}

export async function runOptimizationSolver(`;

code = code.replace('export function runOptimizationSolver(', replacement1);

code = code.replace(
  'unwantedTeacherDays: Record<string, string[]>',
  'unwantedTeacherDays: Record<string, string[]>, callbacks?: SolverCallbacks'
);

code = code.replace(
  '): SolverResult {',
  '): Promise<SolverResult> {'
);

fs.writeFileSync('src/utils/schedulingSolvers.ts', code);
console.log('Patched solver signature');
