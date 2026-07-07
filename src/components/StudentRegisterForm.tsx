import React, { useState, useEffect } from "react";
import { Check, AlertCircle, UploadCloud, ArrowLeft, Send } from "lucide-react";
import { Student } from "../types";

// Helper to convert inputs into Turkish compatible uppercase
const toTurkishUpperCase = (str: string) => {
  return str
    .replace(/i/g, "İ")
    .replace(/ı/g, "I")
    .replace(/ğ/g, "Ğ")
    .replace(/ü/g, "Ü")
    .replace(/ş/g, "Ş")
    .replace(/ö/g, "Ö")
    .replace(/ç/g, "Ç")
    .toUpperCase();
};

// Automatical Turkish phone format corrector/prepender
const formatPhonePrefixVal = (val: string) => {
  let temp = val;
  // If entirely empty, provide default helper prefix
  if (!temp) {
    return "+90 ";
  }
  // Enforce prefix starts with +90
  if (!temp.startsWith("+90")) {
    // If it starts with 05, replace typical prefix
    if (temp.startsWith("05")) {
      temp = "+90 " + temp.substring(1);
    } else if (temp.startsWith("5")) {
      temp = "+90 " + temp;
    } else if (temp.startsWith("90")) {
      temp = "+" + temp;
    } else {
      temp = "+90 " + temp;
    }
  }
  return temp;
};

