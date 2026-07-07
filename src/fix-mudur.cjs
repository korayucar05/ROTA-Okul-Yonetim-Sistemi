const fs = require('fs');

let disc = fs.readFileSync('src/components/DisciplineModule.tsx', 'utf8');

disc = disc.replace(/mudur: data\.mudur \|\| "",/g, 'mudur: data.mudur || getPrincipalName(),');

fs.writeFileSync('src/components/DisciplineModule.tsx', disc);
