const fs = require('fs');
let code = fs.readFileSync('src/utils/schedulingSolvers.ts', 'utf8');

const target = `      if (scope === "local" && selectedId && viewType) {
        // Only clear for the selected entity if it matches
        const isMatch = viewType === "class" 
          ? key.startsWith(\`class_\${selectedId}_\`) 
          : key.startsWith(\`teacher_\${selectedId}_\`);
        if (!isMatch) return;
      }`;

const replacement = `      if (scope === "local" && selectedId && viewType) {
        const existing = schedule[key];
        if (existing) {
          const arr = Array.isArray(existing) ? existing : [existing];
          // We need to keep assignments that do NOT belong to the selected entity
          const kept = arr.filter((v: any) => {
            if (v?.isManual === true) return true; // Always keep manual
            if (viewType === "class") {
              // If we are clearing a class, keep it if it belongs to a DIFFERENT class
              if (v.classId && v.classId !== selectedId) return true;
              // If v.classId is missing but we know it's a different class (from key), keep it
              if (key.startsWith("class_") && !key.startsWith(\`class_\${selectedId}_\`)) return true;
              return false; // It belongs to the selected class, so don't keep it
            } else {
              // If we are clearing a teacher, keep it if it belongs to a DIFFERENT teacher
              // For teacher scope, we clear from both teacher_ and class_ keys if they involve this teacher
              if (v.teacherId !== selectedId && v.teacherName !== teachers.find(t => t.id === selectedId)?.name && v.teacherName2 !== teachers.find(t => t.id === selectedId)?.name) return true;
              return false;
            }
          });
          if (kept.length > 0) {
            schedule[key] = kept;
          } else {
            delete schedule[key];
          }
        }
        continue;
      }`;

if (code.includes(target)) {
  code = code.replace(target, replacement);
  fs.writeFileSync('src/utils/schedulingSolvers.ts', code);
  console.log('Fixed clearAssignments successfully');
} else {
  console.log('Target not found in clearAssignments');
}
