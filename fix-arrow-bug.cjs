const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

for (let i = 0; i < lines.length - 1; i++) {
  if (lines[i].includes('                </div>') && lines[i+1].includes('                >')) {
    lines.splice(i, 1);
    i--;
  }
}

fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
