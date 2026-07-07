import React, { useState, useMemo, useEffect, useRef } from "react";
import { 
  Sparkles, 
  Calendar as CalendarIcon, 
  Clock, 
  BookOpen, 
  GraduationCap, 
  Check, 
  Save, 
  Trash2, 
  AlertTriangle, 
  Printer, 
  Info, 
  CheckSquare, 
  Square,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  CalendarDays,
  Users,
  X,
  Search,
  FileSpreadsheet,
  UserMinus,
  Plus,
  Edit2,
  MessageCircle,
  Send
} from "lucide-react";
import { jsPDF } from "jspdf";
import "jspdf-autotable";
import localforage from "localforage";

interface KelebekSystemBModuleProps {
  students: any[];
  courses: any[];
  classrooms?: any[];
  customCreatedCourses?: any[];
}

interface JointExam {
  id: string;
  gradeLevel: string;
  courseName: string;
  schedule: string;
  weeklyHours: number;
  classrooms: string[];
  isCompulsory?: boolean;
}

const getBaseClassroom = (label: string): string => {
  if (!label) return "";
  let clean = label.trim();
  const parenIndex = clean.indexOf("(");
  if (parenIndex !== -1) {
    clean = clean.substring(0, parenIndex).trim();
  }
  const dashSpaceIndex = clean.indexOf(" - ");
  if (dashSpaceIndex !== -1) {
    clean = clean.substring(0, dashSpaceIndex).trim();
  }
  return clean;
};

const getNormalizedBaseClassroom = (label: string): string => {
  const base = getBaseClassroom(label);
  return base.replace(/[\s-]+/g, "").toLowerCase();
};

const getTeacherForStudent = (studentClassroom: string, examCourseName: string, courses: any[]): string => {
  if (!studentClassroom || !examCourseName) return "Öğretmen Atanmadı";
  const studentClassNorm = getNormalizedBaseClassroom(studentClassroom);
  const studentClassExact = studentClassroom.trim().toLowerCase();
  
  // 1. Try EXACT classroom match AND exact base name
  let matchedCourse = courses.find(c => {
    const isExactClass = c.classroom && c.classroom.trim().toLowerCase() === studentClassExact;
    const courseBaseName = (c.name || "").trim().replace(/\s*\([^)]+\)$/, "").trim();
    return isExactClass && courseBaseName.toLowerCase() === examCourseName.toLowerCase();
  });

  // 2. Try Normalized classroom match AND exact base name
  if (!matchedCourse) {
    matchedCourse = courses.find(c => {
      const courseClassNorm = c.classroom ? getNormalizedBaseClassroom(c.classroom) : "";
      const courseBaseName = (c.name || "").trim().replace(/\s*\([^)]+\)$/, "").trim();
      return courseClassNorm === studentClassNorm && courseBaseName.toLowerCase() === examCourseName.toLowerCase();
    });
  }

  return matchedCourse?.teacherName || "Öğretmen Atanmadı";
};

const doClassroomsConflict = (cls1: string, cls2: string): boolean => {
  if (!cls1 || !cls2) return false;
  
  const trim1 = cls1.trim();
  const trim2 = cls2.trim();
  
  if (trim1 === trim2) return true; // Exactly the same group or class
  
  const getBranchClass = (label: string): string => {
    let clean = label.trim();
    const parenIndex = clean.indexOf("(");
    if (parenIndex !== -1) {
      clean = clean.substring(0, parenIndex).trim();
    }
    return clean.replace(/[\s-]+/g, "").toLowerCase();
  };

  const branch1 = getBranchClass(trim1);
  const branch2 = getBranchClass(trim2);

  if (branch1 !== branch2) {
    return false; // Different classes (e.g. 12-A and 12-D), no conflict
  }

  // Same class branch (e.g., both "12a" or "12d"). Check if they have sub-group parenthesis
  const p1 = trim1.indexOf("(");
  const p2 = trim2.indexOf("(");

  const hasGroup1 = p1 !== -1;
  const hasGroup2 = p2 !== -1;

  if (!hasGroup1 || !hasGroup2) {
    // If one of them has no sub-group, it represents the whole class, which conflicts with any group/sub-group of the same class.
    return true;
  }

  const normalizeGroup = (g: string): string => {
    let clean = g
      .replace(/ı/g, "i")
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ş/g, "s")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c")
      .replace(/[\s-_/]+/g, "")
      .trim()
      .toLowerCase();

    if (clean === "say" || clean === "sayisal" || clean === "fen") {
      return "say";
    }
    if (clean === "ea" || clean === "esitagirlik") {
      return "ea";
    }
    if (clean === "soz" || clean === "sozel") {
      return "soz";
    }
    if (clean === "dil" || clean === "yabancidil" || clean === "ydil") {
      return "dil";
    }
    if (clean === "ortak" || clean === "genel" || clean === "tum") {
      return ""; // Treat as whole class (empty string)
    }
    return clean;
  };

  // Both have parenthesis (e.g. "12-D (SÖZ)" and "12-D (SAY)")
  let rawGroup1 = trim1.substring(p1 + 1);
  const closing1 = rawGroup1.indexOf(")");
  if (closing1 !== -1) rawGroup1 = rawGroup1.substring(0, closing1);

  let rawGroup2 = trim2.substring(p2 + 1);
  const closing2 = rawGroup2.indexOf(")");
  if (closing2 !== -1) rawGroup2 = rawGroup2.substring(0, closing2);

  const group1 = normalizeGroup(rawGroup1);
  const group2 = normalizeGroup(rawGroup2);

  if (!group1 || !group2) {
    return true; // One of them normalized to whole class (empty/ortak/genel)
  }

  if (group1 === group2) {
    return true; // Same group
  }

  // Handle overlapping groups like "say/ea" or "ea/soz"
  if (group1.includes(group2) || group2.includes(group1)) {
    return true;
  }

  return false; // Disjoint student groups of the same class, no conflict!
};

const doExamsConflict = (exam1: any, exam2: any): boolean => {
  if (!exam1 || !exam2) return false;
  const classrooms1 = exam1.classrooms || [];
  const classrooms2 = exam2.classrooms || [];

  for (const cls1 of classrooms1) {
    for (const cls2 of classrooms2) {
      // 1. Direct classroom conflict (e.g., same group or overlapping whole class)
      if (doClassroomsConflict(cls1, cls2)) {
        return true;
      }

      // 2. Compulsory course conflict: If either exam is compulsory, and they share the same base classroom,
      // then they conflict because that class or group cannot have another exam.
      if (exam1.isCompulsory || exam2.isCompulsory) {
        const base1 = getNormalizedBaseClassroom(cls1);
        const base2 = getNormalizedBaseClassroom(cls2);
        if (base1 && base2 && base1 === base2) {
          return true;
        }
      }
    }
  }

  return false;
};

interface ScheduleSlot {
  id?: string;
  dayIndex: number;
  sessionIndex: number;
  exams: JointExam[];
  dateStr: string;
  dayName: string;
  sessionLabel: string;
  makeupDateStr?: string;
  makeupDayName?: string;
}

