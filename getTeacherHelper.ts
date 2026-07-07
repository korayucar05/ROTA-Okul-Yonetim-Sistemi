const getBaseClassroom = (label: string): string => {
  if (!label) return "";
  let clean = label.trim();
  const parenIndex = clean.indexOf("(");
  if (parenIndex !== -1) {
    clean = clean.substring(0, parenIndex).trim();
  }
  const dashSpaceIndex = clean.indexOf(" - ");
  if (dashSpaceIndex !== -1) {
    clean = clean.substring(0, dashSpaceIndex).trim();
  }
  return clean;
};

const getNormalizedBaseClassroom = (label: string): string => {
  const base = getBaseClassroom(label);
  return base.replace(/[\s-]+/g, "").toLowerCase();
};

export const getTeacherForStudent = (student: any, exam: any, courses: any[]): string => {
  if (!student || !exam) return "Öğretmen Atanmadı";
  const studentClassNorm = student.classroom ? getNormalizedBaseClassroom(student.classroom) : "";
  const studentClassExact = (student.classroom || "").trim().toLowerCase();
  
  // 1. Try EXACT classroom match AND exact base name
  let matchedCourse = courses.find(c => {
    const isExactClass = c.classroom && c.classroom.trim().toLowerCase() === studentClassExact;
    const courseBaseName = (c.name || "").trim().replace(/\s*\([^)]+\)$/, "").trim();
    return isExactClass && courseBaseName.toLowerCase() === exam.courseName.toLowerCase();
  });

  // 2. Try Normalized classroom match AND exact base name
  if (!matchedCourse) {
    matchedCourse = courses.find(c => {
      const courseClassNorm = c.classroom ? getNormalizedBaseClassroom(c.classroom) : "";
      const courseBaseName = (c.name || "").trim().replace(/\s*\([^)]+\)$/, "").trim();
      return courseClassNorm === studentClassNorm && courseBaseName.toLowerCase() === exam.courseName.toLowerCase();
    });
  }

  return matchedCourse?.teacherName || "Öğretmen Atanmadı";
};
