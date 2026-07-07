const fs = require('fs');
let code = fs.readFileSync('src/components/KelebekSeatingPlanSubview.tsx', 'utf8');

code = code.replace(`    // If search query is empty, return empty list
    if (!manualSearchQuery.trim()) {
      return [];
    }`, `    // If search query is empty, return only assigned students
    if (!manualSearchQuery.trim()) {
      return listToSearch.filter(s => !!manualStudentAssignments[s.id]);
    }`);

fs.writeFileSync('src/components/KelebekSeatingPlanSubview.tsx', code);
console.log("Success manual fix");
