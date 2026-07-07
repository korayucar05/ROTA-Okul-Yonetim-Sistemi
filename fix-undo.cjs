const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

// Actually, I can't undo the deletion easily unless I have the original block.
// But I can just recreate the block or fetch it from git?
// There's no git. 
// I'll just write a script to re-add the block I deleted. I have it in the logs!
