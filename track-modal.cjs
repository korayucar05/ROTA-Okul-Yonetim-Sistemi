const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

let depth = 0;
for (let i = 3150; i <= 3400; i++) {
  let line = lines[i];
  let opens = (line.match(/<div/g) || []).length;
  let closes = (line.match(/<\/div>/g) || []).length;
  depth += opens;
  depth -= closes;
  if (closes > opens) {
     console.log("Close at", i+1, "Depth after:", depth, "Line:", line.trim());
  }
}
