const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

// 3217 is `<div className="grid grid-cols-1 md:grid-cols-2 gap-4">`
// 3218 is `                  </div>`
// 3219 is `              </div>`

if (lines[3217].includes('                  </div>') && lines[3218].includes('              </div>')) {
  lines.splice(3217, 2);
}

fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
