const fs = require('fs');
let code = fs.readFileSync('src/components/SchedulePlannerModule.tsx', 'utf8');

const target = `        const result = runOptimizationSolver(
          {
            algorithm: selectedAlgorithm,
            scope: selectedScope,
            selectedId,
            viewType,
          },
          scheduleData,
          classrooms,
          teachers,
          courses,
          unwantedTeacherDays,
        );`;

const replacement = `        const result = await runOptimizationSolver(
          {
            algorithm: selectedAlgorithm,
            scope: selectedScope,
            selectedId,
            viewType,
          },
          scheduleData,
          classrooms,
          teachers,
          courses,
          unwantedTeacherDays,
          {
            onProgress: (p, info) => {
              setSolverProgress(p);
              if (info) {
                setUnplacedInfo(info);
              }
            },
            shouldPause: () => solverPausedRef.current,
            shouldCancel: () => solverCancelledRef.current
          }
        );`;

if (code.includes(target)) {
  code = code.replace(target, replacement);
  fs.writeFileSync('src/components/SchedulePlannerModule.tsx', code);
  console.log('Fixed handleRunOptimizer successfully');
} else {
  console.log('Target not found');
}
