import React, { useState, useEffect } from "react";
import {
  ClipboardCheck,
  Plus,
  FileText,
  X,
  Calendar,
  Settings,
  FileSearch,
  ListChecks,
  BookOpen,
  BarChart2,
} from "lucide-react";
import QuestionManagerView from "./QuestionManagerView";
import localforage from "localforage";

const DEFAULT_TYT_STRUCTURE = [
  {
    testName: "Türkçe Testi",
    subjects: [{ name: "Türkçe", count: 40 }],
  },
  {
    testName: "Sosyal Bilimler Testi",
    subjects: [
      { name: "Tarih", count: 5 },
      { name: "Coğrafya", count: 5 },
      { name: "Felsefe", count: 5 },
      { name: "Din Kültürü", count: 5 },
    ],
  },
  {
    testName: "Temel Matematik Testi",
    subjects: [{ name: "Matematik", count: 40 }],
  },
  {
    testName: "Fen Bilimleri Testi",
    subjects: [
      { name: "Fizik", count: 7 },
      { name: "Kimya", count: 7 },
      { name: "Biyoloji", count: 6 },
    ],
  },
];

const DEFAULT_AYT_STRUCTURE = [
  {
    testName: "Matematik Testi",
    subjects: [{ name: "Matematik", count: 40 }],
  },
  {
    testName: "Fen Bilimleri Testi",
    subjects: [
      { name: "Fizik", count: 14 },
      { name: "Kimya", count: 13 },
      { name: "Biyoloji", count: 13 },
    ],
  },
  {
    testName: "Türk Dili ve Edebiyatı - Sosyal Bilimler-1 Testi",
    subjects: [
      { name: "Türk Dili ve Edebiyatı", count: 24 },
      { name: "Tarih-1", count: 10 },
      { name: "Coğrafya-1", count: 6 },
    ],
  },
  {
    testName: "Sosyal Bilimler-2 Testi",
    subjects: [
      { name: "Tarih-2", count: 11 },
      { name: "Coğrafya-2", count: 11 },
      { name: "Felsefe Grubu", count: 12 },
      { name: "Din Kültürü", count: 6 },
    ],
  },
  {
    testName: "Yabancı Dil Testi",
    subjects: [{ name: "Yabancı Dil", count: 80 }],
  },
];

