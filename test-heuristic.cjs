const fs = require('fs');

let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');
let insertions = [];

for (let i = 0; i < lines.length; i++) {
  let line = lines[i];
  let spaces = line.match(/^ */)[0].length;
  
  if (spaces === 14 && line.startsWith('              <div') && !line.includes('</div>')) {
    // Find the end of the <div tag
    let j = i;
    while (!lines[j].includes('>')) {
      j++;
    }
    // Scan forward
    for (let k = j + 1; k < lines.length; k++) {
      if (lines[k].trim() === '') continue;
      let kspaces = lines[k].match(/^ */)[0].length;
      if (kspaces <= 14) {
        insertions.push({ line: k, text: '              </div>', from: i });
        break;
      }
    }
  }
  
  if (spaces === 16 && line.startsWith('                <div') && !line.includes('</div>')) {
    let j = i;
    while (!lines[j].includes('>')) {
      j++;
    }
    for (let k = j + 1; k < lines.length; k++) {
      if (lines[k].trim() === '') continue;
      let kspaces = lines[k].match(/^ */)[0].length;
      if (kspaces <= 16) {
        insertions.push({ line: k, text: '                </div>', from: i });
        break;
      }
    }
  }
}

// Print first 5 insertions for 14 and 16
console.log(insertions.slice(0, 10));
console.log(lines[2421])
