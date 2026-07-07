const fs = require('fs');
let content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');

const startToken = '/* --- COURSES/MÜFREDAT MAIN PANEL --- */';
const endToken = '{/* Alttaki Liste */}';

const startIndex = content.indexOf(startToken);
const endIndex = content.indexOf(endToken);

if (startIndex !== -1 && endIndex !== -1) {
  content = content.substring(0, startIndex + startToken.length) + '\n        <div className="space-y-6">\n          ' + content.substring(endIndex);
  fs.writeFileSync('src/components/CourseModule.tsx', content);
  console.log('Removed inline form successfully.');
} else {
  console.log('Start or end token not found');
}
