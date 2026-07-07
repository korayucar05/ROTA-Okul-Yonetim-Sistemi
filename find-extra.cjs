const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

let depth = 0;
for (let i = 0; i < lines.length; i++) {
  let line = lines[i];
  // Simple heuristic: count <div and </div on the line
  let opens = (line.match(/<div/g) || []).length;
  let closes = (line.match(/<\/div>/g) || []).length;
  
  depth += opens;
  depth -= closes;
  
  if (depth < 0) {
    console.log("Negative depth at line " + (i+1) + ": " + line);
    depth = 0; // reset to keep going
  }
}
console.log("Final depth:", depth);