export default function ExamPrepareModule({ setAppActiveTab }: any) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [examSource, setExamSource] = useState("Sistem");
  const [examType, setExamType] = useState("TYT");
  const [gradeLevel, setGradeLevel] = useState("YKS");
  const [bookletType, setBookletType] = useState("A");
  const [examDate, setExamDate] = useState("");
  const [opticForm, setOpticForm] = useState("Standart 120 Soru");
  const [publisherName, setPublisherName] = useState("");
  const [examName, setExamName] = useState("");
  const [examStructure, setExamStructure] = useState<any[]>(
    DEFAULT_TYT_STRUCTURE,
  );
  const [exams, setExams] = useState<any[]>([]);
  const [availableOpticForms, setAvailableOpticForms] = useState<any[]>([]);
  const [managingExam, setManagingExam] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<"exams" | "questions" | "booklets" | "read-edit" | "evaluate">("exams");

  React.useEffect(() => {
    // Migrate from localStorage to localforage if needed, or simply load from localforage
    localforage.getItem("exams").then((savedExams: any) => {
      if (savedExams) {
        setExams(savedExams);
      } else {
        const legacyExams = localStorage.getItem("exams");
        if (legacyExams) {
          try {
            const parsed = JSON.parse(legacyExams);
            setExams(parsed);
            localforage.setItem("exams", parsed);
          } catch (e) {}
        }
      }
    });

    const saved = localStorage.getItem("opticForms");
    if (saved) {
      try {
        setAvailableOpticForms(JSON.parse(saved));
      } catch (e) {}
    }
  }, []);

  const handleExamTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newType = e.target.value;
    setExamType(newType);
    if (newType === "TYT") {
      setExamStructure(JSON.parse(JSON.stringify(DEFAULT_TYT_STRUCTURE)));
    } else if (newType === "AYT") {
      setExamStructure(JSON.parse(JSON.stringify(DEFAULT_AYT_STRUCTURE)));
    } else {
      setExamStructure([]);
    }
  };

  const handleSubjectCountChange = (
    testIndex: number,
    subjectIndex: number,
    newCount: number,
  ) => {
    const newStructure = JSON.parse(JSON.stringify(examStructure));
    newStructure[testIndex].subjects[subjectIndex].count = newCount;
    setExamStructure(newStructure);
  };

  const openNewExamModal = () => {
    setEditingExamId(null);
    setPublisherName("");
    setExamName("");
    setExamDate("");
    setExamSource("Sistem");
    setExamType("TYT");
    setExamStructure(JSON.parse(JSON.stringify(DEFAULT_TYT_STRUCTURE)));
    setGradeLevel("YKS");
    setBookletType("A");
    setOpticForm(
      availableOpticForms.length > 0
        ? availableOpticForms[0].name
        : "Standart 120 Soru",
    );
    setIsModalOpen(true);
  };

  const openEditExamModal = (exam: any) => {
    setEditingExamId(exam.id);
    setExamSource(exam.examSource);
    setExamType(exam.examType);
    setGradeLevel(exam.gradeLevel);
    setBookletType(exam.bookletType);
    setExamDate(exam.examDate);
    setOpticForm(exam.opticForm);
    setPublisherName(exam.publisherName);
    setExamName(exam.examName);
    setExamStructure(
      exam.examStructure ? JSON.parse(JSON.stringify(exam.examStructure)) : [],
    );
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    let updatedExams;

    if (editingExamId) {
      updatedExams = exams.map((ex) =>
        ex.id === editingExamId
          ? {
              ...ex,
              examSource,
              examType,
              gradeLevel,
              bookletType,
              examDate,
              opticForm,
              publisherName,
              examName,
              examStructure,
            }
          : ex,
      );
    } else {
      const newExam = {
        id: `exam-${Date.now()}`,
        examSource,
        examType,
        gradeLevel,
        bookletType,
        examDate,
        opticForm,
        publisherName,
        examName,
        examStructure,
      };

      updatedExams = [...exams, newExam];
    }

    setExams(updatedExams);
    try {
      localforage.setItem("exams", updatedExams);
    } catch (e: any) {
      if (e.name === 'QuotaExceededError') {
        alert("Depolama alanı doldu! Lütfen daha az görsel ekleyin veya eski sınavları silin.");
      } else {
        alert("Sınav kaydedilirken bir hata oluştu.");
      }
    }

    setIsModalOpen(false);
    setEditingExamId(null);

    // Reset form
    setPublisherName("");
    setExamName("");
    setExamDate("");
    setExamSource("Sistem");
    setExamType("TYT");
    setGradeLevel("YKS");
    setBookletType("A");
    setOpticForm("Standart 120 Soru");
  };

  const isFormValid =
    examName.trim() !== "" && publisherName.trim() !== "" && examDate !== "";

  const handleUpdateExam = (updatedExam: any) => {
    const updatedExams = exams.map((ex) =>
      ex.id === updatedExam.id ? updatedExam : ex,
    );
    setExams(updatedExams);
    try {
      localforage.setItem("exams", updatedExams);
    } catch (e: any) {
      if (e.name === 'QuotaExceededError') {
        alert("Depolama alanı doldu! Lütfen daha az görsel ekleyin veya eski sınavları silin.");
      } else {
        alert("Sınav kaydedilirken bir hata oluştu.");
      }
    }
    setManagingExam(updatedExam);
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="bg-white border-2 border-dashed border-green-600 rounded-3xl p-4">
        <div className="bg-green-600 bg-theme-pattern p-1.5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 w-full shadow-inner min-h-[52px]">
          {/* Sol Kısım: Sınav Hazırla Butonları */}
          <div className="flex items-center overflow-x-auto gap-1 w-full md:w-auto scrollbar-hide justify-start">
            <button
              onClick={() => {
                setActiveTab("exams");
                setManagingExam(null);
              }}
              className={`flex-initial flex items-center justify-center gap-1.5 px-5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border-2 whitespace-nowrap h-[40px] ${
                activeTab === "exams"
                  ? "bg-white text-green-700 shadow-sm border-white"
                  : "text-white hover:bg-green-700/80 border-white/60"
              }`}
            >
              <ClipboardCheck className="w-4 h-4 shrink-0" />
              Sınavlar
            </button>
            <button
              onClick={() => {
                setActiveTab("questions");
              }}
              className={`flex-initial flex items-center justify-center gap-1.5 px-5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border-2 whitespace-nowrap h-[40px] ${
                activeTab === "questions"
                  ? "bg-white text-green-700 shadow-sm border-white"
                  : "text-white hover:bg-green-700/80 border-white/60"
              }`}
            >
              <ListChecks className="w-4 h-4 shrink-0" />
              Soru İşlemleri
            </button>
            {(!managingExam || managingExam.examSource !== "Basılı Yayın") && (
              <button
                onClick={() => {
                  setActiveTab("booklets");
                }}
                className={`flex-initial flex items-center justify-center gap-1.5 px-5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border-2 whitespace-nowrap h-[40px] ${
                  activeTab === "booklets"
                    ? "bg-white text-green-700 shadow-sm border-white"
                    : "text-white hover:bg-green-700/80 border-white/60"
                }`}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                PDF Hazırlık
              </button>
            )}
            <button
              onClick={() => {
                setActiveTab("read-edit");
              }}
              className={`flex-initial flex items-center justify-center gap-1.5 px-5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border-2 whitespace-nowrap h-[40px] ${
                activeTab === "read-edit"
                  ? "bg-white text-green-700 shadow-sm border-white"
                  : "text-white hover:bg-green-700/80 border-white/60"
              }`}
            >
              <FileSearch className="w-4 h-4 shrink-0" />
              Oku-Düzenle
            </button>
            <button
              onClick={() => {
                setActiveTab("evaluate");
              }}
              className={`flex-initial flex items-center justify-center gap-1.5 px-5 rounded-xl text-[11px] font-bold transition-all cursor-pointer border-2 whitespace-nowrap h-[40px] ${
                activeTab === "evaluate"
                  ? "bg-white text-green-700 shadow-sm border-white"
                  : "text-white hover:bg-green-700/80 border-white/60"
              }`}
            >
              <BarChart2 className="w-4 h-4 shrink-0" />
              Değerlendir
            </button>
          </div>

          {/* Orta/Sağ Kısım: Sarı Renkli Sınav Adı */}
          {activeTab !== "exams" && managingExam && (
            <div className="py-1 md:py-0 px-4 flex items-center justify-center md:justify-end flex-1 max-w-full overflow-hidden">
              <span className="font-extrabold text-yellow-300 text-xs md:text-sm tracking-wide text-center md:text-right drop-shadow-sm truncate">
                {managingExam.publisherName ? `${managingExam.publisherName} - ` : ""}{managingExam.examName}
              </span>
            </div>
          )}

          {/* Sağ Kısım: Yeni Sınav Butonu (Zemin yeşil olduğu için sarı tonla daha belirgin yapıldı) */}
          {activeTab === "exams" && (
            <div className="flex items-center justify-center md:justify-end md:pr-1 w-full md:w-auto">
              <button
                onClick={openNewExamModal}
                className="flex items-center gap-2 px-4 py-2 bg-yellow-400 hover:bg-yellow-500 text-slate-900 rounded-xl font-extrabold text-xs transition-colors shadow-sm cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Yeni Sınav Oluştur
              </button>
            </div>
          )}
        </div>
      </div>

      {activeTab !== "exams" && managingExam ? (
        <QuestionManagerView
          exam={managingExam}
          onBack={() => {
            setManagingExam(null);
            setActiveTab("exams");
          }}
          onEvaluationComplete={() => {
            setManagingExam(null);
            setActiveTab("exams");
            if (setAppActiveTab) setAppActiveTab("exam-analysis");
          }}
          onUpdateExam={handleUpdateExam}
          allExams={exams}
          activeTab={activeTab}
        />
      ) : activeTab !== "exams" && !managingExam ? (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 min-h-[400px] flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4 text-slate-400">
            <ClipboardCheck className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 mb-2">
            Lütfen bir sınav seçin
          </h3>
          <p className="text-sm text-slate-500 max-w-sm">
            İşlem yapabilmek için Sınavlar sekmesinden bir sınav seçmeniz gerekmektedir.
          </p>
        </div>
      ) : exams.filter(e => !e.isEvaluated).length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 min-h-[400px] flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 bg-purple-50 rounded-2xl flex items-center justify-center mb-4 text-purple-600">
            <FileText className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800 mb-2">
            Henüz hazırlanacak sınav bulunmuyor
          </h3>
          <p className="text-sm text-slate-500 max-w-sm">
            "Yeni Sınav Oluştur" butonuna tıklayarak yeni sınav hazırlayabilirsiniz.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {exams.filter(e => !e.isEvaluated).map((exam) => (
            <div
              key={exam.id}
              onClick={() => {
                setActiveTab("questions");
                setManagingExam(exam);
              }}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="flex justify-between items-start mb-4">
                <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2.5 py-1 rounded-lg">
                  {exam.examType} - {exam.gradeLevel}
                </span>
                <span className="text-xs text-slate-500 font-medium bg-slate-100 px-2.5 py-1 rounded-lg">
                  {exam.examSource}
                </span>
              </div>
              <h3 className="text-[15px] font-bold text-slate-850 leading-snug mb-6">
                {exam.publisherName ? `${exam.publisherName} - ` : ""}{exam.examName}
              </h3>

              <div className="mt-auto space-y-2 text-sm text-slate-500">
                <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-slate-400" /> Tarih:
                  </span>
                  <span className="font-semibold text-slate-700">
                    {exam.examDate
                      ? new Date(exam.examDate).toLocaleString("tr-TR", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })
                      : "-"}
                  </span>
                </div>
                <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <span className="flex items-center gap-1.5">
                    <FileSearch className="w-4 h-4 text-slate-400" /> Kitapçık:
                  </span>
                  <span className="font-semibold text-slate-700">
                    {exam.bookletType}
                  </span>
                </div>
                {exam.examStructure && exam.examStructure.length > 0 && (
                  <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span className="flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-slate-400" /> Toplam
                      Soru:
                    </span>
                    <span className="font-semibold text-purple-700">
                      {exam.examStructure.reduce(
                        (total: number, test: any) =>
                          total +
                          test.subjects.reduce(
                            (sum: number, sub: any) => sum + sub.count,
                            0,
                          ),
                        0,
                      )}
                    </span>
                  </div>
                )}
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openEditExamModal(exam);
                  }}
                  className="w-full py-2.5 text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-purple-100"
                >
                  <Settings className="w-4 h-4" />
                  Güncelle
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-2xl w-full shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between mb-6 border-b border-slate-100 pb-4">
              <h3 className="font-extrabold text-slate-800 text-lg">
                {editingExamId ? "Sınavı Güncelle" : "Yeni Sınav Tanımla"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              {/* Sınav Bilgisi */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-700">
                  Sınav Bilgisi (Kaynak) *
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="examSource"
                      value="Sistem"
                      checked={examSource === "Sistem"}
                      onChange={(e) => setExamSource(e.target.value)}
                      className="text-green-600 focus:ring-green-500"
                    />
                    <span className="text-sm font-medium text-slate-700">
                      Sistem Sınavı
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="examSource"
                      value="Basılı Yayın"
                      checked={examSource === "Basılı Yayın"}
                      onChange={(e) => setExamSource(e.target.value)}
                      className="text-green-600 focus:ring-green-500"
                    />
                    <span className="text-sm font-medium text-slate-700">
                      Basılı Yayın
                    </span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Sınav Türü */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Sınav Türü *
                  </label>
                  <select
                    value={examType}
                    onChange={handleExamTypeChange}
                    className="w-full px-4 py-3 bg-green-50 border border-green-600 rounded-xl focus:ring-2 focus:ring-green-500/20 outline-none text-sm font-medium text-slate-700 cursor-pointer"
                  >
                    <option value="TYT">TYT</option>
                    <option value="AYT">AYT</option>
                    <option value="Branş Deneme">Branş Deneme</option>
                  </select>
                </div>

                {/* Sınıf Düzeyi */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Sınıf Düzeyi *
                  </label>
                  <select
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(e.target.value)}
                    className="w-full px-4 py-3 bg-green-50 border border-green-600 rounded-xl focus:ring-2 focus:ring-green-500/20 outline-none text-sm font-medium text-slate-700 cursor-pointer"
                  >
                    <option value="9">9. Sınıf</option>
                    <option value="10">10. Sınıf</option>
                    <option value="11">11. Sınıf</option>
                    <option value="12">12. Sınıf</option>
                    <option value="YKS">YKS</option>
                  </select>
                </div>

                {/* Kitapçık */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Kitapçık Seçeneği *
                  </label>
                  <select
                    value={bookletType}
                    onChange={(e) => setBookletType(e.target.value)}
                    className="w-full px-4 py-3 bg-green-50 border border-green-600 rounded-xl focus:ring-2 focus:ring-green-500/20 outline-none text-sm font-medium text-slate-700 cursor-pointer"
                  >
                    <option value="A">Tek Kitapçık (A)</option>
                    <option value="A-B">İki Kitapçık (A-B)</option>
                    <option value="A-B-C-D">Dört Kitapçık (A-B-C-D)</option>
                  </select>
                </div>

                {/* Optik Form Seçimi */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Optik Form Seçimi *
                  </label>
                  <select
                    value={opticForm}
                    onChange={(e) => setOpticForm(e.target.value)}
                    className="w-full px-4 py-3 bg-green-50 border border-green-600 rounded-xl focus:ring-2 focus:ring-green-500/20 outline-none text-sm font-medium text-slate-700 cursor-pointer"
                  >
                    {availableOpticForms.length > 0 ? (
                      availableOpticForms.map((form) => (
                        <option key={form.id} value={form.name}>
                          {form.name}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="Standart 120 Soru">
                          Standart 120 Soru Formu
                        </option>
                        <option value="Standart 160 Soru">
                          Standart 160 Soru Formu
                        </option>
                        <option value="Branş Deneme">Branş Deneme Formu</option>
                      </>
                    )}
                  </select>
                </div>

                {/* Sınav Tarihi */}
                <div className="space-y-2 md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Sınav Tarihi ve Saati *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Calendar className="h-5 w-5 text-slate-400" />
                    </div>
                    <input
                      type="datetime-local"
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                      required
                      className="w-full pl-10 pr-4 py-3 bg-green-50 border border-green-600 rounded-xl focus:ring-2 focus:ring-green-500/20 outline-none text-sm font-medium text-slate-700"
                    />
                  </div>
                </div>
              </div>

              {/* Sınavın Adı Bölümü (2 Alan) */}
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-widest">
                  Sınav Adı Bilgileri
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700">
                      Yayın / Kurum Adı *
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: 3D Yayınları"
                      value={publisherName}
                      onChange={(e) => setPublisherName(e.target.value)}
                      required
                      className="w-full px-4 py-3 bg-green-50 border border-green-600 rounded-xl focus:ring-2 focus:ring-green-500/20 outline-none text-sm font-medium text-slate-700"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700">
                      Sınav Adı / Numarası *
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: Türkiye Geneli Deneme 1"
                      value={examName}
                      onChange={(e) => setExamName(e.target.value)}
                      required
                      className="w-full px-4 py-3 bg-green-50 border border-green-600 rounded-xl focus:ring-2 focus:ring-green-500/20 outline-none text-sm font-medium text-slate-700"
                    />
                  </div>
                </div>
              </div>

              {/* Sınav Bölümleri ve Soru Sayısı */}
              {(examType === "TYT" || examType === "AYT") &&
                examStructure.length > 0 && (
                  <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                    <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-widest flex items-center justify-between">
                      <span>Sınav Soru Dağılımı ({examType})</span>
                      <span className="text-purple-700 bg-purple-100 px-2 py-1 rounded-lg text-[10px]">
                        Toplam Soru:{" "}
                        {examStructure.reduce(
                          (total, test) =>
                            total +
                            test.subjects.reduce(
                              (sum: number, sub: any) => sum + sub.count,
                              0,
                            ),
                          0,
                        )}
                      </span>
                    </h4>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {examStructure.map((test, testIndex) => (
                        <div
                          key={testIndex}
                          className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                        >
                          <div className="bg-slate-100 px-3 py-2 border-b border-slate-200">
                            <h5 className="font-bold text-slate-700 text-xs">
                              {test.testName}
                            </h5>
                          </div>
                          <div className="p-3 space-y-2">
                            {test.subjects.map(
                              (subject: any, subjectIndex: number) => (
                                <div
                                  key={subjectIndex}
                                  className="flex items-center justify-between"
                                >
                                  <span className="text-xs font-medium text-slate-600 truncate mr-2">
                                    {subject.name}
                                  </span>
                                  <input
                                    type="number"
                                    min="0"
                                    value={subject.count}
                                    onChange={(e) =>
                                      handleSubjectCountChange(
                                        testIndex,
                                        subjectIndex,
                                        parseInt(e.target.value) || 0,
                                      )
                                    }
                                    className="w-16 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-center text-xs font-bold text-slate-800 outline-none focus:ring-1 focus:ring-purple-500"
                                  />
                                </div>
                              ),
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3.5 text-slate-600 font-bold bg-slate-100 hover:bg-slate-200 rounded-xl text-sm transition-colors"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={!isFormValid}
                  className={`flex-1 py-3.5 font-bold rounded-xl text-sm transition-colors ${
                    isFormValid
                      ? "bg-green-600 text-white hover:bg-green-700 cursor-pointer"
                      : "bg-slate-200 text-slate-400 cursor-not-allowed"
                  }`}
                >
                  {editingExamId ? "Sınavı Güncelle" : "Sınavı Kaydet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
