const fs = require('fs');
let content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');

const target = `                    {[...classrooms].sort((a, b) => {
                      const lvlA = parseInt((a.level || "").match(/\\d+/) || ["99"], 10);
                      const lvlB = parseInt((b.level || "").match(/\\d+/) || ["99"], 10);`;

const replacement = `                    {[...classrooms].sort((a, b) => {
                      const lvlA = parseInt((a.level || "").match(/\\d+/)?.[0] || "99", 10);
                      const lvlB = parseInt((b.level || "").match(/\\d+/)?.[0] || "99", 10);`;

content = content.replace(target, replacement);

fs.writeFileSync('src/components/CourseModule.tsx', content);
console.log('Done');
