const fs = require('fs');
let code = fs.readFileSync('src/utils/schedulingSolvers.ts', 'utf8');

// I will just look up the teacher's name if we pass teachers, but let's change clearAssignments signature
const targetSig = `function clearAssignments(
  schedule: Record<string, any>,
  scope: "local" | "global",
  selectedId: string | undefined,
  viewType: "class" | "teacher" | undefined
) {`;

const replSig = `function clearAssignments(
  schedule: Record<string, any>,
  scope: "local" | "global",
  selectedId: string | undefined,
  viewType: "class" | "teacher" | undefined,
  teachers: any[],
  classrooms: any[]
) {`;

code = code.replace(targetSig, replSig);

// Also need to update the call in runOptimizationSolver
const targetCall = `clearAssignments(workingSchedule, config.scope, config.selectedId, config.viewType);`;
const replCall = `clearAssignments(workingSchedule, config.scope, config.selectedId, config.viewType, teachers, classrooms);`;

code = code.replace(targetCall, replCall);

// Wait, what about className? Let's check the filter inside clearAssignments
const targetFilter = `// If v.classId is missing but we know it's a different class (from key), keep it
              if (key.startsWith("class_") && !key.startsWith(\`class_\${selectedId}_\`)) return true;
              return false; // It belongs to the selected class, so don't keep it`;

const replFilter = `// If v.classId is missing but we know it's a different class (from key), keep it
              if (key.startsWith("class_") && !key.startsWith(\`class_\${selectedId}_\`)) return true;
              const targetCls = classrooms.find(c => c.id === selectedId);
              if (v.className && targetCls && v.className !== targetCls.name) return true;
              return false; // It belongs to the selected class, so don't keep it`;
              
code = code.replace(targetFilter, replFilter);

fs.writeFileSync('src/utils/schedulingSolvers.ts', code);
console.log('Fixed clearAssignments teachers successfully');
