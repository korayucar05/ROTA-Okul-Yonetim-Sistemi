const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

let count14 = 0;
let count16 = 0;

for (let i = 0; i < lines.length; i++) {
  if (lines[i].startsWith('              <div') && !lines[i].includes('</div>')) count14++;
  if (lines[i].startsWith('                <div') && !lines[i].includes('</div>')) count16++;
}

console.log("14 spaces divs:", count14);
console.log("16 spaces divs:", count16);
