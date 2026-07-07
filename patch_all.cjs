const fs = require('fs');
let code = fs.readFileSync('src/components/SchedulePlannerModule.tsx', 'utf8');

const target = `      const tryPlaceBlock = (duration: number) => {
          for (let i = 0; i < availableSlots.length; i++) {
            const startSlot = availableSlots[i];`;

const replacement = `      const tryPlaceBlock = (duration: number) => {
          const shuffledSlots = [...availableSlots].sort(() => Math.random() - 0.5);
          for (let i = 0; i < shuffledSlots.length; i++) {
            const startSlot = shuffledSlots[i];`;

if (code.includes(target)) {
  code = code.replace(target, replacement);
  fs.writeFileSync('src/components/SchedulePlannerModule.tsx', code);
  console.log('Patched tryPlaceBlock in nested contexts successfully');
} else {
  console.log('Target not found');
}
