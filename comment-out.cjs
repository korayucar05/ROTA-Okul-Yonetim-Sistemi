const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

for (let i = 2580; i <= 2608; i++) {
  lines[i] = '// ' + lines[i];
}

fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
