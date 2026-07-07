const fs = require('fs');
let code = fs.readFileSync('src/components/KelebekSeatingPlanSubview.tsx', 'utf8');

const targetStr = `    // If search query is empty, return only assigned students
    if (!manualSearchQuery.trim()) {
      return listToSearch.filter(s => !!manualStudentAssignments[s.id]);
    }`;
const replaceStr = `    // If search query is empty, return only assigned students
    if (!manualSearchQuery.trim()) {
      return listToSearch.filter(s => !!manualStudentAssignments[s.id]).map(s => {
        const found = examStudents.find(es => es.id === s.id);
        if (found) return found;
        const matchExam = selectedBSlot?.exams?.find((ex: any) => {
          const sClass = (s.classroom || "").replace(/[\\s\\-\\/]/g, "").toUpperCase();
          return ex.classrooms?.some((c: string) => c.replace(/[\\s\\-\\/]/g, "").toUpperCase() === sClass);
        });
        return {
          ...s,
          examCourse: matchExam ? matchExam.courseName : "Ortak Sınav",
          examGrade: matchExam ? matchExam.gradeLevel : (s.classroom ? \`\${s.classroom.replace(/\\D/g, "")}. Sınıf\` : "")
        };
      });
    }`;

code = code.replace(targetStr, replaceStr);
fs.writeFileSync('src/components/KelebekSeatingPlanSubview.tsx', code);
console.log("Success manual map fix");
