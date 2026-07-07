import React, { useState } from "react";
import {
  PenTool,
  Target,
  GraduationCap,
  LayoutGrid,
  Palette,
  Plus,
} from "lucide-react";
import ScoringModule from "./ScoringModule";
import OpticFormModule from "./OpticFormModule";

export default function ExamToolsModule() {
  const [currentTab, setCurrentTab] = useState<
    "optic-form" | "scoring" | "yok-atlas" | "design"
  >("optic-form");

  const tabs = [
    { id: "optic-form", label: "Optik Form Yönetimi", icon: LayoutGrid },
    { id: "scoring", label: "Puanlama Sistemi", icon: PenTool },
    { id: "yok-atlas", label: "YÖK Atlas Entegrasyonu", icon: GraduationCap },
    { id: "design", label: "Tasarım", icon: Palette },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="bg-white border-2 border-dashed border-purple-950 rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="bg-purple-950 bg-theme-pattern p-1.5 rounded-2xl flex items-center overflow-x-auto gap-1 w-full flex-1 sm:w-auto scrollbar-hide h-[52px] shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() =>
                  setCurrentTab(
                    tab.id as "optic-form" | "scoring" | "yok-atlas" | "design",
                  )
                }
                className={`flex-none flex items-center justify-center gap-1.5 px-4 rounded-xl text-[11px] font-bold transition-all cursor-pointer border whitespace-nowrap h-[40px] ${
                  currentTab === tab.id
                    ? "bg-white text-purple-900 shadow-sm border-transparent"
                    : "text-purple-200 hover:text-white hover:bg-purple-900/50 border-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="shrink-0 flex items-center">
          {currentTab === "optic-form" && (
            <button
              onClick={() =>
                document.getElementById("add-optic-form-btn")?.click()
              }
              className="bg-purple-950 hover:bg-purple-900 water-ripple-hover text-white font-bold text-xs px-5 rounded-2xl cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-purple-950/10 hover:scale-[1.01] transition-all whitespace-nowrap h-[52px]"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Yeni Optik Şablon (.fmt) Yükle</span>
            </button>
          )}
        </div>
      </div>

      {currentTab === "scoring" ? (
        <ScoringModule />
      ) : currentTab === "optic-form" ? (
        <OpticFormModule />
      ) : (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 min-h-[400px] flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 bg-purple-50 rounded-2xl flex items-center justify-center mb-4 text-purple-600">
            <Target className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 mb-2">
            {currentTab === "optic-form" && "Optik Form Optimizasyonu"}
            {currentTab === "yok-atlas" && "YÖK Atlas Analiz Aracı"}
            {currentTab === "design" && "Tasarım ve Özelleştirme"}
          </h3>
          <p className="text-sm text-slate-500 max-w-sm">
            Seçilen araca ait modül ve içerikler bu ekranda görüntülenecektir.
          </p>
        </div>
      )}
    </div>
  );
}
