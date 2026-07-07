const fs = require('fs');
let code = fs.readFileSync('src/components/SchedulePlannerModule.tsx', 'utf8');

const target = `        const result = await runOptimizationSolver(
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
        );

        setScheduleData(result.schedule);

        // Log to database!
        const logPayload = {
          algorithm:
            selectedAlgorithm === "genetic"
              ? "Genetic Algorithm"
              : selectedAlgorithm === "annealing"
                ? "Simulated Annealing"
                : selectedAlgorithm === "tabu"
                  ? "Tabu Search"
                  : selectedAlgorithm === "ortools"
                    ? "Google OR-Tools"
                    : selectedAlgorithm === "backtracking"
                      ? "Backtracking & Rip-up Solver"
                      : "OptaPlanner",
          initial_penalty: result.initialPenalty,
          final_penalty: result.finalPenalty,
          duration_ms: result.durationMs,
          status: "Success",
          details: result.details,
        };`;

const replacement = `        const algorithmsToTry = ["deep-csp", "backtracking", "genetic", "tabu", "annealing"];
        let currentAlgIndex = algorithmsToTry.indexOf(selectedAlgorithm);
        if (currentAlgIndex === -1) currentAlgIndex = 0;
        
        let successResult = false;
        let lastError = null;
        let result: any = null;
        let usedAlgorithm = selectedAlgorithm;

        for (let i = currentAlgIndex; i < algorithmsToTry.length; i++) {
           usedAlgorithm = algorithmsToTry[i] as any;
           try {
              result = await runOptimizationSolver(
                {
                  algorithm: usedAlgorithm,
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
              );
              successResult = true;
              break;
           } catch (err: any) {
              console.warn(\`Algorithm \${usedAlgorithm} failed:\`, err);
              lastError = err;
              if (solverCancelledRef.current) break;
           }
        }

        if (!successResult) {
           throw lastError || new Error("Tüm algoritmalar denendi ancak çözüm bulunamadı.");
        }

        setScheduleData(result.schedule);

        // Log to database!
        const logPayload = {
          algorithm:
            usedAlgorithm === "deep-csp"
              ? "Deep CSP (Rip-up & Retry)"
              : usedAlgorithm === "genetic"
              ? "Genetic Algorithm"
              : usedAlgorithm === "annealing"
                ? "Simulated Annealing"
                : usedAlgorithm === "tabu"
                  ? "Tabu Search"
                  : usedAlgorithm === "ortools"
                    ? "Google OR-Tools"
                    : usedAlgorithm === "backtracking"
                      ? "Backtracking Solver"
                      : "OptaPlanner",
          initial_penalty: result.initialPenalty,
          final_penalty: result.finalPenalty,
          duration_ms: result.durationMs,
          status: "Success",
          details: result.details,
        };`;

if (code.includes(target)) {
  code = code.replace(target, replacement);
  fs.writeFileSync('src/components/SchedulePlannerModule.tsx', code);
  console.log("Patched successfully");
} else {
  console.log("Target not found");
}
