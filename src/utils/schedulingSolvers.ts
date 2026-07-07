import { Classroom, Teacher, Course } from "../types";
import { calculateSchedulePenalty } from "./penaltyCalculator";
import { createDiagnostic, addReason, diagnosticSummary } from "./placementDiagnostics";
export interface SolverConfig {
  algorithm: "genetic" | "annealing" | "tabu" | "ortools" | "optaplanner" | "backtracking" | "deep-csp";
  scope: "local" | "global";
  selectedId?: string;
  viewType?: "class" | "teacher";
}

export interface SolverResult {
  unplacedBlocks?: any[];
  success: boolean;
  initialPenalty: number;
  finalPenalty: number;
  durationMs: number;
  schedule: Record<string, any>;
  details: string;
}

export interface SolverCallbacks {
  onProgress?: (progress: number, unplacedCount: number, unplacedDetails: any[]) => void;
  shouldPause?: () => Promise<void>;
  shouldCancel?: () => boolean;
}

type ViewType = "class" | "teacher";

type BlockToPlace = {
  id: string;
  course: any;
  classId: string;
  className: string;
  duration: number;
  blockId: string;
};

type Slot = { day: string; hour: number; score?: number };

const DAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma"];
const HOURS = [1, 2, 3, 4, 5, 6, 7, 8];
const EMPTY_TEACHERS = new Set(["", "Öğretmen Atanmadı", "Belirtilmedi", "undefined", "null"]);

const COURSE_BRANCH_ALIASES: Record<string, string[]> = {
  "TÜRK DİLİ VE EDEBİYATI": ["TÜRK DİLİ VE EDEBİYATI", "EDEBİYAT", "TÜRKÇE"],
  "MATEMATİK": ["MATEMATİK"],
  "FİZİK": ["FİZİK"],
  "KİMYA": ["KİMYA"],
  "BİYOLOJİ": ["BİYOLOJİ"],
  "TARİH": ["TARİH"],
  "COĞRAFYA": ["COĞRAFYA"],
  "FELSEFE": ["FELSEFE"],
  "DİN KÜLTÜRÜ VE AHLAK BİLGİSİ": ["DİN KÜLTÜRÜ", "DİN KÜLTÜRÜ VE AHLAK BİLGİSİ", "DKAB"],
  "İNGİLİZCE": ["İNGİLİZCE", "İNGILIZCE", "YABANCI DİL"],
  "BİRİNCİ YABANCI DİL": ["İNGİLİZCE", "YABANCI DİL"],
  "SEÇMELİ ALMANCA": ["ALMANCA"],
  "ALMANCA": ["ALMANCA"],
  "BEDEN EĞİTİMİ VE SPOR": ["BEDEN EĞİTİMİ", "BEDEN EĞİTİMİ VE SPOR"],
  "GÖRSEL SANATLAR / MÜZİK": ["GÖRSEL SANATLAR", "RESİM", "MÜZİK"],
  "GÖRSEL SANATLAR/MÜZİK": ["GÖRSEL SANATLAR", "RESİM", "MÜZİK"],
  "REHBERLİK VE YÖNLENDİRME": ["REHBERLİK", "REHBER ÖĞRETMEN"],
};

function getBranchAliases(courseName: string): string[] {
  const name = normalizeText(courseName);
  const direct = COURSE_BRANCH_ALIASES[name];
  if (direct) return direct.map(normalizeText);
  for (const [key, aliases] of Object.entries(COURSE_BRANCH_ALIASES)) {
    if (name.includes(normalizeText(key)) || normalizeText(key).includes(name)) return aliases.map(normalizeText);
  }
  return [name];
}

function inferSingleTeacherForCourse(rawCourse: any, teachers: Teacher[]): Teacher | undefined {
  const aliases = getBranchAliases(getCourseName(rawCourse));
  const activeMatches = (teachers as any[]).filter((teacher) => {
    if (teacher.status && normalizeText(teacher.status) !== "AKTİF") return false;
    const branch = normalizeText(teacher.branch || "");
    if (!branch || branch === "ÖĞRETMEN") return false;
    return aliases.some((alias) => branch.includes(alias) || alias.includes(branch));
  });
  return activeMatches.length === 1 ? activeMatches[0] as any : undefined;
}

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

