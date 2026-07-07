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
        );
        setScheduleData(result.schedule);`;

const replacement = `        solverCancelledRef.current = false;
        solverPausedRef.current = false;
        setIsSolverPaused(false);
        setUnplacedInfo({count: 0, details: []});

        const callbacks = {
            onProgress: (p, count, details) => {
                setSolverProgress(p);
                setUnplacedInfo({count, details});
            },
            shouldPause: async () => {
                while (solverPausedRef.current) {
                    await new Promise(r => setTimeout(r, 100));
                    if (solverCancelledRef.current) break;
                }
            },
            shouldCancel: () => solverCancelledRef.current,
        };

        const result = await runOptimizationSolver(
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
          callbacks
        );
        
        if (solverCancelledRef.current) {
           setSolverRunning(false);
           setSolverResult({ details: "Dağıtım kullanıcı tarafından iptal edildi." });
           return;
        }

        setScheduleData(result.schedule);`;

code = code.replace(target, replacement);

fs.writeFileSync('src/components/SchedulePlannerModule.tsx', code);
console.log('Patched handleRunOptimizer');
