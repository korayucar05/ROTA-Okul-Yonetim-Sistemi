import React, { useState, useEffect, useMemo } from "react";
import { Classroom, Teacher, Course } from "../types";
import {
  CalendarDays,
  Users,
  BookOpen,
  Clock,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Sparkles,
  Loader2,
  CheckCircle2,
  XCircle,
  MoreVertical,
  Play,
  RefreshCw,
  X,
  Calendar,
  Settings,
  ShieldAlert,
  Award,
  FileText,
  Check,
  Plus,
  Trash2,
  Eye,
} from "lucide-react";
import { calculateSchedulePenalty } from "../utils/penaltyCalculator";
import { runOptimizationSolver } from "../utils/schedulingSolvers";
import { solveSingleCourseDeepCSP } from "../utils/cspSolver";

interface SchedulePlannerModuleProps {
  teachers: Teacher[];
  classrooms: Classroom[];
  courses: Course[];
}

const DAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma"];
const HOURS = Array.from({ length: 8 }, (_, i) => i + 1);

const getCourseColors = (type: string, groupName: string = "") => {
  const isCompulsory = type === "Zorunlu Ders" || type === "compulsory";
  if (isCompulsory) {
    return {
      bg: "bg-emerald-50/70 border-emerald-100/80 hover:bg-emerald-100",
      text: "text-emerald-800",
      badge:
        "bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200",
    };
  }

  if (!groupName || groupName.trim() === "") {
    return {
      bg: "bg-amber-50/60 border-amber-100/80 hover:bg-amber-100",
      text: "text-amber-800",
      badge: "bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-200",
    };
  }

  if (groupName.includes("SAY")) {
    return {
      bg: "bg-rose-50/70 border-rose-100/80 hover:bg-rose-100",
      text: "text-rose-800",
      badge: "bg-rose-100 text-rose-700 border-rose-200 hover:bg-rose-200",
    };
  }

  if (groupName.includes("EA")) {
    return {
      bg: "bg-blue-50/70 border-blue-100/80 hover:bg-blue-100",
      text: "text-blue-800",
      badge: "bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200",
    };
  }

  if (groupName.includes("SÖZ")) {
    return {
      bg: "bg-orange-50/70 border-orange-100/80 hover:bg-orange-100",
      text: "text-orange-800",
      badge:
        "bg-orange-100 text-orange-700 border-orange-200 hover:bg-orange-200",
    };
  }

  if (groupName.includes("DİL")) {
    return {
      bg: "bg-fuchsia-50/70 border-fuchsia-100/80 hover:bg-fuchsia-100",
      text: "text-fuchsia-800",
      badge:
        "bg-fuchsia-100 text-fuchsia-700 border-fuchsia-200 hover:bg-fuchsia-200",
    };
  }

  return {
    bg: "bg-amber-50/60 border-amber-100/80 hover:bg-amber-100",
    text: "text-amber-800",
    badge: "bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-200",
  };
};

const checkClassroomConflict = (courseToPlace: any, existing: any[], cls: any) => {
  const activeGroups = cls?.groups || [];
  const maxGroups = activeGroups.length > 0 ? activeGroups.length : 1;

  const isCompulsory = (c: any) => c?.type === "compulsory" || c?.type === "Zorunlu Ders";
  
  const getGroups = (c: any) => {
    if (isCompulsory(c)) return [];
    if (!c?.groupName || typeof c.groupName !== "string") return [];
    return c.groupName.split(",").map((g: string) => g.trim()).filter(Boolean);
  };

  const isCommon = (c: any) => {
    if (isCompulsory(c)) return true;
    const grps = getGroups(c);
    if (grps.length === 0) return true;
    if (activeGroups.length === 0) return true;
    if (!grps.some((g: string) => activeGroups.includes(g))) return true;
    return false;
  };

  const isNewCommon = isCommon(courseToPlace);

  if (isNewCommon) {
    if (existing.length > 0) {
      return {
        fits: false,
        reason: "Ortak dersler tek ders olarak bir hücreye atanabilir! Hücrede zaten başka bir ders var."
      };
    }
  } else {
    const hasCommon = existing.some(c => isCommon(c));
    if (hasCommon) {
      return {
        fits: false,
        reason: "Ortak bir dersin bulunduğu hücreye başka bir ders atanamaz!"
      };
    }

    const newGroups = getGroups(courseToPlace);
    const occupiedGroups: string[] = [];
    for (const c of existing) {
      const cGroups = getGroups(c);
      occupiedGroups.push(...cGroups);
    }

    const overlap = newGroups.filter((g: string) => occupiedGroups.includes(g));
    if (overlap.length > 0) {
      return {
        fits: false,
        reason: `Grup çakışması! "${overlap.join(", ")}" grubu/grupları için bu saatte zaten başka bir ders atanmıştır.`
      };
    }

    const allAssignedGroups = Array.from(new Set([...occupiedGroups, ...newGroups]));
    if (allAssignedGroups.length > maxGroups) {
      return {
        fits: false,
        reason: `Grup sayısı sınırı aşıldı! Bu sınıfta en fazla ${maxGroups} grup bulunabilir.`
      };
    }
  }

  return { fits: true };
};

// A simple local state to hold the assignments.
// In a real app, this would be persisted in local storage or a database.
// key format: "class_${classId}_${day}_${hour}" -> { courseName, teacherId }
// or "teacher_${teacherId}_${day}_${hour}" -> { courseName, classId }