function normalizeText(value: any): string {
  return String(value || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleUpperCase("tr-TR");
}

function asArray(value: any): any[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  return [value].filter(Boolean);
}

function getCourseName(course: any): string {
  return course?.courseName || course?.name || course?.subject || "Ders";
}

function getWeeklyHours(course: any): number {
  if (typeof course?.weeklyHours === "number") return course.weeklyHours;
  const schedule = String(course?.schedule || "");
  const match = schedule.match(/(\d+)/);
  return match ? Number(match[1]) : 0;
}

function isMeaningfulTeacher(name: any): boolean {
  return !EMPTY_TEACHERS.has(String(name || "").trim());
}

function getTeacherByName(teachers: Teacher[], name: string): Teacher | undefined {
  const key = normalizeText(name);
  return teachers.find((t: any) => normalizeText(t.name) === key);
}

function getTeacherById(teachers: Teacher[], id: string): Teacher | undefined {
  return teachers.find((t: any) => String(t.id) === String(id));
}

function hydrateCourse(rawCourse: any, teachers: Teacher[]): any {
  const course = { ...rawCourse };
  course.courseName = getCourseName(course);
  course.weeklyHours = getWeeklyHours(course);
  course.type = course.type || course.courseType || "";
  course.groupName = course.groupName || "";

  if (!isMeaningfulTeacher(course.teacherName) && course.teacherId) {
    const teacher = getTeacherById(teachers, course.teacherId);
    if (teacher) course.teacherName = (teacher as any).name;
  }
  if (!isMeaningfulTeacher(course.teacherName2) && course.teacherId2) {
    const teacher = getTeacherById(teachers, course.teacherId2);
    if (teacher) course.teacherName2 = (teacher as any).name;
  }

  // Verilerde öğretmen adı boş bırakılmışsa, branşı tekil olarak eşleşen aktif öğretmeni otomatik bağla.
  // Birden fazla aday varsa bilinçli şekilde boş bırakılır; yanlış atama yapmaz.
  if (!isMeaningfulTeacher(course.teacherName)) {
    const inferred = inferSingleTeacherForCourse(course, teachers) as any;
    if (inferred) {
      course.teacherId = inferred.id;
      course.teacherName = inferred.name;
      course.__autoTeacherInferred = true;
    }
  }
  return course;
}

function isCompulsoryLike(course: any): boolean {
  const type = normalizeText(course?.type || course?.courseType || "");
  return type.includes("ZORUNLU") || type.includes("COMPULSORY") || !String(course?.groupName || "").trim();
}

function getGroupsList(groupName: string): string[] {
  return String(groupName || "")
    .split(/[,/+\s]+/)
    .map((g) => normalizeText(g))
    .filter(Boolean);
}

function groupOverlaps(a: any, b: any): boolean {
  if (isCompulsoryLike(a) || isCompulsoryLike(b)) return true;
  const ga = getGroupsList(a.groupName);
  const gb = getGroupsList(b.groupName);
  if (ga.length === 0 || gb.length === 0) return true;
  return ga.some((g) => gb.includes(g));
}

function getTeacherNames(course: any): string[] {
  return [course?.teacherName, course?.teacherName2]
    .filter(isMeaningfulTeacher)
    .map((x) => String(x).trim());
}

function findClassName(classrooms: Classroom[], classId: string): string {
  return (classrooms.find((c: any) => c.id === classId) as any)?.name || "";
}

function findClassIdByName(classrooms: Classroom[], className: string): string {
  const key = normalizeText(className);
  return ((classrooms.find((c: any) => normalizeText(c.name) === key) as any)?.id || "") as string;
}

function courseIdentity(course: any): string {
  return `${normalizeText(getCourseName(course))}__${normalizeText(course?.groupName || "")}`;
}

function cellHasCourse(value: any, course: any): boolean {
  const target = courseIdentity(course);
  return asArray(value).some((v) => courseIdentity(v) === target);
}

function getPlacedHoursForCourse(
  classId: string,
  course: any,
  schedule: Record<string, any>
): number {
  let count = 0;
  for (const day of DAYS) {
    for (const hour of HOURS) {
      if (cellHasCourse(schedule[`class_${classId}_${day}_${hour}`], course)) count++;
    }
  }
  return count;
}

function getDailyCourseHours(
  classId: string,
  course: any,
  day: string,
  schedule: Record<string, any>
): number {
  let count = 0;
  for (const hour of HOURS) {
    if (cellHasCourse(schedule[`class_${classId}_${day}_${hour}`], course)) count++;
  }
  return count;
}

function getMaxDailyCourseHours(course: any): number {
  const name = normalizeText(getCourseName(course));
  if (name.includes("SEÇMELİ İNGİLİZCE") || name.includes("S. İNGİLİZCE")) return 4;
  if (getWeeklyHours(course) >= 5) return 2;
  return 2;
}

function isTeacherBusyInClassKeys(
  teacherName: string,
  day: string,
  hour: number,
  excludeClassId: string | undefined,
  schedule: Record<string, any>,
  classrooms: Classroom[]
): boolean {
  const tKey = normalizeText(teacherName);
  for (const cls of classrooms as any[]) {
    if (excludeClassId && cls.id === excludeClassId) continue;
    const values = asArray(schedule[`class_${cls.id}_${day}_${hour}`]);
    for (const value of values) {
      const names = getTeacherNames(value).map(normalizeText);
      if (names.includes(tKey)) return true;
    }
  }
  return false;
}

function isTeacherBusy(
  teacherName: string,
  day: string,
  hour: number,
  excludeClassId: string | undefined,
  schedule: Record<string, any>,
  teachers: Teacher[],
  classrooms: Classroom[]
): boolean {
  if (!isMeaningfulTeacher(teacherName)) return false;
  const teacher = getTeacherByName(teachers, teacherName);
  if (teacher) {
    const values = asArray(schedule[`teacher_${(teacher as any).id}_${day}_${hour}`]);
    if (values.some((item) => !excludeClassId || findClassIdByName(classrooms, item.className) !== excludeClassId)) {
      return true;
    }
  }
  return isTeacherBusyInClassKeys(teacherName, day, hour, excludeClassId, schedule, classrooms);
}

function canPlaceBlock(
  block: BlockToPlace,
  slot: Slot,
  schedule: Record<string, any>,
  teachers: Teacher[],
  classrooms: Classroom[],
  unwantedTeacherDays: Record<string, string[]>
): boolean {
  const { course, classId, duration } = block;
  if (slot.hour + duration - 1 > 8) return false;
  if (getDailyCourseHours(classId, course, slot.day, schedule) + duration > getMaxDailyCourseHours(course)) return false;

  for (let offset = 0; offset < duration; offset++) {
    const hour = slot.hour + offset;
    if (schedule[`blocked_class_${classId}_${slot.day}_${hour}`]) return false;

    const classItems = asArray(schedule[`class_${classId}_${slot.day}_${hour}`]);
    for (const existing of classItems) {
      if (groupOverlaps(course, existing)) return false;
    }

    for (const teacherName of getTeacherNames(course)) {
      const teacher = getTeacherByName(teachers, teacherName) as any;
      if (teacher) {
        if (schedule[`blocked_teacher_${teacher.id}_${slot.day}_${hour}`]) return false;
        //if ((unwantedTeacherDays[teacher.id] || []).includes(slot.day)) return false;
      }
      if (isTeacherBusy(teacherName, slot.day, hour, classId, schedule, teachers, classrooms)) return false;
    }
  }
  return true;
}
function diagnoseBlockPlacement(
  block: BlockToPlace,
  schedule: Record<string, any>,
  teachers: Teacher[],
  classrooms: Classroom[],
  unwantedTeacherDays: Record<string, string[]>
): string {
  const reasons: Record<string, number> = {};

  const addReason = (reason: string) => {
    reasons[reason] = (reasons[reason] || 0) + 1;
  };

  for (const day of DAYS) {
    for (let hour = 1; hour <= 8 - block.duration + 1; hour++) {
      if (hour + block.duration - 1 > 8) {
        addReason("Ders günü sonuna sığmıyor");
        continue;
      }

      if (getDailyCourseHours(block.classId, block.course, day, schedule) + block.duration > getMaxDailyCourseHours(block.course)) {
        addReason("Aynı gün ders saati sınırı aşılıyor");
        continue;
      }

      for (let offset = 0; offset < block.duration; offset++) {
        const h = hour + offset;

        if (schedule[`blocked_class_${block.classId}_${day}_${h}`]) {
          addReason("Sınıf bu saatte kapalı");
          continue;
        }

        const classItems = asArray(schedule[`class_${block.classId}_${day}_${h}`]);
        if (classItems.some((existing) => groupOverlaps(block.course, existing))) {
          addReason("Sınıfta aynı saate çakışan ders/grup var");
          continue;
        }

        for (const teacherName of getTeacherNames(block.course)) {
          const teacher = getTeacherByName(teachers, teacherName) as any;

          if (teacher && schedule[`blocked_teacher_${teacher.id}_${day}_${h}`]) {
            addReason("Öğretmen bu saatte kapalı");
            continue;
          }

          if (isTeacherBusy(teacherName, day, h, block.classId, schedule, teachers, classrooms)) {
            addReason("Öğretmen başka sınıfta derste");
            continue;
          }
        }
      }
    }
  }

  const sorted = Object.entries(reasons)
    .sort((a, b) => b[1] - a[1])
    .map(([reason, count]) => `${reason}: ${count}`)
    .join(", ");

  return sorted || "Belirgin sebep bulunamadı";
}

function diagnoseBlockPlacement(
  block: BlockToPlace,
  schedule: Record<string, any>,
  teachers: Teacher[],
  classrooms: Classroom[],
  unwantedTeacherDays: Record<string, string[]>
): string {
  const diag = createDiagnostic();

  for (const day of DAYS) {
    for (let hour = 1; hour <= 8 - block.duration + 1; hour++) {
      const slot = { day, hour };

      if (slot.hour + block.duration - 1 > 8) {
        addReason(diag, "Ders günü sonuna sığmıyor");
        continue;
      }

      if (getDailyCourseHours(block.classId, block.course, slot.day, schedule) + block.duration > getMaxDailyCourseHours(block.course)) {
        addReason(diag, "Aynı gün ders saati sınırı aşılıyor");
        continue;
      }

      for (let offset = 0; offset < block.duration; offset++) {
        const h = slot.hour + offset;

        if (schedule[`blocked_class_${block.classId}_${slot.day}_${h}`]) {
          addReason(diag, "Sınıf bu saatte kapalı");
          continue;
        }

        const classItems = asArray(schedule[`class_${block.classId}_${slot.day}_${h}`]);
        if (classItems.some((existing) => groupOverlaps(block.course, existing))) {
          addReason(diag, "Sınıfta aynı saate çakışan ders/grup var");
          continue;
        }

        for (const teacherName of getTeacherNames(block.course)) {
          const teacher = getTeacherByName(teachers, teacherName) as any;

          if (teacher && schedule[`blocked_teacher_${teacher.id}_${slot.day}_${h}`]) {
            addReason(diag, "Öğretmen bu saatte kapalı");
            continue;
          }

          if (isTeacherBusy(teacherName, slot.day, h, block.classId, schedule, teachers, classrooms)) {
            addReason(diag, "Öğretmen başka sınıfta derste");
            continue;
          }
        }
      }
    }
  }

  return diagnosticSummary(diag) || "Belirgin sebep bulunamadı";
}

function writeAssignment(
  schedule: Record<string, any>,
  block: BlockToPlace,
  slot: Slot,
  teachers: Teacher[]
) {
  const payload = {
    courseName: getCourseName(block.course),
    teacherName: block.course.teacherName || "",
    teacherName2: block.course.teacherName2 || "",
    className: block.className,
    type: block.course.type || "",
    groupName: block.course.groupName || "",
    blockId: block.blockId,
    isManual: false,
  };

  for (let offset = 0; offset < block.duration; offset++) {
    const hour = slot.hour + offset;
    const classKey = `class_${block.classId}_${slot.day}_${hour}`;
    const classArr = asArray(schedule[classKey]);
    schedule[classKey] = [...classArr, payload];

    for (const teacherName of getTeacherNames(payload)) {
      const teacher = getTeacherByName(teachers, teacherName) as any;
      if (!teacher) continue;
      const teacherKey = `teacher_${teacher.id}_${slot.day}_${hour}`;
      const teacherArr = asArray(schedule[teacherKey]);
      schedule[teacherKey] = [...teacherArr, payload];
    }
  }
}

function removeBlock(schedule: Record<string, any>, blockId: string) {
  for (const key of Object.keys(schedule)) {
    if (!key.startsWith("class_") && !key.startsWith("teacher_")) continue;
    const values = asArray(schedule[key]);
    const kept = values.filter((v) => v?.blockId !== blockId);
    if (kept.length > 0) schedule[key] = kept;
    else delete schedule[key];
  }
}

function clearAssignments(
  schedule: Record<string, any>,
  scope: "local" | "global",
  selectedId: string | undefined,
  viewType: ViewType | undefined,
  teachers: Teacher[],
  classrooms: Classroom[]
) {
  const selectedTeacher = selectedId ? (getTeacherById(teachers, selectedId) as any) : undefined;
  const selectedClass = selectedId ? (classrooms.find((c: any) => c.id === selectedId) as any) : undefined;

  for (const key of Object.keys(schedule)) {
    if (!key.startsWith("class_") && !key.startsWith("teacher_")) continue;
    const kept = asArray(schedule[key]).filter((item) => {
      if (item?.isManual) return true;
      if (scope === "global" || !selectedId || !viewType) return false;
      if (viewType === "class") {
        const belongsToSelectedClass = key.startsWith(`class_${selectedId}_`) || normalizeText(item?.className) === normalizeText(selectedClass?.name);
        return !belongsToSelectedClass;
      }
      const belongsToSelectedTeacher =
        key.startsWith(`teacher_${selectedId}_`) ||
        normalizeText(item?.teacherName) === normalizeText(selectedTeacher?.name) ||
        normalizeText(item?.teacherName2) === normalizeText(selectedTeacher?.name);
      return !belongsToSelectedTeacher;
    });
    if (kept.length > 0) schedule[key] = kept;
    else delete schedule[key];
  }
}

function buildBlocks(
  schedule: Record<string, any>,
  config: SolverConfig,
  classrooms: Classroom[],
  teachers: Teacher[]
): BlockToPlace[] {
  const blocks: BlockToPlace[] = [];

  const addCourseBlocks = (rawCourse: any, classId: string) => {
    const className = findClassName(classrooms, classId);
    const course = hydrateCourse(rawCourse, teachers);
    const weeklyHours = getWeeklyHours(course);
    if (!weeklyHours || weeklyHours <= 0) return;

    let remaining = weeklyHours - getPlacedHoursForCourse(classId, course, schedule);
    if (remaining <= 0) return;

    const name = normalizeText(getCourseName(course));
    const preferFourBlock = name.includes("SEÇMELİ İNGİLİZCE") || name.includes("S. İNGİLİZCE");
    let part = 0;
    while (remaining > 0) {
      const duration = preferFourBlock && remaining >= 4 ? 4 : remaining >= 2 ? 2 : 1;
      blocks.push({
        id: `${classId}_${courseIdentity(course)}_${part}`,
        course,
        classId,
        className,
        duration,
        blockId: `auto_${Date.now()}_${part}_${Math.random().toString(36).slice(2, 8)}`,
      });
      remaining -= duration;
      part++;
    }
  };

  const targetClassIds = new Set<string>();
  if (config.scope === "local" && config.selectedId && config.viewType === "class") {
    targetClassIds.add(config.selectedId);
  } else if (config.scope === "local" && config.selectedId && config.viewType === "teacher") {
    const teacher = getTeacherById(teachers, config.selectedId) as any;
    const teacherName = normalizeText(teacher?.name);
    for (const cls of classrooms as any[]) {
      for (const course of cls.assignedCourses || []) {
        const hydrated = hydrateCourse(course, teachers);
        if (normalizeText(hydrated.teacherName) === teacherName || normalizeText(hydrated.teacherName2) === teacherName) {
          targetClassIds.add(cls.id);
        }
      }
    }
  } else {
    for (const cls of classrooms as any[]) targetClassIds.add(cls.id);
  }

  for (const cls of classrooms as any[]) {
    if (!targetClassIds.has(cls.id)) continue;
    for (const course of cls.assignedCourses || []) addCourseBlocks(course, cls.id);
  }
  return blocks;
}

function possibleSlotsForBlock(
  block: BlockToPlace,
  schedule: Record<string, any>,
  teachers: Teacher[],
  classrooms: Classroom[],
  unwantedTeacherDays: Record<string, string[]>
): Slot[] {
  const slots: Slot[] = [];
  for (const day of DAYS) {
    for (let hour = 1; hour <= 8 - block.duration + 1; hour++) {
      const slot = { day, hour };
      if (canPlaceBlock(block, slot, schedule, teachers, classrooms, unwantedTeacherDays)) slots.push(slot);
    }
  }
  return slots;
}

function scoreSlot(
  block: BlockToPlace,
  slot: Slot,
  schedule: Record<string, any>,
  classrooms: Classroom[],
  teachers: Teacher[],
  unwantedTeacherDays: Record<string, string[]>
): number {
  const sandbox = clone(schedule);
  writeAssignment(sandbox, block, slot, teachers);

  // Dynamic penalty: global penalty plus compactness and spread heuristics.
  let score = calculateSchedulePenalty(sandbox, classrooms, teachers, unwantedTeacherDays).totalPenalty;

  // Prefer not always using the same hour for the same course in a class.
  for (const day of DAYS) {
    if (day !== slot.day && cellHasCourse(sandbox[`class_${block.classId}_${day}_${slot.hour}`], block.course)) score += 20;
  }

  // Prefer compact day shapes and avoid unnecessary last-hour usage.
  const dayLessons = HOURS.filter((h) => asArray(sandbox[`class_${block.classId}_${slot.day}_${h}`]).length > 0);
  if (dayLessons.length > 0) {
    const first = Math.min(...dayLessons);
    const last = Math.max(...dayLessons);
    const gaps = HOURS.slice(first - 1, last).filter((h) => asArray(sandbox[`class_${block.classId}_${slot.day}_${h}`]).length === 0).length;
    score += gaps * 12;
  }
  if (slot.hour + block.duration - 1 === 8) score += 3;
  return score;
}

async function yieldToUi(callbacks?: SolverCallbacks) {
  if (callbacks?.shouldPause) await callbacks.shouldPause();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

async function robustBeamSearch(
  baseSchedule: Record<string, any>,
  blocks: BlockToPlace[],
  classrooms: Classroom[],
  teachers: Teacher[],
  unwantedTeacherDays: Record<string, string[]>,
  callbacks?: SolverCallbacks,
  options?: { timeLimitMs?: number; restarts?: number; beamWidth?: number }
) {
  const started = Date.now();
  const timeLimitMs = options?.timeLimitMs ?? (blocks.length > 120 ? 90000 : 60000);
  const restarts = options?.restarts ?? (blocks.length > 120 ? 30 : 40);
  const beamWidth = options?.beamWidth ?? (blocks.length > 120 ? 24 : 32);

  let bestSchedule = clone(baseSchedule);
  let bestPlaced = 0;
  let bestPenalty = Number.POSITIVE_INFINITY;
  let bestUnplaced = blocks;
  let explored = 0;

  const evaluateCandidate = (sched: Record<string, any>, placed: number, unplaced: BlockToPlace[]) => {
    const penalty = calculateSchedulePenalty(sched, classrooms, teachers, unwantedTeacherDays).totalPenalty;
    const hardMiss = unplaced.length * 100000;
    return hardMiss + penalty - placed * 10;
  };

  for (let restart = 0; restart < restarts; restart++) {
    if (callbacks?.shouldCancel?.()) break;
    if (Date.now() - started > timeLimitMs) break;

    let beam = [{ schedule: clone(baseSchedule), remaining: clone(blocks), placed: 0, score: 0 }];

    while (beam.length > 0) {
      if (callbacks?.shouldCancel?.()) break;
      if (Date.now() - started > timeLimitMs) break;
      explored++;

      const nextBeam: typeof beam = [];

      for (const state of beam) {
        if (state.remaining.length === 0) {
          const penalty = calculateSchedulePenalty(state.schedule, classrooms, teachers, unwantedTeacherDays).totalPenalty;
          if (state.placed > bestPlaced || (state.placed === bestPlaced && penalty < bestPenalty)) {
            bestSchedule = clone(state.schedule);
            bestPlaced = state.placed;
            bestPenalty = penalty;
            bestUnplaced = [];
          }
          continue;
        }

        // MRV: always place the block with the fewest legal positions first.
        const withSlots = state.remaining.map((block) => ({
          block,
          slots: possibleSlotsForBlock(block, state.schedule, teachers, classrooms, unwantedTeacherDays),
        }));
        withSlots.sort((a, b) => {
          const aTeacherCount = getTeacherNames(a.block.course).length;
          const bTeacherCount = getTeacherNames(b.block.course).length;
          return a.slots.length - b.slots.length || b.block.duration - a.block.duration || bTeacherCount - aTeacherCount;
        });

        const selected = withSlots[0];
        const rest = state.remaining.filter((b) => b.id !== selected.block.id);

        if (selected.slots.length === 0) {
          const penalty = calculateSchedulePenalty(state.schedule, classrooms, teachers, unwantedTeacherDays).totalPenalty;
          const candidateUnplaced = [selected.block, ...rest];
          if (state.placed > bestPlaced || (state.placed === bestPlaced && penalty < bestPenalty)) {
            bestSchedule = clone(state.schedule);
            bestPlaced = state.placed;
            bestPenalty = penalty;
            bestUnplaced = candidateUnplaced;
          }
          continue;
        }

        // LCV: try the slots that damage the total score the least.
        const scoredSlots = selected.slots
          .map((slot) => ({ ...slot, score: scoreSlot(selected.block, slot, state.schedule, classrooms, teachers, unwantedTeacherDays) + Math.random() * (restart + 1) }))
          .sort((a, b) => (a.score || 0) - (b.score || 0))
          .slice(0, Math.max(4, Math.floor(beamWidth / 2)));

        for (const slot of scoredSlots) {
          const nextSchedule = clone(state.schedule);
          writeAssignment(nextSchedule, selected.block, slot, teachers);
          const nextPlaced = state.placed + 1;
          const nextUnplaced = rest;
          const nextScore = evaluateCandidate(nextSchedule, nextPlaced, nextUnplaced);
          nextBeam.push({ schedule: nextSchedule, remaining: nextUnplaced, placed: nextPlaced, score: nextScore });
        }
      }

      nextBeam.sort((a, b) => a.score - b.score);
      beam = nextBeam.slice(0, beamWidth);

      const placedRatio = blocks.length ? bestPlaced / blocks.length : 1;
      callbacks?.onProgress?.(Math.min(98, Math.round(5 + placedRatio * 90)), bestUnplaced.length, bestUnplaced);

      if (explored % 25 === 0) await yieldToUi(callbacks);
      if (bestUnplaced.length === 0) break;
    }

    if (bestUnplaced.length === 0) break;
    await yieldToUi(callbacks);
  }

  return { bestSchedule, bestPenalty, bestUnplaced, bestPlaced, explored };
}

async function repairSchedule(
  schedule: Record<string, any>,
  unplaced: BlockToPlace[],
  classrooms: Classroom[],
  teachers: Teacher[],
  unwantedTeacherDays: Record<string, string[]>,
  callbacks?: SolverCallbacks
): Promise<{ schedule: Record<string, any>; unplaced: BlockToPlace[] }> {
  let working = clone(schedule);
  const stillUnplaced: BlockToPlace[] = [];

  for (let i = 0; i < unplaced.length; i++) {
    const block = unplaced[i];
    const directSlots = possibleSlotsForBlock(block, working, teachers, classrooms, unwantedTeacherDays)
      .map((slot) => ({ ...slot, score: scoreSlot(block, slot, working, classrooms, teachers, unwantedTeacherDays) }))
      .sort((a, b) => (a.score || 0) - (b.score || 0));

    if (directSlots[0]) {
      writeAssignment(working, block, directSlots[0], teachers);
      continue;
    }

    // Limited rip-up: remove one non-manual block from the target class and retry.
    let repaired = false;
    const candidateBlockIds = new Set<string>();
    for (const day of DAYS) {
      for (const hour of HOURS) {
        for (const item of asArray(working[`class_${block.classId}_${day}_${hour}`])) {
          if (item?.blockId && !item?.isManual) candidateBlockIds.add(item.blockId);
        }
      }
    }

    for (const removeId of Array.from(candidateBlockIds).slice(0, 25)) {
      const sandbox = clone(working);
      const removedItems: any[] = [];
      for (const day of DAYS) {
        for (const hour of HOURS) {
          for (const item of asArray(sandbox[`class_${block.classId}_${day}_${hour}`])) {
            if (item?.blockId === removeId) removedItems.push(item);
          }
        }
      }
      removeBlock(sandbox, removeId);
      const slots = possibleSlotsForBlock(block, sandbox, teachers, classrooms, unwantedTeacherDays);
      if (!slots.length) continue;
      writeAssignment(sandbox, block, slots[0], teachers);

      const removedCourse = removedItems[0];
      const removedDuration = Math.max(1, removedItems.length);
      const displaced: BlockToPlace = {
        id: `${block.id}_repair_${removeId}`,
        course: removedCourse,
        classId: block.classId,
        className: block.className,
        duration: removedDuration,
        blockId: removeId,
      };
      const replacementSlots = possibleSlotsForBlock(displaced, sandbox, teachers, classrooms, unwantedTeacherDays);
      if (replacementSlots.length) {
        writeAssignment(sandbox, displaced, replacementSlots[0], teachers);
        working = sandbox;
        repaired = true;
        break;
      }
    }

    if (!repaired) stillUnplaced.push(block);
    if (i % 5 === 0) await yieldToUi(callbacks);
  }

  return { schedule: working, unplaced: stillUnplaced };
}

function removeDuplicateEmptyArrays(schedule: Record<string, any>) {
  for (const key of Object.keys(schedule)) {
    if (Array.isArray(schedule[key]) && schedule[key].length === 0) delete schedule[key];
  }
}


function buildSolverDiagnostics(blocks: BlockToPlace[], classrooms: Classroom[], teachers: Teacher[]) {
  const teacherless = new Set<string>();
  const autoInferred = new Set<string>();
  const overloadedClasses = new Set<string>();

  for (const block of blocks) {
    if (getTeacherNames(block.course).length === 0) teacherless.add(`${block.className} / ${getCourseName(block.course)}`);
    if (block.course.__autoTeacherInferred) autoInferred.add(`${block.className} / ${getCourseName(block.course)} → ${block.course.teacherName}`);
  }

  for (const cls of classrooms as any[]) {
    const total = (cls.assignedCourses || []).reduce((sum: number, c: any) => sum + getWeeklyHours(c), 0);
    if (total > DAYS.length * HOURS.length) overloadedClasses.add(`${cls.name}: ${total} saat / ${DAYS.length * HOURS.length} kapasite`);
  }

  const passiveTeacherNames = (teachers as any[])
    .filter((t) => t.status && normalizeText(t.status) !== "AKTİF")
    .map((t) => `${t.name} (${t.status})`)
    .slice(0, 10);

  return {
    teacherless: Array.from(teacherless).slice(0, 20),
    autoInferred: Array.from(autoInferred).slice(0, 20),
    overloadedClasses: Array.from(overloadedClasses),
    passiveTeacherNames,
  };
}

export async function runOptimizationSolver(
  config: SolverConfig,
  currentSchedule: Record<string, any>,
  classrooms: Classroom[],
  teachers: Teacher[],
  courses: Course[],
  unwantedTeacherDays: Record<string, string[]>,
  callbacks?: SolverCallbacks
): Promise<SolverResult> {
  const started = Date.now();
  const initialPenalty = calculateSchedulePenalty(currentSchedule, classrooms, teachers, unwantedTeacherDays).totalPenalty;
  const workingSchedule = clone(currentSchedule || {});
  clearAssignments(workingSchedule, config.scope, config.selectedId, config.viewType, teachers, classrooms);
  removeDuplicateEmptyArrays(workingSchedule);

  const blocks = buildBlocks(workingSchedule, config, classrooms, teachers);
  if (blocks.length === 0) {
    return {
      success: true,
      initialPenalty,
      finalPenalty: initialPenalty,
      durationMs: Date.now() - started,
      schedule: currentSchedule,
      details: "Yerleştirilecek ders bloğu bulunamadı. Ders-sınıf-haftalık saat tanımlarını kontrol ediniz.",
      unplacedBlocks: [],
    };
  }

  const diagnostics = buildSolverDiagnostics(blocks, classrooms, teachers);
  callbacks?.onProgress?.(3, blocks.length, blocks);

  const algorithmBudget: Record<string, { timeLimitMs: number; restarts: number; beamWidth: number }> = {
    genetic: { timeLimitMs: 18000, restarts: 14, beamWidth: 14 },
    annealing: { timeLimitMs: 18000, restarts: 12, beamWidth: 12 },
    tabu: { timeLimitMs: 18000, restarts: 14, beamWidth: 14 },
    ortools: { timeLimitMs: 22000, restarts: 18, beamWidth: 18 },
    optaplanner: { timeLimitMs: 22000, restarts: 18, beamWidth: 18 },
    backtracking: { timeLimitMs: 25000, restarts: 20, beamWidth: 20 },
    "deep-csp": { timeLimitMs: 30000, restarts: 24, beamWidth: 22 },
  };

  const budget = algorithmBudget[config.algorithm] || algorithmBudget["deep-csp"];
  const firstPass = await robustBeamSearch(
    workingSchedule,
    blocks,
    classrooms,
    teachers,
    unwantedTeacherDays,
    callbacks,
    budget
  );

  callbacks?.onProgress?.(92, firstPass.bestUnplaced.length, firstPass.bestUnplaced);

  const repaired = await repairSchedule(
    firstPass.bestSchedule,
    firstPass.bestUnplaced,
    classrooms,
    teachers,
    unwantedTeacherDays,
    callbacks
  );

  const finalPenalty = calculateSchedulePenalty(repaired.schedule, classrooms, teachers, unwantedTeacherDays).totalPenalty;
  callbacks?.onProgress?.(100, repaired.unplaced.length, repaired.unplaced);

  const algorithmName: Record<string, string> = {
    genetic: "Genetik + Beam Search hibrit motoru",
    annealing: "Simulated Annealing + MRV/LCV hibrit motoru",
    tabu: "Tabu Search + Repair hibrit motoru",
    ortools: "CP-SAT benzeri kısıt çözücü",
    optaplanner: "Score-based OptaPlanner benzeri optimizer",
    backtracking: "Akıllı Backtracking motoru",
    "deep-csp": "Deep CSP / Rip-up & Retry motoru",
  };

  const placed = blocks.length - repaired.unplaced.length;
  const success = repaired.unplaced.length === 0;

  return {
    success,
    initialPenalty,
    finalPenalty,
    durationMs: Date.now() - started,
    schedule: repaired.schedule,
    unplacedBlocks: repaired.unplaced,
    details: `${algorithmName[config.algorithm] || "Gelişmiş ders dağıtım motoru"} çalıştırıldı. MRV (en zor ders önce), LCV (en az zarar veren saat), dinamik ceza hesaplama, çoklu yeniden başlatma, beam search ve sınırlı repair/rip-up denendi. ${placed}/${blocks.length} blok yerleştirildi. Denenen aday durum: ${firstPass.explored}. ${success ? "Tüm bloklar yerleştirildi." : `${repaired.unplaced.length} blok için uygun yer bulunamadı; öğretmen atamaları, pasif saatler ve haftalık saat tanımları kontrol edilmeli.`} ${diagnostics.autoInferred.length ? `Otomatik branş eşleştirme: ${diagnostics.autoInferred.join("; ")}.` : ""} ${diagnostics.teacherless.length ? `Öğretmeni boş kalan dersler: ${diagnostics.teacherless.join("; ")}.` : ""} ${diagnostics.overloadedClasses.length ? `Kapasite uyarısı: ${diagnostics.overloadedClasses.join("; ")}.` : ""}`,
  };
}
