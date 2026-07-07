const fs = require('fs');
let code = fs.readFileSync('src/utils/schedulingSolvers.ts', 'utf8');

const target = `      teachersList.forEach(tId => {
        const tBeforeKey = \`teacher_\${tId}_\${slot.day}_\${slot.hour - 1}\`;
        const tAfterKey = \`teacher_\${tId}_\${slot.day}_\${slot.hour + block.duration}\`;
        if (sched[tBeforeKey] || sched[tAfterKey]) {
          score -= 3;
        }
      });`;

const replacement = `      teachersList.forEach(tId => {
        // Teacher Gap Minimization
        const tBeforeKey = \`teacher_\${tId}_\${slot.day}_\${slot.hour - 1}\`;
        const tAfterKey = \`teacher_\${tId}_\${slot.day}_\${slot.hour + block.duration}\`;
        if (sched[tBeforeKey] || sched[tAfterKey]) {
          score -= 3;
        }

        // 5. Teacher Day Load Distribution
        // Dağılımı sağlamak için: öğretmenin bu günde zaten dersi varsa hafifçe cezalandır.
        let hoursOnDay = 0;
        for (let h = 1; h <= 8; h++) {
          if (sched[\`teacher_\${tId}_\${slot.day}_\${h}\`]) {
            hoursOnDay++;
          }
        }
        if (hoursOnDay > 0) {
           score += hoursOnDay * 6; // Yük arttıkça cezayı artır, diğer günleri teşvik et
        }
      });`;

if (code.includes(target)) {
  code = code.replace(target, replacement);
  fs.writeFileSync('src/utils/schedulingSolvers.ts', code);
  console.log('Patched teacher distribution successfully');
} else {
  console.log('Target not found');
}
