const fs = require('fs');
let code = fs.readFileSync('src/utils/schedulingSolvers.ts', 'utf8');

const target = `  // Run selected algorithm
  if (config.algorithm === "genetic") {`;

const replacement = `  // Run selected algorithm
  if (config.algorithm === "deep-csp") {
    const grouped = new Map<string, { course: any, classId: string, blocksToPlace: number[] }>();
    for (const b of blocks) {
        const key = \`\${b.classId}_\${b.course.courseName}\`;
        if (!grouped.has(key)) {
            grouped.set(key, { course: b.course, classId: b.classId, blocksToPlace: [] });
        }
        grouped.get(key)!.blocksToPlace.push(b.duration);
    }
    
    // Sort groups by total hours descending to place hardest courses first
    const groups = Array.from(grouped.values()).sort((a, b) => {
        const sumA = a.blocksToPlace.reduce((acc, v) => acc + v, 0);
        const sumB = b.blocksToPlace.reduce((acc, v) => acc + v, 0);
        return sumB - sumA;
    });

    let currentIterationSchedule = JSON.parse(JSON.stringify(workingSchedule));
    let solvedStage = "1. Aşama (Orijinal Bloklar)";

    for (let i = 0; i < groups.length; i++) {
        if (callbacks?.shouldCancel?.()) {
            throw new Error("Kullanıcı tarafından iptal edildi.");
        }
        
        callbacks?.onProgress?.(Math.floor((i / groups.length) * 100), \`Ders yerleştiriliyor: \${groups[i].course.courseName}\`);
        
        const g = groups[i];
        const result = await solveSingleCourseDeepCSP(
            g.course,
            g.blocksToPlace,
            g.classId,
            currentIterationSchedule,
            teachers,
            classrooms,
            unwantedTeacherDays
        );
        
        if (result.success) {
            currentIterationSchedule = result.schedule;
        } else {
            // Stage 2: Fallback to 1-hour splits
            solvedStage = "2. Aşama (1 Saatlik Bölünmüş)";
            const splitBlocks = g.blocksToPlace.flatMap(d => Array(d).fill(1));
            const resultSplit = await solveSingleCourseDeepCSP(
                g.course,
                splitBlocks,
                g.classId,
                currentIterationSchedule,
                teachers,
                classrooms,
                unwantedTeacherDays
            );
            if (resultSplit.success) {
                currentIterationSchedule = resultSplit.schedule;
            } else {
                throw new Error(\`Matematiksel olarak çakışmasız çözüm bulunamadı (\${g.course.courseName}). Lütfen kısıtlamaları esnetin veya kapalı günleri azaltın.\`);
            }
        }
    }
    
    bestSchedule = currentIterationSchedule;
    detailsText = \`Deep CSP (Rip-up & Retry) tabanlı akıllı yerleştirme (\${solvedStage}) ile tüm dersler başarıyla yerleştirildi.\`;
    
  } else if (config.algorithm === "genetic") {`;

if (code.includes(target)) {
  code = code.replace(target, replacement);
  fs.writeFileSync('src/utils/schedulingSolvers.ts', code);
  console.log("Patched successfully");
} else {
  console.log("Target not found");
}
