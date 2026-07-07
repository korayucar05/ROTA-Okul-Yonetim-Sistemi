const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

let depth = 0;
// Form is 2410 to 2690
for (let i = 2410; i <= 2690; i++) {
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
console.log("Final depth in form:", depth);
