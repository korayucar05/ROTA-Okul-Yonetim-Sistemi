const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

let count = 0;
for (let i = 3175; i < 3400; i++) {
  if (lines[i].includes('              <div className="flex flex-col gap-2">')) {
    // Check if previous line is a closing div
    if (!lines[i-1].includes('</div>')) {
      lines.splice(i, 0, '              </div>');
      i++;
      count++;
    }
  }
}

fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
console.log("Inserted " + count + " divs.");
