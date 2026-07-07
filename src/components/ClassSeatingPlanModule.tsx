import React, { useState, useMemo, useEffect } from "react";
import { Users, DoorOpen, LayoutTemplate, Settings, MonitorPlay } from "lucide-react";
import localforage from "localforage";

interface ClassSeatingPlanModuleProps {
  students: any[];
}

export default function ClassSeatingPlanModule({ students }: ClassSeatingPlanModuleProps) {
  const [selectedClass, setSelectedClass] = useState("");
  const [teacherPosition, setTeacherPosition] = useState<"left" | "right">("left");
  const [doorWall, setDoorWall] = useState<"top" | "bottom" | "left" | "right">("bottom");
  const [doorAlignment, setDoorAlignment] = useState<"top" | "bottom" | "left" | "right">("left");
  const [windowPosition, setWindowPosition] = useState<"right" | "left" | "back">("right");
  
  // 4 columns, 7 rows = 28 desks. True = active, false = passive
  const [activeDesks, setActiveDesks] = useState<boolean[]>(Array(28).fill(true));
  const [savedClassrooms, setSavedClassrooms] = useState<string[]>([]);

  useEffect(() => {
    const fetchSavedClassrooms = async () => {
      try {
        const lsClassrooms = localStorage.getItem("school_classrooms");
        let parsed: any = null;
        if (lsClassrooms) {
          parsed = JSON.parse(lsClassrooms);
        } else {
          parsed = await localforage.getItem("school_classrooms");
        }
        
        if (parsed && Array.isArray(parsed)) {
          const names = parsed.map((item: any) => {
            if (typeof item === "string") return item;
            if (item && typeof item === "object") {
              return item.name || item.id || "";
            }
            return "";
          }).filter(Boolean);
          setSavedClassrooms(names);
        }
      } catch (err) {
        console.error("Error loading school_classrooms:", err);
      }
    };
    fetchSavedClassrooms();
  }, []);

  const classrooms = useMemo(() => {
    const classes = new Set<string>();
    
    // Add classrooms from student database
    students.forEach(s => {
      if (s.classroom) classes.add(s.classroom);
    });
    
    // Add classrooms from school_classrooms
    savedClassrooms.forEach(c => {
      classes.add(c);
    });
    
    return Array.from(classes).sort();
  }, [students, savedClassrooms]);

  useEffect(() => {
    if (selectedClass) {
      localforage.getItem(`seating_plan_${selectedClass}`).then((data: any) => {
        if (data) {
          setActiveDesks(data.activeDesks || Array(28).fill(true));
          setTeacherPosition(data.teacherPosition || "left");
          setDoorWall(data.doorWall || "bottom");
          setDoorAlignment(data.doorAlignment || "left");
          setWindowPosition(data.windowPosition || "right");
        } else {
          setActiveDesks(Array(28).fill(true));
        }
      });
    }
  }, [selectedClass]);

  const saveSettings = () => {
    if (!selectedClass) return;
    const data = {
      activeDesks,
      teacherPosition,
      doorWall,
      doorAlignment,
      windowPosition
    };
    localforage.setItem(`seating_plan_${selectedClass}`, data);
    alert("Sınıf yerleşim planı kaydedildi.");
  };

  const toggleDesk = (index: number) => {
    const newDesks = [...activeDesks];
    newDesks[index] = !newDesks[index];
    setActiveDesks(newDesks);
  };

  // 4 columns, 7 rows
  const renderGrid = () => {
    const grid = [];
    for (let r = 0; r < 7; r++) {
      const row = [];
      for (let c = 0; c < 4; c++) {
        const index = r * 4 + c;
        const isActive = activeDesks[index];
        row.push(
          <button
            key={index}
            onClick={() => toggleDesk(index)}
            className={`w-full aspect-[2/1] rounded-lg border-2 flex items-center justify-center transition-all ${
              isActive 
                ? "bg-indigo-50 border-indigo-200 hover:bg-indigo-100" 
                : "bg-slate-50 border-dashed border-slate-200 opacity-50 hover:opacity-80"
            }`}
            title={isActive ? "Sıra Aktif (2 Öğrenci)" : "Sıra Pasif"}
          >
            {isActive ? (
              <div className="flex gap-2">
                <div className="w-6 h-6 rounded-full bg-indigo-200 flex items-center justify-center"><Users className="w-3 h-3 text-indigo-600"/></div>
                <div className="w-6 h-6 rounded-full bg-indigo-200 flex items-center justify-center"><Users className="w-3 h-3 text-indigo-600"/></div>
              </div>
            ) : (
              <span className="text-xs text-slate-400 font-bold">Pasif</span>
            )}
          </button>
        );
      }
      grid.push(<div key={r} className="grid grid-cols-4 gap-4 w-full">{row}</div>);
    }
    return grid;
  };

  return (
    <div className="h-full flex flex-col pt-8 pb-8 px-6 md:px-10 overflow-y-auto w-full max-w-[1450px] mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-500 shrink-0">
            <LayoutTemplate className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Sınıf Yerleşim Planı</h1>
            <p className="text-sm text-slate-500 font-medium mt-1">Sınıfların oturma düzenlerini, sıra, masa, kapı ve pencere konumlarını ayarlayın.</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 h-full">
        <div className="w-full lg:w-1/4 flex flex-col gap-6">
          <div className="bg-white rounded-[32px] p-6 shadow-sm border border-slate-100 flex flex-col gap-4">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <Settings className="w-5 h-5 text-slate-400" />
              Sınıf Ayarları
            </h2>
            
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-slate-600">Sınıf Seçiniz</label>
              <select 
                value={selectedClass} 
                onChange={e => setSelectedClass(e.target.value)}
                className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700"
              >
                <option value="">Seçiniz...</option>
                {classrooms.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {selectedClass && (
              <>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-bold text-slate-600">Öğretmen Masası</label>
                  <select 
                    value={teacherPosition} 
                    onChange={e => setTeacherPosition(e.target.value as any)}
                    className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700"
                  >
                    <option value="left">Sol Taraf (Tahtaya Bakarken)</option>
                    <option value="right">Sağ Taraf (Tahtaya Bakarken)</option>
                  </select>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-bold text-slate-600">Kapı Duvarı</label>
                  <select 
                    value={doorWall} 
                    onChange={e => setDoorWall(e.target.value as any)}
                    className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700"
                  >
                    <option value="right">Sağ Duvar</option>
                    <option value="left">Sol Duvar</option>
                    <option value="top">Ön Duvar</option>
                    <option value="bottom">Arka Duvar</option>
                  </select>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-bold text-slate-600">Kapı Hizası</label>
                  <select 
                    value={doorAlignment} 
                    onChange={e => setDoorAlignment(e.target.value as any)}
                    className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700"
                  >
                    <option value="right">Sağ</option>
                    <option value="left">Sol</option>
                    <option value="top">Yukarı</option>
                    <option value="bottom">Aşağı</option>
                  </select>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm font-bold text-slate-600">Pencere Konumu</label>
                  <select 
                    value={windowPosition} 
                    onChange={e => setWindowPosition(e.target.value as any)}
                    className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700"
                  >
                    <option value="left">Sol Duvar</option>
                    <option value="right">Sağ Duvar</option>
                    <option value="back">Arka Duvar</option>
                  </select>
                </div>

                <button 
                  onClick={saveSettings}
                  className="mt-4 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors"
                >
                  Ayarları Kaydet
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex-1 bg-white rounded-[32px] border border-slate-100 shadow-sm p-8 flex flex-col items-center justify-center relative overflow-hidden">
          {!selectedClass ? (
            <div className="text-slate-400 font-bold text-lg flex flex-col items-center">
              <LayoutTemplate className="w-16 h-16 mb-4 text-slate-200" />
              Lütfen sol taraftan bir sınıf seçiniz.
            </div>
          ) : (
            <div className={`relative w-full max-w-3xl aspect-[4/5] border-8 border-slate-200 rounded-3xl p-8 flex flex-col items-center bg-slate-50/50`}>
              
              {/* Tahta */}
              <div className="w-1/2 h-4 bg-emerald-700 rounded-md shadow-inner mb-12 flex items-center justify-center text-[10px] text-white font-bold">
                YAZI TAHTASI
              </div>

              {/* Öğretmen Masası */}
              <div className={`absolute top-8 w-24 h-12 bg-amber-700/80 rounded-lg flex items-center justify-center text-xs text-white font-bold shadow-md ${teacherPosition === 'left' ? 'left-8' : 'right-8'}`}>
                <MonitorPlay className="w-4 h-4 mr-1"/>
                Öğretmen
              </div>

              {/* Kapı */}
              {doorWall === 'bottom' && (
                <div className={`absolute bottom-[-8px] w-20 h-4 bg-amber-500 rounded-full shadow-lg ${doorAlignment === 'right' ? 'right-12' : 'left-12'}`}>
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-black text-slate-500 bg-white px-2 py-0.5 rounded-full shadow-sm border border-slate-200">KAPI</div>
                </div>
              )}
              {doorWall === 'top' && (
                <div className={`absolute top-[-8px] w-20 h-4 bg-amber-500 rounded-full shadow-lg ${doorAlignment === 'right' ? 'right-12' : 'left-12'}`}>
                  <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] font-black text-slate-500 bg-white px-2 py-0.5 rounded-full shadow-sm border border-slate-200">KAPI</div>
                </div>
              )}
              {doorWall === 'left' && (
                <div className={`absolute left-[-8px] w-4 h-20 bg-amber-500 rounded-full shadow-lg ${doorAlignment === 'bottom' ? 'bottom-12' : 'top-12'}`}>
                  <div className="absolute -right-12 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-500 bg-white px-2 py-0.5 rounded-full shadow-sm border border-slate-200">KAPI</div>
                </div>
              )}
              {doorWall === 'right' && (
                <div className={`absolute right-[-8px] w-4 h-20 bg-amber-500 rounded-full shadow-lg ${doorAlignment === 'bottom' ? 'bottom-12' : 'top-12'}`}>
                  <div className="absolute -left-12 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-500 bg-white px-2 py-0.5 rounded-full shadow-sm border border-slate-200">KAPI</div>
                </div>
              )}

              {/* Pencereler */}
              {windowPosition === 'left' && (
                <div className="absolute left-[-8px] top-1/4 bottom-1/4 w-4 bg-sky-200/60 backdrop-blur-sm rounded-full flex items-center justify-center">
                  <div className="rotate-90 text-[10px] font-black text-sky-700 tracking-widest bg-white/80 px-2 rounded-full">PENCERELER</div>
                </div>
              )}
              {windowPosition === 'right' && (
                <div className="absolute right-[-8px] top-1/4 bottom-1/4 w-4 bg-sky-200/60 backdrop-blur-sm rounded-full flex items-center justify-center">
                  <div className="-rotate-90 text-[10px] font-black text-sky-700 tracking-widest bg-white/80 px-2 rounded-full">PENCERELER</div>
                </div>
              )}
              {windowPosition === 'back' && (
                <div className="absolute bottom-[-8px] left-1/4 right-1/4 h-4 bg-sky-200/60 backdrop-blur-sm rounded-full flex items-center justify-center">
                  <div className="text-[10px] font-black text-sky-700 tracking-widest bg-white/80 px-2 rounded-full">PENCERELER</div>
                </div>
              )}

              {/* Sıralar Grid */}
              <div className="flex-1 w-full flex flex-col gap-6 justify-center">
                {renderGrid()}
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
}
