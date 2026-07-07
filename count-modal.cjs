const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

let depth = 0;
// Modal starts at 3150, ends around 3405
for (let i = 3150; i < 3405; i++) {
  let line = lines[i];
  let opens = (line.match(/<div/g) || []).length;
  let closes = (line.match(/<\/div>/g) || []).length;
  depth += opens;
  depth -= closes;
  if (depth < 0) {
    console.log("Negative at", i+1, line);
    depth = 0;
  }
}
console.log("Final depth in modal:", depth);
