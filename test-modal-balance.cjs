const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

for (let i = 3170; i < 3405; i++) {
   if (lines[i].includes('              <div className="flex flex-col gap-2">')) {
       console.log("Found at", i+1);
       // Now search for closing tag
       let depth = 0;
       for (let j = i; j < 3405; j++) {
           let opens = (lines[j].match(/<div/g) || []).length;
           let closes = (lines[j].match(/<\/div>/g) || []).length;
           depth += opens;
           depth -= closes;
           if (depth === 0) {
               console.log("  Closed at", j+1);
               break;
           }
       }
       if (depth > 0) console.log("  Not closed!");
   }
}
