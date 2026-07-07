const fs = require('fs');
let code = fs.readFileSync('src/components/KelebekSystemAModule.tsx', 'utf8');

const target1 = `  const examStudents = useMemo(() => {`;
const replacement1 = `  const isAllExamsUploaded = useMemo(() => {
    if (!selectedBSlot?.exams || selectedBSlot.exams.length === 0) return false;
    return selectedBSlot.exams.every((exam: any) => {
      const examKey = \`\${selectedBSlot.dateStr}_\${selectedBSlot.sessionIndex}_\${exam.gradeLevel}_\${exam.courseName}\`;
      return !!uploadedQuestions[examKey];
    });
  }, [selectedBSlot, uploadedQuestions]);

  const examStudents = useMemo(() => {`;

if (code.includes(target1)) {
  code = code.replace(target1, replacement1);
  fs.writeFileSync('src/components/KelebekSystemAModule.tsx', code);
  console.log("Success 1");
} else {
  console.log("Target 1 not found!");
}
