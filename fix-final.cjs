const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

for (let i = 2415; i < 2425; i++) {
  if (lines[i].includes('                    </div>') && lines[i-1].includes('                  </label>')) {
    lines.splice(i, 1);
    break;
  }
}

for (let i = 2485; i < 2495; i++) {
  if (lines[i].includes('                </div>') && lines[i+1].includes('                <div>') && lines[i+2].includes('Sorumlu Müdür Yardımcısı')) {
    lines.splice(i, 1);
    break;
  }
}

fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
