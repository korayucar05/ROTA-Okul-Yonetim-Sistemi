const fs = require('fs');
let code = fs.readFileSync('src/utils/schedulingSolvers.ts', 'utf8');

const target = `    const backtrack = (
      currentSched: Record<string, any>,
      unplacedIdx: number
    ): boolean => {`;

const replacement = `    const backtrack = async (
      currentSched: Record<string, any>,
      unplacedIdx: number
    ): Promise<boolean> => {
      if (callbacks?.shouldCancel?.()) return false;
      if (callbacks?.shouldPause) await callbacks.shouldPause();
      if (callbacks?.onProgress && unplacedIdx % 5 === 0) {
        const unplacedBlocksList = sortedBlocks.slice(unplacedIdx).map(b => ({
            courseName: b.course.courseName,
            className: classrooms.find(c => c.id === b.classId)?.name || "Bilinmiyor",
        }));
        callbacks.onProgress(Math.min(99, Math.round((unplacedIdx / sortedBlocks.length) * 100)), sortedBlocks.length - unplacedIdx, unplacedBlocksList);
      }
      
      // yield every few calls
      if (unplacedIdx % 10 === 0) await new Promise(r => setTimeout(r, 0));
`;

if (code.includes(target)) {
  code = code.replace(target, replacement);
  fs.writeFileSync('src/utils/schedulingSolvers.ts', code);
  console.log('Patched backtrack');
} else {
  console.log('Target not found');
}
