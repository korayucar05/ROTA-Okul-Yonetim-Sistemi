const fs = require('fs');

let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');
let insertions = [];

for (let i = 0; i < lines.length; i++) {
  let line = lines[i];
  if (line.trim() === '') continue;
  let spaces = line.match(/^ */)[0].length;
  
  if (spaces === 14 && line.startsWith('              <div') && !line.includes('</div>') && !line.match(/\/>$/)) {
    let j = i;
    while (!lines[j].includes('>')) j++;
    
    for (let k = j + 1; k < lines.length; k++) {
      if (lines[k].trim() === '') continue;
      let kspaces = lines[k].match(/^ */)[0].length;
      if (kspaces <= 14) {
        insertions.push({ line: k, text: '              </div>', from: i });
        break;
      }
    }
  }
  
  if (spaces === 16 && line.startsWith('                <div') && !line.includes('</div>') && !line.match(/\/>$/)) {
    let j = i;
    while (!lines[j].includes('>')) j++;
    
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

// Sort: line DESC, then from ASC
insertions.sort((a, b) => {
  if (a.line !== b.line) return b.line - a.line;
  return a.from - b.from;
});

for (let ins of insertions) {
  lines.splice(ins.line, 0, ins.text);
}

fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
console.log("Fixed " + insertions.length + " missing tags.");
