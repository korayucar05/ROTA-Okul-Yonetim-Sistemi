import React, { useState, useEffect, Component } from "react";
import { Loader2, Sparkles } from "lucide-react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Dashboard from "./components/Dashboard";
import StudentModule from "./components/StudentModule";
import TeacherModule from "./components/TeacherModule";
import CourseModule from "./components/CourseModule";
import SchedulePlannerModule from "./components/SchedulePlannerModule";
import AnnouncementModule from "./components/AnnouncementModule";
import SettingsModule from "./components/SettingsModule";
import SchoolInfoModule from "./components/SchoolInfoModule";
import HumanResourcesModule from "./components/HumanResourcesModule";
import CommitteesModule from "./components/CommitteesModule";
import AcademicCalendarModule from "./components/AcademicCalendarModule";
import GlobalRemindersOverlay from "./components/GlobalRemindersOverlay";
import LocalDatabaseModule from "./components/LocalDatabaseModule";
import MessagesModule from "./components/MessagesModule";
import ExamPrepareModule from "./components/ExamPrepareModule";
import ExamAnalysisModule from "./components/ExamAnalysisModule";
import GoogleFormsModule from "./components/GoogleFormsModule";
import ExamToolsModule from "./components/ExamToolsModule";
import MessageToolsModule from "./components/MessageToolsModule";
import VoiceMessagesModule from "./components/VoiceMessagesModule";
import ExamResultsWhatsAppModal from "./components/ExamResultsWhatsAppModal";
import DutyInfoModule from "./components/DutyInfoModule";
import BehaviorModule from "./components/BehaviorModule";
import DisciplineModule from "./components/DisciplineModule";
import KelebekSystemAModule from "./components/KelebekSystemAModule";
import KelebekSystemBModule from "./components/KelebekSystemBModule";
import ClassesModule from "./components/ClassesModule";
import TestExamPreparer from "./components/TestExamPreparer";

import {
  initialStudents,

  initialTeachers,
  initialCourses,
  initialAnnouncements,
  initialDashboardStats,
} from "./data";
import { Student, Teacher, Course, Announcement, Classroom } from "./types";
import StudentRegisterForm from "./components/StudentRegisterForm";
import backupSeed from "./seed/backupSeed";

