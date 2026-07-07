import React, { useState } from "react";
import {
  Megaphone,
  Plus,
  Trash2,
  Calendar,
  Bookmark,
  Check,
  X,
  AlertCircle,
} from "lucide-react";
import { Announcement } from "../types";

interface AnnouncementModuleProps {
  announcements: Announcement[];
  setAnnouncements: React.Dispatch<React.SetStateAction<Announcement[]>>;
}

export default function AnnouncementModule({
  announcements,
  setAnnouncements,
}: AnnouncementModuleProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formError, setFormError] = useState("");

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    tag: "Genel" as "Önemli" | "Genel" | "Etkinlik",
  });

  const handleDelete = (id: string) => {
    if (
      window.confirm(
        "Bu duyuruyu panodan kaldırmak istediğinizden emin misiniz?",
      )
    ) {
      setAnnouncements((prev) => prev.filter((ann) => ann.id !== id));
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim() || !formData.content.trim()) {
      setFormError("Lütfen duyuru başlığını ve detaylı içeriğini doldurunuz.");
      return;
    }

    const newAnnouncement: Announcement = {
      id: `ANN-${Math.floor(100 + Math.random() * 900)}`,
      title: formData.title.trim(),
      content: formData.content.trim(),
      date: new Date().toISOString().split("T")[0],
      tag: formData.tag,
    };

    setAnnouncements((prev) => [newAnnouncement, ...prev]);
    setIsModalOpen(false);
  };

  return (
    <div
      id="announcements-tab"
      className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6"
    >
      {/* Heading */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 tracking-tight">
            Akademik Takvim & Duyuru Yönetimi
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Tüm veli, öğrenci ve öğretmenlerimize yönelik resmi kararlar, tatil
            ilanları ve okul içi sosyal etkinlikler.
          </p>
        </div>
        <button
          id="new-announcement-btn"
          onClick={() => {
            setFormData({ title: "", content: "", tag: "Genel" });
            setFormError("");
            setIsModalOpen(true);
          }}
          className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-4 py-2.5 rounded-xl cursor-pointer flex items-center gap-2 shadow-sm shadow-indigo-600/10 hover:scale-[1.02] transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Panoya Duyuru Yaz</span>
        </button>
      </div>

      {/* Main announcements cards container - elegant vertical timeline */}
      <div id="announcement-list-timeline" className="space-y-6 max-w-4xl">
        {announcements.map((ann, idx) => (
          <div
            id={`ann-card-${ann.id}`}
            key={ann.id}
            className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all group relative flex flex-col sm:flex-row gap-5 items-start"
          >
            {/* Tag block */}
            <div className="shrink-0 flex sm:flex-col items-start gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 text-[10px] font-black px-2.5 py-1 rounded-lg border ${
                  ann.tag === "Önemli"
                    ? "bg-rose-50 text-rose-600 border-rose-100"
                    : ann.tag === "Etkinlik"
                      ? "bg-sky-50 text-sky-600 border-sky-100"
                      : "bg-indigo-50 text-indigo-600 border-indigo-100"
                }`}
              >
                <Bookmark className="w-3 h-3" />
                {ann.tag}
              </span>

              <div className="flex items-center gap-1 text-[11px] text-slate-400 font-bold font-mono">
                <Calendar className="w-3.5 h-3.5" />
                <span>{ann.date}</span>
              </div>
            </div>

            {/* Visual Timeline connector lines */}
            <div className="hidden sm:block w-px self-stretch bg-slate-100 relative">
              <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-slate-350 border border-white"></div>
            </div>

            {/* Content block */}
            <div className="flex-1 space-y-2 text-left">
              <h3 className="font-extrabold text-slate-800 text-base leading-snug group-hover:text-indigo-600 transition-colors">
                {ann.title}
              </h3>
              <p className="text-xs text-slate-500 font-medium leading-relaxed whitespace-pre-line">
                {ann.content}
              </p>
            </div>

            {/* Trash button triggers action */}
            <button
              onClick={() => handleDelete(ann.id)}
              className="absolute top-4 right-4 p-2 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all cursor-pointer opacity-0 group-hover:opacity-100"
              title="Duyuruyu Sil"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <span className="absolute bottom-4 right-4 text-[10px] text-slate-350 font-semibold font-mono">
              Kimlik: {ann.id}
            </span>
          </div>
        ))}

        {announcements.length === 0 && (
          <div className="bg-white border border-slate-100 text-center py-16 rounded-3xl p-6 text-slate-400 font-semibold shadow-xs">
            Duyuru panosu şu an boş. Yeni bir duyuru ekleyerek
            başlayabilirsiniz.
          </div>
        )}
      </div>

      {/* New Announcement Modal */}
      {isModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsModalOpen(false);
            }
          }}
          id="announcement-modal-overlay"
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fadeIn"
        >
          <div
            id="ann-modal-container"
            className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto flex flex-col p-6"
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4 shrink-0">
              <div className="flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-lg">
                  Panoya Bildirim Yaz / Duyuru
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl flex items-center gap-2 text-xs mb-4">
                <AlertCircle className="w-4.5 h-4.5 shrink-0" />
                <span className="font-semibold">{formError}</span>
              </div>
            )}

            <form
              onSubmit={handleFormSubmit}
              className="space-y-4 text-xs font-semibold text-slate-600"
            >
              <div>
                <label className="block text-slate-700 font-bold mb-1.5">
                  Duyuru Etiketi
                </label>
                <div className="flex gap-2">
                  {(["Genel", "Önemli", "Etkinlik"] as const).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setFormData({ ...formData, tag })}
                      className={`px-4 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                        formData.tag === tag
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1.5">
                  Duyuru Başlığı *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Başlık yazınız..."
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1.5">
                  Duyuru Detayı & İçeriği *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Duyuru detaylarını buraya detaylıca yazınız..."
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none min-h-[100px] resize-y leading-relaxed font-normal"
                ></textarea>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl cursor-pointer flex items-center gap-1.5 font-bold shadow-md shadow-indigo-600/10"
                >
                  <Check className="w-4 h-4" />
                  <span>Duyuruyu Yayınla</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
