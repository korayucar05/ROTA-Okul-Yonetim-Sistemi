const fs = require('fs');
let content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');

let openDivs = (content.match(/<div/g) || []).length;
let closeDivs = (content.match(/<\/div>/g) || []).length;

console.log("Open:", openDivs, "Close:", closeDivs);
