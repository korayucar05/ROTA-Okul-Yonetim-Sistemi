const fs = require('fs');
let code = fs.readFileSync('src/utils/schedulingSolvers.ts', 'utf8');
code = `import { solveSingleCourseDeepCSP } from "./cspSolver";\n` + code;
fs.writeFileSync('src/utils/schedulingSolvers.ts', code);
console.log('Added import');
