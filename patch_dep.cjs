const fs = require('fs');
let code = fs.readFileSync('src/components/KelebekSeatingPlanSubview.tsx', 'utf8');

code = code.replace(`  }, [students, examStudents, manualSearchQuery, selectedBSlot]);`, `  }, [students, examStudents, manualSearchQuery, selectedBSlot, manualStudentAssignments]);`);

fs.writeFileSync('src/components/KelebekSeatingPlanSubview.tsx', code);
console.log("Success dep fix");