export default function StudentRegisterForm() {
  const [students, setStudents] = useState<Student[]>([]);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Extract from school info or use defaults
  const [schoolHeader, setSchoolHeader] = useState([
    "T.C.",
    "ORDU VALİLİĞİ",
    "ORDU LİSESİ MÜDÜRLÜĞÜ",
  ]);

  useEffect(() => {
    // Sync current students from localforage
    import("localforage").then((lf) => {
      lf.default.getItem("school_students").then((saved: any) => {
        if (saved) {
          setStudents(saved as Student[]);
        } else {
          // fallback
          try {
            const lsSaved = localStorage.getItem("school_students");
            if (lsSaved) setStudents(JSON.parse(lsSaved));
          } catch {}
        }
      });
    });

    // Sync school Header from localStorage
    try {
            const savedA = localStorage.getItem("school_info_a_profile");
      if (savedA) {
        const parsedA = JSON.parse(savedA);
        if (parsedA && (parsedA.instLine1 || parsedA.instLine2 || parsedA.instLine3)) {
          const lines = [parsedA.instLine1, parsedA.instLine2, parsedA.instLine3].filter(Boolean);
          if (lines.length > 0) {
            setSchoolHeader(lines);
            return;
          }
        }
      }
      const savedHeader = localStorage.getItem("school_inst_lines");
      if (savedHeader) {
        setSchoolHeader(JSON.parse(savedHeader));
      } else {
        const savedInfo = localStorage.getItem("school_info");
        if (savedInfo) {
          const parsed = JSON.parse(savedInfo);
          if (parsed.name) {
            setSchoolHeader([
              "T.C. MİLLÎ EĞİTİM BAKANLIĞI",
              parsed.name.toUpperCase(),
              "EĞİTİM YÖNETİM SİSTEMİ",
            ]);
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const [systemClassrooms, setSystemClassrooms] = useState<
    { id: string; name: string; group1Name?: string; group2Name?: string }[]
  >(() => {
    try {
      const saved = localStorage.getItem("school_classrooms");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [formData, setFormData] = useState({
    id: "",
    name: "",
    classroom: systemClassrooms[0]?.name || "",
    group: "",
    phone: "+90 ",
    dob: "",
    pob: "",
    oob: "",
    address: "",
    parentName: "",
    parentPhone: "+90 ",
    avatar: "",
  });

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    let finalVal = value;

    // Turkish uppercase conversion for text fields
    if (
      ["name", "pob", "address", "parentName", "id"].includes(field as string)
    ) {
      finalVal = toTurkishUpperCase(value);
    }

    // Enforce instant correct start configuration for phone fields
    if (field === "phone" || field === "parentPhone") {
      // If user is clearing, allow them but enforce it begins with +90
      if (value.length < 4) {
        finalVal = "+90 ";
      }
    }

    setFormData((prev) => ({
      ...prev,
      [field]: finalVal,
    }));
  };

  const handlePhoneBlur = (field: "phone" | "parentPhone") => {
    const rawVal = formData[field].trim();
    const formatted = formatPhonePrefixVal(rawVal);
    setFormData((prev) => ({
      ...prev,
      [field]: formatted,
    }));
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    // --- Strict Field Validation (Tüm bilgilerin girilme zorunluluğu) ---
    if (!formData.avatar) {
      setErrorMsg(
        "LÜTFEN ÖĞRENCİ FOTOĞRAFI YÜKLEYİNİZ. FOTOĞRAF ALANI MECBURİDİR.",
      );
      return;
    }
    if (!formData.id.trim()) {
      setErrorMsg("ÖĞRENCİ NO ALANI BOŞ BIRAKILAMAZ.");
      return;
    }
    if (!formData.name.trim()) {
      setErrorMsg("ÖĞRENCİ ADI SOYADI ALANI BOŞ BIRAKILAMAZ.");
      return;
    }
    if (!formData.classroom.trim()) {
      setErrorMsg("SINIF ŞUBESİ SEÇİLMELİDİR.");
      return;
    }

    // Validate Student Phone
    const cleanPhone = formData.phone.trim().replace(/\s+/g, "");
    if (
      cleanPhone === "+90" ||
      cleanPhone === "" ||
      formData.phone.trim() === "+90"
    ) {
      setErrorMsg("ÖĞRENCİ CEP TELEFONU ALANI MECBURİDİR.");
      return;
    }
    if (!formData.phone.startsWith("+90")) {
      setErrorMsg("ÖĞRENCİ CEP TELEFONU +90 İLE BAŞLAMALIDIR.");
      return;
    }

    if (!formData.dob) {
      setErrorMsg("DOĞUM TARİHİ ALANI MECBURİDİR.");
      return;
    }
    if (!formData.pob.trim()) {
      setErrorMsg("DOĞUM YERİ ALANI MECBURİDİR.");
      return;
    }
    if (!formData.oob.trim()) {
      setErrorMsg("OÖB (ORTAÖĞRETİM BAŞARI PUANI) MECBURİDİR.");
      return;
    }
    const oobVal = parseFloat(formData.oob);
    if (isNaN(oobVal) || oobVal < 0 || oobVal > 100) {
      setErrorMsg("OÖB PUANI 0 İLE 100 ARASINDA GEÇERLİ BİR SAYI OLMALIDIR.");
      return;
    }

    if (!formData.address.trim()) {
      setErrorMsg("ÖĞRENCİ AÇIK ADRESİ ALANI MECBURİDİR.");
      return;
    }
    if (!formData.parentName.trim()) {
      setErrorMsg("VELİ AD SOYAD ALANI MECBURİDİR.");
      return;
    }

    // Validate Parent Phone
    const cleanParentPhone = formData.parentPhone.trim().replace(/\s+/g, "");
    if (
      cleanParentPhone === "+90" ||
      cleanParentPhone === "" ||
      formData.parentPhone.trim() === "+90"
    ) {
      setErrorMsg("VELİ CEP TELEFONU ALANI MECBURİDİR.");
      return;
    }
    if (!formData.parentPhone.startsWith("+90")) {
      setErrorMsg("VELİ CEP TELEFONU +90 İLE BAŞLAMALIDIR.");
      return;
    }

    // Duplicate check
    const trimmedId = formData.id.trim();
    const isDuplicate = students.some((s) => s.id.toUpperCase() === trimmedId);
    if (isDuplicate) {
      setErrorMsg(
        `MAALESEF '${trimmedId}' NUMARALI ÖĞRENCİ SİSTEMDE ZATEN KAYITLI.`,
      );
      return;
    }

    // Register Student
    const newStudent: Student = {
      id: trimmedId,
      name: formData.name.trim(),
      classroom: formData.classroom,
      phone: formData.phone.trim(),
      dob: formData.dob,
      pob: formData.pob.trim(),
      oob: oobVal,
      address: formData.address.trim(),
      parentName: formData.parentName.trim(),
      parentPhone: formData.parentPhone.trim(),
      status: "Aktif",
      registerDate: new Date().toISOString().split("T")[0],
      avatar: formData.avatar,
      absences: 0,
    };

    const updatedStudentsList = [newStudent, ...students];
    import("localforage").then((lf) => {
      lf.default.setItem("school_students", updatedStudentsList).then(() => {
        try {
          localStorage.setItem("school_students", JSON.stringify(updatedStudentsList));
        } catch {}
      });
    });
    setSuccess(true);
  };

  if (success) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 sm:p-6 font-sans relative overflow-hidden text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-900/40 via-slate-950 to-slate-950 pointer-events-none" />

        <div className="relative bg-slate-950/80 border border-emerald-500/30 w-full max-w-md rounded-3xl p-8 shadow-2xl text-center space-y-6 text-slate-200">
          <div className="w-20 h-20 bg-emerald-500/10 text-emerald-400 border border-emerald-500/40 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/5 pulse">
            <Check className="w-10 h-10 stroke-[2.5]" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-white uppercase">
              KAYIT BAŞARILI !
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              Öğrenci kaydınız sisteme başarıyla işlendi ve veri tabanına
              yazıldı.
            </p>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 text-left space-y-3.5">
            <div className="flex items-center gap-3">
              <img
                src={formData.avatar || undefined}
                alt=""
                className="w-14 h-14 rounded-xl object-cover border border-indigo-500/30 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[9px] font-bold text-indigo-400 tracking-wider">
                  ÖĞRENCİ BİLGİSİ
                </p>
                <p className="text-sm font-bold text-white truncate">
                  {formData.name}
                </p>
                <p className="text-[11px] text-slate-400 font-extrabold font-mono mt-0.5">
                  #{formData.id} • {formData.classroom}
                </p>
              </div>
            </div>

            <div className="h-px bg-slate-800" />

            <div className="grid grid-cols-2 gap-4 text-[10px] font-semibold text-slate-400">
              <div>
                <span className="block text-slate-500 font-bold uppercase tracking-wider text-[8px]">
                  Cep Telefonu
                </span>
                <span className="text-white font-mono mt-0.5 block">
                  {formData.phone}
                </span>
              </div>
              <div>
                <span className="block text-slate-500 font-bold uppercase tracking-wider text-[8px]">
                  OÖB BAŞARI PUANI
                </span>
                <span className="text-indigo-400 font-extrabold mt-0.5 block">
                  {formData.oob}
                </span>
              </div>
              <div>
                <span className="block text-slate-500 font-bold uppercase tracking-wider text-[8px]">
                  Veli Adı
                </span>
                <span className="text-white mt-0.5 block truncate">
                  {formData.parentName}
                </span>
              </div>
              <div>
                <span className="block text-slate-500 font-bold uppercase tracking-wider text-[8px]">
                  Veli Telefonu
                </span>
                <span className="text-white font-mono mt-0.5 block">
                  {formData.parentPhone}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2 text-[10px] text-slate-500 font-semibold tracking-wide">
            Yeni kayıt bilgileri, idari personel yönetim ekranı student
            rehberinde gerçek zamanlı listelenir.
          </div>

          <button
            type="button"
            onClick={() => {
              setFormData({
                id: "",
                name: "",
                classroom: systemClassrooms[0]?.name || "",
                phone: "+90 ",
                dob: "",
                pob: "",
                oob: "",
                address: "",
                parentName: "",
                parentPhone: "+90 ",
                avatar: "",
              });
              setSuccess(false);
            }}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-6 rounded-2xl cursor-pointer text-xs uppercase tracking-wider transition-all shadow-md shadow-indigo-600/30"
          >
            YENİ ÖĞRENCİ KAYDI OLUŞTUR
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 sm:px-6 font-sans relative flex flex-col items-center">
      {/* Kurum Resmi / Anteti */}
      <div className="w-full max-w-2xl text-center mb-6 space-y-2">
        <p className="text-[10px] font-extrabold text-slate-400 tracking-widest font-mono uppercase">
          {schoolHeader[0] || "T.C."}
        </p>
        <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight uppercase leading-tight">
          {schoolHeader[1] || ""}
        </h1>
        <p className="text-[10px] font-bold text-indigo-600 tracking-widest uppercase">
          {schoolHeader[2] || ""}
        </p>
        <div className="h-[2px] bg-indigo-600/20 w-1/4 mx-auto rounded-full mt-3" />
      </div>

      <div className="w-full max-w-2xl bg-white border border-slate-200/80 rounded-3xl shadow-xl overflow-hidden">
        {/* Banner */}
        <div className="bg-indigo-950 p-5 text-indigo-100 flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-sm font-black uppercase text-white tracking-wider">
              Kendi Kayıt Formu
            </h2>
            <p className="text-[10px] text-indigo-300 font-medium">
              Lütfen tüm bilgilerinizi büyük harflerle ve eksiksiz doldurunuz.
            </p>
          </div>
          <div className="bg-indigo-800 text-[10px] uppercase font-bold px-3 py-1.5 rounded-full text-indigo-300 border border-indigo-700">
            ZORUNLU BEYAN
          </div>
        </div>

        {errorMsg && (
          <div className="p-4 bg-rose-50 border-b border-rose-100 text-rose-700 text-xs font-bold flex items-start gap-2.5 animate-fadeIn">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
            <div>
              <p className="tracking-wide uppercase font-black">HATA OLUŞTU!</p>
              <p className="mt-1 text-[11px] font-medium leading-relaxed">
                {errorMsg}
              </p>
            </div>
          </div>
        )}

        <form
          onSubmit={handleFormSubmit}
          className="p-6 sm:p-8 space-y-6 text-xs text-slate-700 font-bold block"
        >
          {/* Öğrenci Fotoğrafı Değişimi */}
          <div className="space-y-2">
            <label className="block text-slate-800 text-xs font-black uppercase tracking-wider">
              Öğrenci Fotoğrafı *
            </label>
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-50 p-4 border border-slate-200/80 rounded-2xl">
              <div className="relative shrink-0 w-24 h-24 bg-slate-200 rounded-2xl border-2 border-slate-300 overflow-hidden group shadow-inner">
                {formData.avatar ? (
                  <img
                    src={formData.avatar}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-2 text-center bg-slate-100 font-bold text-[9px] uppercase tracking-wide">
                    <UploadCloud className="w-6 h-6 stroke-[1.5] text-slate-300 mb-1" />
                    <span>YÜKLENMEDİ</span>
                  </div>
                )}
              </div>
              <div className="flex-1 text-center sm:text-left space-y-2">
                <input
                  type="file"
                  accept="image/*"
                  required
                  id="self-avatar-upload"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        if (event.target?.result) {
                          handleInputChange(
                            "avatar",
                            event.target.result as string,
                          );
                        }
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
                <label
                  htmlFor="self-avatar-upload"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer shadow-sm transition-all inline-block active:scale-95"
                >
                  FOTOĞRAF YÜKLE...
                </label>
                <p className="text-[10px] text-slate-400 font-medium">
                  Lütfen yüzünüzün net göründüğü vesikalık formatında bir
                  fotoğraf seçiniz.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-800 uppercase tracking-wide mb-1.5 font-black">
                Öğrenci No *
              </label>
              <input
                type="text"
                required
                placeholder="ÖRN: ÖGR-209 veya 209"
                value={formData.id}
                onChange={(e) => handleInputChange("id", e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none uppercase font-bold text-slate-800"
              />
            </div>

            <div>
              <label className="block text-slate-800 uppercase tracking-wide mb-1.5 font-black">
                Adı Soyadı *
              </label>
              <input
                type="text"
                required
                placeholder="ÖRN: MEHMET CAN YILMAZ"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none uppercase font-bold text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-slate-800 uppercase tracking-wide mb-1.5 font-black">
                  Sınıf Şubesi *
                </label>
                {systemClassrooms.length > 0 ? (
                  <select
                    required
                    value={formData.classroom}
                    onChange={(e) => {
                      handleInputChange("classroom", e.target.value);
                      handleInputChange("group", "");
                    }}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none uppercase font-bold text-slate-800 bg-white animate-fadeIn"
                  >
                    {[...systemClassrooms]
                      .sort((a, b) =>
                        a.name.localeCompare(b.name, "tr", {
                          numeric: true,
                          sensitivity: "base",
                        }),
                      )
                      .map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    placeholder="ÖRN: 12-A"
                    value={formData.classroom}
                    onChange={(e) =>
                      handleInputChange("classroom", e.target.value)
                    }
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none uppercase font-bold text-slate-800 bg-white"
                  />
                )}
              </div>

              {systemClassrooms.find((c) => c.name === formData.classroom)
                ?.group1Name && (
                <div className="flex-1 animate-fadeIn">
                  <label className="block text-slate-800 uppercase tracking-wide mb-1.5 font-black">
                    Grup
                  </label>
                  <select
                    value={formData.group}
                    onChange={(e) => handleInputChange("group", e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none uppercase font-bold text-slate-800 bg-white"
                  >
                    <option value="">Seçiniz...</option>
                    <option
                      value={
                        systemClassrooms.find(
                          (c) => c.name === formData.classroom,
                        )?.group1Name
                      }
                    >
                      {
                        systemClassrooms.find(
                          (c) => c.name === formData.classroom,
                        )?.group1Name
                      }
                    </option>
                    {systemClassrooms.find((c) => c.name === formData.classroom)
                      ?.group2Name && (
                      <option
                        value={
                          systemClassrooms.find(
                            (c) => c.name === formData.classroom,
                          )?.group2Name
                        }
                      >
                        {
                          systemClassrooms.find(
                            (c) => c.name === formData.classroom,
                          )?.group2Name
                        }
                      </option>
                    )}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="block text-slate-800 uppercase tracking-wide mb-1.5 font-black flex items-center gap-1.5">
                <span>Öğrenci Cep Tel *</span>
                <span className="text-[9px] bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded font-bold">
                  +90 Zorunlu
                </span>
              </label>
              <input
                type="text"
                required
                placeholder="ÖRN: +90 532 111 22 33"
                value={formData.phone}
                onChange={(e) => handleInputChange("phone", e.target.value)}
                onBlur={() => handlePhoneBlur("phone")}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none font-bold text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-800 uppercase tracking-wide mb-1.5 font-black">
                Doğum Tarihi *
              </label>
              <input
                type="date"
                required
                value={formData.dob}
                onChange={(e) => handleInputChange("dob", e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none text-slate-800 font-bold bg-white"
              />
            </div>

            <div>
              <label className="block text-slate-800 uppercase tracking-wide mb-1.5 font-black">
                Doğum Yeri *
              </label>
              <input
                type="text"
                required
                placeholder="ÖRN: ÜSKÜDAR, İSTANBUL"
                value={formData.pob}
                onChange={(e) => handleInputChange("pob", e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none uppercase font-bold text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-800 uppercase tracking-wide mb-1.5 font-black">
              OÖB (Ortaöğretim Başarı Puanı) *
            </label>
            <input
              type="number"
              required
              min="0"
              max="100"
              step="0.01"
              placeholder="ÖRN: 94.65"
              value={formData.oob}
              onChange={(e) => handleInputChange("oob", e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none font-bold text-slate-800"
            />
          </div>

          <div>
            <label className="block text-slate-800 uppercase tracking-wide mb-1.5 font-black">
              Öğrenci Açık Adresi *
            </label>
            <textarea
              rows={3}
              required
              placeholder="ÖRN: CUMHURİYET MAH. İLERİ SOKAK NO: 42 KAT: 3 DAİRE: 6 ÜSKÜDAR / İSTANBUL"
              value={formData.address}
              onChange={(e) => handleInputChange("address", e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none uppercase font-bold text-slate-800"
            />
          </div>

          {/* Veli Card Section */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
            <h3 className="text-slate-900 text-xs font-black uppercase tracking-wider border-b border-slate-200 pb-2">
              VELİ İRTİBAT VE KİMLİK BİLGİLERİ
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 uppercase tracking-wide mb-1.5 font-black">
                  Veli Adı Soyadı *
                </label>
                <input
                  type="text"
                  required
                  placeholder="ÖRN: RAMAZAN YILMAZ"
                  value={formData.parentName}
                  onChange={(e) =>
                    handleInputChange("parentName", e.target.value)
                  }
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none uppercase font-bold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-slate-700 uppercase tracking-wide mb-1.5 font-black flex items-center gap-1.5">
                  <span>Veli Cep Telefonu *</span>
                  <span className="text-[9px] bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded font-bold">
                    +90 Zorunlu
                  </span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="ÖRN: +90 532 999 88 77"
                  value={formData.parentPhone}
                  onChange={(e) =>
                    handleInputChange("parentPhone", e.target.value)
                  }
                  onBlur={() => handlePhoneBlur("parentPhone")}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none font-bold text-slate-800"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 px-6 rounded-2xl cursor-pointer text-xs uppercase tracking-widest transition-all shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 active:scale-95"
          >
            <Send className="w-4 h-4 text-indigo-200" />
            <span>KENDİ BİLGİLERİMİ KAYDET VE BAŞVURUYU TAMAMLA</span>
          </button>
        </form>
      </div>

      <div className="mt-6 text-center text-slate-400 text-[10px] font-semibold tracking-wide">
        Bu sistem, kurum güvenliği standartlarına ve KVK mevzuatına uygun
        çalışır.
      </div>
    </div>
  );
}
