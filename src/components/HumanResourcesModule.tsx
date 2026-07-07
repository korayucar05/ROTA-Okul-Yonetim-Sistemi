import React, { useState, useRef, useEffect } from "react";
import {
  Users,
  GraduationCap,
  Plus,
  ChevronDown,
  QrCode,
  UploadCloud,
  FileSpreadsheet,
  DownloadCloud,
} from "lucide-react";
import StudentModule from "./StudentModule";
import TeacherModule from "./TeacherModule";
import { Student, Teacher } from "../types";

interface HumanResourcesModuleProps {
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  teachers: Teacher[];
  setTeachers: React.Dispatch<React.SetStateAction<Teacher[]>>;
  initialSubTab?: "teachers" | "students";
}

export default function HumanResourcesModule({
  students,
  setStudents,
  teachers,
  setTeachers,
  initialSubTab = "teachers",
}: HumanResourcesModuleProps) {
  const [currentSubTab, setCurrentSubTab] = useState<"teachers" | "students">(
    initialSubTab,
  );

  const [isStudentDropdownOpen, setIsStudentDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Sync state if initialSubTab prop changes via parent navigation
  React.useEffect(() => {
    if (initialSubTab) {
      setCurrentSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsStudentDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Sub-tab Switcher Header styled with modern tabs */}
      <div className="bg-white border-2 border-dashed border-purple-950 rounded-3xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-xs">
        <div className="bg-purple-950 bg-theme-pattern p-1.5 rounded-2xl flex items-center overflow-x-auto gap-1 w-full max-w-md flex-1 md:w-auto scrollbar-hide shrink-0 h-[52px]">
          <button
            id="hr-teachers-tab-btn"
            onClick={() => setCurrentSubTab("teachers")}
            className={`flex-none flex items-center justify-center gap-1.5 px-4 rounded-xl text-[11px] font-bold transition-all cursor-pointer border whitespace-nowrap h-[40px] ${
              currentSubTab === "teachers"
                ? "bg-white text-purple-900 shadow-sm border-transparent"
                : "text-purple-200 hover:text-white hover:bg-purple-900/50 border-white"
            }`}
          >
            <GraduationCap className="w-4 h-4 shrink-0" />
            Öğretmen Kadrosu
          </button>
          <button
            id="hr-students-tab-btn"
            onClick={() => setCurrentSubTab("students")}
            className={`flex-none flex items-center justify-center gap-1.5 px-4 rounded-xl text-[11px] font-bold transition-all cursor-pointer border whitespace-nowrap h-[40px] ${
              currentSubTab === "students"
                ? "bg-white text-purple-900 shadow-sm border-transparent"
                : "text-purple-200 hover:text-white hover:bg-purple-900/50 border-white"
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            Öğrenci Listesi
          </button>
        </div>

        <div className="shrink-0 flex items-center">
          {currentSubTab === "teachers" && (
            <button
              onClick={() =>
                document.getElementById("add-teacher-btn")?.click()
              }
              className="bg-purple-950 hover:bg-purple-900 water-ripple-hover text-white font-bold text-xs px-5 rounded-2xl cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-purple-950/10 hover:scale-[1.01] transition-all whitespace-nowrap h-[52px]"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Yeni Öğretmen Ata</span>
            </button>
          )}

          {currentSubTab === "students" && (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setIsStudentDropdownOpen(!isStudentDropdownOpen)}
                className="bg-purple-950 hover:bg-purple-900 water-ripple-hover text-white font-bold text-xs px-5 rounded-2xl cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-purple-950/10 hover:scale-[1.01] transition-all whitespace-nowrap h-[52px]"
              >
                <span>Öğrenci Kayıt İşlemleri</span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform ${isStudentDropdownOpen ? "rotate-180" : ""}`}
                />
              </button>

              {isStudentDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden z-50 py-1">
                  <button
                    onClick={() => {
                      setIsStudentDropdownOpen(false);
                      document.getElementById("add-student-btn")?.click();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-3 hover:bg-slate-50 text-left text-xs font-semibold text-slate-700 transition-colors"
                  >
                    <Plus className="w-4 h-4 shrink-0 text-indigo-600" />
                    Yeni Öğrenci Ekle
                  </button>
                  <button
                    onClick={() => {
                      setIsStudentDropdownOpen(false);
                      document
                        .getElementById("student-qr-register-btn")
                        ?.click();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-3 hover:bg-slate-50 text-left text-xs font-semibold text-slate-700 transition-colors"
                  >
                    <QrCode className="w-4 h-4 shrink-0 text-emerald-600" />
                    Öğrenci Kayıt QR
                  </button>
                  <button
                    onClick={() => {
                      setIsStudentDropdownOpen(false);
                      document
                        .getElementById("bulk-photo-upload-toggle-btn")
                        ?.click();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-3 hover:bg-slate-50 text-left text-xs font-semibold text-slate-700 transition-colors border-t border-slate-100"
                  >
                    <UploadCloud className="w-4 h-4 shrink-0 text-purple-600" />
                    Toplu Fotoğraf Yükle
                  </button>
                  <button
                    onClick={() => {
                      setIsStudentDropdownOpen(false);
                      document
                        .getElementById("student-excel-upload-btn")
                        ?.click();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-3 hover:bg-slate-50 text-left text-xs font-semibold text-slate-700 transition-colors border-t border-slate-100"
                  >
                    <FileSpreadsheet className="w-4 h-4 shrink-0 text-green-600" />
                    Excel ile Yükle
                  </button>
                  <button
                    onClick={() => {
                      setIsStudentDropdownOpen(false);
                      document
                        .getElementById("student-excel-template-btn")
                        ?.click();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-3 hover:bg-slate-50 text-left text-xs font-semibold text-slate-700 transition-colors"
                  >
                    <DownloadCloud className="w-4 h-4 shrink-0 text-blue-600" />
                    Excel Şablonu İndir
                  </button>
                  <button
                    onClick={() => {
                      setIsStudentDropdownOpen(false);
                      document
                        .getElementById("student-assign-groups-btn")
                        ?.click();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-3 hover:bg-slate-50 text-left text-xs font-semibold text-slate-700 transition-colors border-t border-slate-100"
                  >
                    <Users className="w-4 h-4 shrink-0 text-violet-600" />
                    Gruplara Atama
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Selected Inner Module Canvas */}
      <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-xs">
        {currentSubTab === "teachers" ? (
          <TeacherModule teachers={teachers} setTeachers={setTeachers} />
        ) : (
          <StudentModule students={students} setStudents={setStudents} />
        )}
      </div>
    </div>
  );
}
