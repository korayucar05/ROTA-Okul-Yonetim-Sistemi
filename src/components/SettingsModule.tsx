import React, { useState } from "react";
import {
  Settings,
  School,
  Bell,
  Database,
  Lock,
  Check,
  HelpCircle,
  ToggleLeft,
  ToggleRight,
  RefreshCw,
  Mail,
  ShieldCheck,
  Languages,
  Users,
  Plus,
} from "lucide-react";

interface SettingsModuleProps {
  stats: {
    gpaAverage: number;
    dailyAttendanceRate: number;
  };
  setStats: React.Dispatch<React.SetStateAction<any>>;
}

interface User {
  id: string;
  schoolCode: string;
  fullName: string;
  email: string;
  username: string;
  role: string;
  status: "Aktif" | "Pasif";
}

export default function SettingsModule({
  stats,
  setStats,
}: SettingsModuleProps) {
  const [currentSubTab, setCurrentSubTab] = useState<"general" | "users">(
    "general",
  );

  const [schoolName, setSchoolName] = useState(() => localStorage.getItem("schoolName") || "Uçar Özel Fen Lisesi");
  const [academicTerm, setAcademicTerm] = useState("2025-2026 Güz Dönemi");
  const [passGrade, setPassGrade] = useState("60");

  React.useEffect(() => {
    localStorage.setItem("schoolName", schoolName);
  }, [schoolName]);

  // Quick dynamic setting toggles
  const [smsWarnings, setSmsWarnings] = useState(true);
  const [autoEmailReports, setAutoEmailReports] = useState(false);
  const [smartScoring, setSmartScoring] = useState(true);
  const [isSaved, setIsSaved] = useState(false);

  // Users state
  const [users, setUsers] = useState<User[]>([
    {
      id: "1",
      schoolCode: "109283",
      fullName: "Koray Uçar",
      email: "korayucar61@gmail.com",
      username: "korayucar",
      role: "Admin",
      status: "Aktif",
    },
  ]);
  const [showUserForm, setShowUserForm] = useState(false);
  const [newUser, setNewUser] = useState<Partial<User>>({
    schoolCode: "",
    fullName: "",
    email: "",
    username: "",
    role: "Öğretmen",
    status: "Aktif",
  });

  const triggerSaveSuccess = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
    }, 3000);
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    const newId = Math.random().toString(36).substr(2, 9);
    setUsers([...users, { ...(newUser as User), id: newId }]);
    setShowUserForm(false);
    setNewUser({
      schoolCode: "",
      fullName: "",
      email: "",
      username: "",
      role: "Öğretmen",
      status: "Aktif",
    });
  };

  return (
    <div id="settings-tab" className="p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex bg-slate-100 p-1.5 rounded-2xl max-w-sm">
        <button
          type="button"
          onClick={() => setCurrentSubTab("general")}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            currentSubTab === "general"
              ? "bg-white text-indigo-600 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Genel Ayarlar
        </button>
        <button
          type="button"
          onClick={() => setCurrentSubTab("users")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            currentSubTab === "users"
              ? "bg-white text-indigo-600 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Kullanıcılar
        </button>
      </div>

      {currentSubTab === "general" ? (
        <form onSubmit={triggerSaveSuccess} className="space-y-6">
          {/* Save success toast */}
          {isSaved && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl flex items-center gap-3 text-xs shadow-md animate-fadeIn fixed bottom-6 right-6 z-50">
              <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                <Check className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold">Okul Ayarları Güncellendi!</p>
                <p className="text-emerald-600/80 mt-0.5">
                  Yaptığınız değişiklikler yerel veri depolama birimlerince
                  onaylandı.
                </p>
              </div>
            </div>
          )}

          {/* School Identity */}
          <div className="bg-white border border-slate-100 shadow-sm rounded-2xl p-6">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100 mb-5">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <School className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-800 text-sm">
                  Kurumsal Kimlik Ayarları
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Sertifikalar ve genel sistem üzerinde yayınlanan okul künye
                  bilgileri
                </p>
              </div>
            </div>

            <div className="space-y-4 text-xs font-semibold text-slate-600">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    Özel Okul / Kurum Adı
                  </label>
                  <input
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/10 focus:outline-none text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    Aktif Akademik Dönem
                  </label>
                  <select
                    value={academicTerm}
                    onChange={(e) => setAcademicTerm(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/10 focus:outline-none bg-white text-slate-800"
                  >
                    <option value="2025-2026 Güz Dönemi">
                      2025-2026 Güz Dönemi
                    </option>
                    <option value="2025-2026 Bahar Dönemi">
                      2025-2026 Bahar Dönemi
                    </option>
                    <option value="2026-2027 Hazırlık">
                      2026-2027 Hazırlık
                    </option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    Geçme Notu Barajı (100 üzerinden)
                  </label>
                  <input
                    type="number"
                    min="30"
                    max="85"
                    value={passGrade}
                    onChange={(e) => setPassGrade(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/10 focus:outline-none text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5 font-bold">
                    Dil Seçeneği
                  </label>
                  <div className="flex items-center gap-2 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700">
                    <Languages className="w-4.5 h-4.5 text-slate-400" />
                    <span>Türkçe (Varsayılan Sistem Dili)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Automation Notifications Policies */}
          <div className="bg-white border border-slate-100 shadow-sm rounded-2xl p-6">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100 mb-5">
              <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-800 text-sm">
                  Veli İletişim ve Otomasyon Politikaları
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Hava durumu, devamsızlık ve acil durum uyarılarının otomatik
                  gönderim ayarları
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {/* SMS Toggle */}
              <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100/50">
                <div className="text-xs">
                  <p className="font-bold text-slate-800">
                    Devamsızlık Sınırında SMS Gönderimi
                  </p>
                  <p className="text-slate-400 font-medium text-[10px] mt-0.5">
                    Öğrenci devamsızlığı 10 günü aştığında veli cep telefonuna
                    anında bildirim iletilir.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSmsWarnings(!smsWarnings)}
                  className="text-indigo-600 cursor-pointer focus:outline-none transition-transform active:scale-95"
                >
                  {smsWarnings ? (
                    <ToggleRight className="w-11 h-11" />
                  ) : (
                    <ToggleLeft className="w-11 h-11 text-slate-350" />
                  )}
                </button>
              </div>

              {/* Email reports Toggle */}
              <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100/50">
                <div className="text-xs">
                  <p className="font-bold text-slate-800">
                    Haftalık Karne & Karne Analizi E-Postası
                  </p>
                  <p className="text-slate-400 font-medium text-[10px] mt-0.5">
                    Her Cuma akşamı velilere başarı istatistiklerini ve ödev
                    durum raporlarını e-postalar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoEmailReports(!autoEmailReports)}
                  className="text-indigo-600 cursor-pointer focus:outline-none transition-transform active:scale-95"
                >
                  {autoEmailReports ? (
                    <ToggleRight className="w-11 h-11" />
                  ) : (
                    <ToggleLeft className="w-11 h-11 text-slate-350" />
                  )}
                </button>
              </div>

              {/* Smart scoring with GPT */}
              <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100/50">
                <div className="text-xs">
                  <p className="font-bold text-slate-800">
                    Gelişmiş Yapay Zeka Karşılaştırma Modeli
                  </p>
                  <p className="text-slate-400 font-medium text-[10px] mt-0.5">
                    Sınıfların başarı dağılımını otomatik analiz edip öğretmen
                    paneline öneriler sunar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSmartScoring(!smartScoring)}
                  className="text-indigo-600 cursor-pointer focus:outline-none transition-transform active:scale-95"
                >
                  {smartScoring ? (
                    <ToggleRight className="w-11 h-11" />
                  ) : (
                    <ToggleLeft className="w-11 h-11 text-slate-350" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Database facts */}
          <div className="bg-white border border-slate-100 shadow-sm rounded-2xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Database className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <h3 className="font-extrabold text-slate-800 text-sm">
                    Sistem Altyapısı Bilgileri
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Bulut veri depolama kapasitesi ve yerel depolama durumu
                  </p>
                </div>
              </div>
              <span className="flex items-center gap-1.5 text-[10px] bg-emerald-500/10 text-emerald-500 font-extrabold px-2.5 py-1 rounded-xl">
                <ShieldCheck className="w-4.5 h-4.5" />
                <span>Güvenli Bulut Bağlantısı</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs font-semibold text-slate-500">
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
                <span>Depolanan Sunucu Sürümü:</span>
                <span className="font-mono font-bold text-slate-700">
                  v4.1.14 (Vite React)
                </span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
                <span>Okul Sunucu Ping Gecikmesi:</span>
                <span className="font-mono font-bold text-slate-700">
                  12 ms
                </span>
              </div>
            </div>
          </div>

          {/* Form action submit */}
          <div className="flex items-center justify-end gap-3 shrink-0 pt-2">
            <button
              type="submit"
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl cursor-pointer text-xs font-bold shadow-md shadow-indigo-600/10 transition-transform active:scale-[0.98]"
            >
              Sistem Ayarlarını Kesinleştir
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 text-lg">
              Sistem Kullanıcıları
            </h3>
            <button
              onClick={() => setShowUserForm(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Yeni Kullanıcı Ekle
            </button>
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 border-b border-slate-100 font-bold text-slate-700">
                  <tr>
                    <th className="px-4 py-3">Okul Kodu</th>
                    <th className="px-4 py-3">Adı Soyadı</th>
                    <th className="px-4 py-3">E-Posta</th>
                    <th className="px-4 py-3">Kullanıcı Adı</th>
                    <th className="px-4 py-3">Şifre</th>
                    <th className="px-4 py-3">Rol</th>
                    <th className="px-4 py-3 text-center">Durum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((user) => (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-50/50 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono">{user.schoolCode}</td>
                      <td className="px-4 py-3 font-bold text-slate-800">
                        {user.fullName}
                      </td>
                      <td className="px-4 py-3 text-slate-500">{user.email}</td>
                      <td className="px-4 py-3 font-medium">{user.username}</td>
                      <td className="px-4 py-3 font-mono text-slate-400">
                        ••••••••
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                            user.role === "Admin"
                              ? "bg-indigo-50 text-indigo-600"
                              : "bg-emerald-50 text-emerald-600"
                          }`}
                        >
                          {user.role}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={user.status}
                          onChange={(e) =>
                            setUsers(
                              users.map((u) =>
                                u.id === user.id
                                  ? {
                                      ...u,
                                      status: e.target.value as
                                        | "Aktif"
                                        | "Pasif",
                                    }
                                  : u,
                              ),
                            )
                          }
                          className={`w-full py-1.5 px-2 text-xs font-bold rounded-lg border-0 bg-transparent focus:ring-0 ${
                            user.status === "Aktif"
                              ? "text-emerald-600"
                              : "text-rose-600"
                          }`}
                        >
                          <option value="Aktif" className="text-emerald-600">
                            Aktif
                          </option>
                          <option value="Pasif" className="text-rose-600">
                            Pasif
                          </option>
                        </select>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-slate-500 font-medium"
                      >
                        Sistemde kayıtlı kullanıcı bulunmuyor.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {showUserForm && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-3xl p-6 max-w-2xl w-full shadow-2xl">
                <div className="flex items-center justify-between mb-6 border-b border-slate-100 pb-4">
                  <h3 className="font-extrabold text-slate-800 text-lg">
                    Yeni Kullanıcı Ekle
                  </h3>
                  <button
                    onClick={() => setShowUserForm(false)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <Check className="w-5 h-5 rotate-45" />
                  </button>
                </div>

                <form onSubmit={handleAddUser} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold text-slate-700">
                    <div>
                      <label className="block mb-1.5">Okul Kodu *</label>
                      <input
                        required
                        type="text"
                        value={newUser.schoolCode}
                        onChange={(e) =>
                          setNewUser({ ...newUser, schoolCode: e.target.value })
                        }
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block mb-1.5">Adı Soyadı *</label>
                      <input
                        required
                        type="text"
                        value={newUser.fullName}
                        onChange={(e) =>
                          setNewUser({ ...newUser, fullName: e.target.value })
                        }
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block mb-1.5">E-Posta *</label>
                      <input
                        required
                        type="email"
                        value={newUser.email}
                        onChange={(e) =>
                          setNewUser({ ...newUser, email: e.target.value })
                        }
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block mb-1.5">Kullanıcı Adı *</label>
                      <input
                        required
                        type="text"
                        value={newUser.username}
                        onChange={(e) =>
                          setNewUser({ ...newUser, username: e.target.value })
                        }
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block mb-1.5">Şifre *</label>
                      <input
                        required
                        type="password"
                        placeholder="Daha sonra değiştirilebilir"
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block mb-1.5">Rol *</label>
                      <select
                        required
                        value={newUser.role}
                        onChange={(e) =>
                          setNewUser({ ...newUser, role: e.target.value })
                        }
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none bg-white"
                      >
                        <option value="Admin">Admin</option>
                        <option value="Rehber Öğretmen">Rehber Öğretmen</option>
                        <option value="Öğretmen">Öğretmen</option>
                        <option value="Müdür Yardımcısı">
                          Müdür Yardımcısı
                        </option>
                      </select>
                    </div>
                    <div>
                      <label className="block mb-1.5">Durum</label>
                      <select
                        value={newUser.status}
                        onChange={(e) =>
                          setNewUser({
                            ...newUser,
                            status: e.target.value as "Aktif" | "Pasif",
                          })
                        }
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none bg-white"
                      >
                        <option value="Aktif">Aktif</option>
                        <option value="Pasif">Pasif</option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-4 flex gap-3">
                    <button
                      type="button"
                      onClick={() => setShowUserForm(false)}
                      className="flex-1 py-3 text-slate-600 font-bold bg-slate-100 hover:bg-slate-200 rounded-xl text-xs transition-colors"
                    >
                      İptal
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-3 text-white font-bold bg-indigo-600 hover:bg-indigo-700 rounded-xl text-xs transition-colors"
                    >
                      Kaydet
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
