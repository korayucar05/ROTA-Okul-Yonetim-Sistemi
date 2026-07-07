const fs = require('fs');
let code = fs.readFileSync('src/utils/schedulingSolvers.ts', 'utf8');

// First replace the runOptimizationSolver signature
const targetSig = `export function runOptimizationSolver(
  config: SolverConfig,
  currentSchedule: Record<string, any>,
  classrooms: Classroom[],
  teachers: Teacher[],
  courses: Course[],
  unwantedTeacherDays: Record<string, string[]>
): SolverResult {`;

const replSig = `export interface SolverCallbacks {
  onProgress?: (progress: number, unplacedCount: number, unplacedDetails: any[]) => void;
  shouldPause?: () => Promise<void>;
  shouldCancel?: () => boolean;
}

export async function runOptimizationSolver(
  config: SolverConfig,
  currentSchedule: Record<string, any>,
  classrooms: Classroom[],
  teachers: Teacher[],
  courses: Course[],
  unwantedTeacherDays: Record<string, string[]>,
  callbacks?: SolverCallbacks
): Promise<SolverResult> {`;

code = code.replace(targetSig, replSig);

// Then patch runCspBacktracking
const targetRunCsp = `    const runCspBacktracking = (
      initialBlocks: BlockToPlace[],
      maxCspSteps: number
    ): Record<string, any> | null => {`;

const replRunCsp = `    const runCspBacktracking = async (
      initialBlocks: BlockToPlace[],
      maxCspSteps: number
    ): Promise<Record<string, any> | null> => {`;
code = code.replace(targetRunCsp, replRunCsp);

// Then patch solve
const targetSolve = `      const solve = (
        unplaced: BlockToPlace[],
        sched: Record<string, any>
      ): Record<string, any> | null => {
        totalSteps++;
        if (totalSteps > maxCspSteps) {
          return null; // Step limit exceeded
        }`;

const replSolve = `      const solve = async (
        unplaced: BlockToPlace[],
        sched: Record<string, any>
      ): Promise<Record<string, any> | null> => {
        totalSteps++;
        if (callbacks?.shouldCancel?.()) return null;
        if (totalSteps % 100 === 0) {
            if (callbacks?.shouldPause) await callbacks.shouldPause();
            if (callbacks?.onProgress) {
                const unplacedDetails = unplaced.map(b => ({
                    courseName: b.course.courseName,
                    className: classrooms.find(c => c.id === b.classId)?.name || "Bilinmiyor"
                }));
                const p = Math.round(((initialBlocks.length - unplaced.length) / initialBlocks.length) * 100);
                callbacks.onProgress(p, unplaced.length, unplacedDetails);
            }
            await new Promise(r => setTimeout(r, 0));
        }
        if (totalSteps > maxCspSteps) {
          return null; // Step limit exceeded
        }`;
code = code.replace(targetSolve, replSolve);

// Await recursive solve
const targetRecurse = `          const result = solve(nextUnplaced, sched);`;
const replRecurse = `          const result = await solve(nextUnplaced, sched);`;
code = code.replace(targetRecurse, replRecurse);

// Await the initial call
const targetInitialCall = `    const cspResult = runCspBacktracking(blocks, config.scope === "local" ? 150000 : 350000);`;
const replInitialCall = `    const cspResult = await runCspBacktracking(blocks, config.scope === "local" ? 150000 : 350000);`;
code = code.replace(targetInitialCall, replInitialCall);

fs.writeFileSync('src/utils/schedulingSolvers.ts', code);
console.log('Patched schedulingSolvers for async backtrack successfully.');
