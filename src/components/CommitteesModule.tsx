import React, { useState, useEffect } from "react";
import {
  Users,
  Plus,
  Trash2,
  Edit3,
  Search,
  ChevronDown,
  Calendar,
  Info,
  UserCheck,
  Clock,
  ShieldAlert,
  ClipboardList,
  Sparkles,
  Award,
  BookOpen,
} from "lucide-react";
import { Teacher } from "../types";

const getPrincipalName = () => "Okul Müdürü";


export interface CommitteeMember {
  teacherId: string;
  teacherName: string;
  role: string; // 'Başkan Yardımcısı', 'Üye', 'Raportör', 'Yedek Üye', vs.
}

export interface SchoolCommittee {
  id: string;
  name: string;
  type: "Kurul" | "Komisyon" | "Ekip";
  description: string;
  presidentId: string; // teacherId
  presidentName: string;
  members: CommitteeMember[];
  establishmentDate: string;
  isActive: boolean;
}

interface CommitteesProps {
  teachers: Teacher[];
}

export default function CommitteesModule({ teachers }: CommitteesProps) {
  // Pre-populated committees list representing authentic Turkish high school commissions
  const defaultCommittees = (): SchoolCommittee[] => [
    {
      id: "COM-001",
      name: "Öğretmenler Kurulu",
      type: "Kurul",
      description:
        "Okul yöneticileri ve tüm öğretmenlerin katılımıyla eğitim öğretim planlamalarını, genel disiplin durumunu ve stratejik başarı hedeflerini değerlendirir.",
      presidentId: "",
      presidentName: `${getPrincipalName()} (Okul Müdürü)`,
      members: [
        {
          teacherId: "all",
          teacherName: "Tüm Öğretmen Kadrosu",
          role: "Daimi Üye",
        },
      ],
      establishmentDate: "2026-09-01",
      isActive: true,
    },
    {
      id: "COM-002",
      name: "Rehberlik Hizmetleri Yürütme Komisyonu",
      type: "Komisyon",
      description:
        "Okuldaki rehberlik ve psikolojik danışma hizmetlerinin yıllık planını yürütür, sınıf rehberlik faaliyetlerini organize eder.",
      presidentId: "TCH-001",
      presidentName: "Fatma Yılmaz",
      members: [
        {
          teacherId: "TCH-002",
          teacherName: "Ali Demir",
          role: "Üye (Sınıf Rehber Öğretmeni)",
        },
        { teacherId: "TCH-003", teacherName: "Zeynep Kaya", role: "Raportör" },
      ],
      establishmentDate: "2026-09-10",
      isActive: true,
    },
    {
      id: "COM-003",
      name: "Sosyal Etkinlikler Kurulu",
      type: "Kurul",
      description:
        "Okul bünyesinde kurulacak kulüpleri belirler, milli bayramların, anma ve kutlama günlerinin tören programlarını planlar.",
      presidentId: "TCH-004",
      presidentName: "Ahmet Şahin",
      members: [
        { teacherId: "TCH-005", teacherName: "Elif Öztürk", role: "Üye" },
        {
          teacherId: "TCH-006",
          teacherName: "Mehmet Arslan",
          role: "Üye (Kültür Kulübü Temsilcisi)",
        },
      ],
      establishmentDate: "2026-09-15",
      isActive: true,
    },
    {
      id: "COM-004",
      name: "Yazı İnceleme ve Seçme Kurulu",
      type: "Kurul",
      description:
        "Okul dergisi, panoları, web sitesi ve broşürlerde yayınlanacak her türlü görsel ve yazılı materyalin Türk Milli Eğitim mevzuatına uygunluğunu denetler.",
      presidentId: "TCH-003",
      presidentName: "Zeynep Kaya",
      members: [
        { teacherId: "TCH-002", teacherName: "Ali Demir", role: "Üye" },
        { teacherId: "TCH-007", teacherName: "Esra Çelik", role: "Yedek Üye" },
      ],
      establishmentDate: "2026-09-12",
      isActive: true,
    },
    {
      id: "COM-005",
      name: "Okul Sağlığı, Beslenme ve Güvenlik Kurulu",
      type: "Kurul",
      description:
        'Okul binası ve eklentilerinin hijyen denetimlerini yapar, "Okulum Temiz" ve sağlıklı beslenme koordinasyonunu düzenler.',
      presidentId: "TCH-008",
      presidentName: "Mustafa Yıldız",
      members: [
        { teacherId: "TCH-005", teacherName: "Elif Öztürk", role: "Üye" },
      ],
      establishmentDate: "2026-09-18",
      isActive: true,
    },
  ];

  // State
  const [committees, setCommittees] = useState<SchoolCommittee[]>(() => {
    try {
      const saved = localStorage.getItem("school_committees");
      return saved ? JSON.parse(saved) : defaultCommittees();
    } catch {
      return defaultCommittees();
    }
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("All");
  const [toast, setToast] = useState("");

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [formName, setFormName] = useState("");
  const [formType, setFormType] = useState<"Kurul" | "Komisyon" | "Ekip">(
    "Kurul",
  );
  const [formDescription, setFormDescription] = useState("");
  const [formPresidentId, setFormPresidentId] = useState("");
  const [formEstablishmentDate, setFormEstablishmentDate] =
    useState("2026-09-01");
  const [formMembers, setFormMembers] = useState<CommitteeMember[]>([]);

  // Helpers for adding members dynamically in form
  const [newMemberId, setNewMemberId] = useState("");
  const [newMemberRole, setNewMemberRole] = useState("Üye");

  useEffect(() => {
    localStorage.setItem("school_committees", JSON.stringify(committees));
  }, [committees]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast("");
    }, 4000);
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormName("");
    setFormType("Kurul");
    setFormDescription("");
    setFormPresidentId("");
    setFormEstablishmentDate(new Date().toISOString().substring(0, 10));
    setFormMembers([]);
    setNewMemberId("");
    setNewMemberRole("Üye");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: SchoolCommittee) => {
    setEditingId(c.id);
    setFormName(c.name);
    setFormType(c.type);
    setFormDescription(c.description);
    setFormPresidentId(c.presidentId);
    setFormEstablishmentDate(c.establishmentDate);
    setFormMembers([...c.members]);
    setNewMemberId("");
    setNewMemberRole("Üye");
    setIsModalOpen(true);
  };

  const handleDelete = (id: string, name: string) => {
    if (
      window.confirm(
        `'${name}' kurulunu/komisyonunu silmek istediğinizden emin misiniz?`,
      )
    ) {
      setCommittees((prev) => prev.filter((c) => c.id !== id));
      showToast("Kurul/Komisyon başarıyla kaldırıldı.");
    }
  };

  const handleAddMember = () => {
    if (!newMemberId) return;

    if (formMembers.some((m) => m.teacherId === newMemberId)) {
      alert("Bu öğretmen zaten kurulda üye olarak ekli!");
      return;
    }

    const matchedTeacher = teachers.find((t) => t.id === newMemberId);
    if (!matchedTeacher) return;

    setFormMembers((prev) => [
      ...prev,
      {
        teacherId: matchedTeacher.id,
        teacherName: matchedTeacher.name,
        role: newMemberRole,
      },
    ]);
    setNewMemberId("");
    setNewMemberRole("Üye");
  };

  const handleRemoveMember = (idx: number) => {
    setFormMembers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const nameTrimmed = formName.trim();
    if (!nameTrimmed) {
      alert("Lütfen geçerli bir isim giriniz.");
      return;
    }

    // Resolve president name
    let presName = `${getPrincipalName()} (Okul Müdürü)`;
    if (formPresidentId) {
      const t = teachers.find((t) => t.id === formPresidentId);
      if (t) presName = t.name;
    }

    if (editingId) {
      // Edit
      setCommittees((prev) =>
        prev.map((c) => {
          if (c.id === editingId) {
            return {
              ...c,
              name: nameTrimmed,
              type: formType,
              description: formDescription.trim(),
              presidentId: formPresidentId,
              presidentName: presName,
              members: formMembers,
              establishmentDate: formEstablishmentDate,
            };
          }
          return c;
        }),
      );
      showToast("Kurul/Komisyon güncellendi.");
    } else {
      // Add
      const newCommittee: SchoolCommittee = {
        id: `COM-${Math.floor(100 + Math.random() * 899)}`,
        name: nameTrimmed,
        type: formType,
        description: formDescription.trim(),
        presidentId: formPresidentId,
        presidentName: presName,
        members: formMembers,
        establishmentDate: formEstablishmentDate,
        isActive: true,
      };
      setCommittees((prev) => [...prev, newCommittee]);
      showToast("Yeni Kurul/Komisyon başarıyla eklendi.");
    }

    setIsModalOpen(false);
  };

  // Filter and search
  const filtered = committees.filter((c) => {
    const s = searchTerm.toLowerCase();
    const matchesSearch =
      c.name.toLowerCase().includes(s) ||
      c.description.toLowerCase().includes(s) ||
      c.presidentName.toLowerCase().includes(s) ||
      c.members.some((m) => m.teacherName.toLowerCase().includes(s));

    if (filterType === "All") return matchesSearch;
    return matchesSearch && c.type === filterType;
  });

  return (
    <div
      id="committees-module-container"
      className="p-6 lg:p-8 space-y-6 w-full mx-auto"
    >
      {/* Filter and Add Button */}
      <div className="bg-white border-2 border-dashed border-purple-950 rounded-3xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-1 flex-col items-start gap-1.5 md:w-auto w-full">
          <label className="text-xs font-bold text-slate-500">Türü Seçiniz</label>
          <div className="relative w-full max-w-sm">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full appearance-none bg-purple-50 border border-purple-100 text-purple-950 font-bold text-sm px-4 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-300 transition-all cursor-pointer shadow-sm h-10"
            >
              <option value="All">Tümü</option>
              <option value="Kurul">Kurul</option>
              <option value="Komisyon">Komisyon</option>
              <option value="Ekip">Ekip</option>
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none text-purple-900">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>
        </div>

        <div className="shrink-0 flex items-center">
          <button
            onClick={handleOpenAdd}
            className="bg-purple-950 hover:bg-purple-900 water-ripple-hover text-white font-bold text-xs px-5 rounded-xl cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-purple-950/10 hover:scale-[1.01] transition-all whitespace-nowrap h-10"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Yeni Kurul/Komisyon Oluştur</span>
          </button>
        </div>
      </div>

      {/* Main Boards List */}
      <div className="flex flex-col gap-4">
        {filtered.map((c) => {
          let badgeClass = "bg-indigo-50 text-indigo-700 border-indigo-100";
          if (c.type === "Komisyon")
            badgeClass = "bg-amber-50 text-amber-700 border-amber-100";
          if (c.type === "Ekip")
            badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-100";

          return (
            <div
              key={c.id}
              className="bg-white border border-slate-200/60 rounded-3xl p-5 hover:border-indigo-500/30 transition-all shadow-sm flex flex-col md:flex-row md:items-start justify-between group relative gap-6"
            >
              <div className="space-y-4 flex-1">
                {/* Board Header */}
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <span
                      className={`inline-block text-[9px] font-black uppercase px-2.5 py-1 rounded-full border ${badgeClass}`}
                    >
                      {c.type}
                    </span>
                    <h3 className="text-xs font-black text-slate-800 leading-tight mt-1.5 group-hover:text-indigo-600 transition-colors uppercase">
                      {c.name}
                    </h3>
                  </div>
                </div>

                {/* Duties Description */}
                <p className="text-[11px] text-slate-400 line-clamp-3 font-medium leading-relaxed bg-slate-50/50 p-2.5 rounded-xl border border-slate-100/50">
                  {c.description || "Kurul görev tanımlamaları yapılmamıştır."}
                </p>

                {/* President Info */}
                <div className="flex items-center gap-2.5 text-[11px] font-semibold text-slate-600">
                  <UserCheck className="w-4 h-4 text-slate-400" />
                  <span>
                    Başkan/Koordinatör:{" "}
                    <strong className="text-slate-800">
                      {c.presidentName}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Divider for mobile, hidden on md */}
              <div className="h-px bg-slate-100 md:hidden" />

              {/* Members list & Footer */}
              <div className="space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <span className="text-[9px] text-slate-400 uppercase font-black tracking-wider block">
                    Kurul Üyeleri ({c.members.length})
                  </span>
                  <div className="flex flex-wrap gap-1 max-h-36 overflow-y-auto pr-1">
                    {c.members.map((m, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200/50 text-slate-600 font-bold text-[9px] px-2 py-1 rounded-lg"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                        {m.teacherName}{" "}
                        <span className="text-slate-400 font-medium">
                          ({m.role})
                        </span>
                      </span>
                    ))}
                    {c.members.length === 0 && (
                      <span className="text-[10px] text-slate-400 font-semibold italic">
                        Üye atanmamıştır.
                      </span>
                    )}
                  </div>
                </div>

                {/* Establishment Date Footer */}
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium pt-3 border-t border-slate-100/60 mt-auto">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {c.establishmentDate} Kurul Kararı
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-slate-300 mr-2">#{c.id}</span>
                    <button
                      onClick={() => handleOpenEdit(c)}
                      className="p-1 px-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                      title="Düzenle"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(c.id, c.name)}
                      className="p-1 px-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="col-span-full bg-white border border-slate-100 rounded-3xl p-12 text-center space-y-3">
            <div className="w-12 h-12 bg-slate-50 border border-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-2">
              <ClipboardList className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800 font-black">
              Aranan Bilgilere Göre Kurul Bulunamadı
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Sistemde arama kriterinizle eşleşen veya bu tipte tanımlı resmi
              bir kurul ya da komisyon kaydı bulunmamaktadır.
            </p>
            <div className="pt-2">
              <button
                onClick={handleOpenAdd}
                className="bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-bold text-xs px-3.5 py-2 rounded-xl cursor-pointer"
              >
                İlk Kurulu Tanımla
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div
          id="committee-form-modal"
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-indigo-600" />
                  {editingId
                    ? "Kurul/Komisyon Bilgilerini Güncelle"
                    : "Yeni Resmi Kurul/Komisyon Tanımla"}
                </h3>
                <p className="text-[10px] text-slate-400 font-bold truncate mt-0.5">
                  Mevzuat kurallarını ve üye rollerini resmi onay belgesine göre
                  yazın.
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-black text-xs bg-slate-200/50 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Content Scrollable */}
            <form
              onSubmit={handleSave}
              className="flex-1 overflow-y-auto p-6 space-y-5"
            >
              {/* Board Name */}
              <div className="space-y-1.5">
                <label className="text-[11px] text-slate-500 font-black uppercase tracking-wider block">
                  Kurul / Komisyon İsmi *
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Okul Gelişim Yönetim Ekibi (OGYE) vb."
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              {/* Grid: Type and Date */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] text-slate-500 font-black uppercase tracking-wider block">
                    Oluşum Türü
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 bg-white"
                  >
                    <option value="Kurul">Kurul (Daimi)</option>
                    <option value="Komisyon">Komisyon (Geçici/Çalışma)</option>
                    <option value="Ekip">Çalışma Ekibi / Birim</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] text-slate-500 font-black uppercase tracking-wider block">
                    Kuruluş / Karar Tarihi
                  </label>
                  <input
                    type="date"
                    value={formEstablishmentDate}
                    onChange={(e) => setFormEstablishmentDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 bg-white"
                  />
                </div>
              </div>

              {/* Duty Description */}
              <div className="space-y-1.5">
                <label className="text-[11px] text-slate-500 font-black uppercase tracking-wider block">
                  Kurul Kararı Görev Tanımı
                </label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Görevlerin ve hedeflerinin kısa bir tanıtımı..."
                  rows={2}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              {/* President Selection */}
              <div className="space-y-1.5">
                <label className="text-[11px] text-slate-500 font-black uppercase tracking-wider block">
                  Kurul Başkanı / Koordinatörü
                </label>
                <select
                  value={formPresidentId}
                  onChange={(e) => setFormPresidentId(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 bg-white"
                >
                  <option value="">{`Okul Müdürü (${getPrincipalName()})`}</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.branch})
                    </option>
                  ))}
                </select>
              </div>

              {/* Board Members Addition Drawer Block */}
              <div className="space-y-3 border border-slate-100 p-4 rounded-2xl bg-slate-50/50">
                <span className="text-[10px] text-slate-400 uppercase font-black tracking-wider flex items-center gap-1">
                  👥 Kurul / Komisyon Üyeleri Listesi ({formMembers.length} Üye)
                </span>

                {formMembers.length > 0 ? (
                  <div className="divide-y divide-slate-200/50 max-h-36 overflow-y-auto bg-white border border-slate-200/60 rounded-xl px-3 p-1">
                    {formMembers.map((m, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between py-2 text-xs font-bold text-slate-700"
                      >
                        <span>
                          {m.teacherName}{" "}
                          <span className="text-slate-400 font-semibold text-[10px]">
                            ({m.role})
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(idx)}
                          className="text-rose-500 hover:text-rose-600 font-semibold text-[10px] cursor-pointer"
                        >
                          Temizle
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[10px] text-slate-400 font-semibold italic">
                    Hiç üye listelenmedi. Aşağıdaki formdan öğretmen seçerek
                    kurula ekleyin.
                  </p>
                )}

                {/* Add Member Row */}
                <div className="flex gap-2 items-end pt-2 border-t border-slate-200/40">
                  <div className="flex-1 space-y-1.5">
                    <label className="text-[9px] text-slate-400 uppercase font-black block">
                      Öğretmen Seç
                    </label>
                    <select
                      value={newMemberId}
                      onChange={(e) => setNewMemberId(e.target.value)}
                      className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700"
                    >
                      <option value="">-- Öğretmen Seçin --</option>
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.branch})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="w-32 space-y-1.5">
                    <label className="text-[9px] text-slate-400 uppercase font-black block">
                      Rolü / Görevi
                    </label>
                    <input
                      type="text"
                      value={newMemberRole}
                      onChange={(e) => setNewMemberRole(e.target.value)}
                      placeholder="Raportör, Üye vb."
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddMember}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs p-2.5 rounded-lg shrink-0 flex items-center justify-center cursor-pointer"
                  >
                    Üye Ekle
                  </button>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer shadow-md shadow-indigo-600/10"
                >
                  Değişiklikleri Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Notification Toast */}
      {toast && (
        <div
          id="committees-toast-notification"
          className="bg-slate-800 text-white px-4 py-3 rounded-2xl flex items-center gap-3 text-xs shadow-md animate-fadeIn fixed bottom-6 right-6 z-50 border border-slate-700"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping" />
          <span className="font-bold">{toast}</span>
        </div>
      )}
    </div>
  );
}
