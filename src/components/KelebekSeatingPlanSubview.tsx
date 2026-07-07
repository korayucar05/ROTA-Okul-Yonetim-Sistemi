import React, { useState, useMemo, useEffect } from "react";
import { 
  Users, Check, Plus, Trash2, CheckCircle2, AlertTriangle, Search, 
  Sparkles, RefreshCw, Printer, UserCheck, Settings2, X, DoorOpen, HelpCircle, Eye, Calendar 
} from "lucide-react";

interface KelebekSeatingPlanSubviewProps {
  students: any[];
  selectedBSlot: any;
  sittingPattern: 'tekli' | 'ciftli';
  setSittingPattern: (v: 'tekli' | 'ciftli') => void;
  genderRuleActive: boolean;
  setGenderRuleActive: (v: boolean) => void;
  manualPlacementActive: boolean;
  setManualPlacementActive: (v: boolean) => void;
  crossSittingActive: boolean;
  setCrossSittingActive: (v: boolean) => void;
  backupSalons: any[];
  setBackupSalons: (v: any[]) => void;
  inactiveDefaultSalons: string[];
  setInactiveDefaultSalons: React.Dispatch<React.SetStateAction<string[]>>;
  activeExtraSalons: string[];
  setActiveExtraSalons: React.Dispatch<React.SetStateAction<string[]>>;
  manualStudentAssignments: { [studentId: string]: string };
  setManualStudentAssignments: React.Dispatch<React.SetStateAction<{ [studentId: string]: string }>>;
  customRoomCapacities: { [roomName: string]: number };
  setCustomRoomCapacities: React.Dispatch<React.SetStateAction<{ [roomName: string]: number }>>;
  generatedSeating: any;
  setGeneratedSeating: (v: any) => void;
  classCapacities: { [roomName: string]: number };
  allSchoolClassrooms: string[];
  defaultSalons: string[];
  extraSchoolClassrooms: string[];
  examStudents: any[];
  studentCountsByBranch: any[];
  activeRoomsList: any[];
  totalRoomsCapacity: number;
  handleGenerateSeating: () => void;
  getStudentGender: (s: any) => string;
  handleSaveSeating: () => void;
  handleClearSeating: () => void;
  isCriteriaModalOpen: boolean;
  setIsCriteriaModalOpen: (v: boolean) => void;
  isPreviewModalOpen: boolean;
  setIsPreviewModalOpen: (v: boolean) => void;
  previewRoomName: string;
  setPreviewRoomName: (v: string) => void;
}

