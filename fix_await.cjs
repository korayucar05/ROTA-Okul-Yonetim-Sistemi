const fs = require('fs');
let code = fs.readFileSync('src/utils/schedulingSolvers.ts', 'utf8');

code = code.replace(/finalSchedule = runCspBacktracking\(blocks, 60000\);/g, 'finalSchedule = await runCspBacktracking(blocks, 60000);');
code = code.replace(/finalSchedule = runCspBacktracking\(stage2Blocks, 60000\);/g, 'finalSchedule = await runCspBacktracking(stage2Blocks, 60000);');
code = code.replace(/finalSchedule = runCspBacktracking\(stage3Blocks, 80000\);/g, 'finalSchedule = await runCspBacktracking(stage3Blocks, 80000);');

fs.writeFileSync('src/utils/schedulingSolvers.ts', code);
console.log('Fixed awaits successfully');
