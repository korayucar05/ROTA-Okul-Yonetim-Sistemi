import React, { useState, useMemo, useEffect } from "react";
import { Plus, X, Calendar as CalendarIcon, Clock, Users, BookOpen, GraduationCap, ChevronDown, Check, Save, Edit3, Trash2, Upload, FileText, CheckCircle2, AlertCircle, AlertTriangle, Printer, Download, Settings2, Eye, RefreshCw, Sparkles, DoorOpen, Calendar } from "lucide-react";
import localforage from "localforage";
import KelebekSeatingPlanSubview from "./KelebekSeatingPlanSubview";

interface KelebekSystemAModuleProps {
  students: any[];
  courses: any[];
}

export default function KelebekSystemAModule({ students, courses }: KelebekSystemAModuleProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [examSessions, setExamSessions] = useState<any[]>([]);

  // Form State
  const [term, setTerm] = useState("");
  const [examNo, setExamNo] = useState("");
  const [examDate, setExamDate] = useState("");
  const [lessonHour, setLessonHour] = useState("");
  const [gradeLevel, setGradeLevel] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedBranches, setSelectedBranches] = useState<string[]>([]);
  
  const [examList, setExamList] = useState<any[]>([]); // Sınavların listesi
  const [editingSession, setEditingSession] = useState<any>(null);
  const [editingExamList, setEditingExamList] = useState<any[]>([]);

  // Delete Confirm State
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    type: 'session' | 'exam' | 'editExam';
    idToDelete: string | null;
    message: string;
  }>({
    isOpen: false,
    type: 'session',
    idToDelete: null,
    message: ''
  });

  useEffect(() => {
    localforage.getItem("kelebek_exam_sessions").then((saved: any) => {
      if (saved && Array.isArray(saved)) {
        setExamSessions(saved);
      }
    });
  }, []);

  const [selectedTerm, setSelectedTerm] = useState<string>("1. Dönem");
  const [selectedExamNo, setSelectedExamNo] = useState<string>("1. Yazılı");

  const [bPlan, setBPlan] = useState<any | null>(null);
  const [selectedBSlot, setSelectedBSlot] = useState<any | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const [uploadedQuestions, setUploadedQuestions] = useState<{[key: string]: {fileName: string, uploadedAt: string}}>({});
  const [uploadModalState, setUploadModalState] = useState<{
    isOpen: boolean;
    examKey: string | null;
    examData: any | null;
  }>({
    isOpen: false,
    examKey: null,
    examData: null
  });
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    const loadUploadedQuestions = async () => {
      const suffix = "_" + selectedTerm.replace(/\s+/g, '_') + "_" + selectedExamNo.replace(/\s+/g, '_');
      try {
        const saved = await localforage.getItem("kelebek_a_uploaded_questions" + suffix);
        if (saved) {
          setUploadedQuestions(saved as any);
        } else {
          setUploadedQuestions({});
        }
      } catch (err) {
        console.error("Error loading uploaded questions:", err);
        setUploadedQuestions({});
      }
    };
    loadUploadedQuestions();
  }, [selectedTerm, selectedExamNo]);

  const handleSaveQuestions = async (examKey: string, fileName: string) => {
    const suffix = "_" + selectedTerm.replace(/\s+/g, '_') + "_" + selectedExamNo.replace(/\s+/g, '_');
    const updated = {
      ...uploadedQuestions,
      [examKey]: {
        fileName,
        uploadedAt: new Date().toLocaleString("tr-TR")
      }
    };
    setUploadedQuestions(updated);
    try {
      await localforage.setItem("kelebek_a_uploaded_questions" + suffix, updated);
    } catch (err) {
      console.error("Error saving uploaded questions:", err);
    }
  };

  const handleClearQuestions = async (examKey: string) => {
    const suffix = "_" + selectedTerm.replace(/\s+/g, '_') + "_" + selectedExamNo.replace(/\s+/g, '_');
    const updated = { ...uploadedQuestions };
    delete updated[examKey];
    setUploadedQuestions(updated);
    try {
      await localforage.setItem("kelebek_a_uploaded_questions" + suffix, updated);
    } catch (err) {
      console.error("Error clearing questions:", err);
    }
  };

  const [activeView, setActiveView] = useState<'sorular' | 'yerlesim' | 'planlar'>('sorular');
  const [planlarViewMode, setPlanlarViewMode] = useState<'salon' | 'sinif'>('salon');
  const [isCriteriaModalOpen, setIsCriteriaModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [previewRoomName, setPreviewRoomName] = useState("");
  const [generatedSeating, setGeneratedSeating] = useState<any | null>(null);
  const [slotPlanStatuses, setSlotPlanStatuses] = useState<Record<string, { hasPlan: boolean; generatedAt?: string; roomsCount?: number; seatedCount?: number }>>({});

  useEffect(() => {
    const loadAllSlotStatuses = async () => {
      if (!bPlan?.slots) return;
      const statuses: typeof slotPlanStatuses = {};
      for (const slot of bPlan.slots) {
        const suffix = "_" + selectedTerm.replace(/\s+/g, '_') + "_" + selectedExamNo.replace(/\s+/g, '_') + "_slot_" + slot.sessionIndex;
        try {
          const saved: any = await localforage.getItem("kelebek_seating_config" + suffix);
          if (saved && saved.generatedSeating) {
            statuses[slot.id || slot.sessionIndex] = {
              hasPlan: true,
              generatedAt: saved.generatedSeating.generatedAt || "",
              roomsCount: saved.generatedSeating.rooms?.length || 0,
              seatedCount: saved.generatedSeating.rooms?.reduce((acc: number, r: any) => {
                const count = r.desks.flatMap((d: any) => [d.left, d.right]).filter(Boolean).length;
                return acc + count;
              }, 0) || 0
            };
          } else {
            statuses[slot.id || slot.sessionIndex] = { hasPlan: false };
          }
        } catch (e) {
          statuses[slot.id || slot.sessionIndex] = { hasPlan: false };
        }
      }
      setSlotPlanStatuses(statuses);
    };
    loadAllSlotStatuses();
  }, [bPlan, selectedTerm, selectedExamNo, generatedSeating]);

  // Seating Configuration States
  const [sittingPattern, setSittingPattern] = useState<'tekli' | 'ciftli'>('tekli');
  const [genderRuleActive, setGenderRuleActive] = useState<boolean>(true);
  const [manualPlacementActive, setManualPlacementActive] = useState<boolean>(false);
  const [crossSittingActive, setCrossSittingActive] = useState<boolean>(false);
  const [backupSalons, setBackupSalons] = useState<{ id: string; name: string; capacity: number; isActive: boolean }[]>([]);
  const [inactiveDefaultSalons, setInactiveDefaultSalons] = useState<string[]>([]); // Default salons that have been deselected
  const [activeExtraSalons, setActiveExtraSalons] = useState<string[]>([]); // Other school classrooms selected as extra
  const [manualStudentAssignments, setManualStudentAssignments] = useState<{[studentId: string]: string}>({}); // studentId -> salon name
  const [customRoomCapacities, setCustomRoomCapacities] = useState<{[roomName: string]: number}>({}); // roomName -> custom desks count

  // Current Generated Placement
  const [newBackupName, setNewBackupName] = useState("");
  const [newBackupCapacity, setNewBackupCapacity] = useState(30);
  const [manualSearchQuery, setManualSearchQuery] = useState("");
  const [selectedRoomToView, setSelectedRoomToView] = useState<string>("");

  const handlePrint = () => {
    window.print();
  };

  const formatOturumLabel = (slot: any) => {
    if (!slot) return "";
    const dateParts = slot.dateStr ? slot.dateStr.split('-') : [];
    let formattedDate = slot.dateStr;
    if (dateParts.length === 3) {
      formattedDate = `${dateParts[2]}.${dateParts[1]}.${dateParts[0]}`;
    }
    return `${formattedDate} (${slot.dayName || ""}) • ${slot.sessionIndex}. Oturum`;
  };

  const getStudentGender = (student: any) => {
    if (student.gender) return student.gender;
    if (student.cinsiyet) return student.cinsiyet;
    // Stable hash fallback for student name or id
    const val = (student.name || "") + (student.id || "");
    let hash = 0;
    for (let i = 0; i < val.length; i++) {
      hash = val.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash) % 2 === 0 ? "Kız" : "Erkek";
  };

  const allSchoolClassrooms = useMemo(() => {
    const unique = Array.from(new Set(students.map((s) => s.classroom).filter(Boolean)));
    return unique.sort();
  }, [students]);

  const [classCapacities, setClassCapacities] = useState<{[roomName: string]: number}>({});

  useEffect(() => {
    const fetchClassroomCapacities = async () => {
      const capacities: {[roomName: string]: number} = {};
      for (const cls of allSchoolClassrooms) {
        try {
          const data: any = await localforage.getItem(`seating_plan_${cls}`);
          if (data && data.activeDesks && Array.isArray(data.activeDesks)) {
            capacities[cls] = data.activeDesks.filter(Boolean).length;
          } else {
            capacities[cls] = 28; // default 28 active desks
          }
        } catch (err) {
          capacities[cls] = 28;
        }
      }
      setClassCapacities(capacities);
    };
    if (allSchoolClassrooms.length > 0) {
      fetchClassroomCapacities();
    }
  }, [allSchoolClassrooms]);

  const defaultSalons = useMemo(() => {
    if (!selectedBSlot?.exams) return [];
    const rooms = new Set<string>();
    selectedBSlot.exams.forEach((exam: any) => {
      if (exam.classrooms && Array.isArray(exam.classrooms)) {
        exam.classrooms.forEach((cls: string) => {
          rooms.add(cls);
        });
      }
    });
    return Array.from(rooms).sort();
  }, [selectedBSlot]);

  const extraSchoolClassrooms = useMemo(() => {
    const defaultsClean = new Set(defaultSalons.map(s => s.replace(/[\s\-\/]/g, "").toUpperCase()));
    return allSchoolClassrooms.filter(cls => {
      const cleanCls = cls.replace(/[\s\-\/]/g, "").toUpperCase();
      return !defaultsClean.has(cleanCls);
    });
  }, [allSchoolClassrooms, defaultSalons]);

  const isAllExamsUploaded = useMemo(() => {
    if (!selectedBSlot?.exams || selectedBSlot.exams.length === 0) return false;
    return selectedBSlot.exams.every((exam: any) => {
      const examKey = `${selectedBSlot.dateStr}_${selectedBSlot.sessionIndex}_${exam.gradeLevel}_${exam.courseName}`;
      return !!uploadedQuestions[examKey];
    });
  }, [selectedBSlot, uploadedQuestions]);

  const examStudents = useMemo(() => {
    if (!selectedBSlot?.exams || !students || students.length === 0) return [];
    
    const matched: any[] = [];
    selectedBSlot.exams.forEach((exam: any) => {
      const examClasses = exam.classrooms || [];
      const list = students.filter(s => 
        examClasses.some((c: string) => {
          const sClass = (s.classroom || "").replace(/[\s\-\/]/g, "").toUpperCase();
          const eClass = c.replace(/[\s\-\/]/g, "").toUpperCase();
          return sClass === eClass;
        })
      );
      list.forEach(s => {
        if (!matched.some(m => m.id === s.id)) {
          matched.push({
            ...s,
            examCourse: exam.courseName,
            examGrade: exam.gradeLevel
          });
        }
      });
    });
    return matched;
  }, [selectedBSlot, students]);

  const studentCountsByBranch = useMemo(() => {
    const counts: { [branch: string]: { total: number; examCourse: string; examGrade: string } } = {};
    examStudents.forEach(s => {
      const branch = s.classroom || "Belirtilmemiş";
      if (!counts[branch]) {
        counts[branch] = {
          total: 0,
          examCourse: s.examCourse,
          examGrade: s.examGrade
        };
      }
      counts[branch].total += 1;
    });
    return Object.entries(counts).map(([branch, info]) => ({
      branch,
      ...info
    })).sort((a, b) => a.branch.localeCompare(b.branch));
  }, [examStudents]);

  const activeRoomsList = useMemo(() => {
    const list: { name: string; type: 'default' | 'extra' | 'backup'; baseDesks: number; capacity: number }[] = [];
    
    defaultSalons.forEach(room => {
      if (!inactiveDefaultSalons.includes(room)) {
        const desks = customRoomCapacities[room] !== undefined 
          ? customRoomCapacities[room] 
          : (classCapacities[room] !== undefined ? classCapacities[room] : 28);
        const cap = sittingPattern === 'tekli' ? desks : desks * 2;
        list.push({
          name: room,
          type: 'default',
          baseDesks: desks,
          capacity: cap
        });
      }
    });

    activeExtraSalons.forEach(room => {
      const desks = customRoomCapacities[room] !== undefined 
        ? customRoomCapacities[room] 
        : (classCapacities[room] !== undefined ? classCapacities[room] : 28);
      const cap = sittingPattern === 'tekli' ? desks : desks * 2;
      list.push({
        name: room,
        type: 'extra',
        baseDesks: desks,
        capacity: cap
      });
    });

    backupSalons.forEach(room => {
      if (room.isActive) {
        const desks = customRoomCapacities[room.name] !== undefined 
          ? customRoomCapacities[room.name] 
          : Math.ceil(room.capacity / (sittingPattern === 'tekli' ? 1 : 2));
        const cap = sittingPattern === 'tekli' ? desks : desks * 2;
        list.push({
          name: room.name,
          type: 'backup',
          baseDesks: desks,
          capacity: cap
        });
      }
    });

    return list;
  }, [defaultSalons, inactiveDefaultSalons, activeExtraSalons, backupSalons, customRoomCapacities, sittingPattern, classCapacities]);

  const totalRoomsCapacity = useMemo(() => {
    return activeRoomsList.reduce((acc, r) => acc + r.capacity, 0);
  }, [activeRoomsList]);

  useEffect(() => {
    const loadSeatingConfig = async () => {
      if (!selectedBSlot) {
        setGeneratedSeating(null);
        return;
      }
      const suffix = "_" + selectedTerm.replace(/\s+/g, '_') + "_" + selectedExamNo.replace(/\s+/g, '_') + "_slot_" + selectedBSlot.sessionIndex;
      try {
        const saved = await localforage.getItem("kelebek_seating_config" + suffix);
        if (saved) {
          const parsed = saved as any;
          setSittingPattern(parsed.sittingPattern || 'tekli');
          setGenderRuleActive(parsed.genderRuleActive !== false);
          setManualPlacementActive(!!parsed.manualPlacementActive);
          setCrossSittingActive(!!parsed.crossSittingActive);
          setBackupSalons(parsed.backupSalons || []);
          setInactiveDefaultSalons(parsed.inactiveDefaultSalons || []);
          setActiveExtraSalons(parsed.activeExtraSalons || []);
          setManualStudentAssignments(parsed.manualStudentAssignments || {});
          setCustomRoomCapacities(parsed.customRoomCapacities || {});
          setGeneratedSeating(parsed.generatedSeating || null);
        } else {
          setSittingPattern('tekli');
          setGenderRuleActive(true);
          setManualPlacementActive(false);
          setCrossSittingActive(false);
          setBackupSalons([]);
          setInactiveDefaultSalons([]);
          setActiveExtraSalons([]);
          setManualStudentAssignments({});
          setCustomRoomCapacities({});
          setGeneratedSeating(null);
        }
      } catch (err) {
        console.error("Error loading seating config:", err);
      }
    };
    loadSeatingConfig();
  }, [selectedBSlot, selectedTerm, selectedExamNo]);

  const saveSeatingConfig = async (updatedFields: any) => {
    if (!selectedBSlot) return;
    const suffix = "_" + selectedTerm.replace(/\s+/g, '_') + "_" + selectedExamNo.replace(/\s+/g, '_') + "_slot_" + selectedBSlot.sessionIndex;
    
    const currentConfig = {
      sittingPattern,
      genderRuleActive,
      manualPlacementActive,
      crossSittingActive,
      backupSalons,
      inactiveDefaultSalons,
      activeExtraSalons,
      manualStudentAssignments,
      customRoomCapacities,
      generatedSeating,
      ...updatedFields
    };

    try {
      await localforage.setItem("kelebek_seating_config" + suffix, currentConfig);
    } catch (err) {
      console.error("Error saving seating config:", err);
    }
  };

  const handleGenerateSeating = () => {
    if (activeRoomsList.length === 0) {
      alert("Lütfen en az bir aktif sınav salonu seçin!");
      return;
    }
    if (examStudents.length === 0) {
      alert("Bu oturumda sınava girecek öğrenci bulunmuyor.");
      return;
    }

    const manualAssignedSet = new Set<string>();
    const manualAssignmentsByRoom: {[roomName: string]: any[]} = {};
    
    if (manualPlacementActive) {
      Object.entries(manualStudentAssignments).forEach(([stdId, roomName]) => {
        const rName = roomName as string;
        const rawStudent = examStudents.find(s => s.id === stdId) || students.find(s => s.id === stdId);
        if (rawStudent) {
          const matchExam = selectedBSlot?.exams?.find((ex: any) => {
            const sClass = (rawStudent.classroom || "").replace(/[\s\-\/]/g, "").toUpperCase();
            return ex.classrooms?.some((c: string) => c.replace(/[\s\-\/]/g, "").toUpperCase() === sClass);
          });

          const student = {
            ...rawStudent,
            examCourse: rawStudent.examCourse || (matchExam ? matchExam.courseName : "Ortak Sınav"),
            examGrade: rawStudent.examGrade || (matchExam ? matchExam.gradeLevel : (rawStudent.classroom ? `${rawStudent.classroom.replace(/\D/g, "")}. Sınıf` : ""))
          };

          manualAssignedSet.add(stdId);
          if (!manualAssignmentsByRoom[rName]) {
            manualAssignmentsByRoom[rName] = [];
          }
          manualAssignmentsByRoom[rName].push(student);
        }
      });
    }

    const autoStudents = examStudents.filter(s => !manualAssignedSet.has(s.id));
    
    // Mix student branches to avoid side-by-side same-class placement
    const studentsByBranch: {[branch: string]: any[]} = {};
    autoStudents.forEach(s => {
      const b = s.classroom || "Other";
      if (!studentsByBranch[b]) studentsByBranch[b] = [];
      studentsByBranch[b].push(s);
    });

    const mixedAutoStudents: any[] = [];
    const branches = Object.keys(studentsByBranch);
    let hasMore = true;
    let idx = 0;
    while (hasMore) {
      hasMore = false;
      branches.forEach(b => {
        if (idx < studentsByBranch[b].length) {
          mixedAutoStudents.push(studentsByBranch[b][idx]);
          hasMore = true;
        }
      });
      idx++;
    }

    const roomsStructure: {[roomName: string]: {
      name: string;
      desks: any[];
    }} = {};

    activeRoomsList.forEach(room => {
      const desksCount = room.baseDesks;
      const cols = 4; // Use 4 columns as the visual grid default
      
      const tempDesks: any[] = [];
      for (let i = 0; i < desksCount; i++) {
        tempDesks.push({
          id: i,
          r: Math.floor(i / cols),
          c: i % cols,
          left: null,
          right: null
        });
      }

      // Sort by snake order (down even columns, up odd columns)
      tempDesks.sort((a, b) => {
        if (a.c !== b.c) return a.c - b.c;
        if (a.c % 2 === 0) return a.r - b.r;
        return b.r - a.r;
      });

      // Assign sequential numbers and sort back to visual order
      const desks = tempDesks.map((desk, idx) => {
        let seatNumLeft, seatNumRight;
        if (sittingPattern === 'tekli') {
          seatNumLeft = idx + 1;
          seatNumRight = null;
        } else {
          seatNumLeft = idx * 2 + 1;
          seatNumRight = idx * 2 + 2;
        }
        return { ...desk, seq: idx, seatNumLeft, seatNumRight };
      }).sort((a, b) => a.id - b.id);

      roomsStructure[room.name] = {
        name: room.name,
        desks
      };
    });

    // Sort desks by seq for sequential snake placement
    Object.keys(roomsStructure).forEach(roomName => {
      roomsStructure[roomName].desks.sort((a, b) => a.seq - b.seq);
    });

    // Place manual first
    Object.entries(manualAssignmentsByRoom).forEach(([roomName, stds]) => {
      const room = roomsStructure[roomName];
      if (!room) return;
      
      stds.forEach(student => {
        let seated = false;
        for (let d = 0; d < room.desks.length; d++) {
          const desk = room.desks[d];
          if (!desk.left) {
            desk.left = student;
            seated = true;
            break;
          } else if (sittingPattern === 'ciftli' && !desk.right) {
            if (genderRuleActive) {
              const leftGender = getStudentGender(desk.left);
              const studentGender = getStudentGender(student);
              if (leftGender === studentGender) {
                desk.right = student;
                seated = true;
                break;
              }
            } else {
              desk.right = student;
              seated = true;
              break;
            }
          }
        }
        if (!seated) {
          for (let d = 0; d < room.desks.length; d++) {
            const desk = room.desks[d];
            if (!desk.left) {
              desk.left = student;
              seated = true;
              break;
            } else if (sittingPattern === 'ciftli' && !desk.right) {
              desk.right = student;
              seated = true;
              break;
            }
          }
        }
      });
    });

    // Place auto students
    const unseatedStudents: any[] = [];

    mixedAutoStudents.forEach(student => {
      let seated = false;
      const studentGender = getStudentGender(student);

      for (const roomName of Object.keys(roomsStructure)) {
        const room = roomsStructure[roomName];
        
        for (let d = 0; d < room.desks.length; d++) {
          const desk = room.desks[d];
          
          if (!desk.left) {
            desk.left = student;
            seated = true;
            break;
          } else if (sittingPattern === 'ciftli' && !desk.right) {
            const sameExam = desk.left && (desk.left.examCourse === student.examCourse || desk.left.classroom === student.classroom);
            if (sameExam && !crossSittingActive) {
              continue;
            }
            if (genderRuleActive) {
              const leftGender = getStudentGender(desk.left);
              if (leftGender === studentGender) {
                desk.right = student;
                seated = true;
                break;
              }
            } else {
              desk.right = student;
              seated = true;
              break;
            }
          }
        }
        if (seated) break;
      }

      if (!seated) {
        for (const roomName of Object.keys(roomsStructure)) {
          const room = roomsStructure[roomName];
          for (let d = 0; d < room.desks.length; d++) {
            const desk = room.desks[d];
            if (!desk.left) {
              desk.left = student;
              seated = true;
              break;
            } else if (sittingPattern === 'ciftli' && !desk.right) {
              desk.right = student;
              seated = true;
              break;
            }
          }
          if (seated) break;
        }
      }

      if (!seated) {
        unseatedStudents.push(student);
      }
    });

    // Sort desks back to visual order
    Object.keys(roomsStructure).forEach(roomName => {
      roomsStructure[roomName].desks.sort((a, b) => a.id - b.id);
    });

    const result = {
      rooms: Object.values(roomsStructure),
      unseatedCount: unseatedStudents.length,
      unseatedStudents,
      generatedAt: new Date().toLocaleTimeString("tr-TR") + " " + new Date().toLocaleDateString("tr-TR")
    };

    setGeneratedSeating(result);
    saveSeatingConfig({ generatedSeating: result });
  };

  const handleSaveSeating = async () => {
    await saveSeatingConfig({ generatedSeating });
    alert("Yerleşim planı ve salon tercihleri başarıyla kaydedildi!");
    setActiveView('planlar');
  };

  const handleClearSeating = async () => {
    setGeneratedSeating(null);
    await saveSeatingConfig({ generatedSeating: null });
  };

  // Helper to format Turkish dates
  const studentsByClass = useMemo(() => {
    if (!generatedSeating) return {};
    const groups: Record<string, any[]> = {};
    generatedSeating.rooms.forEach((room: any) => {
      room.desks.forEach((desk: any) => {
        if (desk.left) {
          const c = desk.left.classroom || 'Bilinmiyor';
          if (!groups[c]) groups[c] = [];
          groups[c].push({ ...desk.left, roomName: room.name, deskSeq: desk.seq, seatNum: desk.seatNumLeft });
        }
        if (desk.right) {
          const c = desk.right.classroom || 'Bilinmiyor';
          if (!groups[c]) groups[c] = [];
          groups[c].push({ ...desk.right, roomName: room.name, deskSeq: desk.seq, seatNum: desk.seatNumRight });
        }
      });
    });
    // Sort within each class
    Object.keys(groups).forEach(c => {
      groups[c].sort((a, b) => {
        if (a.number && b.number) return parseInt(a.number) - parseInt(b.number);
        return a.name.localeCompare(b.name);
      });
    });
    return groups;
  }, [generatedSeating]);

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

  // Load plans reactively from the B-module database
  useEffect(() => {
    const fetchBPlan = async () => {
      const suffix = "_" + selectedTerm.replace(/\s+/g, '_') + "_" + selectedExamNo.replace(/\s+/g, '_');
      try {
        const savedPlansData = await localforage.getItem("kelebek_b_exam_plans" + suffix);
        if (savedPlansData && Array.isArray(savedPlansData) && savedPlansData.length > 0) {
          const plan = savedPlansData[0];
          setBPlan(plan);
          if (plan.slots && plan.slots.length > 0) {
            setSelectedBSlot(plan.slots[0]); // Default to first slot
          } else {
            setSelectedBSlot(null);
          }
        } else {
          setBPlan(null);
          setSelectedBSlot(null);
        }
      } catch (err) {
        console.error("Error loading B plan in A module:", err);
        setBPlan(null);
        setSelectedBSlot(null);
      }
    };
    fetchBPlan();
  }, [selectedTerm, selectedExamNo]);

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

  const handleManualSaveSessions = async () => {
    try {
      await localforage.setItem("kelebek_exam_sessions", examSessions);
      alert("Ortak sınav oturum planları başarıyla kaydedildi!");
    } catch (err) {
      console.error("Save error:", err);
      alert("Kaydetme işlemi sırasında bir hata oluştu!");
    }
  };

  const filteredSessions = useMemo(() => {
    return examSessions.filter(session => {
      const termMatch = !selectedTerm || !session.term || session.term === selectedTerm;
      const examNoMatch = !selectedExamNo || !session.examNo || session.examNo === selectedExamNo;
      return termMatch && examNoMatch;
    });
  }, [examSessions, selectedTerm, selectedExamNo]);

  const academicYear = getAcademicYear();

  const lessonHours = [
    { value: "1", label: "1. Ders (08:30)" },
    { value: "2", label: "2. Ders (09:20)" },
    { value: "3", label: "3. Ders (10:10)" },
    { value: "4", label: "4. Ders (11:00)" },
    { value: "5", label: "5. Ders (11:50)" },
    { value: "6", label: "6. Ders (13:10)" },
    { value: "7", label: "7. Ders (14:00)" },
    { value: "8", label: "8. Ders (14:50)" },
  ];

  const terms = ["1. Dönem", "2. Dönem"];
  const examNos = ["1. Yazılı", "2. Yazılı", "3. Yazılı"];
  const grades = ["9. Sınıf", "10. Sınıf", "11. Sınıf", "12. Sınıf"];

  // Unique courses for dropdown
  const uniqueCourses = useMemo(() => {
    const unique = new Set(courses.map(c => c.name));
    return Array.from(unique);
  }, [courses]);

  // Unique branches based on grade
  const availableBranches = useMemo(() => {
    if (!gradeLevel) return [];
    const prefix = gradeLevel.split(".")[0]; // "9", "10", "11", "12"
    const branches = new Set<string>();
    students.forEach(s => {
      if (s.classroom && s.classroom.startsWith(prefix)) {
        branches.add(s.classroom);
      }
    });
    return Array.from(branches).sort();
  }, [gradeLevel, students]);

  const handleAddCourseExam = () => {
    if (!gradeLevel || !selectedCourse || selectedBranches.length === 0) {
      alert("Lütfen sınıf seviyesi, ders ve en az bir şube seçin.");
      return;
    }
    
    // Aynı ders saatinde bir şubeye ikinci bir sınav eklenmesini engelle
    const conflictingBranches = selectedBranches.filter(branch => 
      examList.some(exam => exam.gradeLevel === gradeLevel && exam.branches.includes(branch))
    );

    if (conflictingBranches.length > 0) {
      alert(`Bu oturumda (ders saatinde) şu şubelere zaten sınav tanımlanmış: ${conflictingBranches.join(", ")}`);
      return;
    }

    if (examDate && lessonHour) {
      const conflictingOtherSessionBranches = selectedBranches.filter(branch => 
        examSessions.some(session => 
          session.examDate === examDate && 
          session.lessonHour === lessonHour &&
          session.exams.some((e: any) => e.gradeLevel === gradeLevel && e.branches.includes(branch))
        )
      );

      if (conflictingOtherSessionBranches.length > 0) {
        alert(`Seçili tarih ve ders saatinde şu şubelere zaten başka bir oturumda sınav tanımlanmış: ${conflictingOtherSessionBranches.join(", ")}`);
        return;
      }
    }

    setExamList([...examList, {
      id: Date.now().toString(),
      gradeLevel,
      course: selectedCourse,
      branches: selectedBranches,
    }]);

    // Reset these fields
    setGradeLevel("");
    setSelectedCourse("");
    setSelectedBranches([]);
  };

  const handleSaveSession = () => {
    if (!term || !examNo || !examDate || !lessonHour || examList.length === 0) {
      alert("Lütfen dönem, yazılı no, tarih, ders saati seçin ve en az bir ders sınavı ekleyin.");
      return;
    }

    const newSession = {
      id: Date.now().toString(),
      academicYear,
      term,
      examNo,
      examDate,
      lessonHour,
      exams: examList
    };

    const updatedSessions = [newSession, ...examSessions];
    setExamSessions(updatedSessions);
    localforage.setItem("kelebek_exam_sessions", updatedSessions);
    setIsModalOpen(false);
    
    // Reset form
    setTerm("");
    setExamNo("");
    setExamDate("");
    setLessonHour("");
    setGradeLevel("");
    setSelectedCourse("");
    setSelectedBranches([]);
    setExamList([]);
  };

  const toggleBranch = (branch: string) => {
    if (selectedBranches.includes(branch)) {
      setSelectedBranches(prev => prev.filter(b => b !== branch));
    } else {
      setSelectedBranches(prev => [...prev, branch]);
    }
  };

  const handleOpenEditSession = (session: any) => {
    setEditingSession(session);
    setEditingExamList([...session.exams]);
    setGradeLevel("");
    setSelectedCourse("");
    setSelectedBranches([]);
  };

  const handleSaveEditedSession = () => {
    if (!editingSession) return;
    
    const updatedSessions = examSessions.map(s => {
      if (s.id === editingSession.id) {
        return { ...s, exams: editingExamList };
      }
      return s;
    });
    
    setExamSessions(updatedSessions);
    localforage.setItem("kelebek_exam_sessions", updatedSessions);
    setEditingSession(null);
    setEditingExamList([]);
    setGradeLevel("");
    setSelectedCourse("");
    setSelectedBranches([]);
  };

  const confirmDeleteAction = () => {
    if (!deleteConfirm.idToDelete) return;
    
    if (deleteConfirm.type === 'session') {
      const updated = examSessions.filter(s => s.id !== deleteConfirm.idToDelete);
      setExamSessions(updated);
      localforage.setItem("kelebek_exam_sessions", updated);
    } else if (deleteConfirm.type === 'exam') {
      setExamList(prev => prev.filter(e => e.id !== deleteConfirm.idToDelete));
    } else if (deleteConfirm.type === 'editExam') {
      setEditingExamList(prev => prev.filter(e => e.id !== deleteConfirm.idToDelete));
    }
    
    setDeleteConfirm({ isOpen: false, type: 'session', idToDelete: null, message: '' });
  };

  const handleDeleteSession = (id: string) => {
    setDeleteConfirm({
      isOpen: true,
      type: 'session',
      idToDelete: id,
      message: 'Bu ortak sınav oturumunu silmek istediğinize emin misiniz?'
    });
  };

  const handleAddCourseExamToEdit = () => {
    if (!gradeLevel || !selectedCourse || selectedBranches.length === 0) {
      alert("Lütfen sınıf seviyesi, ders ve en az bir şube seçin.");
      return;
    }
    
    // Aynı ders saatinde bir şubeye ikinci bir sınav eklenmesini engelle
    const conflictingBranches = selectedBranches.filter(branch => 
      editingExamList.some(exam => exam.gradeLevel === gradeLevel && exam.branches.includes(branch))
    );

    if (conflictingBranches.length > 0) {
      alert(`Bu oturumda (ders saatinde) şu şubelere zaten sınav tanımlanmış: ${conflictingBranches.join(", ")}`);
      return;
    }

    if (editingSession?.examDate && editingSession?.lessonHour) {
      const conflictingOtherSessionBranches = selectedBranches.filter(branch => 
        examSessions.some(session => 
          session.id !== editingSession.id &&
          session.examDate === editingSession.examDate && 
          session.lessonHour === editingSession.lessonHour &&
          session.exams.some((e: any) => e.gradeLevel === gradeLevel && e.branches.includes(branch))
        )
      );

      if (conflictingOtherSessionBranches.length > 0) {
        alert(`Seçili tarih ve ders saatinde şu şubelere zaten başka bir oturumda sınav tanımlanmış: ${conflictingOtherSessionBranches.join(", ")}`);
        return;
      }
    }

    setEditingExamList([...editingExamList, {
      id: Date.now().toString(),
      gradeLevel,
      course: selectedCourse,
      branches: selectedBranches,
    }]);

    setGradeLevel("");
    setSelectedCourse("");
    setSelectedBranches([]);
  };

  return (
    <div className="h-full flex flex-col pt-8 pb-8 px-6 md:px-10 overflow-y-auto w-full max-w-[1450px] mx-auto space-y-6">
      
      {/* Dynamic Header Block with School Name, Year, Term Select, Written Select & "Planı" */}
      <div className="bg-gradient-to-r from-slate-50 to-indigo-50/30 p-5 rounded-3xl border border-slate-200/60 shadow-xs print:hidden shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-slate-800 font-extrabold text-base md:text-lg">
          <span className="text-indigo-600 font-black tracking-tight">{getSchoolName()}</span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-600 font-semibold">{getAcademicYear()} Eğitim Öğretim Yılı</span>
        </div>

      </div>

      {/* Sınav Hazırla Style Navigation Buttons with dashed border */}
      <div className="bg-white border-2 border-dashed border-violet-600 rounded-3xl p-4 shrink-0 print:hidden flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        {/* Left Side: Tabs & Session Info */}
        <div className="flex flex-wrap items-center gap-4">
          {/* Tabs Switcher */}
          <div className="bg-violet-600 bg-theme-pattern p-1.5 rounded-2xl flex flex-row items-center justify-start gap-1 w-fit shadow-inner min-h-[56px] border-4 border-white">
            <button
              type="button"
              onClick={() => setActiveView('sorular')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black tracking-wide select-none transition-all cursor-pointer ${
                activeView === 'sorular' 
                  ? 'bg-white text-violet-700 shadow-md' 
                  : 'text-white hover:bg-white/10'
              }`}
            >
              Soruları Yükle
            </button>
            <button
              type="button"
              disabled={!isAllExamsUploaded}
              onClick={() => setActiveView('yerlesim')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black tracking-wide select-none transition-all ${
                activeView === 'yerlesim' 
                  ? 'bg-white text-violet-700 shadow-md' 
                  : 'text-white hover:bg-white/10'
              } ${!isAllExamsUploaded ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              title={!isAllExamsUploaded ? "Tüm sınav kağıtlarını yüklemeden yerleşim planına geçemezsiniz." : ""}
            >
              Yerleşim Planı
            </button>
            <button
              type="button"
              disabled={!generatedSeating}
              onClick={() => setActiveView('planlar')}
              className={`px-10 py-2.5 rounded-xl text-xs font-black tracking-wide select-none transition-all ${
                activeView === 'planlar' 
                  ? 'bg-white text-violet-700 shadow-md' 
                  : 'text-white hover:bg-white/10'
              } ${!generatedSeating ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              title={!generatedSeating ? "Yerleşim planı oluşturulmadan bu sekmeye geçemezsiniz." : ""}
            >
              Planlar
            </button>
          </div>

          {/* Session Info inside dashed border area */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="border-2 border-dashed border-rose-300 hover:border-rose-400 bg-rose-50/40 hover:bg-rose-50/60 p-2 py-1 px-4 rounded-2xl flex items-center gap-2 transition-all cursor-pointer text-left select-none h-[56px]"
            >
              <Clock className="w-4 h-4 text-rose-500 shrink-0" />
              <div className="text-xs">
                <div className="font-extrabold text-slate-800 leading-tight">
                  {selectedBSlot ? `${formatTurkishDate(selectedBSlot.dateStr)} (${selectedBSlot.dayName || ""})` : "Oturum Seçilmedi"}
                </div>
                <div className="text-[10px] font-bold text-rose-600 mt-0.5 leading-none">
                  {selectedBSlot ? (selectedBSlot.sessionLabel || `${selectedBSlot.sessionIndex}. Oturum`) : "Lütfen Oturum Seçiniz"}
                </div>
              </div>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform text-rose-400 ml-1.5 ${isDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isDropdownOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setIsDropdownOpen(false)} />
                <div className="absolute left-0 mt-2 w-80 bg-white border border-slate-200/80 rounded-2xl shadow-xl z-50 py-2 max-h-80 overflow-y-auto">
                  {bPlan?.slots && bPlan.slots.length > 0 ? (
                    bPlan.slots.map((slot: any, index: number) => {
                      const formattedDate = formatTurkishDate(slot.dateStr);
                      const label = `${formattedDate} (${slot.dayName || ""}) • ${slot.sessionIndex}. Oturum`;
                      return (
                        <button
                          key={slot.id || index}
                          type="button"
                          onClick={() => {
                            setSelectedBSlot(slot);
                            setIsDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 hover:bg-slate-50 text-xs font-extrabold flex items-center gap-2 transition-colors ${selectedBSlot?.id === slot.id ? 'text-violet-600 bg-violet-50/50' : 'text-slate-700'}`}
                        >
                          <div className={`w-2 h-2 rounded-full shrink-0 ${selectedBSlot?.id === slot.id ? 'bg-violet-600' : 'bg-slate-300'}`} />
                          <span className="truncate">{label}</span>
                        </button>
                      );
                    })
                  ) : (
                    <div className="px-4 py-3 text-xs text-slate-400 text-center font-semibold">
                      Planlanmış oturum bulunmuyor.
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Side: Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {activeView === 'yerlesim' && selectedBSlot && (
            <>
              {/* Button 3: Yerleşim Kriterleri */}
              <button
                type="button"
                onClick={() => setIsCriteriaModalOpen(true)}
                className="w-20 h-10 sm:w-24 sm:h-11 rounded-2xl bg-violet-50 hover:bg-violet-100 border border-violet-100 hover:border-violet-200 flex flex-col items-center justify-center text-center p-1 text-violet-700 shadow-3xs transition-all cursor-pointer active:scale-95"
              >
                <Settings2 className="w-3.5 h-3.5 text-violet-600 mb-0.5 shrink-0" />
                <p className="text-[9px] font-bold leading-none uppercase tracking-wider text-slate-400">Yerleşim</p>
                <p className="text-[10px] font-black mt-0.5 leading-none">Kriterleri</p>
              </button>

              {/* Button 4: Ön İzleme */}
              <button
                type="button"
                disabled={!generatedSeating}
                onClick={() => {
                  if (generatedSeating?.rooms?.length > 0) {
                    setPreviewRoomName(generatedSeating.rooms[0].name);
                  }
                  setIsPreviewModalOpen(true);
                }}
                className={`w-20 h-10 sm:w-24 sm:h-11 rounded-2xl flex flex-col items-center justify-center text-center p-1 border transition-all cursor-pointer shadow-3xs active:scale-95 ${
                  generatedSeating 
                    ? 'bg-violet-50 hover:bg-violet-100 border-violet-100 hover:border-violet-200 text-violet-700' 
                    : 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed'
                }`}
              >
                <Eye className="w-3.5 h-3.5 mb-0.5 shrink-0" />
                <p className="text-[9px] font-bold leading-none uppercase tracking-wider text-slate-400">Ön</p>
                <p className="text-[10px] font-black mt-0.5 leading-none">İzleme</p>
              </button>

              {/* Button 5: Yerleşimi Hazırla / Yeniden Yap */}
              <button
                type="button"
                disabled={examStudents.length === 0 || totalRoomsCapacity < examStudents.length}
                onClick={handleGenerateSeating}
                className={`w-20 h-10 sm:w-24 sm:h-11 rounded-2xl flex flex-col items-center justify-center text-center p-1 shadow-3xs transition-all ${
                  (examStudents.length === 0 || totalRoomsCapacity < examStudents.length)
                    ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed opacity-50'
                    : 'bg-violet-50 hover:bg-violet-100 border border-violet-100 hover:border-violet-200 text-violet-700 cursor-pointer active:scale-95'
                }`}
                title={totalRoomsCapacity < examStudents.length ? "Öğrenci sayısı kapasiteden fazla, salon ekleyin." : ""}
              >
                {generatedSeating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 text-violet-600 mb-0.5 shrink-0" />
                    <p className="text-[9px] font-bold leading-none uppercase tracking-wider text-slate-400">Yerleşimi</p>
                    <p className="text-[10px] font-black mt-0.5 leading-none text-violet-600">Yeniden Yap</p>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-indigo-500 mb-0.5 shrink-0" />
                    <p className="text-[9px] font-bold leading-none uppercase tracking-wider text-slate-400">Yerleşimi</p>
                    <p className="text-[10px] font-black mt-0.5 leading-none">Hazırla</p>
                  </>
                )}
              </button>

              {/* Button 6: Yerleşimi Kaydet */}
              <button
                type="button"
                onClick={handleSaveSeating}
                className="w-20 h-10 sm:w-24 sm:h-11 rounded-2xl bg-emerald-600 hover:bg-emerald-700 border border-emerald-600 text-white flex flex-col items-center justify-center text-center p-1 shadow-sm shadow-emerald-600/10 transition-all cursor-pointer active:scale-95"
              >
                <Check className="w-3.5 h-3.5 text-white mb-0.5 shrink-0" />
                <p className="text-[9px] font-bold leading-none uppercase tracking-wider text-emerald-100/80">Yerleşimi</p>
                <p className="text-[10px] font-black mt-0.5 leading-none">Kaydet</p>
              </button>
            </>
          )}

          {activeView === 'planlar' && selectedBSlot && (
            <>
              {/* Button: Sınıf Dağılım Listesi */}
              <button
                type="button"
                onClick={() => setPlanlarViewMode('sinif')}
                className={`w-20 h-10 sm:w-24 sm:h-11 rounded-2xl flex flex-col items-center justify-center text-center p-1 shadow-3xs transition-all cursor-pointer active:scale-95 ${planlarViewMode === 'sinif' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-violet-50 hover:bg-violet-100 border border-violet-100 hover:border-violet-200 text-violet-700'}`}
              >
                <Users className={`w-3.5 h-3.5 mb-0.5 shrink-0 ${planlarViewMode === 'sinif' ? 'text-indigo-200' : 'text-violet-600'}`} />
                <p className={`text-[9px] font-bold leading-none uppercase tracking-wider ${planlarViewMode === 'sinif' ? 'text-indigo-200' : 'text-slate-400'}`}>Sınıf Dağılım</p>
                <p className="text-[10px] font-black mt-0.5 leading-none">Listesi</p>
              </button>

              {/* Button: Salon Yerleşim Planları */}
              <button
                type="button"
                onClick={() => setPlanlarViewMode('salon')}
                className={`w-20 h-10 sm:w-24 sm:h-11 rounded-2xl flex flex-col items-center justify-center text-center p-1 shadow-3xs transition-all cursor-pointer active:scale-95 ${planlarViewMode === 'salon' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-violet-50 hover:bg-violet-100 border border-violet-100 hover:border-violet-200 text-violet-700'}`}
              >
                <DoorOpen className={`w-3.5 h-3.5 mb-0.5 shrink-0 ${planlarViewMode === 'salon' ? 'text-indigo-200' : 'text-violet-600'}`} />
                <p className={`text-[9px] font-bold leading-none uppercase tracking-wider ${planlarViewMode === 'salon' ? 'text-indigo-200' : 'text-slate-400'}`}>Salon Yerleşim</p>
                <p className="text-[10px] font-black mt-0.5 leading-none">Planları</p>
              </button>
            </>
          )}

          {activeView === 'sorular' && (
            <button
              type="button"
              onClick={handleManualSaveSessions}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm transition-all shrink-0 animate-fade-in"
            >
              <Save className="w-4 h-4" />
              <span>Kaydet</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 bg-white border border-slate-100 rounded-[32px] p-8 shadow-sm flex flex-col">
        {selectedBSlot ? (
          <div className="space-y-6">


            {activeView === 'sorular' ? (
              selectedBSlot.exams && selectedBSlot.exams.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {selectedBSlot.exams.map((exam: any, idx: number) => {
                    const examKey = `${selectedBSlot.dateStr}_${selectedBSlot.sessionIndex}_${exam.gradeLevel}_${exam.courseName}`;
                    const isUploaded = !!uploadedQuestions[examKey];
                    const currentFile = uploadedQuestions[examKey];
                    
                    return (
                      <button
                        key={exam.id || idx}
                        type="button"
                        onClick={() => {
                          setUploadModalState({
                            isOpen: true,
                            examKey,
                            examData: exam
                          });
                          setSelectedFile(null);
                        }}
                        className={`w-full p-5 border rounded-3xl flex flex-col items-start text-left transition-all hover:shadow-md active:scale-[0.99] cursor-pointer group relative overflow-hidden ${
                          isUploaded 
                            ? 'bg-gradient-to-br from-orange-50/20 to-white border-orange-300 hover:border-orange-500 hover:from-orange-50/40' 
                            : 'bg-gradient-to-br from-violet-50/20 to-white border-slate-200/80 hover:border-violet-300 hover:from-violet-50/40 hover:to-indigo-50/20'
                        }`}
                      >
                        {isUploaded && (
                          <div className="absolute top-0 right-0 w-16 h-16 bg-orange-100/30 rounded-bl-full flex items-start justify-end p-2 pointer-events-none">
                            <CheckCircle2 className="w-4 h-4 text-orange-600 mr-1 mt-1 animate-pulse" />
                          </div>
                        )}
                        
                        <div className="flex items-center gap-2 mb-3 w-full justify-between">
                          <span className={`px-3 py-1.5 text-[10px] font-black rounded-xl uppercase tracking-wide ${
                            isUploaded ? 'bg-orange-600 text-white' : 'bg-violet-600 text-white'
                          }`}>
                            {exam.gradeLevel}
                          </span>
                          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg ${
                            isUploaded ? 'bg-orange-100/60 text-orange-700' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {exam.classrooms ? `${exam.classrooms.length} Grup/Şube` : "Grup Yok"}
                          </span>
                        </div>
                        
                        <h3 className={`text-sm font-black mb-2 transition-colors ${
                          isUploaded ? 'text-slate-800 group-hover:text-orange-700' : 'text-slate-800 group-hover:text-violet-700'
                        }`}>
                          {exam.courseName} Sınavı
                        </h3>
                        
                        {isUploaded && currentFile && (
                          <div className="flex items-center gap-1.5 text-[10px] text-orange-700 font-extrabold bg-orange-50 border border-orange-100 px-2.5 py-1 rounded-xl mb-2 max-w-full truncate animate-fade-in">
                            <FileText className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{currentFile.fileName}</span>
                          </div>
                        )}
                        
                        <div className={`w-full border-t my-2 ${isUploaded ? 'border-orange-100' : 'border-slate-100'}`} />

                        <div className="flex flex-col gap-1.5 w-full mt-1">
                          <span className={`text-[10px] font-black uppercase tracking-wider ${
                            isUploaded ? 'text-orange-400' : 'text-slate-400'
                          }`}>
                            Sınava Girecek Sınıflar:
                          </span>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {exam.classrooms && exam.classrooms.map((cls: string, cIdx: number) => (
                              <span 
                                key={cIdx} 
                                className={`px-2.5 py-1 border text-[10px] font-black rounded-lg shadow-2xs transition-colors ${
                                  isUploaded 
                                    ? 'bg-orange-50/20 border-orange-200/40 text-orange-800 hover:bg-orange-50/40' 
                                    : 'bg-slate-50 border-slate-200/60 text-slate-700 hover:bg-white'
                                }`}
                              >
                                {cls}
                              </span>
                            ))}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-400 py-16">
                  <CalendarIcon className="w-16 h-16 mb-4 text-slate-200 animate-pulse" />
                  <p className="text-xs font-bold text-slate-600">Bu Oturum İçin Tanımlanmış Ortak Sınav Bulunmuyor</p>
                  <p className="text-[11px] text-slate-400 mt-1">Lütfen "Sınav Takvimi" sayfasından bu oturuma sınav ataması yapınız.</p>
                </div>
              )
            ) : activeView === 'yerlesim' ? (
              <KelebekSeatingPlanSubview
                students={students}
                selectedBSlot={selectedBSlot}
                sittingPattern={sittingPattern}
                setSittingPattern={setSittingPattern}
                genderRuleActive={genderRuleActive}
                setGenderRuleActive={setGenderRuleActive}
                manualPlacementActive={manualPlacementActive}
                setManualPlacementActive={setManualPlacementActive}
                crossSittingActive={crossSittingActive}
                setCrossSittingActive={setCrossSittingActive}
                backupSalons={backupSalons}
                setBackupSalons={setBackupSalons}
                inactiveDefaultSalons={inactiveDefaultSalons}
                setInactiveDefaultSalons={setInactiveDefaultSalons}
                activeExtraSalons={activeExtraSalons}
                setActiveExtraSalons={setActiveExtraSalons}
                manualStudentAssignments={manualStudentAssignments}
                setManualStudentAssignments={setManualStudentAssignments}
                customRoomCapacities={customRoomCapacities}
                setCustomRoomCapacities={setCustomRoomCapacities}
                generatedSeating={generatedSeating}
                setGeneratedSeating={setGeneratedSeating}
                classCapacities={classCapacities}
                allSchoolClassrooms={allSchoolClassrooms}
                defaultSalons={defaultSalons}
                extraSchoolClassrooms={extraSchoolClassrooms}
                examStudents={examStudents}
                studentCountsByBranch={studentCountsByBranch}
                activeRoomsList={activeRoomsList}
                totalRoomsCapacity={totalRoomsCapacity}
                handleGenerateSeating={handleGenerateSeating}
                getStudentGender={getStudentGender}
                handleSaveSeating={handleSaveSeating}
                handleClearSeating={handleClearSeating}
                isCriteriaModalOpen={isCriteriaModalOpen}
                setIsCriteriaModalOpen={setIsCriteriaModalOpen}
                isPreviewModalOpen={isPreviewModalOpen}
                setIsPreviewModalOpen={setIsPreviewModalOpen}
                previewRoomName={previewRoomName}
                setPreviewRoomName={setPreviewRoomName}
              />
            ) : (
              /* Planlar View */
              <div className="space-y-6 animate-fade-in">


                
{/* PLACEMENT RESULTS VIEW */}
      {generatedSeating ? (
        <div className="space-y-8 animate-fade-in">
          


          {/* Unplaced Students Warning */}
          {generatedSeating.unseatedCount > 0 && (
            <div className="bg-gradient-to-r from-red-50 to-amber-50 border border-red-200 rounded-3xl p-6 flex items-start gap-4 animate-bounce">
              <AlertTriangle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-black text-red-800">Yerleştirilemeyen Öğrenciler Var! ({generatedSeating.unseatedCount} Öğrenci)</h4>
                <p className="text-xs font-semibold text-red-700/80 mt-1">Sınav salonları kapasitesi yetersiz olduğu için aşağıdaki öğrenciler yerleştirilemedi. Lütfen daha fazla salon ekleyin veya çiftli oturma düzenine geçin.</p>
                
                <div className="flex flex-wrap gap-2 mt-3">
                  {generatedSeating.unseatedStudents.map((student: any) => (
                    <span key={student.id} className="px-2.5 py-1 bg-white border border-red-200 text-[10px] font-black text-red-800 rounded-lg">
                      {student.name} ({student.classroom})
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {planlarViewMode === 'salon' ? (
            <div className="w-full">
          {/* Printable Layout Title (Only in Print) */}
          <div className="hidden print:block border-b-2 border-slate-800 pb-4 text-center space-y-1">
            <h1 className="text-xl font-bold uppercase">ŞEHİT BÜLENT YURTSEVEN ANADOLU LİSESİ</h1>
            <h2 className="text-lg font-black uppercase">SINAV SALONLARI YERLEŞİM PLANI</h2>
            <p className="text-xs font-bold text-slate-600">
              {formatOturumLabel(selectedBSlot)}
            </p>
            <p className="text-[10px] font-bold text-slate-500">
              Yazılı No: {selectedBSlot?.exams?.[0]?.gradeLevel} • Tarih: {selectedBSlot?.dateStr}
            </p>
          </div>

          {/* Rooms Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 print:grid-cols-1 print:gap-12">
            {generatedSeating.rooms.map((room: any) => {
              const placedStudents = room.desks.flatMap((d: any) => [d.left, d.right]).filter(Boolean);
              
              return (
                <div key={room.name} className="bg-white border-2 border-slate-200 rounded-[32px] p-6 shadow-xs flex flex-col gap-5 print:border-slate-800 print:rounded-none print:p-4 print:shadow-none break-inside-avoid break-after-page">
                  
                  {/* Room Header */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 print:border-slate-800">
                    <div>
                      <h4 className="text-base font-black text-slate-800 uppercase tracking-wide flex items-center gap-2">
                        <DoorOpen className="w-5 h-5 text-indigo-500 print:hidden" />
                        {room.name} Sınav Salonu
                      </h4>
                      <p className="text-[10px] text-slate-400 font-bold mt-0.5 print:text-slate-600">
                        Toplam Sıra: <strong>{room.desks.length}</strong> • Yerleşen: <strong>{placedStudents.length}</strong> Öğrenci
                      </p>
                    </div>
                    
                    <button
                      type="button"
                      onClick={() => setSelectedRoomToView(selectedRoomToView === room.name ? "" : room.name)}
                      className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-black rounded-lg transition-all print:hidden cursor-pointer"
                    >
                      {selectedRoomToView === room.name ? "Kapat" : "Sıraları Göster"}
                    </button>
                  </div>

                  {/* Compact list of students seated in this room */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[180px] overflow-y-auto pr-1 print:max-h-none print:overflow-visible">
                    {placedStudents.map((student: any) => (
                      <div key={student.id} className="p-2 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between gap-1 text-[10px] print:bg-white print:border-slate-200">
                        <div className="truncate">
                          <p className="font-extrabold text-slate-800 truncate">{student.name}</p>
                          <p className="font-bold text-slate-400 text-[9px] print:text-slate-600">{student.classroom} • No: {student.number || student.id.slice(0,4)}</p>
                        </div>
                        <span className={`px-1.5 py-0.5 rounded-md font-black shrink-0 ${
                          getStudentGender(student) === "Kız" ? 'bg-pink-100 text-pink-700' : 'bg-blue-100 text-blue-700'
                        }`}>
                          {getStudentGender(student) === "Kız" ? "K" : "E"}
                        </span>
                      </div>
                    ))}
                    {placedStudents.length === 0 && (
                      <p className="text-[10px] text-slate-400 font-semibold italic col-span-2 text-center py-4">Sıralar boş.</p>
                    )}
                  </div>

                  {/* Dynamic Visual Desk/Seating Layout Grid (Visually Stunning) */}
                  {(selectedRoomToView === room.name || true) && (
                    <div className="mt-2 space-y-3 pt-3 border-t border-slate-100/60 print:border-slate-800">
                      <div className="flex items-center justify-between text-[11px] font-black text-slate-500 uppercase tracking-wider print:hidden">
                        <span>Sıra Yerleşim Planı</span>
                        <span className="text-[10px] text-indigo-600">Öğretmen Kürsüsü Tarafı</span>
                      </div>

                      {/* Desk Grid: 4 Columns */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print:grid-cols-4">
                        {room.desks.map((desk: any, dIdx: number) => {
                          const hasLeft = !!desk.left;
                          const hasRight = !!desk.right;
                          
                          return (
                            <div 
                              key={desk.id} 
                              className={`p-2 border-2 rounded-xl flex flex-col gap-1 text-center justify-between aspect-[1.3/1] transition-colors print:border-slate-800 ${
                                hasLeft || hasRight 
                                  ? 'bg-slate-50/50 border-slate-200/80' 
                                  : 'bg-slate-50/10 border-dashed border-slate-200 opacity-40'
                              }`}
                            >
                              <div className="text-[8px] font-black text-slate-400 border-b border-slate-100 pb-0.5 print:border-slate-300">
                                {desk.seatNumLeft}{sittingPattern === 'ciftli' ? ' - ' + desk.seatNumRight : ''}
                              </div>

                              {sittingPattern === 'tekli' ? (
                                <div className="flex-1 flex flex-col items-center justify-center">
                                  {desk.left ? (
                                    <div className="leading-tight">
                                      <p className="text-[9px] font-black text-slate-800 truncate max-w-[70px]">{desk.left.name.split(' ')[0]}</p>
                                      <p className="text-[8px] font-extrabold text-indigo-600">{desk.left.classroom}</p>
                                    </div>
                                  ) : (
                                    <span className="text-[8px] text-slate-300 font-bold">BOŞ</span>
                                  )}
                                </div>
                              ) : (
                                <div className="grid grid-cols-2 gap-1 h-full items-center">
                                  {/* Left Student */}
                                  <div className="border-r border-slate-100 pr-1 h-full flex flex-col justify-center print:border-slate-300">
                                    {desk.left ? (
                                      <div className="leading-tight">
                                        <p className="text-[8px] font-black text-slate-800 truncate max-w-[32px]" title={desk.left.name}>{desk.left.name.split(' ')[0]}</p>
                                        <p className="text-[7px] font-extrabold text-pink-600">{desk.left.classroom}</p>
                                      </div>
                                    ) : (
                                      <span className="text-[7px] text-slate-300 font-bold">BOŞ</span>
                                    )}
                                  </div>
                                  {/* Right Student */}
                                  <div className="pl-1 h-full flex flex-col justify-center">
                                    {desk.right ? (
                                      <div className="leading-tight">
                                        <p className="text-[8px] font-black text-slate-800 truncate max-w-[32px]" title={desk.right.name}>{desk.right.name.split(' ')[0]}</p>
                                        <p className="text-[7px] font-extrabold text-blue-600">{desk.right.classroom}</p>
                                      </div>
                                    ) : (
                                      <span className="text-[7px] text-slate-300 font-bold">BOŞ</span>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                </div>
              );
            })}
          </div>

        </div>
          ) : (
            <div className="space-y-8 animate-fade-in">
              <div className="hidden print:block border-b-2 border-slate-800 pb-4 text-center space-y-1">
                <h1 className="text-xl font-bold uppercase">ŞEHİT BÜLENT YURTSEVEN ANADOLU LİSESİ</h1>
                <h2 className="text-lg font-black uppercase">SINIF DAĞILIM LİSTESİ</h2>
                <p className="text-xs font-bold text-slate-600">
                  {formatOturumLabel(selectedBSlot)}
                </p>
                <p className="text-[10px] font-bold text-slate-500">
                  Yazılı No: {selectedBSlot?.exams?.[0]?.gradeLevel} • Tarih: {selectedBSlot?.dateStr}
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 print:grid-cols-1 print:gap-12">
                {Object.keys(studentsByClass).map(className => (
                  <div key={className} className="bg-white border-2 border-slate-200 rounded-[32px] p-6 shadow-xs flex flex-col gap-5 print:border-slate-800 print:rounded-none print:p-4 print:shadow-none break-inside-avoid break-after-page">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3 print:border-slate-800">
                      <div>
                        <h4 className="text-base font-black text-slate-800 uppercase tracking-wide flex items-center gap-2">
                          <Users className="w-5 h-5 text-indigo-500 print:hidden" />
                          {className} Sınıfı
                        </h4>
                        <p className="text-[10px] text-slate-400 font-bold mt-0.5 print:text-slate-600">
                          Toplam Öğrenci: <strong>{studentsByClass[className].length}</strong>
                        </p>
                      </div>
                    </div>
                    
                    <div className="mt-2 text-[10px] font-medium text-slate-700">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b-2 border-slate-200 print:border-slate-800">
                            <th className="py-2 pl-2">Öğrenci No</th>
                            <th className="py-2">Adı Soyadı</th>
                            <th className="py-2">Sınav Salonu</th>
                            <th className="py-2">Sıra No</th>
                          </tr>
                        </thead>
                        <tbody>
                          {studentsByClass[className].map((student, idx) => (
                            <tr key={idx} className="border-b border-slate-100 print:border-slate-300">
                              <td className="py-2 pl-2 font-black">{student.number}</td>
                              <td className="py-2 font-bold">{student.name}</td>
                              <td className="py-2 text-indigo-700 font-extrabold">{student.roomName}</td>
                              <td className="py-2 font-black">{student.seatNum}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-[32px] p-16 text-center max-w-lg mx-auto print:hidden space-y-4">
          <Sparkles className="w-12 h-12 text-slate-300 mx-auto animate-pulse" />
          <div>
            <h4 className="text-sm font-black text-slate-700">Henüz Yerleşim Planı Yapılmadı</h4>
            <p className="text-xs font-semibold text-slate-400 mt-1">Lütfen sınav salonlarını seçin ve yukarıdaki <strong>"Yerleşim Planını Hazırla"</strong> butonuna basarak dağıtımı tamamlayın.</p>
          </div>
        </div>
      )}

      {/* SEATING PLAN PREVIEW MODAL */}
      {isPreviewModalOpen && generatedSeating && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in print:hidden">
          <div className="bg-white border border-slate-200 rounded-[32px] w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-white">
              <div>
                <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                  <Eye className="w-5 h-5 text-violet-600" />
                  Sınav Salonu Yerleşim Planı Ön İzleme
                </h3>
                <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                  Sıra yerleşimlerini, öğrenci konumlarını ve salon detaylarını interaktif olarak önizleyin.
                </p>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                >
                  <Printer className="w-4 h-4" />
                  <span>Yazdır / PDF Kaydet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPreviewModalOpen(false)}
                  className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Content Split Layout */}
            <div className="flex-1 flex overflow-hidden">
              
              {/* Sidebar: List of Salons */}
              <div className="w-64 border-r border-slate-100 overflow-y-auto p-4 bg-slate-50/50 space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2 px-2">Sınav Salonları</p>
                {generatedSeating.rooms.map((room: any) => {
                  const isSelected = (previewRoomName || generatedSeating.rooms[0]?.name) === room.name;
                  const seatedCount = room.desks.flatMap((d: any) => [d.left, d.right]).filter(Boolean).length;
                  
                  return (
                    <button
                      key={room.name}
                      type="button"
                      onClick={() => setPreviewRoomName(room.name)}
                      className={`w-full p-3 rounded-2xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                        isSelected 
                          ? 'bg-violet-600 border-violet-600 text-white shadow-xs' 
                          : 'bg-white border-slate-200/60 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <span className="text-xs font-black uppercase tracking-wide">{room.name} Salonu</span>
                      <div className="flex justify-between items-center w-full mt-0.5">
                        <span className={`text-[10px] font-bold ${isSelected ? 'text-violet-100' : 'text-slate-400'}`}>
                          {room.desks.length} Sıra
                        </span>
                        <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-lg ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {seatedCount} Öğrenci
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Main Preview Area */}
              {(() => {
                const currentRoom = generatedSeating.rooms.find((r: any) => r.name === (previewRoomName || generatedSeating.rooms[0]?.name));
                if (!currentRoom) return (
                  <div className="flex-1 flex items-center justify-center text-slate-400 italic">
                    Lütfen önizlemek için bir salon seçin.
                  </div>
                );

                const placedStudents = currentRoom.desks.flatMap((d: any) => [d.left, d.right]).filter(Boolean);
                const vacantCount = (sittingPattern === 'tekli' ? currentRoom.desks.length : currentRoom.desks.length * 2) - placedStudents.length;

                return (
                  <div className="flex-1 flex flex-col overflow-hidden animate-fade-in">
                    
                    {/* Salon Stats Bar */}
                    <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-wrap gap-4 items-center justify-between text-xs font-bold text-slate-600">
                      <div className="flex items-center gap-4">
                        <span>Salon Adı: <strong className="text-slate-800">{currentRoom.name}</strong></span>
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                        <span>Kapasite: <strong className="text-slate-800">{currentRoom.desks.length * (sittingPattern === 'tekli' ? 1 : 2)}</strong></span>
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                        <span>Yerleşen: <strong className="text-emerald-600">{placedStudents.length}</strong></span>
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                        <span>Boş Sıra: <strong className="text-amber-600">{vacantCount}</strong></span>
                      </div>
                      
                      <div className="flex items-center gap-3 text-[10px] font-extrabold">
                        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-pink-100 border border-pink-300 inline-block" /> Kız</span>
                        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-blue-100 border border-blue-300 inline-block" /> Erkek</span>
                      </div>
                    </div>

                    {/* Interactive Blueprint Grid */}
                    <div className="flex-1 overflow-y-auto p-6 bg-slate-100/40">
                      
                      {/* Teacher Desk Indicator */}
                      <div className="w-full max-w-md mx-auto mb-8 bg-white border border-slate-200/80 rounded-2xl p-2.5 shadow-2xs text-center">
                        <div className="bg-slate-50 border border-slate-100 py-1.5 rounded-xl text-[10px] font-black text-slate-400 uppercase tracking-widest">
                          Öğretmen Kürsüsü & Tahta Tarafı
                        </div>
                      </div>

                      {/* Desks Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {currentRoom.desks.map((desk: any) => {
                          const hasLeft = !!desk.left;
                          const hasRight = !!desk.right;

                          return (
                            <div 
                              key={desk.id} 
                              className={`p-3 border rounded-2xl flex flex-col justify-between h-28 transition-all ${
                                hasLeft || hasRight 
                                  ? 'bg-white border-slate-200 shadow-2xs hover:shadow-xs' 
                                  : 'bg-slate-50 border-dashed border-slate-200 opacity-50'
                              }`}
                            >
                              {/* Desk Header */}
                              <div className="flex items-center justify-between text-[9px] font-black text-slate-400 border-b border-slate-100/60 pb-1">
                                <span>{desk.seatNumLeft}{sittingPattern === 'ciftli' ? ' - ' + desk.seatNumRight : ''}</span>
                                {(!hasLeft && !hasRight) && <span className="text-amber-500 font-bold">BOŞ</span>}
                              </div>

                              {/* Student Slot Representation */}
                              {sittingPattern === 'tekli' ? (
                                <div className="flex-1 flex items-center justify-center py-2">
                                  {desk.left ? (
                                    <div className={`w-full p-2 rounded-xl text-center leading-tight border ${
                                      getStudentGender(desk.left) === "Kız"
                                        ? "bg-pink-50/60 border-pink-100 text-pink-800"
                                        : "bg-blue-50/60 border-blue-100 text-blue-800"
                                    }`}>
                                      <p className="text-xs font-black truncate">{desk.left.name}</p>
                                      <p className="text-[9px] font-bold opacity-80 mt-0.5">
                                        No: {desk.left.number || desk.left.id.slice(0,4)} • {desk.left.classroom}
                                      </p>
                                    </div>
                                  ) : (
                                    <span className="text-[10px] text-slate-300 font-bold italic">Sıra Boş</span>
                                  )}
                                </div>
                              ) : (
                                <div className="flex-1 grid grid-cols-2 gap-2 py-1.5">
                                  {/* Left Student */}
                                  <div className="flex flex-col justify-center h-full">
                                    {desk.left ? (
                                      <div className={`p-1.5 rounded-xl text-center leading-tight border h-full flex flex-col justify-center ${
                                        getStudentGender(desk.left) === "Kız"
                                          ? "bg-pink-50/60 border-pink-100 text-pink-800"
                                          : "bg-blue-50/60 border-blue-100 text-blue-800"
                                      }`}>
                                        <p className="text-[10px] font-black truncate" title={desk.left.name}>
                                          {desk.left.name.split(' ')[0]}
                                        </p>
                                        <p className="text-[8px] font-extrabold opacity-75 truncate">
                                          {desk.left.classroom}
                                        </p>
                                        <p className="text-[7px] font-bold opacity-60">
                                          #{desk.left.number || desk.left.id.slice(0,4)}
                                        </p>
                                      </div>
                                    ) : (
                                      <div className="border border-dashed border-slate-200 rounded-xl h-full flex items-center justify-center text-[8px] text-slate-300 font-bold">
                                        BOŞ
                                      </div>
                                    )}
                                  </div>

                                  {/* Right Student */}
                                  <div className="flex flex-col justify-center h-full">
                                    {desk.right ? (
                                      <div className={`p-1.5 rounded-xl text-center leading-tight border h-full flex flex-col justify-center ${
                                        getStudentGender(desk.right) === "Kız"
                                          ? "bg-pink-50/60 border-pink-100 text-pink-800"
                                          : "bg-blue-50/60 border-blue-100 text-blue-800"
                                      }`}>
                                        <p className="text-[10px] font-black truncate" title={desk.right.name}>
                                          {desk.right.name.split(' ')[0]}
                                        </p>
                                        <p className="text-[8px] font-extrabold opacity-75 truncate">
                                          {desk.right.classroom}
                                        </p>
                                        <p className="text-[7px] font-bold opacity-60">
                                          #{desk.right.number || desk.right.id.slice(0,4)}
                                        </p>
                                      </div>
                                    ) : (
                                      <div className="border border-dashed border-slate-200 rounded-xl h-full flex items-center justify-center text-[8px] text-slate-300 font-bold">
                                        BOŞ
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                    </div>

                  </div>
                );
              })()}

            </div>

          </div>
        </div>
      )}

      {/* SEATING PLAN CRITERIA MODAL */}
      {isCriteriaModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in print:hidden">
          <div className="bg-white border border-slate-200 rounded-[32px] w-full max-w-lg flex flex-col shadow-2xl overflow-hidden animate-scale-up">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-white">
              <div>
                <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                  <Settings2 className="w-5 h-5 text-violet-600" />
                  Yerleşim Kriterleri
                </h3>
                <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                  Sınav oturumunun yerleşim kurallarını ve düzenini belirleyin.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCriteriaModalOpen(false)}
                className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5">
              
              {/* Sitting Pattern Select */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider">Oturma Düzeni</label>
                <select
                  value={sittingPattern}
                  onChange={(e) => setSittingPattern(e.target.value as 'tekli' | 'ciftli')}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-extrabold text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
                >
                  <option value="tekli">Tekli Oturma Düzeni (1 Öğrenci/Sıra)</option>
                  <option value="ciftli">Çiftli Oturma Düzeni (2 Öğrenci/Sıra)</option>
                </select>
              </div>

              {/* Gender segregation (Only for ciftli) */}
              <div className={`p-4 rounded-2xl border transition-all ${
                sittingPattern === 'ciftli' 
                  ? 'bg-violet-50/20 border-violet-100 hover:bg-violet-50/40' 
                  : 'bg-slate-50/50 border-slate-100 opacity-50 cursor-not-allowed'
              }`}>
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    disabled={sittingPattern !== 'ciftli'}
                    checked={genderRuleActive && sittingPattern === 'ciftli'}
                    onChange={(e) => setGenderRuleActive(e.target.checked)}
                    className="rounded border-slate-300 text-violet-600 focus:ring-violet-500 w-4 h-4 mt-0.5"
                  />
                  <div>
                    <p className="text-xs font-extrabold text-slate-700">Kız / Erkek Yan Yana Gelmesin</p>
                    <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                      Çiftli düzende öğrencileri cinsiyetlerine göre eşleştirerek oturtur. Aynı sıraya 1 kız ve 1 erkek gelmez.
                    </p>
                  </div>
                </label>
              </div>

              {/* Cross Sitting Selector */}
              <div className="p-4 rounded-2xl border border-indigo-100 bg-indigo-50/10 hover:bg-indigo-50/20 transition-all">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={crossSittingActive}
                    onChange={(e) => setCrossSittingActive(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 mt-0.5"
                  />
                  <div>
                    <p className="text-xs font-extrabold text-slate-700">Çapraz Oturma İzni</p>
                    <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                      Dağıtım gerçekleşmezse aynı sınava giren öğrenciler çapraz oturabilir.
                    </p>
                  </div>
                </label>
              </div>

              {/* Manual Placement Selector */}
              <div className="p-4 rounded-2xl border border-blue-100 bg-blue-50/10 hover:bg-blue-50/20 transition-all">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={manualPlacementActive}
                    onChange={(e) => setManualPlacementActive(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4 mt-0.5"
                  />
                  <div>
                    <p className="text-xs font-extrabold text-slate-700">Bazı Öğrencileri El ile Yerleştir</p>
                    <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                      Belirli öğrencileri seçip istedikleri sınav salonlarına sabitleyin. Bu özellik aktif olduğunda yan tarafta özel yerleşim paneli açılır.
                    </p>
                  </div>
                </label>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-slate-100 bg-slate-50 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setIsCriteriaModalOpen(false)}
                className="px-6 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-black transition-colors cursor-pointer shadow-sm"
              >
                Kriterleri Uygula
              </button>
            </div>

          </div>
        </div>
      )}



              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 py-16">
            <Clock className="w-16 h-16 mb-4 text-slate-200 animate-pulse" />
            <p className="text-xs font-bold text-slate-600">Lütfen Bir Sınav Oturumu Seçiniz</p>
            <p className="text-[11px] text-slate-400 mt-1">
              Dönem ve yazılı bazında planlanan oturumları görmek için yukarıdaki <strong>"Oturum bilgileri"</strong> açılır butonuna tıklayınız.
            </p>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-8 shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
                <CalendarIcon className="w-6 h-6 text-violet-500" />
                Sınav Bilgileri
              </h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-600 ml-1">Eğitim Öğretim Yılı</label>
                <input 
                  type="text" 
                  value={academicYear} 
                  disabled
                  className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-500 cursor-not-allowed"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-600 ml-1">Dönem</label>
                <div className="relative">
                  <select 
                    value={term}
                    onChange={(e) => setTerm(e.target.value)}
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
                  >
                    <option value="" disabled>Dönem Seç</option>
                    {terms.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-600 ml-1">Yazılı No</label>
                <div className="relative">
                  <select 
                    value={examNo}
                    onChange={(e) => setExamNo(e.target.value)}
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
                  >
                    <option value="" disabled>No Seç</option>
                    {examNos.map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-600 ml-1">Sınav Tarihi</label>
                <div className="relative">
                  <input 
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-slate-600 ml-1">Ders Saati</label>
                <div className="relative">
                  <select 
                    value={lessonHour}
                    onChange={(e) => setLessonHour(e.target.value)}
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
                  >
                    <option value="" disabled>Saat Seç</option>
                    {lessonHours.map(h => <option key={h.value} value={h.value}>{h.label}</option>)}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
            </div>

            <hr className="border-slate-100 my-2" />
            
            <div className="flex flex-col gap-4 bg-slate-50 p-6 rounded-2xl border border-slate-100">
              <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-500" />
                Sınav Yapılacak Ders ve Şubeler
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-600 ml-1">Sınıf Seviyesi</label>
                  <div className="relative">
                    <select 
                      value={gradeLevel}
                      onChange={(e) => {
                        setGradeLevel(e.target.value);
                        setSelectedBranches([]);
                      }}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
                    >
                      <option value="" disabled>Sınıf Seviyesi Seçiniz</option>
                      {grades.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-600 ml-1">Ders</label>
                  <div className="relative">
                    <select 
                      value={selectedCourse}
                      onChange={(e) => setSelectedCourse(e.target.value)}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
                    >
                      <option value="" disabled>Ders Seçiniz</option>
                      {uniqueCourses.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>
              </div>

              {gradeLevel && (
                <div className="flex flex-col gap-2 mt-2">
                  <label className="text-xs font-bold text-slate-600 ml-1">Şubeler / Gruplar</label>
                  <div className="flex flex-wrap gap-1.5">
                    {availableBranches.map(branch => (
                      <button
                        key={branch}
                        onClick={() => toggleBranch(branch)}
                        className={`px-3 h-7 rounded-lg text-xs font-bold transition-all border ${
                          selectedBranches.includes(branch)
                            ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                            : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300"
                        }`}
                      >
                        {selectedBranches.includes(branch) && <Check className="w-3 h-3 inline-block mr-1" />}
                        {branch}
                      </button>
                    ))}
                    {availableBranches.length === 0 && (
                      <span className="text-sm text-slate-400 italic py-2">Bu seviyede şube bulunamadı.</span>
                    )}
                  </div>
                </div>
              )}

              <button
                onClick={handleAddCourseExam}
                className="mt-2 w-full h-8 bg-slate-800 hover:bg-slate-900 text-white font-extrabold rounded-lg transition-colors text-xs shadow-sm flex items-center justify-center cursor-pointer"
              >
                Ders Sınavını Ekle
              </button>
            </div>

            {examList.length > 0 && (
              <div className="flex flex-col gap-3">
                <h3 className="font-extrabold text-slate-800 text-sm">Eklenecek Ders Sınavları ({examList.length})</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {examList.map(exam => (
                    <div key={exam.id} className="bg-white border border-slate-200 p-4 rounded-2xl flex justify-between items-center shadow-sm">
                      <div className="flex flex-col">
                        <span className="font-bold text-sm text-slate-800">{exam.gradeLevel} - {exam.course}</span>
                        <span className="text-xs font-medium text-slate-500 mt-1">Şubeler: {exam.branches.join(", ")}</span>
                      </div>
                      <button 
                        onClick={() => {
                          setDeleteConfirm({
                            isOpen: true,
                            type: 'exam',
                            idToDelete: exam.id,
                            message: 'Bu ders sınavını silmek istediğinize emin misiniz?'
                          });
                        }}
                        className="text-rose-500 hover:bg-rose-50 p-2 rounded-lg transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={handleSaveSession}
              className="mt-4 w-full h-8 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-lg transition-colors shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Sınavı Kaydet
            </button>
          </div>
        </div>
      )}
      {editingSession && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl p-8 shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
                <Edit3 className="w-6 h-6 text-violet-500" />
                Sınav Yapılacak Dersleri Düzenle
              </h2>
              <button 
                onClick={() => {
                  setEditingSession(null);
                  setGradeLevel("");
                  setSelectedCourse("");
                  setSelectedBranches([]);
                }}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                <div className="flex flex-col">
                  <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Oturum Bilgileri</span>
                  <span className="font-bold text-slate-800 text-sm mt-1">{editingSession.term} • {editingSession.examNo}</span>
                </div>
                <div className="flex gap-4">
                  <div className="flex flex-col">
                    <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Tarih</span>
                    <span className="font-bold text-slate-800 text-sm mt-1">{editingSession.examDate}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-black text-slate-400 uppercase tracking-wider">Saat</span>
                    <span className="font-bold text-slate-800 text-sm mt-1">{lessonHours.find(h => h.value === editingSession.lessonHour)?.label}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            <div className="flex flex-col gap-4 bg-slate-50 p-6 rounded-2xl border border-slate-200">
              <h3 className="font-extrabold text-slate-800 text-sm mb-2">Yeni Ders Sınavı Ekle</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-600 ml-1">Sınıf Seviyesi</label>
                  <div className="relative">
                    <select 
                      value={gradeLevel}
                      onChange={(e) => {
                        setGradeLevel(e.target.value);
                        setSelectedBranches([]);
                      }}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 cursor-pointer"
                    >
                      <option value="" disabled>Seviye Seçiniz</option>
                      {grades.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-slate-600 ml-1">Ders</label>
                  <div className="relative">
                    <select 
                      value={selectedCourse}
                      onChange={(e) => setSelectedCourse(e.target.value)}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 cursor-pointer"
                    >
                      <option value="" disabled>Ders Seçiniz</option>
                      {uniqueCourses.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>
              </div>

              {gradeLevel && (
                <div className="flex flex-col gap-2 mt-2">
                  <label className="text-xs font-bold text-slate-600 ml-1">Şubeler / Gruplar</label>
                  <div className="flex flex-wrap gap-1.5">
                    {availableBranches.map(branch => (
                      <button
                        key={branch}
                        onClick={() => toggleBranch(branch)}
                        className={`px-3 h-7 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                          selectedBranches.includes(branch)
                            ? "bg-indigo-50 border-indigo-200 text-indigo-700"
                            : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300"
                        }`}
                      >
                        {selectedBranches.includes(branch) && <Check className="w-3 h-3 inline-block mr-1" />}
                        {branch}
                      </button>
                    ))}
                    {availableBranches.length === 0 && (
                      <span className="text-sm text-slate-400 italic py-2">Bu seviyede şube bulunamadı.</span>
                    )}
                  </div>
                </div>
              )}

              <button
                onClick={handleAddCourseExamToEdit}
                className="mt-2 w-full h-8 bg-slate-800 hover:bg-slate-900 text-white font-extrabold rounded-lg transition-colors text-xs shadow-sm cursor-pointer flex items-center justify-center"
              >
                Ders Sınavını Ekle
              </button>
            </div>

            {editingExamList.length > 0 ? (
              <div className="flex flex-col gap-3">
                <h3 className="font-extrabold text-slate-800 text-sm">Ders Sınavları ({editingExamList.length})</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {editingExamList.map(exam => (
                    <div key={exam.id} className="bg-white border border-slate-200 p-4 rounded-2xl flex justify-between items-center shadow-sm">
                      <div className="flex flex-col">
                        <span className="font-bold text-sm text-slate-800">{exam.gradeLevel} - {exam.course}</span>
                        <span className="text-xs font-medium text-slate-500 mt-1">Şubeler: {exam.branches.join(", ")}</span>
                      </div>
                      <button 
                        onClick={() => {
                          setDeleteConfirm({
                            isOpen: true,
                            type: 'editExam',
                            idToDelete: exam.id,
                            message: 'Bu ders sınavını silmek istediğinize emin misiniz?'
                          });
                        }}
                        className="text-rose-500 hover:bg-rose-50 p-2 rounded-lg transition-colors cursor-pointer"
                        title="Ders Sınavını Çıkar"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center p-6 bg-slate-50 rounded-2xl border border-slate-100 text-slate-400 font-medium text-sm">
                Bu oturuma eklenmiş ders sınavı bulunmuyor.
              </div>
            )}

            <div className="flex gap-4 mt-2">
              <button
                onClick={() => {
                  setEditingSession(null);
                  setGradeLevel("");
                  setSelectedCourse("");
                  setSelectedBranches([]);
                }}
                className="flex-1 h-8 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-lg border border-slate-200 transition-colors cursor-pointer flex items-center justify-center"
              >
                İptal
              </button>
              <button
                onClick={handleSaveEditedSession}
                className="flex-[2] h-8 bg-violet-600 hover:bg-violet-700 text-white font-black text-xs rounded-lg transition-colors shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Değişiklikleri Kaydet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Soru Yükleme Modalı */}
      {uploadModalState.isOpen && uploadModalState.examData && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-[32px] w-full max-w-lg p-8 shadow-2xl flex flex-col gap-6 animate-slide-up border border-slate-100">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
                  <Upload className="w-5 h-5 text-orange-600" />
                  Sınav Soruları Yükle
                </h2>
                <p className="text-xs font-bold text-slate-400 mt-0.5">
                  {uploadModalState.examData.gradeLevel} • {uploadModalState.examData.courseName} Sınavı
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUploadModalState({ isOpen: false, examKey: null, examData: null })}
                className="p-2 hover:bg-slate-50 text-slate-400 hover:text-slate-600 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content / Upload Area */}
            <div className="space-y-4">
              {uploadedQuestions[uploadModalState.examKey!] ? (
                /* Already Uploaded State */
                <div className="p-5 bg-orange-50/40 border border-orange-200 rounded-2xl flex flex-col items-center text-center gap-3">
                  <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center animate-bounce">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-700">Yüklenmiş Sınav Sorusu</h4>
                    <p className="text-xs font-extrabold text-orange-700 mt-1 max-w-[320px] truncate mx-auto">
                      {uploadedQuestions[uploadModalState.examKey!].fileName}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Yüklenme Tarihi: {uploadedQuestions[uploadModalState.examKey!].uploadedAt}
                    </p>
                  </div>
                  <div className="flex gap-2 mt-2 w-full">
                    <button
                      type="button"
                      onClick={() => {
                        alert(`"${uploadedQuestions[uploadModalState.examKey!].fileName}" dosyası indiriliyor...`);
                      }}
                      className="flex-1 h-9 bg-white border border-orange-200 hover:bg-orange-50 text-orange-700 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-2xs active:scale-[0.98] cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>İndir</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClearQuestions(uploadModalState.examKey!)}
                      className="flex-1 h-9 bg-rose-50 border border-rose-100 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-2xs active:scale-[0.98] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Soru Dosyasını Sil</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Drag & Drop Upload Zone */
                <div
                  onDragEnter={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragActive(true);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragActive(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragActive(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragActive(false);
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      setSelectedFile(e.dataTransfer.files[0]);
                    }
                  }}
                  className={`border-2 border-dashed rounded-[24px] p-8 text-center transition-all flex flex-col items-center justify-center gap-3 relative min-h-[180px] ${
                    dragActive 
                      ? 'border-orange-500 bg-orange-50/20 shadow-inner' 
                      : selectedFile 
                        ? 'border-emerald-400 bg-emerald-50/10' 
                        : 'border-slate-200 bg-slate-50/40 hover:bg-white hover:border-slate-300'
                  }`}
                >
                  <input
                    type="file"
                    id="exam-questions-file-picker"
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setSelectedFile(e.target.files[0]);
                      }
                    }}
                  />
                  
                  {selectedFile ? (
                    <>
                      <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
                        <FileText className="w-6 h-6" />
                      </div>
                      <div className="max-w-[320px]">
                        <p className="text-xs font-black text-slate-800 truncate">{selectedFile.name}</p>
                        <p className="text-[10px] text-slate-400 mt-1">
                          Boyut: {(selectedFile.size / 1024).toFixed(1)} KB • Tür: {selectedFile.type || "Bilinmiyor"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedFile(null);
                        }}
                        className="text-rose-500 hover:text-rose-600 text-[10px] font-black underline cursor-pointer relative z-25 mt-1"
                      >
                        Dosyayı Çıkar
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center group-hover:text-slate-500">
                        <Upload className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-slate-700">
                          Dosyayı buraya sürükleyin veya <span className="text-orange-600 underline">tıklayın</span>
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1.5">
                          Desteklenen formatlar: PDF, Word (doc, docx), Excel, Görsel (.png, .jpg)
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Alert info if no file selected */}
            {!uploadedQuestions[uploadModalState.examKey!] && !selectedFile && (
              <div className="p-3.5 bg-slate-50 rounded-xl flex items-start gap-2.5 border border-slate-150">
                <AlertCircle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <p className="text-[10px] font-bold text-slate-500 leading-normal">
                  Seçilen sınıf ve ders düzeyine ait resmi soru kâğıdı veya kitapçık PDF/Word belgesini yükleyiniz. Dosya, bu ortak sınavın soru arşivi olarak kaydedilecektir.
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={() => setUploadModalState({ isOpen: false, examKey: null, examData: null })}
                className="flex-1 h-11 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Kapat
              </button>
              
              {!uploadedQuestions[uploadModalState.examKey!] && (
                <button
                  type="button"
                  disabled={!selectedFile}
                  onClick={() => {
                    if (selectedFile) {
                      handleSaveQuestions(uploadModalState.examKey!, selectedFile.name);
                      setUploadModalState({ isOpen: false, examKey: null, examData: null });
                      setSelectedFile(null);
                    }
                  }}
                  className={`flex-1 h-11 font-black rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 shadow-sm ${
                    selectedFile 
                      ? 'bg-orange-600 hover:bg-orange-700 text-white cursor-pointer active:scale-[0.98]' 
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Save className="w-4 h-4" />
                  <span>Soruları Kaydet</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm.isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-[32px] w-full max-w-sm p-6 shadow-xl flex flex-col items-center text-center animate-slide-up">
            <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mb-4">
              <Trash2 className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-black text-slate-800 mb-2">Silme Onayı</h2>
            <p className="text-sm font-medium text-slate-500 mb-6">{deleteConfirm.message}</p>
            <div className="flex gap-3 w-full">
              <button
                onClick={() => setDeleteConfirm({ isOpen: false, type: 'session', idToDelete: null, message: '' })}
                className="flex-1 h-12 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                onClick={confirmDeleteAction}
                className="flex-1 h-12 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition-colors shadow-sm cursor-pointer"
              >
                Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
