import React, { useState, useEffect, useMemo } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Bell,
  Clock,
  CheckCircle2,
  Trash2,
  AlertCircle,
  MoreVertical,
  Type,
  Flag,
  CalendarDays,
  CalendarRange,
  LayoutList,
  Pin,
  Check,
  UserPlus,
  Users,
  FileSpreadsheet,
  Download,
  Upload,
  ChevronDown,
} from "lucide-react";
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  addDays,
  subDays,
  startOfDay,
  endOfDay,
  eachDayOfInterval,
  isWithinInterval,
  parseISO,
  differenceInDays,
  addWeeks,
  subWeeks,
  isValid,
} from "date-fns";
import { tr } from "date-fns/locale";
import { motion, AnimatePresence } from "motion/react";
import * as XLSX from "xlsx";

// --- Types ---

type EventType = "toplantı" | "etkinlik" | "hatırlatma" | "diğer";
type PlanCategory = 
  | "MEB Yıllık Çalışma Planı" 
  | "Okul İdari Çalışma Planı" 
  | "Rehberlik Yıllık Çalışma Planı" 
  | "Eğitsel Faaliyetler" 
  | "Hatırlatmalar";

interface AcademicEvent {
  id: string;
  title: string;
  description: string;
  type: EventType;
  category: PlanCategory;
  startDate: string; // ISO
  endDate: string; // ISO
  priority: boolean;
  reminderLeadDays: number; // 1, 3, 7, 14
  completed: boolean;
  stopReminding: boolean;
  responsibleMembers: string[];
}

// --- Constants ---

const EVENT_TYPE_COLORS: Record<EventType, string> = {
  toplantı: "bg-blue-500",
  etkinlik: "bg-purple-500",
  hatırlatma: "bg-amber-500",
  diğer: "bg-slate-500",
};

const PLAN_CATEGORIES: PlanCategory[] = [
  "MEB Yıllık Çalışma Planı",
  "Okul İdari Çalışma Planı",
  "Rehberlik Yıllık Çalışma Planı",
  "Eğitsel Faaliyetler",
  "Hatırlatmalar"
];

// --- Components ---