export default function KelebekSystemBModule({ students, courses, classrooms = [], customCreatedCourses = [] }: KelebekSystemBModuleProps) {
  // Navigation tabs: 'A' | 'B' | 'C'
  const [activeSubTab, setActiveSubTab] = useState<'A' | 'B' | 'C'>('B');
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedGradeFilter, setSelectedGradeFilter] = useState<string>("Tüm Sınıflar");
  const [isAssocSettingsLoaded, setIsAssocSettingsLoaded] = useState<boolean>(false);
  
  // Basic Config State
  const [daysCount, setDaysCount] = useState<number>(5);
  const [sessionsPerDay, setSessionsPerDay] = useState<number>(2);
  const [selectedTerm, setSelectedTerm] = useState<string>("1. Dönem");
  const [selectedExamNo, setSelectedExamNo] = useState<string>("1. Yazılı");
  
  // Interactive Cell Selector State
  const [cellExamSelector, setCellExamSelector] = useState<{slotIndex: number, gradeLevel: string} | null>(null);
  
  // Custom Confirmation Dialog State
  const [confirmDialog, setConfirmDialog] = useState<{ isOpen: boolean; message: string; onConfirm: () => void } | null>(null);
  
  // Custom Date and Active Slots States
  const [startDate, setStartDate] = useState<string>("2026-07-06");
  const [activeSlotsConfig, setActiveSlotsConfig] = useState<{ [dateStr: string]: boolean[] }>({});
  const [sessionHours, setSessionHours] = useState<string[]>(["09:40", "11:00", "14:00", "15:30"]);

  const [customDays, setCustomDays] = useState<string[]>([
    "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma"
  ]);

  // Excluded courses (courses user does not want to schedule, e.g. Rehberlik, Beden Eğitimi)
  const [excludedCourseNames, setExcludedCourseNames] = useState<string[]>([
    "Rehberlik", "Beden Eğitimi", "Görsel Sanatlar", "Müzik", "Beden Eğitimi ve Spor"
  ]);

  // Difficult Courses State (per grade level)
  const [difficultCourses, setDifficultCourses] = useState<{ [gradeLevel: string]: string[] }>({
    "9. Sınıf": ["Matematik", "Fizik", "Kimya"],
    "10. Sınıf": ["Matematik", "Fizik", "Kimya"],
    "11. Sınıf": ["Matematik", "Fizik", "Kimya", "Seçmeli Matematik"],
    "12. Sınıf": ["Matematik", "Fizik", "Kimya", "Seçmeli Matematik"]
  });

  // Saved/Loaded Plans
  const [savedPlans, setSavedPlans] = useState<any[]>([]);
  const [isInitialLoadDone, setIsInitialLoadDone] = useState(false);
  const [isLoadingConfig, setIsLoadingConfig] = useState<boolean>(false);
  const loadedTermExamRef = useRef<{ term: string, examNo: string } | null>(null);
  const [currentPlan, setCurrentPlan] = useState<{
    id: string;
    term: string;
    examNo: string;
    slots: ScheduleSlot[];
    days: string[];
    unplacedExams?: JointExam[];
    startDate?: string;
    daysCount?: number;
    sessionsPerDay?: number;
  } | null>(null);

  // Active view tab for results: 'table' | 'grid' | 'classroom' | 'absent'
  const [resultSubTab, setResultSubTab] = useState<'table' | 'grid' | 'classroom' | 'absent'>('table');
  const [isActionsDropdownOpen, setIsActionsDropdownOpen] = useState(false);
  const [isAbsentActionsDropdownOpen, setIsAbsentActionsDropdownOpen] = useState(false);
  const [selectedClassroomFilter, setSelectedClassroomFilter] = useState<string>("");
  const [isAbsentReportModalOpen, setIsAbsentReportModalOpen] = useState(false);
  const [isPdfOptionsModalOpen, setIsPdfOptionsModalOpen] = useState(false);

  // States for adding absent student via popup
  const [isAbsentModalOpen, setIsAbsentModalOpen] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState<number | null>(null);
  const [selectedMissedExam, setSelectedMissedExam] = useState<string>("");
  const [absentStudentSearchQuery, setAbsentStudentSearchQuery] = useState("");
  const [selectedStudentForAbsent, setSelectedStudentForAbsent] = useState<any | null>(null);
  const [isBulkWhatsAppModalOpen, setIsBulkWhatsAppModalOpen] = useState(false);

  const generateWhatsAppLink = (teacherName: string, students: any[]) => {
    const makeupStudents = students.filter(s => s.canTakeMakeup);
    const noMakeupStudents = students.filter(s => !s.canTakeMakeup);
    
    let text = `Sayın ${teacherName},\n\nSınavlarınıza katılamayan öğrencilerin listesi aşağıdadır:\n`;
    if (makeupStudents.length > 0) {
      text += `\n✅ *Telafiye Girebilecek Öğrenciler:*\n`;
      makeupStudents.forEach(s => {
        const courseName = s.missedExam ? s.missedExam.split(' (')[0] : "Ortak Sınav";
        text += `- ${s.name} ${s.surname} (${s.classroom} - No: ${s.studentNumber}) - ${courseName}\n`;
      });
    }
    if (noMakeupStudents.length > 0) {
      text += `\n❌ *Telafiye Giremeyecek Öğrenciler:*\n`;
      noMakeupStudents.forEach(s => {
        const courseName = s.missedExam ? s.missedExam.split(' (')[0] : "Ortak Sınav";
        text += `- ${s.name} ${s.surname} (${s.classroom} - No: ${s.studentNumber}) - ${courseName}\n`;
      });
    }
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  const autoSaveAssoc = async (newDifficult: typeof difficultCourses, newExcluded: string[]) => {
    try {
      const suffix = getKeySuffix(selectedTerm, selectedExamNo);
      await localforage.setItem("kelebek_b_difficult_courses" + suffix, newDifficult);
      await localforage.setItem("kelebek_b_excluded_courses" + suffix, newExcluded);

      const settingsToSync = [
        { id: "difficultCourses", data: newDifficult },
        { id: "excludedCourseNames", data: newExcluded }
      ];
      const { syncCollectionToFirestore } = await import("../lib/firebase");
      await syncCollectionToFirestore("kelebekSettings" + suffix, settingsToSync);
    } catch (error) {
      console.error("Ortak ders ayarları otomatik kaydetme hatası:", error);
    }
  };

  const getKeySuffix = (term: string, examNo: string) => {
    return "_" + term.replace(/\s+/g, '_') + "_" + examNo.replace(/\s+/g, '_');
  };

  // 1. On Mount: Load the last selected term/examNo combination
  useEffect(() => {
    const loadSelections = async () => {
      try {
        const lastSelections = await localforage.getItem("kelebek_b_last_selections") as any;
        if (lastSelections) {
          if (lastSelections.selectedTerm) setSelectedTerm(lastSelections.selectedTerm);
          if (lastSelections.selectedExamNo) setSelectedExamNo(lastSelections.selectedExamNo);
        }
      } catch (e) {
        console.error("Error loading last selections:", e);
      } finally {
        setIsInitialLoadDone(true);
      }
    };
    loadSelections();
  }, []);

  // 2. Reactive Loader: Load data specific to [selectedTerm, selectedExamNo]
  useEffect(() => {
    if (!isInitialLoadDone) return;

    const loadDataForExam = async () => {
      setIsLoadingConfig(true);
      const suffix = getKeySuffix(selectedTerm, selectedExamNo);
      
      // Save last selections
      localforage.setItem("kelebek_b_last_selections", { selectedTerm, selectedExamNo }).catch(err => console.error(err));

      try {
        // 1. Load saved plans and current plan
        const savedPlansData = await localforage.getItem("kelebek_b_exam_plans" + suffix);
        if (savedPlansData && Array.isArray(savedPlansData)) {
          setSavedPlans(savedPlansData);
          if (savedPlansData.length > 0) {
            setCurrentPlan(savedPlansData[0]);
          } else {
            setCurrentPlan(null);
          }
        } else {
          setSavedPlans([]);
          setCurrentPlan(null);
        }

        // 2. Load config
        const savedConfigData = await localforage.getItem("kelebek_b_saved_config" + suffix);
        if (savedConfigData) {
          const savedConfig: any = savedConfigData;
          if (savedConfig.computedDates) {
            const preparedDates = savedConfig.computedDates.map((d: any, idx: number) => ({
              ...d,
              id: d.id || `day_loaded_${idx}_${Date.now()}`
            }));
            // Sort preparedDates chronologically
            preparedDates.sort((a: any, b: any) => {
              const dateCompare = (a.dateStr || "").localeCompare(b.dateStr || "");
              if (dateCompare !== 0) return dateCompare;
              const aSession = a.sessionIndex || 1;
              const bSession = b.sessionIndex || 1;
              return aSession - bSession;
            });
            setComputedDates(preparedDates);
          } else {
            setComputedDates([]);
          }
          if (savedConfig.startDate) setStartDate(savedConfig.startDate);
          if (savedConfig.daysCount) setDaysCount(savedConfig.daysCount);
          if (savedConfig.sessionsPerDay) setSessionsPerDay(savedConfig.sessionsPerDay);
        } else {
          setComputedDates([]);
          setStartDate("2026-07-06");
          setDaysCount(5);
          setSessionsPerDay(2);
        }

        // 3. Load sub-tab A (Associated courses) settings
        let loadedDifficult: any = null;
        let loadedExcluded: any = null;

        // Try Firestore first
        try {
          const { fetchCollectionFromFirestore } = await import("../lib/firebase");
          const fsSettings = await fetchCollectionFromFirestore("kelebekSettings" + suffix);
          if (fsSettings && fsSettings.length > 0) {
            const diffDoc = fsSettings.find((item: any) => item.id === "difficultCourses");
            const exclDoc = fsSettings.find((item: any) => item.id === "excludedCourseNames");
            if (diffDoc && diffDoc.data) loadedDifficult = diffDoc.data;
            if (exclDoc && exclDoc.data) loadedExcluded = exclDoc.data;
          }
        } catch (err) {
          console.error("Firestore settings load failed, trying local DB:", err);
        }

        // If Firestore load didn't yield values, try localforage
        if (!loadedDifficult) {
          const lfDifficult = await localforage.getItem("kelebek_b_difficult_courses" + suffix);
          if (lfDifficult) loadedDifficult = lfDifficult;
        }
        if (!loadedExcluded) {
          const lfExcluded = await localforage.getItem("kelebek_b_excluded_courses" + suffix);
          if (lfExcluded) loadedExcluded = lfExcluded;
        }

        // Apply to state
        if (loadedDifficult) {
          setDifficultCourses(loadedDifficult);
        } else {
          setDifficultCourses({
            "9. Sınıf": ["Matematik", "Fizik", "Kimya"],
            "10. Sınıf": ["Matematik", "Fizik", "Kimya"],
            "11. Sınıf": ["Matematik", "Fizik", "Kimya", "Seçmeli Matematik"],
            "12. Sınıf": ["Matematik", "Fizik", "Kimya", "Seçmeli Matematik"]
          });
        }

        if (loadedExcluded) {
          setExcludedCourseNames(loadedExcluded);
        } else {
          setExcludedCourseNames([
            "Rehberlik", "Beden Eğitimi", "Görsel Sanatlar", "Müzik", "Beden Eğitimi ve Spor"
          ]);
        }
        setIsAssocSettingsLoaded(true);

      } catch (e) {
        console.error("Error loading specific B configs:", e);
      } finally {
        loadedTermExamRef.current = { term: selectedTerm, examNo: selectedExamNo };
        setIsLoadingConfig(false);
      }
    };

    loadDataForExam();
  }, [isInitialLoadDone, selectedTerm, selectedExamNo]);


  // Helper to get grade level from classroom name (e.g. "9 - A" -> "9. Sınıf")
  const getGradeLevel = (classroom: string): string => {
    if (!classroom) return "Diğer";
    const match = classroom.match(/^(\d+)/);
    if (match) {
      return `${match[0]}. Sınıf`;
    }
    return "Diğer";
  };

  // Helper to format Turkish dates
  const formatTurkishDate = (dateStr: string): string => {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    if (parts.length !== 3) return dateStr;
    const year = parts[0];
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);
    
    const monthNames = [
      "", "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
      "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"
    ];
    
    return `${day} ${monthNames[month]} ${year}`;
  };

  // Helper to parse weekly hours from schedule string (e.g. "Haftalık 4 Saat" -> 4)
  const parseWeeklyHours = (schedule: string): number => {
    const match = String(schedule || "").match(/(\d+)/);
    return match ? parseInt(match[1], 10) : 2;
  };

  // Extract all unique classroom names from students and courses
  const allClassrooms = useMemo(() => {
    const classes = new Set<string>();
    students.forEach(s => {
      if (s.classroom) classes.add(s.classroom.trim());
    });
    courses.forEach(c => {
      if (c.classroom) classes.add(c.classroom.trim());
    });
    return Array.from(classes).sort((a, b) => {
      return a.localeCompare(b, "tr", { numeric: true, sensitivity: "base" });
    });
  }, [students, courses]);

  // Group Courses into Joint Exams (Ortak Sınavlar)
  // Two course entries are "common" if they have the exact same grade level, base name, and weekly hours.
  const jointExams = useMemo(() => {
    const groups: { [key: string]: JointExam } = {};

    courses.forEach(c => {
      if (!c.name || !c.classroom) return;
      const courseNameClean = c.name.trim();
      
      // HDT ile başlayan dersler sınav planlamasına dahil edilmez.
      if (courseNameClean.toUpperCase().startsWith("HDT") || (c.code && c.code.trim().toUpperCase().startsWith("HDT"))) {
        return;
      }

      const gradeLvl = getGradeLevel(c.classroom);
      const hours = parseWeeklyHours(c.schedule);

      // We clean the course name to group them together. E.g. "Matematik (1. Grup)" and "Matematik" become "Matematik".
      const baseName = courseNameClean.replace(/\s*\([^)]+\)$/, "").trim();

      // Check if this course is compulsory (Zorunlu) in any classroom setup or custom created courses
      const classroomObj = classrooms.find(cls => cls.name === c.classroom);
      const assignedCourseObj = classroomObj?.assignedCourses?.find(ac => 
        ac.courseName.trim().toLowerCase() === c.name.trim().toLowerCase()
      );
      const isCompulsory = assignedCourseObj?.type === "compulsory" || assignedCourseObj?.type === "Zorunlu Ders";
      
      const customCourse = customCreatedCourses.find(cc => 
        cc.gradeLevel === gradeLvl && 
        cc.courseName.trim().toLowerCase() === baseName.toLowerCase()
      );
      const isCompulsoryFromCustom = customCourse?.courseType === "Zorunlu Ders";

      const isCompulsoryByName = (name: string): boolean => {
        const lower = name.toLowerCase();
        // Standard compulsory courses in Turkish High Schools
        if (lower.includes("edebiyat") || lower.includes("tarih") || lower.includes("din") || lower.includes("felsefe") || lower.includes("ingilizce") || lower.includes("inkilap") || lower.includes("rehberlik") || lower.includes("beden") || lower.includes("gorsel") || lower.includes("muzik") || lower.includes("almanca")) {
          if (!lower.includes("secmeli") && !lower.includes("sec.") && !lower.startsWith("s.")) {
            return true;
          }
        }
        return false;
      };

      const isZorunlu = isCompulsory || isCompulsoryFromCustom || isCompulsoryByName(baseName);

      // Group key: GradeLevel_BaseCourseName_Hours
      // (This perfectly aligns with "Mesela 9. Sınıf matematik ile 10. Sınıf matematik ortak değildir.")
      const key = `${gradeLvl}_${baseName}_${hours}`;

      if (!groups[key]) {
        groups[key] = {
          id: key,
          gradeLevel: gradeLvl,
          courseName: baseName,
          schedule: c.schedule || `Haftalık ${hours} Saat`,
          weeklyHours: hours,
          classrooms: [],
          isCompulsory: isZorunlu
        };
      } else {
        if (isZorunlu) {
          groups[key].isCompulsory = true;
        }
      }

      // "Bir ders, ders saati sayısı aynı olmak ve aynı sınıf düzeyinde olmak şartıyla hangi şubelere veya gruplara atanmışsa bu ders o şubeler veya gruplar için ortaktır."
      // We label branches and groups beautifully
      let displayGroup = c.groupName || "";
      if (displayGroup && students && students.length > 0) {
        const studentClassNorm = c.classroom ? getNormalizedBaseClassroom(c.classroom) : "";
        const studentsInClass = students.filter(s => s.classroom && getNormalizedBaseClassroom(s.classroom) === studentClassNorm);
        
        // Find if any students in this class actually have a group assigned
        const hasAnyStudentWithGroup = studentsInClass.some(s => s.group && s.group.trim());
        if (hasAnyStudentWithGroup) {
          const actualStudentGroups = new Set(
            studentsInClass
              .map(s => (s.group || "").trim().toUpperCase())
              .filter(Boolean)
          );
          const courseGroups = displayGroup
            .split(",")
            .map(g => g.trim().toUpperCase())
            .filter(Boolean);
          
          const validGroups = courseGroups.filter(g => {
            return actualStudentGroups.has(g) || Array.from(actualStudentGroups).some(asg => asg.includes(g) || g.includes(asg));
          });
          if (validGroups.length > 0) {
            displayGroup = validGroups.join(", ");
          }
        }
      }

      const is12A = c.classroom && (
        c.classroom.trim() === "12-A" || 
        c.classroom.trim() === "12 A" || 
        c.classroom.trim() === "12A" || 
        c.classroom.trim().toLowerCase() === "12 a" || 
        c.classroom.trim().toLowerCase() === "12-a"
      );
      const isSMatematik = c.name && (
        c.name.toLowerCase().includes("s. matematik") || 
        c.name.toLowerCase().includes("seçmeli matematik") || 
        c.name.toLowerCase().includes("s.matematik")
      );
      if (is12A && isSMatematik && displayGroup.toLowerCase().includes("eşit ağırlık")) {
        displayGroup = "";
      }
      const label = c.classroom + (displayGroup ? ` (${displayGroup})` : "");
      if (!groups[key].classrooms.includes(label)) {
        groups[key].classrooms.push(label);
      }
    });

    // Sort classrooms in each group
    Object.values(groups).forEach(g => {
      g.classrooms.sort((a, b) => a.localeCompare(b, "tr", { numeric: true }));
    });

    return Object.values(groups).sort((a, b) => {
      if (a.gradeLevel !== b.gradeLevel) {
        return a.gradeLevel.localeCompare(b.gradeLevel, "tr", { numeric: true });
      }
      return a.courseName.localeCompare(b.courseName, "tr");
    });
  }, [courses, classrooms, customCreatedCourses]);

  // Active exams list (filter out excluded/passive courses)
  const activeExams = useMemo(() => {
    return jointExams.filter(exam => {
      return !excludedCourseNames.some(ex => 
        exam.courseName.toLowerCase() === ex.toLowerCase() || 
        exam.courseName.toLowerCase().includes(ex.toLowerCase())
      );
    });
  }, [jointExams, excludedCourseNames]);

  // Unique course names per grade level to let user choose difficult ones
  const uniqueCourseNamesByGrade = useMemo(() => {
    const map: { [grade: string]: string[] } = {
      "9. Sınıf": [],
      "10. Sınıf": [],
      "11. Sınıf": [],
      "12. Sınıf": [],
      "Diğer": []
    };

    courses.forEach(c => {
      if (!c.name || !c.classroom) return;
      const nameClean = c.name.trim();
      const grade = getGradeLevel(c.classroom);
      if (map[grade] && !map[grade].includes(nameClean)) {
        map[grade].push(nameClean);
      }
    });

    // Sort names alphabetically
    Object.keys(map).forEach(grade => {
      map[grade].sort((a, b) => a.localeCompare(b, "tr"));
    });

    return map;
  }, [courses]);

  // Toggle Excluded Course
  const toggleExcludedCourse = (courseName: string, gradeLevel?: string) => {
    setExcludedCourseNames(prev => {
      const is12thGradeMatOrUyg = (name: string, gr?: string) => {
        if (!name) return false;
        const isGrade12 = gr === "12. Sınıf" || gr === "12.Sınıf" || gr === "12 Sınıf" || (gr && gr.includes("12"));
        if (!isGrade12) return false;
        const n = name.toLowerCase();
        const matchesMat = n.includes("s. matematik") || n.includes("s.matematik") || n.includes("seçmeli matematik") || n.includes("seç. matematik");
        return matchesMat;
      };

      let updated: string[];
      if (is12thGradeMatOrUyg(courseName, gradeLevel)) {
        const relatedCourseNames = jointExams
          .filter(j => is12thGradeMatOrUyg(j.courseName, j.gradeLevel))
          .map(j => j.courseName);
        
        if (!relatedCourseNames.includes(courseName)) {
          relatedCourseNames.push(courseName);
        }

        const isCurrentlyExcluded = prev.some(c => c.toLowerCase() === courseName.toLowerCase());

        if (isCurrentlyExcluded) {
          updated = prev.filter(c => !relatedCourseNames.some(rc => rc.toLowerCase() === c.toLowerCase()));
        } else {
          const newExcluded = [...prev];
          relatedCourseNames.forEach(rc => {
            if (!newExcluded.some(c => c.toLowerCase() === rc.toLowerCase())) {
              newExcluded.push(rc);
            }
          });
          updated = newExcluded;
        }
      } else {
        if (prev.includes(courseName)) {
          updated = prev.filter(c => c !== courseName);
        } else {
          updated = [...prev, courseName];
        }
      }
      autoSaveAssoc(difficultCourses, updated);
      return updated;
    });
  };

  // Toggle Difficult Course status
  const toggleDifficultCourse = (gradeLevel: string, courseName: string) => {
    setDifficultCourses(prev => {
      const current = prev[gradeLevel] || [];
      let updated: typeof difficultCourses;
      if (current.includes(courseName)) {
        updated = {
          ...prev,
          [gradeLevel]: current.filter(c => c !== courseName)
        };
      } else {
        updated = {
          ...prev,
          [gradeLevel]: [...current, courseName]
        };
      }
      autoSaveAssoc(updated, excludedCourseNames);
      return updated;
    });
  };

  // Helper to generate count weekday dates starting from startStr
  const getWeekdayDates = (startStr: string, count: number) => {
    if (!startStr) return [];
    const list: { dateStr: string; dayName: string }[] = [];
    let current = new Date(startStr);
    if (isNaN(current.getTime())) {
      current = new Date();
    }
    
    const daysOfWeekTr = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
    
    let iterations = 0;
    while (list.length < count && iterations < 100) {
      iterations++;
      const dayVal = current.getDay();
      if (dayVal !== 0 && dayVal !== 6) { // Skip Sunday (0) and Saturday (6)
        const year = current.getFullYear();
        const month = String(current.getMonth() + 1).padStart(2, "0");
        const day = String(current.getDate()).padStart(2, "0");
        const formattedDate = `${year}-${month}-${day}`;
        list.push({
          dateStr: formattedDate,
          dayName: daysOfWeekTr[dayVal]
        });
      }
      current.setDate(current.getDate() + 1);
    }
    return list;
  };

  // Keep computedDates as state to allow customizable calendar & custom day labels
  interface AbsentStudent {
    id: string;
    name: string;
    surname: string;
    studentNumber: string;
    classroom: string;
    missedExam?: string;
    missedExamOverride?: string;
    canTakeMakeup?: boolean;
  }
  const [computedDates, setComputedDates] = useState<{ 
    id?: string;
    dateStr: string; 
    dayName: string; 
    lessonHour: number; 
    sessionIndex?: number; 
    makeupDateStr?: string; 
    makeupDayName?: string;
    absentStudents?: AbsentStudent[];
  }[]>([]);

  const [absentSearchText, setAbsentSearchText] = useState<{ [index: number]: string }>({});

  const addAbsentStudentToSlot = (index: number, student: any, missedExam?: string) => {
    setComputedDates(prev => {
      const copy = [...prev];
      if (copy[index]) {
        const absentList = copy[index].absentStudents || [];
        if (!absentList.some(s => s.id === student.id)) {
          let computedMissedExam = missedExam || "Ortak Sınav";
          
          if (currentPlan && currentPlan.slots && currentPlan.slots[index]) {
            const slot = currentPlan.slots[index];
            const slotExams = slot.exams || [];
            const studentClassNorm = student.classroom ? getNormalizedBaseClassroom(student.classroom) : "";
            
            // 1. Find joint exam for this classroom
            // If user provided a selectedMissedExam (which is the exact exam name), use it to find the exam.
            let targetExam = missedExam ? slotExams.find(ex => ex.courseName === missedExam) : undefined;
            
            if (!targetExam) {
              targetExam = slotExams.find(ex => 
                ex.classrooms && ex.classrooms.some(clsLabel => getNormalizedBaseClassroom(clsLabel) === studentClassNorm)
              );
            }
            
            if (!targetExam && slotExams.length > 0) {
              targetExam = slotExams[0];
            }
            
            if (targetExam) {
              const teacherName = getTeacherForStudent(student.classroom, targetExam.courseName, courses);
              computedMissedExam = `${targetExam.courseName} (${teacherName})`;
            }
          }

          copy[index] = {
            ...copy[index],
            absentStudents: [
              ...absentList,
              {
                id: student.id,
                name: student.name || "",
                surname: student.surname || "",
                studentNumber: student.studentNumber || student.id || "",
                classroom: student.classroom || "",
                missedExam: computedMissedExam
              }
            ]
          };
        }
      }
      // Auto-save configuration to keep absent records persisted
      const dataToSave = {
        computedDates: copy,
        selectedTerm,
        selectedExamNo,
        startDate,
        daysCount,
        sessionsPerDay
      };
      localforage.setItem("kelebek_b_saved_config" + getKeySuffix(selectedTerm, selectedExamNo), dataToSave).catch(err => console.error("Auto-save config error:", err));
      return copy;
    });
  };

  const removeAbsentStudentFromSlot = (index: number, studentId: string) => {
    setComputedDates(prev => {
      const copy = [...prev];
      if (copy[index]) {
        const absentList = copy[index].absentStudents || [];
        copy[index] = {
          ...copy[index],
          absentStudents: absentList.filter(s => s.id !== studentId)
        };
      }
      // Auto-save configuration to keep absent records persisted
      const dataToSave = {
        computedDates: copy,
        selectedTerm,
        selectedExamNo,
        startDate,
        daysCount,
        sessionsPerDay
      };
      localforage.setItem("kelebek_b_saved_config" + getKeySuffix(selectedTerm, selectedExamNo), dataToSave).catch(err => console.error("Auto-save config error:", err));
      return copy;
    });
  };

  const toggleAbsentStudentMakeup = (index: number, studentId: string) => {
    setComputedDates(prev => {
      const copy = [...prev];
      if (copy[index]) {
        const absentList = copy[index].absentStudents || [];
        copy[index] = {
          ...copy[index],
          absentStudents: absentList.map(s => s.id === studentId ? { ...s, canTakeMakeup: !s.canTakeMakeup } : s)
        };
      }
      const dataToSave = {
        computedDates: copy,
        selectedTerm,
        selectedExamNo,
        startDate,
        daysCount,
        sessionsPerDay
      };
      localforage.setItem("kelebek_b_saved_config" + getKeySuffix(selectedTerm, selectedExamNo), dataToSave).catch(err => console.error("Auto-save config error:", err));
      return copy;
    });
  };

  const updateAbsentStudentMissedExam = (dayIndex: number, studentId: string, overrideText: string) => {
    setComputedDates(prev => {
      const copy = [...prev];
      if (copy[dayIndex]) {
        const absentList = copy[dayIndex].absentStudents || [];
        const studentIndex = absentList.findIndex(s => s.id === studentId);
        if (studentIndex !== -1) {
          const updatedStudent = { ...absentList[studentIndex], missedExamOverride: overrideText };
          absentList[studentIndex] = updatedStudent;
          copy[dayIndex] = { ...copy[dayIndex], absentStudents: absentList };
        }
      }
      // Auto-save configuration
      const dataToSave = {
        computedDates: copy,
        selectedTerm,
        selectedExamNo,
        startDate,
        daysCount,
        sessionsPerDay
      };
      localforage.setItem("kelebek_b_saved_config" + getKeySuffix(selectedTerm, selectedExamNo), dataToSave).catch(err => console.error("Auto-save config error:", err));
      return copy;
    });
  };

  const updateDateAt = (index: number, newDateStr: string) => {
    setComputedDates(prev => {
      const copy = [...prev];
      if (copy[index]) {
        let dayName = copy[index].dayName;
        const d = new Date(newDateStr);
        if (!isNaN(d.getTime())) {
          const daysOfWeekTr = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
          dayName = daysOfWeekTr[d.getDay()];
        }
        copy[index] = { ...copy[index], dateStr: newDateStr, dayName };
      }
      return copy;
    });
  };

  const updateLessonHourAt = (index: number, newHour: number) => {
    setComputedDates(prev => {
      const copy = [...prev];
      if (copy[index]) {
        copy[index] = { ...copy[index], lessonHour: newHour };
      }
      return copy;
    });
  };

  const updateSessionIndexAt = (index: number, newSession: number) => {
    setComputedDates(prev => {
      const copy = [...prev];
      if (copy[index]) {
        copy[index] = { ...copy[index], sessionIndex: newSession };
      }
      return copy;
    });
  };

  const updateMakeupDateAt = (index: number, newDateStr: string) => {
    setComputedDates(prev => {
      const copy = [...prev];
      if (copy[index]) {
        let makeupDayName = "";
        if (newDateStr) {
          const d = new Date(newDateStr);
          if (!isNaN(d.getTime())) {
            const daysOfWeekTr = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
            makeupDayName = daysOfWeekTr[d.getDay()];
          }
        }
        copy[index] = { ...copy[index], makeupDateStr: newDateStr, makeupDayName };
      }
      return copy;
    });
  };

  const handleManualSaveConfig = async () => {
    try {
      const suffix = getKeySuffix(selectedTerm, selectedExamNo);
      
      // Save config
      const configToSave = {
        computedDates,
        selectedTerm,
        selectedExamNo,
        startDate,
        daysCount,
        sessionsPerDay
      };
      await localforage.setItem("kelebek_b_saved_config" + suffix, configToSave);
      
      // Save current plan
      if (currentPlan) {
        const planExists = savedPlans.some(p => p.id === currentPlan.id);
        let updatedPlans;
        if (planExists) {
          updatedPlans = savedPlans.map(p => p.id === currentPlan.id ? currentPlan : p);
        } else {
          updatedPlans = [currentPlan, ...savedPlans];
        }
        setSavedPlans(updatedPlans);
        await localforage.setItem("kelebek_b_exam_plans" + suffix, updatedPlans);
      }

      // Save course assoc configs
      await localforage.setItem("kelebek_b_difficult_courses" + suffix, difficultCourses);
      await localforage.setItem("kelebek_b_excluded_courses" + suffix, excludedCourseNames);

      const settingsToSync = [
        { id: "difficultCourses", data: difficultCourses },
        { id: "excludedCourseNames", data: excludedCourseNames }
      ];
      const { syncCollectionToFirestore } = await import("../lib/firebase");
      await syncCollectionToFirestore("kelebekSettings" + suffix, settingsToSync);
      
      alert("Tüm yapılandırma ve planlama bilgileri başarıyla kaydedildi!");
    } catch (err) {
      console.error("Save error:", err);
      alert("Kaydetme işlemi sırasında bir hata oluştu!");
    }
  };

  const addNewDay = () => {
    setComputedDates(prev => {
      let lastDate = new Date();
      if (prev.length > 0) {
        lastDate = new Date(prev[prev.length - 1].dateStr);
      }
      lastDate.setDate(lastDate.getDate() + 1);
      while (lastDate.getDay() === 0 || lastDate.getDay() === 6) {
        lastDate.setDate(lastDate.getDate() + 1);
      }
      const year = lastDate.getFullYear();
      const month = String(lastDate.getMonth() + 1).padStart(2, "0");
      const day = String(lastDate.getDate()).padStart(2, "0");
      const formattedDate = `${year}-${month}-${day}`;
      const daysOfWeekTr = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
      const newDay = {
        id: "day_" + Date.now() + "_" + Math.random().toString(36).substring(2, 9),
        dateStr: formattedDate,
        dayName: daysOfWeekTr[lastDate.getDay()],
        lessonHour: 1,
        sessionIndex: 1,
        makeupDateStr: "",
        makeupDayName: ""
      };
      return [...prev, newDay];
    });
  };

  const deleteDayAt = (index: number) => {
    setComputedDates(prev => {
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const checkIsPassed = (dateStr: string) => {
    if (!dateStr || dateStr === "Tarih Seçilmedi") return false;
    const d = new Date(dateStr);
    const today = new Date();
    today.setHours(0,0,0,0);
    d.setHours(0,0,0,0);
    return d.getTime() < today.getTime();
  };

  const groupedByDate = useMemo(() => {
    const groups: { [dateStr: string]: { dInfo: typeof computedDates[0]; index: number }[] } = {};
    computedDates.forEach((dInfo, index) => {
      const dStr = dInfo.dateStr || "Tarih Seçilmedi";
      if (!groups[dStr]) {
        groups[dStr] = [];
      }
      groups[dStr].push({ dInfo, index });
    });
    return groups;
  }, [computedDates]);

  const sortedUniqueDates = useMemo(() => {
    return Object.keys(groupedByDate).sort((a, b) => {
      if (a === "Tarih Seçilmedi") return 1;
      if (b === "Tarih Seçilmedi") return -1;
      return a.localeCompare(b);
    });
  }, [groupedByDate]);

  const getFilteredStudentsForIndex = (index: number) => {
    const query = (absentSearchText[index] || "").trim().toLowerCase();
    if (!query) return [];
    const alreadyAddedIds = new Set((computedDates[index]?.absentStudents || []).map((s: any) => s.id));
    return students.filter(s => {
      if (alreadyAddedIds.has(s.id)) return false;
      const nameMatch = (s.name || "").toLowerCase().includes(query);
      const numMatch = String(s.id || "").toLowerCase().includes(query);
      const classMatch = (s.classroom || "").toLowerCase().includes(query);
      return nameMatch || numMatch || classMatch;
    }).slice(0, 5);
  };

  const openAbsentModal = (dayIndex: number) => {
    setSelectedDayIndex(dayIndex);
    setAbsentStudentSearchQuery("");
    setSelectedStudentForAbsent(null);
    if (currentPlan) {
      const slot = currentPlan.slots[dayIndex];
      if (slot && slot.exams && slot.exams.length > 0) {
        setSelectedMissedExam(slot.exams[0].courseName);
      } else {
        setSelectedMissedExam("Ortak Sınav");
      }
    }
    setIsAbsentModalOpen(true);
  };

  const searchedStudentsForAbsent = useMemo(() => {
    const q = absentStudentSearchQuery.trim().toLowerCase();
    if (!q) return [];
    const alreadyAddedIds = new Set<string>();
    if (selectedDayIndex !== null && computedDates[selectedDayIndex]) {
      const absents = computedDates[selectedDayIndex].absentStudents || [];
      absents.forEach((s: any) => alreadyAddedIds.add(s.id));
    }
    return students.filter(s => {
      if (alreadyAddedIds.has(s.id)) return false;
      const fullName = `${s.name || ""} ${s.surname || ""}`.toLowerCase();
      const num = String(s.studentNumber || s.id || "").toLowerCase();
      return fullName.includes(q) || num.includes(q);
    });
  }, [students, absentStudentSearchQuery, selectedDayIndex, computedDates]);

  const slotExams = useMemo(() => {
    if (selectedDayIndex === null || !currentPlan) return [];
    const slot = currentPlan.slots[selectedDayIndex];
    return slot ? (slot.exams || []) : [];
  }, [selectedDayIndex, currentPlan]);

  // Keep computedDates sorted by date and session index chronologically
  useEffect(() => {
    if (!isInitialLoadDone) return;
    if (isLoadingConfig) return;
    if (computedDates.length === 0) return;
    
    // Check if it is already sorted to avoid infinite loops
    let isSorted = true;
    for (let i = 0; i < computedDates.length - 1; i++) {
      const a = computedDates[i];
      const b = computedDates[i + 1];
      
      const dateCompare = (a.dateStr || "").localeCompare(b.dateStr || "");
      if (dateCompare > 0) {
        isSorted = false;
        break;
      } else if (dateCompare === 0) {
        const aSession = a.sessionIndex || 1;
        const bSession = b.sessionIndex || 1;
        if (aSession > bSession) {
          isSorted = false;
          break;
        }
      }
    }
    
    if (!isSorted) {
      setComputedDates(prev => {
        return [...prev].sort((a, b) => {
          const dateCompare = (a.dateStr || "").localeCompare(b.dateStr || "");
          if (dateCompare !== 0) return dateCompare;
          const aSession = a.sessionIndex || 1;
          const bSession = b.sessionIndex || 1;
          return aSession - bSession;
        });
      });
    }
  }, [computedDates, isInitialLoadDone, isLoadingConfig]);

  // Auto-save B-module config state instantly to localforage on any changes
  useEffect(() => {
    if (!isInitialLoadDone) return;
    if (isLoadingConfig) return;
    if (!loadedTermExamRef.current || loadedTermExamRef.current.term !== selectedTerm || loadedTermExamRef.current.examNo !== selectedExamNo) {
      return;
    }
    const suffix = getKeySuffix(selectedTerm, selectedExamNo);
    const dataToSave = {
      computedDates,
      selectedTerm,
      selectedExamNo,
      startDate,
      daysCount,
      sessionsPerDay
    };
    localforage.setItem("kelebek_b_saved_config" + suffix, dataToSave).catch(err => console.error("Auto-save config error:", err));
  }, [isInitialLoadDone, isLoadingConfig, computedDates, selectedTerm, selectedExamNo, startDate, daysCount, sessionsPerDay]);

  // Auto-sync B-module dates & slot configurations directly to currentPlan
  useEffect(() => {
    if (!isInitialLoadDone) return;
    if (isLoadingConfig) return;
    if (!loadedTermExamRef.current || loadedTermExamRef.current.term !== selectedTerm || loadedTermExamRef.current.examNo !== selectedExamNo) {
      return;
    }
    if (computedDates.length === 0) return;

    setCurrentPlan(prevPlan => {
      const planId = prevPlan?.id || "plan_" + Date.now().toString();
      const term = selectedTerm;
      const examNo = selectedExamNo;
      
      const slots: ScheduleSlot[] = computedDates.map((dInfo, dIdx) => {
        let existingSlot = prevPlan?.slots?.find(s => s.id === dInfo.id);
        if (!existingSlot && dInfo.dateStr) {
          existingSlot = prevPlan?.slots?.find(
            s => s.dateStr === dInfo.dateStr && s.sessionIndex === dInfo.sessionIndex
          );
        }
        if (!existingSlot) {
          existingSlot = prevPlan?.slots?.[dIdx];
        }
        return {
          id: dInfo.id || `day_sync_${dIdx}_${Date.now()}`,
          dayIndex: dIdx,
          sessionIndex: dInfo.sessionIndex || 1,
          exams: existingSlot ? existingSlot.exams : [],
          dateStr: dInfo.dateStr,
          dayName: dInfo.dayName,
          sessionLabel: `${dInfo.sessionIndex || 1}. Oturum (${dInfo.lessonHour || 1}. Ders Saati)`,
          makeupDateStr: dInfo.makeupDateStr,
          makeupDayName: dInfo.makeupDayName
        };
      });

      let unplacedExams = prevPlan?.unplacedExams || [];
      if (unplacedExams.length === 0 && (!prevPlan || prevPlan.slots?.every(s => !s.exams || s.exams.length === 0))) {
        unplacedExams = [...activeExams];
      } else {
        const scheduledExamIds = new Set(slots.flatMap(s => s.exams?.map(e => e.id) || []));
        const activeUnscheduled = activeExams.filter(e => !scheduledExamIds.has(e.id));
        const currentUnplacedIds = new Set(unplacedExams.map(e => e.id));
        
        activeUnscheduled.forEach(e => {
          if (!currentUnplacedIds.has(e.id)) {
            unplacedExams.push(e);
          }
        });
        const activeExamsIds = new Set(activeExams.map(e => e.id));
        unplacedExams = unplacedExams.filter(e => activeExamsIds.has(e.id));
      }

      const updatedPlan = {
        id: planId,
        term,
        examNo,
        slots,
        days: computedDates.map(d => `${d.dateStr} ${d.dayName}`),
        unplacedExams,
        startDate,
        daysCount,
        sessionsPerDay
      };

      // Update savedPlans and save to localforage inside a non-blocking timeout
      setTimeout(() => {
        setSavedPlans(prevPlans => {
          const exists = prevPlans.some(p => p.id === planId);
          let updatedPlans;
          if (exists) {
            updatedPlans = prevPlans.map(p => p.id === planId ? updatedPlan : p);
          } else {
            updatedPlans = [updatedPlan, ...prevPlans];
          }
          const suffix = getKeySuffix(selectedTerm, selectedExamNo);
          localforage.setItem("kelebek_b_exam_plans" + suffix, updatedPlans).catch(err => console.error(err));
          return updatedPlans;
        });
      }, 0);

      return updatedPlan;
    });
  }, [isInitialLoadDone, computedDates, selectedTerm, selectedExamNo, startDate, daysCount, sessionsPerDay, activeExams]);

  // RUN SCHEDULING ALGORITHM (Now uses user-selected active weekday dates and slots!)
  const generatePlan = () => {
    const slots: ScheduleSlot[] = [];
    computedDates.forEach((dInfo, dIdx) => {
      slots.push({
        id: dInfo.id || `day_gen_${dIdx}_${Date.now()}`,
        dayIndex: dIdx,
        sessionIndex: dInfo.sessionIndex || 1,
        exams: [],
        dateStr: dInfo.dateStr,
        dayName: dInfo.dayName,
        sessionLabel: `${dInfo.sessionIndex || 1}. Oturum (${dInfo.lessonHour || 1}. Ders Saati)`,
        makeupDateStr: dInfo.makeupDateStr,
        makeupDayName: dInfo.makeupDayName
      });
    });

    if (slots.length === 0) {
      alert("Lütfen en az bir adet sınav günü ve saati ekleyiniz!");
      return;
    }

    const unplacedExams: JointExam[] = [...activeExams];

    // Save the plan to state
    const newPlan = {
      id: "plan_" + Date.now().toString(),
      term: selectedTerm,
      examNo: selectedExamNo,
      slots: slots,
      days: computedDates.map(d => `${d.dateStr} ${d.dayName}`),
      unplacedExams: unplacedExams,
      startDate: startDate,
      daysCount: daysCount,
      sessionsPerDay: sessionsPerDay
    };

    setCurrentPlan(newPlan);
    
    // Auto-save plan to localforage
    const updatedPlans = [newPlan, ...savedPlans.filter(p => p.id !== newPlan.id)];
    setSavedPlans(updatedPlans);
    localforage.setItem("kelebek_b_exam_plans" + getKeySuffix(selectedTerm, selectedExamNo), updatedPlans);

    setActiveSubTab('C');
    setResultSubTab('table');
    if (allClassrooms.length > 0) {
      setSelectedClassroomFilter(allClassrooms[0]);
    }
  };

  // Drag-and-drop state
  const [draggedExamId, setDraggedExamId] = useState<string | null>(null);
  const [draggedSource, setDraggedSource] = useState<{
    type: "slot" | "unplaced";
    dateStr?: string;
    sessionIndex?: number;
  } | null>(null);

  // Check if an exam can be placed in a slot (classroom conflict checker)
  const isCompatibleWithSlot = (examId: string, destSlot: ScheduleSlot, source: any) => {
    if (!currentPlan) return false;

    // Find exam
    let examObj: JointExam | null = null;
    if (source.type === "unplaced") {
      examObj = currentPlan.unplacedExams?.find(e => e.id === examId) || null;
    } else {
      const sSlot = currentPlan.slots.find(s => s.dateStr === source.dateStr && s.sessionIndex === source.sessionIndex);
      examObj = sSlot?.exams.find(e => e.id === examId) || null;
    }

    if (!examObj) return false;

    // If source slot is same as dest slot, it is compatible
    if (source.type === "slot" && source.dateStr === destSlot.dateStr && source.sessionIndex === destSlot.sessionIndex) {
      return true;
    }

    const hasOverlap = destSlot.exams.some(eSlot => doExamsConflict(examObj, eSlot));
    return !hasOverlap;
  };

  const handleExamDrop = (
    examId: string,
    source: { type: "slot" | "unplaced"; dateStr?: string; sessionIndex?: number },
    destDateStr: string,
    destSessionIndex: number
  ) => {
    if (!currentPlan) return;

    let examObj: JointExam | null = null;
    const updatedPlan = JSON.parse(JSON.stringify(currentPlan));

    if (source.type === "unplaced") {
      const idx = updatedPlan.unplacedExams?.findIndex((e: any) => e.id === examId) ?? -1;
      if (idx !== -1) {
        examObj = updatedPlan.unplacedExams[idx];
      }
    } else {
      const sSlot = updatedPlan.slots.find((s: any) => s.dateStr === source.dateStr && s.sessionIndex === source.sessionIndex);
      if (sSlot) {
        const idx = sSlot.exams.findIndex((e: any) => e.id === examId);
        if (idx !== -1) {
          examObj = sSlot.exams[idx];
        }
      }
    }

    if (!examObj) return;

    // Validate destination compatibility
    const destSlot = updatedPlan.slots.find((s: any) => s.dateStr === destDateStr && s.sessionIndex === destSessionIndex);
    if (!destSlot) return;

    const otherExams = destSlot.exams.filter((e: any) => e.id !== examId);
    const conflictingExams = otherExams.filter((eSlot: any) => doExamsConflict(examObj, eSlot));

    if (conflictingExams.length > 0) {
      const conflictDescriptions: string[] = [];
      conflictingExams.forEach((eSlot: any) => {
        examObj.classrooms.forEach((cls: string) => {
          eSlot.classrooms.forEach((cSlot: string) => {
            if (doClassroomsConflict(cls, cSlot)) {
              conflictDescriptions.push(`• ${cls} şubesi bu oturumda zaten "${eSlot.courseName}" sınavına atanmış.`);
            } else if (examObj.isCompulsory || eSlot.isCompulsory) {
              const base1 = getBaseClassroom(cls);
              const base2 = getBaseClassroom(cSlot);
              if (base1 && base2 && base1 === base2) {
                if (examObj.isCompulsory) {
                  conflictDescriptions.push(`• "${examObj.courseName}" (Zorunlu Ders) sınavı olduğu için, aynı sınıfa (${base1}) bağlı diğer şubelerin sınavları ("${eSlot.courseName}") ile çakışmaktadır.`);
                } else {
                  conflictDescriptions.push(`• Bu oturumda "${eSlot.courseName}" (Zorunlu Ders) sınavı olduğu için, o sınıfın diğer şubesi/grubu olan "${cls}" için başka bir sınav planlanamaz.`);
                }
              }
            }
          });
        });
      });

      const uniqueDescriptions = Array.from(new Set(conflictDescriptions));

      alert(`Sınav Çakışması!\n\n${uniqueDescriptions.join("\n")}`);
      return;
    }

    // Success! Remove from source
    if (source.type === "unplaced") {
      updatedPlan.unplacedExams = (updatedPlan.unplacedExams || []).filter((e: any) => e.id !== examId);
    } else {
      const sSlot = updatedPlan.slots.find((s: any) => s.dateStr === source.dateStr && s.sessionIndex === source.sessionIndex);
      if (sSlot) {
        sSlot.exams = sSlot.exams.filter((e: any) => e.id !== examId);
      }
    }

    // Add to destination
    destSlot.exams.push(examObj);

    setCurrentPlan(updatedPlan);
    const updatedPlans = savedPlans.map(p => p.id === currentPlan.id ? updatedPlan : p);
    setSavedPlans(updatedPlans);
    localforage.setItem("kelebek_b_exam_plans" + getKeySuffix(selectedTerm, selectedExamNo), updatedPlans);

    // Reset drag states
    setDraggedExamId(null);
    setDraggedSource(null);
  };

  const moveExamToUnplaced = (examId: string, sourceDateStr: string, sourceSessionIndex: number) => {
    if (!currentPlan) return;
    setConfirmDialog({
      isOpen: true,
      message: "Bu dersin sınav atamasını iptal etmeyi onaylıyor musunuz?",
      onConfirm: () => {
        const updatedPlan = JSON.parse(JSON.stringify(currentPlan));
        const sSlot = updatedPlan.slots.find((s: any) => s.dateStr === sourceDateStr && s.sessionIndex === sourceSessionIndex);
        if (sSlot) {
          const examObj = sSlot.exams.find((e: any) => e.id === examId);
          if (examObj) {
            sSlot.exams = sSlot.exams.filter((e: any) => e.id !== examId);
            if (!updatedPlan.unplacedExams) updatedPlan.unplacedExams = [];
            updatedPlan.unplacedExams.push(examObj);
            
            setCurrentPlan(updatedPlan);
            const updatedPlans = savedPlans.some(p => p.id === currentPlan.id)
              ? savedPlans.map(p => p.id === currentPlan.id ? updatedPlan : p)
              : [updatedPlan, ...savedPlans];
            setSavedPlans(updatedPlans);
            localforage.setItem("kelebek_b_exam_plans" + getKeySuffix(selectedTerm, selectedExamNo), updatedPlans);
          }
        }
      }
    });
  };

  // Delete saved plan
  const autoScheduleRemainingExams = () => {
    if (!currentPlan) return;
    const updatedPlan = JSON.parse(JSON.stringify(currentPlan));
    
    let remaining = [...(updatedPlan.unplacedExams || [])];
    
    for (let i = 0; i < remaining.length; i++) {
      const examObj = remaining[i];
      let placed = false;
      
      for (const slot of updatedPlan.slots) {
        const hasOverlap = slot.exams.some((eSlot: any) => doExamsConflict(examObj, eSlot));
        if (!hasOverlap) {
          slot.exams.push(examObj);
          placed = true;
          break;
        }
      }
      
      if (placed) {
        remaining[i] = null;
      }
    }
    
    updatedPlan.unplacedExams = remaining.filter((x: any) => x !== null);
    
    setCurrentPlan(updatedPlan);
    const updatedPlans = savedPlans.map(p => p.id === currentPlan.id ? updatedPlan : p);
    setSavedPlans(updatedPlans);
    localforage.setItem("kelebek_b_exam_plans" + getKeySuffix(selectedTerm, selectedExamNo), updatedPlans);
  };

  const handleDeletePlan = (id: string) => {
    const updated = savedPlans.filter(p => p.id !== id);
    setSavedPlans(updated);
    localforage.setItem("kelebek_b_exam_plans" + getKeySuffix(selectedTerm, selectedExamNo), updated);
    if (currentPlan && currentPlan.id === id) {
      setCurrentPlan(null);
      setActiveSubTab('C');
    }
  };

  const handleClearPlan = (id: string) => {
    const planToClear = savedPlans.find(p => p.id === id);
    if (!planToClear) return;

    // Deep copy
    const updatedPlan = JSON.parse(JSON.stringify(planToClear));
    
    // Collect all exams from slots and unplaced list
    const allExams: JointExam[] = [];
    if (updatedPlan.slots) {
      updatedPlan.slots.forEach((slot: any) => {
        if (slot.exams) {
          allExams.push(...slot.exams);
          slot.exams = []; // Clear the slot
        }
      });
    }

    if (updatedPlan.unplacedExams) {
      allExams.push(...updatedPlan.unplacedExams);
    }

    // De-duplicate exams just in case, using id or courseName
    const seenIds = new Set<string>();
    const uniqueExams: JointExam[] = [];
    allExams.forEach(exam => {
      if (exam && exam.id && !seenIds.has(exam.id)) {
        seenIds.add(exam.id);
        uniqueExams.push(exam);
      }
    });

    updatedPlan.unplacedExams = uniqueExams;

    // Update state
    if (currentPlan && currentPlan.id === id) {
      setCurrentPlan(updatedPlan);
    }

    const updatedPlans = savedPlans.map(p => p.id === id ? updatedPlan : p);
    setSavedPlans(updatedPlans);
    localforage.setItem("kelebek_b_exam_plans" + getKeySuffix(selectedTerm, selectedExamNo), updatedPlans);
  };

  // Filter courses that have class-level relations (either compulsory, or assigned to multiple classrooms)
  const associatedJointExams = useMemo(() => {
    return jointExams.filter(joint => joint.isCompulsory || joint.classrooms.length > 1);
  }, [jointExams]);

  // Filter associated joint exams with search term and grade level filter
  const filteredAssociatedJointExams = useMemo(() => {
    const cleanLvl = (lvl: string) => (lvl || "").replace(/\s+/g, '').replace('.', '').toLowerCase();
    const filterClean = cleanLvl(selectedGradeFilter);

    return associatedJointExams.filter(joint => {
      const nameMatch = joint.courseName.toLowerCase().includes(searchTerm.toLowerCase());
      const classMatch = joint.classrooms.some(cls => cls.toLowerCase().includes(searchTerm.toLowerCase()));
      const gradeMatch = joint.gradeLevel.toLowerCase().includes(searchTerm.toLowerCase());
      
      const isGradeMatch = selectedGradeFilter === "Tüm Sınıflar" || cleanLvl(joint.gradeLevel) === filterClean;

      return (nameMatch || classMatch || gradeMatch) && isGradeMatch;
    });
  }, [associatedJointExams, searchTerm, selectedGradeFilter]);

  // Helper: Print handling
  const triggerPrint = () => {
    window.focus();
    window.print();
  };

  const sanitizeForPDF = (text: string) => {
    if (!text) return "";
    return text
      .replace(/ğ/g, 'g').replace(/Ğ/g, 'G')
      .replace(/ş/g, 's').replace(/Ş/g, 'S')
      .replace(/ı/g, 'i').replace(/İ/g, 'I')
      .replace(/ö/g, 'o').replace(/Ö/g, 'O')
      .replace(/ç/g, 'c').replace(/Ç/g, 'C')
      .replace(/ü/g, 'u').replace(/Ü/g, 'U');
  };

  const exportAbsentStudentsPdf = () => {
    const allAbsentsWithMeta = computedDates.flatMap((d, dIdx) => {
      if (!d.absentStudents || d.absentStudents.length === 0) return [];
      return d.absentStudents.map(student => {
        let finalMissedExam = student.missedExam;
        if (student.missedExamOverride) {
          finalMissedExam = student.missedExamOverride;
        } else if (currentPlan && currentPlan.slots && currentPlan.slots[dIdx]) {
          const slot = currentPlan.slots[dIdx];
          const slotExams = slot.exams || [];
          const studentClassNorm = student.classroom ? getNormalizedBaseClassroom(student.classroom) : "";
          let targetExam = slotExams.find(ex => student.missedExam && student.missedExam.startsWith(ex.courseName));
          if (!targetExam) {
            targetExam = slotExams.find(ex => 
              ex.classrooms && ex.classrooms.some(clsLabel => getNormalizedBaseClassroom(clsLabel) === studentClassNorm)
            );
          }
          if (!targetExam && slotExams.length > 0) {
            targetExam = slotExams[0];
          }
          if (targetExam) {
            const teacherName = getTeacherForStudent(student.classroom, targetExam.courseName, courses);
            finalMissedExam = `${targetExam.courseName} (${teacherName})`;
          }
        }
        return {
          ...student,
          missedExam: finalMissedExam || "Ortak Sinav",
          dateStr: d.dateStr,
          dayName: d.dayName,
          sessionLabel: d.sessionIndex ? `${d.sessionIndex}. Oturum` : "Oturum Belirtilmedi",
        };
      });
    });

    if (allAbsentsWithMeta.length === 0) return;

    // A4 Landscape
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    
    doc.setFontSize(16);
    doc.text(sanitizeForPDF("Sinava Girmeyen Ogrenciler Raporu"), 14, 20);
    
    const tableData = allAbsentsWithMeta.map(item => [
      item.canTakeMakeup ? "X" : "",
      sanitizeForPDF(`${item.dateStr} - ${item.dayName} / ${item.sessionLabel}`),
      sanitizeForPDF(`${item.classroom} / No: ${item.studentNumber}`),
      sanitizeForPDF(`${item.name} ${item.surname}`),
      sanitizeForPDF(item.missedExam || "")
    ]);

    (doc as any).autoTable({
      startY: 30,
      head: [[
        sanitizeForPDF("Telafi"), 
        sanitizeForPDF("Sinav Tarihi / Oturum"), 
        sanitizeForPDF("Sinif / No"), 
        sanitizeForPDF("Ogrenci Adi Soyadi"), 
        sanitizeForPDF("Girmediği Ortak Sinav / Ogretmen")
      ]],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 10, cellPadding: 3 },
      columnStyles: {
        0: { halign: 'center', cellWidth: 20 },
      }
    });

    doc.save("sinava_girmeyenler_raporu.pdf");
  };

  const getSchoolName = () => {
    try {
      const saved = localStorage.getItem("school_info");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.name) return parsed.name;
      }
      const savedA = localStorage.getItem("school_info_a_profile");
      if (savedA) {
        const parsedA = JSON.parse(savedA);
        if (parsedA && parsedA.instLine3) return parsedA.instLine3;
      }
    } catch (e) {
      console.error(e);
    }
    return "EduPanel Anadolu Lisesi";
  };

  const getAcademicYear = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    if (month >= 8) {
      return `${year}-${year + 1}`;
    } else {
      return `${year - 1}-${year}`;
    }
  };

  const exportExamPlanPdf = () => {
    if (!currentPlan || !currentPlan.slots) return;

    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    
    const schoolName = getSchoolName();
    const acadYear = getAcademicYear();
    const titleText = `${schoolName} - ${acadYear} Egitim Ogretim Yili`;
    const subTitleText = `${currentPlan.term || selectedTerm} ${currentPlan.examNo || selectedExamNo} Ortak Sinav Plani`;
    
    doc.setFontSize(14);
    doc.text(sanitizeForPDF(titleText), 14, 15);
    doc.setFontSize(12);
    doc.text(sanitizeForPDF(subTitleText), 14, 22);

    const getExamsText = (examsList: any[]) => {
      if (examsList.length === 0) return "-";
      return examsList.map(ex => {
        const classroomsText = ex.classrooms ? ` (${ex.classrooms.join(', ')})` : '';
        return `• ${ex.courseName}${classroomsText}`;
      }).join("\n");
    };

    const tableData = currentPlan.slots.map((slot: any) => {
      const getExamsForGrade = (gradeKey: string) => {
        return slot.exams.filter((ex: any) => ex.gradeLevel && ex.gradeLevel.includes(gradeKey));
      };

      const formatSessionTime = (label: string) => {
        if (!label) return "";
        const match = label.match(/\((.*?)\)/);
        return match ? match[1] : label.replace(/^[0-9]+\.\s*Oturum\s*/i, '');
      };

      const formatTurkishDate = (dateString: string) => {
        if (!dateString) return "";
        try {
          const parts = dateString.split("-");
          if (parts.length === 3) {
            return `${parts[2]}/${parts[1]}/${parts[0]}`;
          }
          return dateString;
        } catch (e) {
          return dateString;
        }
      };

      const dateCol = `${formatTurkishDate(slot.dateStr)} (${slot.dayName || ""})\n[${formatSessionTime(slot.sessionLabel || "") || `${slot.sessionIndex}. Sinav`}]`;

      return [
        sanitizeForPDF(dateCol),
        sanitizeForPDF(getExamsText(getExamsForGrade("9"))),
        sanitizeForPDF(getExamsText(getExamsForGrade("10"))),
        sanitizeForPDF(getExamsText(getExamsForGrade("11"))),
        sanitizeForPDF(getExamsText(getExamsForGrade("12"))),
      ];
    });

    (doc as any).autoTable({
      startY: 28,
      head: [[
        sanitizeForPDF("Sinav Tarihi / Oturum"),
        sanitizeForPDF("9. Sinif Sinavlari"),
        sanitizeForPDF("10. Sinif Sinavlari"),
        sanitizeForPDF("11. Sinif Sinavlari"),
        sanitizeForPDF("12. Sinif Sinavlari"),
      ]],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 8, cellPadding: 2.5, valign: 'top' },
      columnStyles: {
        0: { cellWidth: 45, fontStyle: 'bold' },
        1: { cellWidth: 50 },
        2: { cellWidth: 50 },
        3: { cellWidth: 50 },
        4: { cellWidth: 50 },
      }
    });

    const filename = `${sanitizeForPDF(schoolName).replace(/\s+/g, '_')}_sinav_plani.pdf`;
    doc.save(filename);
  };

  return (
    <div className="h-full flex flex-col pt-6 pb-12 px-4 md:px-8 overflow-y-auto w-full max-w-[1450px] mx-auto space-y-6">
      
      {/* Dynamic Header Block with School Name, Year, Term Select, Written Select & "Planı" */}
      <div className="bg-gradient-to-r from-slate-50 to-indigo-50/30 p-5 rounded-3xl border border-slate-200/60 shadow-xs print:hidden shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-slate-800 font-extrabold text-base md:text-lg">
          <span className="text-indigo-600 font-black tracking-tight">{getSchoolName()}</span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-600 font-semibold">{getAcademicYear()} Eğitim Öğretim Yılı</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 bg-white/80 backdrop-blur-xs p-1.5 rounded-2xl border border-slate-100 shadow-xs">
          {isLoadingConfig && (
            <div className="flex items-center gap-1.5 px-2 text-[10px] font-black text-violet-600 uppercase tracking-wider animate-pulse border-r border-slate-100 mr-1">
              <div className="w-2 h-2 rounded-full bg-violet-600 animate-ping" />
              <span>Yükleniyor</span>
            </div>
          )}
          <span className="text-xs font-black text-slate-400 uppercase tracking-wider pl-2 pr-1">Dönem:</span>
          <select
            value={selectedTerm}
            onChange={(e) => setSelectedTerm(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-extrabold text-slate-700 focus:outline-none focus:border-violet-500 cursor-pointer"
          >
            <option value="1. Dönem">1. Dönem</option>
            <option value="2. Dönem">2. Dönem</option>
          </select>

          <span className="text-xs font-black text-slate-400 uppercase tracking-wider px-1">Yazılı:</span>
          <select
            value={selectedExamNo}
            onChange={(e) => setSelectedExamNo(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-extrabold text-slate-700 focus:outline-none focus:border-violet-500 cursor-pointer"
          >
            <option value="1. Yazılı">1. Yazılı</option>
            <option value="2. Yazılı">2. Yazılı</option>
            <option value="3. Yazılı">3. Yazılı</option>
          </select>
          <span className="text-xs font-black text-slate-800 pr-2 pl-1">Planı</span>
        </div>
      </div>

      {/* Sınav Hazırla Style Navigation Buttons */}
      <div className="bg-white border-2 border-dashed border-violet-600 rounded-3xl p-4 shrink-0 print:hidden flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="bg-violet-600 bg-theme-pattern p-1.5 rounded-2xl flex flex-row items-center justify-start gap-1 w-fit shadow-inner min-h-[56px]">
          <button
            id="btn_subtab_b"
            onClick={() => setActiveSubTab('B')}
            className={`flex items-center justify-center gap-1.5 px-10 min-w-[180px] rounded-xl text-xs font-bold transition-all cursor-pointer border-2 whitespace-nowrap h-[44px] ${
              activeSubTab === 'B'
                ? "bg-white text-violet-700 shadow-sm border-white"
                : "text-white hover:bg-violet-700/80 border-white/60 hover:border-white"
            }`}
          >
            Sınav Takvimi
          </button>
          <button
            id="btn_subtab_a"
            onClick={() => setActiveSubTab('A')}
            className={`flex items-center justify-center gap-1.5 px-10 min-w-[180px] rounded-xl text-xs font-bold transition-all cursor-pointer border-2 whitespace-nowrap h-[44px] ${
              activeSubTab === 'A'
                ? "bg-white text-violet-700 shadow-sm border-white"
                : "text-white hover:bg-violet-700/80 border-white/60 hover:border-white"
            }`}
          >
            Ders bilgileri
          </button>
          <button
            id="btn_subtab_c"
            onClick={() => setActiveSubTab('C')}
            className={`flex items-center justify-center gap-1.5 px-10 min-w-[180px] rounded-xl text-xs font-bold transition-all cursor-pointer border-2 whitespace-nowrap h-[44px] ${
              activeSubTab === 'C'
                ? "bg-white text-violet-700 shadow-sm border-white"
                : "text-white hover:bg-violet-700/80 border-white/60 hover:border-white"
            }`}
          >
            Sınav Planla
          </button>
        </div>

        {activeSubTab === 'B' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleManualSaveConfig}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm transition-all shrink-0 animate-fade-in"
            >
              <Save className="w-4 h-4" />
              <span>Kaydet</span>
            </button>
            <button
              type="button"
              onClick={addNewDay}
              className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm transition-all shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Sınav Oturumu ekle</span>
            </button>
          </div>
        )}

        {activeSubTab === 'A' && (
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <input
                id="assoc_search_input"
                type="text"
                placeholder="Ders adı, seviye veya şube ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            </div>

            {/* Class Dropdown */}
            <div className="relative w-full sm:w-44">
              <select
                value={selectedGradeFilter}
                onChange={(e) => setSelectedGradeFilter(e.target.value)}
                className="w-full pl-3 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer appearance-none"
              >
                <option value="Tüm Sınıflar">Tüm Sınıflar</option>
                <option value="9. Sınıf">9. Sınıf</option>
                <option value="10. Sınıf">10. Sınıf</option>
                <option value="11. Sınıf">11. Sınıf</option>
                <option value="12. Sınıf">12. Sınıf</option>
              </select>
              <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Kaydet Button */}
            <button
              type="button"
              onClick={handleManualSaveConfig}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm transition-all shrink-0 animate-fade-in"
            >
              <Save className="w-4 h-4" />
              <span>Kaydet</span>
            </button>
          </div>
        )}

        {activeSubTab === 'C' && currentPlan && (
          <div className="flex items-center gap-2">
            {/* Kaydet Button */}
            <button
              type="button"
              onClick={handleManualSaveConfig}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm transition-all shrink-0 animate-fade-in"
            >
              <Save className="w-4 h-4" />
              <span>Kaydet</span>
            </button>

            <div className="relative">
              <button
                onClick={() => setIsActionsDropdownOpen(!isActionsDropdownOpen)}
                className="h-10 px-5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer shrink-0"
              >
                <span>İşlemler</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${isActionsDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              {isActionsDropdownOpen && (
              <>
                {/* Overlay backing to close dropdown when clicking outside */}
                <div 
                  className="fixed inset-0 z-40 cursor-default" 
                  onClick={() => setIsActionsDropdownOpen(false)} 
                />
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 py-1.5 animate-fade-in">
                  
                  <button
                    onClick={() => {
                      setIsActionsDropdownOpen(false);
                      setIsAbsentReportModalOpen(true);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 text-xs font-extrabold flex items-center gap-2 cursor-pointer text-slate-700"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                    <span>Sınava Katılmayan Öğrenciler</span>
                  </button>
                  
                  <button
                    onClick={() => {
                      setIsActionsDropdownOpen(false);
                      setIsPdfOptionsModalOpen(true);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 text-xs font-extrabold text-slate-700 flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                    <span>PDF Yazdır</span>
                  </button>

                  <div className="border-t border-slate-100 my-1"></div>

                  <button
                    onClick={() => {
                      setIsActionsDropdownOpen(false);
                      autoScheduleRemainingExams();
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 text-xs font-extrabold text-slate-700 flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Ortak Sınav Planla</span>
                  </button>

                  <div className="border-t border-slate-100 my-1"></div>

                  <button
                    onClick={() => {
                      setIsActionsDropdownOpen(false);
                      if (currentPlan) {
                        setConfirmDialog({
                          isOpen: true,
                          message: "Bu sınav planındaki tüm atanan dersleri temizlemek istediğinize emin misiniz? Sınav tarihleri, oturumlar ve sınıf sütunları silinmeyecektir.",
                          onConfirm: () => handleClearPlan(currentPlan.id)
                        });
                      }
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-rose-50 text-xs font-extrabold text-rose-600 flex items-center gap-2 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    <span>Planı Temizle</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>

      {/* SUB-TAB A: Associated / Joint Courses Setup */}
      {activeSubTab === 'A' && (
        <div id="subtab_content_a" className="bg-white border border-slate-100 rounded-[32px] p-6 md:p-8 shadow-sm space-y-6 animate-fade-in print:hidden">
          {associatedJointExams.length === 0 ? (
            <div className="text-center py-12 text-slate-400 font-medium">
              <Info className="w-12 h-12 mx-auto text-slate-200 mb-3" />
              <p className="text-sm">Aralarında ilişki kurulan ortak veya zorunlu ders bulunamadı.</p>
              <p className="text-xs text-slate-300 mt-1">Lütfen "Ders Sınıf Atama" panelinden derslerin şube ve gruplarını kontrol edin.</p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-100 rounded-2xl">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4 w-[120px]">Sınıf Seviyesi</th>
                    <th className="py-3.5 px-4">Ortak Ders Adı</th>
                    <th className="py-3.5 px-4 w-[110px] text-center">Haftalık Saat</th>
                    <th className="py-3.5 px-4">İlişkili Sınıf Şube ve Grupları</th>
                    <th className="py-3.5 px-4 w-[140px] text-center">Zor Ders mi? (Günde 1 Sınav)</th>
                    <th className="py-3.5 px-4 w-[180px] text-center">Sınava Dahil Edilsin mi?</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700 font-medium">
                  {filteredAssociatedJointExams.map(joint => {
                    const isZor = (difficultCourses[joint.gradeLevel] || []).includes(joint.courseName);
                    const isEx = excludedCourseNames.some(ex => 
                      joint.courseName.toLowerCase() === ex.toLowerCase() || 
                      joint.courseName.toLowerCase().includes(ex.toLowerCase())
                    );
                    
                    return (
                      <tr key={joint.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3.5 px-4">
                          <span className="text-[10px] font-black uppercase text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md">
                            {joint.gradeLevel}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-extrabold text-slate-800 text-sm">
                          {joint.courseName}
                          {joint.isCompulsory && (
                            <span className="ml-2 text-[9px] font-black uppercase text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                              Zorunlu
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center font-bold text-slate-500">
                          {joint.weeklyHours} Saat
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1 max-w-[320px]">
                            {joint.classrooms.map(cls => (
                              <span key={cls} className="text-[10px] font-bold bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-600">
                                {cls}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <button
                            onClick={() => toggleDifficultCourse(joint.gradeLevel, joint.courseName)}
                            className={`mx-auto flex items-center justify-center p-1 rounded-lg transition-colors cursor-pointer ${
                              isZor ? "text-amber-500 hover:bg-amber-50" : "text-slate-300 hover:bg-slate-100"
                            }`}
                            title="Zor ders durumunu değiştir"
                          >
                            {isZor ? (
                              <CheckSquare className="w-5.5 h-5.5" />
                            ) : (
                              <Square className="w-5.5 h-5.5 text-slate-300" />
                            )}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <select
                            value={isEx ? "excluded" : "included"}
                            onChange={() => toggleExcludedCourse(joint.courseName, joint.gradeLevel)}
                            className={`mx-auto px-3 py-1.5 border rounded-xl text-xs font-bold transition-all focus:outline-none cursor-pointer ${
                              isEx
                                ? "bg-rose-50 border-rose-200 text-rose-700"
                                : "bg-emerald-50 border-emerald-200 text-emerald-800"
                            }`}
                          >
                            <option value="included">Sınava Dahil (Aktif)</option>
                            <option value="excluded">Sınav Dışı (Pasif)</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Guidelines Box */}
          <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex items-start gap-3">
            <Info className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="text-xs font-extrabold text-slate-800 block">Bilgilendirme ve Planlama Kuralları</span>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Aralarında ilişki kurulan bu ortak dersler kesinlikle birbirinden ayrılmadan aynı gün ve aynı saatte tek oturumda sınava tabi tutulacaktır. 
                Burada belirlediğiniz <strong>Zor Dersler</strong>, öğrencilerin sınav yükünü hafifletmek adına aynı güne birden fazla gelmeyecek şekilde akıllıca takvimlendirilir.
              </p>
            </div>
          </div>
          
          <div className="flex justify-end items-center gap-4">
            <button
              onClick={() => setActiveSubTab('B')}
              className="h-11 bg-indigo-600 hover:bg-indigo-700 text-white px-6 font-extrabold rounded-xl transition-all flex items-center gap-2 cursor-pointer text-xs uppercase tracking-wider shadow-md"
            >
              <span>Sonraki: Sınav Takvimine Git</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* SUB-TAB B: Schedule & Calendar Planner Form */}
      {activeSubTab === 'B' && (
        <div id="subtab_content_b" className="bg-white border border-slate-100 rounded-[32px] p-6 md:p-8 shadow-sm space-y-6 animate-fade-in print:hidden">
          
          {/* Sınav Günleri ve Ders Saatlerini Belirleme */}
          <div className="bg-slate-50 rounded-3xl p-6 border border-slate-100 space-y-4">
            {computedDates.length === 0 ? (
              <div className="text-center py-10 bg-white border border-slate-200/50 rounded-2xl space-y-3">
                <CalendarIcon className="w-10 h-10 text-slate-300 mx-auto animate-pulse" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-600">Henüz Sınav Seansı Oluşturulmadı</p>
                  <p className="text-[11px] text-slate-400">Sınav tarihlerini ve ders saatlerini tanımlamak için yukarıdaki <strong>"Sınav Oturumu ekle"</strong> butonuna tıklayınız.</p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-6 w-full">
                {sortedUniqueDates.map((dateStr, dIdx) => {
                  const slotsForDate = groupedByDate[dateStr] || [];
                  const isPassed = checkIsPassed(dateStr);
                  
                  // Color selection based on requirements (alternate orange/green, gray for past dates)
                  let themeClasses = "";
                  let badgeClasses = "";
                  let accentText = "";
                  let containerBorder = "";
                  let btnStyle = "";
                  
                  if (isPassed) {
                    themeClasses = "bg-slate-100/80 border-slate-200/80 text-slate-600";
                    badgeClasses = "bg-slate-200 text-slate-600 border border-slate-300/60";
                    accentText = "text-slate-500";
                    containerBorder = "border-l-8 border-slate-400";
                    btnStyle = "bg-slate-200 hover:bg-slate-300 text-slate-700";
                  } else if (dIdx % 2 === 0) {
                    // Orange theme
                    themeClasses = "bg-amber-50/30 border-amber-100 text-amber-950";
                    badgeClasses = "bg-amber-100 text-amber-800 border border-amber-200/60";
                    accentText = "text-amber-700";
                    containerBorder = "border-l-8 border-amber-500";
                    btnStyle = "bg-amber-500 hover:bg-amber-600 text-white";
                  } else {
                    // Green theme
                    themeClasses = "bg-emerald-50/30 border-emerald-100 text-emerald-950";
                    badgeClasses = "bg-emerald-100 text-emerald-800 border border-emerald-200/60";
                    accentText = "text-emerald-700";
                    containerBorder = "border-l-8 border-emerald-500";
                    btnStyle = "bg-emerald-500 hover:bg-emerald-600 text-white";
                  }

                  const sampleDayName = slotsForDate[0]?.dInfo?.dayName || "";

                  return (
                    <div 
                      key={dateStr} 
                      className={`w-full p-6 border rounded-3xl shadow-xs transition-all ${containerBorder} ${themeClasses} space-y-4`}
                    >
                      {/* Unique Date Header (Full Width) */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/50 pb-3">
                        <div className="flex items-center gap-2.5">
                          <CalendarIcon className={`w-5 h-5 ${isPassed ? 'text-slate-500' : dIdx % 2 === 0 ? 'text-amber-500' : 'text-emerald-500'}`} />
                          <div>
                            <h3 className="font-black text-sm md:text-base">
                              {dateStr === "Tarih Seçilmedi" ? "Tarih Belirlenmedi" : formatTurkishDate(dateStr)}
                            </h3>
                            <p className="text-[11px] font-bold text-slate-500">
                              {dateStr !== "Tarih Seçilmedi" && sampleDayName} • {slotsForDate.length} Sınav Oturumu
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {isPassed ? (
                            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-200 text-slate-600 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              Sınav Saati Geçmiş
                            </span>
                          ) : (
                            <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full ${badgeClasses}`}>
                              {dIdx % 2 === 0 ? "Turuncu Oturum" : "Yeşil Oturum"}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Slots under the same date */}
                      <div className={`grid grid-cols-1 ${slotsForDate.length > 1 ? "md:grid-cols-2 gap-8" : "gap-4"} relative`}>
                        {slotsForDate.length > 1 && (
                          <div className={`hidden md:block absolute top-4 bottom-4 left-1/2 w-[4px] -translate-x-1/2 rounded-full ${
                            isPassed ? 'bg-slate-300' : dIdx % 2 === 0 ? 'bg-amber-300/80' : 'bg-emerald-300/80'
                          }`} />
                        )}
                        {slotsForDate.map(({ dInfo, index }) => (
                          <div 
                            key={index} 
                            className="bg-white/70 border border-white/60 p-4 rounded-2xl shadow-xs relative group"
                          >
                            <button
                              type="button"
                              onClick={() => deleteDayAt(index)}
                              className="absolute top-4 right-4 text-slate-400 hover:text-rose-500 p-1.5 rounded-xl hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Bu oturumu sil"
                            >
                              <X className="w-4 h-4" />
                            </button>

                            <div className="flex flex-wrap items-end gap-3.5 pr-8">
                              {/* 1. Oturum */}
                              <div className="flex flex-col gap-1.5 w-[95px] shrink-0">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Oturum</span>
                                <select
                                  value={dInfo.sessionIndex || 1}
                                  onChange={(e) => updateSessionIndexAt(index, parseInt(e.target.value, 10))}
                                  className="px-2.5 py-2 bg-indigo-50 border border-indigo-100 rounded-xl text-xs font-extrabold text-indigo-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer w-full"
                                >
                                  <option value={1}>1. Oturum</option>
                                  <option value={2}>2. Oturum</option>
                                  <option value={3}>3. Oturum</option>
                                </select>
                              </div>

                              {/* 2. Sınav Tarihi */}
                              <div className="flex flex-col gap-1.5 min-w-[130px] flex-1 sm:flex-initial">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Sınav Tarihi</span>
                                <input
                                  type="date"
                                  value={dInfo.dateStr}
                                  onChange={(e) => updateDateAt(index, e.target.value)}
                                  className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer w-full"
                                />
                              </div>

                              {/* 3. Ders Saati */}
                              <div className="flex flex-col gap-1.5 min-w-[125px] flex-1 sm:flex-initial">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Ders Saati</span>
                                <select
                                  value={dInfo.lessonHour || 1}
                                  onChange={(e) => updateLessonHourAt(index, parseInt(e.target.value, 10))}
                                  className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer w-full"
                                >
                                  {[1, 2, 3, 4, 5, 6, 7, 8].map(hour => (
                                    <option key={hour} value={hour}>{hour}. Ders Saati</option>
                                  ))}
                                </select>
                              </div>

                              {/* 4. Telafi Sınav Tarihi */}
                              <div className="flex flex-col gap-1.5 min-w-[130px] flex-1 sm:flex-initial">
                                <span className="text-[10px] font-black text-rose-500 uppercase tracking-wider flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 bg-rose-500 rounded-full"></span>
                                  <span>Telafi Tarihi</span>
                                </span>
                                <input
                                  type="date"
                                  value={dInfo.makeupDateStr || ""}
                                  onChange={(e) => updateMakeupDateAt(index, e.target.value)}
                                  className="px-2.5 py-2 bg-rose-50/20 border border-rose-100 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-rose-400 cursor-pointer w-full"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB C: Exam Schedule Outputs & PDF Reports */}
      {activeSubTab === 'C' && (() => {
        const totalScheduledExamsCount = currentPlan ? currentPlan.slots.reduce((acc: number, slot: any) => acc + (slot.exams?.length || 0), 0) : 0;
        return (
          <div id="subtab_content_c" className="space-y-6 animate-fade-in">
            
            {currentPlan ? (
              <div className="space-y-6">
                {false ? (
                  <div className="bg-white border border-slate-100 rounded-[32px] p-8 md:p-12 text-center space-y-6 shadow-sm">
                    <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto text-indigo-600">
                      <Sparkles className="w-8 h-8 animate-pulse" />
                    </div>
                    <div className="space-y-2 max-w-lg mx-auto">
                      <h3 className="font-extrabold text-slate-800 text-lg">Sınav Takvimi Şablonu Oluşturuldu</h3>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Sınav tarihlerinizi, ders saatlerinizi ve aktif oturumları başarıyla belirlediniz. Şimdi <strong>"Sınav Planla"</strong> butonuna tıklayarak, çakışmasız ve dengeli ders atamalarını yapay zeka algoritmasıyla otomatik gerçekleştirebilirsiniz.
                      </p>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-2xl max-w-md mx-auto text-left border border-slate-100 text-xs text-slate-600 space-y-2">
                      <span className="font-extrabold text-slate-800 block">Şablon Özeti:</span>
                      <div>• Sınav Dönemi: <strong className="text-indigo-600">{currentPlan.term} {currentPlan.examNo}</strong></div>
                      <div>• Sınav Seansı Sayısı: <strong className="text-indigo-600">{currentPlan.slots.length} Seans</strong></div>
                    </div>

                    <div className="flex justify-center gap-3">
                      <button
                        onClick={() => setActiveSubTab('B')}
                        className="h-11 px-5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-xs uppercase cursor-pointer"
                      >
                        Şablonu Düzenle (B Sekmesi)
                      </button>
                      <button
                        onClick={generatePlan}
                        className="h-11 px-8 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-black rounded-xl text-xs uppercase tracking-wider shadow-lg flex items-center gap-2 cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 animate-bounce" />
                        <span>Sınav Planla (Ders Atamalarını Yap)</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>

                    {/* VIEW: Sınav Planı Tablo Görünümü */}
                    {resultSubTab === 'table' && (
                      <div className="space-y-6 animate-fade-in">
                        {/* Beautiful Modern Table */}
                        <div className="bg-white border border-slate-200/80 rounded-[24px] shadow-sm overflow-hidden print:border-none print:shadow-none">
                          <div className="overflow-x-auto max-w-full">
                            <div id="print-kelebek-table" className="p-6 bg-slate-50 min-w-[800px] print:bg-white print:p-0">
                              {/* Printable Header for Table */}
                              <div className="hidden print:flex flex-col items-center text-center border-b-2 border-slate-800 pb-4 mb-6">
                                <span className="text-xl font-black uppercase tracking-tight">{currentPlan.term} {currentPlan.examNo} Ortak Sınav Planı Tablosu</span>
                                <span className="text-xs font-bold text-slate-500 mt-1">Sınıf Seviyelerine Göre Ortak Sınav Dağılımları</span>
                              </div>

                              <div className="bg-white border-2 border-slate-200 rounded-2xl overflow-hidden shadow-xs print:border-slate-400 print:shadow-none">
                                <table className="w-full table-fixed text-left border-collapse border-2 border-slate-200 text-xs">
                                  <thead>
                                    <tr className="bg-slate-50 text-slate-700 font-extrabold border-b-2 border-slate-200 uppercase text-[10px] tracking-wider">
                                      <th className="px-2 py-4 border border-slate-200 w-[110px] text-center leading-tight">Sınav Tarihi</th>
                                      <th className="p-4 border border-slate-200 text-indigo-700 bg-indigo-50/10 text-center">9. sınıf</th>
                                      <th className="p-4 border border-slate-200 text-indigo-700 bg-indigo-50/10 text-center">10. sınıf</th>
                                      <th className="p-4 border border-slate-200 text-indigo-700 bg-indigo-50/10 text-center">11. sınıf</th>
                                      <th className="p-4 border border-slate-200 text-indigo-700 bg-indigo-50/10 text-center">12. sınıf</th>
                                      <th className="p-2 border border-slate-200 w-[70px] text-center print:hidden leading-tight">Katılmayan</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y-2 divide-slate-200">
                                    {currentPlan.slots.map((slot: any, sIdx: number) => {
                                      const getExamsForGrade = (gradeKey: string) => {
                                        return slot.exams.filter((ex: any) => ex.gradeLevel && ex.gradeLevel.includes(gradeKey));
                                      };

                                      const exams9 = getExamsForGrade("9");
                                      const exams10 = getExamsForGrade("10");
                                      const exams11 = getExamsForGrade("11");
                                      const exams12 = getExamsForGrade("12");

                                      const removeExamFromSlot = (slotIndex: number, examId: string) => {
                                        setConfirmDialog({
                                          isOpen: true,
                                          message: "Bu dersin sınav atamasını iptal etmeyi onaylıyor musunuz?",
                                          onConfirm: () => {
                                            const newPlan = JSON.parse(JSON.stringify(currentPlan));
                                            const targetSlot = newPlan.slots[slotIndex];
                                            const examObj = targetSlot.exams.find((x: any) => x.id === examId);
                                            
                                            if (examObj) {
                                              targetSlot.exams = targetSlot.exams.filter((x: any) => x.id !== examId);
                                              
                                              if (!newPlan.unplacedExams) newPlan.unplacedExams = [];
                                              if (!newPlan.unplacedExams.some((ex: any) => ex.id === examId)) {
                                                newPlan.unplacedExams.push(examObj);
                                              }
                                              
                                              setCurrentPlan(newPlan);
                                              const updatedPlans = savedPlans.some(p => p.id === currentPlan.id)
                                                ? savedPlans.map(p => p.id === currentPlan.id ? newPlan : p)
                                                : [newPlan, ...savedPlans];
                                              setSavedPlans(updatedPlans);
                                              localforage.setItem("kelebek_b_exam_plans" + getKeySuffix(selectedTerm, selectedExamNo), updatedPlans);
                                            }
                                          }
                                        });
                                      };

                                      const renderExamsCell = (examsList: any[], slotIndex: number) => {
                                        if (examsList.length === 0) {
                                          return <div className="text-slate-300 italic text-center w-full mt-1.5">+</div>;
                                        }
                                        return (
                                          <div className="space-y-1.5 py-1">
                                            {examsList.map((ex, idx) => (
                                              <div 
                                                key={idx} 
                                                className="group flex items-center justify-between gap-1 font-extrabold text-slate-800 text-[11px] leading-tight bg-slate-50/50 p-1.5 rounded-md border border-transparent hover:border-indigo-200 transition-all"
                                              >
                                                <div className="flex-1 min-w-0 pr-1">
                                                  <div className="truncate">• {ex.courseName}</div>
                                                  <div className="text-[9px] text-indigo-600 font-medium truncate">
                                                    ({ex.classrooms?.join(', ')})
                                                  </div>
                                                </div>
                                                <button
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    removeExamFromSlot(slotIndex, ex.id);
                                                  }}
                                                  className="p-1 hover:bg-rose-100 text-rose-500 rounded transition-all cursor-pointer shrink-0 z-10 flex items-center justify-center"
                                                  title="Sınavı Kaldır"
                                                >
                                                  <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                              </div>
                                            ))}
                                          </div>
                                        );
                                      };

                                      const handleCellClick = (exams: any[], slotIndex: number, gradeKey: string) => {
                                        // If there are exams, we don't necessarily want to toggle the selector immediately if user clicks the whole cell,
                                        // but the user asked for "boş bir hücreye tıklandığında... açılır pencere açın" and "atanmış ise kaldırma özelliği".
                                        // We'll keep the selector opening for now to allow adding MORE exams to the same slot if needed,
                                        // as the removal is handled by the individual buttons now.
                                        setCellExamSelector({ slotIndex, gradeLevel: gradeKey });
                                      };

                                      const formatSessionTime = (label: string) => {
                                        if (!label) return "";
                                        const match = label.match(/\((.*?)\)/);
                                        return match ? match[1] : label.replace(/^[0-9]+\.\s*Oturum\s*/i, '');
                                      };

                                      return (
                                        <tr key={sIdx} className="hover:bg-slate-50/30 transition-colors">
                                          {/* Sınav Tarihi & Saati */}
                                          <td className="px-2 py-4 border border-slate-200 text-center whitespace-nowrap">
                                            <div className="font-bold text-slate-800">{formatTurkishDate(slot.dateStr)}</div>
                                            <div className="text-[10px] text-slate-400 font-medium mb-1">{slot.dayName}</div>
                                            <div className="text-[10px] font-extrabold text-indigo-700 mt-1.5 bg-indigo-50/50 inline-block px-1.5 py-0.5 rounded border border-indigo-100">
                                              {formatSessionTime(slot.sessionLabel || "") || `${slot.sessionIndex}. Sınav`}
                                            </div>
                                          </td>
                                          {/* 9. Sınıf */}
                                          <td 
                                            className={`p-4 border border-slate-200 align-top cursor-pointer transition-colors ${exams9.length > 0 ? "hover:bg-rose-50/50" : "hover:bg-indigo-50/30"}`}
                                            onClick={() => handleCellClick(exams9, sIdx, "9")}
                                          >
                                            {renderExamsCell(exams9, sIdx)}
                                          </td>
                                          {/* 10. Sınıf */}
                                          <td 
                                            className={`p-4 border border-slate-200 align-top cursor-pointer transition-colors ${exams10.length > 0 ? "hover:bg-rose-50/50" : "hover:bg-indigo-50/30"}`}
                                            onClick={() => handleCellClick(exams10, sIdx, "10")}
                                          >
                                            {renderExamsCell(exams10, sIdx)}
                                          </td>
                                          {/* 11. Sınıf */}
                                          <td 
                                            className={`p-4 border border-slate-200 align-top cursor-pointer transition-colors ${exams11.length > 0 ? "hover:bg-rose-50/50" : "hover:bg-indigo-50/30"}`}
                                            onClick={() => handleCellClick(exams11, sIdx, "11")}
                                          >
                                            {renderExamsCell(exams11, sIdx)}
                                          </td>
                                          {/* 12. Sınıf */}
                                          <td 
                                            className={`p-4 border border-slate-200 align-top cursor-pointer transition-colors ${exams12.length > 0 ? "hover:bg-rose-50/50" : "hover:bg-indigo-50/30"}`}
                                            onClick={() => handleCellClick(exams12, sIdx, "12")}
                                          >
                                            {renderExamsCell(exams12, sIdx)}
                                          </td>
                                          {/* Sınava Girmeyen Ekleme */}
                                          <td className="p-4 align-middle text-center print:hidden">
                                            <button
                                              onClick={() => openAbsentModal(slot.dayIndex !== undefined ? slot.dayIndex : sIdx)}
                                              className="h-8 w-8 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl flex items-center justify-center mx-auto shadow-xs transition-all cursor-pointer"
                                              title="Bu seansa girmeyen öğrenci ekle"
                                            >
                                              <UserMinus className="w-4 h-4" />
                                            </button>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* VIEW 1: Grid/Matrix View */}
                    {resultSubTab === 'grid' && (
                      <div className="space-y-6">
                        {/* Drag-and-drop side-drawer for unplaced exams */}
                        {currentPlan.unplacedExams && currentPlan.unplacedExams.length > 0 && (
                          <div className="bg-rose-50 border border-rose-200 rounded-[24px] p-5 space-y-3">
                            <div className="flex items-center gap-2">
                              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                              <div>
                                <span className="text-xs font-extrabold text-rose-800 block uppercase">Yerleştirilemeyen / Kılavuz Dışı Kalan Dersler ({currentPlan.unplacedExams.length})</span>
                                <p className="text-[10px] text-rose-500 leading-relaxed">Sınav yoğunluğundan dolayı otomatik dağıtılamayan dersler aşağıdadır. Bunları takvimdeki boş seanslara sürükleyerek yerleştirebilirsiniz:</p>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2 pt-1">
                              {currentPlan.unplacedExams.map((ex: JointExam) => (
                                <div
                                  key={ex.id}
                                  draggable
                                  onDragStart={() => {
                                    setDraggedExamId(ex.id);
                                    setDraggedSource({ type: "unplaced" });
                                  }}
                                  className="bg-white border border-rose-200 hover:border-indigo-400 p-2.5 rounded-xl shadow-xs text-xs font-bold cursor-grab active:cursor-grabbing flex items-center gap-2 transition-all"
                                >
                                  <div className="w-2 h-2 rounded-full bg-rose-500"></div>
                                  <span>{ex.gradeLevel} - {ex.courseName} ({ex.classrooms.length} Şube)</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div id="print-kelebek-schedule" className="bg-white border border-slate-100 rounded-[32px] p-6 md:p-8 shadow-sm space-y-6">
                          {/* Printable Header */}
                          <div className="hidden print:flex flex-col items-center text-center border-b-2 border-slate-800 pb-4 mb-4">
                            <span className="text-xl font-black uppercase tracking-tight">{currentPlan.term} {currentPlan.examNo} Sınav Takvimi</span>
                            <span className="text-xs font-bold text-slate-500 mt-1">Sınav Ortak Planı Matris Dağılımı</span>
                          </div>

                          <div className="flex flex-col gap-6">
                            {currentPlan.days.map((dayLabel, dayIdx) => {
                              const parts = dayLabel.split(" ");
                              const dateStr = parts[0];
                              const dayName = parts[1] || "";
                              
                              const daySlots = currentPlan.slots.filter(s => s.dateStr === dateStr);

                              return (
                                <div key={dayIdx} className="border border-slate-100 rounded-2xl p-5 bg-slate-50/50 print:bg-white print:p-0 print:border-none print:shadow-none break-inside-avoid">
                                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-4 print:border-slate-800 print:mb-2">
                                    <div className="flex items-center gap-2">
                                      <CalendarIcon className="w-4.5 h-4.5 text-indigo-600 print:hidden" />
                                      <h3 className="font-black text-slate-800 text-sm md:text-base">{formatTurkishDate(dateStr)} - {dayName}</h3>
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-400 print:hidden">
                                      {daySlots.length} Oturum Aktif
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:grid-cols-2 print:gap-4">
                                    {daySlots.map((slot, sIdx) => {
                                      const isCompatible = draggedExamId ? isCompatibleWithSlot(draggedExamId, slot, draggedSource) : false;

                                      return (
                                        <div
                                          key={sIdx}
                                          onDragOver={(e) => e.preventDefault()}
                                          onDrop={() => {
                                            if (draggedExamId && draggedSource) {
                                              handleExamDrop(draggedExamId, draggedSource, slot.dateStr!, slot.sessionIndex);
                                            }
                                          }}
                                          className={`border rounded-xl p-4 transition-all ${
                                            draggedExamId 
                                              ? isCompatible 
                                                ? "bg-indigo-50 border-indigo-300 ring-2 ring-indigo-500/20" 
                                                : "bg-slate-100/50 border-dashed border-slate-200 opacity-40"
                                              : "bg-white border-slate-200/60"
                                          } print:border-slate-400 print:shadow-none`}
                                        >
                                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-50 pb-2 mb-3 print:border-slate-300">
                                            <span className="text-[10px] font-black uppercase text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded print:border print:border-slate-800 print:bg-white print:text-black">
                                              {slot.sessionLabel || `${slot.sessionIndex + 1}. Sınav Saati`}
                                            </span>
                                            {slot.makeupDateStr && (
                                              <span className="text-[9px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-100 print:bg-white print:text-black print:border-black">
                                                Telafi: {formatTurkishDate(slot.makeupDateStr)}
                                              </span>
                                            )}
                                          </div>

                                          {slot.exams.length === 0 ? (
                                            <span className="text-xs text-slate-400 italic block py-4 text-center print:text-slate-500">
                                              Bu oturum boş (Sürükleyip ders bırakabilirsiniz)
                                            </span>
                                          ) : (
                                            <div className="space-y-3.5">
                                              {slot.exams.map((ex) => (
                                                <div
                                                  key={ex.id}
                                                  draggable
                                                  onDragStart={() => {
                                                    setDraggedExamId(ex.id);
                                                    setDraggedSource({ type: "slot", dateStr: slot.dateStr, sessionIndex: slot.sessionIndex });
                                                  }}
                                                  className="group relative border-l-4 border-indigo-500 pl-3 py-1 bg-slate-50/50 rounded-r-lg cursor-grab active:cursor-grabbing hover:bg-indigo-50/30 transition-all print:border-l-2 print:border-black print:bg-white"
                                                >
                                                  {/* Delete button (returns to unplaced) */}
                                                  <button
                                                    onClick={() => moveExamToUnplaced(ex.id, slot.dateStr!, slot.sessionIndex)}
                                                    className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-500 rounded-md hover:bg-rose-50 transition-all cursor-pointer print:hidden"
                                                    title="Sınavı Kaldır"
                                                  >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                  </button>

                                                  <div className="flex items-baseline justify-between gap-2 flex-wrap pr-4">
                                                    <span className="font-extrabold text-slate-800 text-xs md:text-sm">
                                                      {ex.gradeLevel} - {ex.courseName}
                                                    </span>
                                                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider print:text-slate-800">
                                                      {ex.schedule}
                                                    </span>
                                                  </div>
                                                  <div className="flex flex-wrap gap-1 mt-1.5">
                                                    {ex.classrooms.map(cls => (
                                                      <span key={cls} className="text-[9px] font-bold bg-white text-slate-600 px-1.5 py-0.5 rounded border border-slate-200/50 print:bg-white print:border-slate-400 print:text-black">
                                                        {cls}
                                                      </span>
                                                    ))}
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* VIEW 2: Classroom Specific Agenda */}
                    {resultSubTab === 'classroom' && (
                      <div className="bg-white border border-slate-100 rounded-[32px] p-6 md:p-8 shadow-sm space-y-6">
                        
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-50 pb-4 print:hidden">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-slate-400 uppercase">Sınıf Seçimi:</span>
                            <div className="relative">
                              <select
                                value={selectedClassroomFilter}
                                onChange={(e) => setSelectedClassroomFilter(e.target.value)}
                                className="pl-3 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-extrabold text-slate-700 appearance-none focus:outline-none"
                              >
                                {allClassrooms.map(cls => (
                                  <option key={cls} value={cls}>{cls}</option>
                                ))}
                              </select>
                            </div>
                          </div>
                          <p className="text-xs text-slate-500">Seçili sınıfa ait tüm günlerin sınav programını listeler.</p>
                        </div>

                        {/* Printable classroom schedules */}
                        <div id="print-kelebek-classroom-agenda" className="space-y-8">
                          {allClassrooms
                            .filter(cls => !selectedClassroomFilter || cls === selectedClassroomFilter)
                            .map(cls => {
                              return (
                                <div key={cls} className="border border-slate-100 rounded-2xl p-6 bg-slate-50/30 print:border-slate-800 print:bg-white print:p-0 print:border-none print:shadow-none break-after-page">
                                  
                                  {/* Printable title */}
                                  <div className="border-b border-slate-100 pb-3 mb-4 print:border-b-2 print:border-slate-800 flex justify-between items-center">
                                    <span className="font-extrabold text-base text-slate-800 flex items-center gap-2 print:text-lg">
                                      <GraduationCap className="w-5 h-5 text-indigo-500 print:hidden" />
                                      {cls} Sınav Giriş Programı
                                    </span>
                                    <span className="text-xs font-black text-slate-400 uppercase tracking-wider print:text-slate-800">
                                      {currentPlan.term} • {currentPlan.examNo}
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:grid-cols-2 print:gap-4">
                                    {currentPlan.days.map((dayLabel, dayIdx) => {
                                      const parts = dayLabel.split(" ");
                                      const dateStr = parts[0];
                                      const dayName = parts[1] || "";
                                      
                                      const daySlots = currentPlan.slots.filter(s => s.dateStr === dateStr);
                                      
                                      return (
                                        <div key={dayIdx} className="bg-white border border-slate-200/60 rounded-xl p-4 shadow-xs print:border-slate-400 print:shadow-none">
                                          <h4 className="font-extrabold text-xs text-slate-700 border-b border-slate-50 pb-1.5 mb-2.5 print:border-slate-400 print:text-black">
                                            {formatTurkishDate(dateStr)} - {dayName}
                                          </h4>

                                          <div className="space-y-3">
                                            {daySlots.map((slot, sIdx) => {
                                              const examForClass = slot.exams.find(ex => ex.classrooms.includes(cls));
                                              
                                              return (
                                                <div key={sIdx} className="flex justify-between items-baseline gap-4 py-1 text-xs">
                                                  <span className="font-bold text-slate-400 uppercase text-[10px] print:text-slate-800 shrink-0">
                                                    {slot.sessionLabel || `${sIdx + 1}. Sınav`}:
                                                  </span>
                                                  {examForClass ? (
                                                    <div className="flex flex-col items-end">
                                                      <span className="font-extrabold text-slate-800 text-right print:text-black">
                                                        {examForClass.courseName}
                                                      </span>
                                                      {slot.makeupDateStr && (
                                                        <span className="text-[9px] font-bold text-rose-500 bg-rose-50/50 border border-rose-100/50 px-1.5 py-0.5 rounded mt-0.5">
                                                          Telafi: {formatTurkishDate(slot.makeupDateStr)}
                                                        </span>
                                                      )}
                                                    </div>
                                                  ) : (
                                                    <span className="text-slate-400 italic text-right print:text-slate-500">
                                                      Boş (Sınav Yok)
                                                    </span>
                                                  )}
                                                </div>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    )}

                    {/* VIEW 3: Sınava Katılmayan Öğrenciler Raporu - Modal ile Gösterilecektir */}
                    {false && (
                      <div className="bg-white border border-slate-100 rounded-[32px] p-6 md:p-8 shadow-sm space-y-6">
                        <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
                            <span className="font-extrabold text-slate-800 text-sm">Sınava Katılmayanlar</span>
                          </div>
                          
                          {/* RED ACTIONS DROPDOWN BUTTON ("İşlemler") */}
                          <div className="relative">
                            <button
                              onClick={() => setIsAbsentActionsDropdownOpen(!isAbsentActionsDropdownOpen)}
                              className="h-9 px-4 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                            >
                              <span>İşlemler</span>
                              <ChevronDown className={`w-4 h-4 transition-transform ${isAbsentActionsDropdownOpen ? 'rotate-180' : ''}`} />
                            </button>
                            {isAbsentActionsDropdownOpen && (
                              <>
                                {/* Overlay backing to close dropdown when clicking outside */}
                                <div 
                                  className="fixed inset-0 z-40 cursor-default" 
                                  onClick={() => setIsAbsentActionsDropdownOpen(false)} 
                                />
                                <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 py-1.5 animate-fade-in">
                                  <button
                                    onClick={() => {
                                      setIsAbsentActionsDropdownOpen(false);
                                      exportAbsentStudentsPdf();
                                    }}
                                    className="w-full text-left px-4 py-2 hover:bg-slate-50 text-xs font-extrabold text-slate-700 flex items-center gap-2 cursor-pointer"
                                  >
                                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                                    <span>Listeyi Yazdır</span>
                                  </button>

                                  <button
                                    onClick={() => {
                                      setIsAbsentActionsDropdownOpen(false);
                                      setIsBulkWhatsAppModalOpen(true);
                                    }}
                                    className="w-full text-left px-4 py-2 hover:bg-slate-50 text-xs font-extrabold text-slate-700 flex items-center gap-2 cursor-pointer"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5 text-emerald-500" />
                                    <span>Toplu Mesaj Gönder</span>
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        </div>

                        {(() => {
                          const allAbsentsWithMeta = computedDates.flatMap((d, dIdx) => {
                            if (!d.absentStudents || d.absentStudents.length === 0) return [];
                            return d.absentStudents.map(student => {
                              let finalMissedExam = student.missedExam;
                              // Dynamically compute if missing or just to ensure latest data
                              if (student.missedExamOverride) {
                                finalMissedExam = student.missedExamOverride;
                              } else if (currentPlan && currentPlan.slots && currentPlan.slots[dIdx]) {
                                const slot = currentPlan.slots[dIdx];
                                const slotExams = slot.exams || [];
                                const studentClassNorm = student.classroom ? getNormalizedBaseClassroom(student.classroom) : "";
                                
                                // Try to find the exact exam that matches the previously saved missedExam base name
                                let targetExam = slotExams.find(ex => student.missedExam && student.missedExam.startsWith(ex.courseName));
                                
                                if (!targetExam) {
                                  targetExam = slotExams.find(ex => 
                                    ex.classrooms && ex.classrooms.some(clsLabel => getNormalizedBaseClassroom(clsLabel) === studentClassNorm)
                                  );
                                }
                                
                                if (!targetExam && slotExams.length > 0) {
                                  targetExam = slotExams[0];
                                }
                                
                                if (targetExam) {
                                  const teacherName = getTeacherForStudent(student.classroom, targetExam.courseName, courses);
                                  finalMissedExam = `${targetExam.courseName} (${teacherName})`;
                                }
                              }

                              return {
                                ...student,
                                missedExam: finalMissedExam || "Ortak Sınav",
                                dayIndex: dIdx,
                                dateStr: d.dateStr,
                                dayName: d.dayName,
                                sessionLabel: d.sessionIndex ? `${d.sessionIndex}. Oturum` : "Oturum Belirtilmedi",
                                lessonHour: d.lessonHour,
                                makeupDateStr: d.makeupDateStr,
                                makeupDayName: d.makeupDayName
                              };
                            });
                          });

                          if (allAbsentsWithMeta.length === 0) {
                            return (
                              <div className="text-center py-10 space-y-3">
                                <CheckSquare className="w-12 h-12 text-emerald-500 mx-auto animate-pulse" />
                                <div className="space-y-1">
                                  <p className="text-sm font-bold text-slate-700">Tebrikler, Eksiksiz Katılım!</p>
                                  <p className="text-xs text-slate-500">Sınava girmeyen hiçbir öğrenci kaydı bulunamadı.</p>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div id="print-kelebek-absents" className="space-y-6">
                              <div className="overflow-x-auto rounded-2xl border border-slate-100">
                                <table className="w-full text-left border-collapse text-xs">
                                  <thead>
                                    <tr className="bg-slate-50 text-slate-600 font-black border-b border-slate-100">
                                      <th className="p-3 w-10 text-center" title="Telafi Sınavına Girecek">
                                        <CheckSquare className="w-4 h-4 mx-auto text-slate-400" />
                                      </th>
                                      <th className="p-3">Sınav Tarihi / Oturum</th>
                                      <th className="p-3">Öğrenci Sınıf / No</th>
                                      <th className="p-3">Öğrenci Adı Soyadı</th>
                                      <th className="p-3">Asıl Sınav Saati</th>
                                      <th className="p-3 text-rose-600">Girmediği Ortak Sınav</th>
                                      <th className="p-3 text-rose-600">Telafi Sınav Tarihi</th>
                                      <th className="p-3 text-center print:hidden">İşlem</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {allAbsentsWithMeta.map((item, idx) => (
                                      <tr key={idx} className={`hover:bg-slate-50/50 transition-colors ${item.canTakeMakeup ? "bg-indigo-50/20" : ""}`}>
                                        <td className="p-3 text-center">
                                          <div className="print:hidden">
                                            <input 
                                              type="checkbox" 
                                              checked={!!item.canTakeMakeup}
                                              onChange={() => toggleAbsentStudentMakeup(item.dayIndex, item.id)}
                                              className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                                              title="Telafi Sınavına Girecek"
                                            />
                                          </div>
                                          <div className="hidden print:flex items-center justify-center">
                                            {item.canTakeMakeup ? (
                                              <CheckSquare className="w-4 h-4 text-indigo-600" />
                                            ) : (
                                              <div className="w-4 h-4 border-2 border-slate-300 rounded"></div>
                                            )}
                                          </div>
                                        </td>
                                        <td className="p-3 font-extrabold text-slate-700">
                                          <div>{formatTurkishDate(item.dateStr)}</div>
                                          <div className="text-[10px] text-indigo-600 font-bold">{item.dayName} • {item.sessionLabel}</div>
                                        </td>
                                        <td className="p-3 font-bold text-slate-600">
                                          <span className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded mr-1.5 text-[10px]">{item.classroom}</span>
                                          <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[10px]">No: {item.studentNumber}</span>
                                        </td>
                                        <td className="p-3 font-extrabold text-slate-800">
                                          {item.name} {item.surname}
                                        </td>
                                        <td className="p-3 font-medium text-slate-500">
                                          {item.lessonHour}. Ders Saati
                                        </td>
                                        <td className="p-3 font-bold text-rose-600">
                                          {item.missedExam || <span className="text-slate-400 italic">Belirtilmedi</span>}
                                        </td>
                                        <td className="p-3">
                                          {item.makeupDateStr ? (
                                            <div className="text-rose-600 font-extrabold">
                                              <div>{formatTurkishDate(item.makeupDateStr)}</div>
                                              <div className="text-[10px] text-rose-500 font-bold">{item.makeupDayName} ({item.lessonHour}. Ders Saati)</div>
                                            </div>
                                          ) : (
                                            <span className="text-slate-400 italic">Belirlenmedi</span>
                                          )}
                                        </td>
                                        <td className="p-3 print:hidden">
                                          <div className="flex items-center justify-center gap-1">
                                            <button
                                              onClick={() => {
                                                const newText = window.prompt("Öğretmen bilgisini / Sınav adını düzenle:", item.missedExam || "");
                                                if (newText !== null && newText.trim() !== "") {
                                                  updateAbsentStudentMissedExam(item.dayIndex, item.id, newText.trim());
                                                }
                                              }}
                                              className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg transition-colors cursor-pointer"
                                              title="Sınav/Öğretmen Bilgisini Düzenle"
                                            >
                                              <Edit2 className="w-3.5 h-3.5 mx-auto" />
                                            </button>
                                            <button
                                              onClick={() => {
                                                const teacherNameMatch = item.missedExam ? item.missedExam.match(/\(([^)]+)\)$/) : null;
                                                const teacherName = teacherNameMatch ? teacherNameMatch[1] : "Öğretmen";
                                                const link = generateWhatsAppLink(teacherName, [item]);
                                                window.open(link, '_blank');
                                              }}
                                              className="p-1.5 hover:bg-[#25D366]/10 text-[#25D366] rounded-lg transition-colors cursor-pointer"
                                              title="Öğretmene WhatsApp ile Bildir"
                                            >
                                              <MessageCircle className="w-3.5 h-3.5 mx-auto" />
                                            </button>
                                            <button
                                              onClick={() => {
                                                setConfirmDialog({
                                                  isOpen: true,
                                                  message: "Bu öğrenciyi devamsızlık listesinden kaldırmak istediğinize emin misiniz?",
                                                  onConfirm: () => removeAbsentStudentFromSlot(item.dayIndex, item.id)
                                                });
                                              }}
                                              className="p-1.5 hover:bg-rose-50 text-rose-600 rounded-lg transition-colors cursor-pointer"
                                              title="Listeden Kaldır"
                                            >
                                              <Trash2 className="w-3.5 h-3.5 mx-auto" />
                                            </button>
                                          </div>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="bg-white border border-slate-100 rounded-[32px] p-12 shadow-sm text-center space-y-4">
                <BookOpen className="w-16 h-16 mx-auto text-indigo-100 animate-bounce" />
                <div className="space-y-1.5">
                  <h3 className="font-extrabold text-slate-800 text-lg">Sınav Planı Hazırlanmadı</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                    Şu anda görüntülenecek aktif bir sınav takvimi bulunmuyor. Lütfen Sınav Takvimi sekmesinden parametrelerinizi belirleyerek sınav planınızı oluşturun.
                  </p>
                </div>
                <button
                  onClick={() => setActiveSubTab('B')}
                  className="h-10 bg-indigo-600 hover:bg-indigo-700 text-white px-6 font-extrabold rounded-xl transition-all inline-flex items-center gap-2 cursor-pointer text-xs uppercase shadow-md"
                >
                  <span>Sınav Takvimine Git</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
  
          </div>
        );
      })()}

      {/* Sınava Katılmayan Öğrenci Ekleme Çılır Penceresi (Modal) */}
      {isAbsentModalOpen && selectedDayIndex !== null && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[100] animate-fade-in print:hidden">
          <div className="bg-white rounded-[32px] border border-slate-100 shadow-2xl p-6 md:p-8 max-w-lg w-full mx-4 max-h-[90vh] flex flex-col relative animate-scale-up">
            {/* Close Button */}
            <button
              onClick={() => setIsAbsentModalOpen(false)}
              className="absolute top-5 right-5 p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-700 rounded-full transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="mb-5 space-y-1">
              <div className="flex items-center gap-2 text-rose-600">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="font-black text-slate-800 text-base">Sınava Girmeyen Öğrenci Ekle</h3>
              </div>
              {computedDates[selectedDayIndex] && (
                <p className="text-xs text-slate-500 font-medium">
                  {formatTurkishDate(computedDates[selectedDayIndex].dateStr)} • {computedDates[selectedDayIndex].sessionIndex}. Oturum ({computedDates[selectedDayIndex].lessonHour}. Ders)
                </p>
              )}
            </div>

            {/* Content Container (Scrollable) */}
            <div className="flex-1 overflow-y-auto space-y-5 pr-1 scrollbar-thin">
              {/* Show currently added students for this slot */}
              {computedDates[selectedDayIndex] && computedDates[selectedDayIndex].absentStudents && computedDates[selectedDayIndex].absentStudents.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-black text-rose-600 uppercase tracking-wider block">Bu Oturuma Eklenen Öğrenciler ({computedDates[selectedDayIndex].absentStudents.length})</span>
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                        <tr>
                          <th className="p-2 w-[80px]">Sınıf/No</th>
                          <th className="p-2">Ad Soyad</th>
                          <th className="p-2">Girmediği Ders</th>
                          <th className="p-2 text-center w-[50px]">İşlem</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {computedDates[selectedDayIndex].absentStudents.map((absStudent) => (
                          <tr key={absStudent.id} className="hover:bg-slate-50">
                            <td className="p-2 font-medium">
                              <div className="flex items-center gap-1">
                                <span className="bg-indigo-50 text-indigo-700 px-1 py-0.5 rounded text-[9px]">{absStudent.classroom}</span>
                                <span className="text-[10px]">No:{absStudent.studentNumber}</span>
                              </div>
                            </td>
                            <td className="p-2 font-bold text-slate-800">{absStudent.name} {absStudent.surname}</td>
                            <td className="p-2 text-rose-600 font-medium text-[10px] leading-tight">{absStudent.missedExam || "Ortak Sınav"}</td>
                            <td className="p-2 text-center">
                              <button 
                                onClick={() => removeAbsentStudentFromSlot(selectedDayIndex, absStudent.id)}
                                className="p-1 hover:bg-rose-100 text-rose-500 rounded transition-colors" 
                                title="Listeden Çıkar"
                              >
                                <Trash2 className="w-3.5 h-3.5 mx-auto" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Student Search bar */}
              <div className="space-y-1.5 border-t border-slate-100 pt-3">
                <label className="text-[11px] font-black uppercase text-slate-400 tracking-wider">Öğrenci Arama (Ad Soyad / Okul No)</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={absentStudentSearchQuery}
                    onChange={(e) => {
                      setAbsentStudentSearchQuery(e.target.value);
                      setSelectedStudentForAbsent(null); // Clear selected student when query changes
                    }}
                    placeholder="Öğrenci adı, soyadı veya okul numarası yazın..."
                    className="w-full h-10 pl-9 pr-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 focus:border-indigo-500 rounded-xl text-xs font-medium transition-all focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  />
                </div>
              </div>

              {/* Searched students list */}
              {absentStudentSearchQuery.trim() !== "" && (
                <div className="space-y-2">
                  <span className="text-[10px] font-black text-indigo-600 uppercase tracking-wider block">Arama Sonuçları ({searchedStudentsForAbsent.length})</span>
                  {searchedStudentsForAbsent.length > 0 ? (
                    <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden max-h-48 overflow-y-auto scrollbar-thin">
                      {searchedStudentsForAbsent.map((student) => {
                        const isSelected = selectedStudentForAbsent?.id === student.id;
                        return (
                          <button
                            key={student.id}
                            onClick={() => setSelectedStudentForAbsent(student)}
                            className={`w-full p-3 text-left flex items-center justify-between transition-colors cursor-pointer text-xs ${
                              isSelected ? "bg-indigo-50 text-indigo-900 font-extrabold" : "bg-white hover:bg-slate-50 text-slate-700"
                            }`}
                          >
                            <div className="space-y-0.5">
                              <span className="font-extrabold block">{student.name}</span>
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                                <span className="bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-bold">{student.classroom}</span>
                                <span>No: {student.id}</span>
                              </div>
                            </div>
                            {isSelected && (
                              <Check className="w-4 h-4 text-indigo-600 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 italic text-center py-4">Öğrenci bulunamadı.</p>
                  )}
                </div>
              )}

              {/* Show Selected Student Confirmation Details */}
              {selectedStudentForAbsent && (() => {
                let computedMissedExam = "Ortak Sınav";
                if (currentPlan && currentPlan.slots && currentPlan.slots[selectedDayIndex]) {
                  const slot = currentPlan.slots[selectedDayIndex];
                  const slotExams = slot.exams || [];
                  const studentClassNorm = selectedStudentForAbsent.classroom ? getNormalizedBaseClassroom(selectedStudentForAbsent.classroom) : "";
                  
                  let targetExam = selectedMissedExam ? slotExams.find(ex => ex.courseName === selectedMissedExam) : undefined;
                  
                  if (!targetExam) {
                    targetExam = slotExams.find(ex => 
                      ex.classrooms && ex.classrooms.some(clsLabel => getNormalizedBaseClassroom(clsLabel) === studentClassNorm)
                    );
                  }
                  
                  if (!targetExam && slotExams.length > 0) {
                    targetExam = slotExams[0];
                  }
                  
                  if (targetExam) {
                    const teacherName = getTeacherForStudent(selectedStudentForAbsent.classroom, targetExam.courseName, courses);
                    computedMissedExam = `${targetExam.courseName} (${teacherName})`;
                  }
                }
                
                return (
                  <div className="space-y-3">
                    <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4 flex items-start gap-3">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="text-xs space-y-1">
                        <span className="font-extrabold text-emerald-900">Seçilen Öğrenci Onayı:</span>
                        <p className="text-slate-600 font-medium">
                          {selectedStudentForAbsent.name} (Sınıf: {selectedStudentForAbsent.classroom}, No: {selectedStudentForAbsent.id})
                        </p>
                      </div>
                    </div>
                    <div className="bg-rose-50/50 border border-rose-100 rounded-2xl p-3.5 text-xs text-rose-700 font-bold flex items-center gap-2">
                      <div className="w-2 h-2 bg-rose-500 rounded-full animate-pulse shrink-0"></div>
                      <span>Girmediği Ortak Sınav: {computedMissedExam}</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Action buttons footer */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                onClick={() => setIsAbsentModalOpen(false)}
                className="h-10 px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                disabled={!selectedStudentForAbsent}
                onClick={() => {
                  if (selectedStudentForAbsent && selectedDayIndex !== null) {
                    addAbsentStudentToSlot(selectedDayIndex, selectedStudentForAbsent, selectedMissedExam);
                    setIsAbsentModalOpen(false);
                  }
                }}
                className={`h-10 px-5 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer ${
                  selectedStudentForAbsent
                    ? "bg-rose-600 hover:bg-rose-700 shadow-sm"
                    : "bg-slate-200 text-slate-400 cursor-not-allowed"
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Listeye Ekle</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toplu WhatsApp Mesajı Modal */}
      {isBulkWhatsAppModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[100] animate-fade-in print:hidden">
          <div className="bg-white rounded-[32px] border border-slate-100 shadow-2xl p-6 md:p-8 max-w-lg w-full mx-4 max-h-[90vh] flex flex-col relative animate-scale-up">
            <button
              onClick={() => setIsBulkWhatsAppModalOpen(false)}
              className="absolute top-5 right-5 p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-700 rounded-full transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="mb-5 space-y-1">
              <div className="flex items-center gap-2 text-[#25D366]">
                <MessageCircle className="w-5 h-5" />
                <h3 className="font-black text-slate-800 text-base">Toplu WhatsApp Bildirimi</h3>
              </div>
              <p className="text-xs text-slate-500 font-medium">Öğretmenlere devamsızlık bilgisini WhatsApp üzerinden iletin.</p>
            </div>
            
            <div className="overflow-y-auto flex-1 min-h-0 pr-2 space-y-3 custom-scrollbar">
              {(() => {
                const allAbsentsWithMeta = computedDates.flatMap((d, dIdx) => {
                  if (!d.absentStudents) return [];
                  return d.absentStudents.map(student => {
                    let finalMissedExam = student.missedExam;
                    if (student.missedExamOverride) {
                      finalMissedExam = student.missedExamOverride;
                    } else if (currentPlan && currentPlan.slots && currentPlan.slots[dIdx]) {
                      const slot = currentPlan.slots[dIdx];
                      const slotExams = slot.exams || [];
                      const studentClassNorm = student.classroom ? getNormalizedBaseClassroom(student.classroom) : "";
                      let targetExam = slotExams.find(ex => student.missedExam && student.missedExam.startsWith(ex.courseName));
                      if (!targetExam) {
                        targetExam = slotExams.find(ex => ex.classrooms && ex.classrooms.some(clsLabel => getNormalizedBaseClassroom(clsLabel) === studentClassNorm));
                      }
                      if (!targetExam && slotExams.length > 0) {
                        targetExam = slotExams[0];
                      }
                      if (targetExam) {
                        const tName = getTeacherForStudent(student.classroom, targetExam.courseName, courses);
                        finalMissedExam = `${targetExam.courseName} (${tName})`;
                      }
                    }
                    return { ...student, missedExam: finalMissedExam || "Ortak Sınav" };
                  });
                });

                const teacherMap = new Map<string, any[]>();
                allAbsentsWithMeta.forEach(student => {
                  const teacherNameMatch = student.missedExam ? student.missedExam.match(/\(([^)]+)\)$/) : null;
                  const teacherName = teacherNameMatch ? teacherNameMatch[1] : "Öğretmen";
                  if (!teacherMap.has(teacherName)) teacherMap.set(teacherName, []);
                  teacherMap.get(teacherName)!.push(student);
                });

                if (teacherMap.size === 0) {
                  return (
                    <div className="text-center py-10 space-y-3">
                      <CheckSquare className="w-10 h-10 text-slate-300 mx-auto" />
                      <p className="text-sm font-bold text-slate-500">Bildirilecek öğrenci bulunmuyor.</p>
                    </div>
                  );
                }

                return Array.from(teacherMap.entries()).map(([tName, students], idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="space-y-0.5">
                      <div className="font-bold text-slate-700 text-sm">{tName}</div>
                      <div className="text-[10px] text-slate-500 font-medium">{students.length} Öğrenci</div>
                    </div>
                    <button
                      onClick={() => {
                        const link = generateWhatsAppLink(tName, students);
                        window.open(link, '_blank');
                      }}
                      className="px-3 py-1.5 bg-[#25D366] hover:bg-[#1DA851] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      <span>Gönder</span>
                    </button>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Cell Exam Selector Modal */}
      {cellExamSelector !== null && currentPlan && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[24px] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-indigo-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-800">{cellExamSelector.gradeLevel}. Sınıf Sınav Seçimi</h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {formatTurkishDate(currentPlan.slots[cellExamSelector.slotIndex]?.dateStr)} • {currentPlan.slots[cellExamSelector.slotIndex]?.dayName} • {currentPlan.slots[cellExamSelector.slotIndex]?.sessionLabel || `${currentPlan.slots[cellExamSelector.slotIndex]?.sessionIndex}. Oturum`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCellExamSelector(null)}
                className="w-8 h-8 flex items-center justify-center rounded-xl bg-white text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors shadow-sm cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="p-5 overflow-y-auto flex-1 bg-slate-50">
              <div className="space-y-3">
                {(() => {
                  const slot = currentPlan.slots[cellExamSelector.slotIndex];
                  const existingExamsInSlot = slot.exams || [];
                  const gradeKey = cellExamSelector.gradeLevel;
                  
                  const unplacedForGrade = (currentPlan.unplacedExams || []).filter((ex: any) => ex.gradeLevel && ex.gradeLevel.includes(gradeKey));
                  const placedInThisSlotForGrade = existingExamsInSlot.filter((ex: any) => ex.gradeLevel && ex.gradeLevel.includes(gradeKey));
                  
                  // Combine placed exams in this slot with unplaced exams
                  const gradeExams = [...placedInThisSlotForGrade, ...unplacedForGrade];
                  
                  if (gradeExams.length === 0) {
                    return <div className="text-center py-8 text-slate-400 text-sm font-medium">Bu sınıf seviyesine ait planlanmamış ortak sınav bulunmuyor.</div>;
                  }

                  return gradeExams.map((exam, idx) => {
                    const isAlreadySelected = existingExamsInSlot.some((ex: any) => ex.id === exam.id);
                    
                    let conflictReason = "";
                    let hasConflict = false;
                    
                    if (!isAlreadySelected) {
                      const conflictingExam = existingExamsInSlot.find((ex: any) => 
                        ex.id !== exam.id && doExamsConflict(ex, exam)
                      );
                      
                      if (conflictingExam) {
                        hasConflict = true;
                        conflictReason = `Bu oturumda aynı şube/grubun (${conflictingExam.courseName}) sınavı var.`;
                      }
                    }

                    return (
                      <div 
                        key={exam.id || idx}
                        className={`p-4 rounded-xl border flex items-center justify-between transition-all ${
                          isAlreadySelected 
                            ? "bg-indigo-50 border-indigo-200" 
                            : hasConflict 
                              ? "bg-white border-rose-200 opacity-60" 
                              : "bg-white border-slate-200 hover:border-indigo-300"
                        }`}
                      >
                        <div>
                          <div className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                            {exam.courseName}
                            {hasConflict && <span className="text-[9px] bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded font-bold">Çakışma</span>}
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium mt-1">
                            Katılımcı Sınıflar: {exam.classrooms?.join(', ')}
                          </div>
                          {hasConflict && (
                            <div className="text-[10px] text-rose-600 font-bold mt-1">
                              {conflictReason}
                            </div>
                          )}
                        </div>
                        
                        <button
                          disabled={!isAlreadySelected && hasConflict}
                          onClick={() => {
                            const executeAction = () => {
                              const newPlan = JSON.parse(JSON.stringify(currentPlan));
                              const targetSlot = newPlan.slots[cellExamSelector.slotIndex];
                              
                              if (isAlreadySelected) {
                                targetSlot.exams = targetSlot.exams.filter((ex: any) => ex.id !== exam.id);
                                if (!newPlan.unplacedExams) newPlan.unplacedExams = [];
                                if (!newPlan.unplacedExams.some((ex: any) => ex.id === exam.id)) {
                                  newPlan.unplacedExams.push(exam);
                                }
                              } else {
                                targetSlot.exams.push(exam);
                                newPlan.unplacedExams = (newPlan.unplacedExams || []).filter((ex: any) => ex.id !== exam.id);
                              }
                              
                              setCurrentPlan(newPlan);
                              const updatedPlans = savedPlans.some(p => p.id === currentPlan.id)
                                ? savedPlans.map(p => p.id === currentPlan.id ? newPlan : p)
                                : [newPlan, ...savedPlans];
                              setSavedPlans(updatedPlans);
                              localforage.setItem("kelebek_b_exam_plans" + getKeySuffix(selectedTerm, selectedExamNo), updatedPlans);
                            };

                            if (isAlreadySelected) {
                              setConfirmDialog({
                                isOpen: true,
                                message: "Atamayı iptal etmeyi onaylıyor musunuz?",
                                onConfirm: executeAction
                              });
                            } else {
                              executeAction();
                            }
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            isAlreadySelected
                              ? "bg-rose-100 text-rose-700 hover:bg-rose-200"
                              : hasConflict
                                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                                : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm"
                          }`}
                        >
                          {isAlreadySelected ? "Kaldır" : "Ekle"}
                        </button>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation Dialog */}
      {confirmDialog && confirmDialog.isOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-100 flex items-center gap-3 bg-rose-50/50">
              <div className="w-10 h-10 bg-rose-100 text-rose-600 rounded-xl flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-sm">Onay Gerekli</h3>
              </div>
            </div>
            <div className="p-5">
              <p className="text-slate-600 text-sm font-medium">{confirmDialog.message}</p>
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                İptal
              </button>
              <button
                onClick={() => {
                  confirmDialog.onConfirm();
                  setConfirmDialog(null);
                }}
                className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-sm transition-colors cursor-pointer"
              >
                Evet, Onaylıyorum
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sınava Katılmayan Öğrenciler Raporu Açılır Penceresi (Modal) */}
      {isAbsentReportModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[100] animate-fade-in print:hidden">
          <div className="bg-white rounded-[32px] border border-slate-100 shadow-2xl p-6 md:p-8 max-w-6xl w-full mx-4 max-h-[90vh] flex flex-col relative animate-scale-up">
            {/* Close Button */}
            <button
              onClick={() => setIsAbsentReportModalOpen(false)}
              className="absolute top-5 right-5 p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-700 rounded-full transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="mb-6 border-b border-slate-100 pb-4 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-6 h-6 text-rose-500 shrink-0 animate-pulse" />
                <div>
                  <h3 className="font-black text-slate-800 text-lg">Sınava Katılmayan Öğrenciler Raporu</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Sınav döneminde ortak sınavlara girmeyen ve mazeretli/katılmayan olarak işaretlenen tüm öğrencilerin listesi</p>
                </div>
              </div>
              
              {/* Actions & WhatsApp buttons */}
              <div className="flex items-center gap-3">
                <button
                  onClick={exportAbsentStudentsPdf}
                  className="h-9 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-500" />
                  <span>Listeyi Yazdır (PDF)</span>
                </button>

                <button
                  onClick={() => setIsBulkWhatsAppModalOpen(true)}
                  className="h-9 px-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Toplu Mesaj Gönder</span>
                </button>
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto pr-1">
              {(() => {
                const allAbsentsWithMeta = computedDates.flatMap((d, dIdx) => {
                  if (!d.absentStudents || d.absentStudents.length === 0) return [];
                  return d.absentStudents.map(student => {
                    let finalMissedExam = student.missedExam;
                    if (student.missedExamOverride) {
                      finalMissedExam = student.missedExamOverride;
                    } else if (currentPlan && currentPlan.slots && currentPlan.slots[dIdx]) {
                      const slot = currentPlan.slots[dIdx];
                      const slotExams = slot.exams || [];
                      const studentClassNorm = student.classroom ? getNormalizedBaseClassroom(student.classroom) : "";
                      
                      let targetExam = slotExams.find(ex => student.missedExam && student.missedExam.startsWith(ex.courseName));
                      if (!targetExam) {
                        targetExam = slotExams.find(ex => 
                          ex.classrooms && ex.classrooms.some(clsLabel => getNormalizedBaseClassroom(clsLabel) === studentClassNorm)
                        );
                      }
                      if (!targetExam && slotExams.length > 0) {
                        targetExam = slotExams[0];
                      }
                      if (targetExam) {
                        const teacherName = getTeacherForStudent(student.classroom, targetExam.courseName, courses);
                        finalMissedExam = `${targetExam.courseName} (${teacherName})`;
                      }
                    }

                    return {
                      ...student,
                      missedExam: finalMissedExam || "Ortak Sınav",
                      dayIndex: dIdx,
                      dateStr: d.dateStr,
                      dayName: d.dayName,
                      sessionLabel: d.sessionIndex ? `${d.sessionIndex}. Oturum` : "Oturum Belirtilmedi",
                      lessonHour: d.lessonHour,
                      makeupDateStr: d.makeupDateStr,
                      makeupDayName: d.makeupDayName
                    };
                  });
                });

                if (allAbsentsWithMeta.length === 0) {
                  return (
                    <div className="text-center py-16 space-y-3">
                      <CheckSquare className="w-16 h-16 text-emerald-500 mx-auto animate-bounce" />
                      <div className="space-y-1">
                        <p className="text-base font-bold text-slate-700">Tebrikler, Eksiksiz Katılım!</p>
                        <p className="text-xs text-slate-500">Sınava girmeyen hiçbir öğrenci kaydı bulunamadı.</p>
                      </div>
                    </div>
                  );
                }

                return (
                  <div id="print-kelebek-absents" className="space-y-6">
                    <div className="overflow-x-auto rounded-2xl border border-slate-100">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 text-slate-600 font-black border-b border-slate-100">
                            <th className="p-3 w-10 text-center" title="Telafi Sınavına Girecek">
                              <CheckSquare className="w-4 h-4 mx-auto text-slate-400" />
                            </th>
                            <th className="p-3">Sınav Tarihi / Oturum</th>
                            <th className="p-3">Öğrenci Sınıf / No</th>
                            <th className="p-3">Öğrenci Adı Soyadı</th>
                            <th className="p-3">Asıl Sınav Saati</th>
                            <th className="p-3 text-rose-600">Girmediği Ortak Sınav</th>
                            <th className="p-3 text-rose-600">Telafi Sınav Tarihi</th>
                            <th className="p-3 text-center print:hidden">İşlem</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {allAbsentsWithMeta.map((item, idx) => (
                            <tr key={idx} className={`hover:bg-slate-50/50 transition-colors ${item.canTakeMakeup ? "bg-indigo-50/20" : ""}`}>
                              <td className="p-3 text-center">
                                <div className="print:hidden">
                                  <input 
                                    type="checkbox" 
                                    checked={!!item.canTakeMakeup}
                                    onChange={() => toggleAbsentStudentMakeup(item.dayIndex, item.id)}
                                    className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                                    title="Telafi Sınavına Girecek"
                                  />
                                </div>
                                <div className="hidden print:flex items-center justify-center">
                                  {item.canTakeMakeup ? (
                                    <CheckSquare className="w-4 h-4 text-indigo-600" />
                                  ) : (
                                    <div className="w-4 h-4 border-2 border-slate-300 rounded"></div>
                                  )}
                                </div>
                              </td>
                              <td className="p-3 font-extrabold text-slate-700">
                                <div>{formatTurkishDate(item.dateStr)}</div>
                                <div className="text-[10px] text-indigo-600 font-bold">{item.dayName} • {item.sessionLabel}</div>
                              </td>
                              <td className="p-3 font-bold text-slate-600">
                                <span className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded mr-1.5 text-[10px]">{item.classroom}</span>
                                <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[10px]">No: {item.studentNumber}</span>
                              </td>
                              <td className="p-3 font-extrabold text-slate-800">
                                {item.name} {item.surname}
                              </td>
                              <td className="p-3 font-medium text-slate-500">
                                {item.lessonHour}. Ders Saati
                              </td>
                              <td className="p-3 font-bold text-rose-600">
                                {item.missedExam || <span className="text-slate-400 italic">Belirtilmedi</span>}
                              </td>
                              <td className="p-3">
                                {item.makeupDateStr ? (
                                  <div className="text-rose-600 font-extrabold">
                                    <div>{formatTurkishDate(item.makeupDateStr)}</div>
                                    <div className="text-[10px] text-rose-500 font-bold">{item.makeupDayName} ({item.lessonHour}. Ders Saati)</div>
                                  </div>
                                ) : (
                                  <span className="text-slate-400 italic">Belirlenmedi</span>
                                )}
                              </td>
                              <td className="p-3 print:hidden">
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    onClick={() => {
                                      const newText = window.prompt("Öğretmen bilgisini / Sınav adını düzenle:", item.missedExam || "");
                                      if (newText !== null && newText.trim() !== "") {
                                        updateAbsentStudentMissedExam(item.dayIndex, item.id, newText.trim());
                                      }
                                    }}
                                    className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg transition-colors cursor-pointer"
                                    title="Sınav/Öğretmen Bilgisini Düzenle"
                                  >
                                    <Edit2 className="w-3.5 h-3.5 mx-auto" />
                                  </button>
                                  <button
                                    onClick={() => {
                                      const teacherNameMatch = item.missedExam ? item.missedExam.match(/\(([^)]+)\)$/) : null;
                                      const teacherName = teacherNameMatch ? teacherNameMatch[1] : "Öğretmen";
                                      const link = generateWhatsAppLink(teacherName, [item]);
                                      window.open(link, '_blank');
                                    }}
                                    className="p-1.5 hover:bg-[#25D366]/10 text-[#25D366] rounded-lg transition-colors cursor-pointer"
                                    title="Öğretmene WhatsApp ile Bildir"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5 mx-auto" />
                                  </button>
                                  <button
                                    onClick={() => {
                                      setConfirmDialog({
                                        isOpen: true,
                                        message: "Bu öğrenciyi devamsızlık listesinden kaldırmak istediğinize emin misiniz?",
                                        onConfirm: () => removeAbsentStudentFromSlot(item.dayIndex, item.id)
                                      });
                                    }}
                                    className="p-1.5 hover:bg-rose-50 text-rose-600 rounded-lg transition-colors cursor-pointer"
                                    title="Listeden Kaldır"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 mx-auto" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Footer with Save/Close button */}
            <div className="mt-6 border-t border-slate-100 pt-4 flex justify-end">
              <button
                onClick={() => setIsAbsentReportModalOpen(false)}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider"
              >
                <Save className="w-4 h-4" />
                <span>Değişiklikleri Kaydet ve Kapat</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PDF Yazdır Seçenekleri Açılır Penceresi (Modal) */}
      {isPdfOptionsModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[100] animate-fade-in print:hidden">
          <div className="bg-white rounded-[32px] border border-slate-100 shadow-2xl p-6 md:p-8 max-w-lg w-full mx-4 relative animate-scale-up">
            {/* Close Button */}
            <button
              onClick={() => setIsPdfOptionsModalOpen(false)}
              className="absolute top-5 right-5 p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-700 rounded-full transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="mb-5 space-y-2">
              <div className="flex items-center gap-2 text-indigo-600">
                <Printer className="w-6 h-6 shrink-0" />
                <h3 className="font-black text-slate-800 text-lg">Sınav Planı PDF Yazdır</h3>
              </div>
              <p className="text-xs text-slate-400 font-medium">
                Oluşturulan ortak sınav planını yüksek kalitede, yatay (landscape) sayfa düzeninde A4 PDF belgesi olarak indirebilir ve yazdırabilirsiniz.
              </p>
            </div>

            {/* Stats/Preview block */}
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 mb-6 space-y-3">
              <span className="text-[10px] font-black text-indigo-600 uppercase tracking-wider block">Belge Detayları</span>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-white p-2.5 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 block">Dönem</span>
                  <span className="font-extrabold text-slate-700">{currentPlan?.term || selectedTerm}</span>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 block">Sınav</span>
                  <span className="font-extrabold text-slate-700">{currentPlan?.examNo || selectedExamNo}</span>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 block">Oturum Sayısı</span>
                  <span className="font-extrabold text-slate-700">{currentPlan?.slots?.length || 0} Seans</span>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 block">Kağıt Boyutu / Düzen</span>
                  <span className="font-extrabold text-slate-700">A4 / Yatay</span>
                </div>
              </div>
            </div>

            {/* Footer buttons */}
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setIsPdfOptionsModalOpen(false)}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs rounded-xl transition-all cursor-pointer uppercase tracking-wider"
              >
                İptal
              </button>
              <button
                onClick={() => {
                  exportExamPlanPdf();
                  setIsPdfOptionsModalOpen(false);
                }}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider"
              >
                <Printer className="w-4 h-4" />
                <span>PDF Olarak İndir</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print-only CSS rules to override layout styling nicely */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #print-kelebek-schedule, #print-kelebek-schedule *,
          #print-kelebek-classroom-agenda, #print-kelebek-classroom-agenda *,
          #print-kelebek-absents, #print-kelebek-absents *,
          #print-kelebek-table, #print-kelebek-table * {
            visibility: visible;
          }
          #print-kelebek-schedule,
          #print-kelebek-classroom-agenda,
          #print-kelebek-absents,
          #print-kelebek-table {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            padding: 0 !important;
            margin: 0 !important;
            box-shadow: none !important;
          }
          .break-after-page {
            page-break-after: always;
          }
          .break-inside-avoid {
            page-break-inside: avoid;
          }
        }
      `}</style>
    </div>
  );
}
