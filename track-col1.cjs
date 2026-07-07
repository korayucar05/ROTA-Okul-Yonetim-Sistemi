const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');
let depth = 0;
for (let i = 2414; i <= 2490; i++) {
  let line = lines[i];
  let opens = (line.match(/<div/g) || []).length;
  let closes = (line.match(/<\/div>/g) || []).length;
  depth += opens;
  depth -= closes;
  if (closes > 0) console.log("Close at", i+1, line.trim(), "Depth:", depth);
}
