import React, { useState } from "react";
import {
  Search,
  Plus,
  Trash2,
  Edit2,
  Mail,
  Phone,
  Calendar,
  Clock,
  UserRound,
  Check,
  X,
  Sparkles,
  Sliders,
} from "lucide-react";
import { Teacher } from "../types";

export const AVAILABLE_BRANCHES = [
  "Almanca",
  "Beden Eğitimi",
  "Bilgisayar ve Yazılım",
  "Biyoloji",
  "Coğrafya",
  "Din Kültürü ve Ahlak Bilgisi",
  "Felsefe",
  "Fizik",
  "İngilizce",
  "Kimya",
  "Matematik",
  "Müzik",
  "Rehberlik",
  "Resim",
  "Sanat Tarihi",
  "Tarih",
  "Türk Dili ve Edebiyatı",
];

export const AVAILABLE_COMMISSIONS = [
  "Satın Alma Komisyonu",
  "Muayene ve Kabul Komisyonu",
  "Yazı İnceleme Kurulu",
  "Rehberlik Hizmetleri Yürütme Komisyonu",
  "Sosyal Etkinlikler Kurulu",
  "Öğrenci Davranışlarını Değerlendirme Kurulu",
  "Okul Aile Birliği Denetleme Kurulu",
];

interface TeacherModuleProps {
  teachers: Teacher[];
  setTeachers: React.Dispatch<React.SetStateAction<Teacher[]>>;
}

