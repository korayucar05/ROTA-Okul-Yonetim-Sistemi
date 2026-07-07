const fs = require('fs');

let content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');

const oldAdd = `      ...customForLevel.map((cc) => ({
        courseName: cc.courseName,
        teacherId: "",
        teacherName: "Belirtilmedi",
        weeklyHours: cc.weeklyHours,
        type: cc.courseType === "Zorunlu Ders" ? "compulsory" : "elective",
        uiGroupSelectVisible: false,
        uiTempSelectedGroup: "SAY",
        groupName: cc.courseGroup || undefined
      }))`;

const newAdd = `      ...customForLevel.map((cc) => ({
        courseName: cc.courseName,
        teacherId: "",
        teacherName: "Belirtilmedi",
        weeklyHours: cc.weeklyHours,
        type: cc.courseType === "Zorunlu Ders" ? "compulsory" : "elective",
        uiGroupSelectVisible: false,
        uiTempSelectedGroup: "SAY",
        groupName: cc.courseGroup || undefined
      }))`;

const oldEdit = `    customForLevel.forEach(customCourse => {
      const alreadyExists = finalClassCourses.some(
        fc => fc.courseName.trim().toLocaleLowerCase('tr-TR') === customCourse.courseName.trim().toLocaleLowerCase('tr-TR')
      );
      if (!alreadyExists) {
        finalClassCourses.push({
          courseName: customCourse.courseName,
          teacherId: "",
          teacherName: "Belirtilmedi",
          teacherId2: undefined,
          teacherName2: undefined,
          weeklyHours: customCourse.weeklyHours,
          type: customCourse.courseType === "Zorunlu Ders" ? "compulsory" : "elective",
          uiGroupSelectVisible: false,
          uiTempSelectedGroup: "SAY",
          groupName: customCourse.courseGroup || undefined,
          splitGroupId: undefined,
          studentIds: []
        });
      }
    });`;

const newEdit = `    customForLevel.forEach(customCourse => {
      const alreadyExists = finalClassCourses.some(
        fc => fc.courseName.trim().toLocaleLowerCase('tr-TR') === customCourse.courseName.trim().toLocaleLowerCase('tr-TR')
      );
      if (!alreadyExists) {
        let targetGroup = undefined;
        if (customCourse.classGroups && customCourse.classGroups[cls.id] && customCourse.classGroups[cls.id].length > 0) {
          targetGroup = customCourse.classGroups[cls.id].join(", ");
        } else if (customCourse.courseGroup) {
          targetGroup = customCourse.courseGroup;
        }
        
        finalClassCourses.push({
          courseName: customCourse.courseName,
          teacherId: "",
          teacherName: "Belirtilmedi",
          teacherId2: undefined,
          teacherName2: undefined,
          weeklyHours: customCourse.weeklyHours,
          type: customCourse.courseType === "Zorunlu Ders" ? "compulsory" : "elective",
          uiGroupSelectVisible: false,
          uiTempSelectedGroup: "SAY",
          groupName: targetGroup,
          splitGroupId: undefined,
          studentIds: []
        });
      }
    });`;

if (content.includes(oldEdit)) {
  content = content.replace(oldEdit, newEdit);
  fs.writeFileSync('src/components/CourseModule.tsx', content);
  console.log("Success modifying openEditClassModal!");
} else {
  console.log("Could not find the openEditClassModal logic.");
}
