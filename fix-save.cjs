const fs = require('fs');

let content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');

const oldLogic = `        if (finalClassroomIds.includes(cls.id)) {
          newAssigned.push({
            id: \`assigned_\${Date.now()}_\${Math.random().toString(36).substr(2, 9)}\`,
            courseId: updatedCourse.id,
            courseName: updatedCourse.courseName,
            type: updatedCourse.courseType,
            weeklyHours: updatedCourse.weeklyHours,
            teacherId: "",
            teacherName: "Belirtilmedi",
            schedule: \`Haftalık \${updatedCourse.weeklyHours} Saat\`,
            studentCount: 24,
            groupName: updatedCourse.courseGroup || undefined,
          });
        }`;

const newLogic = `        if (finalClassroomIds.includes(cls.id)) {
          let targetGroup = undefined;
          if (updatedCourse.classGroups && updatedCourse.classGroups[cls.id] && updatedCourse.classGroups[cls.id].length > 0) {
            targetGroup = updatedCourse.classGroups[cls.id].join(", ");
          } else if (updatedCourse.courseGroup) {
            targetGroup = updatedCourse.courseGroup;
          }

          newAssigned.push({
            id: \`assigned_\${Date.now()}_\${Math.random().toString(36).substr(2, 9)}\`,
            courseId: updatedCourse.id,
            courseName: updatedCourse.courseName,
            type: updatedCourse.courseType,
            weeklyHours: updatedCourse.weeklyHours,
            teacherId: "",
            teacherName: "Belirtilmedi",
            schedule: \`Haftalık \${updatedCourse.weeklyHours} Saat\`,
            studentCount: 24,
            groupName: targetGroup,
          });
        }`;

if (content.includes(oldLogic)) {
  content = content.replace(oldLogic, newLogic);
  fs.writeFileSync('src/components/CourseModule.tsx', content);
  console.log("Success modifying save logic!");
} else {
  console.log("Could not find the save logic.");
}