class ErrorBoundary extends Component<{children: React.ReactNode}, {hasError: boolean; error: any}> {
  props!: { children: React.ReactNode };
  state = { hasError: false, error: null as any };

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
    try {
      localStorage.setItem("last_error", error?.message || String(error));
      localStorage.setItem("last_error_stack", error?.stack || "no stack");
    } catch (e) {
      console.error(e);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-10 bg-rose-50 text-rose-800 font-bold h-screen flex flex-col gap-4">
          <h2>Uygulamada bir hata oluştu:</h2>
          <pre className="bg-white p-4 rounded-xl text-xs overflow-auto shadow-sm border border-rose-200">
            {this.state.error?.message || String(this.state.error)}
            <br />
            {this.state.error?.stack}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [hasError, setHasError] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const handleErr = (e: ErrorEvent) => {
      setHasError(true);
      setErrorMsg(e.error?.message || e.message);
    };
    window.addEventListener("error", handleErr);
    return () => window.removeEventListener("error", handleErr);
  }, []);

  const [activeTab, setActiveTab] = useState("dashboard");

  // Check if we are in Student Self Registration Mode via QR scan or URL param
  const [isSelfRegister, setIsSelfRegister] = useState(false);

  useEffect(() => {
    const handleUrlCheck = () => {
      const searchParams = new URLSearchParams(window.location.search);
      if (
        searchParams.get("mode") === "student-register" ||
        window.location.hash.includes("student-register")
      ) {
        setIsSelfRegister(true);
      }
      
      if (searchParams.get("teacher") || searchParams.get("addRecord")) {
        setActiveTab("behavior");
      }
    };
    handleUrlCheck();
    window.addEventListener("hashchange", handleUrlCheck);
    return () => window.removeEventListener("hashchange", handleUrlCheck);
  }, []);

  const [isDbLoading, setIsDbLoading] = useState(true);
  const [students, setStudents] = useState<Student[]>(initialStudents);
  const [teachers, setTeachers] = useState<Teacher[]>(initialTeachers);
  const [courses, setCourses] = useState<Course[]>(initialCourses);
  const [classrooms, rawSetClassrooms] = useState<Classroom[]>([]);
  const [customCreatedCourses, setCustomCreatedCourses] = useState<any[]>([]);

  const setClassrooms = (
    val: Classroom[] | ((prev: Classroom[]) => Classroom[])
  ) => {
    rawSetClassrooms((prev) => {
      const next = typeof val === "function" ? val(prev) : val;
      return next.map((cls) => {
        const is11A =
          cls &&
          cls.name &&
          (cls.name.trim() === "11-A" ||
            cls.name.trim() === "11 A" ||
            cls.name.trim() === "11A");
        if (is11A && cls.assignedCourses) {
          return {
            ...cls,
            assignedCourses: cls.assignedCourses.filter((ac) => {
              if (!ac || !ac.courseName) return true;
              const lowerName = ac.courseName.toLowerCase();
              return (
                !lowerName.includes("seçmeli ingilizce") &&
                !lowerName.includes("s. ingilizce")
              );
            }),
          };
        }
        return cls;
      });
    });
  };

  const [announcements, setAnnouncements] =
    useState<Announcement[]>(initialAnnouncements);
  const [stats, setStats] = useState(initialDashboardStats);

  // Load from localforage and Firestore on mount, migrating from localStorage if needed
  useEffect(() => {
    async function initDB() {
      try {
        const lf = (await import("localforage")).default;

        // 2026-07-07 yedek dosyasındaki gerçek okul verilerini ilk açılışta sisteme yükle.
        // Böylece Öğretmenler, Öğrenciler, Sınıflar ve Dersler modülleri boş gelmez.
        const backupSeedVersion = "backup_seed_20260707_v1";
        const shouldApplyBackupSeed = localStorage.getItem(backupSeedVersion) !== "true";

        if (shouldApplyBackupSeed) {
          const seededStudents = [...((backupSeed as any).school_students || [])] as Student[];
          const seededTeachers = [...((backupSeed as any).school_teachers || [])] as Teacher[];
          const seededClassrooms = [...((backupSeed as any).school_classrooms || [])] as Classroom[];
          const seededCourses = [...((backupSeed as any).school_courses || [])] as Course[];
          const seededCustomCourses = [...((backupSeed as any).custom_created_courses || [])];

          setStudents(seededStudents);
          setTeachers(seededTeachers);
          setClassrooms(seededClassrooms);
          setCourses(seededCourses);
          setCustomCreatedCourses(seededCustomCourses);

          await lf.setItem("school_students", seededStudents);
          await lf.setItem("school_teachers", seededTeachers);
          await lf.setItem("school_classrooms", seededClassrooms);
          await lf.setItem("school_courses", seededCourses);
          await lf.setItem("custom_created_courses", seededCustomCourses);

          const backupLocalStorageKeys = [
            "school_students",
            "school_teachers",
            "school_classrooms",
            "school_courses",
            "custom_created_courses",
            "school_timetable",
            "school_timetable_by_day",
            "school_info_a_profile",
            "schoolName",
            "selected_electives_pool",
            "custom_electives_pool",
            "school_timeline",
            "school_weekly_schedule_v2",
            "curriculum_schedule_matrix",
            "curriculum_passive_cells",
            "teacher_passive_slots_v2",
            "curriculum_teacher_off_days",
            "curriculum_avoid_gaps",
            "curriculum_prioritize_blocks",
            "curriculum_max_hours_per_day",
            "curriculum_selected_engine_algo",
          ];

          backupLocalStorageKeys.forEach((key) => {
            const value = (backupSeed as any)[key];
            if (value !== undefined) {
              try {
                localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
              } catch (e) {
                console.warn(`Yedek veri localStorage'a yazılamadı: ${key}`, e);
              }
            }
          });

          try {
            localStorage.setItem("teachers_cleared_v4", "true");
            localStorage.setItem("courses_cleared_v1", "true");
            localStorage.setItem("classrooms_cleared_v1", "true");
            localStorage.setItem(backupSeedVersion, "true");
          } catch (e) {
            console.warn("Yedek veri işaretleyici yazılamadı", e);
          }

          setStats((prev) => ({
            ...prev,
            totalStudents: seededStudents.length,
            activeStudents: seededStudents.filter((s: any) => !s.status || s.status === "Aktif").length || seededStudents.length,
            totalTeachers: seededTeachers.length,
            totalClasses: seededClassrooms.length,
          }));

          setIsDbLoading(false);
          return;
        }

        // Fetch from Firestore first
        let fsStudents: any[] = [];
        let fsTeachers: any[] = [];
        let fsCourses: any[] = [];
        let fsClassrooms: any[] = [];
        let fsCustomCourses: any[] = [];

        try {
          const { fetchCollectionFromFirestore } = await import("./lib/firebase");
          fsStudents = await fetchCollectionFromFirestore("students");
          fsTeachers = await fetchCollectionFromFirestore("teachers");
          fsCourses = await fetchCollectionFromFirestore("courses");
          fsClassrooms = await fetchCollectionFromFirestore("classrooms");
          fsCustomCourses = await fetchCollectionFromFirestore("customCreatedCourses");
        } catch (err) {
          console.error("Failed to fetch from Firestore, will fallback to local DB:", err);
        }

        // Students
        if (fsStudents && fsStudents.length > 0) {
          setStudents(fsStudents);
          await lf.setItem("school_students", fsStudents);
        } else {
          const lfStudents = await lf.getItem("school_students");
          if (lfStudents) {
            setStudents(lfStudents as Student[]);
          } else {
            const lsStudents = localStorage.getItem("school_students");
            if (lsStudents) {
              const parsed = JSON.parse(lsStudents);
              setStudents(parsed);
              await lf.setItem("school_students", parsed);
            }
          }
        }

        // Teachers
        if (fsTeachers && fsTeachers.length > 0) {
          setTeachers(fsTeachers);
          await lf.setItem("school_teachers", fsTeachers);
        } else {
          const lfTeachers = await lf.getItem("school_teachers");
          if (lfTeachers) {
            setTeachers(lfTeachers as Teacher[]);
          } else {
            const cleared = localStorage.getItem("teachers_cleared_v4");
            if (!cleared) {
              setTeachers([]);
              try { localStorage.setItem("teachers_cleared_v4", "true"); } catch (e) {}
            } else {
              const lsTeachers = localStorage.getItem("school_teachers");
              if (lsTeachers) {
                const parsed = JSON.parse(lsTeachers);
                setTeachers(parsed);
                await lf.setItem("school_teachers", parsed);
              }
            }
          }
        }

        // Courses
        if (fsCourses && fsCourses.length > 0) {
          setCourses(fsCourses);
          await lf.setItem("school_courses", fsCourses);
        } else {
          const lfCourses = await lf.getItem("school_courses");
          if (lfCourses) {
            setCourses(lfCourses as Course[]);
          } else {
            const cleared = localStorage.getItem("courses_cleared_v1");
            if (!cleared) {
              setCourses([]);
              try { localStorage.setItem("courses_cleared_v1", "true"); } catch (e) {}
            } else {
              const lsCourses = localStorage.getItem("school_courses");
              if (lsCourses) {
                const parsed = JSON.parse(lsCourses);
                setCourses(parsed);
                await lf.setItem("school_courses", parsed);
              }
            }
          }
        }

        // Classrooms
        if (fsClassrooms && fsClassrooms.length > 0) {
          setClassrooms(fsClassrooms);
          await lf.setItem("school_classrooms", fsClassrooms);
        } else {
          const lfClassrooms = await lf.getItem("school_classrooms");
          if (lfClassrooms) {
            setClassrooms(lfClassrooms as Classroom[]);
          } else {
            const cleared = localStorage.getItem("classrooms_cleared_v1");
            if (!cleared) {
              setClassrooms([]);
              try { localStorage.setItem("classrooms_cleared_v1", "true"); } catch (e) {}
            } else {
              const lsClassrooms = localStorage.getItem("school_classrooms");
              if (lsClassrooms) {
                const parsed = JSON.parse(lsClassrooms);
                setClassrooms(parsed);
                await lf.setItem("school_classrooms", parsed);
              }
            }
          }
        }

        // Announcements
        const lfAnnouncements = await lf.getItem("school_announcements");
        if (lfAnnouncements) {
          setAnnouncements(lfAnnouncements as Announcement[]);
        }

        // Custom Created Courses
        if (fsCustomCourses && fsCustomCourses.length > 0) {
          setCustomCreatedCourses(fsCustomCourses);
          await lf.setItem("custom_created_courses", fsCustomCourses);
        } else {
          const lfCustomCourses = await lf.getItem("custom_created_courses");
          if (lfCustomCourses) {
            setCustomCreatedCourses(lfCustomCourses as any[]);
          } else {
            const lsCustomCourses = localStorage.getItem("custom_created_courses");
            if (lsCustomCourses) {
              const parsed = JSON.parse(lsCustomCourses);
              setCustomCreatedCourses(parsed);
              await lf.setItem("custom_created_courses", parsed);
            }
          }
        }
      } catch (e) {
        console.error("DB Init Error:", e);
      } finally {
        setIsDbLoading(false);
      }
    }
    initDB();
  }, []);

  // Write state modifications to localforage (asynchronous DB) and Firestore
  useEffect(() => {
    if (isDbLoading) return;
    import("localforage").then((lf) => {
      lf.default.setItem("school_students", students).catch(e => console.error(e));
      try { localStorage.setItem("school_students", JSON.stringify(students)); } catch (e) {}
    });

    import("./lib/firebase").then(({ syncCollectionToFirestore }) => {
      syncCollectionToFirestore("students", students).catch(e => console.error(e));
    });
  }, [students, isDbLoading]);

  useEffect(() => {
    if (isDbLoading) return;
    import("localforage").then((lf) => {
      lf.default.setItem("school_teachers", teachers).catch(e => console.error(e));
      try { localStorage.setItem("school_teachers", JSON.stringify(teachers)); } catch (e) {}
    });

    import("./lib/firebase").then(({ syncCollectionToFirestore }) => {
      syncCollectionToFirestore("teachers", teachers).catch(e => console.error(e));
    });
  }, [teachers, isDbLoading]);

  useEffect(() => {
    if (isDbLoading) return;
    import("localforage").then((lf) => {
      lf.default.setItem("school_courses", courses).catch(e => console.error(e));
      try { localStorage.setItem("school_courses", JSON.stringify(courses)); } catch (e) {}
    });

    import("./lib/firebase").then(({ syncCollectionToFirestore }) => {
      syncCollectionToFirestore("courses", courses).catch(e => console.error(e));
    });
  }, [courses, isDbLoading]);

  useEffect(() => {
    if (isDbLoading) return;
    import("localforage").then((lf) => {
      lf.default.setItem("school_classrooms", classrooms).catch(e => console.error(e));
      try { localStorage.setItem("school_classrooms", JSON.stringify(classrooms)); } catch (e) {}
    });

    import("./lib/firebase").then(({ syncCollectionToFirestore }) => {
      syncCollectionToFirestore("classrooms", classrooms).catch(e => console.error(e));
    });
  }, [classrooms, isDbLoading]);

  useEffect(() => {
    if (isDbLoading) return;
    import("localforage").then((lf) => {
      lf.default.setItem("custom_created_courses", customCreatedCourses).catch(e => console.error(e));
      try { localStorage.setItem("custom_created_courses", JSON.stringify(customCreatedCourses)); } catch (e) {}
    });

    import("./lib/firebase").then(({ syncCollectionToFirestore }) => {
      syncCollectionToFirestore("customCreatedCourses", customCreatedCourses).catch(e => console.error(e));
    });
  }, [customCreatedCourses, isDbLoading]);

  useEffect(() => {
    if (isDbLoading) return;
    import("localforage").then((lf) => {
      lf.default.setItem("school_announcements", announcements).catch(e => console.error(e));
    });
  }, [announcements, isDbLoading]);

  useEffect(() => {
    // Migration: ensure all class names and student classrooms have hyphens (e.g. 12 - A)
    // Also format the existing data and sort teachers and classes
    const migratedStr = localStorage.getItem("migrated_hyphens_v3");
    if (!migratedStr) {
      setClassrooms(prev => {
        const mapped = prev.map(c => {
          let newName = c.name.replace(/^-\s*/, "").replace(/(\d+)\s*-?\s*([A-Za-z]+)/g, "$1 - $2").replace(/\s*-\s*/g, " - ");
          return { ...c, name: newName };
        });
        return mapped.sort((a, b) => {
          const getGradeLevel = (lvl: string) => {
            const match = lvl.match(/(\d+)/);
            return match ? parseInt(match[1], 10) : 99;
          };
          const levelA = getGradeLevel(a.level);
          const levelB = getGradeLevel(b.level);
          if (levelA !== levelB) return levelA - levelB;
          return a.name.localeCompare(b.name, "tr", { numeric: true, sensitivity: "base" });
        });
      });
      setStudents(prev => prev.map(s => {
        if (!s.classroom) return s;
        let newClassroom = s.classroom.replace(/^-\s*/, "").replace(/(\d+)\s*-?\s*([A-Za-z]+)/g, "$1 - $2").replace(/\s*-\s*/g, " - ");
        return { ...s, classroom: newClassroom };
      }));
      setCourses(prev => prev.map(c => {
         if (!c.classroom) return c;
         let newClassroom = c.classroom.replace(/^-\s*/, "").replace(/(\d+)\s*-?\s*([A-Za-z]+)/g, "$1 - $2").replace(/\s*-\s*/g, " - ");
         return { ...c, classroom: newClassroom };
      }));
      setTeachers(prev => {
        return [...prev].sort((a, b) => a.name.localeCompare(b.name, "tr", { sensitivity: "base" }));
      });
      try { localStorage.setItem("migrated_hyphens_v3", "true"); } catch (e) {}
    }

    // Forcefully remove old distribution plans and slot statuses to start completely clean!
    const hddCleared = localStorage.getItem("hdd_plan_cleared_v10");
    if (!hddCleared) {
      localStorage.removeItem("hdd_schedule_data");
      localStorage.removeItem("hdd_slot_status");
      try { localStorage.setItem("hdd_plan_cleared_v10", "true"); } catch (e) {}
    }
  }, []);

  useEffect(() => {
    // Migration: Remove METİN TAHLİLLERİ and SEÇMELİ İKİNCİ YABANCI DİL from 10th grade compulsory/common courses if present
    const migratedCompulsory10 = localStorage.getItem("migrated_compulsory_10_v2");
    if (!migratedCompulsory10) {
      setClassrooms(prev => {
        return prev.map(c => {
          if (c.level === "10. Sınıf") {
            const filteredAssigned = (c.assignedCourses || []).filter(ac => {
              if (!ac || !ac.courseName) return false;
              const nameLower = ac.courseName.toUpperCase()
                .replace(/I/g, "I")
                .replace(/ı/g, "I")
                .replace(/İ/g, "I");
              
              const isTargetDeleted = 
                nameLower.includes("METIN TAHLIL") || 
                nameLower.includes("IKINCI YABANCI");
              return !isTargetDeleted;
            });
            return { ...c, assignedCourses: filteredAssigned };
          }
          return c;
        });
      });
      
      setCourses(prev => {
        return prev.filter(c => {
          if (!c || !c.name) return false;
          const is10thClass = c.classroom && (c.classroom.startsWith("10") || c.classroom.includes("10-") || c.classroom.includes("10 -"));
          if (is10thClass) {
            const nameLower = c.name.toUpperCase()
              .replace(/I/g, "I")
              .replace(/ı/g, "I")
              .replace(/İ/g, "I");
            
            const isTargetDeleted = 
              nameLower.includes("METIN TAHLIL") || 
              nameLower.includes("IKINCI YABANCI");
            if (isTargetDeleted) {
              return false;
            }
          }
          return true;
        });
      });

      try { localStorage.setItem("migrated_compulsory_10_v2", "true"); } catch(e) {}
    }
  }, []);

  useEffect(() => {
    const migratedRehberlik = localStorage.getItem("migrated_rehberlik_v1");
    if (!migratedRehberlik) {
      setClassrooms(prevClassrooms => {
        let changed = false;
        const updated = prevClassrooms.map(c => {
          const hasRehberlik = (c.assignedCourses || []).some(
            ac => ac && ac.courseName && ac.courseName.toLowerCase().includes("rehberlik")
          );
          if (!hasRehberlik) {
            changed = true;
            const matched = teachers.find(t => t && (t.branch || "").toLowerCase().includes("rehber"));
            const teacherId = matched ? matched.id : "";
            const teacherName = matched ? matched.name : "Belirtilmedi";
            return {
              ...c,
              assignedCourses: [
                ...(c.assignedCourses || []),
                {
                  courseName: "Rehberlik",
                  teacherId,
                  teacherName,
                  weeklyHours: 1,
                }
              ]
            };
          }
          return c;
        });

        if (changed) {
          // Add corresponding global courses
          setCourses(prevCourses => {
            const newCourses = [...prevCourses];
            updated.forEach((c) => {
              const hasGlobalCourse = prevCourses.some(
                gc => gc.classroom === c.name && gc.name && gc.name.toLowerCase().includes("rehberlik")
              );
              if (!hasGlobalCourse) {
                const matched = teachers.find(t => t && (t.branch || "").toLowerCase().includes("rehber"));
                const teacherId = matched ? matched.id : "";
                const teacherName = matched ? matched.name : "Belirtilmedi";
                newCourses.push({
                  id: `CRS-REH-${c.name}-${Date.now()}`,
                  name: "Rehberlik",
                  code: `REH-${c.name}`,
                  classroom: c.name,
                  teacherId,
                  teacherName,
                  schedule: "Haftalık 1 Saat",
                  studentCount: 24,
                });
              }
            });
            return newCourses;
          });
          return updated;
        }
        return prevClassrooms;
      });
      try { localStorage.setItem("migrated_rehberlik_v1", "true"); } catch(e) {}
    }
  }, [teachers]);

  // Dynamically calculate and synchronize KPI counts as student/teacher collections change
  useEffect(() => {
    const validStudents = (students || []).filter(Boolean);
    const validTeachers = (teachers || []).filter(Boolean);
    const validClassrooms = (classrooms || []).filter(Boolean);
    const validCourses = (courses || []).filter(Boolean);

    const totalCount = validStudents.length;
    const activeCount = validStudents.filter((s) => s.status === "Aktif").length;

    // Average GPA calculation
    const avgGpa =
      totalCount > 0
        ? validStudents.reduce(
            (acc, current) => acc + (current.gpa ?? current.oob ?? 0),
            0,
          ) / totalCount
        : 0;

    setStats((prev) => ({
      ...prev,
      totalStudents: totalCount,
      activeStudents: activeCount,
      totalTeachers: validTeachers.length,
      totalClasses: validClassrooms.length,
      gpaAverage: avgGpa,
    }));
  }, [students, teachers, courses, classrooms]);

  // Main UI selector mapping
  const renderTabContent = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <Dashboard
            stats={stats}
            students={students}
            teachers={teachers}
            courses={courses}
            setActiveTab={setActiveTab}
            setTeachers={setTeachers}
            announcements={announcements}
            setAnnouncements={setAnnouncements}
          />
        );
      case "school-info":
        return <SchoolInfoModule />;
      case "human-resources":
        return (
          <HumanResourcesModule
            students={students}
            setStudents={setStudents}
            teachers={teachers}
            setTeachers={setTeachers}
            initialSubTab="teachers"
          />
        );
      case "students":
        return (
          <HumanResourcesModule
            students={students}
            setStudents={setStudents}
            teachers={teachers}
            setTeachers={setTeachers}
            initialSubTab="students"
          />
        );
      case "teachers":
        return (
          <HumanResourcesModule
            students={students}
            setStudents={setStudents}
            teachers={teachers}
            setTeachers={setTeachers}
            initialSubTab="teachers"
          />
        );
      case "schedule-planner":
        return (
          <ErrorBoundary>
            <SchedulePlannerModule 
              teachers={teachers} 
              classrooms={classrooms}
              courses={courses}
            />
          </ErrorBoundary>
        );
      case "classes":
        return (
          <ErrorBoundary>
            <ClassesModule
              classrooms={classrooms}
              setClassrooms={setClassrooms}
              teachers={teachers}
              courses={courses}
              setCourses={setCourses}
              students={students}
              customCreatedCourses={customCreatedCourses}
              setCustomCreatedCourses={setCustomCreatedCourses}
            />
          </ErrorBoundary>
        );
      case "courses":
        return (
          <ErrorBoundary>
            <CourseModule
              courses={courses}
              setCourses={setCourses}
              teachers={teachers}
              classrooms={classrooms}
              setClassrooms={setClassrooms}
              students={students}
              displayMode="courses"
              customCreatedCourses={customCreatedCourses}
              setCustomCreatedCourses={setCustomCreatedCourses}
            />
          </ErrorBoundary>
        );
      case "committees":
        return <CommitteesModule teachers={teachers} />;
      case "academic-calendar":
        return <AcademicCalendarModule />;
      case "exam-tools":
        return <ExamToolsModule />;
      case "message-tools":
        return <MessageToolsModule />;
      case "database":
        return <LocalDatabaseModule />;
      case "duty-info":
        return (
          <ErrorBoundary>
            <DutyInfoModule teachers={teachers} />
          </ErrorBoundary>
        );
      case "announcements":
        return (
          <AnnouncementModule
            announcements={announcements}
            setAnnouncements={setAnnouncements}
          />
        );
      case "messages":
        return <MessagesModule />;
      case "whatsapp":
        return (
          <>
            <ExamAnalysisModule />
            <ExamResultsWhatsAppModal onClose={() => setActiveTab("exam-analysis")} />
          </>
        );
      case "voice-messages":
        return <VoiceMessagesModule />;
      case "settings":
        return <SettingsModule stats={stats} setStats={setStats} />;
      case "exam-prepare":
        return <ExamPrepareModule setAppActiveTab={setActiveTab} />;
      case "exam-analysis":
        return <ExamAnalysisModule />;
      case "google-forms":
        return <GoogleFormsModule />;
      case "behavior":
        return <BehaviorModule students={students} teachers={teachers} />;
      case "behavior-definitions":
        return (
          <ErrorBoundary>
            <BehaviorModule
              students={students}
              teachers={teachers}
              initialFilterType="Davranışlar / Ödüller - Yaptırımlar"
              hideFilterHeader={true}
            />
          </ErrorBoundary>
        );
      case "guidance":
        return <div className="p-8 text-slate-500 font-medium">Rehberlik modülü yapım aşamasındadır.</div>;
      case "discipline":
        return <DisciplineModule />;
      case "kelebek-a":
        return <KelebekSystemAModule students={students} courses={courses} />;
      case "kelebek-b":
        return <KelebekSystemBModule students={students} courses={courses} classrooms={classrooms} customCreatedCourses={customCreatedCourses} />;
      case "test":
        return <TestExamPreparer />;
      default:
        return (
          <div className="flex flex-col items-center justify-center p-12 text-slate-400 font-medium">
            <p>Bölüm bulunamadı.</p>
          </div>
        );
    }
  };

  if (hasError) {
    return <div className="p-10 text-rose-600 font-bold bg-white h-screen">Bir hata oluştu: {errorMsg}</div>;
  }

  if (isSelfRegister) {
    return <StudentRegisterForm />;
  }

  if (isDbLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50 text-slate-800">
        <div className="flex flex-col items-center gap-4 animate-pulse">
          <Loader2 className="w-10 h-10 animate-spin text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Veritabanı Başlatılıyor...</h2>
          <p className="text-xs text-slate-400">Verileriniz senkronize ediliyor, lütfen bekleyin.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen bg-slate-50 text-slate-800 overflow-hidden font-sans antialiased print:h-auto print:w-auto print:overflow-visible print:bg-white">
      {/* Interactive left sidebar */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main viewport segment */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden h-full print:h-auto print:w-full print:overflow-visible print:block bg-slate-50">
        {/* Global top navigation Header */}
        <Header 
          title={activeTab} 
          onMenuClick={() => window.dispatchEvent(new CustomEvent("toggle-sidebar"))} 
        />

        {/* Selected workspace viewing panel */}
        <main className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 print:h-auto print:overflow-visible print:static print:block">
          <div className="p-4 md:p-6 lg:p-8 animate-fadeIn duration-200 print:h-auto print:overflow-visible print:block">
            {renderTabContent()}
          </div>
        </main>
      </div>

      {/* App-wide global overlays */}
      <GlobalRemindersOverlay />
    </div>
  );
}
