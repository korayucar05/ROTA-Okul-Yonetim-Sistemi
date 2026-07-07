const fs = require('fs');

let content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');
let lines = content.split('\n');

function insertLine(index, str) {
    lines.splice(index, 0, str);
}

// 2406 is <span ...>
// 2407 is )}
// Insert at 2407: "              </div>"
insertLine(2407, '              </div>');

fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
