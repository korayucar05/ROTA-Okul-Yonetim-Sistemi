export interface BlockTarget {
  course: any;
  classId: string;
  duration: number;
  blockId: string;
}

export async function solveSingleCourseDeepCSP(
  courseToPlace: any,
  blocksToPlace: number[],
  classId: string,
  currentSchedule: Record<string, any>,
  teachers: any[],
  classrooms: any[],
  unwantedTeacherDays: Record<string, string[]>
): Promise<{ success: boolean; schedule: Record<string, any>; durationMs: number; details: string }> {
  const DAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma"];
  const HOURS = [1, 2, 3, 4, 5, 6, 7, 8];
  const startTime = Date.now();
  const TIME_LIMIT = 5 * 60 * 1000; // 5 minutes

  const getBlockDuration = (blockId: string, clsId: string, sched: Record<string, any>) => {
    let count = 0;
    for (const d of DAYS) {
      for (const h of HOURS) {
        const val = sched[`class_${clsId}_${d}_${h}`];
        if (val) {
           const arr = Array.isArray(val) ? val : [val];
           if (arr.some(x => x && x.blockId === blockId)) count++;
        }
      }
    }
    return count;
  };

  const getConflicts = (
    course: any, 
    targetClassId: string, 
    day: string, 
    startHour: number, 
    duration: number, 
    sched: Record<string, any>
  ): BlockTarget[] | null => {
    const conflicts = new Map<string, BlockTarget>();
    
    const isSecmeliIngilizce = course.courseName.toLowerCase().includes("seçmeli ingilizce") || course.courseName.toLowerCase().includes("s. ingilizce");
    const maxHours = isSecmeliIngilizce ? 4 : 2;
    let existingHoursOnDay = 0;
    for (let h = 1; h <= 8; h++) {
      const key = `class_${targetClassId}_${day}_${h}`;
      const val = sched[key];
      if (val) {
        const arr = Array.isArray(val) ? val : [val];
        if (arr.some((v: any) => v?.courseName === course.courseName)) {
          existingHoursOnDay++;
        }
      }
    }
    if (existingHoursOnDay + duration > maxHours) return null;

    for (let j = 0; j < duration; j++) {
      const h = startHour + j;
      if (h > 8) return null;
      
      if (sched[`blocked_class_${targetClassId}_${day}_${h}`]) return null;

      const classKey = `class_${targetClassId}_${day}_${h}`;
      const rawC = sched[classKey];
      const cArr = rawC ? (Array.isArray(rawC) ? rawC : [rawC]) : [];
      for (const c of cArr) {
        if (!c) continue;
        const isNewCompulsory = course.type === "compulsory" || course.type === "Zorunlu Ders" || !course.groupName || !course.groupName.trim();
        const isExistingCompulsory = c.type === "compulsory" || c.type === "Zorunlu Ders" || !c.groupName || !c.groupName.trim();
        
        let overlap = false;
        if (isNewCompulsory || isExistingCompulsory) {
          overlap = true;
        } else {
          const getG = (g: string) => g ? g.split(/[,/+\s]+/).map(x => x.trim().toUpperCase()).filter(Boolean) : [];
          const newG = getG(course.groupName);
          const extG = getG(c.groupName);
          overlap = newG.some(x => extG.includes(x));
        }
        
        if (overlap) {
          if (c.isManual) return null;
          if (c.blockId && !conflicts.has(c.blockId)) {
            conflicts.set(c.blockId, { course: c, classId: targetClassId, duration: getBlockDuration(c.blockId, targetClassId, sched), blockId: c.blockId });
          }
        }
      }

      const teachersToCheck = [course.teacherName, course.teacherName2].filter(Boolean);
      for (const tName of teachersToCheck) {
        const teacherObj = teachers.find(t => t.name === tName);
        if (teacherObj) {
          if (sched[`blocked_teacher_${teacherObj.id}_${day}_${h}`]) return null;
          const uDays = unwantedTeacherDays[teacherObj.id] || [];
          if (uDays.includes(day)) return null;
        }

        for (const cls of classrooms) {
          const rawTc = sched[`class_${cls.id}_${day}_${h}`];
          const tcArr = rawTc ? (Array.isArray(rawTc) ? rawTc : [rawTc]) : [];
          for (const tc of tcArr) {
            if (!tc) continue;
            const tcTeachers = [tc.teacherName, tc.teacherName2].filter(Boolean);
            if (tcTeachers.includes(tName)) {
              if (tc.isManual) return null;
              if (tc.blockId && !conflicts.has(tc.blockId)) {
                conflicts.set(tc.blockId, { course: tc, classId: cls.id, duration: getBlockDuration(tc.blockId, cls.id, sched), blockId: tc.blockId });
              }
            }
          }
        }
      }
    }
    
    return Array.from(conflicts.values());
  };

  const removeBlock = (sched: Record<string, any>, blockId: string) => {
    const newSched = { ...sched };
    for (const key of Object.keys(newSched)) {
      if (key.startsWith("class_")) {
        const val = newSched[key];
        if (val) {
          const arr = Array.isArray(val) ? val : [val];
          const filtered = arr.filter(x => x && x.blockId !== blockId);
          if (filtered.length === 0) {
            delete newSched[key];
          } else {
            newSched[key] = filtered;
          }
        }
      }
    }
    return newSched;
  };

  const placeBlock = (sched: Record<string, any>, target: BlockTarget, day: string, startHour: number) => {
    const newSched = { ...sched };
    for (let j = 0; j < target.duration; j++) {
      const h = startHour + j;
      const key = `class_${target.classId}_${day}_${h}`;
      const existing = newSched[key];
      const arr = existing ? (Array.isArray(existing) ? existing : [existing]) : [];
      newSched[key] = [...arr, { ...target.course, blockId: target.blockId, isManual: false }];
    }
    return newSched;
  };

  let bestSchedule = currentSchedule;
  let solutionFound = false;
  let iterations = 0;

  const backtrack = async (
    sched: Record<string, any>, 
    unplaced: BlockTarget[], 
    depth: number, 
    maxDepth: number,
    history: Set<string>
  ): Promise<boolean> => {
    iterations++;
    
    // Yield the thread to prevent UI freeze
    if (iterations % 500 === 0) {
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    
    if (Date.now() - startTime > TIME_LIMIT) return false;
    if (solutionFound) return true;
    
    if (unplaced.length === 0) {
      bestSchedule = sched;
      solutionFound = true;
      return true;
    }

    if (depth > maxDepth) return false;

    const target = unplaced[0];
    const restUnplaced = unplaced.slice(1);

    const slots = [];
    for (const d of DAYS) {
      for (let h = 1; h <= 8 - target.duration + 1; h++) {
        slots.push({ day: d, hour: h });
      }
    }
    slots.sort(() => Math.random() - 0.5); // Randomize to explore different branches

    for (const slot of slots) {
      const conflicts = getConflicts(target.course, target.classId, slot.day, slot.hour, target.duration, sched);
      
      if (conflicts === null) continue; // Hard conflict
      
      const hasCycle = conflicts.some(c => history.has(c.blockId));
      if (hasCycle) continue;

      let nextSched = sched;
      for (const c of conflicts) {
        nextSched = removeBlock(nextSched, c.blockId);
      }

      nextSched = placeBlock(nextSched, target, slot.day, slot.hour);
      
      const nextUnplaced = [...conflicts, ...restUnplaced];
      
      const nextHistory = new Set(history);
      nextHistory.add(target.blockId);

      if (await backtrack(nextSched, nextUnplaced, depth + 1, maxDepth, nextHistory)) {
        return true;
      }
    }
    return false;
  };

  const initialUnplacedBlocks: BlockTarget[] = blocksToPlace.map((dur, idx) => ({
    course: courseToPlace,
    classId: classId,
    duration: dur,
    blockId: `new_block_${Date.now()}_${idx}_${Math.random().toString(36).substring(7)}`
  }));

  // Iterative deepening
  for (let maxDepth = 0; maxDepth <= 5; maxDepth++) {
    if (solutionFound || Date.now() - startTime > TIME_LIMIT) break;
    await backtrack(currentSchedule, initialUnplacedBlocks, 0, maxDepth, new Set<string>());
  }
  
  if (!solutionFound && Date.now() - startTime < TIME_LIMIT) {
     await backtrack(currentSchedule, initialUnplacedBlocks, 0, 15, new Set<string>());
  }

  return {
    success: solutionFound,
    schedule: bestSchedule,
    durationMs: Date.now() - startTime,
    details: solutionFound ? `Başarıyla yerleştirildi (${iterations} iterasyon).` : "Çözüm bulunamadı."
  };
}
