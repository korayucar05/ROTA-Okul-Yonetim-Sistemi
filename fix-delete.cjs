const fs = require('fs');

let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');
lines.splice(2421, 3); // Deletes index 2421, 2422, 2423 (lines 2422, 2423, 2424)
fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