export default function KelebekSeatingPlanSubview({
  students,
  selectedBSlot,
  sittingPattern,
  setSittingPattern,
  genderRuleActive,
  setGenderRuleActive,
  manualPlacementActive,
  setManualPlacementActive,
  crossSittingActive,
  setCrossSittingActive,
  backupSalons,
  setBackupSalons,
  inactiveDefaultSalons,
  setInactiveDefaultSalons,
  activeExtraSalons,
  setActiveExtraSalons,
  manualStudentAssignments,
  setManualStudentAssignments,
  customRoomCapacities,
  setCustomRoomCapacities,
  generatedSeating,
  setGeneratedSeating,
  classCapacities,
  allSchoolClassrooms,
  defaultSalons,
  extraSchoolClassrooms,
  examStudents,
  studentCountsByBranch,
  activeRoomsList,
  totalRoomsCapacity,
  handleGenerateSeating,
  getStudentGender,
  handleSaveSeating,
  handleClearSeating,
  isCriteriaModalOpen,
  setIsCriteriaModalOpen,
  isPreviewModalOpen,
  setIsPreviewModalOpen,
  previewRoomName,
  setPreviewRoomName,
}: KelebekSeatingPlanSubviewProps) {

  // Local UI States
  const [manualSearchQuery, setManualSearchQuery] = useState("");
  const [selectedRoomToView, setSelectedRoomToView] = useState<string>("");

  // Schedule and Classrooms loader for matching teachers
  const [scheduleData, setScheduleData] = useState<Record<string, any>>({});
  const [classrooms, setClassrooms] = useState<any[]>([]);

  useEffect(() => {
    const loadScheduleAndClassrooms = async () => {
      try {
        const lf = await import("localforage");
        
        // Load scheduleData
        const savedSchedule = localStorage.getItem("scheduleData");
        if (savedSchedule) {
          setScheduleData(JSON.parse(savedSchedule));
        } else {
          const lfSaved = await lf.default.getItem<string>("scheduleData");
          if (lfSaved) {
            setScheduleData(JSON.parse(lfSaved));
          }
        }

        // Load classrooms
        const savedClassrooms = localStorage.getItem("school_classrooms");
        if (savedClassrooms) {
          setClassrooms(JSON.parse(savedClassrooms));
        } else {
          const lfClassrooms = await lf.default.getItem<any[]>("school_classrooms");
          if (lfClassrooms) {
            setClassrooms(lfClassrooms);
          }
        }
      } catch (e) {
        console.error("Error loading schedule/classrooms in subview:", e);
      }
    };
    loadScheduleAndClassrooms();
  }, []);

  const getRoomTeacher = (roomName: string) => {
    if (!classrooms || classrooms.length === 0 || !selectedBSlot) return null;
    const matchedCls = classrooms.find(c => c && c.name && c.name.trim().toLowerCase() === roomName.trim().toLowerCase());
    if (!matchedCls) return null;

    const slotDay = selectedBSlot.dayName || "Pazartesi";
    let slotLessonHour: number | string = selectedBSlot.lessonHour || selectedBSlot.sessionIndex || 1;
    
    if (selectedBSlot.sessionLabel && !selectedBSlot.lessonHour) {
      const match = selectedBSlot.sessionLabel.match(/(\d+)\.\s*Ders/i);
      if (match) {
        slotLessonHour = parseInt(match[1], 10);
      }
    }

    const key1 = `class_${matchedCls.id}_${slotDay}_${slotLessonHour}`;
    const key2 = `class_${matchedCls.id}_${slotDay}_${String(slotLessonHour)}`;
    
    const cell = scheduleData[key1] || scheduleData[key2];
    if (!cell) return null;

    const arr = Array.isArray(cell) ? cell : [cell];
    const activeLesson = arr[0];
    if (!activeLesson) return null;

    return {
      teacherName: activeLesson.teacherName || activeLesson.teacherName2 || null,
      courseName: activeLesson.courseName || null
    };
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

  // Filtered students for manual placement
  const filteredManualStudents = useMemo(() => {
    const q = manualSearchQuery.toLowerCase();
    const listToSearch = students || [];
    
    // If search query is empty, return only assigned students
    if (!manualSearchQuery.trim()) {
      return listToSearch.filter(s => !!manualStudentAssignments[s.id]).map(s => {
        const found = examStudents.find(es => es.id === s.id);
        if (found) return found;
        const matchExam = selectedBSlot?.exams?.find((ex: any) => {
          const sClass = (s.classroom || "").replace(/[\s\-\/]/g, "").toUpperCase();
          return ex.classrooms?.some((c: string) => c.replace(/[\s\-\/]/g, "").toUpperCase() === sClass);
        });
        return {
          ...s,
          examCourse: matchExam ? matchExam.courseName : "Ortak Sınav",
          examGrade: matchExam ? matchExam.gradeLevel : (s.classroom ? `${s.classroom.replace(/\D/g, "")}. Sınıf` : "")
        };
      });
    }

    return listToSearch
      .filter(s => 
        (s.name || "").toLowerCase().includes(q) || 
        (s.number || "").toLowerCase().includes(q) || 
        (s.classroom || "").toLowerCase().includes(q)
      )
      .map(s => {
        const found = examStudents.find(es => es.id === s.id);
        if (found) return found;
        
        // Find matching exam for their classroom/grade level if possible
        const matchExam = selectedBSlot?.exams?.find((ex: any) => {
          const sClass = (s.classroom || "").replace(/[\s\-\/]/g, "").toUpperCase();
          return ex.classrooms?.some((c: string) => c.replace(/[\s\-\/]/g, "").toUpperCase() === sClass);
        });

        return {
          ...s,
          examCourse: matchExam ? matchExam.courseName : "Ortak Sınav",
          examGrade: matchExam ? matchExam.gradeLevel : (s.classroom ? `${s.classroom.replace(/\D/g, "")}. Sınıf` : "")
        };
      });
  }, [students, examStudents, manualSearchQuery, selectedBSlot, manualStudentAssignments]);

  // Handle default salon toggle
  const toggleDefaultSalon = (room: string) => {
    setInactiveDefaultSalons(prev => 
      prev.includes(room) ? prev.filter(r => r !== room) : [...prev, room]
    );
  };

  // Handle extra school salon toggle
  const toggleExtraSalon = (room: string) => {
    setActiveExtraSalons(prev => 
      prev.includes(room) ? prev.filter(r => r !== room) : [...prev, room]
    );
  };

  // Print function
  const handlePrint = () => {
    window.print();
  };

  // Check if manual assignment capacity has overflowed the room
  const getManualAssignedCount = (roomName: string) => {
    return Object.values(manualStudentAssignments).filter(r => r === roomName).length;
  };

  return (
    <div className="space-y-8 animate-fade-in print:p-0">

      {/* Main Settings Grid (Hidden in Print) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 print:hidden items-stretch">
        
        {/* LEFT COLUMN: CRITERIA & BRANCH DETAILS */}
        <div className="xl:col-span-3 flex flex-col h-full">

          {/* Sınava Katılan Şubeler Card */}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col h-full space-y-4 flex-1">
            <div className="flex items-center justify-between border-b border-slate-50 pb-3">
              <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-500" />
                Katılan Şube ve Gruplar
              </h3>
              <span className="text-[11px] font-black bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-lg">
                {examStudents.length}
              </span>
            </div>

            <div className="space-y-2.5 flex-1 overflow-y-auto min-h-[80px] h-[80px] pr-1">
              {studentCountsByBranch.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-2.5 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-100/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="leading-tight">
                      <p className="text-xs font-black text-slate-700">{item.branch} Sınıfı</p>
                    </div>
                  </div>
                  <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-xl">
                    {item.total}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* MIDDLE COLUMN: EXAM ROOM / SALON SELECTOR */}
        <div className="xl:col-span-6 flex flex-col h-full">
          
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col h-full space-y-6 flex-1">
            
            <div className="flex items-center justify-between border-b border-slate-50 pb-3">
              <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                <DoorOpen className="w-4 h-4 text-indigo-500" />
                Sınav Salonlarını Belirle
              </h3>
              <span className="text-[11px] font-black bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-lg">
                {totalRoomsCapacity}
              </span>
            </div>

            {/* 1. Default Classrooms Selector (Natural salons) */}
            <div className="space-y-3 flex-1 flex flex-col min-h-[80px] h-[80px]">
              <div className="flex flex-col gap-2 flex-1 overflow-y-auto pr-1">
                {defaultSalons.map((room) => {
                  const isActive = !inactiveDefaultSalons.includes(room);
                  const baseDesks = classCapacities[room] !== undefined ? classCapacities[room] : 28;
                  const cap = sittingPattern === 'tekli' ? baseDesks : baseDesks * 2;
                  const info = getRoomTeacher(room);
                  
                  return (
                    <div 
                      key={room}
                      className={`flex items-center justify-between p-2.5 border rounded-xl transition-all ${
                        isActive 
                          ? 'bg-indigo-50/30 border-indigo-100 hover:bg-indigo-50/50' 
                          : 'bg-slate-50/50 border-slate-100 opacity-60'
                      }`}
                    >
                      <label className="flex items-center gap-3 cursor-pointer select-none min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked={isActive}
                          onChange={() => toggleDefaultSalon(room)}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 shrink-0"
                        />
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="text-xs font-black text-slate-800 shrink-0">
                            {room} Salonu
                          </span>
                          {info?.teacherName && (
                            <span className="text-[10px] font-bold text-slate-400 truncate">
                              • Gözetmen: {info.teacherName}
                            </span>
                          )}
                        </div>
                      </label>
                      <div className="flex items-center gap-3 shrink-0 pl-2 text-right">
                        <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg">
                          {baseDesks} Sıra
                        </span>
                        <span className={`text-xs font-black ${isActive ? 'text-indigo-600' : 'text-slate-400'}`}>
                          {cap} Kapasite
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2. Extra Classrooms Selector */}
            {extraSchoolClassrooms.length > 0 && (
              <div className="space-y-3 pt-2">
                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-wider">Dışarıdan Ek Salon Aktifleştir (Sınavı Olmayan)</h4>
                <div className="flex flex-wrap gap-2 h-[100px] overflow-y-auto p-1 border border-slate-100 rounded-2xl bg-slate-50/30">
                  {extraSchoolClassrooms.map(room => {
                    const isSelected = activeExtraSalons.includes(room);
                    const baseDesks = classCapacities[room] !== undefined ? classCapacities[room] : 28;
                    const cap = sittingPattern === 'tekli' ? baseDesks : baseDesks * 2;
                    const info = getRoomTeacher(room);
                    
                    return (
                      <button
                        key={room}
                        type="button"
                        onClick={() => toggleExtraSalon(room)}
                        className={`px-3 py-1.5 text-[10px] font-black rounded-xl transition-all border cursor-pointer select-none text-left flex flex-col gap-0.5 ${
                          isSelected 
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs' 
                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                        title={`${baseDesks} Sıra • ${cap} Kapasite${info ? ` • Öğretmen: ${info.teacherName}` : ""}`}
                      >
                        <span>{room} {info?.teacherName ? `(${info.teacherName})` : ""} (+{cap})</span>
                        {info && (
                          <span className={`text-[9px] font-semibold ${isSelected ? 'text-emerald-100/80' : 'text-slate-400'}`}>
                            {info.teacherName}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}



          </div>

        </div>

        {/* RIGHT COLUMN: MANUAL PLACEMENT PANEL (If Checked) */}
        <div className={`xl:col-span-3 transition-all ${manualPlacementActive ? 'opacity-100 scale-100' : 'opacity-40 pointer-events-none scale-95 select-none'}`}>
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs space-y-4 h-full flex flex-col">
            
            <div className="border-b border-slate-50 pb-3">
              <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blue-500" />
                Özel Öğrenci Yerleştir
              </h3>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Bazı özel öğrencileri elle istediğiniz salonlara sabitleyin.</p>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Öğrenci Adı, Sınıfı veya No..."
                value={manualSearchQuery}
                disabled={!manualPlacementActive}
                onChange={(e) => setManualSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500"
              />
            </div>

            {/* Student Assignment List */}
            <div className="flex-1 overflow-y-auto min-h-[80px] h-[80px] pr-1 space-y-2">
              {filteredManualStudents.length > 0 ? (
                filteredManualStudents.map(student => {
                  const assignedRoom = manualStudentAssignments[student.id] || "";
                  
                  return (
                    <div key={student.id} className="p-3 bg-slate-50 border border-slate-100 rounded-2xl flex flex-col gap-2 transition-all hover:bg-slate-100/50">
                      <div className="flex items-center justify-between">
                        <div className="leading-tight">
                          <p className="text-xs font-black text-slate-700 truncate max-w-[150px]">{student.name}</p>
                          <p className="text-[10px] text-slate-400 font-bold">{student.classroom} • No: {student.number || student.id.slice(0,4)}</p>
                        </div>
                        <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${
                          getStudentGender(student) === "Kız" ? 'bg-pink-100 text-pink-700' : 'bg-blue-100 text-blue-700'
                        }`}>
                          {getStudentGender(student)}
                        </span>
                      </div>

                      {/* Room assignment select */}
                      <select
                        value={assignedRoom}
                        disabled={!manualPlacementActive}
                        onChange={(e) => {
                          const val = e.target.value;
                          setManualStudentAssignments(prev => {
                            const updated = { ...prev };
                            if (!val) {
                              delete updated[student.id];
                            } else {
                              updated[student.id] = val;
                            }
                            return updated;
                          });
                        }}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-[10px] font-black text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="">Otomatik Dağıt</option>
                        {activeRoomsList.map(room => (
                          <option key={room.name} value={room.name}>
                            Sabitle: {room.name} ({getManualAssignedCount(room.name)} / {room.capacity})
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })
              ) : (
                <p className="text-[10px] text-slate-400 font-semibold italic text-center py-6">Öğrenci bulunamadı.</p>
              )}
            </div>

            {/* Clear Manual Button */}
            {Object.keys(manualStudentAssignments).length > 0 && (
              <button
                type="button"
                onClick={() => setManualStudentAssignments({})}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-black rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Seçimleri Sıfırla ({Object.keys(manualStudentAssignments).length})</span>
              </button>
            )}

          </div>
        </div>

      </div>



      
    </div>
  );
}

// Helpers inside subview
function formatOturumLabel(slot: any) {
  if (!slot) return "";
  const dateParts = slot.dateStr ? slot.dateStr.split('-') : [];
  let formattedDate = slot.dateStr;
  if (dateParts.length === 3) {
    formattedDate = `${dateParts[2]}.${dateParts[1]}.${dateParts[0]}`;
  }
  return `${formattedDate} (${slot.dayName || ""}) • ${slot.sessionIndex}. Oturum`;
}