export default function TeacherModule({
  teachers,
  setTeachers,
}: TeacherModuleProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBranch, setSelectedBranch] = useState("Tümü");

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCommissionsOpen, setIsCommissionsOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    branch: "Öğretmen",
    email: "",
    phone: "",
    weeklyHours: "20",
    adminRole: "Yok",
    avatar: "",
    commissions: [] as string[],
  });

  const [formError, setFormError] = useState("");

  const filteredTeachers = [...teachers].filter((teacher) => {
    const matchesSearch =
      teacher.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      teacher.branch.toLowerCase().includes(searchTerm.toLowerCase()) ||
      teacher.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBranch =
      selectedBranch === "Tümü" || teacher.branch === selectedBranch;
    return matchesSearch && matchesBranch;
  }).sort((a, b) => a.name.localeCompare(b.name, "tr", { sensitivity: "base" }));

  const openAddModal = () => {
    setEditingTeacher(null);
    setFormData({
      name: "",
      branch: "Öğretmen",
      email: "",
      phone: "",
      weeklyHours: "20",
      adminRole: "Yok",
      avatar:
        "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=120",
      commissions: [],
    });
    setFormError("");
    setIsCommissionsOpen(false);
    setIsModalOpen(true);
  };

  const openEditModal = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setFormData({
      name: teacher.name,
      branch: teacher.branch || "Öğretmen",
      email: teacher.email,
      phone: teacher.phone,
      weeklyHours: (teacher.weeklyHours || 20).toString(),
      adminRole: teacher.adminRole || "Yok",
      avatar: teacher.avatar || "",
      commissions: teacher.commissions || [],
    });
    setFormError("");
    setIsCommissionsOpen(false);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    setDeleteTargetId(id);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.phone.trim()
    ) {
      setFormError(
        "Lütfen ad soyad, kurumsal e-posta ve irtibat telefonu giriniz.",
      );
      return;
    }

    const hours = parseInt(formData.weeklyHours) || 20;

    if (editingTeacher) {
      // Edit
      setTeachers((prev) => {
        const updated = prev.map((t) =>
          t.id === editingTeacher.id
            ? {
                ...t,
                name: formData.name.trim(),
                branch: formData.branch,
                email: formData.email.trim(),
                phone: formData.phone.trim(),
                weeklyHours: hours,
                adminRole: formData.adminRole,
                avatar: formData.avatar,
                commissions: formData.commissions,
              }
            : t,
        );
        return updated.sort((a, b) => a.name.localeCompare(b.name, "tr", { sensitivity: "base" }));
      });
    } else {
      // Create
      const newId = `ÖĞR-${Math.floor(100 + Math.random() * 900)}`;
      const newTeacher: Teacher = {
        id: newId,
        name: formData.name.trim(),
        branch: formData.branch,
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        weeklyHours: hours,
        assignedClassrooms: [],
        status: "Aktif",
        adminRole: formData.adminRole,
        commissions: formData.commissions,
        avatar:
          formData.avatar ||
          "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=120",
      };
      setTeachers((prev) => {
        const appended = [newTeacher, ...prev];
        return appended.sort((a, b) => a.name.localeCompare(b.name, "tr", { sensitivity: "base" }));
      });
    }

    setIsModalOpen(false);
  };

  return (
    <div id="teachers-tab" className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <button id="add-teacher-btn" onClick={openAddModal} className="hidden">
        Yeni Öğretmen Ata
      </button>

      {/* Filter and search bar */}
      <div id="teacher-filters" className="flex justify-end mb-4">
        <div className="flex items-center gap-3 shrink-0">
          <Sliders className="w-4 h-4 text-slate-400" />
          <select
            id="branch-selector"
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="bg-slate-50 border border-slate-200/80 text-xs px-3.5 py-2.5 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-600 font-bold focus:outline-none"
          >
            <option value="Tümü">Tüm Branşlar</option>
            {AVAILABLE_BRANCHES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Teachers Bento-styled Grid cards */}
      <div
        id="teachers-grid"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {filteredTeachers.map((teacher) => (
          <div
            id={`teacher-card-${teacher.id}`}
            key={teacher.id}
            className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all group flex flex-col relative"
          >
            {/* Top decorative gradient or action block */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <img
                  src={teacher.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(teacher.name)}&background=6366f1&color=fff`}
                  alt={teacher.name}
                  className="w-14 h-14 rounded-2xl object-cover ring-4 ring-indigo-50 border border-slate-100 shrink-0"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(teacher.name)}&background=6366f1&color=fff`;
                  }}
                />
                <div>
                  <h3 className="font-bold text-slate-800 text-base leading-snug group-hover:text-indigo-600 transition-colors">
                    {teacher.name}
                  </h3>
                  <span className="inline-flex items-center gap-1 text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-100/30 px-2 py-0.5 rounded-md font-bold mt-1 shadow-xs">
                    <Sparkles className="w-3 h-3" />
                    {teacher.branch}
                  </span>
                </div>
              </div>

              {/* Administrative role if exists */}
              {teacher.adminRole && teacher.adminRole !== "Yok" && (
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border bg-indigo-50 text-indigo-700 border-indigo-100 shadow-xs uppercase tracking-wider">
                  👑 {teacher.adminRole}
                </span>
              )}
            </div>

            {/* Quick summary line stats */}
            <div className="space-y-3 pt-4 border-t border-slate-50 flex-1 text-xs text-slate-600 font-medium font-sans">
              <div className="flex items-center gap-2.5 text-slate-500">
                <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                <a
                  href={`mailto:${teacher.email}`}
                  className="hover:text-indigo-600 hover:underline truncate"
                >
                  {teacher.email}
                </a>
              </div>
              <div className="flex items-center gap-2.5 text-slate-500">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{teacher.phone}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-500">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <span>
                  Haftalık: <b>{teacher.weeklyHours} saat</b> ek ders yükü
                </span>
              </div>

              {teacher.commissions && teacher.commissions.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap gap-1">
                  {teacher.commissions.map((comm, idx) => (
                    <span
                      key={idx}
                      className="bg-slate-50 text-slate-500 border border-slate-200/60 px-1.5 py-0.5 rounded text-[9px] font-bold"
                    >
                      💼 {comm}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Float Edit / Delete actions strip */}
            <div className="mt-5 flex items-center justify-end gap-1 shrink-0 pt-2 border-t border-slate-50 transition-all">
              <button
                onClick={() => openEditModal(teacher)}
                className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
              >
                <Edit2 className="w-3.5 h-3.5" />
                Düzenle
              </button>
              <button
                onClick={() => handleDelete(teacher.id)}
                className="flex items-center gap-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Sil
              </button>
            </div>
          </div>
        ))}
        {filteredTeachers.length === 0 && (
          <div className="col-span-full py-16 text-center text-slate-400 bg-white border border-slate-100 rounded-3xl p-6 shadow-xs font-semibold">
            Aradığınız niteliklere uyan öğretmen kadrosu bulunamadı.
          </div>
        )}
      </div>

      {/* Slide-in Teacher Dialog Modal */}
      {isModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsModalOpen(false);
            }
          }}
          id="teacher-modal-overlay"
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fadeIn"
        >
          <div
            id="teacher-modal-container"
            className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto flex flex-col p-6"
          >
            {/* Heading */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4 shrink-0">
              <div className="flex items-center gap-2">
                <UserRound className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-lg">
                  {editingTeacher
                    ? `${editingTeacher.name} Dosyasını Düzenle`
                    : "Akademik Kadroya Yeni Atama"}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error alerts */}
            {formError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl flex items-center gap-2 text-xs mb-4">
                <span className="font-semibold">{formError}</span>
              </div>
            )}

            {/* Form */}
            <form
              onSubmit={handleFormSubmit}
              className="space-y-4 text-xs font-medium text-slate-600 flex-1"
            >
              {/* Profile Image Single Upload & Name Surname Side-by-side */}
              <div className="flex items-center gap-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                {/* Left side: Avatar */}
                <div className="relative shrink-0">
                  <input
                    type="file"
                    accept="image/*"
                    id="teacher-avatar-upload-file"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          if (event.target?.result) {
                            setFormData((prev) => ({
                              ...prev,
                              avatar: event.target!.result as string,
                            }));
                          }
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                  <label
                    htmlFor="teacher-avatar-upload-file"
                    className="cursor-pointer group block relative"
                  >
                    <img
                      src={
                        formData.avatar ||
                        `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.name || "Öğretmen")}&background=6366f1&color=fff`
                      }
                      alt="Öğretmen Fotoğrafı"
                      className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shadow-xs group-hover:opacity-85 transition-all"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.name || "Öğretmen")}&background=6366f1&color=fff`;
                      }}
                    />
                    <div className="absolute inset-0 bg-black/45 rounded-2xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-white text-[9px] font-bold">
                        Yükle
                      </span>
                    </div>
                  </label>
                </div>

                {/* Right side: Teacher's Name & Surname & Branch */}
                <div className="flex-1 space-y-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1.5">
                      Öğretmen Adı Soyadı *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Örn: Fatih Terim"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1.5">
                      Branş *
                    </label>
                    <select
                      value={formData.branch}
                      onChange={(e) =>
                        setFormData({ ...formData, branch: e.target.value })
                      }
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none bg-white font-medium text-slate-800"
                    >
                      <option value="Öğretmen">Seçiniz...</option>
                      {AVAILABLE_BRANCHES.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    Kurumsal E-Posta *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="fatih.terim@okul.edu.tr"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    Cep Telefonu *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="0532 999 88 77"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1.5">
                  İdari Görevi (Varsa)
                </label>
                <select
                  value={formData.adminRole}
                  onChange={(e) =>
                    setFormData({ ...formData, adminRole: e.target.value })
                  }
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none bg-white font-medium text-slate-800"
                >
                  <option value="Yok">İdari Görevi Yok</option>
                  <option value="Okul Müdürü">Okul Müdürü</option>
                  <option value="Müdür Yardımcısı">Müdür Yardımcısı</option>
                </select>
              </div>

              {/* Actions */}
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
                  <span>
                    {editingTeacher
                      ? "Değişiklikleri Kaydet"
                      : "Sisteme Ekle ve Ata"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTargetId && (
        <div
          onClick={() => setDeleteTargetId(null)}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[100] p-4 animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-md w-[95%] p-6 space-y-4"
          >
            <div className="flex items-center gap-3 text-rose-600">
              <Trash2 className="w-6 h-6 shrink-0 bg-rose-50 p-1 rounded-lg" />
              <h3 className="font-bold text-slate-800 text-base">Öğretmeni Sil</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed font-semibold">
              Seçilen öğretmeni silmek istediğinizden emin misiniz? Bu öğretmenin atandığı tüm derslikler ve planlardaki atamaları temizlenecektir. Bu işlem geri alınamaz.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTargetId(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  setTeachers((prev) => prev.filter((t) => t.id !== deleteTargetId));
                  setDeleteTargetId(null);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl shadow-md shadow-rose-600/10 transition-colors cursor-pointer"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
