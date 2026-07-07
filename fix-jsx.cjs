const fs = require('fs');

let content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');
let lines = content.split('\n');

function insertLine(index, str) {
    lines.splice(index, 0, str);
}

// 2405: <div ...>
// 2406:   <span ...>
// 2407: )}
insertLine(2407, '              </div>');

fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
