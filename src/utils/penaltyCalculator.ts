import { Classroom, Teacher } from "../types";

export interface PenaltyDetail {
  id: string;
  type: "class_gap" | "teacher_gap" | "teacher_unwanted_day" | "same_course_hour" | "co_teacher_mismatch";
  targetName: string;
  day: string;
  hours?: string;
  points: number;
  description: string;
}

export function calculateSchedulePenalty(
  scheduleData: Record<string, any>,
  classrooms: Classroom[],
  teachers: Teacher[],
  unwantedTeacherDays: Record<string, string[]>
) {
  const DAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma"];
  const HOURS = [1, 2, 3, 4, 5, 6, 7, 8];
  
  let totalPenalty = 0;
  const details: PenaltyDetail[] = [];

  // 1. Calculate Class Gaps and Co-Teacher Mismatch
  classrooms.forEach((cls) => {
    DAYS.forEach((day) => {
      const hasLesson = HOURS.map((hour) => {
        const key = `class_${cls.id}_${day}_${hour}`;
        const val = scheduleData[key];
        return val && Array.isArray(val) ? val.length > 0 : !!val;
      });

      // Find first and last lesson hours
      let first = -1;
      let last = -1;
      for (let i = 0; i < 8; i++) {
        if (hasLesson[i]) {
          if (first === -1) first = i;
          last = i;
        }
      }

      if (first !== -1 && last !== -1 && last > first) {
        let currentGapLength = 0;
        let gapStartHour = -1;

        for (let i = first; i <= last; i++) {
          if (!hasLesson[i]) {
            if (currentGapLength === 0) {
              gapStartHour = i + 1;
            }
            currentGapLength++;
          } else {
            if (currentGapLength > 0) {
              // Add penalty
              const points = currentGapLength === 1 ? 10 : currentGapLength === 2 ? 20 : currentGapLength * 10;
              const hoursText = currentGapLength === 1 ? `${gapStartHour}. saat` : `${gapStartHour}-${gapStartHour + currentGapLength - 1}. saatler`;
              
              totalPenalty += points;
              details.push({
                id: `class_gap_${cls.id}_${day}_${gapStartHour}`,
                type: "class_gap",
                targetName: cls.name,
                day,
                hours: hoursText,
                points,
                description: `Sınıf programında ${currentGapLength} saatlik boşluk (${hoursText})`
              });

              currentGapLength = 0;
              gapStartHour = -1;
            }
          }
        }

        // Just in case (though loop ends on 'last' which is always true, so currentGapLength will be 0)
        if (currentGapLength > 0) {
          const points = currentGapLength === 1 ? 10 : currentGapLength === 2 ? 20 : currentGapLength * 10;
          const hoursText = currentGapLength === 1 ? `${gapStartHour}. saat` : `${gapStartHour}-${gapStartHour + currentGapLength - 1}. saatler`;
          
          totalPenalty += points;
          details.push({
            id: `class_gap_${cls.id}_${day}_${gapStartHour}`,
            type: "class_gap",
            targetName: cls.name,
            day,
            hours: hoursText,
            points,
            description: `Sınıf programında ${currentGapLength} saatlik boşluk (${hoursText})`
          });
        }
      }
    });

    // 3. Calculate Same Course Same Hour Penalty AND Co-Teacher Mismatch
    DAYS.forEach(day => {
      HOURS.forEach(hour => {
        const key = `class_${cls.id}_${day}_${hour}`;
        const val = scheduleData[key];
        if (val) {
           const arr = Array.isArray(val) ? val : [val];
           arr.forEach((v: any) => {
             // Check Co-Teacher Mismatch: If teacherName AND teacherName2 are set,
             // they MUST both be present in the assignment for this course in this class across all slots.
             // Wait, the constraint is: they must be assigned to the SAME slot.
             // If a course has 2 teachers, they must both be assigned to every slot that course is assigned to.
             if (v.teacherName && v.teacherName2 && v.teacherName !== "Öğretmen Atanmadı" && v.teacherName2 !== "Öğretmen Atanmadı") {
               // Check if both are assigned to the slot for this specific assignment
               // Actually the data structure seems to already store both in the same assignment object (v.teacherName, v.teacherName2)
               // The issue is if they are NOT in the same slot.
               // Let's check the assignments for this course over the whole week.
             }
           });
        }
      });
    });
    
    // Better way: Reconstruct course placements, then for each course, check if teachers are consistent.
    const coursePlacements: Record<string, { day: string, hour: number, teacherName: string, teacherName2: string }[]> = {};
    DAYS.forEach(day => {
      HOURS.forEach(hour => {
        const key = `class_${cls.id}_${day}_${hour}`;
        const val = scheduleData[key];
        if (val) {
          const arr = Array.isArray(val) ? val : [val];
          arr.forEach((v: any) => {
            const courseKey = `${v.courseName}_${v.groupName || ""}`;
            if (!coursePlacements[courseKey]) coursePlacements[courseKey] = [];
            coursePlacements[courseKey].push({ day, hour, teacherName: v.teacherName, teacherName2: v.teacherName2 });
          });
        }
      });
    });

    Object.entries(coursePlacements).forEach(([courseKey, placements]) => {
      // Check for each placement if it has both teachers
      const hasTwoTeachers = placements.some(p => p.teacherName && p.teacherName2 && p.teacherName !== "Öğretmen Atanmadı" && p.teacherName2 !== "Öğretmen Atanmadı");
      
      if (hasTwoTeachers) {
        // If it has two teachers, EVERY placement must have both teachers assigned to the SAME slot.
        // Actually, if they are co-teachers, the assignment object should have both.
        // If a placement is missing one of them, that's a mismatch.
        placements.forEach(p => {
           if (!p.teacherName || p.teacherName === "Öğretmen Atanmadı" || !p.teacherName2 || p.teacherName2 === "Öğretmen Atanmadı") {
             totalPenalty += 100;
             details.push({
               id: `co_teacher_mismatch_${cls.id}_${courseKey}_${p.day}_${p.hour}`,
               type: "co_teacher_mismatch",
               targetName: cls.name,
               day: p.day,
               hours: `${p.hour}. saat`,
               points: 100,
               description: `"${courseKey}" dersine atanan öğretmenler (A ve B) bu saatte birlikte atanmamış.`
             });
           }
        });
      }
    });

    // Same Course Same Hour Penalty (Keep existing logic, maybe optimize)
    // ... (rest of the original code, starting from line 97)
    const courseHourMap: Record<string, Record<number, string[]>> = {};
    DAYS.forEach(day => {
      courseHourMap[day] = {};
      HOURS.forEach(hour => {
        const key = `class_${cls.id}_${day}_${hour}`;
        const val = scheduleData[key];
        const courses: string[] = [];
        if (val) {
           const arr = Array.isArray(val) ? val : [val];
           arr.forEach((v: any) => {
             if (v?.courseName) courses.push(v.courseName);
           });
        }
        courseHourMap[day][hour] = courses;
      });
    });

    const courseDayHours: Record<string, { day: string, hour: number }[]> = {};
    DAYS.forEach(day => {
      HOURS.forEach(hour => {
        courseHourMap[day][hour].forEach(c => {
           if (!courseDayHours[c]) courseDayHours[c] = [];
           courseDayHours[c].push({ day, hour });
        });
      });
    });

    Object.entries(courseDayHours).forEach(([courseName, times]) => {
      const hourGroups: Record<number, string[]> = {};
      times.forEach(t => {
        if (!hourGroups[t.hour]) hourGroups[t.hour] = [];
        if (!hourGroups[t.hour].includes(t.day)) {
          hourGroups[t.hour].push(t.day);
        }
      });
      
      Object.entries(hourGroups).forEach(([hourStr, days]) => {
        const count = days.length;
        if (count > 1) {
          const points = (count - 1) * 30; // Strong penalty for same hour
          totalPenalty += points;
          details.push({
            id: `same_course_hour_${cls.id}_${courseName}_${hourStr}`,
            type: "same_course_hour",
            targetName: cls.name,
            day: days.join(", "),
            hours: `${hourStr}. saat`,
            points,
            description: `"${courseName}" dersi birden fazla gün aynı saate (${hourStr}. saat) yerleştirildi.`
          });
        }
      });
    });
  });

  // 2. Calculate Teacher Gaps & Unwanted Day Penalties
  teachers.forEach((teacher) => {
    DAYS.forEach((day) => {
      const hasLesson = HOURS.map((hour) => {
        const key = `teacher_${teacher.id}_${day}_${hour}`;
        const val = scheduleData[key];
        return val && Array.isArray(val) ? val.length > 0 : !!val;
      });

      // Find first and last lesson hours
      let first = -1;
      let last = -1;
      for (let i = 0; i < 8; i++) {
        if (hasLesson[i]) {
          if (first === -1) first = i;
          last = i;
        }
      }

      // Gap calculation
      if (first !== -1 && last !== -1 && last > first) {
        let currentGapLength = 0;
        let gapStartHour = -1;

        for (let i = first; i <= last; i++) {
          if (!hasLesson[i]) {
            if (currentGapLength === 0) {
              gapStartHour = i + 1;
            }
            currentGapLength++;
          } else {
            if (currentGapLength > 0) {
              const points = currentGapLength === 1 ? 10 : currentGapLength === 2 ? 20 : currentGapLength * 10;
              const hoursText = currentGapLength === 1 ? `${gapStartHour}. saat` : `${gapStartHour}-${gapStartHour + currentGapLength - 1}. saatler`;
              
              totalPenalty += points;
              details.push({
                id: `teacher_gap_${teacher.id}_${day}_${gapStartHour}`,
                type: "teacher_gap",
                targetName: teacher.name,
                day,
                hours: hoursText,
                points,
                description: `Öğretmen programında ${currentGapLength} saatlik boşluk (${hoursText})`
              });

              currentGapLength = 0;
              gapStartHour = -1;
            }
          }
        }
      }

      // Unwanted day calculation
      const unwantedDays = unwantedTeacherDays[teacher.id] || [];
      if (unwantedDays.includes(day)) {
        const hasAnyLesson = hasLesson.some((val) => val);
        if (hasAnyLesson) {
          totalPenalty += 50;
          details.push({
            id: `teacher_unwanted_${teacher.id}_${day}`,
            type: "teacher_unwanted_day",
            targetName: teacher.name,
            day,
            points: 50,
            description: `Öğretmenin istemediği güne ders yerleştirilmesi`
          });
        }
      }
    });
  });

  return {
    totalPenalty,
    details
  };
}
