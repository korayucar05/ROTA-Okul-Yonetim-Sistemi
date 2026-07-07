const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

for (let i = 2485; i < 2495; i++) {
  if (lines[i].includes('                <div>')) {
    lines.splice(i, 0, '                </div>');
    break;
  }
}
fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