export default function SchedulePlannerModule({
  teachers,
  classrooms,
  courses,
}: SchedulePlannerModuleProps) {
  const [viewType, setViewType] = useState<"class" | "teacher">("class");
  const [selectedId, setSelectedId] = useState<string>("");

  const sanitizeScheduleData = (data: Record<string, any>) => {
    if (!data) return data;
    const target11A = classrooms.find(
      (c) =>
        c &&
        c.name &&
        (c.name.trim() === "11-A" ||
          c.name.trim() === "11 A" ||
          c.name.trim() === "11A")
    );
    if (!target11A) return data;

    const classId = target11A.id;
    const prefix = `class_${classId}_`;
    const cleaned = { ...data };

    Object.keys(cleaned).forEach((key) => {
      // 1. Remove placements for 11-A
      if (key.startsWith(prefix)) {
        const val = cleaned[key];
        if (val) {
          const arr = Array.isArray(val) ? val : [val];
          const filtered = arr.filter((item: any) => {
            if (!item || !item.courseName) return true;
            const lowerName = item.courseName.toLowerCase();
            return (
              !lowerName.includes("seçmeli ingilizce") &&
              !lowerName.includes("s. ingilizce")
            );
          });
          if (filtered.length > 0) {
            cleaned[key] = filtered;
          } else {
            delete cleaned[key];
          }
        }
      }
      // 2. Also remove matching teacher placements where classroom is 11-A
      if (key.startsWith("teacher_")) {
        const val = cleaned[key];
        if (val) {
          const arr = Array.isArray(val) ? val : [val];
          const filtered = arr.filter((item: any) => {
            if (!item) return true;
            const isTargetClass =
              item.classId === classId ||
              item.className?.trim() === "11-A" ||
              item.className?.trim() === "11 A" ||
              item.className?.trim() === "11A";
            if (isTargetClass && item.courseName) {
              const lowerName = item.courseName.toLowerCase();
              if (
                lowerName.includes("seçmeli ingilizce") ||
                lowerName.includes("s. ingilizce")
              ) {
                return false;
              }
            }
            return true;
          });
          if (filtered.length > 0) {
            cleaned[key] = filtered;
          } else {
            delete cleaned[key];
          }
        }
      }
    });

    return cleaned;
  };

  // Storage for assignments: { [cellKey]: { courseName, teacherId, classId } }
  const [rawScheduleData, setRawScheduleData] = useState<Record<string, any>>({});

  const scheduleData = useMemo(() => {
    return sanitizeScheduleData(rawScheduleData);
  }, [rawScheduleData, classrooms]);

  const setScheduleData = (
    val: Record<string, any> | ((prev: Record<string, any>) => Record<string, any>)
  ) => {
    setRawScheduleData((prev) => {
      const next = typeof val === "function" ? val(prev) : val;
      return sanitizeScheduleData(next);
    });
  };

  const [isDbLoading, setIsDbLoading] = useState(true);

  useEffect(() => {
    import("localforage").then((lf) => {
      lf.default
        .getItem<string>("scheduleData")
        .then((saved) => {
          if (saved) {
            try {
              setScheduleData(JSON.parse(saved));
            } catch (e) {
              console.error("Failed to parse scheduleData");
            }
          } else {
            // Fallback to localStorage for backward compatibility
            const lsSaved = localStorage.getItem("scheduleData");
            if (lsSaved) {
              try {
                setScheduleData(JSON.parse(lsSaved));
              } catch (e) {}
            }
          }
          setIsDbLoading(false);
        })
        .catch((e) => {
          console.error("Failed to load scheduleData from localforage", e);
          setIsDbLoading(false);
        });
    });
  }, []);

  useEffect(() => {
    if (!isDbLoading) {
      import("localforage").then((lf) => {
        lf.default
          .setItem("scheduleData", JSON.stringify(scheduleData))
          .catch((e) => {
            console.error("Failed to save scheduleData to localforage", e);
          });
      });
      // Try to save to localStorage as fallback, ignoring quota errors
      try {
        localStorage.setItem("scheduleData", JSON.stringify(scheduleData));
      } catch (e) {}
    }
  }, [scheduleData, isDbLoading]);

  const [activeBlock, setActiveBlock] = useState<{
    courseName: string;
    teacherName?: string;
    duration: number;
    type?: string;
    groupName?: string;
    className?: string;
    originalIndex: number;
  } | null>(null);

  const [confirmClassDelete, setConfirmClassDelete] = useState(false);
  const [confirmTeacherDelete, setConfirmTeacherDelete] = useState(false);
  const [confirmAllClassesDelete, setConfirmAllClassesDelete] = useState(false);
  const [confirmAllTeachersDelete, setConfirmAllTeachersDelete] =
    useState(false);

  const [cancelModal, setCancelModal] = useState<{
    isOpen: boolean;
    type: "class_single" | "teacher_single" | "all_classes" | "all_teachers";
    exceptManual: boolean;
  }>({
    isOpen: false,
    type: "class_single",
    exceptManual: false,
  });

  // Solver states for auto scheduling
  const [solverRunning, setSolverRunning] = useState(false);
  const [solverProgress, setSolverProgress] = useState(0);
  const [solverTargetCourse, setSolverTargetCourse] = useState<any | null>(
    null,
  );
  const [solverResult, setSolverResult] = useState<{
    success: boolean;
    reasons?: string[];
    courseName?: string;
  } | null>(null);
  const [activeMenuCourseIndex, setActiveMenuCourseIndex] = useState<
    number | null
  >(null);
  const [previewClassroom, setPreviewClassroom] = useState<any | null>(null);
  const [cancelingAssignment, setCancelingAssignment] = useState<{
    day: string;
    hour: number;
    assignment: any;
  } | null>(null);
  const [unwantedTeacherDays, setUnwantedTeacherDays] = useState<
    Record<string, string[]>
  >({});
  const [isOptimizerOpen, setIsOptimizerOpen] = useState(false);
  const [isTeacherSettingsOpen, setIsTeacherSettingsOpen] = useState(false);
  const [isSolverPaused, setIsSolverPaused] = useState(false);
  const solverPausedRef = React.useRef(false);
  const solverCancelledRef = React.useRef(false);
  const [unplacedInfo, setUnplacedInfo] = useState<{count: number, details: any[]}>({count: 0, details: []});
  const [selectedAlgorithm, setSelectedAlgorithm] = useState<
    | "deep-csp"
    | "genetic"
    | "annealing"
    | "tabu"
    | "ortools"
    | "optaplanner"
    | "gemini"
    | "backtracking"
  >("deep-csp");
  const [selectedScope, setSelectedScope] = useState<"local" | "global">(
    "local",
  );
  const [dbLibraries, setDbLibraries] = useState<any[]>([]);
  const [dbRuns, setDbRuns] = useState<any[]>([]);
  const [showPenaltyDetails, setShowPenaltyDetails] = useState(false);

  const [timetable, setTimetable] = useState<any[]>(() => {
    const saved = localStorage.getItem("school_timetable");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {}
    }
    return [
      { hour: 1, start: "08:30", end: "09:10" },
      { hour: 2, start: "09:20", end: "10:00" },
      { hour: 3, start: "10:10", end: "10:50" },
      { hour: 4, start: "11:00", end: "11:40" },
      { hour: 5, start: "11:50", end: "12:30" },
      { hour: 6, start: "13:30", end: "14:10" },
      { hour: 7, start: "14:20", end: "15:00" },
      { hour: 8, start: "15:10", end: "15:50" },
    ];
  });

  const fetchDbData = async () => {
    try {
      const libsRes = await fetch("/api/scheduling/libraries");
      if (libsRes.ok) {
        const libs = await libsRes.json();
        setDbLibraries(libs);
      }
      const runsRes = await fetch("/api/scheduling/runs");
      if (runsRes.ok) {
        const runs = await runsRes.json();
        setDbRuns(runs);
      }
    } catch (e) {
      console.error("Error fetching scheduling data from backend:", e);
    }
  };

  useEffect(() => {
    fetchDbData();
    const saved = localStorage.getItem("scheduling_teacher_unwanted_days");
    if (saved) {
      try {
        setUnwantedTeacherDays(JSON.parse(saved));
      } catch (e) {}
    }
    const savedTimetable = localStorage.getItem("school_timetable");
    if (savedTimetable) {
      try {
        const parsed = JSON.parse(savedTimetable);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTimetable(parsed);
        }
      } catch (e) {}
    }
  }, []);

  const handleRunOptimizer = async () => {
    setSolverRunning(true);
    setSolverProgress(10);
    setSolverTargetCourse({
      courseName:
        selectedAlgorithm === "genetic"
          ? "Genetik Algoritma"
          : selectedAlgorithm === "annealing"
            ? "Simulated Annealing"
            : selectedAlgorithm === "tabu"
              ? "Tabu Search"
              : selectedAlgorithm === "ortools"
                ? "Google OR-Tools"
                : selectedAlgorithm === "backtracking"
                  ? "Geriye Dönük Akıllı Dağıtım"
                  : "OptaPlanner",
    });
    setSolverResult(null);

    // Progress simulation
    let progress = 10;
    const interval = setInterval(() => {
      progress += Math.floor(Math.random() * 15) + 5;
      if (progress >= 95) {
        progress = 95;
        clearInterval(interval);
      }
      setSolverProgress(progress);
    }, 100);

    setTimeout(async () => {
      clearInterval(interval);
      setSolverProgress(100);

      try {
        if (selectedAlgorithm === "gemini") {
          const response = await fetch("/api/scheduling/gemini", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              classrooms,
              teachers,
              scheduleData,
            }),
          });

          if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || "Gemini API hatası oluştu.");
          }

          const responseData = await response.json();
          const newSchedule: Record<string, any> = {};

          // Preserve blocked cells
          Object.entries(scheduleData).forEach(([key, val]) => {
            if (key.startsWith("blocked_")) {
              newSchedule[key] = val;
            }
          });

          const sinifProgramlari = responseData.sinif_programlari || {};
          let placedCount = 0;
          let totalLessons = 0;

          Object.entries(sinifProgramlari).forEach(
            ([clsName, dayData]: [string, any]) => {
              const clsObj = classrooms.find((c) => c.name === clsName);
              if (!clsObj) return;

              Object.entries(dayData).forEach(
                ([day, hourList]: [string, any]) => {
                  if (!Array.isArray(hourList)) return;
                  hourList.forEach((courseName: string, idx: number) => {
                    const hour = idx + 1;
                    if (!courseName || courseName === "Boş") return;

                    totalLessons++;
                    const possibleAcList = (
                      clsObj.assignedCourses || []
                    ).filter((co) => co.courseName === courseName);

                    // Smart Selection Logic to avoid duplicates
                    const getPlacedHoursInNewSchedule = (acItem: any) => {
                      let count = 0;
                      const prefix = `class_${clsObj.id}_`;
                      Object.entries(newSchedule).forEach(([key, value]) => {
                        if (key.startsWith(prefix)) {
                          const arr = Array.isArray(value) ? value : [value];
                          arr.forEach((v: any) => {
                            if (
                              v?.courseName === acItem.courseName &&
                              (v?.groupName || "") === (acItem.groupName || "")
                            ) {
                              count++;
                            }
                          });
                        }
                      });
                      return count;
                    };

                    let ac = possibleAcList.find(
                      (co) =>
                        getPlacedHoursInNewSchedule(co) < (co.weeklyHours || 0),
                    );
                    if (!ac && possibleAcList.length > 0) {
                      ac = possibleAcList[0];
                    }

                    if (ac) {
                      const item = {
                        courseName: ac.courseName,
                        teacherName: ac.teacherName || "",
                        teacherName2: ac.teacherName2 || "",
                        className: clsObj.name,
                        type: ac.type || "",
                        groupName: ac.groupName || "",
                        blockId: `gemini_${Math.random().toString(36).substr(2, 9)}`,
                        isManual: false,
                      };
                      writeAssignment(
                        newSchedule,
                        day,
                        hour,
                        item,
                        clsObj.id,
                        "class",
                      );
                      placedCount++;
                    }
                  });
                },
              );
            },
          );

          setScheduleData(newSchedule);

          const logPayload = {
            algorithm: "Gemini AI Optimization",
            initial_penalty: 0,
            final_penalty: 0,
            duration_ms: 1200,
            status: "Success",
            details: `Gemini AI ile toplam ${placedCount}/${totalLessons} ders başarıyla dağıtıldı.`,
          };

          await fetch("/api/scheduling/runs", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(logPayload),
          });

          fetchDbData();

          setSolverResult({
            success: true,
            courseName: `Yöntem: Gemini AI (Toplam ${placedCount} ders başarıyla yerleştirildi)`,
          });

          return;
        }

        const algorithmsToTry = ["deep-csp", "backtracking", "genetic", "tabu", "annealing"];
        let currentAlgIndex = algorithmsToTry.indexOf(selectedAlgorithm);
        if (currentAlgIndex === -1) currentAlgIndex = 0;
        
        let successResult = false;
        let lastError = null;
        let result: any = null;
        let usedAlgorithm = selectedAlgorithm;

        for (let i = currentAlgIndex; i < algorithmsToTry.length; i++) {
           usedAlgorithm = algorithmsToTry[i] as any;
           try {
              result = await runOptimizationSolver(
                {
                  algorithm: usedAlgorithm,
                  scope: selectedScope,
                  selectedId,
                  viewType,
                },
                scheduleData,
                classrooms,
                teachers,
                courses,
                unwantedTeacherDays,
                {
                  onProgress: (p, info) => {
                    setSolverProgress(p);
                    if (info) {
                      setUnplacedInfo(info);
                    }
                  },
                  shouldPause: () => solverPausedRef.current,
                  shouldCancel: () => solverCancelledRef.current
                }
              );
              successResult = true;
              break;
           } catch (err: any) {
              console.warn(`Algorithm ${usedAlgorithm} failed:`, err);
              lastError = err;
              if (solverCancelledRef.current) break;
           }
        }

        if (!successResult) {
           throw lastError || new Error("Tüm algoritmalar denendi ancak çözüm bulunamadı.");
        }

        setScheduleData(result.schedule);

        // Log to database!
        const logPayload = {
          algorithm:
            usedAlgorithm === "deep-csp"
              ? "Deep CSP (Rip-up & Retry)"
              : usedAlgorithm === "genetic"
              ? "Genetic Algorithm"
              : usedAlgorithm === "annealing"
                ? "Simulated Annealing"
                : usedAlgorithm === "tabu"
                  ? "Tabu Search"
                  : usedAlgorithm === "ortools"
                    ? "Google OR-Tools"
                    : usedAlgorithm === "backtracking"
                      ? "Backtracking Solver"
                      : "OptaPlanner",
          initial_penalty: result.initialPenalty,
          final_penalty: result.finalPenalty,
          duration_ms: result.durationMs,
          status: "Success",
          details: result.details,
        };

        await fetch("/api/scheduling/runs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(logPayload),
        });

        // Refetch logs
        fetchDbData();

        setSolverResult({
          success: true,
          courseName: `Yöntem: ${logPayload.algorithm} (Ceza: ${result.initialPenalty} -> ${result.finalPenalty})`,
        });
      } catch (err: any) {
        console.error("Solver error:", err);
        setSolverResult({
          success: false,
          reasons: [err.message || "Bilinmeyen bir solver hatası oluştu."],
          courseName: "Optimizasyon Hatası",
        });
      } finally {
        setSolverRunning(false);
      }
    }, 1200);
  };

  useEffect(() => {
    setConfirmClassDelete(false);
    setConfirmTeacherDelete(false);
    setConfirmAllClassesDelete(false);
    setConfirmAllTeachersDelete(false);
  }, [selectedId, viewType]);

  const isTeacherBusy = (
    teacherName: string,
    day: string,
    hour: number,
    excludeClassId?: string,
    currentScheduleData: Record<string, any> = scheduleData,
  ) => {
    if (
      !teacherName ||
      teacherName === "Öğretmen Atanmadı" ||
      teacherName === "Belirtilmedi"
    )
      return false;

    const teacherObj = teachers.find((t) => t.name === teacherName);
    const teacherId = teacherObj?.id;

    if (teacherId) {
      if (currentScheduleData[`blocked_teacher_${teacherId}_${day}_${hour}`]) {
        return true;
      }
    }

    const suffix = `_${day}_${hour}`;

    for (const [key, value] of Object.entries(currentScheduleData)) {
      if (!value) continue;
      const arr = Array.isArray(value) ? value : [value];
      if (arr.length === 0) continue;

      if (key.startsWith("class_") && key.endsWith(suffix)) {
        if (excludeClassId && key.startsWith(`class_${excludeClassId}_`)) {
          continue;
        }
        if (
          arr.some(
            (v: any) =>
              v?.teacherName === teacherName || v?.teacherName2 === teacherName,
          )
        ) {
          return true;
        }
      }

      if (
        teacherId &&
        key.startsWith(`teacher_${teacherId}_`) &&
        key.endsWith(suffix)
      ) {
        return true;
      }
    }
    return false;
  };

  const isCourseAlreadyScheduledOnDay = (
    courseName: string,
    day: string,
    classId: string,
    currentScheduleData: Record<string, any> = scheduleData,
  ) => {
    for (let h = 1; h <= 8; h++) {
      const key = `class_${classId}_${day}_${h}`;
      const value = currentScheduleData[key];
      if (value) {
        const arr = Array.isArray(value) ? value : [value];
        if (arr.some((v: any) => v?.courseName === courseName)) {
          return true;
        }
      }
    }
    return false;
  };

  const getCourseHoursOnDay = (
    courseName: string,
    day: string,
    classId: string,
    currentScheduleData: Record<string, any> = scheduleData,
  ) => {
    let count = 0;
    for (let h = 1; h <= 8; h++) {
      const key = `class_${classId}_${day}_${h}`;
      const value = currentScheduleData[key];
      if (value) {
        const arr = Array.isArray(value) ? value : [value];
        if (arr.some((v: any) => v?.courseName === courseName)) {
          count++;
        }
      }
    }
    return count;
  };

  const writeAssignment = (
    newSchedule: Record<string, any>,
    day: string,
    hour: number,
    item: {
      courseName: string;
      teacherName?: string;
      teacherName2?: string;
      className?: string;
      type?: string;
      groupName?: string;
    },
    currentSelectedId: string,
    currentViewType: "class" | "teacher",
  ) => {
    let classId = "";
    let className = "";

    if (currentViewType === "class") {
      classId = currentSelectedId;
      const cls = classrooms.find((c) => c.id === classId);
      className = cls ? cls.name : item.className || "";
    } else {
      className = item.className || "";
      const cls = classrooms.find((c) => c.name === className);
      classId = cls ? cls.id : "";
    }

    const teachersList: { id: string; name: string }[] = [];
    if (
      item.teacherName &&
      item.teacherName !== "Öğretmen Atanmadı" &&
      item.teacherName !== "Belirtilmedi"
    ) {
      const t = teachers.find((t) => t.name === item.teacherName);
      if (t) teachersList.push({ id: t.id, name: t.name });
    }
    if (
      item.teacherName2 &&
      item.teacherName2 !== "Öğretmen Atanmadı" &&
      item.teacherName2 !== "Belirtilmedi"
    ) {
      const t = teachers.find((t) => t.name === item.teacherName2);
      if (t) teachersList.push({ id: t.id, name: t.name });
    }

    if (
      currentViewType === "teacher" &&
      !teachersList.some((t) => t.id === currentSelectedId)
    ) {
      const t = teachers.find((t) => t.id === currentSelectedId);
      if (t) {
        teachersList.push({ id: t.id, name: t.name });
      }
    }

    const payload = {
      courseName: item.courseName,
      teacherName:
        item.teacherName ||
        (currentViewType === "teacher"
          ? teachers.find((t) => t.id === currentSelectedId)?.name || ""
          : ""),
      teacherName2: item.teacherName2 || "",
      className: className,
      type: item.type || "",
      groupName: item.groupName || "",
      blockId: (item as any).blockId || "",
      isManual:
        (item as any).isManual !== undefined ? (item as any).isManual : true,
    };

    if (classId) {
      const classKey = `class_${classId}_${day}_${hour}`;
      const existing = newSchedule[classKey] || [];
      const arr = Array.isArray(existing) ? existing : [existing];
      if (
        !arr.some(
          (v: any) =>
            v?.courseName === payload.courseName &&
            v?.groupName === payload.groupName,
        )
      ) {
        newSchedule[classKey] = [...arr, payload];
      }
    }

    teachersList.forEach((tInfo) => {
      const teacherKey = `teacher_${tInfo.id}_${day}_${hour}`;
      const existing = newSchedule[teacherKey] || [];
      const arr = Array.isArray(existing) ? existing : [existing];
      if (
        !arr.some(
          (v: any) =>
            v?.courseName === payload.courseName &&
            v?.className === payload.className,
        )
      ) {
        newSchedule[teacherKey] = [...arr, payload];
      }
    });
  };

  const removeBlockByBlockId = (
    newSchedule: Record<string, any>,
    blockId: string,
  ) => {
    Object.keys(newSchedule).forEach((key) => {
      if (key.startsWith("class_") || key.startsWith("teacher_")) {
        const existing = newSchedule[key];
        if (existing) {
          const arr = Array.isArray(existing) ? existing : [existing];
          const updated = arr.filter((v: any) => v?.blockId !== blockId);
          if (updated.length > 0) {
            newSchedule[key] = updated;
          } else {
            delete newSchedule[key];
          }
        }
      }
    });
  };

  const getPlacedHoursForEntity = (
    type: "class" | "teacher",
    id: string,
    courseName: string,
    groupName?: string,
    className?: string,
    currentScheduleData: Record<string, any> = scheduleData,
  ) => {
    let count = 0;
    const prefix = `${type}_${id}_`;
    const normGroupName = groupName || "";
    const normClassName = className || "";

    Object.entries(currentScheduleData).forEach(([key, value]) => {
      if (key.startsWith(prefix)) {
        const arr = Array.isArray(value) ? value : [value];
        arr.forEach((v: any) => {
          const vGroupName = v?.groupName || "";
          const vClassName = v?.className || "";
          if (type === "class") {
            if (v?.courseName === courseName && vGroupName === normGroupName)
              count++;
          } else {
            if (
              v?.courseName === courseName &&
              vClassName === normClassName &&
              vGroupName === normGroupName
            )
              count++;
          }
        });
      }
    });
    return count;
  };

  const clearAllNonManualAssignments = (newSchedule: Record<string, any>) => {
    Object.keys(newSchedule).forEach((k) => {
      if (k.startsWith("class_") || k.startsWith("teacher_")) {
        const val = newSchedule[k];
        if (val) {
          const arr = Array.isArray(val) ? val : [val];
          const manual = arr.filter((v: any) => v?.isManual);
          if (manual.length > 0) {
            newSchedule[k] = manual;
          } else {
            delete newSchedule[k];
          }
        }
      }
    });
  };

  const deleteAssignment = (
    newSchedule: Record<string, any>,
    day: string,
    hour: number,
    currentSelectedId: string,
    currentViewType: "class" | "teacher",
    onlyNonManual: boolean = false,
  ) => {
    const key =
      currentViewType === "class"
        ? `class_${currentSelectedId}_${day}_${hour}`
        : `teacher_${currentSelectedId}_${day}_${hour}`;
    const existing = newSchedule[key];
    if (!existing) return;
    let assignments = Array.isArray(existing) ? existing : [existing];

    if (onlyNonManual) {
      assignments = assignments.filter((a: any) => a && !a.isManual);
    }

    assignments.forEach((assignment: any) => {
      let classId = "";
      let className = "";
      if (currentViewType === "class") {
        classId = currentSelectedId;
        const cls = classrooms.find((c) => c.id === classId);
        className = cls ? cls.name : assignment.className || "";
      } else {
        className = assignment.className || "";
        const cls = classrooms.find((c) => c.name === className);
        classId = cls ? cls.id : "";
      }

      const teachersList: string[] = [];
      if (
        assignment.teacherName &&
        assignment.teacherName !== "Öğretmen Atanmadı" &&
        assignment.teacherName !== "Belirtilmedi"
      ) {
        const t = teachers.find((t) => t.name === assignment.teacherName);
        if (t) teachersList.push(t.id);
      }
      if (
        assignment.teacherName2 &&
        assignment.teacherName2 !== "Öğretmen Atanmadı" &&
        assignment.teacherName2 !== "Belirtilmedi"
      ) {
        const t = teachers.find((t) => t.name === assignment.teacherName2);
        if (t) teachersList.push(t.id);
      }

      if (classId) {
        const classKey = `class_${classId}_${day}_${hour}`;
        const cArr = newSchedule[classKey];
        if (cArr) {
          const cArrParsed = Array.isArray(cArr) ? cArr : [cArr];
          const updated = cArrParsed.filter(
            (v: any) =>
              !(
                v?.courseName === assignment.courseName &&
                v?.groupName === assignment.groupName
              ),
          );
          if (updated.length > 0) {
            newSchedule[classKey] = updated;
          } else {
            delete newSchedule[classKey];
          }
        }
      }

      teachersList.forEach((teacherId) => {
        const teacherKey = `teacher_${teacherId}_${day}_${hour}`;
        const tArr = newSchedule[teacherKey];
        if (tArr) {
          const tArrParsed = Array.isArray(tArr) ? tArr : [tArr];
          const updated = tArrParsed.filter(
            (v: any) =>
              !(
                v?.courseName === assignment.courseName &&
                v?.className === className
              ),
          );
          if (updated.length > 0) {
            newSchedule[teacherKey] = updated;
          } else {
            delete newSchedule[teacherKey];
          }
        }
      });
    });

    if (onlyNonManual) {
      const remaining = (
        Array.isArray(newSchedule[key]) ? newSchedule[key] : [newSchedule[key]]
      ).filter((a: any) => a?.isManual);
      if (remaining.length > 0) {
        newSchedule[key] = remaining;
      } else {
        delete newSchedule[key];
      }
    } else {
      delete newSchedule[key];
    }
  };

  const clearAllAssignmentsForCurrentSelection = (
    newSchedule: Record<string, any>,
    exceptManual: boolean = false,
  ) => {
    const prefix =
      viewType === "class" ? `class_${selectedId}_` : `teacher_${selectedId}_`;
    Object.keys(newSchedule).forEach((k) => {
      if (k.startsWith(prefix)) {
        const parts = k.split("_");
        if (parts.length >= 4) {
          const day = parts[parts.length - 2];
          const hour = parseInt(parts[parts.length - 1], 10);
          if (day && !isNaN(hour)) {
            deleteAssignment(
              newSchedule,
              day,
              hour,
              selectedId,
              viewType,
              exceptManual,
            );
          }
        } else {
          if (!exceptManual) {
            delete newSchedule[k];
          }
        }
      }
    });
  };

  const getCellData = (day: string, hour: number) => {
    if (!selectedId) return [];
    const key =
      viewType === "class"
        ? `class_${selectedId}_${day}_${hour}`
        : `teacher_${selectedId}_${day}_${hour}`;
    const data = scheduleData[key];
    if (!data) return [];
    return Array.isArray(data) ? data : [data];
  };

  const placeBlock = (day: string, hour: number, blockToPlace: any) => {
    const newSchedule = { ...scheduleData };
    let fits = true;
    
    const coursesToPlace = blockToPlace.originalCourses || [blockToPlace];

    for (let i = 0; i < blockToPlace.duration; i++) {
      const currentHour = hour + i;
      if (currentHour > 8) {
        alert("Ders bloğu gün sonunu (8. saati) aşamaz!");
        fits = false;
        break;
      }

      const isCellBlocked =
        scheduleData[`blocked_${viewType}_${selectedId}_${day}_${currentHour}`];
      if (isCellBlocked) {
        alert(`${day} günü saat ${currentHour} dağıtıma kapalıdır!`);
        fits = false;
        break;
      }

      const existing = [...getCellData(day, currentHour)];

      for (const courseToPlace of coursesToPlace) {
        if (!fits) break;

        if (viewType === "teacher") {
          if (existing.length > 0) {
            alert(
              `Bu saatte (${day}, saat ${currentHour}) başka bir ders atanmıştır!`,
            );
            fits = false;
          }
        } else {
          const cls = classrooms.find((c) => c.id === selectedId);
          const conflictResult = checkClassroomConflict(courseToPlace, existing, cls);
          if (!conflictResult.fits) {
            alert(conflictResult.reason + ` (${day}, saat ${currentHour})`);
            fits = false;
          } else {
            existing.push(courseToPlace);
          }
        }

        // Check if teacher(s) are busy in another classroom at this slot
        if (fits) {
          if (viewType === "class") {
            if (
              courseToPlace.teacherName &&
              isTeacherBusy(
                courseToPlace.teacherName,
                day,
                currentHour,
                selectedId,
              )
            ) {
              alert(
                `Çakışma: ${courseToPlace.teacherName} öğretmeni bu saatte (${day}, saat ${currentHour}) başka bir sınıfta derstedir!`,
              );
              fits = false;
            }
            if (
              courseToPlace.teacherName2 &&
              isTeacherBusy(
                courseToPlace.teacherName2,
                day,
                currentHour,
                selectedId,
              )
            ) {
              alert(
                `Çakışma: ${courseToPlace.teacherName2} öğretmeni bu saatte (${day}, saat ${currentHour}) başka bir sınıfta derstedir!`,
              );
              fits = false;
            }
          } else if (viewType === "teacher") {
            const currentTeacher = teachers.find((t) => t.id === selectedId);
            if (
              currentTeacher &&
              isTeacherBusy(currentTeacher.name, day, currentHour)
            ) {
              alert(
                `Çakışma: ${currentTeacher.name} öğretmeni bu saatte zaten derstedir!`,
              );
              fits = false;
            }
          }
        }
      }
      if (!fits) break;
    }

    if (!fits) {
      return;
    }

    const blockId = `block_${Date.now()}`;
    for (let i = 0; i < blockToPlace.duration; i++) {
      for (const courseToPlace of coursesToPlace) {
        writeAssignment(
          newSchedule,
          day,
          hour + i,
          { ...courseToPlace, duration: blockToPlace.duration, isManual: true, blockId },
          selectedId,
          viewType,
        );
      }
    }

    setScheduleData(newSchedule);
    setActiveBlock(null);
  };

  const handleCellClick = (day: string, hour: number) => {
    if (!selectedId) {
      alert(
        "Lütfen önce bir " +
          (viewType === "class" ? "sınıf" : "öğretmen") +
          " seçin.",
      );
      return;
    }

    const existingAssignments = getCellData(day, hour);

    if (activeBlock) {
      placeBlock(day, hour, activeBlock);
    } else {
      if (existingAssignments.length > 0) {
        setCancelingAssignment({
          day,
          hour,
          assignment: existingAssignments[0],
        });
      } else {
        // Toggle blocked status for this cell!
        const blockKey = `blocked_${viewType}_${selectedId}_${day}_${hour}`;
        const newSchedule = { ...scheduleData };
        if (newSchedule[blockKey]) {
          delete newSchedule[blockKey];
        } else {
          newSchedule[blockKey] = true;
        }
        setScheduleData(newSchedule);
      }
    }
  };

  const handleDragStart = (e: React.DragEvent, blockData: any) => {
    e.dataTransfer.setData("application/json", JSON.stringify(blockData));
    e.dataTransfer.effectAllowed = "copy";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  };

  const handleDrop = (e: React.DragEvent, day: string, hour: number) => {
    e.preventDefault();
    if (!selectedId) return;
    try {
      const dataStr = e.dataTransfer.getData("application/json");
      if (!dataStr) return;
      const blockData = JSON.parse(dataStr);
      placeBlock(day, hour, blockData);
    } catch (err) {
      console.error("Drop parsing error", err);
    }
  };

  const removeAssignment = (day: string, hour: number) => {
    const newSchedule = { ...scheduleData };
    deleteAssignment(newSchedule, day, hour, selectedId, viewType);
    setScheduleData(newSchedule);
  };

  const clearNonManualAssignmentsForCurrentSelection = (
    newSchedule: Record<string, any>,
  ) => {
    if (!selectedId) return;
    for (const day of DAYS) {
      for (const hour of HOURS) {
        deleteAssignment(newSchedule, day, hour, selectedId, viewType, true);
      }
    }
  };

  const checkCourseBlockPlacement = (
    course: any,
    day: string,
    startHour: number,
    duration: number,
    tempSchedule: Record<string, any>,
  ) => {
    if (startHour + duration - 1 > 8) {
      return {
        fits: false,
        reason: "Gün sınırını aşıyor (8. saatten sonraya taşıyor).",
      };
    }

    let classId = "";
    let className = "";

    if (viewType === "class") {
      classId = selectedId;
      const cls = classrooms.find((c) => c.id === classId);
      className = cls ? cls.name : course.className || "";
    } else {
      className = course.className || "";
      const cls = classrooms.find((c) => c.name === className);
      classId = cls ? cls.id : "";
    }

    if (classId) {
      let existingHoursOnDay = 0;
      for (let h = 1; h <= 8; h++) {
        const key = `class_${classId}_${day}_${h}`;
        const val = tempSchedule[key];
        if (val) {
          const arr = Array.isArray(val) ? val : [val];
          if (arr.some((v: any) => v?.courseName === course.courseName)) {
            existingHoursOnDay++;
          }
        }
      }

      const isSecmeliIngilizce =
        course.courseName.toLowerCase().includes("seçmeli ingilizce") ||
        course.courseName.toLowerCase().includes("s. ingilizce");
      const maxHours = isSecmeliIngilizce ? 4 : 2;
      if (existingHoursOnDay + duration > maxHours) {
        return {
          fits: false,
          reason: `"${course.courseName}" dersi ${day} günü için maksimum saat sınırını (${maxHours} saat) aşıyor.`,
        };
      }
    }

    for (let j = 0; j < duration; j++) {
      const h = startHour + j;

      // 1. Check if cell is blocked in our current view
      const isCellBlocked =
        tempSchedule[`blocked_${viewType}_${selectedId}_${day}_${h}`];
      if (isCellBlocked) {
        return {
          fits: false,
          reason: `${viewType === "class" ? "Sınıfın" : "Öğretmenin"} programında ${day} günü ${h}. saat kapatılmıştır.`,
        };
      }

      // 2. If we have a classId, check if class has blocked hour or existing lesson
      if (classId) {
        const classBlocked =
          tempSchedule[`blocked_class_${classId}_${day}_${h}`];
        if (classBlocked) {
          return {
            fits: false,
            reason: `Sınıf (${className}) programında ${day} günü ${h}. saat kapatılmıştır.`,
          };
        }

        const classKey = `class_${classId}_${day}_${h}`;
        const existingRaw = tempSchedule[classKey] || [];
        const existing = Array.isArray(existingRaw)
          ? existingRaw
          : [existingRaw];

        if (existing.length > 0) {
          const cls = classrooms.find((c) => c.id === classId || c.name === className);
          const conflictResult = checkClassroomConflict(course, existing, cls);
          if (!conflictResult.fits) {
            return {
              fits: false,
              reason: `${day} günü ${h}. saatte ${className} sınıfında çakışma: ${conflictResult.reason}`,
            };
          }
        }
      }

      // 3. Check teacher availability and teacher blocked hours
      const teachersList: string[] = [];
      if (
        course.teacherName &&
        course.teacherName !== "Öğretmen Atanmadı" &&
        course.teacherName !== "Belirtilmedi"
      ) {
        teachersList.push(course.teacherName);
      }
      if (
        course.teacherName2 &&
        course.teacherName2 !== "Öğretmen Atanmadı" &&
        course.teacherName2 !== "Belirtilmedi"
      ) {
        teachersList.push(course.teacherName2);
      }

      if (viewType === "teacher") {
        const currentTeacher = teachers.find((t) => t.id === selectedId);
        if (currentTeacher && !teachersList.includes(currentTeacher.name)) {
          teachersList.push(currentTeacher.name);
        }
      }

      for (const tName of teachersList) {
        const tObj = teachers.find((t) => t.name === tName);
        if (tObj) {
          const tBlocked =
            tempSchedule[`blocked_teacher_${tObj.id}_${day}_${h}`];
          if (tBlocked) {
            return {
              fits: false,
              reason: `${tName} öğretmeninin programında ${day} günü ${h}. saat kapalıdır.`,
            };
          }
        }

        if (isTeacherBusy(tName, day, h, classId, tempSchedule)) {
          return {
            fits: false,
            reason: `${tName} öğretmeni ${day} günü ${h}. saatte başka bir sınıfta görevlidir.`,
          };
        }
      }
    }

    return { fits: true };
  };

  const getPossibleSlotsForBlock = (duration: number) => {
    const arr = [];
    for (const d of DAYS) {
      for (let h = 1; h <= 8 - duration + 1; h++) {
        arr.push({ day: d, hour: h });
      }
    }
    return arr;
  };

  const executeSolver = (course: any, blocks: number[]) => {
    let bestSchedule: Record<string, any> | null = null;
    let found = false;

    // Detaylı arama fonksiyonu: Her bir blok için uygun gün ve saat arar
    const search = (
      blockIdx: number,
      currentSchedule: Record<string, any>,
      assignedSlots: { day: string; hour: number; duration: number }[],
    ) => {
      if (found) return;

      if (blockIdx === blocks.length) {
        bestSchedule = currentSchedule;
        found = true;
        return;
      }

      const duration = blocks[blockIdx];
      const assignedDays = assignedSlots.map((s) => s.day);

      // Farklı günlere yayılmasını sağlamak için, henüz blok atanmamış günleri önceliklendiriyoruz
      const sortedDays = [...DAYS].sort((a, b) => {
        const aUsed = assignedDays.includes(a);
        const bUsed = assignedDays.includes(b);
        if (aUsed && !bUsed) return 1;
        if (!aUsed && bUsed) return -1;
        return 0;
      });

      for (const d of sortedDays) {
        for (let h = 1; h <= 8 - duration + 1; h++) {
          const res = checkCourseBlockPlacement(
            course,
            d,
            h,
            duration,
            currentSchedule,
          );
          if (res.fits) {
            // Geçici olarak yerleştir
            const tempSched = { ...currentSchedule };
            const blockId = `temp_solver_${Math.random()}`;
            for (let j = 0; j < duration; j++) {
              writeAssignment(
                tempSched,
                d,
                h + j,
                { ...course, blockId, isManual: false },
                selectedId,
                viewType,
              );
            }

            search(blockIdx + 1, tempSched, [
              ...assignedSlots,
              { day: d, hour: h, duration },
            ]);
            if (found) return;
          }
        }
      }
    };

    // Mevcut programın kopyasından aramaya başla
    const initialSchedule = JSON.parse(JSON.stringify(scheduleData));
    search(0, initialSchedule, []);

    if (found && bestSchedule) {
      setScheduleData(bestSchedule);
      setSolverResult({
        success: true,
        courseName: course.courseName,
      });
      setSolverRunning(false);
    } else {
      const reasons: string[] = [];
      const dayReasons: Record<string, string[]> = {};

      for (const d of DAYS) {
        dayReasons[d] = [];
        const seenOnDay = new Set<string>();
        const duration = blocks[0] || 2;
        for (let h = 1; h <= 8 - duration + 1; h++) {
          const tempSched = { ...scheduleData };
          const res = checkCourseBlockPlacement(
            course,
            d,
            h,
            duration,
            tempSched,
          );
          if (!res.fits && res.reason) {
            const r = res.reason;
            if (!seenOnDay.has(r)) {
              dayReasons[d].push(r);
              seenOnDay.add(r);
            }
          }
        }
        if (dayReasons[d].length === 0) {
          dayReasons[d].push("Kapalı saatler veya çakışmalar nedeniyle uygun boş hücre bulunamadı.");
        }
      }

      // Group days with identical failure reasons to prevent redundancy and keep text brief
      const reasonToDays: Record<string, string[]> = {};
      for (const d of DAYS) {
        const key = dayReasons[d].join(" | ");
        if (!reasonToDays[key]) {
          reasonToDays[key] = [];
        }
        reasonToDays[key].push(d);
      }

      Object.entries(reasonToDays).forEach(([rawReasonKey, days]) => {
        const individualReasons = rawReasonKey.split(" | ");
        const joinedDays = days.join(", ");
        individualReasons.forEach((r) => {
          reasons.push(`[${joinedDays}]: ${r}`);
        });
      });

      if (reasons.length === 0) {
        reasons.push(
          "Sınıfın veya öğretmenlerin kapalı saatleri nedeniyle boş hücre bulunamamıştır.",
        );
      }

      setSolverResult({
        success: false,
        reasons: reasons.slice(0, 5),
        courseName: course.courseName,
      });
      setSolverRunning(false);
    }
  };

  const runGeneticSolver = (course: any) => {
    const placed = getPlacedHoursForEntity(
      viewType,
      selectedId,
      course.courseName,
      course.groupName,
      course.className,
      scheduleData,
    );
    let remaining = (course.weeklyHours || 0) - placed;
    if (remaining <= 0) {
      alert("Bu dersin tüm saatleri zaten dağıtılmış!");
      return;
    }

    const blocks: number[] = [];
    let rem = remaining;
    const isSecmeliIngilizce =
      course.courseName.toLowerCase().includes("seçmeli ingilizce") ||
      course.courseName.toLowerCase().includes("s. ingilizce");

    if (isSecmeliIngilizce) {
      while (rem > 0) {
        if (rem >= 4) {
          blocks.push(4);
          rem -= 4;
        } else {
          blocks.push(rem);
          rem = 0;
        }
      }
    } else {
      while (rem > 0) {
        if (rem >= 2) {
          blocks.push(2);
          rem -= 2;
        } else {
          blocks.push(1);
          rem -= 1;
        }
      }
    }

    setSolverRunning(true);
    setSolverProgress(0);
    setSolverTargetCourse(course);
    setSolverResult(null);
    let currentProgress = 0;
    const maxSteps = 99;
    const interval = setInterval(() => {
      currentProgress += Math.floor(Math.random() * 5) + 1;
      if (currentProgress >= maxSteps) {
        currentProgress = maxSteps;
      }
      setSolverProgress(currentProgress);
    }, 200);

    const targetClassId = viewType === "class" ? selectedId : classrooms.find((c) => c.name === course.className)?.id || "";
    
    setTimeout(async () => {
      const result = await solveSingleCourseDeepCSP(
        course,
        blocks,
        targetClassId,
        scheduleData,
        teachers,
        classrooms,
        unwantedTeacherDays
      );
      
      clearInterval(interval);
      setSolverProgress(100);
      setSolverRunning(false);

      if (result.success) {
        setScheduleData(result.schedule);
        setSolverResult({
          details: `Başarıyla yerleştirildi. (Çözüm süresi: ${Math.round(result.durationMs / 1000)}s)\n${result.details}`,
        });
        setTimeout(() => setSolverTargetCourse(null), 1500);
      } else {
        setSolverResult({
          details: `Çözüm bulunamadı. (Arama süresi: ${Math.round(result.durationMs / 1000)}s)\nTüm ihtimaller denendi. Lütfen kısıtlamaları esnetin.`,
        });
      }
    }, 100);
  };

  const autoDistribute = () => {
    if (!selectedId) return;

    const newSchedule = { ...scheduleData };
    clearNonManualAssignmentsForCurrentSelection(newSchedule);

    const coursesToAssign = getAssignedCoursesList();
    if (coursesToAssign.length === 0) {
      alert("Atanacak ders bulunamadı.");
      return;
    }

    const availableSlots = [];
    for (let day of DAYS) {
      for (let hour of HOURS) {
        availableSlots.push({ day, hour });
      }
    }

    const distributeCourse = (course: any) => {
      const placed = getPlacedHoursForEntity(
        viewType,
        selectedId,
        course.courseName,
        course.groupName,
        course.className,
        newSchedule,
      );
      let remaining = (course.weeklyHours || 0) - placed;
      const isSecmeliIngilizce =
        course.courseName.toLowerCase().includes("seçmeli ingilizce") ||
        course.courseName.toLowerCase().includes("s. ingilizce");

      const tryPlaceBlock = (duration: number) => {
        const shuffledSlots = [...availableSlots].sort(() => Math.random() - 0.5);
        for (let i = 0; i < shuffledSlots.length; i++) {
          const startSlot = shuffledSlots[i];
          let fits = true;

          if (viewType === "class") {
            const existingHours = getCourseHoursOnDay(
              course.courseName,
              startSlot.day,
              selectedId,
              newSchedule,
            );
            const maxHours = isSecmeliIngilizce ? 4 : 2;
            if (existingHours + duration > maxHours) {
              fits = false;
            }
          }

          if (fits) {
            for (let j = 0; j < duration; j++) {
              const h = startSlot.hour + j;
              if (h > 8) {
                fits = false;
                break;
              }

              const isCellBlocked =
                newSchedule[
                  `blocked_${viewType}_${selectedId}_${startSlot.day}_${h}`
                ];
              if (isCellBlocked) {
                fits = false;
                break;
              }

              const key =
                viewType === "class"
                  ? `class_${selectedId}_${startSlot.day}_${h}`
                  : `teacher_${selectedId}_${startSlot.day}_${h}`;

              const existingRaw = newSchedule[key] || [];
              const existing = Array.isArray(existingRaw)
                ? existingRaw
                : [existingRaw];

              if (viewType === "teacher") {
                if (existing.length > 0) fits = false;
              } else {
                const cls = classrooms.find((c) => c.id === selectedId);
                const conflictResult = checkClassroomConflict(course, existing, cls);
                if (!conflictResult.fits) {
                  fits = false;
                }
              }

              if (fits) {
                if (viewType === "class") {
                  if (
                    course.teacherName &&
                    isTeacherBusy(
                      course.teacherName,
                      startSlot.day,
                      h,
                      selectedId,
                      newSchedule,
                    )
                  ) {
                    fits = false;
                  }
                  if (
                    course.teacherName2 &&
                    isTeacherBusy(
                      course.teacherName2,
                      startSlot.day,
                      h,
                      selectedId,
                      newSchedule,
                    )
                  ) {
                    fits = false;
                  }
                } else if (viewType === "teacher") {
                  const currentTeacher = teachers.find(
                    (t) => t.id === selectedId,
                  );
                  if (
                    currentTeacher &&
                    isTeacherBusy(
                      currentTeacher.name,
                      startSlot.day,
                      h,
                      undefined,
                      newSchedule,
                    )
                  ) {
                    fits = false;
                  }
                  if (fits && course.className) {
                    const clsObj = classrooms.find(
                      (c) => c.name === course.className,
                    );
                    if (clsObj) {
                      const classBlocked =
                        newSchedule[
                          `blocked_class_${clsObj.id}_${startSlot.day}_${h}`
                        ];
                      if (classBlocked) {
                        fits = false;
                      } else {
                        const classKey = `class_${clsObj.id}_${startSlot.day}_${h}`;
                        const classExistingRaw = newSchedule[classKey] || [];
                        const classExisting = Array.isArray(classExistingRaw)
                          ? classExistingRaw
                          : [classExistingRaw];
                        const conflictResult = checkClassroomConflict(course, classExisting, clsObj);
                        if (!conflictResult.fits) {
                          fits = false;
                        }
                      }
                    }
                  }
                }
              }

              if (!fits) break;
            }
          }

          if (fits) {
            const blockId = `block_auto_${Math.random()}`;
            for (let j = 0; j < duration; j++) {
              const h = startSlot.hour + j;
              writeAssignment(
                newSchedule,
                startSlot.day,
                h,
                { ...course, blockId, isManual: false },
                selectedId,
                viewType,
              );
            }
            return true;
          }
        }
        return false;
      };

      if (isSecmeliIngilizce) {
        while (remaining > 0) {
          if (remaining >= 4) {
            if (!tryPlaceBlock(4)) break;
            remaining -= 4;
          } else {
            if (!tryPlaceBlock(remaining)) break;
            remaining = 0;
          }
        }
      } else {
        while (remaining > 0) {
          if (remaining >= 2) {
            if (!tryPlaceBlock(2)) {
              break;
            } else {
              remaining -= 2;
            }
          } else {
            if (!tryPlaceBlock(1)) break;
            remaining -= 1;
          }
        }
      }
    };

    [...coursesToAssign]
      .sort((a, b) => (b.weeklyHours || 0) - (a.weeklyHours || 0))
      .forEach(distributeCourse);

    setScheduleData(newSchedule);
  };

  const distributeAllClasses = () => {
    const newSchedule = { ...scheduleData };
    clearAllNonManualAssignments(newSchedule);

    classrooms.forEach((cls) => {
      const rawList = cls.assignedCourses || [];
      const coursesToAssignRaw: typeof rawList = [];
      const seenRaw = new Set<string>();
      rawList.forEach((c) => {
        if (!c) return;
        const key = `${(c.courseName || "").trim().toLowerCase()}_${(c.groupName || "").trim().toLowerCase()}_${c.splitGroupId || ""}`;
        if (!seenRaw.has(key)) {
          seenRaw.add(key);
          coursesToAssignRaw.push(c);
        }
      });

      if (coursesToAssignRaw.length === 0) return;

      const coursesToAssign: any[] = [];
      const handled = new Set<string>();
      coursesToAssignRaw.forEach((c) => {
        if (c.splitGroupId) {
          if (!handled.has(c.splitGroupId)) {
            handled.add(c.splitGroupId);
            const groupCourses = coursesToAssignRaw.filter(
              (x) => x.splitGroupId === c.splitGroupId,
            );
            coursesToAssign.push({
              ...c,
              groupName: groupCourses
                .map((x) => x.groupName)
                .filter(Boolean)
                .join(" + "),
              originalCourses: groupCourses,
            });
          }
        } else {
          coursesToAssign.push({ ...c, originalCourses: [c] });
        }
      });

      const availableSlots = [];
      for (let day of DAYS) {
        for (let hour of HOURS) {
          availableSlots.push({ day, hour });
        }
      }

      const distributeCourse = (course: any) => {
        const placed = getPlacedHoursForEntity(
          "class",
          cls.id,
          course.courseName,
          course.originalCourses[0]?.groupName || course.groupName,
          undefined,
          newSchedule,
        );
        let remaining = (course.weeklyHours || 0) - placed;
        const isSecmeliIngilizce =
          course.courseName.toLowerCase().includes("seçmeli ingilizce") ||
          course.courseName.toLowerCase().includes("s. ingilizce");

        const tryPlaceBlock = (duration: number) => {
          const shuffledSlots = [...availableSlots].sort(() => Math.random() - 0.5);
          for (let i = 0; i < shuffledSlots.length; i++) {
            const startSlot = shuffledSlots[i];
            let fits = true;

            const existingHours = getCourseHoursOnDay(
              course.courseName,
              startSlot.day,
              cls.id,
              newSchedule,
            );
            const maxHours = isSecmeliIngilizce ? 4 : 2;
            if (existingHours + duration > maxHours) {
              fits = false;
            }

            if (fits) {
              for (let j = 0; j < duration; j++) {
                const h = startSlot.hour + j;
                if (h > 8) {
                  fits = false;
                  break;
                }

                       const key = `class_${cls.id}_${startSlot.day}_${h}`;
                const existingRaw = newSchedule[key] || [];
                const existing = Array.isArray(existingRaw)
                  ? existingRaw
                  : [existingRaw];

                for (const courseToPlace of course.originalCourses) {
                  if (!fits) break;

                  if (existing.length > 0) {
                    const isNewCompulsory =
                      courseToPlace.type === "compulsory" ||
                      courseToPlace.type === "Zorunlu Ders" ||
                      !courseToPlace.groupName ||
                      !courseToPlace.groupName.trim();
                    if (isNewCompulsory) {
                      fits = false;
                    } else {
                      const getGroupsList = (gName: string) => {
                        if (!gName) return [];
                        return gName
                          .split(/[,/+\s]+/)
                          .map((g: string) => g.trim().toUpperCase())
                          .filter(Boolean);
                      };
                      const newGroups = getGroupsList(courseToPlace.groupName);
                      for (const c of existing) {
                        const isExistingCompulsory =
                          c.type === "compulsory" ||
                          c.type === "Zorunlu Ders" ||
                          !c.groupName ||
                          !c.groupName.trim();
                        if (isExistingCompulsory) {
                          fits = false;
                          break;
                        }
                        const existingGroups = getGroupsList(c.groupName);
                        const hasOverlap = newGroups.some((g: string) =>
                          existingGroups.includes(g)
                        );
                        if (hasOverlap) {
                          fits = false;
                          break;
                        }
                      }
                    }
                  }

                  if (fits) {
                    if (
                      courseToPlace.teacherName &&
                      isTeacherBusy(
                        courseToPlace.teacherName,
                        startSlot.day,
                        h,
                        cls.id,
                        newSchedule,
                      )
                    ) {
                      fits = false;
                    }
                    if (
                      courseToPlace.teacherName2 &&
                      isTeacherBusy(
                        courseToPlace.teacherName2,
                        startSlot.day,
                        h,
                        cls.id,
                        newSchedule,
                      )
                    ) {
                      fits = false;
                    }
                  }
                }
                if (!fits) break;
              }
            }

            if (fits) {
              const blockId = `block_auto_${Math.random()}`;
              for (let j = 0; j < duration; j++) {
                const h = startSlot.hour + j;
                for (const courseToPlace of course.originalCourses) {
                  writeAssignment(
                    newSchedule,
                    startSlot.day,
                    h,
                    { ...courseToPlace, blockId, isManual: false },
                    cls.id,
                    "class",
                  );
                }
              }
              return true;
            }
          }
          return false;
        };

        if (isSecmeliIngilizce) {
          while (remaining > 0) {
            if (remaining >= 4) {
              if (!tryPlaceBlock(4)) break;
              remaining -= 4;
            } else {
              if (!tryPlaceBlock(remaining)) break;
              remaining = 0;
            }
          }
        } else {
          while (remaining > 0) {
            if (remaining >= 2) {
              if (!tryPlaceBlock(2)) {
                break;
              } else {
                remaining -= 2;
              }
            } else {
              if (!tryPlaceBlock(1)) break;
              remaining -= 1;
            }
          }
        }
      };

      [...coursesToAssign]
        .sort((a, b) => (b.weeklyHours || 0) - (a.weeklyHours || 0))
        .forEach(distributeCourse);
    });

    setScheduleData(newSchedule);
    setActiveBlock(null);
    if (!selectedId && classrooms.length > 0) {
      setSelectedId(classrooms[0].id);
    }
  };

  const distributeAllTeachers = () => {
    const newSchedule = { ...scheduleData };
    clearAllNonManualAssignments(newSchedule);

    teachers.forEach((teacher) => {
      const teacherCourses: any[] = [];
      classrooms.forEach((cls) => {
        if (cls.assignedCourses) {
          cls.assignedCourses.forEach((ac) => {
            if (ac.teacherId === teacher.id || ac.teacherId2 === teacher.id) {
              teacherCourses.push({
                courseName: ac.courseName,
                className: cls.name,
                weeklyHours: ac.weeklyHours || 0,
                type: ac.type,
                groupName: ac.groupName,
                teacherName: teacher.name,
              });
            }
          });
        }
      });

      if (teacherCourses.length === 0) return;

      const availableSlots = [];
      for (let day of DAYS) {
        for (let hour of HOURS) {
          availableSlots.push({ day, hour });
        }
      }

      const distributeCourse = (course: any) => {
        const placed = getPlacedHoursForEntity(
          "teacher",
          teacher.id,
          course.courseName,
          course.groupName,
          course.className,
          newSchedule,
        );
        let remaining = (course.weeklyHours || 0) - placed;
        const isSecmeliIngilizce =
          course.courseName.toLowerCase().includes("seçmeli ingilizce") ||
          course.courseName.toLowerCase().includes("s. ingilizce");

        const tryPlaceBlock = (duration: number) => {
          const shuffledSlots = [...availableSlots].sort(() => Math.random() - 0.5);
          for (let i = 0; i < shuffledSlots.length; i++) {
            const startSlot = shuffledSlots[i];
            let fits = true;

            if (fits) {
              for (let j = 0; j < duration; j++) {
                const h = startSlot.hour + j;
                if (h > 8) {
                  fits = false;
                  break;
                }

                const isCellBlocked =
                  newSchedule[
                    `blocked_teacher_${teacher.id}_${startSlot.day}_${h}`
                  ];
                if (isCellBlocked) {
                  fits = false;
                  break;
                }

                const key = `teacher_${teacher.id}_${startSlot.day}_${h}`;

                const existingRaw = newSchedule[key] || [];
                const existing = Array.isArray(existingRaw)
                  ? existingRaw
                  : [existingRaw];

                if (existing.length > 0) fits = false;

                if (fits) {
                  if (
                    isTeacherBusy(
                      teacher.name,
                      startSlot.day,
                      h,
                      undefined,
                      newSchedule,
                    )
                  ) {
                    fits = false;
                  }
                }

                if (fits && course.className) {
                  const clsObj = classrooms.find(
                    (c) => c.name === course.className,
                  );
                  if (clsObj) {
                    const classBlocked =
                      newSchedule[
                        `blocked_class_${clsObj.id}_${startSlot.day}_${h}`
                      ];
                    if (classBlocked) {
                      fits = false;
                    } else {
                      const classKey = `class_${clsObj.id}_${startSlot.day}_${h}`;
                      const classExistingRaw = newSchedule[classKey] || [];
                      const classExisting = Array.isArray(classExistingRaw)
                        ? classExistingRaw
                        : [classExistingRaw];
                      const conflictResult = checkClassroomConflict(course, classExisting, clsObj);
                      if (!conflictResult.fits) {
                        fits = false;
                      }
                    }
                  }
                }

                if (!fits) break;
              }
            }

            if (fits) {
              const blockId = `block_auto_${Math.random()}`;
              for (let j = 0; j < duration; j++) {
                const h = startSlot.hour + j;
                writeAssignment(
                  newSchedule,
                  startSlot.day,
                  h,
                  { ...course, blockId, isManual: false },
                  teacher.id,
                  "teacher",
                );
              }
              return true;
            }
          }
          return false;
        };

        if (isSecmeliIngilizce) {
          while (remaining > 0) {
            if (remaining >= 4) {
              if (!tryPlaceBlock(4)) break;
              remaining -= 4;
            } else {
              if (!tryPlaceBlock(remaining)) break;
              remaining = 0;
            }
          }
        } else {
          while (remaining > 0) {
            if (remaining >= 2) {
              if (!tryPlaceBlock(2)) {
                break;
              } else {
                remaining -= 2;
              }
            } else {
              if (!tryPlaceBlock(1)) break;
              remaining -= 1;
            }
          }
        }
      };

      [...teacherCourses]
        .sort((a, b) => (b.weeklyHours || 0) - (a.weeklyHours || 0))
        .forEach(distributeCourse);
    });

    setScheduleData(newSchedule);
    setActiveBlock(null);

    if (!selectedId && teachers.length > 0) {
      setSelectedId(teachers[0].id);
    }
  };

  const handlePrev = () => {
    if (!selectedId) return;
    const list = viewType === "class" ? classrooms : teachers;
    const index = list.findIndex((item) => item.id === selectedId);
    if (index > 0) {
      setSelectedId(list[index - 1].id);
    }
  };

  const handleNext = () => {
    if (!selectedId) return;
    const list = viewType === "class" ? classrooms : teachers;
    const index = list.findIndex((item) => item.id === selectedId);
    if (index !== -1 && index < list.length - 1) {
      setSelectedId(list[index + 1].id);
    }
  };

  const getAssignedCoursesList = () => {
    if (!selectedId) return [];
    if (viewType === "class") {
      const cls = classrooms.find((c) => c.id === selectedId);
      const rawCourses = cls?.assignedCourses || [];
      
      // De-duplicate rawCourses to avoid duplicate rendering or assignment
      const courses: any[] = [];
      const seenRaw = new Set<string>();
      rawCourses.forEach((c) => {
        if (!c) return;
        const normalize = (str: string) => {
          if (!str) return "";
          return str
            .replace(/\s*\([^)]+\)$/, "")
            .replace(/İ/g, "I")
            .replace(/i/g, "I")
            .replace(/ı/g, "I")
            .replace(/I/g, "I")
            .replace(/Ğ/g, "G")
            .replace(/ğ/g, "G")
            .replace(/Ü/g, "U")
            .replace(/ü/g, "U")
            .replace(/Ş/g, "S")
            .replace(/ş/g, "S")
            .replace(/Ö/g, "O")
            .replace(/ö/g, "O")
            .replace(/Ç/g, "C")
            .replace(/ç/g, "C")
            .toUpperCase()
            .trim()
            .replace(/\s+/g, " ");
        };
        const cleanName = normalize(c.courseName);
        const cleanGroup = (c.groupName || "").trim().toUpperCase();
        const key = `${cleanName}_${cleanGroup}_${c.splitGroupId || ""}`;
        if (!seenRaw.has(key)) {
          seenRaw.add(key);
          courses.push(c);
        }
      });

      const grouped: any[] = [];
      const handled = new Set<string>();

      courses.forEach((c) => {
        if (c.splitGroupId) {
          if (!handled.has(c.splitGroupId)) {
            handled.add(c.splitGroupId);
            const groupCourses = courses.filter(
              (x) => x.splitGroupId === c.splitGroupId
            );
            grouped.push({
              ...c,
              groupName: groupCourses.map((x) => x.groupName).filter(Boolean).join(" + "),
              isGrouped: true,
              originalCourses: groupCourses,
            });
          }
        } else {
          grouped.push({ ...c, isGrouped: false, originalCourses: [c] });
        }
      });
      return grouped;
    } else {
      const teacherCourses: {
        courseName: string;
        className: string;
        weeklyHours: number;
        type?: string;
        groupName?: string;
        teacherName?: string;
        teacherName2?: string;
        teacherId?: string;
        teacherId2?: string;
      }[] = [];
      classrooms.forEach((cls) => {
        if (cls.assignedCourses) {
          cls.assignedCourses.forEach((ac) => {
            if (ac.teacherId === selectedId || ac.teacherId2 === selectedId) {
              teacherCourses.push({
                courseName: ac.courseName,
                className: cls.name,
                weeklyHours: ac.weeklyHours || 0,
                type: ac.type,
                groupName: ac.groupName,
                teacherName: ac.teacherName || "",
                teacherName2: ac.teacherName2 || "",
                teacherId: ac.teacherId,
                teacherId2: ac.teacherId2,
              });
            }
          });
        }
      });

      // De-duplicate teacher courses to ensure no duplicated assignments are listed for the teacher
      const uniqueTeacherCourses: typeof teacherCourses = [];
      const seenTeacher = new Set<string>();
      teacherCourses.forEach((tc) => {
        const normalize = (str: string) => {
          if (!str) return "";
          return str
            .replace(/\s*\([^)]+\)$/, "")
            .replace(/İ/g, "I")
            .replace(/i/g, "I")
            .replace(/ı/g, "I")
            .replace(/I/g, "I")
            .replace(/Ğ/g, "G")
            .replace(/ğ/g, "G")
            .replace(/Ü/g, "U")
            .replace(/ü/g, "U")
            .replace(/Ş/g, "S")
            .replace(/ş/g, "S")
            .replace(/Ö/g, "O")
            .replace(/ö/g, "O")
            .replace(/Ç/g, "C")
            .replace(/ç/g, "C")
            .toUpperCase()
            .trim()
            .replace(/\s+/g, " ");
        };
        const cleanName = normalize(tc.courseName);
        const cleanClassName = tc.className.trim().toUpperCase();
        const cleanGroup = (tc.groupName || "").trim().toUpperCase();
        const key = `${cleanName}_${cleanClassName}_${cleanGroup}`;
        if (!seenTeacher.has(key)) {
          seenTeacher.add(key);
          uniqueTeacherCourses.push(tc);
        }
      });

      return uniqueTeacherCourses;
    }
  };

  const getPlacedHours = (
    courseName: string,
    groupName?: string,
    className?: string,
  ) => {
    return getPlacedHoursForEntity(
      viewType,
      selectedId,
      courseName,
      groupName,
      className,
      scheduleData,
    );
  };

  const assignedCourses = getAssignedCoursesList();

  const penaltyResult = calculateSchedulePenalty(
    scheduleData,
    classrooms,
    teachers,
    unwantedTeacherDays,
  );
  const totalPenalty = penaltyResult.totalPenalty;

  return (
    <div className="p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6">
      {/* Penalty Details Drawer/Box */}
      {showPenaltyDetails && (
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-50 pb-3">
            <h3 className="text-slate-900 font-black text-sm flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              Ceza Detayları ve İyileştirme Fırsatları
            </h3>
            <span className="text-slate-400 text-xs font-semibold">
              Sınıf ve Öğretmen programlarındaki boşluklar ile istenmeyen gün
              çakışmaları.
            </span>
          </div>

          {penaltyResult.details.length === 0 ? (
            <div className="text-center py-6 text-slate-400 font-bold text-xs">
              Tebrikler! Herhangi bir ceza puanı bulunmuyor, ders dağıtımı
              kusursuz durumda.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[250px] overflow-y-auto pr-2">
              {penaltyResult.details.map((det) => (
                <div
                  key={det.id}
                  className="p-3 rounded-2xl border border-slate-100 bg-slate-50/30 flex items-start gap-2.5 hover:border-indigo-100 transition-colors"
                >
                  <div
                    className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      det.type === "teacher_unwanted_day"
                        ? "bg-red-500"
                        : "bg-amber-500"
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-900 font-extrabold text-xs truncate">
                        {det.targetName}
                      </span>
                      <span className="text-[10px] font-black text-slate-500 bg-white border border-slate-200 px-1.5 py-0.5 rounded-md shrink-0">
                        {det.points} Puan
                      </span>
                    </div>
                    <p className="text-slate-500 text-[11px] font-semibold mt-0.5 leading-snug">
                      {det.description}
                    </p>
                    <div className="text-[9px] font-extrabold text-slate-400 mt-1 uppercase tracking-wider">
                      {det.day} {det.hours ? `• ${det.hours}` : ""}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Left Side: Top bar and Table Area */}
        <div className="flex-1 flex flex-col gap-6 min-w-0 w-full lg:pl-6">
          <div className="bg-white rounded-2xl py-2 px-4 shadow-sm border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex flex-col">
                {/* Optimizasyon Sihirbazı */}
                <div className="flex flex-wrap gap-1.5 mb-2 border-b border-slate-100 pb-2">
                  <button
                    onClick={() => {
                      setSelectedScope("global");
                      setSelectedAlgorithm("backtracking");
                      setIsOptimizerOpen(true);
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm transition-all"
                  >
                    ✨ Akıllı Algoritma Sihirbazı (Tümünü Dağıt)
                  </button>
                </div>
                {/* Tekil İşlemler */}
                <div className="flex flex-wrap gap-1.5">
                  {viewType === "class" ? (
                    <>
                      <button
                        disabled={!selectedId}
                        onClick={() => {
                          setSelectedScope("local");
                          setSelectedAlgorithm("backtracking");
                          setIsOptimizerOpen(true);
                        }}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 px-2.5 py-1 rounded-lg text-xs font-semibold border border-rose-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Sınıfı Dağıt
                      </button>
                      <button
                        disabled={!selectedId}
                        onClick={() => {
                          setCancelModal({
                            isOpen: true,
                            type: "class_single",
                            exceptManual: false,
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all disabled:opacity-50 disabled:cursor-not-allowed bg-white hover:bg-rose-50 text-rose-600 border-rose-200"
                      >
                        Sınıf Dağıtımını İptal Et
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        disabled={!selectedId}
                        onClick={() => {
                          setSelectedScope("local");
                          setSelectedAlgorithm("backtracking");
                          setIsOptimizerOpen(true);
                        }}
                        className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-lg text-xs font-semibold border border-indigo-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Öğretmeni Dağıt
                      </button>
                      <button
                        disabled={!selectedId}
                        onClick={() => {
                          setCancelModal({
                            isOpen: true,
                            type: "teacher_single",
                            exceptManual: false,
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all disabled:opacity-50 disabled:cursor-not-allowed bg-white hover:bg-indigo-50 text-indigo-600 border-indigo-200"
                      >
                        Öğretmen Dağıtımını İptal Et
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex bg-slate-100 p-0.5 rounded-lg">
                <button
                  onClick={() => {
                    setViewType("class");
                    setSelectedId("");
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md font-bold text-xs transition-all ${
                    viewType === "class"
                      ? "bg-white text-rose-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Sınıf Planı
                </button>
                <button
                  onClick={() => {
                    setViewType("teacher");
                    setSelectedId("");
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md font-bold text-xs transition-all ${
                    viewType === "teacher"
                      ? "bg-white text-rose-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  Öğretmen Planı
                </button>
              </div>

              <div className="h-6 w-px bg-slate-200 hidden md:block"></div>

              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="h-8 px-2.5 bg-slate-50 border border-slate-200 rounded-lg font-bold text-xs text-slate-700 outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 w-52"
              >
                <option value="">
                  {viewType === "class"
                    ? "-- Sınıf Seç --"
                    : "-- Öğretmen Seç --"}
                </option>
                {viewType === "class"
                  ? classrooms.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))
                  : teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
              </select>
            </div>
          </div>

          {/* Main Schedule Area */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 flex flex-col gap-6 w-full">
            {/* The Grid */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse table-fixed">
                <thead>
                  <tr>
                    <th className="bg-slate-50 border border-slate-200 p-2 w-20 shrink-0">
                      <Clock className="w-4 h-4 mx-auto text-slate-400" />
                    </th>
                    {DAYS.map((day) => (
                      <th
                        key={day}
                        className="bg-slate-50 border border-slate-200 p-3 font-bold text-slate-700 text-sm w-1/5"
                      >
                        {day}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {HOURS.map((hour) => (
                    <tr key={hour}>
                      <td className="border border-slate-200 p-2 text-center bg-slate-50/50">
                        <div className="font-extrabold text-slate-700 text-sm">{hour}</div>
                        {(() => {
                          const timeInfo = timetable.find((t: any) => t.hour === hour);
                          return timeInfo ? (
                            <div className="text-[10px] text-slate-400 font-medium tracking-tight mt-0.5 whitespace-nowrap">
                              {timeInfo.start} - {timeInfo.end}
                            </div>
                          ) : null;
                        })()}
                      </td>
                      {DAYS.map((day) => {
                        const cellDataArray = getCellData(day, hour);
                        const hasData = cellDataArray.length > 0;
                        const isBlocked =
                          selectedId &&
                          !!scheduleData[
                            `blocked_${viewType}_${selectedId}_${day}_${hour}`
                          ];
                        return (
                          <td
                            key={`${day}-${hour}`}
                            onClick={() => handleCellClick(day, hour)}
                            onDragOver={handleDragOver}
                            onDragEnter={(e) => e.preventDefault()}
                            onDrop={(e) => handleDrop(e, day, hour)}
                            title={
                              hasData
                                ? cellDataArray
                                    .map((cd: any) => {
                                      const teacherList = [
                                        cd.teacherName,
                                        cd.teacherName2,
                                      ]
                                        .filter(Boolean)
                                        .join(" & ");
                                      return `Ders: ${cd.courseName}${cd.groupName ? ` (${cd.groupName})` : ""}\nÖğretmen: ${teacherList || "Atanmadı"}\nSınıf: ${cd.className || "Belirtilmedi"}`;
                                    })
                                    .join("\n---\n")
                                : isBlocked
                                  ? "Bu saat dağıtıma kapalıdır."
                                  : "Boş Saat (Ders Atanabilir)"
                            }
                            className={`border-black border p-1 h-16 align-top transition-colors cursor-pointer relative group ${
                              isBlocked
                                ? viewType === "teacher"
                                  ? "bg-yellow-100 hover:bg-yellow-200 border-yellow-300"
                                  : "bg-slate-200/90 hover:bg-slate-300/80 border-slate-300"
                                : hasData
                                  ? cellDataArray.some((cd: any) => {
                                      const isComp = cd.type === "Zorunlu Ders" || cd.type === "compulsory";
                                      const isCommonElective = cd.courseName.toLowerCase().includes("ortak");
                                      return !isComp && !isCommonElective;
                                    })
                                    ? "bg-yellow-50 hover:bg-yellow-100 border-yellow-200 text-yellow-900"
                                    : cellDataArray.some((cd: any) => cd.courseName.toLowerCase().includes("ortak"))
                                      ? "bg-orange-50 hover:bg-orange-100 border-orange-200 text-orange-900"
                                      : "bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-800"
                                  : activeBlock
                                    ? "hover:bg-indigo-50"
                                    : "hover:bg-slate-50"
                            }`}
                          >
                            {hasData && (
                              <div className="absolute z-50 hidden group-hover:flex flex-col bg-slate-900/95 text-white text-[11px] rounded-xl p-3 shadow-xl pointer-events-none w-52 bottom-full mb-2 left-1/2 -translate-x-1/2 border border-slate-700/80 backdrop-blur-sm transition-all duration-200">
                                {cellDataArray.map((cd: any, idx: number) => {
                                  const teacherList = [
                                    cd.teacherName,
                                    cd.teacherName2,
                                  ]
                                    .filter(Boolean)
                                    .join(" & ");
                                  return (
                                    <div
                                      key={idx}
                                      className={
                                        idx > 0
                                          ? "border-t border-slate-800 pt-2 mt-2"
                                          : ""
                                      }
                                    >
                                      <div className="font-extrabold text-amber-300 text-xs mb-1 text-center truncate">
                                        {cd.courseName}
                                      </div>
                                      <div className="text-slate-100 font-medium text-[10px] mb-0.5">
                                        <span className="text-slate-400">
                                          Öğretmen:
                                        </span>{" "}
                                        {teacherList || "Atanmadı"}
                                      </div>
                                      <div className="text-slate-100 font-medium text-[10px]">
                                        <span className="text-slate-400">
                                          Sınıf:
                                        </span>{" "}
                                        {cd.className || "Belirtilmedi"}
                                        {cd.groupName
                                          ? ` (${cd.groupName})`
                                          : ""}
                                      </div>
                                    </div>
                                  );
                                })}
                                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900/95"></div>
                              </div>
                            )}
                            {isBlocked ? (
                              <div
                                className={`w-full h-full flex flex-col items-center justify-center ${viewType === "teacher" ? "text-yellow-800" : "text-slate-500"}`}
                              >
                                <span
                                  className={`text-[10px] font-bold tracking-wider uppercase ${viewType === "teacher" ? "text-yellow-700" : "text-slate-600"}`}
                                >
                                  KAPALI
                                </span>
                              </div>
                            ) : hasData ? (
                              <div className="flex flex-col h-full justify-start gap-1">
                                {cellDataArray.map((cd: any, i: number) => {
                                  const isCdCompulsory = cd.type === "Zorunlu Ders" || cd.type === "compulsory";
                                  const isCommonElective = cd.courseName.toLowerCase().includes("ortak");
                                  const isCdElective = !isCdCompulsory && !isCommonElective;
                                  
                                  const getTextColor = () => {
                                    if (isCdElective) return "text-amber-950";
                                    if (isCommonElective) return "text-orange-950";
                                    return "text-emerald-900";
                                  };
                                  
                                  const getTeacherTextColor = () => {
                                    if (isCdElective) return "text-amber-800/95";
                                    if (isCommonElective) return "text-orange-800/95";
                                    return "text-emerald-800/80";
                                  };

                                  return (
                                    <div
                                      key={i}
                                      className="p-1 rounded flex flex-col justify-center items-center bg-transparent hover:bg-red-50 hover:ring-1 hover:ring-red-300 transition-all cursor-pointer"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setCancelingAssignment({
                                          day,
                                          hour,
                                          assignment: cd,
                                        });
                                      }}
                                    >
                                      <span
                                        className={`font-extrabold text-[10px] text-center block leading-tight line-clamp-1 ${getTextColor()}`}
                                        title={cd.courseName}
                                      >
                                        {cd.courseName}
                                      </span>
                                      <div className="flex items-center gap-1 mt-0.5">
                                        <span
                                          className={`font-semibold text-[8px] truncate max-w-[80px] ${getTeacherTextColor()}`}
                                          title={[
                                            cd.teacherName,
                                            cd.teacherName2,
                                          ]
                                            .filter(Boolean)
                                            .join(" & ")}
                                        >
                                          {viewType === "class"
                                            ? [cd.teacherName, cd.teacherName2]
                                                .filter(Boolean)
                                                .join(" & ")
                                            : cd.className}
                                        </span>
                                        {cd.groupName &&
                                          !cd.courseName.includes(
                                            `(${cd.groupName})`,
                                          ) && (
                                            <span className={`px-1 py-[1px] rounded text-[8px] font-extrabold uppercase border ${
                                              isCdElective
                                                ? "bg-amber-100 text-amber-800 border-amber-200"
                                                : "bg-emerald-100 text-emerald-700 border-emerald-200"
                                            }`}>
                                              {cd.groupName}
                                            </span>
                                          )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="w-full h-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <span className="text-slate-400 text-xs font-semibold">
                                  +
                                </span>
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {!selectedId && (
              <div className="flex items-center justify-center gap-2 text-slate-500 py-4 bg-slate-50 rounded-xl border border-slate-100 mx-14">
                <AlertCircle className="w-5 h-5" />
                <span className="font-semibold text-sm">
                  Programı görüntülemek için lütfen yukarıdan bir seçim yapın.
                </span>
              </div>
            )}
          </div>
        </div>
        {/* End of Left Side Column */}

        {/* Right Side Column: Stacks Black Card + Assigned Courses Sidebar */}
        <div className="w-full lg:w-64 xl:w-72 flex flex-col gap-4 shrink-0 sticky top-6">
          {/* Black Background Area (Siyah Zeminli Alan) */}
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 rounded-2xl p-1.5 shadow-xl border border-slate-800 text-white flex flex-row gap-1.5 justify-center items-center">
            <button
              onClick={() => {
                if (viewType === "class") {
                  distributeAllClasses();
                } else {
                  distributeAllTeachers();
                }
              }}
              className="flex-1 bg-indigo-600 hover:bg-indigo-500 border border-indigo-500/40 text-white font-black text-[10px] sm:text-[11px] px-2 py-1.5 rounded-xl cursor-pointer transition-all flex items-center justify-center gap-1 shadow-md hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap"
            >
              <Sparkles className="w-3 h-3 shrink-0" />
              Tümünü Dağıt
            </button>
            <button
              onClick={() => {
                setCancelModal({
                  isOpen: true,
                  type: viewType === "class" ? "all_classes" : "all_teachers",
                  exceptManual: false,
                });
              }}
              className="flex-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[10px] sm:text-[11px] px-2 py-1.5 rounded-xl cursor-pointer transition-all flex items-center justify-center gap-1 shadow-md hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap"
            >
              <Trash2 className="w-3 h-3 shrink-0" />
              Tümünü İptal Et
            </button>
          </div>

          {/* Assigned Courses Sidebar */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5 flex flex-col w-full">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4 mb-4">
              <ClipboardList className="w-5 h-5 text-indigo-600" />
              <h3 className="font-bold text-slate-800 text-sm">
                {viewType === "class"
                  ? "Sınıfa Atanan Dersler"
                  : "Öğretmenin Dersleri"}
              </h3>
            </div>

            <div className="flex-1 overflow-y-auto pr-2 space-y-3 max-h-[calc(100vh-380px)]">
              {!selectedId ? (
                <div className="text-center text-slate-400 font-semibold text-xs py-8 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  Seçim yapılmadı
                </div>
              ) : assignedCourses.length === 0 ? (
                <div className="text-center text-slate-400 font-semibold text-xs py-8 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  Henüz ders ataması bulunmuyor.
                </div>
              ) : (
                (() => {
                  const undistributedList = [...assignedCourses]
                    .map((ac, idx) => {
                      const className =
                        (ac as any).className ||
                        classrooms.find((c) => c.id === selectedId)?.name;
                      const placedHours = getPlacedHours(
                        ac.courseName,
                        ac.originalCourses?.[0]?.groupName || ac.groupName,
                        className,
                      );
                      const remaining = (ac.weeklyHours || 0) - placedHours;
                      return {
                        ...ac,
                        className,
                        remaining,
                        originalIndex: idx,
                      };
                    })
                    .filter((ac) => ac.remaining > 0)
                    .sort((a, b) => {
                      const aCompulsory =
                        !a.type ||
                        a.type === "compulsory" ||
                        a.type === "Zorunlu Ders"
                          ? 1
                          : 0;
                      const bCompulsory =
                        !b.type ||
                        b.type === "compulsory" ||
                        b.type === "Zorunlu Ders"
                          ? 1
                          : 0;
                      return bCompulsory - aCompulsory;
                    });

                  if (undistributedList.length === 0) {
                    return (
                      <div className="text-center text-slate-400 font-semibold text-xs py-8 bg-emerald-50/50 rounded-2xl border border-dashed border-emerald-200 text-emerald-800">
                        {viewType === "class"
                          ? "Sınıfa ait tüm derslerin dağıtımı başarıyla yapıldı!"
                          : "Öğretmene ait tüm derslerin dağıtımı başarıyla yapıldı!"}
                      </div>
                    );
                  }

                  return (
                    <div className="flex flex-col gap-3">
                      {undistributedList.map((ac, mapIdx) => {
                        const colors = getCourseColors(
                          ac.type || "",
                          ac.groupName,
                        );

                        // Create blocks of 2 and 1, or 4 for Seçmeli İngilizce
                        const blocks = [];
                        let rem = ac.remaining;
                        const isSecmeliIngilizce =
                          ac.courseName
                            .toLowerCase()
                            .includes("seçmeli ingilizce") ||
                          ac.courseName.toLowerCase().includes("s. ingilizce");

                        if (isSecmeliIngilizce) {
                          while (rem > 0) {
                            if (rem >= 4) {
                              blocks.push(4);
                              rem -= 4;
                            } else {
                              blocks.push(rem);
                              rem = 0;
                            }
                          }
                        } else {
                          while (rem > 0) {
                            if (rem >= 2) {
                              blocks.push(2);
                              rem -= 2;
                            } else {
                              blocks.push(1);
                              rem -= 1;
                            }
                          }
                        }

                        return (
                          <div
                            key={mapIdx}
                            className={`p-3 rounded-xl border flex flex-col gap-2 relative ${colors.bg}`}
                          >
                            {/* Class Plan Preview Button */}
                            <button
                              type="button"
                              onClick={() => {
                                const clsName = (ac as any).className;
                                const clsObj = classrooms.find(
                                  (c) => c.name === clsName,
                                );
                                if (clsObj) {
                                  setPreviewClassroom(clsObj);
                                } else {
                                  alert("Sınıf bulunamadı.");
                                }
                              }}
                              className="absolute top-2.5 right-2.5 flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-white/95 hover:bg-indigo-50 border border-slate-200/60 text-indigo-600 hover:text-indigo-800 font-extrabold text-[9px] transition-all cursor-pointer shadow-xs z-10"
                              title={`${(ac as any).className} Sınıf Planını Önizle / Git`}
                            >
                              <Eye className="w-3 h-3 text-indigo-500 shrink-0" />
                              <span>{(ac as any).className} Planı</span>
                            </button>

                            <div className="flex flex-col min-w-0 pr-20">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`font-bold text-[11px] leading-tight ${colors.text}`}
                                  title={ac.courseName}
                                >
                                  {ac.courseName}
                                </span>
                                {ac.groupName &&
                                  !ac.courseName.includes(
                                    `(${ac.groupName})`,
                                  ) && (
                                    <span
                                      className={`px-1 py-0.5 rounded text-[8px] font-extrabold uppercase shrink-0 ${colors.badge}`}
                                    >
                                      {ac.groupName}
                                    </span>
                                  )}
                              </div>
                              <span
                                className={`text-[9px] font-semibold ${colors.text} opacity-80 mt-1`}
                              >
                                {viewType === "class" ? (
                                  (() => {
                                    const names = [];
                                    // @ts-ignore
                                    if (
                                      ac.teacherName &&
                                      ac.teacherName !== "Öğretmen Atanmadı" &&
                                      ac.teacherName !== "Belirtilmedi"
                                    )
                                      names.push(ac.teacherName);
                                    // @ts-ignore
                                    if (
                                      ac.teacherName2 &&
                                      ac.teacherName2 !== "Öğretmen Atanmadı" &&
                                      ac.teacherName2 !== "Belirtilmedi"
                                    )
                                      names.push(ac.teacherName2);
                                    return names.length > 0
                                      ? names.join(" - ")
                                      : "Belirtilmedi";
                                  })()
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const clsName = (ac as any).className;
                                      const clsObj = classrooms.find(
                                        (c) => c.name === clsName,
                                      );
                                      if (clsObj) {
                                        setPreviewClassroom(clsObj);
                                      }
                                    }}
                                    className="hover:underline text-indigo-600 hover:text-indigo-800 font-bold transition-colors inline-flex items-center gap-0.5 cursor-pointer"
                                    title="Sınıf Planını Önizle / Git"
                                  >
                                    <Eye className="w-2.5 h-2.5" />
                                    {(ac as any).className || "Belirtilmedi"}
                                  </button>
                                )}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap pt-1.5 border-t border-slate-200/50">
                              {blocks.map((b, i) => {
                                const isActive =
                                  activeBlock?.courseName === ac.courseName &&
                                  activeBlock?.duration === b &&
                                  activeBlock?.originalIndex ===
                                    ac.originalIndex &&
                                  activeBlock?.groupName === ac.groupName;
                                return (
                                  <div
                                    key={i}
                                    role="button"
                                    tabIndex={0}
                                    draggable={true}
                                    onDragStart={(e) => {
                                      // @ts-ignore
                                      handleDragStart(e, {
                                        courseName: ac.courseName,
                                        teacherName: ac.teacherName,
                                        teacherName2:
                                          (ac as any).teacherName2 || "",
                                        duration: b,
                                        type: ac.type,
                                        groupName: ac.groupName,
                                        className: (ac as any).className,
                                        originalIndex: (ac as any)
                                          .originalIndex,
                                        originalCourses: (ac as any).originalCourses,
                                      });
                                      // @ts-ignore
                                      setActiveBlock({
                                        courseName: ac.courseName,
                                        teacherName: ac.teacherName,
                                        teacherName2:
                                          (ac as any).teacherName2 || "",
                                        duration: b,
                                        type: ac.type,
                                        groupName: ac.groupName,
                                        className: (ac as any).className,
                                        originalIndex: (ac as any)
                                          .originalIndex,
                                        originalCourses: (ac as any).originalCourses,
                                      });
                                    }}
                                    onDragEnd={() => setActiveBlock(null)}
                                    onClick={() => {
                                      if (viewType === "teacher") {
                                        const clsName = (ac as any).className;
                                        const clsObj = classrooms.find(
                                          (c) => c.name === clsName,
                                        );
                                        if (clsObj) {
                                          setPreviewClassroom(clsObj);
                                        } else {
                                          alert("Sınıf bulunamadı.");
                                        }
                                      } else {
                                        if (isActive) {
                                          setActiveBlock(null);
                                        } else {
                                          // @ts-ignore
                                          setActiveBlock({
                                            courseName: ac.courseName,
                                            teacherName: ac.teacherName,
                                            teacherName2:
                                              (ac as any).teacherName2 || "",
                                            duration: b,
                                            type: ac.type,
                                            groupName: ac.groupName,
                                            className: (ac as any).className,
                                            originalIndex: (ac as any)
                                              .originalIndex,
                                          });
                                        }
                                      }
                                    }}
                                    className={`flex items-center justify-center w-6 h-6 rounded border text-[11px] font-black cursor-pointer shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-all ${
                                      isActive
                                        ? "ring-2 ring-offset-1 ring-indigo-500 scale-110 " +
                                          colors.badge
                                        : colors.badge
                                    }`}
                                    title={`${b} Saatlik Blok`}
                                  >
                                    {b}
                                  </div>
                                );
                              })}

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSolverTargetCourse(ac);
                                  setSolverResult(null);
                                }}
                                className={`ml-auto flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-black cursor-pointer shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-all ${colors.badge}`}
                                title="Dersi Otomatik Dağıt"
                              >
                                <Sparkles className="w-3 h-3 text-indigo-500 shrink-0" />
                                Dağıt
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ⚡ SMART SOLVER MODAL (Açılır Pencere & Sayaç) */}
      {solverTargetCourse && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 flex flex-col gap-6 animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-500" />
                <h3 className="font-bold text-slate-900 text-sm">
                  Ders Dağıtım Paneli
                </h3>
              </div>
              {!solverRunning && (
                <button
                  onClick={() => {
                    setSolverTargetCourse(null);
                    setSolverResult(null);
                  }}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Course Details Card */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs text-slate-600 space-y-2">
              <div className="flex justify-between">
                <span className="font-medium text-slate-400">Ders Adı:</span>
                <span className="font-bold text-slate-800">
                  {solverTargetCourse.courseName}
                </span>
              </div>
              {solverTargetCourse.groupName && (
                <div className="flex justify-between">
                  <span className="font-medium text-slate-400">Grup:</span>
                  <span className="font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded text-[10px] uppercase">
                    {solverTargetCourse.groupName}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="font-medium text-slate-400">
                  Ders Sınıfı / Türü:
                </span>
                <span className="font-semibold text-slate-700">
                  {solverTargetCourse.className || "Belirtilmedi"} /{" "}
                  {solverTargetCourse.type || "Seçmeli"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium text-slate-400">Öğretmen:</span>
                <span className="font-semibold text-slate-700">
                  {[
                    solverTargetCourse.teacherName,
                    solverTargetCourse.teacherName2,
                  ]
                    .filter(Boolean)
                    .join(" - ") || "Atanmadı"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium text-slate-400">
                  Dağıtılacak Saatler:
                </span>
                <span className="font-bold text-indigo-600">
                  {solverTargetCourse.remaining} Saat
                </span>
              </div>
            </div>

            {/* Main Content Area based on states */}
            {solverRunning ? (
              <div className="flex flex-col items-center justify-center py-6 gap-4 text-center">
                <div className="relative flex items-center justify-center">
                  <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
                  <span className="absolute text-slate-800 text-xs font-black">
                    {solverProgress}%
                  </span>
                </div>
                <div className="space-y-1">
                  <p className="text-slate-800 font-bold text-sm">
                    Akıllı Algoritma Çalışıyor...
                  </p>
                  <p className="text-slate-400 text-xs">
                    Genetik Algoritma (GA) ve PuLP kısıt optimizasyon modelleri
                    en çakışmasız gün ve saatleri deniyor.
                  </p>
                </div>
                {/* Visual progression indicator */}
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-indigo-600 h-full rounded-full transition-all duration-100"
                    style={{ width: `${solverProgress}%` }}
                  />
                </div>
              </div>
            ) : solverResult ? (
              solverResult.success ? (
                <div className="flex flex-col items-center justify-center py-4 gap-4 text-center">
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-slate-900 font-bold text-sm">
                      Dağıtım Başarıyla Tamamlandı!
                    </p>
                    <p className="text-slate-500 text-xs">
                      Seçilen dersin bütün blokları programdaki en uygun boş
                      hücrelere başarıyla yerleştirilmiştir.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setSolverTargetCourse(null);
                      setSolverResult(null);
                    }}
                    className="w-full mt-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 rounded-xl cursor-pointer transition-colors"
                  >
                    Kapat
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-4 py-2">
                  <div className="flex items-start gap-3 bg-rose-50 border border-rose-100 p-3.5 rounded-2xl text-rose-800 text-left">
                    <AlertCircle className="w-5 h-5 shrink-0 text-rose-500 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-bold text-xs">Dağıtım Yapılamadı!</p>
                      <p className="text-[11px] text-rose-700 leading-relaxed">
                        Dersin yerleştirilebileceği uygun boş hücre bulunamadı
                        veya kısıtlamalar nedeniyle çakışmalar oluştu.
                      </p>
                    </div>
                  </div>

                  {/* Failure Reasons list */}
                  <div className="space-y-2 text-left">
                    <p className="font-bold text-slate-700 text-[11px] uppercase tracking-wider">
                      Atanamama Sebepleri:
                    </p>
                    <div className="max-h-36 overflow-y-auto bg-slate-50 border border-slate-100 rounded-2xl p-3 space-y-1.5">
                      {solverResult.reasons &&
                      solverResult.reasons.length > 0 ? (
                        solverResult.reasons.map((r, i) => (
                          <div
                            key={i}
                            className="flex items-start gap-2 text-[11px] text-slate-600 leading-normal"
                          >
                            <span className="text-rose-500 font-bold">•</span>
                            <span>{r}</span>
                          </div>
                        ))
                      ) : (
                        <p className="text-slate-400 text-[11px]">
                          Sınıf veya öğretmen ders programındaki doluluk/kapalı
                          saatler.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2.5 mt-2">
                    <button
                      onClick={() => runGeneticSolver(solverTargetCourse)}
                      className="flex-1 flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 rounded-xl cursor-pointer transition-all hover:shadow-md"
                    >
                      <RefreshCw className="w-3.5 h-3.5 animate-spin-hover" />
                      Yeniden Farklı Algoritmayla Dene
                    </button>
                    <button
                      onClick={() => {
                        setSolverTargetCourse(null);
                        setSolverResult(null);
                      }}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition-colors"
                    >
                      Kapat
                    </button>
                  </div>
                </div>
              )
            ) : (
              <div className="flex flex-col gap-4 py-2">
                <div className="flex gap-2.5">
                  <button
                    onClick={() => runGeneticSolver(solverTargetCourse)}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 rounded-xl cursor-pointer transition-all hover:shadow-md"
                  >
                    Dağıtımı Başlat
                  </button>
                  <button
                    onClick={() => {
                      setSolverTargetCourse(null);
                      setSolverResult(null);
                    }}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition-colors"
                  >
                    Vazgeç
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Classroom Schedule Preview Modal */}
      {previewClassroom && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-4xl w-full p-6 relative">
            <button
              onClick={() => setPreviewClassroom(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer p-1 rounded-full hover:bg-slate-50 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-slate-900 font-extrabold text-base tracking-tight">
                  {previewClassroom.name} Sınıf Planı Önizlemesi
                </h3>
                <p className="text-slate-500 text-xs font-semibold">
                  Sınıf planı arayüzüne geçmek için aşağıdaki tabloya tıklayın.
                </p>
              </div>
            </div>

            {/* Compact Table */}
            <div
              onClick={() => {
                setViewType("class");
                setSelectedId(previewClassroom.id);
                setPreviewClassroom(null);
              }}
              className="overflow-x-auto border border-slate-100 rounded-2xl cursor-pointer hover:border-indigo-200 transition-colors group"
            >
              <table className="w-full min-w-[500px] border-collapse table-fixed select-none">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="p-2 w-16 text-slate-400 text-center font-extrabold text-[10px]">
                      Saat
                    </th>
                    {DAYS.map((day) => (
                      <th
                        key={day}
                        className="p-2 text-slate-600 font-extrabold text-xs text-center border-l border-slate-100/50"
                      >
                        {day}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {HOURS.map((hour) => (
                    <tr key={hour} className="border-b border-slate-50">
                      <td className="p-1.5 text-center bg-slate-50/30">
                        <div className="text-slate-500 font-extrabold text-[10px]">{hour}</div>
                        {(() => {
                          const timeInfo = timetable.find((t: any) => t.hour === hour);
                          return timeInfo ? (
                            <div className="text-[8px] text-slate-400 font-normal mt-0.5 leading-tight whitespace-nowrap">
                              {timeInfo.start}-{timeInfo.end}
                            </div>
                          ) : null;
                        })()}
                      </td>
                      {DAYS.map((day) => {
                        const key = `class_${previewClassroom.id}_${day}_${hour}`;
                        const rawData = scheduleData[key];
                        const cellDataArray = rawData
                          ? Array.isArray(rawData)
                            ? rawData
                            : [rawData]
                          : [];
                        const hasData = cellDataArray.length > 0;
                        const isBlocked =
                          !!scheduleData[
                            `blocked_class_${previewClassroom.id}_${day}_${hour}`
                          ];

                        return (
                          <td
                            key={`${day}-${hour}`}
                            className={`p-1 text-center h-12 border-l border-slate-50 align-middle transition-colors ${
                              isBlocked
                                ? "bg-slate-100"
                                : hasData
                                  ? cellDataArray.some((cd: any) => {
                                      const isComp = cd.type === "Zorunlu Ders" || cd.type === "compulsory";
                                      return !isComp;
                                    })
                                    ? "bg-yellow-50/50 group-hover:bg-yellow-100/40"
                                    : "bg-emerald-50/50 group-hover:bg-emerald-100/40"
                                  : "bg-transparent group-hover:bg-indigo-50/20"
                            }`}
                          >
                            {isBlocked ? (
                              <span className="text-[8px] font-black text-slate-400 tracking-wider">
                                KAPALI
                              </span>
                            ) : hasData ? (
                              (() => {
                                const isFirstElective = !(cellDataArray[0].type === "Zorunlu Ders" || cellDataArray[0].type === "compulsory");
                                return (
                                  <div className="flex flex-col items-center justify-center gap-0.5">
                                    <span className={`text-[9px] font-black line-clamp-1 ${isFirstElective ? "text-amber-950" : "text-emerald-800"}`}>
                                      {cellDataArray[0].courseName}
                                    </span>
                                    <span
                                      className={`text-[8px] font-semibold truncate max-w-[80px] ${isFirstElective ? "text-amber-800/80" : "text-emerald-700/70"}`}
                                      title={[
                                        cellDataArray[0].teacherName,
                                        cellDataArray[0].teacherName2,
                                      ]
                                        .filter(Boolean)
                                        .join(" & ")}
                                    >
                                      {[
                                        cellDataArray[0].teacherName,
                                        cellDataArray[0].teacherName2,
                                      ]
                                        .filter(Boolean)
                                        .join(" & ")}
                                    </span>
                                  </div>
                                );
                              })()
                            ) : null}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2.5 mt-5">
              <button
                onClick={() => setPreviewClassroom(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer transition-colors"
              >
                Kapat
              </button>
              <button
                onClick={() => {
                  setViewType("class");
                  setSelectedId(previewClassroom.id);
                  setPreviewClassroom(null);
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer transition-colors"
              >
                Sınıf Planına Git
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Teacher Preferences (Unwanted Days) Modal */}
      {isTeacherSettingsOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-2xl w-full p-6 relative flex flex-col max-h-[85vh]">
            <button
              onClick={() => setIsTeacherSettingsOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer p-1 rounded-full hover:bg-slate-50 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-600">
                <Settings className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-slate-900 font-extrabold text-base tracking-tight">
                  Öğretmen İstemediği Günler Tercihi
                </h3>
                <p className="text-slate-500 text-xs font-semibold">
                  Seçilen günlere ders atandığında sistem otomatik olarak +50
                  ceza puanı uygulayacaktır.
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-2 space-y-4 my-2">
              <div className="grid grid-cols-1 divide-y divide-slate-100">
                {teachers.map((teacher) => {
                  const teacherUnwanted = unwantedTeacherDays[teacher.id] || [];
                  return (
                    <div
                      key={teacher.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-slate-900 font-extrabold text-xs truncate">
                          {teacher.name}
                        </div>
                        <div className="text-[10px] font-bold text-slate-400">
                          {teacher.branch}
                        </div>
                      </div>

                      {/* Checkboxes for Monday to Friday */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {DAYS.map((day) => {
                          const isActive = teacherUnwanted.includes(day);
                          return (
                            <button
                              key={day}
                              onClick={() => {
                                const current =
                                  unwantedTeacherDays[teacher.id] || [];
                                const updated = current.includes(day)
                                  ? current.filter((d) => d !== day)
                                  : [...current, day];
                                const nextMap = {
                                  ...unwantedTeacherDays,
                                  [teacher.id]: updated,
                                };
                                setUnwantedTeacherDays(nextMap);
                                localStorage.setItem(
                                  "scheduling_teacher_unwanted_days",
                                  JSON.stringify(nextMap),
                                );
                              }}
                              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                                isActive
                                  ? "bg-rose-50 border-rose-200 text-rose-700 font-black shadow-sm"
                                  : "bg-slate-50 border-slate-100 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                              }`}
                            >
                              {day.slice(0, 3)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2.5 mt-4 border-t border-slate-50 pt-4">
              <button
                onClick={() => setIsTeacherSettingsOpen(false)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs px-6 py-3 rounded-xl cursor-pointer transition-colors shadow-sm"
              >
                Kapat ve Güncelle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Assignment Confirmation Modal */}
      {cancelingAssignment && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[250] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full p-6 relative flex flex-col animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setCancelingAssignment(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer p-1 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-red-50 flex items-center justify-center text-red-600 border border-red-100">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-slate-900 font-black text-base tracking-tight">
                  Ders Atamasını İptal Et
                </h3>
                <p className="text-slate-500 text-xs font-semibold">
                  Seçilen ders programdan kaldırılacaktır.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/60 mb-5 space-y-2">
              <div className="text-xs">
                <span className="text-slate-500 font-semibold block">
                  Ders Adı:
                </span>
                <span className="text-slate-900 font-extrabold text-sm">
                  {cancelingAssignment.assignment.courseName}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500 font-semibold block">
                    Öğretmen:
                  </span>
                  <span className="text-slate-800 font-bold">
                    {[
                      cancelingAssignment.assignment.teacherName,
                      cancelingAssignment.assignment.teacherName2,
                    ]
                      .filter(Boolean)
                      .join(" & ") || "Atanmadı"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold block">
                    Sınıf:
                  </span>
                  <span className="text-slate-800 font-bold">
                    {cancelingAssignment.assignment.className || "Belirtilmedi"}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-200">
                <div>
                  <span className="text-slate-500 font-semibold block">
                    Gün:
                  </span>
                  <span className="text-indigo-600 font-extrabold uppercase">
                    {cancelingAssignment.day}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold block">
                    Saat:
                  </span>
                  <span className="text-indigo-600 font-extrabold">
                    {cancelingAssignment.hour}. Saat
                  </span>
                </div>
              </div>
            </div>

            <p className="text-slate-600 text-xs font-medium mb-6 leading-relaxed">
              Bu ders bloğunun atamasını iptal etmek istediğinize emin misiniz?
              Eğer bu ders bölünmüş bir ders bloğunun parçasıysa, tüm blok veya
              seçili saat kaldırılacaktır.
            </p>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setCancelingAssignment(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  const newSchedule = { ...scheduleData };
                  if (cancelingAssignment.assignment.blockId) {
                    removeBlockByBlockId(
                      newSchedule,
                      cancelingAssignment.assignment.blockId,
                    );
                  } else {
                    deleteAssignment(
                      newSchedule,
                      cancelingAssignment.day,
                      cancelingAssignment.hour,
                      selectedId,
                      viewType,
                    );
                  }
                  setScheduleData(newSchedule);
                  setCancelingAssignment(null);
                }}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs shadow-md shadow-red-200 transition-colors cursor-pointer"
              >
                Atamayı İptal Et
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Optimization Wizard Modal */}
      {isOptimizerOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-[200] flex items-center justify-center p-4">
          <div className="bg-slate-50 rounded-3xl shadow-2xl border border-slate-100 max-w-[95vw] w-full p-6 relative flex flex-col h-[95vh] max-h-[1600px] overflow-hidden">
            <button
              onClick={() => setIsOptimizerOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer p-1 rounded-full hover:bg-slate-100 transition-colors z-10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-slate-900 font-black text-lg tracking-tight">
                  Akıllı Optimizasyon Paneli
                </h3>
                <p className="text-slate-500 text-xs font-semibold">
                  Meta-sezgisel ve Kısıt tabanlı programlama algoritmalarıyla
                  ceza puanını sıfırlayın.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 overflow-hidden">
              {/* Left Column: Config & Action */}
              <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200/60 shadow-xs flex flex-col justify-between overflow-y-auto min-h-0">
                <div className="space-y-4">
                  <div>
                    <label className="block text-slate-700 font-extrabold text-xs mb-1.5">
                      Kullanılacak Algoritma
                    </label>
                    <select
                      value={selectedAlgorithm}
                      onChange={(e) =>
                        setSelectedAlgorithm(e.target.value as any)
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-indigo-500"
                    >
                      <option value="deep-csp">
                        Gelişmiş Yapay Zeka - Deep CSP (Önerilen)
                      </option>
                      <option value="backtracking">
                        Klasik Geriye Dönük (Backtracking)
                      </option>
                      <option value="genetic">
                        Genetic Algorithm (Genetik Çaprazlama)
                      </option>
                      <option value="tabu">
                        Tabu Search (Kısa Vadeli Yasaklı Arama)
                      </option>
                      <option value="annealing">
                        Simulated Annealing (Tavlama Benzetişimi)
                      </option>
                      <option value="ortools">
                        Google OR-Tools CP-SAT (En Kısıtlı Heuristic)
                      </option>
                      <option value="optaplanner">
                        OptaPlanner Score-based Rules (LAHC)
                      </option>
                      <option value="gemini">
                        Gemini AI Optimization Solver (Structured JSON & Low
                        Temp)
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-extrabold text-xs mb-1.5">
                      Optimizasyon Kapsamı
                    </label>
                    <select
                      value={selectedScope}
                      onChange={(e) => setSelectedScope(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-indigo-500"
                    >
                      <option value="local">
                        Sadece Seçili{" "}
                        {viewType === "class" ? "Sınıf" : "Öğretmen"} İçin (
                        {selectedId
                          ? viewType === "class"
                            ? classrooms.find((c) => c.id === selectedId)?.name
                            : teachers.find((t) => t.id === selectedId)?.name
                          : "Seçilmedi"}
                        )
                      </option>
                      <option value="global">
                        Tüm Okul Ders Programı (Global Dağıtım)
                      </option>
                    </select>
                  </div>

                  {/* DB Seeding Info */}
                  <div className="bg-indigo-50/50 rounded-2xl p-4 border border-indigo-100/60 space-y-3">
                    <h4 className="text-indigo-900 font-black text-xs flex items-center gap-1.5">
                      <Award className="w-4 h-4" />
                      Yüklü Optimizasyon Motorları
                    </h4>

                    <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                      {dbLibraries.length === 0 ? (
                        <div className="text-[10px] text-slate-400 font-bold">
                          Veritabanı bağlantısı kuruluyor...
                        </div>
                      ) : (
                        dbLibraries.map((lib) => (
                          <div
                            key={lib.id}
                            className="text-left bg-white p-2 rounded-xl border border-indigo-100/30 shadow-2xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-indigo-800 font-black text-[10px]">
                                {lib.name}
                              </span>
                              <span className="text-[8px] bg-indigo-100 text-indigo-700 font-bold px-1.5 py-0.5 rounded-full">
                                {lib.developer}
                              </span>
                            </div>
                            <p className="text-slate-500 text-[9px] font-semibold mt-1 leading-snug">
                              {lib.description}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold border-b border-slate-50 pb-2">
                    <span className="text-slate-500">Mevcut Ceza Puanı:</span>
                    <span className="text-slate-800 font-extrabold">
                      {totalPenalty} Puan
                    </span>
                  </div>

                  <button
                    disabled={solverRunning}
                    onClick={handleRunOptimizer}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {solverRunning ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Optimizasyon Yapılıyor (%{solverProgress})...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        Optimizasyonu ve Dağıtımı Başlat
                      </>
                    )}
                  </button>

                  {solverRunning && (
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => {
                          const newState = !isSolverPaused;
                          setIsSolverPaused(newState);
                          solverPausedRef.current = newState;
                        }}
                        className={`flex-1 py-2 px-3 text-xs font-bold rounded-xl border transition-colors flex items-center justify-center gap-1.5 ${isSolverPaused ? "bg-amber-100 border-amber-300 text-amber-800" : "bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-700"}`}
                      >
                         {isSolverPaused ? "Devam Et" : "İşlemi Duraklat"}
                      </button>
                      <button
                        onClick={() => {
                          solverCancelledRef.current = true;
                        }}
                        className="flex-1 py-2 px-3 text-xs font-bold rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 transition-colors flex items-center justify-center gap-1.5"
                      >
                         İşlemi İptal Et
                      </button>
                    </div>
                  )}

                  {solverRunning && unplacedInfo.count > 0 && (
                    <div className="mt-4 p-4 bg-slate-100 border border-slate-200 rounded-2xl flex flex-col gap-2 max-h-[250px] overflow-auto">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-slate-700">Oluşturulmayan Blok Sayısı:</span>
                            <span className="text-sm font-black text-rose-600">{unplacedInfo.count}</span>
                        </div>
                        {unplacedInfo.details.length > 0 && (
                            <div className="mt-2 space-y-1.5">
                                {unplacedInfo.details.slice(0, 50).map((b, idx) => (
                                    <div key={idx} className="flex justify-between items-center text-[10px] bg-white p-2 rounded-lg border border-slate-200">
                                        <span className="font-bold text-slate-700 truncate max-w-[150px]">{b.courseName}</span>
                                        <span className="font-semibold text-slate-500 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">{b.className}</span>
                                    </div>
                                ))}
                                {unplacedInfo.details.length > 50 && (
                                    <div className="text-[10px] text-center text-slate-400 font-bold mt-2">
                                        + {unplacedInfo.details.length - 50} daha...
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                  )}
                  
                </div>
              </div>

              {/* Right Column: DB Logging & Live History */}
              <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200/60 shadow-xs flex flex-col overflow-hidden min-h-0">
                <h4 className="text-slate-800 font-black text-xs mb-3 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-500" />
                  Veritabanı Çalıştırma Günlükleri (scheduling_runs)
                </h4>

                <div className="flex-1 overflow-auto border border-slate-100 rounded-xl">
                  <table className="w-full text-left border-collapse min-w-[450px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100">
                        <th className="p-2.5 text-[10px] font-extrabold text-slate-500 uppercase">
                          Yöntem
                        </th>
                        <th className="p-2.5 text-[10px] font-extrabold text-slate-500 uppercase text-center">
                          Önceki
                        </th>
                        <th className="p-2.5 text-[10px] font-extrabold text-slate-500 uppercase text-center">
                          Sonraki
                        </th>
                        <th className="p-2.5 text-[10px] font-extrabold text-slate-500 uppercase text-center">
                          Süre (ms)
                        </th>
                        <th className="p-2.5 text-[10px] font-extrabold text-slate-500 uppercase text-center">
                          Durum
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {dbRuns.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="p-6 text-center text-slate-400 font-bold text-xs"
                          >
                            Kayıtlı çalıştırma kaydı bulunamadı. İlk
                            çalıştırmayı yukarıdan başlatabilirsiniz.
                          </td>
                        </tr>
                      ) : (
                        dbRuns.map((run) => (
                          <tr
                            key={run.id}
                            className="hover:bg-slate-50/50 transition-colors"
                          >
                            <td className="p-2.5">
                              <div className="text-slate-800 font-bold text-[11px]">
                                {run.algorithm}
                              </div>
                              <div className="text-[8px] text-slate-400 font-semibold">
                                {new Date(run.created_at).toLocaleTimeString(
                                  "tr-TR",
                                )}
                              </div>
                            </td>
                            <td className="p-2.5 text-center text-[11px] font-semibold text-slate-500">
                              {run.initial_penalty}
                            </td>
                            <td className="p-2.5 text-center text-[11px] font-black text-indigo-600">
                              {run.final_penalty}
                            </td>
                            <td className="p-2.5 text-center text-[11px] font-semibold text-slate-500">
                              {run.duration_ms}
                            </td>
                            <td className="p-2.5 text-center">
                              <span className="text-[9px] font-black bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-100">
                                {run.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <p className="text-slate-400 text-[9px] font-semibold mt-3 text-right">
                  * Her çalıştırmada optimizasyon çıktı detayları PostgreSQL
                  veritabanına kaydedilir.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 mt-5 pt-4 border-t border-slate-100">
              <button
                onClick={() => setIsOptimizerOpen(false)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer transition-colors"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 🗑️ İPTAL / TEMİZLEME ONAY MODALI */}
      {cancelModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[9999] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 flex flex-col gap-6 animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-rose-500" />
                <h3 className="font-extrabold text-slate-900 text-sm">
                  Dağıtımı İptal Etme Onayı
                </h3>
              </div>
              <button
                onClick={() => setCancelModal({ ...cancelModal, isOpen: false })}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Description */}
            <div className="text-xs text-slate-600 leading-relaxed">
              {cancelModal.type === "class_single" && (
                <p>
                  Seçili <strong className="text-slate-800">{classrooms.find((c) => c.id === selectedId)?.name}</strong> sınıfına ait ders programı dağıtımını iptal etmek istiyorsunuz. Lütfen bir iptal yöntemi seçin:
                </p>
              )}
              {cancelModal.type === "teacher_single" && (
                <p>
                  Seçili <strong className="text-slate-800">{teachers.find((t) => t.id === selectedId)?.name}</strong> öğretmenine ait ders programı dağıtımını iptal etmek istiyorsunuz. Lütfen bir iptal yöntemi seçin:
                </p>
              )}
              {cancelModal.type === "all_classes" && (
                <p>
                  <strong className="text-slate-800">TÜM SINIFLARIN</strong> haftalık ders programı dağıtımlarını iptal etmek istiyorsunuz. Lütfen bir iptal yöntemi seçin:
                </p>
              )}
              {cancelModal.type === "all_teachers" && (
                <p>
                  <strong className="text-slate-800">TÜM ÖĞRETMENLERİN</strong> haftalık ders programı dağıtımlarını iptal etmek istiyorsunuz. Lütfen bir iptal yöntemi seçin:
                </p>
              )}
            </div>

            {/* Choices / Selection */}
            <div className="space-y-3">
              <label className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                !cancelModal.exceptManual
                  ? "border-rose-500 bg-rose-50/20"
                  : "border-slate-100 hover:border-slate-200 bg-white"
              }`}>
                <input
                  type="radio"
                  name="cancelOption"
                  checked={!cancelModal.exceptManual}
                  onChange={() => setCancelModal({ ...cancelModal, exceptManual: false })}
                  className="mt-0.5 text-rose-600 focus:ring-rose-500"
                />
                <div className="text-left">
                  <span className="block text-xs font-black text-slate-800">Tümünü İptal Et</span>
                  <span className="block text-[10px] text-slate-500 mt-0.5">Programdan tamamen silinir.</span>
                </div>
              </label>

              <label className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                cancelModal.exceptManual
                  ? "border-indigo-500 bg-indigo-50/20"
                  : "border-slate-100 hover:border-slate-200 bg-white"
              }`}>
                <input
                  type="radio"
                  name="cancelOption"
                  checked={cancelModal.exceptManual}
                  onChange={() => setCancelModal({ ...cancelModal, exceptManual: true })}
                  className="mt-0.5 text-indigo-600 focus:ring-indigo-500"
                />
                <div className="text-left">
                  <span className="block text-xs font-black text-slate-800">El ile Yerleştirilenler HARİÇ</span>
                  <span className="block text-[10px] text-slate-500 mt-0.5">Sadece otomatik dağıtılan dersler temizlenir. El ile yerleştirilmiş dersler korunur.</span>
                </div>
              </label>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                onClick={() => setCancelModal({ ...cancelModal, isOpen: false })}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                onClick={() => {
                  const newSchedule = { ...scheduleData };
                  const { type, exceptManual } = cancelModal;

                  if (type === "class_single" || type === "teacher_single") {
                    clearAllAssignmentsForCurrentSelection(newSchedule, exceptManual);
                    setScheduleData(newSchedule);
                    setActiveBlock(null);
                  } else if (type === "all_classes" || type === "all_teachers") {
                    Object.keys(newSchedule).forEach((k) => {
                      if (k.startsWith("class_") || k.startsWith("teacher_")) {
                        if (exceptManual) {
                          const val = newSchedule[k];
                          if (val) {
                            const arr = Array.isArray(val) ? val : [val];
                            const manualOnly = arr.filter((item: any) => item && item.isManual);
                            if (manualOnly.length > 0) {
                              newSchedule[k] = manualOnly;
                            } else {
                              delete newSchedule[k];
                            }
                          }
                        } else {
                          delete newSchedule[k];
                        }
                      }
                    });
                    setScheduleData(newSchedule);
                    setActiveBlock(null);
                  }

                  setCancelModal({ ...cancelModal, isOpen: false });
                }}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 transition-colors shadow-md shadow-rose-600/10 cursor-pointer"
              >
                İptal Etmeyi Onayla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
