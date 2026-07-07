const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

lines.splice(2487, 0, '                </div>');

fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
