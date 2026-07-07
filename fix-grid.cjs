const fs = require('fs');

let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');
// We want to fix the area around 2415
for (let i = 2415; i < 2435; i++) {
  if (lines[i].includes('              <div className="flex flex-col gap-2">')) {
     lines[i] = '                  <div className="flex flex-col gap-2">';
  }
}
fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
