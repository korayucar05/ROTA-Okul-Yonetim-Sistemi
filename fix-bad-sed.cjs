const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

for (let i = 0; i < lines.length - 2; i++) {
  if (lines[i].includes('                  </div>') && 
      lines[i+1].includes('              </div>') && 
      lines[i+2].includes('              <div className="flex flex-col gap-2">')) {
    
    // Delete the two bad closing tags
    lines.splice(i, 2);
    // Move i back to re-check
    i--;
  }
}

fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
