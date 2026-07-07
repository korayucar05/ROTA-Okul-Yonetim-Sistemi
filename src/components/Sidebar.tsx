import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Home,
  Bell,
  MessageSquare,
  Database,
  School,
  Users,
  BookOpen,
  GraduationCap,
  Calendar,
  MessageCircle,
  HardDrive,
  Settings as SettingsIcon,
  HelpCircle,
  X,
  Megaphone,
  ClipboardCheck,
  Edit3,
  BarChart,
  CalendarDays,
  FileText,
  Shield,
  Heart,
  Scale,
  Sparkles,
  LayoutTemplate,
  Mic,
  ChevronDown,
  ChevronRight,
  Menu,
  ChevronLeft,
  User,
} from "lucide-react";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function Sidebar({ activeTab, setActiveTab }: SidebarProps) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  
  // Track expanded groups in normal mode
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    "data-group": true,
    "messages-group": false,
    "exams-group": false,
    "daredi-group": false,
    "hdd-group": false,
    "kelebek-group": false,
    "test-group": false,
  });

  // Listen to mobile menu toggle event from Header
  useEffect(() => {
    const handleToggle = () => setIsMobileOpen((prev) => !prev);
    const handleClose = () => setIsMobileOpen(false);
    
    window.addEventListener("toggle-sidebar", handleToggle);
    window.addEventListener("close-sidebar", handleClose);
    
    return () => {
      window.removeEventListener("toggle-sidebar", handleToggle);
      window.removeEventListener("close-sidebar", handleClose);
    };
  }, []);

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const handleTabSelect = (tabId: string) => {
    setActiveTab(tabId);
    setIsMobileOpen(false); // Close mobile drawer when a tab is selected
  };

  const groups = [
    {
      id: "data-group",
      label: "Veri Yönetimi",
      icon: Database,
      color: {
        bg: "bg-blue-600",
        hover: "hover:bg-blue-700",
        text: "text-blue-500",
        border: "border-blue-500/30",
        hoverBg: "hover:bg-blue-500/10",
        activeBg: "bg-blue-500/15 text-blue-400",
      },
      subItems: [
        { id: "school-info", label: "Okul Bilgileri", icon: School },
        { id: "human-resources", label: "Okul Üyeleri", icon: Users },
        { id: "courses", label: "Okul Dersleri", icon: BookOpen },
        { id: "classes", label: "Okul Sınıf Bilgisi", icon: Users },
        { id: "message-tools", label: "Mesaj Araçları", icon: MessageCircle },
        { id: "exam-tools", label: "Sınav Araçları", icon: Edit3 },
        { id: "committees", label: "Kurul ve Komisyonlar", icon: GraduationCap },
        { id: "academic-calendar", label: "Akademik Takvim", icon: Calendar },
        { id: "database", label: "Veritabanı", icon: HardDrive },
        { id: "duty-info", label: "Nöbet Bilgileri", icon: CalendarDays },
        { id: "behavior-definitions", label: "Davranış Tanımları", icon: Heart },
      ],
    },
    {
      id: "messages-group",
      label: "WhatsApp",
      icon: MessageCircle,
      color: {
        bg: "bg-emerald-500",
        hover: "hover:bg-emerald-600",
        text: "text-emerald-500",
        border: "border-emerald-500/30",
        hoverBg: "hover:bg-emerald-500/10",
        activeBg: "bg-emerald-500/15 text-emerald-400",
      },
      subItems: [
        { id: "messages", label: "Mesaj Gönder", icon: MessageSquare },
        { id: "whatsapp", label: "Sınav Sonuçları", icon: MessageCircle },
        { id: "voice-messages", label: "Sesli Mesajlar", icon: Mic },
      ],
    },
    {
      id: "exams-group",
      label: "Ölçme Değerlendirme",
      icon: ClipboardCheck,
      color: {
        bg: "bg-purple-600",
        hover: "hover:bg-purple-700",
        text: "text-purple-500",
        border: "border-purple-500/30",
        hoverBg: "hover:bg-purple-500/10",
        activeBg: "bg-purple-500/15 text-purple-400",
      },
      subItems: [
        { id: "exam-prepare", label: "Sınav Hazırla", icon: Edit3 },
        { id: "exam-analysis", label: "Sınav Analiz", icon: BarChart },
        { id: "google-forms", label: "Google Forms", icon: FileText },
      ],
    },
    {
      id: "daredi-group",
      label: "Rehberlik & Disiplin",
      icon: Shield,
      color: {
        bg: "bg-teal-600",
        hover: "hover:bg-teal-700",
        text: "text-teal-500",
        border: "border-teal-500/30",
        hoverBg: "hover:bg-teal-500/10",
        activeBg: "bg-teal-500/15 text-teal-400",
      },
      subItems: [
        { id: "behavior", label: "Davranış", icon: Heart },
        { id: "guidance", label: "Rehberlik", icon: Users },
        { id: "discipline", label: "Disiplin", icon: Scale },
      ],
    },
    {
      id: "hdd-group",
      label: "HDD",
      icon: CalendarDays,
      color: {
        bg: "bg-rose-500",
        hover: "hover:bg-rose-600",
        text: "text-rose-500",
        border: "border-rose-500/30",
        hoverBg: "hover:bg-rose-500/10",
        activeBg: "bg-rose-500/15 text-rose-400",
      },
      subItems: [
        { id: "schedule-planner", label: "Ders Dağıtım Planı", icon: CalendarDays },
      ],
    },
    {
      id: "kelebek-group",
      label: "Ortak Sınavlar",
      icon: Sparkles,
      color: {
        bg: "bg-violet-500",
        hover: "hover:bg-violet-600",
        text: "text-violet-500",
        border: "border-violet-500/30",
        hoverBg: "hover:bg-violet-500/10",
        activeBg: "bg-violet-500/15 text-violet-400",
      },
      subItems: [
        { id: "kelebek-b", label: "Sınav Takvimi", icon: Sparkles },
        { id: "kelebek-a", label: "Oturum Bazlı Plan", icon: Sparkles },
      ],
    },
    {
      id: "test-group",
      label: "TEST",
      icon: Sparkles,
      color: {
        bg: "bg-orange-500",
        hover: "hover:bg-orange-600",
        text: "text-orange-500",
        border: "border-orange-500/30",
        hoverBg: "hover:bg-orange-500/10",
        activeBg: "bg-orange-500/15 text-orange-400",
      },
      subItems: [
        { id: "test", label: "Test Paneli", icon: Sparkles },
      ],
    },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-950 border-r border-slate-800 text-slate-200">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-md shadow-indigo-500/20">
            <School className="w-5 h-5 text-white" />
          </div>
          {!isMinimized && (
            <div className="flex flex-col">
              <span className="font-bold text-sm tracking-tight text-white leading-none">ROTA</span>
              <span className="text-[10px] text-slate-400 font-medium mt-0.5">Akıllı Okul Yönetim Sistemi</span>
            </div>
          )}
        </div>

        {/* Minimize Button on Desktop */}
        {!isMinimized && (
          <button
            onClick={() => setIsMinimized(true)}
            className="hidden md:flex h-8 w-8 items-center justify-center rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Daralt"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Scrollable Panel */}
      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-3 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
        
        {/* Dashboard Quick Access */}
        <div className="space-y-1">
          <button
            onClick={() => handleTabSelect("dashboard")}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "dashboard"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10 border border-indigo-500/20"
                : "text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent"
            }`}
          >
            <Home className="w-4.5 h-4.5 shrink-0" />
            {!isMinimized && <span>Genel Durum</span>}
          </button>
        </div>

        {/* Collapsible Accordion Navigation Groups */}
        <div className="space-y-2">
          {groups.map((group) => {
            const GroupIcon = group.icon;
            const isExpanded = expandedGroups[group.id];
            
            // Determine if group contains active item
            const hasActiveItem = group.subItems.some((sub) => sub.id === activeTab);
            
            return (
              <div key={group.id} className="space-y-1">
                {isMinimized ? (
                  /* MINIMIZED DESKTOP STATE: Icon strip with Tailwind Hover Menu Dropdowns */
                  <div className="relative group/mini flex justify-center">
                    <button
                      className={`h-11 w-11 flex items-center justify-center rounded-xl transition-all cursor-pointer border ${
                        hasActiveItem
                          ? `${group.color.bg} text-white border-transparent shadow-md`
                          : "text-slate-400 hover:text-white hover:bg-slate-900 border-transparent"
                      }`}
                    >
                      <GroupIcon className="w-4.5 h-4.5" />
                    </button>

                    {/* Popover Hover Dropdown */}
                    <div className="absolute left-full top-0 ml-2 w-56 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-2 hidden group-hover/mini:block z-50 animate-fadeIn">
                      <div className="px-3 py-1.5 border-b border-slate-800/60 mb-1.5">
                        <span className="font-bold text-[10px] uppercase tracking-wider text-slate-400">
                          {group.label}
                        </span>
                      </div>
                      <div className="space-y-0.5">
                        {group.subItems.map((sub) => {
                          const SubIcon = sub.icon;
                          const isSubActive = activeTab === sub.id;
                          return (
                            <button
                              key={sub.id}
                              onClick={() => handleTabSelect(sub.id)}
                              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[11px] font-bold transition-all text-left cursor-pointer ${
                                isSubActive
                                  ? "bg-slate-800 text-white border-l-2 border-indigo-500"
                                  : "text-slate-400 hover:text-white hover:bg-slate-800/40"
                              }`}
                            >
                              <SubIcon className="w-3.5 h-3.5" />
                              <span>{sub.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* EXPANDED DEFAULT STATE: Accordion Collapsible Item */
                  <div className={`rounded-2xl border transition-colors ${hasActiveItem ? "border-slate-800 bg-slate-950/40" : "border-transparent"}`}>
                    <button
                      onClick={() => toggleGroup(group.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-900 transition-all cursor-pointer`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
                          hasActiveItem 
                            ? `${group.color.bg} text-white border-transparent` 
                            : "bg-slate-900 text-slate-400 border-slate-800"
                        }`}>
                          <GroupIcon className="w-3.5 h-3.5" />
                        </div>
                        <span className="truncate">{group.label}</span>
                      </div>
                      <div>
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                        )}
                      </div>
                    </button>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.15 }}
                          className="overflow-hidden pl-3 pr-2 pb-2 mt-1 space-y-0.5"
                        >
                          {group.subItems.map((sub) => {
                            const SubIcon = sub.icon;
                            const isSubActive = activeTab === sub.id;
                            
                            return (
                              <button
                                key={sub.id}
                                onClick={() => handleTabSelect(sub.id)}
                                className={`w-full flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-[11px] font-bold tracking-wide transition-all text-left cursor-pointer border-l-2 ${
                                  isSubActive
                                    ? `border-indigo-500 ${group.color.activeBg}`
                                    : `border-transparent text-slate-400 ${group.color.hoverBg} hover:text-slate-100`
                                }`}
                              >
                                <SubIcon className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{sub.label}</span>
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer / Minimize Action & User Card */}
      <div className="p-3 border-t border-slate-800 shrink-0 space-y-2">
        {/* Desktop Maximize Button (Only visible when minimized) */}
        {isMinimized && (
          <div className="flex justify-center">
            <button
              onClick={() => setIsMinimized(false)}
              className="h-10 w-10 flex items-center justify-center rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Genişlet"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* User Card info */}
        <div className={`flex items-center gap-3 rounded-xl bg-slate-900/50 border border-slate-800/50 p-2 overflow-hidden ${isMinimized ? "justify-center" : ""}`}>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
            <User className="w-4 h-4" />
          </div>
          {!isMinimized && (
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] font-bold text-white truncate leading-none">Yönetici</span>
              <span className="text-[9px] text-slate-400 font-medium truncate mt-0.5">korayucar61@gmail.com</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* 1. DESKTOP PERMANENT SIDEBAR */}
      <div
        className={`hidden md:block h-screen shrink-0 transition-all duration-300 ${
          isMinimized ? "w-20" : "w-72"
        }`}
      >
        {sidebarContent}
      </div>

      {/* 2. MOBILE FLOATING ACCORDION DRAWER */}
      <AnimatePresence>
        {isMobileOpen && (
          <>
            {/* Backdrop layer */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileOpen(false)}
              className="fixed inset-0 bg-black z-40 md:hidden"
            />

            {/* Sidebar drawer body */}
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 w-72 h-full z-50 md:hidden shadow-2xl"
            >
              <div className="relative h-full">
                {sidebarContent}
                
                {/* Float-out close button */}
                <button
                  onClick={() => setIsMobileOpen(false)}
                  className="absolute right-[-44px] top-3 flex h-9 w-9 items-center justify-center rounded-xl bg-slate-950 text-slate-400 hover:text-white border border-slate-800 shadow-md cursor-pointer"
                  title="Kapat"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
