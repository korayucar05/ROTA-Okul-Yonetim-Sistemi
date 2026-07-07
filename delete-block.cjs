const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

// Restore the commented lines, then we'll delete them properly.
for (let i = 2580; i <= 2608; i++) {
  lines[i] = lines[i].replace('// ', '');
}

lines.splice(2580, 29); // Delete 29 lines

fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
