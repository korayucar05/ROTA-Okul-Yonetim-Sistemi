import React, { useState } from "react";
import { MessageCircle, Users } from "lucide-react";
import WhatsappModule from "./WhatsappModule";
import GroupsModule from "./GroupsModule";

export default function MessageToolsModule() {
  const [currentSubTab, setCurrentSubTab] = useState<"whatsapp" | "groups">("whatsapp");

  return (
    <div id="message-tools-tab" className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Dynamic Tab Switcher */}
      <div className="bg-white border-2 border-dashed border-purple-950 rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="bg-purple-950 bg-theme-pattern p-1.5 rounded-2xl flex items-center overflow-x-auto max-w-3xl w-full sm:w-[600px] gap-1.5 scrollbar-hide h-[52px] shrink-0">
          <button
            onClick={() => setCurrentSubTab("whatsapp")}
            className={`flex-none flex items-center justify-center gap-1.5 px-4 rounded-xl text-[11px] font-bold transition-all cursor-pointer border whitespace-nowrap h-[40px] ${
              currentSubTab === "whatsapp"
                ? "bg-white text-purple-900 shadow-sm border-transparent"
                : "text-purple-200 hover:text-white hover:bg-purple-900/50 border-white"
            }`}
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            Mesaj Entegrasyonu
          </button>
          
          <button
            onClick={() => setCurrentSubTab("groups")}
            className={`flex-none flex items-center justify-center gap-1.5 px-4 rounded-xl text-[11px] font-bold transition-all cursor-pointer border whitespace-nowrap h-[40px] ${
              currentSubTab === "groups"
                ? "bg-white text-purple-900 shadow-sm border-transparent"
                : "text-purple-200 hover:text-white hover:bg-purple-900/50 border-white"
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            Oluşturulan Gruplar
          </button>
        </div>
      </div>

      {/* Content Canvas */}
      <div className="mt-4">
        {currentSubTab === "whatsapp" ? (
          <div className="bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm">
             <WhatsappModule />
          </div>
        ) : (
          <div className="bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm">
            <GroupsModule />
          </div>
        )}
      </div>
    </div>
  );
}
