const fs = require('fs');
const content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');

const target = `  const groupHours = (classForm.groups || []).reduce((acc, g) => {
    const hours = classCourses.reduce((sum, cc) => {
      if (cc.groupName && cc.groupName.trim() !== "") {
        const belongsToGroup = cc.groupName.split(",").map((s) => s.trim().toUpperCase()).includes(g.toUpperCase());
        if (belongsToGroup) {
          return sum + (cc.weeklyHours || 0);
        }
      } else {
        return sum + (cc.weeklyHours || 0);
      }
      return sum;
    }, 0);
    acc[g] = hours;
    return acc;
  }, {} as Record<string, number>);`;

const replacement = `  const groupHours = (classForm.groups || []).reduce((acc, g) => {
    const hours = classCourses.reduce((sum, cc) => {
      const isCompulsory = !cc.type || cc.type === "Zorunlu Ders" || cc.type === "compulsory";
      
      if (isCompulsory) {
        return sum + (cc.weeklyHours || 0);
      }

      if (cc.groupName && cc.groupName.trim() !== "") {
        const belongsToGroup = cc.groupName.split(",").map((s) => s.trim().toUpperCase()).includes(g.toUpperCase());
        if (belongsToGroup) {
          return sum + (cc.weeklyHours || 0);
        }
      }
      
      return sum;
    }, 0);
    acc[g] = hours;
    return acc;
  }, {} as Record<string, number>);`;

if (content.includes(target)) {
  fs.writeFileSync('src/components/CourseModule.tsx', content.replace(target, replacement));
  console.log('patched hours successfully');
} else {
  console.log('hours target not found');
}