export default function AcademicCalendarModule() {
  const [events, setEvents] = useState<AcademicEvent[]>(() => {
    const saved = localStorage.getItem("academic_events");
    if (!saved) return [];
    try {
      const parsed = JSON.parse(saved);
      const uniqueEvents = Array.from(new Map(parsed.map((e: any) => [e.id, e])).values());
      return uniqueEvents as AcademicEvent[];
    } catch (e) {
      return [];
    }
  });
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<"aylık" | "haftalık" | "günlük">("aylık");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [showAddDropdown, setShowAddDropdown] = useState(false);
  const [editingEvent, setEditingEvent] = useState<AcademicEvent | null>(null);
  const [showStaffDropdown, setShowStaffDropdown] = useState(false);

  // Available Staff for selection
  const [availableStaff] = useState<any[]>(() => {
    const saved = localStorage.getItem("teachers");
    return saved ? JSON.parse(saved) : [];
  });

  // Form State
  const [formData, setFormData] = useState<Omit<AcademicEvent, "id">>({
    title: "",
    description: "",
    type: "toplantı",
    category: "MEB Yıllık Çalışma Planı",
    startDate: format(new Date(), "yyyy-MM-dd'T'09:00"),
    endDate: format(new Date(), "yyyy-MM-dd'T'17:00"),
    priority: false,
    reminderLeadDays: 3,
    completed: false,
    stopReminding: false,
    responsibleMembers: [],
  });

  // New staff name input for custom staff
  const [tempStaffName, setTempStaffName] = useState("");

  // --- Automatic Holiday Sync ---
  useEffect(() => {
    const syncHolidays = () => {
      const year = currentDate.getFullYear();
      const yearsToSync = [year, year + 1];
      
      const holidayTemplates = [
        { date: "01-01", title: "Yılbaşı" },
        { date: "04-23", title: "Ulusal Egemenlik ve Çocuk Bayramı" },
        { date: "05-01", title: "Emek ve Dayanışma Günü" },
        { date: "05-19", title: "Atatürk'ü Anma, Gençlik ve Spor Bayramı" },
        { date: "07-15", title: "Demokrasi ve Milli Birlik Günü" },
        { date: "08-30", title: "Zafer Bayramı" },
        { date: "10-29", title: "Cumhuriyet Bayramı" },
      ];

      const holidayEvents: AcademicEvent[] = [];

      yearsToSync.forEach(y => {
        holidayTemplates.forEach(t => {
          const holidayId = `holiday-${t.title.toLowerCase().replace(/[İıÖöÜüÇçŞşĞğ\s]+/g, (match) => {
            const map: any = { 'ı': 'i', 'i': 'i', 'ö': 'o', 'ü': 'u', 'ç': 'c', 'ş': 's', 'ğ': 'g', ' ': '-' };
            return match.split('').map(c => map[c] || '-').join('');
          })}-${y}`;
          
          holidayEvents.push({
            id: holidayId,
            title: `🇹🇷 ${t.title}`,
            description: "Resmi tatil ve ulusal bayram kutlaması.",
            type: "etkinlik",
            category: "MEB Yıllık Çalışma Planı",
            startDate: `${y}-${t.date}T00:00`,
            endDate: `${y}-${t.date}T23:59`,
            priority: true,
            reminderLeadDays: 7,
            completed: false,
            stopReminding: false,
            responsibleMembers: ["Okul Yönetimi"],
          });
        });
      });

      setEvents(prev => {
        const existingIds = new Set(prev.map(e => e.id));
        const trulyNew = holidayEvents.filter(he => !existingIds.has(he.id));
        if (trulyNew.length === 0) return prev;
        const combined = [...prev, ...trulyNew];
        return Array.from(new Map(combined.map(e => [e.id, e])).values());
      });
    };

    syncHolidays();

    const handleStorageChange = () => {
      const saved = localStorage.getItem("academic_events");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          const uniqueEvents = Array.from(new Map(parsed.map((e: any) => [e.id, e])).values());
          setEvents(uniqueEvents as AcademicEvent[]);
        } catch (e) {
          // ignore
        }
      }
    };

    window.addEventListener("academic_events_updated", handleStorageChange);
    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("academic_events_updated", handleStorageChange);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [currentDate.getFullYear()]); // Only re-run if the calendar year changes

  // Persist Events
  useEffect(() => {
    const currentSaved = localStorage.getItem("academic_events") || "[]";
    const currentString = JSON.stringify(events);
    if (currentSaved !== currentString) {
      localStorage.setItem("academic_events", currentString);
      window.dispatchEvent(new Event("academic_events_updated"));
    }
  }, [events]);

  // --- Handlers ---

  const handleAddOrUpdateEvent = () => {
    if (!formData.title) return;

    // Normalize start and end date to include 'T09:00' and 'T17:00' respectively if they don't have a time component.
    const normalizedStartDate = formData.startDate.includes("T") 
      ? formData.startDate 
      : `${formData.startDate}T09:00`;
    const normalizedEndDate = formData.endDate.includes("T") 
      ? formData.endDate 
      : `${formData.endDate}T17:00`;

    const finalFormData = {
      ...formData,
      startDate: normalizedStartDate,
      endDate: normalizedEndDate,
    };

    if (editingEvent) {
      setEvents((prev) =>
        prev.map((e) =>
          e.id === editingEvent.id ? { ...finalFormData, id: e.id } : e
        )
      );
    } else {
      const newEvent: AcademicEvent = {
        ...finalFormData,
        id: Math.random().toString(36).substring(2, 9),
      };
      setEvents((prev) => [...prev, newEvent]);
    }
    closeModal();
  };

  const closeModal = () => {
    setIsAddModalOpen(false);
    setEditingEvent(null);
    setFormData({
      title: "",
      description: "",
      type: "toplantı",
      category: "MEB Yıllık Çalışma Planı",
      startDate: format(currentDate, "yyyy-MM-dd'T'09:00"),
      endDate: format(currentDate, "yyyy-MM-dd'T'17:00"),
      priority: false,
      reminderLeadDays: 3,
      completed: false,
      stopReminding: false,
      responsibleMembers: [],
    });
    setTempStaffName("");
  };

  const openEditModal = (event: AcademicEvent) => {
    setEditingEvent(event);
    setFormData({ ...event });
    setIsAddModalOpen(true);
  };

  const deleteEvent = (id: string) => {
    if (window.confirm("Bu etkinliği silmek istediğinize emin misiniz?")) {
      setEvents((prev) => prev.filter((e) => e.id !== id));
    }
  };

  const toggleComplete = (id: string) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, completed: !e.completed } : e))
    );
  };

  const toggleStopReminding = (id: string) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, stopReminding: !e.stopReminding } : e))
    );
  };

  const addResponsibleMember = (name: string) => {
    if (!name.trim()) return;
    if (formData.responsibleMembers.includes(name)) return;
    setFormData({
      ...formData,
      responsibleMembers: [...formData.responsibleMembers, name],
    });
    setTempStaffName("");
  };

  const removeResponsibleMember = (name: string) => {
    setFormData({
      ...formData,
      responsibleMembers: formData.responsibleMembers.filter((m) => m !== name),
    });
  };

  // --- Excel Handlers ---

  const downloadExcelTemplate = () => {
    const templateData = [
      {
        "Başlık": "Örnek Plan Başlığı",
        "Açıklama": "Plan açıklaması buraya gelecek",
        "Plan Türü": "MEB Yıllık Çalışma Planı",
        "Etkinlik Tipi": "toplantı",
        "Başlangıç Tarihi (YYYY-MM-DD HH:mm)": format(new Date(), "yyyy-MM-dd 09:00"),
        "Bitiş Tarihi (YYYY-MM-DD HH:mm)": format(new Date(), "yyyy-MM-dd 17:00"),
        "Öncelikli (Evet/Hayır)": "Hayır",
        "Hatırlatma Süresi (Gün)": "3",
        "Sorumlu Kişiler (Virgülle Ayırın)": "Ali Yılmaz, Ayşe Demir"
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Plan Taslağı");
    XLSX.writeFile(workbook, "Akademik_Takvim_Sablonu.xlsx");
  };

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: "binary" });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);

      const newEvents: AcademicEvent[] = data.map((row: any) => ({
        id: Math.random().toString(36).substring(2, 9),
        title: row["Başlık"] || "Başlıksız Plan",
        description: row["Açıklama"] || "",
        category: (PLAN_CATEGORIES.includes(row["Plan Türü"]) ? row["Plan Türü"] : "MEB Yıllık Çalışma Planı") as PlanCategory,
        type: (row["Etkinlik Tipi"] || "diğer") as EventType,
        startDate: row["Başlangıç Tarihi (YYYY-MM-DD HH:mm)"] ? row["Başlangıç Tarihi (YYYY-MM-DD HH:mm)"].replace(" ", "T") : format(new Date(), "yyyy-MM-dd'T'09:00"),
        endDate: row["Bitiş Tarihi (YYYY-MM-DD HH:mm)"] ? row["Bitiş Tarihi (YYYY-MM-DD HH:mm)"].replace(" ", "T") : format(new Date(), "yyyy-MM-dd'T'17:00"),
        priority: row["Öncelikli (Evet/Hayır)"] === "Evet",
        reminderLeadDays: parseInt(row["Hatırlatma Süresi (Gün)"]) || 3,
        completed: false,
        stopReminding: false,
        responsibleMembers: row["Sorumlu Kişiler (Virgülle Ayırın)"] ? row["Sorumlu Kişiler (Virgülle Ayırın)"].split(",").map((s: string) => s.trim()) : [],
      }));

      setEvents((prev) => [...prev, ...newEvents]);
      alert(`${newEvents.length} plan başarıyla yüklendi.`);
      e.target.value = ""; // Reset input
    };
    reader.readAsBinaryString(file);
  };

  // --- Helpers ---

  const activeReminders = useMemo(() => {
    const now = startOfDay(new Date());
    return events.filter((e) => {
      if (e.completed || e.stopReminding) return false;
      
      const start = startOfDay(parseISO(e.startDate));
      const end = endOfDay(parseISO(e.endDate));
      
      // If we are past the end date, stop reminding
      if (now > end) return false;

      // Check lead time
      const reminderStart = subDays(start, e.reminderLeadDays);
      return now >= reminderStart && now <= end;
    }).sort((a, b) => {
      if (a.priority && !b.priority) return -1;
      if (!a.priority && b.priority) return 1;
      return parseISO(a.startDate).getTime() - parseISO(b.startDate).getTime();
    });
  }, [events]);

  const daysInCurrentView = useMemo(() => {
    if (view === "aylık") {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(monthStart);
      const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
      const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
      return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
    } else if (view === "haftalık") {
      const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
      const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
      return eachDayOfInterval({ start: weekStart, end: weekEnd });
    } else {
      return [currentDate];
    }
  }, [currentDate, view]);

  // --- Render Functions ---

  const renderMonthGrid = () => {
    return (
      <div className="grid grid-cols-7 border-t border-l border-slate-100 rounded-2xl overflow-hidden bg-white shadow-sm">
        {["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"].map((d) => (
          <div key={d} className="bg-slate-50 py-3 text-center text-[10px] uppercase font-black text-slate-400 border-r border-b border-slate-100">
            {d}
          </div>
        ))}
        {daysInCurrentView.map((day, i) => {
          const isCurrentMonth = isSameMonth(day, currentDate);
          const isToday = isSameDay(day, new Date());
          const dayEvents = events.filter(e => {
            const start = startOfDay(parseISO(e.startDate));
            const end = endOfDay(parseISO(e.endDate));
            return isWithinInterval(startOfDay(day), { start, end });
          });

          return (
            <div
              key={day.toString()}
              className={`min-h-[120px] p-2 border-r border-b border-slate-100 relative group transition-colors overflow-hidden ${
                isCurrentMonth ? "bg-white" : "bg-slate-50/50"
              }`}
            >
              <div className="flex justify-between items-start mb-1 h-6">
                <span className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-lg transition-all ${
                  isToday ? "bg-purple-600 text-white shadow-md shadow-purple-200 ring-2 ring-purple-100" : 
                  isCurrentMonth ? "text-slate-700" : "text-slate-300"
                }`}>
                  {format(day, "d")}
                </span>
                {dayEvents.length > 0 && (
                  <span className="text-[9px] font-black text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-md uppercase">
                    {dayEvents.length} Etkinlik
                  </span>
                )}
              </div>
              <div className="space-y-1 overflow-y-auto max-h-[85px] scrollbar-hide">
                {dayEvents.map((e) => (
                  <button
                    key={e.id}
                    onClick={() => openEditModal(e)}
                    className={`w-full text-left p-1 rounded-md text-[9px] font-bold leading-tight truncate transition-all relative overflow-hidden group/btn ${
                      e.priority 
                        ? "bg-red-50 text-red-700 border-l-2 border-red-500 shadow-sm" 
                        : `${EVENT_TYPE_COLORS[e.type]} text-white border-none shadow-xs`
                    } ${e.completed ? "opacity-40 line-through grayscale" : ""}`}
                  >
                    {e.priority && <span className="mr-0.5">🔥</span>}
                    {e.title}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderWeeklyList = () => {
    return (
      <div className="space-y-4">
        {daysInCurrentView.map(day => {
          const dayEvents = events.filter(e => {
            const start = startOfDay(parseISO(e.startDate));
            const end = endOfDay(parseISO(e.endDate));
            return isWithinInterval(startOfDay(day), { start, end });
          });
          const isToday = isSameDay(day, new Date());

          return (
            <div key={day.toString()} className={`bg-white rounded-2xl border border-slate-100 p-4 shadow-xs transition-all ${isToday ? "ring-2 ring-purple-500/20 shadow-lg shadow-purple-500/5 bg-purple-50/10" : ""}`}>
               <div className="flex items-center gap-3 mb-4 border-b border-slate-50 pb-3">
                  <div className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center shrink-0 border ${isToday ? "bg-purple-600 border-purple-500 shadow-md text-white" : "bg-slate-50 border-slate-100"}`}>
                    <span className="text-[10px] font-black uppercase leading-none mb-0.5">{format(day, "EEE", { locale: tr })}</span>
                    <span className="text-lg font-black leading-none">{format(day, "d")}</span>
                  </div>
                  <div className="flex-1">
                    <h4 className={`text-sm font-black ${isToday ? "text-purple-900" : "text-slate-800"}`}>
                      {format(day, "d MMMM yyyy", { locale: tr })}
                    </h4>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mt-0.5">
                      {dayEvents.length} Kayıtlı Faaliyet
                    </p>
                  </div>
               </div>

               {dayEvents.length === 0 ? (
                 <div className="py-4 text-center">
                   <p className="text-[11px] text-slate-400 font-medium italic">Bu gün için herhangi bir planlama bulunmamaktadır.</p>
                 </div>
               ) : (
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {dayEvents.map(e => (
                      <div key={e.id} onClick={() => openEditModal(e)} className={`p-3 rounded-xl border flex flex-col justify-between h-full cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] ${
                        e.priority ? "bg-red-50 border-red-100 shadow-sm" : "bg-slate-50/50 border-slate-100"
                      } ${e.completed ? "opacity-60" : ""}`}>
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <span className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase text-white shadow-xs ${EVENT_TYPE_COLORS[e.type]}`}>
                              {e.type}
                            </span>
                            {e.priority && (
                              <div className="flex items-center gap-1 bg-red-600 text-white px-1.5 py-0.5 rounded-md text-[9px] font-black shadow-md shadow-red-200">
                                <AlertCircle className="w-2.5 h-2.5" />
                                <span>KRİTİK</span>
                              </div>
                            )}
                          </div>
                          <h5 className={`text-xs font-black mb-1 line-clamp-1 ${e.priority ? "text-red-900" : "text-slate-800"}`}>
                            {e.title}
                          </h5>
                          <p className="text-[10px] text-slate-500 line-clamp-2 leading-tight">
                            {e.description || "Açıklama belirtilmemiş."}
                          </p>
                        </div>
                        <div className="mt-3 pt-2 border-t border-black/5 flex items-center justify-between">
                           <div className="flex items-center gap-1.5">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span className="text-[9px] font-bold text-slate-500 uppercase">
                                {format(parseISO(e.startDate), "HH:mm")}
                              </span>
                           </div>
                           {e.completed && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                        </div>
                      </div>
                    ))}
                 </div>
               )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderDailyList = () => {
    const day = currentDate;
    const dayEvents = events.filter(e => {
      const start = startOfDay(parseISO(e.startDate));
      const end = endOfDay(parseISO(e.endDate));
      return isWithinInterval(startOfDay(day), { start, end });
    });

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-purple-950 bg-theme-pattern rounded-3xl p-8 text-white shadow-xl shadow-purple-950/20 relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-3xl font-black mb-1 tracking-tight">{format(day, "d MMMM", { locale: tr })}</h2>
            <p className="text-purple-200 font-bold uppercase tracking-[0.2em] text-xs">{format(day, "EEEE", { locale: tr })} • {dayEvents.length} Etkinlik</p>
          </div>
          <CalendarIcon className="absolute -right-4 -bottom-4 w-40 h-40 text-white/5 rotate-12" />
        </div>

        <div className="space-y-4">
          {dayEvents.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border-2 border-dashed border-slate-100">
               <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <CalendarDays className="w-8 h-8 text-slate-200" />
               </div>
               <h3 className="text-lg font-bold text-slate-800 mb-1">Bugün Serbest Gün</h3>
               <p className="text-sm text-slate-500 font-medium">Bu tarihe ait herhangi bir planlanmış etkinlik veya hatırlatma bulunmuyor.</p>
            </div>
          ) : (
            dayEvents.sort((a,b) => parseISO(a.startDate).getTime() - parseISO(b.startDate).getTime()).map(e => (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={e.id}
                onClick={() => openEditModal(e)}
                className={`bg-white rounded-3xl p-6 border group cursor-pointer transition-all hover:shadow-xl hover:scale-[1.01] active:shadow-sm active:scale-[0.99] relative overflow-hidden ${
                  e.priority ? "border-red-200 bg-red-50/10 shadow-lg shadow-red-500/5" : "border-slate-100 shadow-sm"
                }`}
              >
                <div className={`absolute top-0 left-0 w-2 h-full ${e.priority ? "bg-red-500 shadow-[0_0_20px_rgba(239,68,68,0.5)]" : EVENT_TYPE_COLORS[e.type]}`} />
                
                <div className="flex flex-col md:flex-row md:items-center gap-6">
                  <div className="shrink-0 flex items-center gap-3">
                    <div className="bg-slate-50 px-4 py-2 rounded-2xl border border-slate-100 flex flex-col items-center">
                       <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{format(parseISO(e.startDate), "HH:mm")}</span>
                       <div className="w-full h-px bg-slate-200 my-1" />
                       <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{format(parseISO(e.endDate), "HH:mm")}</span>
                    </div>
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                       <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase text-white shadow-xs ${EVENT_TYPE_COLORS[e.type]}`}>
                          {e.type}
                       </span>
                       {e.priority && (
                         <span className="bg-red-600 text-white px-2 py-0.5 rounded-lg text-[9px] font-black shadow-md shadow-red-500/20 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            ACİL
                         </span>
                       )}
                    </div>
                    <h3 className={`text-xl font-black mb-1 ${e.priority ? "text-red-900" : "text-slate-800"}`}>
                      {e.title}
                    </h3>
                    <p className="text-sm text-slate-500 font-medium leading-relaxed">
                      {e.description || "Henüz bir detay eklenmedi."}
                    </p>
                  </div>

                  <div className="shrink-0 flex items-center gap-2 self-end md:self-center">
                     <button 
                       onClick={(e_ui) => { e_ui.stopPropagation(); toggleComplete(e.id); }}
                       className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                         e.completed ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30" : "bg-slate-50 text-slate-400 hover:bg-slate-100"
                       }`}
                     >
                       <CheckCircle2 className="w-5 h-5" />
                     </button>
                     <button 
                       onClick={(e_ui) => { e_ui.stopPropagation(); deleteEvent(e.id); }}
                       className="w-10 h-10 rounded-xl bg-red-50 text-red-500 flex items-center justify-center hover:bg-red-100 transition-all cursor-pointer"
                     >
                       <Trash2 className="w-5 h-5" />
                     </button>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="p-4 md:p-8 max-w-[1600px] mx-auto min-h-screen bg-slate-50/50">
      
      {/* --- DASHBOARD HEADER --- */}
      <div className="mb-8 space-y-6">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-950 rounded-2xl flex items-center justify-center shadow-xl shadow-purple-900/10">
                <CalendarIcon className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">Akademik Takvim</h1>
            </div>
            <p className="text-sm text-slate-500 font-bold uppercase tracking-[0.2em] ml-15">EĞİTİM YILI KURUMSAL PLANI</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 bg-white p-2 rounded-[28px] shadow-sm border border-slate-100">
             <div className="flex items-center gap-2 px-2 mr-2">
                <button 
                  onClick={() => {
                    const adjustDays = view === "aylık" ? 0 : view === "haftalık" ? 7 : 1;
                    const adjustMonths = view === "aylık" ? 1 : 0;
                    if (adjustMonths) setCurrentDate(subMonths(currentDate, 1));
                    else setCurrentDate(subDays(currentDate, adjustDays));
                  }}
                  className="w-10 h-10 rounded-2xl bg-slate-50 hover:bg-slate-100 flex items-center justify-center transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5 text-slate-600" />
                </button>
                <div className="min-w-[140px] text-center">
                  <span className="text-sm font-black text-purple-900 uppercase">
                    {view === "günlük" ? format(currentDate, "d MMMM yyyy", { locale: tr }) : format(currentDate, "MMMM yyyy", { locale: tr })}
                  </span>
                </div>
                <button 
                  onClick={() => {
                    const adjustDays = view === "aylık" ? 0 : view === "haftalık" ? 7 : 1;
                    const adjustMonths = view === "aylık" ? 1 : 0;
                    if (adjustMonths) setCurrentDate(addMonths(currentDate, 1));
                    else setCurrentDate(addDays(currentDate, adjustDays));
                  }}
                  className="w-10 h-10 rounded-2xl bg-slate-50 hover:bg-slate-100 flex items-center justify-center transition-all cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5 text-slate-600" />
                </button>
             </div>

             <div className="h-10 w-px bg-slate-100 mx-1 hidden sm:block" />

             <div className="bg-slate-50 p-1 rounded-2xl flex items-center gap-1 shrink-0">
               {[
                 { id: "aylık", label: "AY", icon: CalendarDays },
                 { id: "haftalık", label: "HAFTA", icon: CalendarRange },
                 { id: "günlük", label: "GÜN", icon: LayoutList }
               ].map((v) => (
                 <button
                   key={v.id}
                   onClick={() => setView(v.id as any)}
                   className={`px-4 py-2 rounded-xl text-[10px] font-black transition-all flex items-center gap-2 cursor-pointer ${
                     view === v.id ? "bg-white text-purple-900 shadow-md ring-1 ring-slate-100" : "text-slate-400 hover:text-slate-600"
                   }`}
                 >
                   <v.icon className={`w-3.5 h-3.5 ${view === v.id ? "text-purple-600" : ""}`} />
                   {v.label}
                 </button>
               ))}
             </div>

             <div className="relative">
               <button
                 onClick={() => setShowAddDropdown(!showAddDropdown)}
                 className="bg-purple-950 hover:bg-purple-900 text-white font-black text-xs px-6 py-3 rounded-2xl flex items-center gap-2 transition-all shadow-xl shadow-purple-900/10 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
               >
                 <Plus className="w-4 h-4" />
                 PLAN EKLE
                 <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAddDropdown ? "rotate-180" : ""}`} />
               </button>

               <AnimatePresence>
                 {showAddDropdown && (
                   <>
                     <div className="fixed inset-0 z-40" onClick={() => setShowAddDropdown(false)} />
                     <motion.div
                       initial={{ opacity: 0, y: 10, scale: 0.95 }}
                       animate={{ opacity: 1, y: 0, scale: 1 }}
                       exit={{ opacity: 0, y: 10, scale: 0.95 }}
                       className="absolute right-0 mt-2 w-56 bg-white border border-slate-100 rounded-2xl shadow-xl z-50 overflow-hidden py-1.5"
                     >
                       <button
                         onClick={() => {
                           setEditingEvent(null);
                           setFormData({
                             title: "",
                             description: "",
                             type: "toplantı",
                             category: "MEB Yıllık Çalışma Planı",
                             startDate: format(currentDate, "yyyy-MM-dd'T'09:00"),
                             endDate: format(currentDate, "yyyy-MM-dd'T'17:00"),
                             priority: false,
                             reminderLeadDays: 3,
                             completed: false,
                             stopReminding: false,
                             responsibleMembers: [],
                           });
                           setTempStaffName("");
                           setIsAddModalOpen(true);
                           setShowAddDropdown(false);
                         }}
                         className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                       >
                         <Plus className="w-4 h-4 text-purple-600" />
                         Manuel Plan Ekle
                       </button>
                       <div className="h-px bg-slate-50 mx-2 my-1" />
                       <button
                         onClick={() => {
                           downloadExcelTemplate();
                           setShowAddDropdown(false);
                         }}
                         className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                       >
                         <Download className="w-4 h-4 text-emerald-600" />
                         Excel Şablonu İndir
                       </button>
                       <label className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer">
                         <Upload className="w-4 h-4 text-blue-600" />
                         Excel ile Yükle
                         <input type="file" className="hidden" accept=".xlsx, .xls" onChange={handleExcelUpload} />
                       </label>
                     </motion.div>
                   </>
                 )}
               </AnimatePresence>
             </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* --- LEFT: REMINDERS RAIL --- */}
        <div className="lg:col-span-3 space-y-6 lg:sticky lg:top-8 overflow-y-auto max-h-[calc(100vh-100px)] scrollbar-hide">
          <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 -mr-12 -mt-12 rounded-full blur-2xl" />
            
            <div className="flex items-center justify-between mb-6 relative">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                  <Bell className="w-4 h-4 text-amber-600" />
                </div>
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Hatırlatmalar</h3>
              </div>
              <span className="bg-amber-100 text-amber-600 text-[10px] font-black px-2 py-0.5 rounded-full ring-2 ring-amber-50">
                {activeReminders.length}
              </span>
            </div>

            <div className="space-y-4">
              <AnimatePresence mode="popLayout">
                {activeReminders.length === 0 ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-8 text-center bg-slate-50/50 rounded-2xl border-2 border-dashed border-slate-100">
                    <CheckCircle2 className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                    <p className="text-[10px] font-bold text-slate-400 uppercase leading-snug">Güncel bir<br/>uyarı bulunmuyor</p>
                  </motion.div>
                ) : (
                  activeReminders.map((e) => (
                    <motion.div
                      layout
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      key={e.id}
                      className={`p-3 rounded-2xl border transition-all relative overflow-hidden group ${
                        e.priority ? "bg-red-50 border-red-100 shadow-md shadow-red-500/5" : "bg-white border-slate-100 shadow-xs hover:border-amber-200"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                         <div className={`shrink-0 w-2 h-2 rounded-full mt-1.5 ${e.priority ? "bg-red-500 animate-pulse" : "bg-amber-400"}`} />
                         <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-1">
                               <p className={`text-[11px] font-black truncate leading-none ${e.priority ? "text-red-900" : "text-slate-800"}`}>
                                 {e.title}
                               </p>
                               {e.priority && <Check className="w-3 h-3 text-red-600 shrink-0" />}
                            </div>
                            <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 mb-2 uppercase">
                               <Clock className="w-2.5 h-2.5" />
                               {differenceInDays(parseISO(e.startDate), new Date()) > 0 
                                 ? `${differenceInDays(parseISO(e.startDate), new Date())} Gün Kaldı` 
                                 : "Devam Ediyor"}
                            </div>
                            
                            <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                               <button 
                                 onClick={() => toggleComplete(e.id)}
                                 className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg hover:bg-emerald-100 transition-all cursor-pointer"
                               >
                                 TAMAMLA
                               </button>
                               <button 
                                 onClick={() => toggleStopReminding(e.id)}
                                 className="text-[9px] font-black text-slate-500 bg-slate-100 px-2 py-1 rounded-lg hover:bg-slate-200 transition-all cursor-pointer"
                               >
                                 SONLANDIR
                               </button>
                            </div>
                         </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* --- RIGHT: MAIN CALENDAR CANVAS --- */}
        <div className="lg:col-span-9">
           <AnimatePresence mode="wait">
             <motion.div
               key={view + currentDate.toString()}
               initial={{ opacity: 0, y: 10 }}
               animate={{ opacity: 1, y: 0 }}
               exit={{ opacity: 0, y: -10 }}
               transition={{ duration: 0.2 }}
             >
               {view === "aylık" && renderMonthGrid()}
               {view === "haftalık" && renderWeeklyList()}
               {view === "günlük" && renderDailyList()}
             </motion.div>
           </AnimatePresence>
        </div>
      </div>

      {/* --- ADD / EDIT MODAL --- */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
             <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               onClick={closeModal}
               className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" 
             />
             <motion.div
               initial={{ opacity: 0, scale: 0.9, y: 20 }}
               animate={{ opacity: 1, scale: 1, y: 0 }}
               exit={{ opacity: 0, scale: 0.9, y: 20 }}
               className="bg-white rounded-[32px] w-full max-w-xl shadow-2xl relative z-20 overflow-hidden border border-white/20"
             >
               <div className="bg-purple-950 p-8 text-white relative overflow-hidden">
                  <div className="relative z-10">
                    <h2 className="text-2xl font-black mb-1">{editingEvent ? "Planı Güncelle" : "Yeni Akademik Plan"}</h2>
                    <p className="text-purple-300 text-xs font-bold uppercase tracking-widest">Süreci Detaylandırın ve Hatırlatmaları Ayarlayın</p>
                  </div>
                  <CalendarIcon className="absolute -right-4 -bottom-4 w-32 h-32 text-white/5 rotate-12" />
               </div>

               <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto scrollbar-thin">
                  <div className="space-y-4">
                    
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">PLAN TÜRÜ</label>
                      <select
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value as PlanCategory })}
                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-3.5 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-300 transition-all appearance-none cursor-pointer"
                      >
                        {PLAN_CATEGORIES.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">ETKİNLİK BAŞLIĞI</label>
                      <div className="relative">
                        <Type className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={formData.title}
                          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-300 transition-all"
                          placeholder="Örn: Veli Toplantısı veya Deneme Sınavı"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">AÇIKLAMA</label>
                      <textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        rows={3}
                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 text-sm font-bold placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-300 transition-all resize-none"
                        placeholder="Etkinlik hakkında kısa notlar..."
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                       <div className="space-y-1.5">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">BAŞLANGIÇ</label>
                          <input
                            type="datetime-local"
                            value={formData.startDate.includes("T") ? formData.startDate : `${formData.startDate}T09:00`}
                            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                            className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-300"
                          />
                       </div>
                       <div className="space-y-1.5">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">BİTİŞ</label>
                          <input
                            type="datetime-local"
                            value={formData.endDate.includes("T") ? formData.endDate : `${formData.endDate}T17:00`}
                            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                            className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-300"
                          />
                       </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                       <div className="space-y-1.5">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">ETKİNLİK TİPİ</label>
                          <select
                            value={formData.type}
                            onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                            className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-300"
                          >
                            <option value="toplantı">Toplantı</option>
                            <option value="etkinlik">Etkinlik</option>
                            <option value="hatırlatma">Hatırlatma</option>
                            <option value="diğer">Diğer</option>
                          </select>
                       </div>
                       <div className="space-y-1.5">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">UYARI SÜRESİ</label>
                          <select
                            value={formData.reminderLeadDays}
                            onChange={(e) => setFormData({ ...formData, reminderLeadDays: parseInt(e.target.value) })}
                            className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-300"
                          >
                            <option value={1}>1 Gün Önce</option>
                            <option value={3}>3 Gün Önce</option>
                            <option value={7}>1 Hafta Önce</option>
                            <option value={14}>2 Hafta Önce</option>
                          </select>
                       </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between mb-1 px-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">SORUMLU ÜYELER / PERSONEL</label>
                        <span className="text-[9px] font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">{formData.responsibleMembers.length} Personel</span>
                      </div>
                      
                      <div className="space-y-3">
                         <div className="flex flex-wrap gap-2 mb-2 min-h-[40px] p-2 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                           {formData.responsibleMembers.length === 0 ? (
                             <p className="text-[10px] text-slate-400 font-medium italic mt-1.5 ml-2">Henüz personel atanmadı.</p>
                           ) : (
                             formData.responsibleMembers.map(member => (
                               <motion.div
                                 layout
                                 initial={{ scale: 0.8, opacity: 0 }}
                                 animate={{ scale: 1, opacity: 1 }}
                                 key={member}
                                 className="bg-white border border-slate-100 flex items-center gap-2 py-1 px-2.5 rounded-xl text-xs font-bold text-slate-700 shadow-sm transition-all hover:border-red-200 group"
                               >
                                 <Users className="w-3.5 h-3.5 text-slate-400" />
                                 {member}
                                 <button
                                   onClick={() => removeResponsibleMember(member)}
                                   className="text-slate-300 hover:text-red-500 transition-colors"
                                 >
                                   <Trash2 className="w-3.5 h-3.5" />
                                 </button>
                               </motion.div>
                             ))
                           )}
                         </div>

                         <div className="flex gap-2 relative">
                           <div className="flex-1 relative">
                             <button
                               type="button"
                               onClick={() => setShowStaffDropdown(!showStaffDropdown)}
                               className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-3.5 px-4 text-xs font-bold text-slate-700 flex items-center justify-between hover:bg-slate-100 transition-all focus:ring-2 focus:ring-purple-500/20"
                             >
                                <div className="flex items-center gap-3">
                                  <UserPlus className="w-4 h-4 text-slate-400" />
                                  <span className={tempStaffName ? "text-slate-800" : "text-slate-400"}>
                                    {tempStaffName || "Personel Seçin..."}
                                  </span>
                                </div>
                                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showStaffDropdown ? "rotate-180" : ""}`} />
                             </button>

                             <AnimatePresence>
                               {showStaffDropdown && (
                                 <>
                                   <div className="fixed inset-0 z-[60]" onClick={() => setShowStaffDropdown(false)} />
                                   <motion.div
                                     initial={{ opacity: 0, y: 5, scale: 0.98 }}
                                     animate={{ opacity: 1, y: 0, scale: 1 }}
                                     exit={{ opacity: 0, y: 5, scale: 0.98 }}
                                     className="absolute bottom-full mb-2 left-0 w-full bg-white border border-slate-100 rounded-2xl shadow-2xl z-[70] overflow-hidden py-2"
                                   >
                                      <div className="max-h-48 overflow-y-auto scrollbar-hide">
                                        {availableStaff.length === 0 ? (
                                          <div className="p-4 text-center">
                                            <p className="text-[10px] font-bold text-slate-400">Kayıtlı personel bulunamadı.</p>
                                          </div>
                                        ) : (
                                          availableStaff.map(s => (
                                            <button
                                              key={s.id}
                                              type="button"
                                              onClick={() => {
                                                addResponsibleMember(s.fullName);
                                                setShowStaffDropdown(false);
                                              }}
                                              className="w-full text-left px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-purple-50 hover:text-purple-700 transition-colors flex items-center gap-3"
                                            >
                                              <div className="w-6 h-6 rounded-lg bg-slate-100 flex items-center justify-center text-[10px] uppercase">
                                                {s.fullName.substring(0,2)}
                                              </div>
                                              {s.fullName}
                                            </button>
                                          ))
                                        )}
                                      </div>
                                      <div className="h-px bg-slate-50 my-1" />
                                      <div className="p-2">
                                         <input 
                                           type="text" 
                                           placeholder="Manuel isim girin..."
                                           value={tempStaffName}
                                           onChange={(e) => setTempStaffName(e.target.value)}
                                           onKeyDown={(e) => {
                                             if (e.key === "Enter") {
                                               addResponsibleMember(tempStaffName);
                                               setShowStaffDropdown(false);
                                             }
                                           }}
                                           className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-[10px] font-bold focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                                         />
                                      </div>
                                   </motion.div>
                                 </>
                               )}
                             </AnimatePresence>
                           </div>
                         </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                       <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${formData.priority ? "bg-red-500 text-white animate-pulse" : "bg-slate-200 text-slate-400"}`}>
                             <Flag className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-black text-slate-800 uppercase">Öncelikli Hatırlatma</p>
                            <p className="text-[10px] font-bold text-slate-400">Arka plan kırmızı olur ve işaretlenir.</p>
                          </div>
                       </div>
                       <button
                         type="button"
                         onClick={() => setFormData({ ...formData, priority: !formData.priority })}
                         className={`w-12 h-6 rounded-full relative transition-all ${formData.priority ? "bg-red-500" : "bg-slate-300"}`}
                       >
                         <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${formData.priority ? "left-7" : "left-1"}`} />
                       </button>
                    </div>
                  </div>
               </div>

               <div className="p-8 bg-slate-50 border-t border-slate-100 flex items-center gap-4">
                  <button
                    onClick={closeModal}
                    className="flex-1 py-4 rounded-2xl text-[11px] font-black uppercase text-slate-500 hover:bg-slate-200 transition-all cursor-pointer"
                  >
                    VAZGEÇ
                  </button>
                  <button
                    onClick={handleAddOrUpdateEvent}
                    className="flex-[2] py-4 rounded-2xl text-[11px] font-black uppercase bg-purple-950 text-white shadow-xl shadow-purple-900/20 hover:bg-purple-900 hover:scale-[1.02] transition-all cursor-pointer"
                  >
                    {editingEvent ? "GÜNCELLEMEYİ KAYDET" : "AJANDAYA EKLE"}
                  </button>
               </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
