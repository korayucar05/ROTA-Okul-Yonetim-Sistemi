const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

// 2487 is `                  </div>`
// 2488 is `                </div>`
// 2489 is `                </div>`

lines.splice(2486, 1); // Delete 2487
lines.splice(2487, 1); // Delete 2489 (which shifted to 2488)

fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
