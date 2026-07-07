const fs = require('fs');
const content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');

const target = `                    .filter(({ cc }) => {
                      if (!selectedUIClassGroup) return true;
                      if (cc.groupName && cc.groupName.trim() !== "") {
                        const courseGroups = cc.groupName.split(",").map(g => g.trim().toUpperCase());
                        return courseGroups.includes(selectedUIClassGroup.toUpperCase());
                      }
                      return true;
                    })`;

const replacement = `                    .filter(({ cc }) => {
                      if (!selectedUIClassGroup) return true;
                      
                      const isCompulsory = !cc.type || cc.type === "Zorunlu Ders" || cc.type === "compulsory";
                      if (isCompulsory) return true;

                      if (cc.groupName && cc.groupName.trim() !== "") {
                        const courseGroups = cc.groupName.split(",").map(g => g.trim().toUpperCase());
                        return courseGroups.includes(selectedUIClassGroup.toUpperCase());
                      }
                      
                      return false;
                    })`;

if (content.includes(target)) {
  fs.writeFileSync('src/components/CourseModule.tsx', content.replace(target, replacement));
  console.log('patched successfully');
} else {
  console.log('target not found');
}
