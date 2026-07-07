const fs = require('fs');

let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');
// Line 2409 (index 2408) is `              </div>`
if (lines[2408].includes('              </div>')) {
    lines.splice(2408, 1);
}
fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
