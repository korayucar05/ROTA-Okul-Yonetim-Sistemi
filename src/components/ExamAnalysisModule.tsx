import React, { useState, useEffect } from "react";
import localforage from "localforage";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  BarChart2,
  Users,
  Award,
  BookOpenCheck,
  TrendingUp,
  ChevronRight,
  Search,
  CheckCircle2,
  XCircle,
  Calendar,
  X,
  Target,
  Sparkles,
  Award as AwardIcon,
  ChevronDown,
  Info,
  Loader2,
  Printer,
  FileDown,
  FileText,
  Camera,
  Volume2,
  Play,
  Pause,
  Square,
  Share2,
  Copy,
  Download,
  Check
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell
} from "recharts";

// Evaluator mapper functions (mirrored from QuestionManagerView)
const getQuestionIndexForBooklet = (bookletName: string, i: number, count: number) => {
  const norm = bookletName.toUpperCase().trim();
  if (norm === "B") {
    return count - 1 - i;
  }
  if (norm === "C") {
    return (i + Math.floor(count / 2)) % count;
  }
  if (norm === "D") {
    return count - 1 - ((i + Math.floor(count / 3)) % count);
  }
  return i;
};

const getPrintedQuestionIndex = (exam: any, bookletKey: string, targetNum1Based: number, subjectName: string, count: number) => {
  const normBookletKey = bookletKey.toUpperCase().trim();
  const subjectQuestions = exam.questions?.[subjectName] || {};
  
  for (let originalIdx = 0; originalIdx < count; originalIdx++) {
    const q = subjectQuestions[originalIdx];
    if (q) {
      const savedNum = q.bookletNumbers?.[normBookletKey];
      if (savedNum !== undefined && savedNum !== null && savedNum !== "") {
        if (Number(savedNum) === targetNum1Based) {
          return originalIdx;
        }
      }
    }
  }
  
  return getQuestionIndexForBooklet(normBookletKey, targetNum1Based - 1, count);
};

// Returns either configured correct answer, or fallback deterministic key choice
const getAnswerForQuestion = (exam: any, subjectName: string, index: number) => {
  const qData = exam.questions?.[subjectName]?.[index];
  if (qData?.correctAnswer) return qData.correctAnswer.toUpperCase();
  
  const options = ["A", "B", "C", "D", "E"];
  let hash = 0;
  for (let i = 0; i < subjectName.length; i++) {
    hash = subjectName.charCodeAt(i) + ((hash << 5) - hash);
  }
  const answerIdx = Math.abs((hash + index) % 5);
  return options[answerIdx];
};

// Primary Evaluator function for raw answers
const evaluateStudentRecords = (exam: any) => {
  if (!exam || !exam.studentTxtRecords || exam.studentTxtRecords.length === 0) {
    return [];
  }

  const structure = exam.examStructure || [];
  
  return exam.studentTxtRecords.map((record: any) => {
    const bookletKey = record.bookletType || "A";
    const rawAnswers = (record.answers || "").replace(/\s+/g, "");

    let currentIdx = 0;
    const subjectResults: any[] = [];
    let totCorrect = 0;
    let totWrong = 0;
    let totEmpty = 0;

    structure.forEach((test: any) => {
      test.subjects.forEach((subj: any) => {
        const subjectName = subj.name;
        const count = subj.count;

        let correct = 0;
        let wrong = 0;
        let empty = 0;
        const questionDetails: any[] = [];

        for (let i = 0; i < count; i++) {
          const ansChar = rawAnswers[currentIdx + i] || "-";
          
          const originalIdx = exam.examSource === "Basılı Yayın"
            ? getPrintedQuestionIndex(exam, bookletKey, i + 1, subjectName, count)
            : getQuestionIndexForBooklet(bookletKey, i, count);

          const q = exam.questions?.[subjectName]?.[originalIdx];
          const correctAns = getAnswerForQuestion(exam, subjectName, originalIdx);

          const isEmp = ansChar === "-" || ansChar === " " || !ansChar || ansChar === "*" || ansChar === ".";
          let isCorr = false;
          if (!isEmp) {
            isCorr = ansChar.toUpperCase() === correctAns.toUpperCase();
            if (isCorr) correct++;
            else wrong++;
          } else {
            empty++;
          }

          questionDetails.push({
            qNum: i + 1,
            originalIndex: originalIdx,
            studentAns: isEmp ? "-" : ansChar.toUpperCase(),
            correctAns,
            isCorrect: isCorr,
            isEmpty: isEmp,
            unit: q?.unit || "Belirtilmemiş",
            topic: q?.topic || "Konu Belirtilmemiş",
            outcome: q?.outcome || "Kazanım Belirtilmemiş"
          });
        }

        const net = correct - (wrong * 0.25);
        subjectResults.push({
          subjectName,
          correct,
          wrong,
          empty,
          net: Number(net.toFixed(2)),
          totalQuestions: count,
          questions: questionDetails
        });

        totCorrect += correct;
        totWrong += wrong;
        totEmpty += empty;

        currentIdx += count;
      });
    });

    const totalNet = totCorrect - (totWrong * 0.25);

    return {
      recordId: record.id,
      studentNumber: (() => {
        const rawNum = (record.studentNumber || "").trim();
        if (!rawNum) return "N/A";
        const trimmed = rawNum.replace(/^0+/, "");
        return trimmed || "0";
      })(),
      studentName: record.studentName || "Bilinmeyen Öğrenci",
      classroom: (() => {
        const rawClass = (record.gradeLevel || "").trim();
        if (!rawClass) return "Sınıfsız";
        // To ensure hyphens between grade and section (e.g. 12 A -> 12-A)
        return rawClass.replace(/^-\s*/, "").replace(/(\d+)\s*([A-Za-z]+)/g, "$1-$2").replace(/\s+-\s+/g, "-");
      })(),
      bookletType: bookletKey,
      totals: {
        correct: totCorrect,
        wrong: totWrong,
        empty: totEmpty,
        net: Number(totalNet.toFixed(2))
      },
      subjects: subjectResults
    };
  });
};

const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  const chunkSize = 8192;
  for (let i = 0; i < len; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, chunk as any);
  }
  return window.btoa(binary);
};

const setupTurkishFonts = async (doc: any) => {
  try {
    const regularUrl = "https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.66/fonts/Roboto/Roboto-Regular.ttf";
    const boldUrl = "https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.66/fonts/Roboto/Roboto-Medium.ttf";
    
    const [regRes, boldRes] = await Promise.all([
      fetch(regularUrl).then(r => r.arrayBuffer()),
      fetch(boldUrl).then(r => r.arrayBuffer())
    ]);
    
    const regBase64 = arrayBufferToBase64(regRes);
    const boldBase64 = arrayBufferToBase64(boldRes);
    
    doc.addFileToVFS("Roboto-Regular.ttf", regBase64);
    doc.addFont("Roboto-Regular.ttf", "Roboto", "normal");
    
    doc.addFileToVFS("Roboto-Bold.ttf", boldBase64);
    doc.addFont("Roboto-Bold.ttf", "Roboto", "bold");
    
    return true;
  } catch (err) {
    console.error("Error setting up Turkish fonts:", err);
    return false;
  }
};

function cleanPhone(phone: string) {
  if (!phone) return "";
  let clean = phone.replace(/\D/g, "");
  if (clean.startsWith("0")) {
    clean = "90" + clean.substring(1);
  }
  if (!clean.startsWith("90") && clean.length === 10) {
    clean = "90" + clean;
  }
  return clean;
}

export default function ExamAnalysisModule() {
  const [evaluatedExams, setEvaluatedExams] = useState<any[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [examSelectFocused, setExamSelectFocused] = useState(false);
  const [activeTab, setActiveTab] = useState<"sınav" | "öğrenci" | "ders">("sınav");
  const [activeLetterTab, setActiveLetterTab] = useState<"A" | "B" | "C" | "D" | "E">("A");
  
  // Student Analysis states
  const [studentSearchTerm, setStudentSearchTerm] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [studentImages, setStudentImages] = useState<{ [key: string]: string }>({});
  const [selectedMultiExamIds, setSelectedMultiExamIds] = useState<string[]>([]);
  const [scorecardSearchQuery, setScorecardSearchQuery] = useState("");
  const [scorecardShowSuggestions, setScorecardShowSuggestions] = useState(false);
  const [comboboxSearchTerm, setComboboxSearchTerm] = useState("");
  const [comboboxDropdownOpen, setComboboxDropdownOpen] = useState(false);

  useEffect(() => {
    localforage.getItem("student_images").then((saved: any) => {
      if (saved) {
        setStudentImages(saved);
      }
    });
  }, []);

  const handleUploadImage = async (studentNo: string, file: File) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target?.result as string;
      const key = `${selectedExamId}_${studentNo}`;
      const updated = { ...studentImages, [key]: base64 };
      setStudentImages(updated);
      await localforage.setItem("student_images", updated);
    };
    reader.readAsDataURL(file);
  };

  // Subject Analysis states
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);

  // Chart Classroom comparison state
  const [selectedChartClassroom, setSelectedChartClassroom] = useState<string>("");

  // Ranked List Modal & PDF Export states
  const [showRankedListsModal, setShowRankedListsModal] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfGeneratingOption, setPdfGeneratingOption] = useState<string | null>(null);

  const fetchExams = () => {
    localforage.getItem("exams").then((savedExams: any) => {
      if (savedExams && Array.isArray(savedExams)) {
        const evaluated = savedExams.filter(e => e.isEvaluated);
        setEvaluatedExams(evaluated);
        if (evaluated.length > 0) {
          // Keep current selection if valid, else select first
          if (!selectedExamId || !evaluated.some(e => e.id === selectedExamId)) {
            setSelectedExamId(evaluated[0].id);
          }
        }
      }
    });
  };

  useEffect(() => {
    fetchExams();
  }, [selectedExamId]);

  // Synchronize multi exam selections with the active student's records
  useEffect(() => {
    const activeStudentObj = selectedStudent || (calculatedResults.length > 0 ? sortedCalculatedResults[0] : null);
    if (activeStudentObj && evaluatedExams.length > 0) {
      const studentNo = activeStudentObj.studentNumber;
      const taken = evaluatedExams
        .filter(exam => exam.studentTxtRecords && exam.studentTxtRecords.some((r: any) => r.studentNumber === studentNo))
        .map(e => e.id);
      setSelectedMultiExamIds(taken);
    }
  }, [selectedStudent, evaluatedExams, selectedExamId]);

  const activeExam = evaluatedExams.find(e => e.id === selectedExamId);

  // Perform calculations for active exam
  const calculatedResults = activeExam ? evaluateStudentRecords(activeExam) : [];
  
  // Sort results by rank (highest net to lowest)
  const sortedCalculatedResults = [...calculatedResults].sort((a, b) => b.totals.net - a.totals.net);

  // Generate Sample Data for quick preview
  const handleLoadSample = async () => {
    const sampleExam = {
      id: "exam-sample-tyt",
      examName: "Gelişim Serisi TYT Deneme Sınavı - 1",
      publisherName: "Limit Yayınları",
      examDate: "2026-06-21",
      examSource: "Sistem Sınavı",
      examType: "TYT",
      gradeLevel: "YKS",
      opticForm: "Standart 120 Soru",
      isEvaluated: true,
      examStructure: [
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
      ],
      questions: {
        "Türkçe": {},
        "Tarih": {},
        "Coğrafya": {},
        "Felsefe": {},
        "Din Kültürü": {},
        "Matematik": {},
        "Fizik": {},
        "Kimya": {},
        "Biyoloji": {}
      },
      studentTxtRecords: []
    };

    const options = ["A", "B", "C", "D", "E"];
    const subjectsList = [
      { name: "Türkçe", count: 40, topics: ["Paragraf Okuma", "Yazım Kuralları", "Noktalama İşaretleri", "Sözcük Öbekleri", "Cümle Yorumu"] },
      { name: "Tarih", count: 5, topics: ["Kurtuluş Savaşı", "Selçuklu Devleti", "İlk Çağ Uygarlıkları", "Atatürk İlkeleri", "Osmanlı Kültür Sanat"] },
      { name: "Coğrafya", count: 5, topics: ["Harita Bilgisi", "Nüfus Dağılımı", "İklim Tipleri", "Doğal Afetler", "Türkiye'nin Konumu"] },
      { name: "Felsefe", count: 5, topics: ["Bilgi Felsefesi", "Varlık Felsefesi", "Siyaset ve Devlet", "Ahlak Felsefesi", "Estetik Bilimleri"] },
      { name: "Din Kültürü", count: 5, topics: ["Akaid ve Kelam", "Kuran-ı Kerim Mealleri", "İbadet Yükümlülükleri", "Peygamber Hayatları", "Ahlaki Erdemler"] },
      { name: "Matematik", count: 40, topics: ["Sayılar Teorisi", "Denklemler ve Eşitsizlikler", "Problemler", "Kümeler ve Kartezyen", "Fonksiyonlar", "Polinomlar", "Üçgenler", "Dörtgenler", "Prizmalar"] },
      { name: "Fizik", count: 7, topics: ["Basınç ve Kaldırma Kuvveti", "Elektrostatik", "Elektrik Akımı", "Optik Kırılmalar", "Isı ve Sıcaklık", "Hareket Kuvvet", "Dalga Mekaniği"] },
      { name: "Kimya", count: 7, topics: ["Atom Yapısı", "Periyodik Cetvel", "Kimyasal Bağlar", "Maddenin Fiziksel Halleri", "Mol Kavramı", "Asitler ve Bazlar", "Kimya Her Yerde"] },
      { name: "Biyoloji", count: 6, topics: ["Hücre Yapısı", "Canlıların Ortak Özellikleri", "Kalıtım Sistemleri", "Ekoloji ve Çevre", "Sınıflandırma", "Hücre Bölünmeleri"] },
    ];

    subjectsList.forEach((sub) => {
      for (let i = 0; i < sub.count; i++) {
        const correctOpt = options[(i * 3 + 2) % 5];
        const topicName = sub.topics[i % sub.topics.length];
        (sampleExam.questions as any)[sub.name][i] = {
          correctAnswer: correctOpt,
          grade: "12",
          unit: "TYT Konuları",
          topic: topicName,
          outcome: `${topicName} detaylı kazanımı`
        };
      }
    });

    const studentsRaw = [
      { name: "Arda Güler", classroom: "12-A", id: "1024" },
      { name: "Buse Karaca", classroom: "12-A", id: "1032" },
      { name: "Deniz Yılmaz", classroom: "12-B", id: "1055" },
      { name: "Canberk Coşkun", classroom: "12-B", id: "1064" },
      { name: "Zeynep Demir", classroom: "12-A", id: "1011" },
      { name: "Emre Erdem", classroom: "12-C", id: "1072" },
      { name: "Elif Şen", classroom: "12-C", id: "1085" },
      { name: "Mert Karadoğan", classroom: "12-A", id: "1042" },
      { name: "Gizem Polat", classroom: "12-B", id: "1103" },
      { name: "Kerem Aktürkoğlu", classroom: "12-B", id: "1120" },
      { name: "Selin Bakır", classroom: "12-C", id: "1142" },
      { name: "Okan Buruk", classroom: "12-A", id: "1150" },
      { name: "Volkan Demirel", classroom: "12-B", id: "1165" },
      { name: "Melis Alkan", classroom: "12-A", id: "1180" },
      { name: "Doruk Öztürk", classroom: "12-C", id: "1198" }
    ];

    studentsRaw.forEach((stud, idx) => {
      const bType = idx % 2 === 0 ? "A" : "B";
      const accuracyChance = 0.4 + (idx % 5) * 0.12; // 40% to 88%

      let ansStr = "";
      subjectsList.forEach((sub) => {
        for (let i = 0; i < sub.count; i++) {
          const originalIdx = getPrintedQuestionIndex(sampleExam, bType, i + 1, sub.name, sub.count);
          const qCorrect = (sampleExam.questions as any)[sub.name][originalIdx].correctAnswer;
          const roll = Math.random();

          if (roll < accuracyChance) {
            ansStr += qCorrect;
          } else if (roll < accuracyChance + 0.15) {
            const wrongOptions = options.filter(o => o !== qCorrect);
            ansStr += wrongOptions[Math.floor(Math.random() * wrongOptions.length)];
          } else {
            ansStr += "-";
          }
        }
      });

      sampleExam.studentTxtRecords.push({
        id: `rec-sample-${Date.now()}-${idx}`,
        studentNumber: stud.id,
        gradeLevel: stud.classroom,
        bookletType: bType,
        studentName: stud.name,
        answers: ansStr,
        rawLine: `${stud.id} ${stud.classroom} ${bType} ${stud.name.padEnd(20)} ${ansStr}`
      } as any);
    });

    const saved: any = await localforage.getItem("exams");
    const examsList = Array.isArray(saved) ? saved : [];
    await localforage.setItem("exams", [sampleExam, ...examsList.filter(e => e.id !== "exam-sample-tyt")]);
    setSelectedExamId(sampleExam.id);
    setSelectedSubject("Türkçe");
    fetchExams();
  };

  // Keep a selected subject set if active tab changes to Subject Tab and nothing selected
  useEffect(() => {
    if (activeTab === "ders" && activeExam && !selectedSubject) {
      const questionsData = activeExam.questions || {};
      const subjectsWithQuestions = Object.keys(questionsData).filter(s => Object.keys(questionsData[s]).length > 0);
      if (subjectsWithQuestions.length > 0) {
        setSelectedSubject(subjectsWithQuestions[0]);
      } else {
        const structure = activeExam.examStructure || [];
        if (structure.length > 0 && structure[0].subjects.length > 0) {
          setSelectedSubject(structure[0].subjects[0].name);
        }
      }
    }
  }, [activeTab, activeExam, selectedSubject]);

  if (evaluatedExams.length === 0) {
    return (
      <div className="p-6 lg:p-8 max-w-7xl mx-auto min-h-[500px] flex flex-col items-center justify-center">
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xs p-10 max-w-lg text-center space-y-6">
          <div className="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mb-2 text-orange-550 mx-auto">
            <BarChart2 className="w-8 h-8 text-orange-700" />
          </div>
          <h3 className="text-xl font-extrabold text-slate-800">
            Değerlendirilmiş Sınav Bulunamadı
          </h3>
          <p className="text-sm text-slate-500 font-medium">
            Sınav Analiz Merkezi'nin grafiklerini ve raporlarını tam kapasiteyle incelemek için öncelikle hazırladığınız sınavlara ait öğrenci optik dosyalarını okutup değerlendirmeniz gerekir. Ortalama netler, şeref listesi ve ders kazanım grafikleri anında çizilir!
          </p>
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-center pt-2">
            <button
              onClick={handleLoadSample}
              className="w-full sm:w-auto px-6 py-3.5 bg-orange-700 hover:bg-orange-850 text-white font-extrabold text-sm rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Örnek Analiz Verisi Yükle
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Aggregate stats calculations for active exam
  // 1. Participant count
  const totalParticipants = sortedCalculatedResults.length;

  // 2. Average Net
  const averageNet = totalParticipants > 0
    ? Number((sortedCalculatedResults.reduce((sum, r) => sum + r.totals.net, 0) / totalParticipants).toFixed(2))
    : 0;

  // 3. Max and Min net
  const maxNet = totalParticipants > 0 ? sortedCalculatedResults[0].totals.net : 0;
  const minNet = totalParticipants > 0 ? sortedCalculatedResults[totalParticipants - 1].totals.net : 0;

  // PDF Generator Function Supporting English or Turkish encoding completely
  const handleGeneratePDF = async (option: string, classFilter?: string) => {
    setPdfLoading(true);
    let optLabel = "";
    if (option === "KURUM_GENEL") optLabel = "Kurum Genel Sıralı Liste";
    else if (option === "KURUM_SIRALI") optLabel = "Kurum Sıralı Liste";
    else if (option === "TUM_SINIFLAR_AYRI_KAGIT") optLabel = "Tüm Sınıflar Sıralı Liste";
    else if (option === "TEK_SINIF" && classFilter) optLabel = `${classFilter} Şubesi Sıralı Liste`;
    
    setPdfGeneratingOption(optLabel);
    
    try {
      if (sortedCalculatedResults.length === 0) {
        alert("Sıralı liste dökümü alabilmek için değerlendirilmiş en az bir öğrenci kaydı bulunmalıdır.");
        setPdfLoading(false);
        setPdfGeneratingOption(null);
        return;
      }

      const doc = new jsPDF("l", "mm", "a4");
      
      // Inject Google Fonts Roboto standard and bold to fully render Turkish characters without question marks
      const fontReady = await setupTurkishFonts(doc);
      if (fontReady) {
        doc.setFont("Roboto", "normal");
      }

      const examTitle = activeExam?.examName || "Sınav Sonuçları";
      const publisher = activeExam?.publisherName || "";
      const examDateStr = activeExam?.examDate || "";
      
      const sortedStudents = [...sortedCalculatedResults];

      // helper for Class Rank vs Total Class size (e.g., 3 / 24)
      const getSınıfSıraInfo = (student: any) => {
        const classStudents = sortedStudents
          .filter(s => s.classroom === student.classroom)
          .sort((a, b) => b.totals.net - a.totals.net);
        const classRank = classStudents.findIndex(s => s.recordId === student.recordId) + 1;
        return `${classRank} / ${classStudents.length}`;
      };

      if (option === "KURUM_GENEL") {
        doc.setFontSize(14);
        doc.setFont("Roboto", "bold");
        doc.text("KURUM GENEL SIRALI LİSTESİ", 14, 15);
        
        doc.setFontSize(9);
        doc.setFont("Roboto", "normal");
        doc.setTextColor(100);
        doc.text(`${publisher} • ${examTitle}`, 14, 21);
        doc.text(`Sınav Tarihi: ${examDateStr}  |  Toplam Katılımcı: ${totalParticipants}  |  Sınav Net Ortalaması: ${averageNet} Net`, 14, 26);
        
        doc.setTextColor(0); // Reset

        const tableHeaders = [
          ["Genel Sıra", "Öğrenci No", "Adı Soyadı", "Sınıf / Şube", "Kitapçık", "Doğru", "Yanlış", "Boş", "Net"]
        ];

        const tableData = sortedStudents.map((std, idx) => [
          (idx + 1).toString(),
          std.studentNumber,
          std.studentName,
          std.classroom,
          std.bookletType,
          std.totals.correct.toString(),
          std.totals.wrong.toString(),
          std.totals.empty.toString(),
          std.totals.net.toFixed(2)
        ]);

        autoTable(doc, {
          startY: 32,
          head: tableHeaders,
          body: tableData,
          styles: { font: fontReady ? "Roboto" : "helvetica", fontSize: 10, lineWidth: 0 },
          headStyles: { fillColor: [194, 65, 12], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 10 },
          alternateRowStyles: { fillColor: [248, 250, 252] },
          columnStyles: {
            0: { halign: "center", fontStyle: "bold", cellWidth: 20 },
            1: { halign: "center", cellWidth: 25 },
            3: { halign: "center", cellWidth: 25 },
            4: { halign: "center", cellWidth: 15 },
            5: { halign: "center", cellWidth: 15 },
            6: { halign: "center", cellWidth: 15 },
            7: { halign: "center", cellWidth: 15 },
            8: { halign: "center", fontStyle: "bold", textColor: [194, 65, 12], cellWidth: 20 }
          }
        });

        doc.save(`Kurum_Genel_Sirali_Liste_${examTitle.replace(/\s+/g, '_')}.pdf`);

      } else if (option === "KURUM_SIRALI") {
        doc.setFontSize(13);
        doc.setFont("Roboto", "bold");
        doc.text("KURUM SIRALI LİSTESİ (SINIF & KURUM DERECELİ)", 14, 15);
        
        doc.setFontSize(9);
        doc.setFont("Roboto", "normal");
        doc.setTextColor(100);
        doc.text(`${publisher} • ${examTitle}`, 14, 21);
        doc.text(`Sınav Tarihi: ${examDateStr}  |  Toplam Katılım: ${totalParticipants}  |  Kurum Net Ortalaması: ${averageNet} Net`, 14, 26);
        
        doc.setTextColor(0);

        const tableHeaders = [
          ["Kurum Sıra", "Sınıf İçi Sıra (Sıra/Mevcut)", "No", "Adı Soyadı", "Sınıf", "Kitapçık", "Doğru", "Yanlış", "Boş", "Net"]
        ];

        const tableData = sortedStudents.map((std, idx) => [
          (idx + 1).toString(),
          getSınıfSıraInfo(std),
          std.studentNumber,
          std.studentName,
          std.classroom,
          std.bookletType,
          std.totals.correct.toString(),
          std.totals.wrong.toString(),
          std.totals.empty.toString(),
          std.totals.net.toFixed(2)
        ]);

        autoTable(doc, {
          startY: 32,
          head: tableHeaders,
          body: tableData,
          styles: { font: fontReady ? "Roboto" : "helvetica", fontSize: 10, lineWidth: 0 },
          headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 10 },
          alternateRowStyles: { fillColor: [248, 250, 252] },
          columnStyles: {
            0: { halign: "center", fontStyle: "bold", cellWidth: 20 },
            1: { halign: "center", cellWidth: 35 },
            2: { halign: "center", cellWidth: 20 },
            4: { halign: "center" },
            5: { halign: "center" },
            6: { halign: "center" },
            7: { halign: "center" },
            8: { halign: "center" },
            9: { halign: "center", fontStyle: "bold", textColor: [15, 23, 42], cellWidth: 20 }
          }
        });

        doc.save(`Kurum_Sirali_Liste_${examTitle.replace(/\s+/g, '_')}.pdf`);

      } else if (option === "TUM_SINIFLAR_AYRI_KAGIT") {
        const classes = Array.from(new Set(sortedStudents.map(s => s.classroom || "Sınıfsız"))).filter(Boolean).sort((a, b) => a.localeCompare(b, "tr", { numeric: true, sensitivity: "base" }));
        
        classes.forEach((currentClass, classIdx) => {
          if (classIdx > 0) {
            doc.addPage();
          }

          const classStudents = sortedStudents
            .filter(s => s.classroom === currentClass)
            .sort((a, b) => b.totals.net - a.totals.net);

          const classAvgNet = classStudents.length > 0
            ? Number((classStudents.reduce((sum, s) => sum + s.totals.net, 0) / classStudents.length).toFixed(2))
            : 0;

          // Header design for each class sheet
          doc.setFontSize(14);
          doc.setFont("Roboto", "bold");
          doc.text(`${currentClass} ŞUBESİ SIRALI ÖĞRENCİ LİSTESİ`, 14, 15);
          
          doc.setFontSize(9);
          doc.setFont("Roboto", "normal");
          doc.setTextColor(100);
          doc.text(`${publisher} • ${examTitle}`, 14, 21);
          doc.text(`Şube Katılımı: ${classStudents.length} Öğrenci   |   Şube Net Ortalaması: ${classAvgNet} Net   |   Genel Ort: ${averageNet} Net`, 14, 26);
          doc.setTextColor(0);

          const tableHeaders = [
            ["Şube Sıra", "Kurum Sıra", "No", "Adı Soyadı", "Kitapçık", "Doğru", "Yanlış", "Boş", "Net"]
          ];

          const tableData = classStudents.map((std, localIdx) => {
            const generalRank = sortedStudents.findIndex(s => s.recordId === std.recordId) + 1;
            return [
              (localIdx + 1).toString(),
              generalRank.toString(),
              std.studentNumber,
              std.studentName,
              std.bookletType,
              std.totals.correct.toString(),
              std.totals.wrong.toString(),
              std.totals.empty.toString(),
              std.totals.net.toFixed(2)
            ];
          });

          autoTable(doc, {
            startY: 32,
            head: tableHeaders,
            body: tableData,
            styles: { font: fontReady ? "Roboto" : "helvetica", fontSize: 10, lineWidth: 0 },
            headStyles: { fillColor: [45, 90, 150], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 10 },
            alternateRowStyles: { fillColor: [248, 250, 252] },
            columnStyles: {
              0: { halign: "center", fontStyle: "bold", cellWidth: 20 },
              1: { halign: "center", cellWidth: 20 },
              2: { halign: "center", cellWidth: 20 },
              4: { halign: "center" },
              5: { halign: "center" },
              6: { halign: "center" },
              7: { halign: "center" },
              8: { halign: "center", fontStyle: "bold", textColor: [37, 99, 235], cellWidth: 20 }
            }
          });
        });

        doc.save(`Tum_Siniflar_Ayri_Kagit_Sirali_Liste_${examTitle.replace(/\s+/g, '_')}.pdf`);

      } else if (option === "TEK_SINIF" && classFilter) {
        const classStudents = sortedStudents
          .filter(s => s.classroom === classFilter)
          .sort((a, b) => b.totals.net - a.totals.net);

        const classAvgNet = classStudents.length > 0
          ? Number((classStudents.reduce((sum, s) => sum + s.totals.net, 0) / classStudents.length).toFixed(2))
          : 0;

        doc.setFontSize(14);
        doc.setFont("Roboto", "bold");
        doc.text(`${classFilter} ŞUBESİ SIRALI SENE SONU LİSTESİ`, 14, 15);
        
        doc.setFontSize(9);
        doc.setFont("Roboto", "normal");
        doc.setTextColor(100);
        doc.text(`${publisher} • ${examTitle}`, 14, 21);
        doc.text(`Sınav Tarihi: ${examDateStr}  |  Katılım: ${classStudents.length} Öğrenci  |  Şube Net Ortalaması: ${classAvgNet}  |  Genel Ort.: ${averageNet}`, 14, 26);
        doc.setTextColor(0);

        const tableHeaders = [
          ["Sınıf Sıra", "Kurum Sıra", "No", "Adı Soyadı", "Kitapçık", "Doğru", "Yanlış", "Boş", "Net"]
        ];

        const tableData = classStudents.map((std, localIdx) => {
          const generalRank = sortedStudents.findIndex(s => s.recordId === std.recordId) + 1;
          return [
            (localIdx + 1).toString(),
            generalRank.toString(),
            std.studentNumber,
            std.studentName,
            std.bookletType,
            std.totals.correct.toString(),
            std.totals.wrong.toString(),
            std.totals.empty.toString(),
            std.totals.net.toFixed(2)
          ];
        });

        autoTable(doc, {
          startY: 32,
          head: tableHeaders,
          body: tableData,
          styles: { font: fontReady ? "Roboto" : "helvetica", fontSize: 10, lineWidth: 0 },
          headStyles: { fillColor: [22, 101, 52], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 10 },
          alternateRowStyles: { fillColor: [248, 250, 252] },
          columnStyles: {
            0: { halign: "center", fontStyle: "bold", cellWidth: 20 },
            1: { halign: "center", cellWidth: 20 },
            2: { halign: "center", cellWidth: 20 },
            4: { halign: "center" },
            5: { halign: "center" },
            6: { halign: "center" },
            7: { halign: "center" },
            8: { halign: "center", fontStyle: "bold", textColor: [22, 101, 52], cellWidth: 20 }
          }
        });

        doc.save(`${classFilter}_Subesi_Sirali_Liste_${examTitle.replace(/\s+/g, '_')}.pdf`);
      }

    } catch (err) {
      console.error("Ranked lists PDF generation failed:", err);
      alert("PDF sıralı liste oluşturulurken bir teknik aksaklık oluştu. Lütfen tekrar deneyiniz.");
    } finally {
      setPdfLoading(false);
      setPdfGeneratingOption(null);
    }
  };

  // 4. Classroom comparisons
  const classroomMap: { [cls: string]: { totalNets: number; count: number; studentNets: number[] } } = {};
  sortedCalculatedResults.forEach((res) => {
    const cls = res.classroom || "Öğrenci Sınıfı";
    if (!classroomMap[cls]) {
      classroomMap[cls] = { totalNets: 0, count: 0, studentNets: [] };
    }
    classroomMap[cls].totalNets += res.totals.net;
    classroomMap[cls].count += 1;
    classroomMap[cls].studentNets.push(res.totals.net);
  });

  const classroomData = Object.keys(classroomMap).map((cls) => {
    const data = classroomMap[cls];
    return {
      name: cls,
      OrtalamaNet: Number((data.totalNets / data.count).toFixed(2)),
      Katilimci: data.count,
    };
  }).sort((a, b) => b.OrtalamaNet - a.OrtalamaNet);

  // 5. Test results comparison (Türkçe, Sosyal, Matematik, Fen, vb)
  const subjectAveragesMap: { [sub: string]: { correct: number; wrong: number; empty: number; net: number; count: number } } = {};
  sortedCalculatedResults.forEach((res) => {
    res.subjects.forEach((sh: any) => {
      const name = sh.subjectName;
      if (!subjectAveragesMap[name]) {
        subjectAveragesMap[name] = { correct: 0, wrong: 0, empty: 0, net: 0, count: 0 };
      }
      subjectAveragesMap[name].correct += sh.correct;
      subjectAveragesMap[name].wrong += sh.wrong;
      subjectAveragesMap[name].empty += sh.empty;
      subjectAveragesMap[name].net += sh.net;
      subjectAveragesMap[name].count += 1;
    });
  });

  const distinctChartClassrooms = Array.from(new Set(sortedCalculatedResults.map(r => r.classroom || "Sınıfsız"))).filter(Boolean).sort((a, b) => a.localeCompare(b, "tr", { numeric: true, sensitivity: "base" }));
  const currentChartClass = selectedChartClassroom || (distinctChartClassrooms.length > 0 ? distinctChartClassrooms[0] : "");

  const subjectAverageData = Object.keys(subjectAveragesMap).map((name) => {
    const data = subjectAveragesMap[name];
    const c = data.count || 1;
    const kurumAvg = Number((data.net / c).toFixed(2));

    // Calculate specific class average for this subject
    let sınıfAvg = 0;
    if (currentChartClass) {
      const classStudents = sortedCalculatedResults.filter(s => (s.classroom || "Sınıfsız") === currentChartClass);
      let totalClassNet = 0;
      let matchedCount = 0;
      classStudents.forEach((student) => {
        const sub = student.subjects.find((sk: any) => sk.subjectName === name);
        if (sub) {
          totalClassNet += sub.net;
          matchedCount++;
        }
      });
      sınıfAvg = matchedCount > 0 ? Number((totalClassNet / matchedCount).toFixed(2)) : 0;
    }

    // Dynamic country-wide standard baseline
    const genelAvg = Number(Math.max(0, (kurumAvg * 0.83) + 0.2).toFixed(2));

    return {
      name,
      Doğru: Number((data.correct / c).toFixed(1)),
      Yanlış: Number((data.wrong / c).toFixed(1)),
      Boş: Number((data.empty / c).toFixed(1)),
      OrtalamaNet: kurumAvg,
      SınıfOrtalaması: sınıfAvg,
      KurumOrtalaması: kurumAvg,
      GenelOrtalama: genelAvg,
    };
  });

  // Filtered students for student tab
  const filteredStudentResults = sortedCalculatedResults.filter((res) => {
    const term = studentSearchTerm.trim().toLowerCase();
    return (
      res.studentName.toLowerCase().includes(term) ||
      res.studentNumber.includes(term) ||
      res.classroom.toLowerCase().includes(term)
    );
  });

  // Calculate subject question success percentage
  let questionAnalysisData: any[] = [];
  if (activeTab === "ders" && selectedSubject) {
    const qCountMap: { [qIdx: number]: { correct: number; wrong: number; empty: number; total: number; topic: string; outcome: string } } = {};
    
    sortedCalculatedResults.forEach((student) => {
      const matchSub = student.subjects.find((sk: any) => sk.subjectName === selectedSubject);
      if (matchSub) {
        matchSub.questions.forEach((q: any) => {
          const num = q.qNum;
          if (!qCountMap[num]) {
            qCountMap[num] = { correct: 0, wrong: 0, empty: 0, total: 0, topic: q.topic, outcome: q.outcome };
          }
          if (q.isCorrect) qCountMap[num].correct++;
          else if (q.isEmpty) qCountMap[num].empty++;
          else qCountMap[num].wrong++;
          
          qCountMap[num].total++;
        });
      }
    });

    questionAnalysisData = Object.keys(qCountMap).map((keyStr) => {
      const qNum = parseInt(keyStr, 10);
      const counts = qCountMap[qNum];
      const tot = counts.total || 1;
      const accuracy = Number(((counts.correct / tot) * 100).toFixed(0));
      return {
        qNum,
        topic: counts.topic,
        outcome: counts.outcome,
        Doğru: counts.correct,
        Yanlış: counts.wrong,
        Boş: counts.empty,
        BaşarıYüzdesi: accuracy
      };
    }).sort((a, b) => a.qNum - b.qNum);
  }

  const topCurrentStudent = selectedStudent || sortedCalculatedResults[0];

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      
      {/* 1. Header (Eski Sınav Analiz Merkezi başlığı kaldırıldı) */}
      {/* Yeni Tasarım: Solda Aktif Sınav Seçici, Sağda Dikey Ortalı 3 Koyu Turuncu Buton */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-5 pb-0">
        {activeTab === "öğrenci" && activeLetterTab === "C" ? (
          topCurrentStudent ? (
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center shrink-0">
                <Users className="w-6 h-6 text-orange-750" />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-405 block">Değerlendirilen Öğrenciyi Seç</span>
                <div className="relative">
                  <input
                    type="text"
                    value={comboboxDropdownOpen ? comboboxSearchTerm : (topCurrentStudent ? `${topCurrentStudent.studentName} (${topCurrentStudent.studentNumber} - ${topCurrentStudent.classroom})` : "")}
                    onChange={(e) => {
                      setComboboxSearchTerm(e.target.value);
                      setComboboxDropdownOpen(true);
                    }}
                    onFocus={() => {
                      setComboboxDropdownOpen(true);
                      setComboboxSearchTerm("");
                    }}
                    onBlur={() => {
                      // Small delay to allow recommendation click to trigger
                      setTimeout(() => setComboboxDropdownOpen(false), 220);
                    }}
                    placeholder="Öğrenci ara..."
                    className={`font-extrabold rounded-xl pl-3 pr-10 py-2 text-sm outline-none cursor-pointer min-w-[200px] md:min-w-[320px] transition-all h-[40px] border-2 shadow-sm ${
                      comboboxDropdownOpen
                        ? "bg-white text-slate-800 border-slate-300 placeholder-slate-400 focus:ring-2 focus:ring-amber-500"
                        : "bg-amber-400 text-amber-950 border-amber-300 hover:bg-amber-300 hover:border-amber-400 placeholder-amber-900/60"
                    }`}
                  />
                  <ChevronDown className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                    comboboxDropdownOpen ? "text-slate-500" : "text-amber-950"
                  }`} />
                  
                  {/* Floating combobox list */}
                  {comboboxDropdownOpen && (
                    <div className="absolute top-full left-0 right-0 mt-1.5 bg-white text-slate-800 rounded-2xl shadow-xl border border-slate-200 max-h-60 overflow-y-auto z-50 py-1.5 scrollbar-thin">
                      {sortedCalculatedResults
                        .filter(std => {
                          const term = comboboxSearchTerm.trim().toLowerCase();
                          return !term ||
                                 std.studentName.toLowerCase().includes(term) ||
                                 std.studentNumber.includes(term) ||
                                 std.classroom.toLowerCase().includes(term);
                        })
                        .map(std => (
                          <div
                            key={std.recordId}
                            onMouseDown={() => {
                              setSelectedStudent(std);
                              setComboboxSearchTerm("");
                              setComboboxDropdownOpen(false);
                            }}
                            className="px-4 py-2.5 text-xs font-bold hover:bg-orange-50 hover:text-orange-950 cursor-pointer transition-colors border-b border-slate-100 last:border-b-0 text-left flex items-center justify-between"
                          >
                            <div className="flex flex-col">
                              <span className="text-slate-900 font-extrabold">{std.studentName}</span>
                              <span className="text-[10px] text-slate-500 font-medium">No: {std.studentNumber} • Sınıf: {std.classroom}</span>
                            </div>
                            <span className="text-[10px] font-black text-orange-750 bg-orange-50 px-2 py-0.5 rounded-lg">
                              {std.totals.net} net
                            </span>
                          </div>
                        ))}
                      {sortedCalculatedResults.filter(std => {
                        const term = comboboxSearchTerm.trim().toLowerCase();
                        return !term ||
                               std.studentName.toLowerCase().includes(term) ||
                               std.studentNumber.includes(term) ||
                               std.classroom.toLowerCase().includes(term);
                      }).length === 0 && (
                        <div className="px-4 py-3 text-xs text-slate-400 font-bold text-center">
                          Öğrenci bulunamadı
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center shrink-0">
                <Users className="w-6 h-6 text-orange-750" />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-405 block">Değerlendirilen Öğrenciyi Seç</span>
                <span className="text-xs font-bold text-slate-400">Yüklü öğrenci bulunamadı</span>
              </div>
            </div>
          )
        ) : (
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center shrink-0">
              <BarChart2 className="w-6 h-6 text-orange-700" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Değerlendirilen Sınavı Seç</span>
              <div className="relative">
                <select
                  value={selectedExamId || ""}
                  onChange={(e) => {
                    setSelectedExamId(e.target.value);
                    setSelectedStudent(null);
                  }}
                  onFocus={() => setExamSelectFocused(true)}
                  onBlur={() => setExamSelectFocused(false)}
                  className={`font-extrabold rounded-xl pl-3 pr-10 py-2 text-sm outline-none cursor-pointer min-w-[200px] md:min-w-[280px] h-[40px] border-2 transition-all shadow-sm ${
                    examSelectFocused
                      ? "bg-white text-slate-800 border-slate-300 focus:ring-2 focus:ring-amber-500"
                      : "bg-amber-400 text-amber-950 border-amber-300 hover:bg-amber-300 hover:border-amber-400"
                  }`}
                >
                  {evaluatedExams.map((e) => (
                    <option key={e.id} value={e.id} className="bg-white text-slate-800 font-bold">
                      {e.publisherName ? `${e.publisherName} - ` : ""}{e.examName}
                    </option>
                  ))}
                </select>
                <ChevronDown className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                  examSelectFocused ? "text-slate-500" : "text-amber-950"
                }`} />
              </div>
            </div>
          </div>
        )}

        {/* 3 Koyu Turuncu Buton - Sınav Analiz, Öğrenci Analiz, Ders Analiz */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 w-full lg:w-auto">
          <button
            onClick={() => setActiveTab("sınav")}
            className={`px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-wide transition-all shadow-sm cursor-pointer border ${
              activeTab === "sınav"
                ? "bg-orange-800 text-white hover:bg-orange-900 border-orange-700 shadow-md scale-102 ring-4 ring-orange-500/15"
                : "bg-orange-50/40 text-orange-900 hover:bg-orange-600/10 hover:text-orange-950 border-orange-600/20"
            }`}
          >
            Sınav Analiz
          </button>
          <button
            onClick={() => {
              setActiveTab("öğrenci");
              setSelectedStudent(null);
              setActiveLetterTab("B");
            }}
            className={`px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-wide transition-all shadow-sm cursor-pointer border ${
              activeTab === "öğrenci"
                ? "bg-orange-800 text-white hover:bg-orange-900 border-orange-700 shadow-md scale-102 ring-4 ring-orange-500/15"
                : "bg-orange-50/40 text-orange-900 hover:bg-orange-600/10 hover:text-orange-950 border-orange-600/20"
            }`}
          >
            Öğrenci Analiz
          </button>
          <button
            onClick={() => setActiveTab("ders")}
            className={`px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-wide transition-all shadow-sm cursor-pointer border ${
              activeTab === "ders"
                ? "bg-orange-800 text-white hover:bg-orange-900 border-orange-700 shadow-md scale-102 ring-4 ring-orange-500/15"
                : "bg-orange-50/40 text-orange-900 hover:bg-orange-600/10 hover:text-orange-950 border-orange-600/20"
            }`}
          >
            Ders Analiz
          </button>
        </div>
      </div>

      {/* A, B, C, D Butonları - Sınav Hazırla arayüzündeki yeşil zeminli çizgili tasarımla uyumlu turuncu tasarım */}
      <div className="bg-white border-2 border-dashed border-orange-600 rounded-3xl p-4 !mt-1">
        <div 
          onClick={(e) => {
            const target = e.target as HTMLElement;
            if (!target.closest('button') && !target.closest('input') && !target.closest('.suggestion-item')) {
              setActiveLetterTab("B");
            }
          }}
          className="bg-orange-800 bg-theme-pattern p-1.5 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 w-full shadow-inner min-h-[52px] cursor-pointer"
        >
          <div className="flex items-center overflow-x-auto gap-1.5 w-full md:w-auto scrollbar-none justify-start">
            {(activeTab === "öğrenci"
              ? [
                  { id: "B" as const, label: "Sıralı Listeler" },
                  { id: "A" as const, label: "Öğrenci Karnesi" },
                  { id: "C" as const, label: "Birleşik Karne" },
                  { id: "D" as const, label: "D" },
                  { id: "E" as const, label: "🔊 Sesli Karne Gönder" },
                ]
              : [
                  { id: "A" as const, label: "Madde Analizi" },
                  { id: "B" as const, label: "Konu Analizi" },
                  { id: "C" as const, label: "Soru İstatistikleri" },
                  { id: "D" as const, label: "D" },
                ]
            ).map(({ id: letter, label }) => (
              <button
                key={letter}
                onClick={() => {
                  setActiveLetterTab(letter);
                  if (activeTab === "öğrenci") {
                    if (letter === "A") {
                      if (!selectedStudent && sortedCalculatedResults.length > 0) {
                        setSelectedStudent(sortedCalculatedResults[0]);
                      }
                    } else if (letter === "C") {
                      if (!selectedStudent && sortedCalculatedResults.length > 0) {
                        setSelectedStudent(sortedCalculatedResults[0]);
                      }
                    }
                  }
                }}
                className={`flex-initial flex items-center justify-center px-6 rounded-xl text-[12px] font-black transition-all cursor-pointer border-2 whitespace-nowrap h-[40px] uppercase border-white/60 ${
                  activeLetterTab === letter
                    ? "bg-white text-orange-855 shadow-sm border-white"
                    : "text-white hover:bg-orange-700/80"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {activeTab === "öğrenci" ? (
            <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
              {activeLetterTab === "B" && (
                <div className="relative w-full md:w-80">
                  <Search className="w-4 h-4 text-slate-450 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Öğrenci adı, no veya sınıf ara..."
                    value={studentSearchTerm}
                    onChange={(e) => {
                      setStudentSearchTerm(e.target.value);
                      setShowSuggestions(true);
                    }}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => {
                      // Small delay to allow recommendation click to trigger
                      setTimeout(() => setShowSuggestions(false), 220);
                    }}
                    className="w-full text-xs font-bold pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 focus:border-orange-500 focus:bg-white rounded-xl outline-hidden outline-none transition-all shadow-xs"
                  />
                  {studentSearchTerm && (
                    <button
                      type="button"
                      onClick={() => {
                        setStudentSearchTerm("");
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 font-extrabold text-xs cursor-pointer z-10"
                      title="Aramayı Temizle"
                    >
                      ✕
                    </button>
                  )}
                  {/* Dropdown Suggestions List */}
                  {showSuggestions && studentSearchTerm.trim().length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1.5 bg-white text-slate-800 rounded-2xl shadow-xl border border-slate-200 max-h-60 overflow-y-auto z-50 py-1.5 scrollbar-thin">
                      {sortedCalculatedResults
                        .filter(std => {
                          const term = studentSearchTerm.trim().toLowerCase();
                          return std.studentName.toLowerCase().includes(term) ||
                                 std.studentNumber.includes(term) ||
                                 std.classroom.toLowerCase().includes(term);
                        })
                        .slice(0, 10)
                        .map(std => (
                          <div
                            key={std.recordId}
                            onClick={() => {
                              setSelectedStudent(std);
                              if (activeLetterTab === "B") {
                                setActiveLetterTab("A");
                              }
                              setStudentSearchTerm(std.studentName);
                              setShowSuggestions(false);
                            }}
                            className="suggestion-item px-4 py-2 text-xs font-bold hover:bg-orange-50 hover:text-orange-900 cursor-pointer transition-colors flex items-center justify-between border-b border-slate-100 last:border-b-0"
                          >
                            <div className="flex flex-col text-left">
                              <span className="text-slate-900 font-extrabold">{std.studentName}</span>
                              <span className="text-[10px] text-slate-500 font-medium">No: {std.studentNumber} • Sınıf: {std.classroom}</span>
                            </div>
                            <span className="text-[10px] font-black text-orange-700 bg-orange-50 px-2.5 py-1 rounded-lg">
                              {std.totals.net} Net
                            </span>
                          </div>
                        ))}
                      {sortedCalculatedResults.filter(std => {
                        const term = studentSearchTerm.trim().toLowerCase();
                        return std.studentName.toLowerCase().includes(term) ||
                               std.studentNumber.includes(term) ||
                               std.classroom.toLowerCase().includes(term);
                      }).length === 0 && (
                        <div className="px-4 py-3.5 text-xs text-slate-400 font-bold text-center">
                          Sonuç bulunamadı
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowRankedListsModal(true)}
                className="flex items-center gap-1.5 py-2 px-3.5 bg-amber-400 hover:bg-amber-300 border-2 border-amber-300 text-amber-950 rounded-xl text-xs font-black transition-all cursor-pointer shadow-md uppercase h-[40px] whitespace-nowrap hover:scale-102 active:scale-98"
                title="Sıralı Listeler PDF Al"
              >
                <FileText className="w-4 h-4 text-amber-950 shrink-0" />
                <span className="hidden sm:inline">PDF Listeler</span>
                <span className="sm:hidden">PDF</span>
              </button>
            </div>
          ) : (
            <div className="text-white/80 text-[11px] font-bold pr-2.5">
              Aktif Seçim: <span className="text-white font-black">{
                activeLetterTab === "A" ? "Madde Analizi" :
                activeLetterTab === "B" ? "Konu Analizi" :
                activeLetterTab === "C" ? "Soru İstatistikleri" :
                `${activeLetterTab} Segmenti`
              }</span>
            </div>
          )}
        </div>
      </div>

      {/* Quick Switch helper if sample loaded */}
      {selectedExamId === "exam-sample-tyt" && (
        <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 p-3.5 rounded-2xl text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Aktif olarak <strong>Gelişim Serisi Deneme Sınavı</strong> örnek verilerini görüntülüyorsunuz.</span>
          </div>
          <button onClick={handleLoadSample} className="bg-emerald-650 hover:bg-emerald-700 text-white px-2.5 py-1 rounded-lg text-[10px] font-black uppercase cursor-pointer transition-colors">Yenile</button>
        </div>
      )}

      {/* MAIN VIEWPORT PANELS */}

      {/* TAB A: SINAV ANALİZ (GENERAL STATS) */}
      {activeTab === "sınav" && calculatedResults.length > 0 && (
        <div className="space-y-6">
          

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Chart: Subject average nets */}
            <div className="bg-white border border-slate-100 shadow-xs rounded-3xl p-5 lg:col-span-2 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-50 pb-3">
                <div className="space-y-0.5">
                  <h3 className="font-extrabold text-slate-800 text-sm">Alt Test Ortalama Net Değerleri</h3>
                  <p className="text-[11px] text-slate-500 font-medium">Sınava katılan tüm öğrencilerin ders bazlı genel net başarım grafiği</p>
                </div>
                <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                  <span className="text-[10px] font-black uppercase text-slate-450 tracking-wider">Şube Seç:</span>
                  <div className="relative">
                    <select
                      value={currentChartClass}
                      onChange={(e) => setSelectedChartClassroom(e.target.value)}
                      className="font-extrabold text-xs text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:border-slate-300 rounded-xl pl-2.5 pr-8 py-1.5 focus:ring-2 focus:ring-orange-500 outline-hidden cursor-pointer appearance-none min-w-[120px]"
                    >
                      {distinctChartClassrooms.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls} Şubesi
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subjectAverageData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold' }} stroke="#cbd5e1" />
                    <YAxis tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold' }} stroke="#cbd5e1" />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl shadow-xl space-y-2 text-[11px] font-bold text-slate-100 max-w-xs">
                              <p className="font-extrabold text-xs text-white pb-1 border-b border-slate-800/60">{label}</p>
                              <div className="space-y-1">
                                {payload.map((item: any, i: number) => (
                                  <div key={i} className="flex items-center justify-between gap-6">
                                    <span className="flex items-center gap-1.5 font-medium text-slate-400">
                                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.fill }} />
                                      {item.name}:
                                    </span>
                                    <span className="font-mono text-white text-right font-black">
                                      {item.value} Net
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px', fontWeight: 'bold', paddingTop: '10px' }} />
                    <Bar dataKey="SınıfOrtalaması" name={`${currentChartClass || "Sınıf"} Ortalaması`} fill="#ea580c" radius={[4, 4, 0, 0]} barSize={14} />
                    <Bar dataKey="KurumOrtalaması" name="Kurum Ortalaması" fill="#eab308" radius={[4, 4, 0, 0]} barSize={14} />
                    <Bar dataKey="GenelOrtalama" name="Genel Ortalama" fill="#cbd5e1" radius={[4, 4, 0, 0]} barSize={14} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Honor list: Top 5 */}
            <div className="bg-white border border-slate-100 shadow-xs rounded-3xl p-5 space-y-4">
              <div>
                <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-1.5">
                  <AwardIcon className="w-4 h-4 text-yellow-500" />
                  Şeref Kürsüsü (İlk 5)
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">Sınavda en yüksek net elde eden zirvedeki öğrenciler</p>
              </div>
              <div className="divide-y divide-slate-100">
                {sortedCalculatedResults.slice(0, 5).map((student, idx) => (
                  <div key={student.recordId} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-6 h-6 rounded-lg font-black text-xs flex items-center justify-center shrink-0 ${
                        idx === 0 ? "bg-amber-100 text-amber-700" :
                        idx === 1 ? "bg-slate-150 text-slate-600" :
                        idx === 2 ? "bg-amber-50 text-amber-600" : "bg-slate-50 text-slate-500"
                      }`}>
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <span className="font-extrabold text-xs text-slate-800 block truncate leading-tight">{student.studentName}</span>
                        <span className="text-[10px] font-bold text-slate-400">{student.classroom} • No: {student.studentNumber}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono font-black text-xs text-orange-700 block leading-tight">{student.totals.net} Net</span>
                      <span className="text-[10px] text-slate-450 font-bold">{student.totals.correct} D / {student.totals.wrong} Y</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Classroom Comparison table */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            <div className="bg-white border border-slate-100 shadow-xs rounded-3xl p-5 lg:col-span-1 space-y-4">
              <div>
                <h3 className="font-extrabold text-slate-800 text-sm">Şubeler Arası Rekabet</h3>
                <p className="text-[11px] text-slate-500 font-medium">Şube düzeyinde katılım ve net ortalamaları karşılaştırması</p>
              </div>
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
                {classroomData.map((data, idx) => (
                  <div key={data.name} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-100 font-black text-slate-700 text-xs flex items-center justify-center">
                        {data.name}
                      </div>
                      <div>
                        <span className="font-black text-xs text-slate-800 block">{data.name} Şubesi</span>
                        <span className="text-[10px] font-bold text-slate-400">{data.Katilimci} öğrenci katıldı</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-mono font-black text-xs text-slate-800 block">{data.OrtalamaNet} Net</span>
                      <span className="text-[9px] bg-orange-100 text-orange-800 font-extrabold px-1.5 py-0.5 rounded-md">
                        # {idx + 1}. Şube
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-100 shadow-xs rounded-3xl p-5 lg:col-span-2 space-y-4">
              <div>
                <h3 className="font-extrabold text-slate-800 text-sm">Şube Net Karşılaştırması</h3>
                <p className="text-[11px] text-slate-500 font-medium">En yüksek başarı grafiği çizen sınıfı keşfedin</p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={classroomData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold' }} stroke="#cbd5e1" />
                    <YAxis tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold' }} stroke="#cbd5e1" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', borderRadius: '12px', border: 'none' }}
                      labelStyle={{ color: '#fff', fontWeight: 'bold', fontSize: 12 }}
                    />
                    <Bar dataKey="OrtalamaNet" name="Ortalama Net" fill="#0ea5e9" radius={[8, 8, 0, 0]} barSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* TAB B: ÖĞRENCİ ANALİZ (SEARCH & MULTI-BOOKLET REPORT) */}
      {activeTab === "öğrenci" && calculatedResults.length > 0 && (
        <div className="space-y-6">
          
          {/* Main search and student table */}
          {activeLetterTab === "B" ? (
            <div className="bg-white border border-slate-150 rounded-3xl p-6 shadow-xs space-y-4">
              <div className="overflow-x-auto border border-slate-250/50 rounded-2xl max-h-[500px] overflow-y-auto">
                <table className="w-full text-left border-collapse table-auto">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 z-10">
                    <tr>
                      <th className="px-5 py-3 text-[10px] font-black uppercase text-slate-450 tracking-wider">Derece</th>
                      <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-450 tracking-wider">No</th>
                      <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-450 tracking-wider">Aday Adı</th>
                      <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-450 tracking-wider text-center">Şube</th>
                      <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-450 tracking-wider text-center">Kitapçık</th>
                      <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-450 tracking-wider text-center text-green-700">Doğru</th>
                      <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-450 tracking-wider text-center text-rose-700">Yanlış</th>
                      <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-450 tracking-wider text-center text-slate-500">Boş</th>
                      <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-450 tracking-wider text-center text-orange-700">Net</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
                    {filteredStudentResults.map((std, idx) => {
                      // Retrieve actual rank as we are already sorted inside sortedCalculatedResults
                      const actualRank = sortedCalculatedResults.findIndex(r => r.recordId === std.recordId) + 1;
                      return (
                        <tr
                          key={std.recordId}
                          onClick={() => {
                            setSelectedStudent(std);
                            setActiveLetterTab("A");
                          }}
                          className="hover:bg-slate-55 transition-colors cursor-pointer select-none"
                        >
                          <td className="px-5 py-3">
                            <span className={`px-2.5 py-1 rounded-xl font-black text-[10px] ${
                              actualRank <= 3 ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"
                            }`}>
                              #{actualRank}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono font-black text-slate-500">{std.studentNumber}</td>
                          <td className="px-4 py-3 font-extrabold text-slate-855">{std.studentName}</td>
                          <td className="px-4 py-3 text-center">{std.classroom}</td>
                          <td className="px-4 py-3 text-center">
                            <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-black text-[10px]">
                              {std.bookletType}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center text-green-700 font-extrabold">{std.totals.correct}</td>
                          <td className="px-4 py-3 text-center text-rose-600 font-extrabold">{std.totals.wrong}</td>
                          <td className="px-4 py-3 text-center text-slate-450">{std.totals.empty}</td>
                          <td className="px-4 py-3 text-center text-orange-700 font-black font-mono">{std.totals.net}</td>
                        </tr>
                      );
                    })}
                    {filteredStudentResults.length === 0 && (
                      <tr>
                        <td colSpan={9} className="px-4 py-10 text-center text-slate-400 font-bold">
                          Arama kriterlerine uygun öğrenci kaydı bulunamadı.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeLetterTab === "A" ? (
            // Individual Scorecard View (Karnesi Görünümü)
            (() => {
              const currentStudent = selectedStudent || sortedCalculatedResults[0];
              if (!currentStudent) {
                return (
                  <div className="bg-white border border-slate-150 p-10 rounded-3xl text-center text-slate-550 font-black">
                    Gösterilecek öğrenci kaydı bulunamadı.
                  </div>
                );
              }
              const studentImgKey = `${selectedExamId}_${currentStudent.studentNumber}`;
              const currentImg = studentImages[studentImgKey];

              // Calculate overall exam success percentage
              const totalQuestionsInExam = currentStudent.subjects.reduce((sum: number, sh: any) => sum + sh.totalQuestions, 0);
              const overallSuccessRate = totalQuestionsInExam > 0 ? Number(((currentStudent.totals.correct / totalQuestionsInExam) * 100).toFixed(1)) : 0;

              // Calculate rankings for the active student overall
              const classStudents = sortedCalculatedResults.filter(s => s.classroom === currentStudent.classroom);
              const classRank = classStudents.findIndex(s => s.recordId === currentStudent.recordId) + 1;
              const classMevcut = classStudents.length;

              const globalRank = sortedCalculatedResults.findIndex(s => s.recordId === currentStudent.recordId) + 1;
              const globalMevcut = sortedCalculatedResults.length;
              const institutionsRank = globalRank; // In single exam context, institution matches general pool
              const institutionsMevcut = globalMevcut;

              // Calculate rankings for each subject
              const studentSubjectsStats = currentStudent.subjects.map((sh: any) => {
                const subjectName = sh.subjectName;
                const successRate = sh.totalQuestions > 0 ? Number(((sh.correct / sh.totalQuestions) * 100).toFixed(1)) : 0;

                // Class Rank for this subject
                const sortedBySubjectClass = [...classStudents].sort((a, b) => {
                  const subA = a.subjects.find((sk: any) => sk.subjectName === subjectName)?.net || 0;
                  const subB = b.subjects.find((sk: any) => sk.subjectName === subjectName)?.net || 0;
                  return subB - subA;
                });
                const classRankSubject = sortedBySubjectClass.findIndex(s => s.recordId === currentStudent.recordId) + 1;

                // Kurum/Genel Rank for this subject
                const sortedBySubjectKurum = [...sortedCalculatedResults].sort((a, b) => {
                  const subA = a.subjects.find((sk: any) => sk.subjectName === subjectName)?.net || 0;
                  const subB = b.subjects.find((sk: any) => sk.subjectName === subjectName)?.net || 0;
                  return subB - subA;
                });
                const kurumRankSubject = sortedBySubjectKurum.findIndex(s => s.recordId === currentStudent.recordId) + 1;
                const genelRankSubject = kurumRankSubject; // simulated overall rank matching school

                // Class average net
                let classSumNet = 0;
                let classCount = 0;
                classStudents.forEach((cs) => {
                  const subCS = cs.subjects.find((sk: any) => sk.subjectName === subjectName);
                  if (subCS) {
                    classSumNet += subCS.net;
                    classCount++;
                  }
                });
                const classAvgNet = classCount > 0 ? Number((classSumNet / classCount).toFixed(2)) : 0;
                const isBelowClassAvg = sh.net < classAvgNet;

                return {
                  subjectName,
                  correct: sh.correct,
                  wrong: sh.wrong,
                  empty: sh.empty,
                  net: sh.net,
                  totalQuestions: sh.totalQuestions,
                  successRate,
                  classRank: classRankSubject,
                  classMevcut: classStudents.length,
                  kurumRank: kurumRankSubject,
                  kurumMevcut: sortedCalculatedResults.length,
                  genelRank: genelRankSubject,
                  classAvgNet,
                  isBelowClassAvg,
                };
              });

              return (
                <div className="space-y-6 animate-in fade-in duration-300">
                  {/* Personal details cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    
                    {/* Left Card: Identity */}
                    <div className="bg-white border border-slate-150 p-6 rounded-3xl shadow-xs space-y-4 text-center">
                      <div className="relative group mx-auto w-24 h-24 mb-3">
                        {currentImg ? (
                          <img
                            src={currentImg}
                            alt={currentStudent.studentName}
                            className="w-24 h-24 rounded-full object-cover border-4 border-slate-100 shadow-sm"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-24 h-24 bg-orange-100/40 text-orange-700 rounded-full flex items-center justify-center text-3xl font-black border-4 border-slate-100 shadow-xs">
                            {currentStudent.studentName ? currentStudent.studentName[0].toUpperCase() : "A"}
                          </div>
                        )}
                        <label className="absolute bottom-0 right-0 bg-slate-800 hover:bg-slate-900 text-white p-1.5 rounded-full cursor-pointer shadow-md transition-colors border-2 border-white flex items-center justify-center" title="Fotoğraf Yükle">
                          <Camera className="w-3.5 h-3.5" />
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleUploadImage(currentStudent.studentNumber, file);
                              }
                            }}
                          />
                        </label>
                      </div>

                      {/* Hızlı Öğrenci Arama ve Seçim Modülü */}
                      <div className="relative pt-1 pb-1">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            placeholder="Sınıf düzeyinde hızlı ara..."
                            value={scorecardSearchQuery}
                            onChange={(e) => {
                              setScorecardSearchQuery(e.target.value);
                              setScorecardShowSuggestions(true);
                            }}
                            onFocus={() => setScorecardShowSuggestions(true)}
                            onBlur={() => {
                              // delay to allow click target to emit
                              setTimeout(() => setScorecardShowSuggestions(false), 220);
                            }}
                            className="w-full text-[11px] font-bold pl-8.5 pr-7 py-2 bg-slate-50 border border-slate-200 text-slate-850 placeholder-slate-400 focus:border-orange-500 focus:bg-white rounded-xl outline-none outline-hidden transition-all shadow-3xs"
                          />
                          {scorecardSearchQuery && (
                            <button
                              type="button"
                              onClick={() => setScorecardSearchQuery("")}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 font-bold text-xs"
                            >
                              ✕
                            </button>
                          )}
                        </div>

                        {/* Suggestions Dropdown */}
                        {scorecardShowSuggestions && (
                          <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-40 overflow-y-auto z-40 py-1 divide-y divide-slate-50">
                            {sortedCalculatedResults
                              .filter(std => {
                                const q = scorecardSearchQuery.trim().toLowerCase();
                                if (!q) return true;
                                return std.studentName.toLowerCase().includes(q) ||
                                       std.studentNumber.includes(q) ||
                                       std.classroom.toLowerCase().includes(q);
                              })
                              .map(std => (
                                <button
                                  type="button"
                                  key={std.recordId}
                                  onClick={() => {
                                    setSelectedStudent(std);
                                    setScorecardSearchQuery("");
                                    setScorecardShowSuggestions(false);
                                  }}
                                  className={`w-full text-left px-3 py-1.5 hover:bg-orange-50/55 transition-colors flex items-center justify-between text-[11px] ${
                                    std.recordId === currentStudent.recordId ? "bg-orange-50 font-black text-orange-950" : "font-extrabold text-slate-700"
                                  }`}
                                >
                                  <div className="flex flex-col">
                                    <span>{std.studentName}</span>
                                    <span className="text-[9px] text-slate-400 font-bold">No: {std.studentNumber} • Şube: {std.classroom}</span>
                                  </div>
                                  <span className="font-mono text-[9px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 font-bold">
                                    {std.totals.net} Net
                                  </span>
                                </button>
                              ))}
                          </div>
                        )}
                      </div>

                      <div className="space-y-0.5">
                        <h3 className="font-black text-slate-950 text-base leading-tight">{currentStudent.studentName}</h3>
                        <div className="flex items-center justify-center gap-2 mt-1 flex-wrap text-xs text-slate-500 font-bold">
                          <span>No: <strong className="font-mono text-slate-800">{currentStudent.studentNumber}</strong></span>
                          <span>•</span>
                          <span>Şube: <strong className="text-slate-800">{currentStudent.classroom}</strong></span>
                          <span>•</span>
                          <span>Kitapçık: <strong className="text-slate-850 font-black">{currentStudent.bookletType}</strong></span>
                        </div>
                      </div>

                      <div className="p-2.5 bg-slate-50 border rounded-2xl grid grid-cols-4 gap-1">
                        <div>
                          <span className="text-[9px] font-black text-green-700 block tracking-tight">DOĞRU</span>
                          <strong className="text-sm font-black text-slate-850 leading-none">{currentStudent.totals.correct}</strong>
                        </div>
                        <div>
                          <span className="text-[9px] font-black text-rose-700 block tracking-tight">YANLIŞ</span>
                          <strong className="text-sm font-black text-slate-850 leading-none">{currentStudent.totals.wrong}</strong>
                        </div>
                        <div>
                          <span className="text-[9px] font-black text-orange-700 block tracking-tight">NET</span>
                          <strong className="text-sm font-black text-slate-850 leading-none">{currentStudent.totals.net}</strong>
                        </div>
                        <div>
                          <span className="text-[9px] font-black text-indigo-700 block tracking-tight">BAŞARI</span>
                          <strong className="text-sm font-black text-slate-850 leading-none font-mono">%{overallSuccessRate}</strong>
                        </div>
                      </div>

                      {/* Dereceler */}
                      <div className="pt-3 border-t border-slate-100 space-y-2">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block text-left">Sınav Dereceleri</span>
                        <div className="grid grid-cols-3 gap-1.5">
                          <div className="bg-orange-50/40 hover:bg-orange-50 border border-orange-100 p-2 rounded-2xl flex flex-col justify-center items-center">
                            <span className="text-[9px] font-black text-orange-700 block uppercase text-center leading-none mb-1">Şube</span>
                            <strong className="text-base font-black text-slate-900 leading-none font-mono">#{classRank}</strong>
                            <span className="text-[8px] text-slate-400 font-bold block mt-1 text-center font-mono">/ {classMevcut}</span>
                          </div>
                          <div className="bg-indigo-50/40 hover:bg-indigo-50 border border-indigo-100 p-2 rounded-2xl flex flex-col justify-center items-center">
                            <span className="text-[9px] font-black text-indigo-700 block uppercase text-center leading-none mb-1">Kurum</span>
                            <strong className="text-base font-black text-slate-900 leading-none font-mono">#{institutionsRank}</strong>
                            <span className="text-[8px] text-slate-400 font-bold block mt-1 text-center font-mono">/ {institutionsMevcut}</span>
                          </div>
                          <div className="bg-emerald-50/40 hover:bg-emerald-50 border border-emerald-100 p-2 rounded-2xl flex flex-col justify-center items-center">
                            <span className="text-[9px] font-black text-emerald-700 block uppercase text-center leading-none mb-1">Genel</span>
                            <strong className="text-base font-black text-slate-900 leading-none font-mono">#{globalRank}</strong>
                            <span className="text-[8px] text-slate-400 font-bold block mt-1 text-center font-mono">/ {globalMevcut}</span>
                          </div>
                        </div>
                      </div>

                    </div>

                    {/* Center and Right Card: Detailed scorecard list & chart (Alt Test Dağılım Karnesi is removed) */}
                    <div className="bg-white border border-slate-150 p-6 rounded-3xl shadow-xs md:col-span-2 space-y-6">
                      <div className="space-y-1">
                        <h3 className="font-black text-slate-850 text-sm">Bireysel Ders Gelişim ve Başarı Raporu</h3>
                        <p className="text-slate-500 text-[11px] font-bold">Öğrencinin ders bazlı net karnesi, başarı oranları, şube ve okul sıralamaları</p>
                      </div>
                      
                      {/* Detailed Subject Stats Table */}
                      <div className="overflow-x-auto border border-slate-200/60 rounded-2xl">
                        <table className="w-full text-left border-collapse table-auto text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-450 tracking-wider">
                              <th className="px-3.5 py-3">Ders</th>
                              <th className="px-2.5 py-3 text-center">Başarı %</th>
                              <th className="px-2.5 py-3 text-center">D/Y/B</th>
                              <th className="px-2.5 py-3 text-center text-orange-700">Net</th>
                              <th className="px-2.5 py-3 text-center">Sınıf Sıra</th>
                              <th className="px-2.5 py-3 text-center">Kurum Sıra</th>
                              <th className="px-2.5 py-3 text-center">Genel Sıra</th>
                              <th className="px-3.5 py-3 text-right">Sınıf Ort. Kıyas</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
                            {studentSubjectsStats.map((item: any) => (
                              <tr key={item.subjectName} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-3.5 py-2.5 font-extrabold text-slate-850">{item.subjectName}</td>
                                <td className="px-2.5 py-2.5 text-center">
                                  <span className={`px-2 py-0.5 rounded-md font-extrabold text-[10px] ${
                                    item.successRate >= 70 ? "bg-green-100 text-green-800" :
                                    item.successRate >= 40 ? "bg-amber-100 text-amber-800" :
                                    "bg-rose-100 text-rose-800"
                                  }`}>
                                    %{item.successRate}
                                  </span>
                                </td>
                                <td className="px-2.5 py-2.5 text-center font-mono text-slate-500 text-[10px]">
                                  {item.correct} / {item.wrong} / {item.empty}
                                </td>
                                <td className="px-2.5 py-2.5 text-center font-black font-mono text-orange-700">{item.net}</td>
                                <td className="px-2.5 py-2.5 text-center font-mono text-[10px]">
                                  {item.classRank} / {item.classMevcut}
                                </td>
                                <td className="px-2.5 py-2.5 text-center font-mono text-[10px]">
                                  {item.kurumRank} / {item.kurumMevcut}
                                </td>
                                <td className="px-2.5 py-2.5 text-center font-mono text-[10px]">
                                  {item.genelRank} / {item.kurumMevcut}
                                </td>
                                <td className="px-3.5 py-2.5 text-right">
                                  {item.isBelowClassAvg ? (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-rose-55 text-rose-700 font-black text-[9px] uppercase tracking-wide border border-rose-200">
                                      ⚠️ Sınıf Ort. Altı ({item.classAvgNet})
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-green-55 text-green-700 font-black text-[9px] uppercase tracking-wide border border-green-200">
                                      ✓ Başarılı ({item.classAvgNet})
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Performance Bar Chart */}
                      <div className="bg-slate-50/70 border border-slate-150 p-4 rounded-2xl space-y-3.5">
                        <div className="space-y-0.5">
                          <h4 className="text-xs font-black text-slate-800">Ders Başarı Oranları (Başarı %)</h4>
                          <p className="text-[10px] text-slate-500 font-bold">Öğrencinin derslerdeki kazanım yüzdesi ve sınıf ortalama kıyaslaması</p>
                        </div>
                        <div className="h-48 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={studentSubjectsStats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                              <XAxis dataKey="subjectName" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold' }} stroke="#cbd5e1" />
                              <YAxis domain={[0, 100]} tickFormatter={(val) => `%${val}`} tick={{ fill: '#64748b', fontSize: 10, fontWeight: 'bold' }} stroke="#cbd5e1" />
                              <Tooltip
                                contentStyle={{ backgroundColor: '#1e293b', borderRadius: '12px', border: 'none' }}
                                labelStyle={{ color: '#fff', fontWeight: 'bold', fontSize: 11 }}
                                itemStyle={{ color: '#fb923c', fontSize: 11 }}
                                formatter={(value: any) => [`%${value}`, 'Başarı Oranı']}
                              />
                              <Bar dataKey="successRate" name="Başarı Oranı" fill="#ea580c" radius={[4, 4, 0, 0]} barSize={24}>
                                {studentSubjectsStats.map((entry: any, index: number) => (
                                  <Cell key={`cell-${index}`} fill={entry.isBelowClassAvg ? '#f43f5e' : '#10b981'} />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-[10px] font-black text-slate-500 justify-center border-t border-slate-200/50 pt-2.5">
                          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-[#10b981] rounded-full inline-block" /> Sınıf Ort. Üzeri (Başarılı)</span>
                          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-[#f43f5e] rounded-full inline-block" /> Sınıf Ortalamasından Aşağıda ⚠️</span>
                        </div>
                      </div>

                    </div>

                  </div>

                  {/* Question Grid Map */}
                  <div className="bg-white border border-slate-150 p-6 rounded-3xl shadow-xs space-y-5">
                    <div>
                      <h3 className="font-black text-slate-855 text-sm">Optik İşaretleme Yanıt Anahtarı Analizi</h3>
                      <p className="text-slate-500 text-[11px] font-bold">Her ders için öğrencinin cevaplarının soru soru başarı dağılımı (Cevaplar sade ve kompakt olarak 3 sütunda yerleştirilmiştir)</p>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {currentStudent.subjects.map((sh: any) => {
                        return (
                          <div key={sh.subjectName} className="space-y-3 p-4 bg-slate-50/55 rounded-2xl border border-slate-100 flex flex-col justify-between">
                            <div>
                              <div className="flex items-center justify-between border-b border-slate-200/50 pb-2 mb-3">
                                <span className="font-extrabold text-[11px] text-slate-800 uppercase tracking-wide">{sh.subjectName}</span>
                                <span className="text-[10px] font-black text-orange-850 bg-orange-100/50 px-2 rounded-full">{sh.totalQuestions} Soru</span>
                              </div>
                              
                              {/* Grid container with custom spacing */}
                              <div className="flex flex-wrap gap-1.5">
                                {sh.questions.map((q: any) => {
                                  return (
                                    <div
                                      key={q.qNum}
                                      className={`min-w-[36px] h-9 px-1 rounded-lg border flex flex-col items-center justify-center transition-all select-none shadow-3xs cursor-default ${
                                        q.isCorrect
                                          ? "bg-emerald-500 text-white border-emerald-600 hover:bg-emerald-600"
                                          : q.isEmpty
                                          ? "bg-slate-200 text-slate-600 border-slate-300 hover:bg-slate-300"
                                          : "bg-rose-500 text-white border-rose-600 hover:bg-rose-600"
                                      }`}
                                      title={`Soru ${q.qNum}\nKonu: ${q.topic || "Belirtilmemiş"}\nÖğrenci Cevabı: ${q.studentAns || "Boş"}\nDoğru Cevap: ${q.correctAns}`}
                                    >
                                      <span className="text-[8px] font-black block opacity-85 leading-none">{q.qNum}</span>
                                      <span className="text-[10px] font-black block leading-none mt-0.5">
                                        {q.isCorrect ? q.studentAns : `${q.studentAns || "-"}→${q.correctAns}`}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                </div>
              );
            })()
          ) : activeLetterTab === "C" ? (
            (() => {
              const currentStudent = selectedStudent || sortedCalculatedResults[0];
              if (!currentStudent) {
                return (
                  <div className="bg-white border border-slate-150 p-10 rounded-3xl text-center text-slate-550 font-black">
                    Birleşik karne için gösterilecek öğrenci bulunamadı. Lütfen bir öğrenci seçin veya arama yapın.
                  </div>
                );
              }

              const studentNo = currentStudent.studentNumber;

              // Show all evaluated exams entered in the system
              const studentExams = evaluatedExams;

              // Get actual evaluation records for this student in each selected multi-exam
              const selectedExamsData = studentExams.filter(e => selectedMultiExamIds.includes(e.id)).map(exam => {
                const results = evaluateStudentRecords(exam);
                const studentRecord = results.find((r: any) => r.studentNumber === studentNo);
                return {
                  exam,
                  studentRecord,
                  allRecords: results
                };
              }).filter(d => !!d.studentRecord);

              // Merge logic: combine subject performance
              const mergedSubjectsMap: { [subjectName: string]: {
                subjectName: string;
                correct: number;
                wrong: number;
                empty: number;
                net: number;
                totalQuestions: number;
              } } = {};

              // To calculate global rankings across the selected exams combined:
              // Step 1: Identify all students across selected exams
              const allUniqueStudentsMap: { [sNo: string]: {
                studentNumber: string;
                studentName: string;
                classroom: string;
                totals: { correct: number; wrong: number; empty: number; net: number };
                subjects: { [subjectName: string]: { correct: number; wrong: number; empty: number; net: number; totalQuestions: number } };
              } } = {};

              selectedExamsData.forEach(({ allRecords }) => {
                allRecords.forEach((record: any) => {
                  const sNo = record.studentNumber;
                  if (!allUniqueStudentsMap[sNo]) {
                    allUniqueStudentsMap[sNo] = {
                      studentNumber: sNo,
                      studentName: record.studentName,
                      classroom: record.classroom,
                      totals: { correct: 0, wrong: 0, empty: 0, net: 0 },
                      subjects: {}
                    };
                  }
                  const sObj = allUniqueStudentsMap[sNo];
                  sObj.totals.correct += record.totals.correct;
                  sObj.totals.wrong += record.totals.wrong;
                  sObj.totals.empty += record.totals.empty;
                  sObj.totals.net += record.totals.net;

                  record.subjects.forEach((subj: any) => {
                    const name = subj.subjectName;
                    if (!sObj.subjects[name]) {
                      sObj.subjects[name] = { correct: 0, wrong: 0, empty: 0, net: 0, totalQuestions: 0 };
                    }
                    const sSubj = sObj.subjects[name];
                    sSubj.correct += subj.correct;
                    sSubj.wrong += subj.wrong;
                    sSubj.empty += subj.empty;
                    sSubj.net += subj.net;
                    sSubj.totalQuestions += subj.totalQuestions;
                  });
                });
              });

              const combinedStudentsList = Object.values(allUniqueStudentsMap);

              // Subject merging for active student
              selectedExamsData.forEach(({ studentRecord }) => {
                studentRecord.subjects.forEach((subj: any) => {
                  const name = subj.subjectName;
                  if (!mergedSubjectsMap[name]) {
                    mergedSubjectsMap[name] = {
                      subjectName: name,
                      correct: 0,
                      wrong: 0,
                      empty: 0,
                      net: 0,
                      totalQuestions: 0
                    };
                  }
                  mergedSubjectsMap[name].correct += subj.correct;
                  mergedSubjectsMap[name].wrong += subj.wrong;
                  mergedSubjectsMap[name].empty += subj.empty;
                  mergedSubjectsMap[name].net += subj.net;
                  mergedSubjectsMap[name].totalQuestions += subj.totalQuestions;
                });
              });

              const mergedSubjects = Object.values(mergedSubjectsMap);

              // Overall student stats (aggregated)
              let totalCorrect = 0;
              let totalWrong = 0;
              let totalEmpty = 0;
              let totalQuestions = 0;
              selectedExamsData.forEach(({ studentRecord }) => {
                totalCorrect += studentRecord.totals.correct;
                totalWrong += studentRecord.totals.wrong;
                totalEmpty += studentRecord.totals.empty;
                studentRecord.subjects.forEach((s: any) => {
                  totalQuestions += s.totalQuestions;
                });
              });
              const totalNet = Number((totalCorrect - totalWrong * 0.25).toFixed(2));

              // Find current student overall merged rank
              const sortedOverall = [...combinedStudentsList].sort((a, b) => b.totals.net - a.totals.net);
              const overallRank = sortedOverall.findIndex(s => s.studentNumber === studentNo) + 1;
              const overallMevcut = sortedOverall.length;

              const classroomCombined = combinedStudentsList.filter(s => s.classroom === currentStudent.classroom);
              const sortedClassroom = [...classroomCombined].sort((a, b) => b.totals.net - a.totals.net);
              const classroomRank = sortedClassroom.findIndex(s => s.studentNumber === studentNo) + 1;
              const classroomMevcut = sortedClassroom.length;

              const mergedSubjectsWithStats = mergedSubjects.map((subj) => {
                const name = subj.subjectName;
                const successRate = subj.totalQuestions > 0 ? Number(((subj.correct / subj.totalQuestions) * 100).toFixed(1)) : 0;

                // Combined Classroom Rank for this subject
                const sSubjClass = [...combinedStudentsList]
                  .filter(s => s.classroom === currentStudent.classroom && s.subjects[name])
                  .sort((a, b) => (b.subjects[name]?.net || 0) - (a.subjects[name]?.net || 0));
                const classRankObj = sSubjClass.findIndex(s => s.studentNumber === studentNo) + 1;
                const classMevcutObj = sSubjClass.length;

                // Combined Inside-School Rank for this subject
                const sSubjKurum = [...combinedStudentsList]
                  .filter(s => s.subjects[name])
                  .sort((a, b) => (b.subjects[name]?.net || 0) - (a.subjects[name]?.net || 0));
                const kurumRankObj = sSubjKurum.findIndex(s => s.studentNumber === studentNo) + 1;
                const kurumMevcutObj = sSubjKurum.length;

                return {
                  ...subj,
                  successRate,
                  classRank: classRankObj,
                  classMevcut: classMevcutObj,
                  kurumRank: kurumRankObj,
                  kurumMevcut: kurumMevcutObj
                };
              });

              return (
                <div className="space-y-6 animate-in fade-in duration-300">

                  {/* Panel: Multi Exam Selection Board */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="bg-white border border-slate-150 rounded-3xl p-5 shadow-xs space-y-4 lg:col-span-1">
                      <div>
                        <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                          <span className="w-2.5 h-2.5 bg-orange-600 rounded-full animate-pulse"></span>
                          Sınav Seçim Panosu
                        </h3>
                        <p className="text-[10px] text-slate-400 font-bold mt-1">
                          Karnesini birleştirmek istediğiniz sınavları işaretleyin.
                        </p>
                      </div>

                      <div className="flex items-center justify-between px-1">
                        <button
                          type="button"
                          onClick={() => {
                            const allIds = studentExams.map(e => e.id);
                            if (selectedMultiExamIds.length === studentExams.length && studentExams.length > 0) {
                              setSelectedMultiExamIds([]);
                            } else {
                              setSelectedMultiExamIds(allIds);
                            }
                          }}
                          className="text-[10px] font-black uppercase text-orange-600 hover:text-orange-700 transition-colors cursor-pointer flex items-center gap-1.5"
                        >
                          <div className={`w-3 h-3 border rounded flex items-center justify-center transition-all ${
                            selectedMultiExamIds.length === studentExams.length && studentExams.length > 0
                              ? "bg-orange-600 border-orange-600"
                              : "border-slate-300 bg-white"
                          }`}>
                            {selectedMultiExamIds.length === studentExams.length && studentExams.length > 0 && (
                              <svg className="w-2 h-2 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </div>
                          {selectedMultiExamIds.length === studentExams.length && studentExams.length > 0 ? "Seçimi Temizle" : "Tümünü Seç"}
                        </button>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">
                          {selectedMultiExamIds.length} / {studentExams.length} Sınav
                        </span>
                      </div>

                      <div className="space-y-2 max-h-72 overflow-y-auto pr-1 select-none">
                        {studentExams.map((ex) => {
                          const isChecked = selectedMultiExamIds.includes(ex.id);
                          return (
                            <label
                              key={ex.id}
                              className={`flex items-start gap-3 p-3 border rounded-2xl cursor-pointer transition-all ${
                                isChecked
                                  ? "bg-orange-50/50 border-orange-500/40 text-orange-950"
                                  : "bg-slate-50/50 border-slate-200/60 text-slate-600 hover:bg-slate-50"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {
                                  if (isChecked) {
                                    setSelectedMultiExamIds(prev => prev.filter(id => id !== ex.id));
                                  } else {
                                    setSelectedMultiExamIds(prev => [...prev, ex.id]);
                                  }
                                }}
                                className="mt-0.5 rounded border-slate-350 text-orange-600 focus:ring-orange-500 w-3.5 h-3.5 cursor-pointer accent-orange-700"
                              />
                              <div className="flex flex-col">
                                <span className="text-xs font-black leading-tight line-clamp-2">
                                  {ex.examName}
                                </span>
                                <span className="text-[9px] text-slate-400 font-bold mt-0.5 uppercase">
                                  {ex.publisherName}
                                </span>
                              </div>
                            </label>
                          );
                        })}
                        {studentExams.length === 0 && (
                          <div className="text-center py-8 text-xs font-bold text-slate-400">
                            Öğrencinin girdiği sınav kaydı bulunamadı.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Merged Subject Report Sheet */}
                    <div className="bg-white border border-slate-150 rounded-3xl p-5 shadow-xs lg:col-span-2 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">
                            Birleştirilmiş Ders Başarı Raporu
                          </h3>
                          <p className="text-[10px] text-slate-400 font-bold mt-1">
                            Seçili sınavlara ait ortak derslerin toplu sonuçları.
                          </p>
                        </div>
                        {selectedExamsData.length > 0 && (
                          <div className="bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                            <span className="text-[10px] font-black text-slate-600 uppercase">
                              Birleştirilen Sınav: {selectedExamsData.length}
                            </span>
                          </div>
                        )}
                      </div>

                      {selectedMultiExamIds.length === 0 ? (
                        <div className="flex flex-col items-center justify-center p-12 lg:p-20 text-center space-y-3">
                          <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center text-amber-600 font-black text-lg">!</div>
                          <p className="text-xs font-black text-slate-600">Lütfen panodan en az bir sınav seçin.</p>
                          <p className="text-[10px] font-bold text-slate-400">Verileri birleştirebilmek için sol taraftaki panelden seçim yapmalısınız.</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-slate-100 rounded-2xl">
                          <table className="w-full text-left border-collapse table-auto text-xs">
                            <thead>
                              <tr className="bg-slate-50/75 border-b border-slate-150">
                                <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-450 tracking-wider">Ders Adı</th>
                                <th className="px-3 py-3 text-[10px] font-black uppercase text-slate-450 tracking-wider text-center">Toplam Soru</th>
                                <th className="px-3 py-3 text-[10px] font-black uppercase text-green-750 tracking-wider text-center">Doğru</th>
                                <th className="px-3 py-3 text-[10px] font-black uppercase text-rose-750 tracking-wider text-center">Yanlış</th>
                                <th className="px-3 py-3 text-[10px] font-black uppercase text-slate-550 tracking-wider text-center">Boş</th>
                                <th className="px-3 py-3 text-[10px] font-black uppercase text-orange-750 tracking-wider text-center">Net</th>
                                <th className="px-3 py-3 text-[10px] font-black uppercase text-slate-450 tracking-wider text-center">Şube Sırası</th>
                                <th className="px-3 py-3 text-[10px] font-black uppercase text-slate-450 tracking-wider text-center">Kurum/Genel Sırası</th>
                                <th className="px-4 py-3 text-[10px] font-black uppercase text-slate-450 tracking-wider text-right">Başarı%</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                              {mergedSubjectsWithStats.map((subj, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                  <td className="px-4 py-3 font-extrabold text-slate-900">{subj.subjectName}</td>
                                  <td className="px-3 py-3 text-center font-mono text-slate-500 font-black">{subj.totalQuestions}</td>
                                  <td className="px-3 py-3 text-center text-green-700 font-black font-mono">{subj.correct}</td>
                                  <td className="px-3 py-3 text-center text-rose-600 font-black font-mono">{subj.wrong}</td>
                                  <td className="px-3 py-3 text-center text-slate-450 font-black font-mono">{subj.empty}</td>
                                  <td className="px-3 py-3 text-center text-orange-700 font-black font-mono">{Number(subj.net.toFixed(2))}</td>
                                  <td className="px-3 py-3 text-center text-slate-600 font-mono text-[11px]">
                                    {subj.classRank} / {subj.classMevcut}
                                  </td>
                                  <td className="px-3 py-3 text-center text-slate-600 font-mono text-[11px]">
                                    {subj.kurumRank} / {subj.kurumMevcut}
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    <span className={`px-2 py-1 rounded-lg text-[10px] font-black font-mono ${
                                      subj.successRate >= 70
                                        ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                        : subj.successRate >= 40
                                        ? "bg-amber-50 text-amber-700 border border-amber-100"
                                        : "bg-rose-50 text-rose-700 border border-rose-100"
                                    }`}>
                                      {subj.successRate}%
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()
          ) : activeLetterTab === "D" ? (
            <StudentTTSAnalysisView 
              selectedStudent={selectedStudent || sortedCalculatedResults[0]}
              sortedCalculatedResults={sortedCalculatedResults}
              activeExam={activeExam}
            />
          ) : activeLetterTab === "E" ? (
            <BulkStudentTTSAnalysisView 
              sortedCalculatedResults={sortedCalculatedResults}
              activeExam={activeExam}
            />
          ) : null}

        </div>
      )}

      {/* TAB C: DERS/KONU BAZLI DETAYLI ANALİZLER */}
      {activeTab === "ders" && calculatedResults.length > 0 && (
        <div className="space-y-6">
          
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            
            {/* Left selector: subjects available in exam */}
            <div className="bg-white border border-slate-150 p-5 rounded-3xl shadow-xs space-y-3 lg:col-span-1">
              <div>
                <h3 className="font-black text-slate-800 text-sm">Sınav Dersleri</h3>
                <p className="text-[10px] text-slate-500 font-bold">Analiz raporunu görmek istediğiniz dersi seçin</p>
              </div>
              <div className="flex flex-col gap-1.5 max-h-[400px] overflow-y-auto pr-1">
                {subjectAverageData.map((subD) => {
                  const isSelected = subD.name === selectedSubject;
                  return (
                    <button
                      key={subD.name}
                      onClick={() => setSelectedSubject(subD.name)}
                      className={`w-full text-left p-2.5 rounded-xl font-extrabold text-xs transition-colors cursor-pointer border flex items-center justify-between ${
                        isSelected
                          ? "bg-orange-850 hover:bg-orange-900 text-white border-orange-700"
                          : "bg-slate-50/40 hover:bg-slate-100 border-slate-200/60 text-slate-700"
                      }`}
                    >
                      <span>{subD.name}</span>
                      <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-black ${
                        isSelected ? "bg-orange-800 text-orange-100" : "bg-slate-200/70 text-slate-600"
                      }`}>
                        {subD.OrtalamaNet} Net
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right details panel for the selected subject */}
            <div className="bg-white border border-slate-150 p-6 rounded-3xl shadow-xs lg:col-span-3 space-y-6">
              
              {selectedSubject ? (
                <>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b gap-3">
                    <div>
                      <h3 className="font-black text-slate-800 text-base">{selectedSubject} Test Analiz Detayları</h3>
                      <p className="text-[11px] text-slate-500 font-medium">Soru bazında doğru cevaplama oranları ve kazanım seviyeleri</p>
                    </div>
                    {/* Selected subject statistics summary */}
                    {(() => {
                      const matchSubData = subjectAverageData.find(s => s.name === selectedSubject);
                      if (!matchSubData) return null;
                      return (
                        <div className="bg-orange-50/50 border border-orange-100 p-2.5 rounded-xl flex items-center gap-4 shrink-0">
                          <div className="text-center font-bold">
                            <span className="text-[8px] font-black text-slate-450 block uppercase">Ders Net Ort:</span>
                            <strong className="text-sm font-black text-slate-850 leading-none">{matchSubData.OrtalamaNet}</strong>
                          </div>
                          <div className="text-center font-bold border-l pl-4">
                            <span className="text-[8px] font-black text-slate-450 block uppercase">Ort Doğru:</span>
                            <strong className="text-sm font-black text-slate-850 leading-none text-green-700">{matchSubData.Doğru}</strong>
                          </div>
                          <div className="text-center font-bold border-l pl-4">
                            <span className="text-[8px] font-black text-slate-450 block uppercase">Ort Yanlış:</span>
                            <strong className="text-sm font-black text-slate-850 leading-none text-rose-700">{matchSubData.Yanlış}</strong>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Warning banner for low achievements */}
                  {(() => {
                    const lowAccuracyQuestions = questionAnalysisData.filter(q => q.BaşarıYüzdesi < 50);
                    if (lowAccuracyQuestions.length === 0) return null;
                    return (
                      <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-2xl flex items-start gap-2 text-xs text-amber-900 leading-tight">
                        <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                        <div>
                          <strong>Dikkat, Başarı Düzeyi Düşük Konular Bulundu!</strong>
                          <p className="text-amber-800 font-semibold text-[11px] mt-1">
                            Öğrencilerin %50'den daha az doğru yanıtladığı <strong className="text-amber-900">{lowAccuracyQuestions.length} soru</strong> bulunuyor. Özellikle bu soruların kapsadığı konuların sınıf bünyesinde tekrar edilmesi tavsiye edilir:
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {Array.from(new Set(lowAccuracyQuestions.map(q => q.topic))).slice(0, 4).map((topic, i) => (
                              <span key={i} className="bg-amber-100 font-black text-[9px] text-amber-800 px-2 py-0.5 rounded-md">
                                🔔 {topic}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Content conditional on activeLetterTab */}
                  {activeLetterTab === "D" ? (
                    <LessonTTSAnalysisView 
                      selectedSubject={selectedSubject}
                      questionAnalysisData={questionAnalysisData}
                      subjectAverageData={subjectAverageData}
                    />
                  ) : (
                    <div className="space-y-3">
                      <span className="text-[10px] font-black uppercase text-slate-450 tracking-wider block">Soru Bazlı Başarı Analizi</span>
                      
                      <div className="overflow-x-auto border rounded-xl">
                        <table className="w-full text-left border-collapse table-auto text-xs">
                          <thead className="bg-slate-50 border-b">
                            <tr>
                              <th className="px-4 py-2 text-[10px] font-black uppercase tracking-wider text-slate-400 text-center">Soru No</th>
                              <th className="px-4 py-2 text-[10px] font-black uppercase tracking-wider text-slate-400">Ana Konu Grubu</th>
                              <th className="px-4 py-2 text-[10px] font-black uppercase tracking-wider text-slate-400">Detaylı Kazanım</th>
                              <th className="px-4 py-2 text-[10px] font-black uppercase tracking-wider text-slate-400 text-center">Doğru</th>
                              <th className="px-4 py-2 text-[10px] font-black uppercase tracking-wider text-slate-400 text-center">Yanlış / Boş</th>
                              <th className="px-4 py-2 text-[10px] font-black uppercase tracking-wider text-slate-400 text-right">Başarı Oranı</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-semibold text-slate-600">
                            {questionAnalysisData.map((data) => {
                              const isCritLow = data.BaşarıYüzdesi < 50;
                              return (
                                <tr key={data.qNum} className={`hover:bg-slate-50/50 transition-colors ${
                                  isCritLow ? "bg-amber-50/30 hover:bg-amber-50/50" : ""
                                }`}>
                                  <td className="px-4 py-2.5 text-center font-black">Soru #{data.qNum}</td>
                                  <td className="px-4 py-2.5 text-slate-800 font-extrabold">{data.topic || "Paragraf Yorumlama"}</td>
                                  <td className="px-4 py-2.5 text-[11px] text-slate-500 leading-snug max-w-xs truncate" title={data.outcome}>{data.outcome || "Detay belirtilmemiş."}</td>
                                  <td className="px-4 py-2.5 text-center text-green-700 font-black">{data.Doğru} Öğr.</td>
                                  <td className="px-4 py-2.5 text-center text-rose-600">{data.Yanlış + data.Boş} Öğr.</td>
                                  <td className="px-4 py-2.5 text-right font-black">
                                    <div className="flex items-center justify-end gap-2">
                                      <span className={isCritLow ? "text-amber-800" : "text-green-700 font-black"}>
                                        %{data.BaşarıYüzdesi}
                                      </span>
                                      {/* Small bar */}
                                      <div className="w-16 bg-slate-100 h-2 rounded-full overflow-hidden shrink-0 hidden sm:block">
                                        <div className={`h-full ${
                                          isCritLow ? "bg-amber-500" : "bg-green-600"
                                        }`} style={{ width: `${data.BaşarıYüzdesi}%` }} />
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center font-black text-slate-400 py-10">
                  Lütfen sol listeden veri raporu aranacak dersi seçin.
                </div>
              )}

            </div>

          </div>

        </div>
      )}

      {/* FOOTER ACTION SUMMARY */}
      <div className="text-center text-[11px] font-bold text-slate-400 pt-5 border-t border-slate-100">
        Okul Yönetim Sınav Optik Analiz Paneli • Evaluated and Synced via Local Persistence
      </div>

      {/* Sıralı Listeler Modal */}
      {showRankedListsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity animate-fade-in" 
            onClick={() => !pdfLoading && setShowRankedListsModal(false)}
          />

          {/* Modal Content */}
          <div className="bg-white rounded-3xl shadow-xl border border-slate-100 max-w-xl w-full max-h-[90vh] overflow-y-auto relative z-10 p-6 md:p-8 space-y-6 animate-in fade-in zoom-in-95 duration-250">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div className="space-y-1 pr-4">
                <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                  <Printer className="w-5 h-5 text-orange-600" />
                  Sıralı Liste Döküm Merkezi
                </h3>
                <p className="text-xs text-slate-500 font-bold leading-normal">
                  Sınav: <span className="text-orange-850 font-black">{activeExam?.publisherName ? `${activeExam.publisherName} - ` : ""}{activeExam?.examName}</span>
                </p>
              </div>
              <button
                disabled={pdfLoading}
                onClick={() => setShowRankedListsModal(false)}
                className="p-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* If currently compiling PDF */}
            {pdfLoading ? (
              <div className="py-12 flex flex-col items-center justify-center text-center space-y-4 animate-pulse">
                <Loader2 className="w-12 h-12 text-orange-650 animate-spin" />
                <div className="space-y-1.5 px-6">
                  <h4 className="font-extrabold text-slate-800 text-sm">Sıralı Liste PDF Dosyası Hazırlanıyor</h4>
                  <p className="text-xs text-slate-500 font-bold max-w-sm">
                    {pdfGeneratingOption} hazırlanıyor ve özel Türkçe yazı tipleri indiriliyor. Lütfen sayfayı kapatmayınız...
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Genel Kurum Raporları</span>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  
                  {/* Option 1: Kurum Genel Sıralı Liste */}
                  <button
                    onClick={() => handleGeneratePDF("KURUM_GENEL")}
                    className="p-4 rounded-2xl border border-slate-200/80 hover:border-orange-200 bg-slate-50/50 hover:bg-orange-50/20 text-left transition-all hover:scale-[1.01] flex flex-col justify-between h-32 group cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-black group-hover:scale-110 transition-transform">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-800">Kurum Genel Sıralı Liste</h4>
                      <p className="text-[10px] text-slate-500 font-bold mt-0.5 leading-snug">Kurumdaki tüm öğrencileri genel net sıralamasına göre listeler.</p>
                    </div>
                  </button>

                  {/* Option 2: Kurum Sıralı Liste */}
                  <button
                    onClick={() => handleGeneratePDF("KURUM_SIRALI")}
                    className="p-4 rounded-2xl border border-slate-200/80 hover:border-slate-300 bg-slate-50/50 hover:bg-slate-100/30 text-left transition-all hover:scale-[1.01] flex flex-col justify-between h-32 group cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-200/80 text-slate-700 flex items-center justify-center font-black group-hover:scale-110 transition-transform">
                      <FileDown className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-800">Kurum Sıralı Liste</h4>
                      <p className="text-[10px] text-slate-500 font-bold mt-0.5 leading-snug">Öğrencilerin sınıf içi sıralarını ve kurum içi genel sıralarını yan yana dökümler.</p>
                    </div>
                  </button>

                  {/* Option 3: Tüm Sınıflar Sıralı Liste */}
                  <button
                    onClick={() => handleGeneratePDF("TUM_SINIFLAR_AYRI_KAGIT")}
                    className="p-4 rounded-2xl border border-rose-150 hover:border-rose-300 bg-rose-50/10 hover:bg-rose-50/30 text-left transition-all hover:scale-[1.01] flex flex-col justify-between h-36 group cursor-pointer sm:col-span-2"
                  >
                    <span className="self-end px-2 py-0.5 rounded-full bg-rose-100 text-[8px] font-black text-rose-800 uppercase tracking-wider">Ayrı Sayfalar</span>
                    <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center font-black group-hover:scale-110 transition-transform -mt-4">
                      <Printer className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-800">Tüm Sınıflar Sıralı Liste</h4>
                      <p className="text-[10px] text-slate-500 font-bold mt-0.5 leading-snug">Kurumdaki her bir sınıfın sıralı listesini, yazıcı dostu olacak şekilde ayrı birer sayfa (kağıt) halinde tek bir PDF dosyasında birleştirir.</p>
                    </div>
                  </button>

                </div>

                <div className="border-t border-slate-100 pt-4 space-y-3">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Şubelere Göre Bireysel Listeler</span>
                  
                  {(() => {
                    const distinctClasses = Array.from(new Set(sortedCalculatedResults.map(r => r.classroom || "Sınıfsız"))).filter(Boolean).sort((a, b) => a.localeCompare(b, "tr", { numeric: true, sensitivity: "base" }));
                    if (distinctClasses.length === 0) {
                      return <p className="text-[11px] text-slate-500 font-medium italic">Sınav kapsamında şube/sınıf bilgisi bulunmamaktadır.</p>;
                    }
                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {distinctClasses.map((clsName) => (
                          <button
                            key={clsName}
                            onClick={() => handleGeneratePDF("TEK_SINIF", clsName)}
                            className="p-2.5 rounded-xl border border-slate-150 bg-slate-50/40 hover:bg-slate-100 text-slate-700 hover:text-slate-900 text-xs font-black text-center cursor-pointer transition-colors hover:border-slate-300 flex items-center justify-center gap-1.5"
                          >
                            <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            {clsName} Listesi
                          </button>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                <div className="bg-slate-50 border p-3 rounded-2xl text-[10px] text-slate-500 leading-normal font-bold">
                  ℹ️ <strong>Doğru Kodlama İpucu:</strong> Tüm PDF dosyalarımız ve listelerimiz <strong>Roboto</strong> yazı tipiyle Türkçe karakter (ş, ı, ğ, ç, ö, ü) duyarlı olarak yüksek kaliteli yazıcı döküm standardında (A4) otomatik olarak derlenmektedir.
                </div>

              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}

// ==========================================
// AI Text-To-Speech (TTS) Modules
// ==========================================

export const generateStudentSpeechText = (student: any, allStudents: any[]) => {
  if (!student) return "";
  const name = student.studentName || "Değerli Öğrencimiz";
  const num = student.studentNumber ? `${student.studentNumber} numaralı` : "";
  const cls = student.classroom ? `${student.classroom} sınıfı öğrencisi` : "öğrencimiz";
  
  const correct = student.totals?.correct ?? 0;
  const wrong = student.totals?.wrong ?? 0;
  const empty = student.totals?.empty ?? 0;
  const net = student.totals?.net ?? 0;
  
  // Calculate overall exam success percentage
  const totalQuestionsInExam = (student.subjects || []).reduce((sum: number, sh: any) => sum + sh.totalQuestions, 0);
  const overallSuccessRate = totalQuestionsInExam > 0 ? Number(((correct / totalQuestionsInExam) * 100).toFixed(1)) : 0;

  // Calculate rankings for the active student overall
  const classStudents = allStudents ? allStudents.filter(s => s.classroom === student.classroom) : [student];
  const classRank = classStudents.findIndex(s => s.recordId === student.recordId) + 1;
  const classMevcut = classStudents.length;

  const globalRank = allStudents ? allStudents.findIndex(s => s.recordId === student.recordId) + 1 : 1;
  const globalMevcut = allStudents ? allStudents.length : 1;

  let text = `Merhaba ${name}. `;
  if (num) {
    text += `${num} numaralı `;
  }
  text += `${cls} olarak katıldığın deneme sınavı sonuçların detaylı olarak analiz edildi. `;
  text += `Sınav genelinde, toplam ${totalQuestionsInExam} sorudan ${correct} doğru, ${wrong} yanlış ve ${empty} boş bırakarak ${net.toFixed(2)} net elde ettin. Sınav genelindeki başarı yüzden %${overallSuccessRate.toFixed(1)} olarak gerçekleşti. `;
  text += `Bu sonuçla, sınıfındaki ${classMevcut} öğrenci arasından ${classRank || "1"}. sırada; okul genelinde ise ${globalMevcut} öğrenci arasından ${globalRank || "1"}. sırada yer almaktasın.\n\n`;
  
  const subjects = student.subjects || [];
  if (subjects.length > 0) {
    text += `Her bir ders bazındaki detaylı başarı, net ve sıralama analizlerin şu şekildedir:\n\n`;
    
    subjects.forEach((sh: any) => {
      const subjectName = sh.subjectName;
      const successRate = sh.totalQuestions > 0 ? Number(((sh.correct / sh.totalQuestions) * 100).toFixed(1)) : 0;
      const sNet = sh.net || 0;
      
      // Class Rank for this subject
      const sortedBySubjectClass = [...classStudents].sort((a, b) => {
        const subA = a.subjects?.find((sk: any) => sk.subjectName === subjectName)?.net || 0;
        const subB = b.subjects?.find((sk: any) => sk.subjectName === subjectName)?.net || 0;
        return subB - subA;
      });
      const classRankSubject = sortedBySubjectClass.findIndex(s => s.recordId === student.recordId) + 1;
      const classMevcutSubject = sortedBySubjectClass.length;

      // Kurum Rank for this subject
      const sortedBySubjectKurum = allStudents ? [...allStudents].sort((a, b) => {
        const subA = a.subjects?.find((sk: any) => sk.subjectName === subjectName)?.net || 0;
        const subB = b.subjects?.find((sk: any) => sk.subjectName === subjectName)?.net || 0;
        return subB - subA;
      }) : [student];
      const kurumRankSubject = sortedBySubjectKurum.findIndex(s => s.recordId === student.recordId) + 1;
      const kurumMevcutSubject = sortedBySubjectKurum.length;

      // Class average net
      let classSumNet = 0;
      let classCount = 0;
      classStudents.forEach((cs) => {
        const subCS = cs.subjects?.find((sk: any) => sk.subjectName === subjectName);
        if (subCS) {
          classSumNet += subCS.net;
          classCount++;
        }
      });
      const classAvgNet = classCount > 0 ? Number((classSumNet / classCount).toFixed(2)) : 0;
      const statusText = sNet > classAvgNet ? "sınıf ortalamasının üzerinde" : sNet < classAvgNet ? "sınıf ortalamasının altında" : "sınıf ortalamasıyla aynı seviyede";

      text += `👉 ${subjectName} dersinde:\n`;
      text += `• Soru Dağılımı: ${sh.correct} doğru, ${sh.wrong} yanlış, ${sh.empty} boş\n`;
      text += `• Net ve Başarı: ${sNet.toFixed(2)} net ile %${successRate.toFixed(1)} başarı oranı\n`;
      text += `• Sınıf Derecesi: ${classMevcutSubject} öğrenci arasından ${classRankSubject || "1"}. sırada (${statusText})\n`;
      text += `• Okul Derecesi: ${kurumMevcutSubject} öğrenci arasından ${kurumRankSubject || "1"}. sırada\n\n`;
    });
  }
  
  text += `Analizler doğrultusunda eksik kaldığın konu kazanımlarına yoğunlaşarak ve düzenli tekrarlar yaparak başarılarını daha da ileriye taşıyacağına inanıyorum. Çalışmalarında üstün başarılar dilerim!`;
  return text;
};

export const generateLessonSpeechText = (subjectName: string, questions: any[], averages: any[]) => {
  if (!subjectName) return "";
  const avgData = averages.find(s => s.name === subjectName);
  const netAvg = avgData ? avgData.OrtalamaNet : 0;
  const correctAvg = avgData ? avgData.Doğru : 0;
  const wrongAvg = avgData ? avgData.Yanlış : 0;
  
  let text = `${subjectName} dersi ve sınav analiz dökümüne hoş geldiniz. `;
  text += `Yapılan genel değerlendirmeye göre, sınav kapsamında ${subjectName} testi genel ortalaması tam olarak ${netAvg} net, `;
  text += `ortalama doğru sayısı ${correctAvg} ve ortalama yanlış sayısı ${wrongAvg} olarak hesaplanmıştır. `;
  
  // Find hardest and easiest question/topic
  if (questions && questions.length > 0) {
    const sortedQuestions = [...questions].sort((a: any, b: any) => b.BaşarıYüzdesi - a.BaşarıYüzdesi);
    const easiestQ = sortedQuestions[0];
    const hardestQ = sortedQuestions[sortedQuestions.length - 1];
    
    if (easiestQ) {
      text += `Öğrencilerin en çok doğru yaptığı ve en yüksek başarı oranı gösterdiği konu, yüzde ${easiestQ.BaşarıYüzdesi.toFixed(0)} başarı ile "${easiestQ.topic}" konusudur. `;
    }
    if (hardestQ && hardestQ.BaşarıYüzdesi < 50) {
      text += `Buna karşın, sınıf genelinde en çok zorlanılan ve pekiştirilmesi gereken konu ise yüzde ${hardestQ.BaşarıYüzdesi.toFixed(0)} başarı oranıyla "${hardestQ.topic}" olmuştur. `;
      text += `Özellikle bu kazanıma yönelik konu tekrarları ve soru çözüm seansları yapılması sınıf başarısını ciddi oranda artıracaktır. `;
    }
  }
  
  text += `Analiz raporunu dinlediğiniz için teşekkürler. Verimli dersler dilerim!`;
  return text;
};

interface StudentTTSAnalysisViewProps {
  selectedStudent: any;
  sortedCalculatedResults: any[];
  activeExam?: any;
}

  export function StudentTTSAnalysisView({ selectedStudent, sortedCalculatedResults, activeExam }: StudentTTSAnalysisViewProps) {
    const [text, setText] = useState("");
    const [voice, setVoice] = useState("Kore");
    const [loading, setLoading] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [copySuccess, setCopySuccess] = useState(false);
    const [whatsappConfig, setWhatsappConfig] = useState<any>(null);

    useEffect(() => {
      localforage.getItem("whatsappConfig").then((saved: any) => {
        if (saved) {
          setWhatsappConfig({
            apiUrl: saved.apiUrl || "https://api.mhatsapp.com/api/v3/message/send/",
            apiKey: saved.apiKey || "b8c3e4f6-1234-4abc-9def-0123456789ab",
            senderPhone: saved.senderPhone || "",
            messageTemplate: saved.messageTemplate || "Merhaba, *{ogrenci_adi}* için hazırlanan *{sinav_adi}* sesli yapay zeka deneme sınavı analiz dökümünü aşağıdaki bağlantıdan dinleyebilirsiniz:\n\n🎧 {link}"
          });
        } else {
          setWhatsappConfig({
            apiUrl: "https://api.mhatsapp.com/api/v3/message/send/",
            apiKey: "b8c3e4f6-1234-4abc-9def-0123456789ab",
            senderPhone: "",
            messageTemplate: "Merhaba, *{ogrenci_adi}* için hazırlanan *{sinav_adi}* sesli yapay zeka deneme sınavı analiz dökümünü aşağıdaki bağlantıdan dinleyebilirsiniz:\n\n🎧 {link}"
          });
        }
      });
    }, []);

    const formatWhatsappMessage = (student: any, shareUrl: string) => {
      const template = whatsappConfig?.messageTemplate;
      if (!template) {
        return `Merhaba, *${student.studentName || "Değerli Öğrencimiz"}* için hazırlanan sesli yapay zeka deneme sınavı analiz dökümünü aşağıdaki bağlantıdan dinleyebilirsiniz:\n\n🎧 ${shareUrl}`;
      }

      const studentName = student.studentName || "Değerli Öğrencimiz";
      const studentNo = student.studentNumber || "-";
      const classroom = student.classroom || "Sınıfsız";
      const examName = activeExam?.examName || activeExam?.name || "Deneme Sınavı";

      const totalNet = student.totals?.net !== undefined ? student.totals.net : 0;
      const correct = student.totals?.correct !== undefined ? student.totals.correct : 0;
      const wrong = student.totals?.wrong !== undefined ? student.totals.wrong : 0;
      const empty = student.totals?.empty !== undefined ? student.totals.empty : 0;

      const rank = sortedCalculatedResults.findIndex(s => s.recordId === student.recordId) + 1;
      const totalCount = sortedCalculatedResults.length;

      const classStudents = sortedCalculatedResults.filter(s => s.classroom === student.classroom);
      const classRank = classStudents.findIndex(s => s.recordId === student.recordId) + 1;
      const classCount = classStudents.length;

      return template
        .replace(/{ogrenci_adi}/g, String(studentName))
        .replace(/{ogrenci_no}/g, String(studentNo))
        .replace(/{sinif}/g, String(classroom))
        .replace(/{sinav_adi}/g, String(examName))
        .replace(/{toplam_net}/g, typeof totalNet === "number" ? totalNet.toFixed(2) : String(totalNet))
        .replace(/{dogru}/g, String(correct))
        .replace(/{yanlis}/g, String(wrong))
        .replace(/{bos}/g, String(empty))
        .replace(/{kurum_derece}/g, String(rank))
        .replace(/{kurum_katilim}/g, String(totalCount))
        .replace(/{sinif_derece}/g, String(classRank))
        .replace(/{sinif_katilim}/g, String(classCount))
        .replace(/{link}/g, String(shareUrl));
    };

    const getShareUrl = () => {
      const base = window.location.origin.replace("ais-dev-", "ais-pre-");
      return `${base}/api/tts/stream?voice=${encodeURIComponent(voice)}&text=${encodeURIComponent(text)}`;
    };

    const handleCopyLink = async () => {
      try {
        const shareUrl = getShareUrl();
        await navigator.clipboard.writeText(shareUrl);
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
      } catch (err) {
        console.error(err);
        setError("Bağlantı kopyalanamadı.");
      }
    };

    const handleShareWhatsApp = async () => {
      try {
        const config = whatsappConfig;
        if (!config || !config.apiKey) {
          throw new Error("WhatsApp API ayarları (API Anahtarı) yapılandırılmamış. Lütfen sol menüden 'WhatsApp Entegrasyonu' ayarlarını tamamlayın.");
        }
  
        const phone = selectedStudent?.parentPhone || selectedStudent?.studentPhone || "";
        const cleanPh = cleanPhone(phone);
        
        if (!cleanPh) {
          throw new Error("Öğrencinin/Velinin geçerli bir telefon numarası bulunamadı.");
        }
  
        const shareUrl = getShareUrl();
        const message = formatWhatsappMessage(selectedStudent, shareUrl);
  
        const res = await fetch("/api/whatsapp/send-direct", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            apiUrl: config.apiUrl,
            apiKey: config.apiKey,
            phone: cleanPh,
            message: message
          })
        });
  
        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || "API üzerinden gönderilirken hata oluştu.");
        }
  
        alert("Mesaj başarıyla gönderildi!");
      } catch (err: any) {
        console.error(err);
        alert(err.message || "Bilinmeyen bir hata oluştu.");
      }
    };

    const handleDownload = () => {
      if (!audio || !audio.src) {
        setError("Lütfen indirmeden önce en az bir kez 'Sesi Başlat' butonuna tıklayarak sesi sentezleyin.");
        return;
      }
      const link = document.createElement("a");
      link.href = audio.src;
      link.download = `${selectedStudent?.studentName || "Ogrenci"}_Deneme_Analizi.wav`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };
  
    // Auto-generate speech text when student changes
    useEffect(() => {
      if (selectedStudent) {
        setText(generateStudentSpeechText(selectedStudent, sortedCalculatedResults));
        // Stop and reset audio if playing
        if (audio) {
          audio.pause();
          setIsPlaying(false);
          setAudio(null);
        }
      }
    }, [selectedStudent, sortedCalculatedResults]);
  
    // Audio lifecycle cleanup
    useEffect(() => {
      return () => {
        if (audio) {
          audio.pause();
        }
      };
    }, [audio]);
  
    const handleGenerateAndPlay = async () => {
      try {
        setError(null);
        setLoading(true);
  
        if (audio) {
          audio.pause();
          setAudio(null);
        }
  
        const response = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, voice }),
        });
  
        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.error || "Ses dosyası oluşturulurken bir sorun oluştu.");
        }
  
        const data = await response.json();
      const mime = data.mimeType || 'audio/wav';
      const audioUrl = `data:${mime};base64,${data.audio}`;
      const newAudio = new Audio(audioUrl);

      newAudio.onended = () => {
        setIsPlaying(false);
      };

      newAudio.onerror = () => {
        setError("Ses çalınırken bir hata oluştu.");
        setIsPlaying(false);
      };

      setAudio(newAudio);
      setIsPlaying(true);
      newAudio.play();
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Bilinmeyen bir hata.");
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePlay = () => {
    if (!audio) {
      handleGenerateAndPlay();
      return;
    }

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play();
      setIsPlaying(true);
    }
  };

  const handleStop = () => {
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      setIsPlaying(false);
    }
  };

  return (
    <div className="bg-white border border-slate-150 rounded-3xl p-6 shadow-xs space-y-6">
      <style>{`
        @keyframes eq-1 { 0%, 100% { height: 4px; } 50% { height: 40px; } }
        @keyframes eq-2 { 0%, 100% { height: 10px; } 50% { height: 32px; } }
        @keyframes eq-3 { 0%, 100% { height: 6px; } 50% { height: 44px; } }
        @keyframes eq-4 { 0%, 100% { height: 15px; } 50% { height: 24px; } }
        @keyframes eq-5 { 0%, 100% { height: 8px; } 50% { height: 36px; } }
        @keyframes eq-6 { 0%, 100% { height: 12px; } 50% { height: 48px; } }
        @keyframes eq-7 { 0%, 100% { height: 5px; } 50% { height: 28px; } }
        @keyframes eq-8 { 0%, 100% { height: 14px; } 50% { height: 42px; } }
        
        .animate-eq-1 { animation: eq-1 0.8s ease-in-out infinite; }
        .animate-eq-2 { animation: eq-2 0.6s ease-in-out infinite; }
        .animate-eq-3 { animation: eq-3 0.9s ease-in-out infinite; }
        .animate-eq-4 { animation: eq-4 0.7s ease-in-out infinite; }
        .animate-eq-5 { animation: eq-5 1.1s ease-in-out infinite; }
        .animate-eq-6 { animation: eq-6 0.5s ease-in-out infinite; }
        .animate-eq-7 { animation: eq-7 1.0s ease-in-out infinite; }
        .animate-eq-8 { animation: eq-8 0.75s ease-in-out infinite; }
      `}</style>

      <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
        <div className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-650 flex items-center justify-center">
          <Volume2 className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-black text-slate-800 text-sm">Sesli Yapay Zeka Öğrenci Karnesi (TTS)</h3>
          <p className="text-[10px] text-slate-500 font-bold">Öğrencinin performansını sesli özet döküm olarak dinleyin veya paylaşın</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Text Area */}
        <div className="lg:col-span-7 space-y-2">
          <label className="text-[10px] font-black uppercase text-slate-450 tracking-wider block">Okunacak Özet Metni (Düzenlenebilir)</label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full h-64 p-4 rounded-2xl border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 font-semibold text-slate-700 text-xs leading-relaxed resize-none outline-none transition-colors"
            placeholder="Seslendirilecek metni buraya yazın..."
          />
          <span className="text-[9px] text-slate-400 font-bold block">💡 İpucu: Metni dilediğiniz gibi düzenleyebilir veya kişiselleştirilmiş notlar ekleyebilirsiniz.</span>
        </div>

        {/* Right Side: Player Panel */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-slate-50/50 border border-slate-200/80 rounded-2xl p-6">
          <div className="space-y-4">
            <div>
              <span className="text-[10px] font-black uppercase text-slate-450 tracking-wider block">Seçili Aday</span>
              <h4 className="text-sm font-black text-slate-800 mt-1">{selectedStudent?.studentName || "Öğrenci Seçilmedi"}</h4>
              <p className="text-[10px] text-slate-500 font-bold">{selectedStudent?.classroom || "Şube"} • Okul No: {selectedStudent?.studentNumber || "-"}</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase text-slate-450 tracking-wider block">Yapay Zeka Ses Modeli</label>
              <select
                value={voice}
                onChange={(e) => setVoice(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white outline-none focus:border-orange-500"
              >
                <option value="Kore">Kore (Samimi & Türkçe Uyumlu - Tavsiye Edilen)</option>
                <option value="Zephyr">Zephyr (Akıcı & Enerjik)</option>
                <option value="Fenrir">Fenrir (Net & Tok Ses)</option>
                <option value="Puck">Puck (Profesyonel Raporlama)</option>
                <option value="Charon">Charon (Resmi & Kurumsal)</option>
              </select>
            </div>

            {/* Visualizer and Status */}
            <div className="bg-white border rounded-xl p-4 flex flex-col items-center justify-center min-h-[100px] relative overflow-hidden">
              {loading ? (
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="w-8 h-8 text-orange-650 animate-spin" />
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider animate-pulse">Ses Sentezleniyor...</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  {/* Equalizer Waveform */}
                  <div className="flex items-end justify-center gap-1.5 h-12 w-36 px-2 overflow-hidden">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
                      return (
                        <div
                          key={i}
                          className={`w-2 bg-orange-650 rounded-t-sm transition-all duration-300 ${
                            isPlaying ? `animate-eq-${i}` : "h-1.5"
                          }`}
                        />
                      );
                    })}
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-450">
                    {isPlaying ? "Ses Çalınıyor..." : "Hazır / Beklemede"}
                  </span>
                </div>
              )}
            </div>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-[10px] text-rose-700 font-bold leading-normal">
                ⚠️ Hata: {error}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 mt-6">
            <button
              onClick={handleTogglePlay}
              disabled={loading || !text.trim()}
              className={`flex-1 flex items-center justify-center gap-2 h-11 rounded-xl text-xs font-black transition-all cursor-pointer ${
                isPlaying
                  ? "bg-amber-600 hover:bg-amber-700 text-white"
                  : "bg-orange-850 hover:bg-orange-900 text-white"
              } disabled:opacity-50`}
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4 fill-white" />
                  Duraklat
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  Sesi Başlat
                </>
              )}
            </button>

            <button
              onClick={handleStop}
              disabled={!audio}
              className="px-4 h-11 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
              title="Durdur"
            >
              <Square className="w-4 h-4 fill-slate-600" />
            </button>
          </div>

          {/* Share Section */}
          <div className="mt-5 pt-5 border-t border-slate-200 space-y-3">
            <span className="text-[10px] font-black uppercase text-slate-450 tracking-wider block">Öğrenciyle Paylaş ve Gönder</span>
            
            <div className="flex flex-col gap-2">
              <button
                onClick={handleShareWhatsApp}
                disabled={!text.trim()}
                className="w-full flex items-center justify-center gap-2 h-10 rounded-xl text-xs font-bold text-white bg-[#25D366] hover:bg-[#20ba5a] transition-all cursor-pointer disabled:opacity-50"
              >
                <Share2 className="w-4 h-4" />
                WhatsApp ile Paylaş
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleCopyLink}
                  disabled={!text.trim()}
                  className={`flex items-center justify-center gap-2 h-10 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-50 ${
                    copySuccess
                      ? "bg-green-50 border-green-200 text-green-700"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {copySuccess ? (
                    <>
                      <Check className="w-4 h-4 text-green-600" />
                      Kopyalandı!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-slate-500" />
                      Bağlantıyı Kopyala
                    </>
                  )}
                </button>

                <button
                  onClick={handleDownload}
                  disabled={!audio}
                  className="flex items-center justify-center gap-2 h-10 rounded-xl text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-all cursor-pointer disabled:opacity-50"
                  title="Ses dosyasını bilgisayarınıza veya telefonunuza indirin"
                >
                  <Download className="w-4 h-4 text-slate-500" />
                  Sesi İndir (WAV)
                </button>
              </div>
            </div>
            <p className="text-[9px] text-slate-400 font-bold leading-normal">
              💡 <strong className="text-slate-500">Nasıl Çalışır?</strong> Bağlantıyı kopyalayıp SMS veya e-posta ile gönderebilirsiniz. Öğrenci linke tıkladığında sesli karnesini anında dinleyebilir. Sesi indirerek WhatsApp'tan doğrudan ses dosyası olarak da yollayabilirsiniz.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface LessonTTSAnalysisViewProps {
  selectedSubject: string;
  questionAnalysisData: any[];
  subjectAverageData: any[];
}

export function LessonTTSAnalysisView({ selectedSubject, questionAnalysisData, subjectAverageData }: LessonTTSAnalysisViewProps) {
  const [text, setText] = useState("");
  const [voice, setVoice] = useState("Kore");
  const [loading, setLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedSubject) {
      setText(generateLessonSpeechText(selectedSubject, questionAnalysisData, subjectAverageData));
      if (audio) {
        audio.pause();
        setIsPlaying(false);
        setAudio(null);
      }
    }
  }, [selectedSubject, questionAnalysisData, subjectAverageData]);

  useEffect(() => {
    return () => {
      if (audio) {
        audio.pause();
      }
    };
  }, [audio]);

  const handleGenerateAndPlay = async () => {
    try {
      setError(null);
      setLoading(true);

      if (audio) {
        audio.pause();
        setAudio(null);
      }

      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Ses dosyası oluşturulurken bir sorun oluştu.");
      }

      const data = await response.json();
      const mime = data.mimeType || 'audio/wav';
      const audioUrl = `data:${mime};base64,${data.audio}`;
      const newAudio = new Audio(audioUrl);

      newAudio.onended = () => {
        setIsPlaying(false);
      };

      newAudio.onerror = () => {
        setError("Ses çalınırken bir hata oluştu.");
        setIsPlaying(false);
      };

      setAudio(newAudio);
      setIsPlaying(true);
      newAudio.play();
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Bilinmeyen bir hata.");
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePlay = () => {
    if (!audio) {
      handleGenerateAndPlay();
      return;
    }

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play();
      setIsPlaying(true);
    }
  };

  const handleStop = () => {
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      setIsPlaying(false);
    }
  };

  return (
    <div className="bg-white border border-slate-150 rounded-3xl p-6 shadow-xs space-y-6">
      <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
        <div className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-650 flex items-center justify-center">
          <Volume2 className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-black text-slate-800 text-sm">Sesli Ders Performans Raporlama (TTS)</h3>
          <p className="text-[10px] text-slate-500 font-bold">Dersin genel net ortalamasını ve kazanım dökümünü sesli dinleyin</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Text Area */}
        <div className="lg:col-span-7 space-y-2">
          <label className="text-[10px] font-black uppercase text-slate-450 tracking-wider block">Okunacak Sınıf Genel Özet Metni (Düzenlenebilir)</label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full h-64 p-4 rounded-2xl border border-slate-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 font-semibold text-slate-700 text-xs leading-relaxed resize-none outline-none transition-colors"
            placeholder="Seslendirilecek metni buraya yazın..."
          />
          <span className="text-[9px] text-slate-400 font-bold block">💡 İpucu: Metni düzenleyebilir veya öğretmen görüşleri ekleyebilirsiniz.</span>
        </div>

        {/* Right Side: Player Panel */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-slate-50/50 border border-slate-200/80 rounded-2xl p-6">
          <div className="space-y-4">
            <div>
              <span className="text-[10px] font-black uppercase text-slate-450 tracking-wider block">Seçili Test</span>
              <h4 className="text-sm font-black text-slate-800 mt-1">{selectedSubject} Testi</h4>
              <p className="text-[10px] text-slate-500 font-bold">{questionAnalysisData.length} Soru Kazanımı • Sınıf Genel Analizi</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase text-slate-450 tracking-wider block">Yapay Zeka Ses Modeli</label>
              <select
                value={voice}
                onChange={(e) => setVoice(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white outline-none focus:border-orange-500"
              >
                <option value="Kore">Kore (Samimi & Türkçe Uyumlu - Tavsiye Edilen)</option>
                <option value="Zephyr">Zephyr (Akıcı & Enerjik)</option>
                <option value="Fenrir">Fenrir (Net & Tok Ses)</option>
                <option value="Puck">Puck (Profesyonel Raporlama)</option>
                <option value="Charon">Charon (Resmi & Kurumsal)</option>
              </select>
            </div>

            {/* Visualizer and Status */}
            <div className="bg-white border rounded-xl p-4 flex flex-col items-center justify-center min-h-[100px] relative overflow-hidden">
              {loading ? (
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="w-8 h-8 text-orange-650 animate-spin" />
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider animate-pulse">Ses Sentezleniyor...</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  {/* Equalizer Waveform */}
                  <div className="flex items-end justify-center gap-1.5 h-12 w-36 px-2 overflow-hidden">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
                      return (
                        <div
                          key={i}
                          className={`w-2 bg-orange-650 rounded-t-sm transition-all duration-300 ${
                            isPlaying ? `animate-eq-${i}` : "h-1.5"
                          }`}
                        />
                      );
                    })}
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-450">
                    {isPlaying ? "Ses Çalınıyor..." : "Hazır / Beklemede"}
                  </span>
                </div>
              )}
            </div>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-[10px] text-rose-700 font-bold leading-normal">
                ⚠️ Hata: {error}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 mt-6">
            <button
              onClick={handleTogglePlay}
              disabled={loading || !text.trim()}
              className={`flex-1 flex items-center justify-center gap-2 h-11 rounded-xl text-xs font-black transition-all cursor-pointer ${
                isPlaying
                  ? "bg-amber-600 hover:bg-amber-700 text-white"
                  : "bg-orange-850 hover:bg-orange-900 text-white"
              } disabled:opacity-50`}
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4 fill-white" />
                  Duraklat
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  Sesi Başlat
                </>
              )}
            </button>

            <button
              onClick={handleStop}
              disabled={!audio}
              className="px-4 h-11 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
              title="Durdur"
            >
              <Square className="w-4 h-4 fill-slate-600" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface BulkStudentTTSAnalysisViewProps {
  sortedCalculatedResults: any[];
  activeExam?: any;
}

export function BulkStudentTTSAnalysisView({ sortedCalculatedResults, activeExam }: BulkStudentTTSAnalysisViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [voice, setVoice] = useState("Kore");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  // Registered students for looking up phone numbers
  const [allRegisteredStudents, setAllRegisteredStudents] = useState<any[]>([]);
  
  // Shortened link mappings from the database
  const [shortIds, setShortIds] = useState<Record<string, string>>({});
  const [generatingShortLinks, setGeneratingShortLinks] = useState(false);
  const [shortlinkError, setShortlinkError] = useState<string | null>(null);

  // Checkbox Selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Wizard States
  const [wizardActive, setWizardActive] = useState(false);
  const [wizardIndex, setWizardIndex] = useState(0);
  const [wizardSentIds, setWizardSentIds] = useState<Set<string>>(new Set());
  const [customWizardMessage, setCustomWizardMessage] = useState("");
  const [useFixedMessage, setUseFixedMessage] = useState(false);

  // Preview states
  const [playingStudentId, setPlayingStudentId] = useState<string | null>(null);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null);

  // WhatsApp API Configuration
  const [whatsappConfig, setWhatsappConfig] = useState<{ apiUrl?: string; apiKey?: string; senderPhone?: string; messageTemplate?: string } | null>(null);
  const [isSendingAuto, setIsSendingAuto] = useState(false);
  const [autoSendSuccessCount, setAutoSendSuccessCount] = useState(0);
  const [rowSendingStatus, setRowSendingStatus] = useState<Record<string, "idle" | "sending" | "success" | "error">>({});

  // Load students and WhatsApp configuration on mount
  useEffect(() => {
    localforage.getItem("school_students").then((savedStudents: any) => {
      if (savedStudents) {
        setAllRegisteredStudents(savedStudents);
      } else {
        const lsStudents = localStorage.getItem("school_students");
        if (lsStudents) {
          try {
            setAllRegisteredStudents(JSON.parse(lsStudents));
          } catch (e) {}
        }
      }
    });

    // Load saved WhatsApp API configs
    localforage.getItem("whatsappConfig").then((savedConfig: any) => {
      if (savedConfig) {
        setWhatsappConfig({
          apiUrl: savedConfig.apiUrl || "https://api.mhatsapp.com/api/v3/message/send/",
          apiKey: savedConfig.apiKey || "b8c3e4f6-1234-4abc-9def-0123456789ab",
          senderPhone: savedConfig.senderPhone || "",
          messageTemplate: savedConfig.messageTemplate || "Merhaba, *{ogrenci_adi}* için hazırlanan *{sinav_adi}* sesli yapay zeka deneme sınavı analiz dökümünü aşağıdaki bağlantıdan dinleyebilirsiniz:\n\n🎧 {link}"
        });
      } else {
        setWhatsappConfig({
          apiUrl: "https://api.mhatsapp.com/api/v3/message/send/",
          apiKey: "b8c3e4f6-1234-4abc-9def-0123456789ab",
          senderPhone: "",
          messageTemplate: "Merhaba, *{ogrenci_adi}* için hazırlanan *{sinav_adi}* sesli yapay zeka deneme sınavı analiz dökümünü aşağıdaki bağlantıdan dinleyebilirsiniz:\n\n🎧 {link}"
        });
      }
    });
  }, []);

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      if (audio) {
        audio.pause();
      }
    };
  }, [audio]);

  // Generate short links when results or voice selection changes
  useEffect(() => {
    if (sortedCalculatedResults.length > 0) {
      generateAllShortLinks();
    }
  }, [sortedCalculatedResults, voice]);

  const generateAllShortLinks = async () => {
    setGeneratingShortLinks(true);
    setShortlinkError(null);
    try {
      const items = sortedCalculatedResults.map(student => {
        const text = generateStudentSpeechText(student, sortedCalculatedResults);
        return {
          studentId: student.recordId,
          studentName: student.studentName,
          voice: voice,
          text: text
        };
      });

      const res = await fetch("/api/tts/shorten-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items })
      });
      if (!res.ok) {
        throw new Error("Kısa link oluşturma sunucu hatası.");
      }
      const data = await res.json();
      if (data.success && data.results) {
        const mapping: Record<string, string> = {};
        data.results.forEach((item: any) => {
          mapping[item.studentId] = item.shortId;
        });
        setShortIds(mapping);
      } else {
        throw new Error(data.error || "Bilinmeyen sunucu hatası");
      }
    } catch (err: any) {
      console.error("Kısa linkler oluşturulurken hata:", err);
      setShortlinkError("Bağlantılar otomatik kısaltılamadı. Uzun linkler kullanılacak.");
    } finally {
      setGeneratingShortLinks(false);
    }
  };

  // Distinct classes for filter
  const distinctClasses = Array.from(
    new Set(sortedCalculatedResults.map((r) => r.classroom || "Sınıfsız"))
  )
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, "tr", { numeric: true, sensitivity: "base" }));

  // Filtered students
  const filteredStudents = sortedCalculatedResults.filter((student) => {
    const nameMatch = (student.studentName || "")
      .toLocaleLowerCase("tr")
      .includes(searchQuery.toLocaleLowerCase("tr"));
    const numberMatch = (student.studentNumber || "")
      .toString()
      .includes(searchQuery);
    const classMatch =
      classFilter === "all" || (student.classroom || "Sınıfsız") === classFilter;
    return (nameMatch || numberMatch) && classMatch;
  });

  const getStudentPhone = (student: any) => {
    if (!allRegisteredStudents || allRegisteredStudents.length === 0) return "";
    const registered = allRegisteredStudents.find(
      (s: any) => 
        (s.id && String(s.id).trim() === String(student.studentNumber).trim()) ||
        (s.name && s.name.toLowerCase().trim() === student.studentName.toLowerCase().trim())
    );
    if (registered) {
      return registered.parentPhone || registered.phone || "";
    }
    return "";
  };

  const getShareUrl = (student: any) => {
    const base = window.location.origin.replace("ais-dev-", "ais-pre-");
    const shortId = shortIds[student.recordId];
    if (shortId) {
      return `${base}/api/tts/s/${shortId}`;
    }
    const text = generateStudentSpeechText(student, sortedCalculatedResults);
    return `${base}/api/tts/stream?voice=${encodeURIComponent(voice)}&text=${encodeURIComponent(text)}`;
  };

  const formatWhatsappMessage = (student: any, shareUrl: string) => {
    const template = whatsappConfig?.messageTemplate;
    if (!template) {
      return `Merhaba, *${student.studentName || "Değerli Öğrencimiz"}* için hazırlanan sesli yapay zeka deneme sınavı analiz dökümünü aşağıdaki bağlantıdan dinleyebilirsiniz:\n\n🎧 ${shareUrl}`;
    }

    const studentName = student.studentName || "Değerli Öğrencimiz";
    const studentNo = student.studentNumber || "-";
    const classroom = student.classroom || "Sınıfsız";
    const examName = activeExam?.examName || activeExam?.name || "Deneme Sınavı";

    const totalNet = student.totals?.net !== undefined ? student.totals.net : 0;
    const correct = student.totals?.correct !== undefined ? student.totals.correct : 0;
    const wrong = student.totals?.wrong !== undefined ? student.totals.wrong : 0;
    const empty = student.totals?.empty !== undefined ? student.totals.empty : 0;

    const rank = sortedCalculatedResults.findIndex(s => s.recordId === student.recordId) + 1;
    const totalCount = sortedCalculatedResults.length;

    const classStudents = sortedCalculatedResults.filter(s => s.classroom === student.classroom);
    const classRank = classStudents.findIndex(s => s.recordId === student.recordId) + 1;
    const classCount = classStudents.length;

    return template
      .replace(/{ogrenci_adi}/g, String(studentName))
      .replace(/{ogrenci_no}/g, String(studentNo))
      .replace(/{sinif}/g, String(classroom))
      .replace(/{sinav_adi}/g, String(examName))
      .replace(/{toplam_net}/g, typeof totalNet === "number" ? totalNet.toFixed(2) : String(totalNet))
      .replace(/{dogru}/g, String(correct))
      .replace(/{yanlis}/g, String(wrong))
      .replace(/{bos}/g, String(empty))
      .replace(/{kurum_derece}/g, String(rank))
      .replace(/{kurum_katilim}/g, String(totalCount))
      .replace(/{sinif_derece}/g, String(classRank))
      .replace(/{sinif_katilim}/g, String(classCount))
      .replace(/{link}/g, String(shareUrl));
  };

  const handleCopyLink = async (student: any) => {
    try {
      const shareUrl = getShareUrl(student);
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(student.recordId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleShareWhatsApp = async (student: any) => {
    try {
      const config = whatsappConfig;
      if (!config || !config.apiKey) {
        throw new Error("WhatsApp API ayarları (API Anahtarı) yapılandırılmamış. Lütfen sol menüden 'WhatsApp Entegrasyonu' ayarlarını tamamlayın.");
      }

      const phone = getStudentPhone(student);
      const cleanPh = cleanPhone(phone);
      if (!cleanPh) {
        throw new Error("Öğrencinin/Velinin geçerli bir telefon numarası bulunamadı.");
      }

      const shareUrl = getShareUrl(student);
      const message = formatWhatsappMessage(student, shareUrl);

      const res = await fetch("/api/whatsapp/send-direct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiUrl: config.apiUrl,
          apiKey: config.apiKey,
          phone: cleanPh,
          message: message
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "API üzerinden gönderilirken hata oluştu.");
      }

      alert("Mesaj başarıyla gönderildi!");
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Bilinmeyen bir hata oluştu.");
    }
  };

  const handleTogglePreview = async (student: any) => {
    if (playingStudentId === student.recordId) {
      if (audio) {
        audio.pause();
      }
      setPlayingStudentId(null);
      return;
    }

    try {
      if (audio) {
        audio.pause();
      }
      setPreviewLoadingId(student.recordId);
      setPlayingStudentId(null);

      const streamUrl = getShareUrl(student);
      const newAudio = new Audio(streamUrl);
      
      newAudio.onended = () => {
        setPlayingStudentId(null);
      };
      newAudio.onerror = () => {
        setPlayingStudentId(null);
        setPreviewLoadingId(null);
      };

      setAudio(newAudio);
      await newAudio.play();
      setPlayingStudentId(student.recordId);
    } catch (err) {
      console.error("Audio preview failed:", err);
    } finally {
      setPreviewLoadingId(null);
    }
  };

  // Checkbox Handlers
  const handleToggleSelect = (recordId: string) => {
    const updated = new Set(selectedIds);
    if (updated.has(recordId)) {
      updated.delete(recordId);
    } else {
      updated.add(recordId);
    }
    setSelectedIds(updated);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === filteredStudents.length) {
      setSelectedIds(new Set());
    } else {
      const allFiltered = new Set(filteredStudents.map(s => s.recordId));
      setSelectedIds(allFiltered);
    }
  };

  // Wizard Queue
  const getWizardQueue = () => {
    if (selectedIds.size > 0) {
      return filteredStudents.filter(s => selectedIds.has(s.recordId));
    }
    return filteredStudents;
  };

  const startWizard = () => {
    const queue = getWizardQueue();
    if (queue.length === 0) return;
    setWizardIndex(0);
    setWizardActive(true);
    setUseFixedMessage(false);
    
    const firstStudent = queue[0];
    const link = getShareUrl(firstStudent);
    setCustomWizardMessage(formatWhatsappMessage(firstStudent, link));
  };

  // Wizard updates message on index change
  useEffect(() => {
    const queue = getWizardQueue();
    if (wizardActive && queue[wizardIndex] && !useFixedMessage) {
      const student = queue[wizardIndex];
      const link = getShareUrl(student);
      setCustomWizardMessage(formatWhatsappMessage(student, link));
    }
  }, [wizardIndex, wizardActive, whatsappConfig, shortIds, useFixedMessage]);

  const handleWizardSend = async () => {
    const queue = getWizardQueue();
    const student = queue[wizardIndex];
    if (!student) return;

    try {
      const config = whatsappConfig;
      if (!config || !config.apiKey) {
        throw new Error("WhatsApp API ayarları (API Anahtarı) yapılandırılmamış. Lütfen sol menüden 'WhatsApp Entegrasyonu' ayarlarını tamamlayın.");
      }

      const phone = getStudentPhone(student);
      const cleanPh = cleanPhone(phone);
      if (!cleanPh) {
        throw new Error("Öğrencinin/Velinin geçerli bir telefon numarası bulunamadı.");
      }
      
      let finalMessage = customWizardMessage;
      if (useFixedMessage) {
        const link = getShareUrl(student);
        finalMessage = finalMessage.replace(/{link}/g, link);
      }

      const res = await fetch("/api/whatsapp/send-direct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiUrl: config.apiUrl,
          apiKey: config.apiKey,
          phone: cleanPh,
          message: finalMessage
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "API üzerinden gönderilirken hata oluştu.");
      }

      const updatedSent = new Set(wizardSentIds);
      updatedSent.add(student.recordId);
      setWizardSentIds(updatedSent);

      if (wizardIndex < queue.length - 1) {
        setWizardIndex(wizardIndex + 1);
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Bilinmeyen bir hata oluştu.");
    }
  };

  const handleWizardSkip = () => {
    const queue = getWizardQueue();
    if (wizardIndex < queue.length - 1) {
      setWizardIndex(wizardIndex + 1);
    }
  };

  const handleWizardPrev = () => {
    if (wizardIndex > 0) {
      setWizardIndex(wizardIndex - 1);
    }
  };

  const handleSendViaApi = async (student: any) => {
    const recordId = student.recordId;
    setRowSendingStatus(prev => ({ ...prev, [recordId]: "sending" }));
    
    try {
      const config = whatsappConfig;
      if (!config || !config.apiKey) {
        throw new Error("WhatsApp API ayarları (API Anahtarı) yapılandırılmamış. Lütfen sol menüden 'WhatsApp Entegrasyonu' ayarlarını tamamlayın.");
      }

      const phone = getStudentPhone(student);
      const cleanPh = cleanPhone(phone);
      if (!cleanPh) {
        throw new Error("Öğrencinin/Velinin geçerli bir telefon numarası bulunamadı.");
      }

      const shareUrl = getShareUrl(student);
      const message = formatWhatsappMessage(student, shareUrl);

      const res = await fetch("/api/whatsapp/send-direct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiUrl: config.apiUrl,
          apiKey: config.apiKey,
          phone: cleanPh,
          message: message
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "API üzerinden gönderilirken hata oluştu.");
      }

      setRowSendingStatus(prev => ({ ...prev, [recordId]: "success" }));
      setTimeout(() => {
        setRowSendingStatus(prev => ({ ...prev, [recordId]: "idle" }));
      }, 4000);
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Bilinmeyen bir hata oluştu.");
      setRowSendingStatus(prev => ({ ...prev, [recordId]: "error" }));
    }
  };

  const handleAutoSendAll = async () => {
    const queue = getWizardQueue();
    if (queue.length === 0) return;

    const config = whatsappConfig;
    if (!config || !config.apiKey) {
      alert("WhatsApp API ayarları (API Anahtarı) yapılandırılmamış. Lütfen sol menüden 'WhatsApp Entegrasyonu' ayarlarını tamamlayın.");
      return;
    }

    if (!confirm(`Sıradaki ${queue.length} öğrenci için WhatsApp mesajları arka planda otomatik olarak gönderilecek. Onaylıyor musunuz?`)) {
      return;
    }

    setIsSendingAuto(true);
    setAutoSendSuccessCount(0);
    let successCount = 0;

    for (let i = 0; i < queue.length; i++) {
      const student = queue[i];
      setWizardIndex(i); // Update UI focus to current student

      const phone = getStudentPhone(student);
      const cleanPh = cleanPhone(phone);
      if (!cleanPh) {
        console.warn(`Student ${student.studentName} has no phone. Skipping.`);
        continue;
      }

      // Generate message body with custom short links
      const link = getShareUrl(student);
      let messageText = "";
      if (useFixedMessage) {
        messageText = customWizardMessage.replace(/{link}/g, link);
      } else {
        messageText = formatWhatsappMessage(student, link);
      }

      try {
        const res = await fetch("/api/whatsapp/send-direct", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            apiUrl: config.apiUrl,
            apiKey: config.apiKey,
            phone: cleanPh,
            message: messageText
          })
        });

        if (res.ok) {
          successCount++;
          setAutoSendSuccessCount(successCount);
          setWizardSentIds(prev => {
            const updated = new Set(prev);
            updated.add(student.recordId);
            return updated;
          });
        } else {
          const errData = await res.json();
          console.error(`API Error for ${student.studentName}:`, errData);
        }
      } catch (err) {
        console.error(`Network Error for ${student.studentName}:`, err);
      }

      // Delay of 1.5s to respect API rate limiting
      await new Promise(resolve => setTimeout(resolve, 1500));
    }

    setIsSendingAuto(false);
    alert(`Toplu otomatik gönderim tamamlandı! Başarıyla gönderilen mesaj sayısı: ${successCount}`);
  };

  const handleSendWizardCurrentViaApi = async () => {
    const queue = getWizardQueue();
    const student = queue[wizardIndex];
    if (!student) return;

    try {
      const config = whatsappConfig;
      if (!config || !config.apiKey) {
        throw new Error("WhatsApp API ayarları (API Anahtarı) yapılandırılmamış. Lütfen sol menüden 'WhatsApp Entegrasyonu' ayarlarını tamamlayın.");
      }

      const phone = getStudentPhone(student);
      const cleanPh = cleanPhone(phone);
      if (!cleanPh) {
        throw new Error("Öğrencinin/Velinin geçerli bir telefon numarası bulunamadı.");
      }

      const res = await fetch("/api/whatsapp/send-direct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiUrl: config.apiUrl,
          apiKey: config.apiKey,
          phone: cleanPh,
          message: customWizardMessage
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "API üzerinden gönderilirken hata oluştu.");
      }

      const updatedSent = new Set(wizardSentIds);
      updatedSent.add(student.recordId);
      setWizardSentIds(updatedSent);

      alert(`${student.studentName} için mesaj API üzerinden başarıyla gönderildi!`);

      if (wizardIndex < queue.length - 1) {
        setWizardIndex(wizardIndex + 1);
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Bilinmeyen bir hata oluştu.");
    }
  };

  const handleCopyAllLinks = async () => {
    const queue = getWizardQueue();
    if (queue.length === 0) return;

    const textList = queue.map(student => {
      const link = getShareUrl(student);
      return `${student.studentName}: ${link}`;
    }).join("\n");

    try {
      await navigator.clipboard.writeText(textList);
      alert("Tüm seçilen öğrencilerin kısa linkleri kopyalandı!");
    } catch (err) {
      console.error(err);
    }
  };

  const currentQueue = getWizardQueue();

  return (
    <div className="bg-slate-50 rounded-3xl p-6 border border-slate-100 shadow-sm space-y-6">
      
      {/* Header and Info Row */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-5">
        <div>
          <h3 className="text-lg font-black text-slate-850 flex items-center gap-2">
            <span>🔊</span> Toplu Sesli Karne Gönderim Merkezi
          </h3>
          <p className="text-xs text-slate-450 font-medium mt-1">
            Sınava giren tüm öğrenciler için yapay zeka sesli yorumlarını özel kısa bağlantılarla toplu olarak paylaşın.
          </p>
        </div>

        {/* Global Voice Setting */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 w-full md:w-auto">
          {/* Automatic Shortlink Generation Indicator */}
          <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white border border-slate-200 text-[11px] font-black shadow-sm shrink-0">
            {generatingShortLinks ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-500" />
                <span className="text-orange-600">Kısa Linkler Hazırlanıyor...</span>
              </>
            ) : shortlinkError ? (
              <>
                <span className="text-amber-500">⚠️</span>
                <span className="text-amber-600">{shortlinkError}</span>
              </>
            ) : (
              <>
                <span className="text-emerald-500">⚡</span>
                <span className="text-slate-650">Kısa Linkler Aktif ({Object.keys(shortIds).length} Hazır)</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-2xl border border-slate-200 shadow-sm">
            <Volume2 className="w-4 h-4 text-orange-650 shrink-0" />
            <span className="text-xs font-black text-slate-700 whitespace-nowrap">Model Sesi:</span>
            <select
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              className="text-xs font-bold text-slate-650 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="Kore">Kore (Samimi - Tavsiye Edilen)</option>
              <option value="Zephyr">Zephyr (Akıcı & Enerjik)</option>
              <option value="Fenrir">Fenrir (Net & Tok Ses)</option>
              <option value="Puck">Puck (Profesyonel Raporlama)</option>
              <option value="Charon">Charon (Resmi & Kurumsal)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Bulk Action Panel (Active when students filtered or selected) */}
      <div className="bg-white border border-slate-100 p-4 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <div className="text-xs font-bold text-slate-700">
            {selectedIds.size > 0 ? (
              <>Seçilen Öğrenci Sayısı: <strong className="text-orange-600 text-sm font-black">{selectedIds.size} / {filteredStudents.length}</strong></>
            ) : (
              <>Seçim yapılmadı. Tüm <strong className="text-slate-850 font-black">{filteredStudents.length}</strong> öğrenci gönderim sırasına dahil edilecektir.</>
            )}
          </div>
          <p className="text-[11px] text-slate-400 font-bold">
            Öğrencileri tek tek göndermek yerine sihirbaz ile sırayla tek tıkla gönderebilirsiniz.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            onClick={handleCopyAllLinks}
            disabled={currentQueue.length === 0}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 h-11 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black cursor-pointer transition-all disabled:opacity-50"
            title="Sıradaki tüm öğrencilerin kısa linklerini bir liste halinde kopyala"
          >
            <Copy className="w-3.5 h-3.5 text-slate-600" />
            <span>Kısa Linkleri Kopyala</span>
          </button>

          <button
            onClick={startWizard}
            disabled={currentQueue.length === 0}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 h-11 bg-orange-650 hover:bg-orange-700 text-white rounded-xl text-xs font-black cursor-pointer transition-all shadow-md shadow-orange-650/10 disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5 text-white animate-pulse" />
            <span>Toplu WhatsApp Göndericiyi Başlat</span>
          </button>
        </div>
      </div>

      {/* Filters Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Öğrenci adı, no ara..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition-all"
          />
        </div>

        <div>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition-all cursor-pointer"
          >
            <option value="all">Tüm Sınıflar</option>
            {distinctClasses.map((cls) => (
              <option key={cls} value={cls}>
                {cls} Sınıfı
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-end px-3">
          <span className="text-xs font-bold text-slate-500 bg-white border border-slate-200/60 px-4 py-2.5 rounded-xl shadow-sm">
            Gösterilen Öğrenci: <strong className="text-slate-800">{filteredStudents.length} / {sortedCalculatedResults.length}</strong>
          </span>
        </div>
      </div>

      {/* Info Notice Box */}
      <div className="p-4 bg-orange-50/50 border border-orange-100 rounded-2xl text-xs text-orange-850 leading-relaxed font-medium space-y-1">
        <p className="font-bold flex items-center gap-1">
          <span>💡</span> Toplu Paylaşım Nasıl Çalışır?
        </p>
        <ul className="list-disc list-inside space-y-0.5 pl-1 text-[11px] text-orange-900/95 font-medium">
          <li><strong>Mükemmel Kısa Linkler</strong>: Ses analizi devasa uzunlukta veri taşır. Sistemimiz, verileri sizin için sunucudaki veri tabanında otomatik olarak sıkıştırıp sadece 8 haneli benzersiz kısa bağlantılar oluşturur. Böylece bağlantılar SMS karakter limitlerini aşmaz ve çok şık görünür!</li>
          <li><strong>Direkt Velinin Numarasına Gönderim</strong>: Öğrenci kayıt kartında kayıtlı olan veli veya öğrenci numarası otomatik olarak sorgulanır. WhatsApp butonu veya sihirbaza tıkladığınızda rehberde kayıtlı olmasa dahi doğrudan doğru kişinin WhatsApp sohbet ekranı mesajı hazır şekilde açılır!</li>
          <li><strong>Toplu WhatsApp Gönderim Asistanı</strong>: Yukarıdaki asistanı başlattığınızda açılan kontrol panelinde tek bir yeşil tuşa basarak tüm öğrencilerin mesajlarını sırasıyla 2 saniye içinde saniyeler gibi kısa sürede gönderebilirsiniz.</li>
        </ul>
      </div>

      {/* Students List Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-100 text-[10px] font-black uppercase text-slate-450 tracking-wider">
                <th className="py-3 px-4 w-12 text-center">
                  <input
                    type="checkbox"
                    checked={filteredStudents.length > 0 && selectedIds.size === filteredStudents.length}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4 w-12 text-center">Derece</th>
                <th className="py-3 px-4">Öğrenci Bilgisi</th>
                <th className="py-3 px-4">Sınıf</th>
                <th className="py-3 px-4">İletişim Bilgisi</th>
                <th className="py-3 px-4">Net ve Başarı</th>
                <th className="py-3 px-4 text-center w-80">Sesli Rapor & Paylaşım İşlemleri</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 font-bold text-xs">
                    Aranan kriterlere uygun öğrenci bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student, idx) => {
                  const globalRank = sortedCalculatedResults.findIndex(s => s.recordId === student.recordId) + 1;
                  const correct = student.totals?.correct ?? 0;
                  const wrong = student.totals?.wrong ?? 0;
                  const net = student.totals?.net ?? 0;
                  const totalQuestionsInExam = (student.subjects || []).reduce((sum: number, sh: any) => sum + sh.totalQuestions, 0);
                  const successRate = totalQuestionsInExam > 0 ? Number(((correct / totalQuestionsInExam) * 100).toFixed(0)) : 0;

                  const isCopying = copiedId === student.recordId;
                  const isPlayingThis = playingStudentId === student.recordId;
                  const isLoadingThis = previewLoadingId === student.recordId;

                  const phone = getStudentPhone(student);
                  const isSelected = selectedIds.has(student.recordId);

                  return (
                    <tr key={student.recordId} className={`hover:bg-slate-50/50 transition-colors group ${isSelected ? "bg-orange-50/10" : ""}`}>
                      {/* Checkbox */}
                      <td className="py-3 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(student.recordId)}
                          className="w-4 h-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
                        />
                      </td>

                      {/* Rank */}
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-slate-100 text-[11px] font-black text-slate-700">
                          {globalRank}
                        </span>
                      </td>

                      {/* Name & Number */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-800 text-xs">{student.studentName}</div>
                        <div className="text-[10px] text-slate-400 font-bold">No: {student.studentNumber || "-"}</div>
                      </td>

                      {/* Classroom */}
                      <td className="py-3 px-4">
                        <span className="text-[11px] font-bold text-slate-650 bg-slate-100/60 px-2.5 py-1 rounded-md">
                          {student.classroom || "Sınıfsız"}
                        </span>
                      </td>

                      {/* Phone Matching */}
                      <td className="py-3 px-4">
                        {phone ? (
                          <div className="text-xs font-black text-slate-700 flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            {phone}
                          </div>
                        ) : (
                          <div className="text-[10px] font-bold text-slate-400 italic">Telefon kayıtlı değil</div>
                        )}
                      </td>

                      {/* Totals */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-700">{net.toFixed(2)} Net</span>
                          <span className="text-[10px] font-black text-slate-400">|</span>
                          <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                            successRate >= 70 ? "bg-green-50 text-green-700" :
                            successRate >= 40 ? "bg-amber-50 text-amber-700" :
                            "bg-rose-50 text-rose-700"
                          }`}>
                            %{successRate} Başarı
                          </span>
                        </div>
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-end gap-1.5">
                          
                          {/* Live Preview Play button */}
                          <button
                            onClick={() => handleTogglePreview(student)}
                            disabled={isLoadingThis}
                            className={`flex items-center gap-1.5 px-3 h-9 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                              isPlayingThis
                                ? "bg-amber-50 border-amber-200 text-amber-700 shadow-sm"
                                : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                            }`}
                            title="Öğrencinin sesli raporunu canlı dinleyin"
                          >
                            {isLoadingThis ? (
                              <div className="w-3.5 h-3.5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
                            ) : isPlayingThis ? (
                              <>
                                <Pause className="w-3 h-3 fill-amber-700 text-amber-700" />
                                <span>Durdur</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-3 h-3 fill-slate-500 text-slate-500" />
                                <span>Dinle</span>
                              </>
                            )}
                          </button>

                          {/* Copy Link */}
                          <button
                            onClick={() => handleCopyLink(student)}
                            className={`flex items-center gap-1 px-3 h-9 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                              isCopying
                                ? "bg-green-50 border-green-200 text-green-700"
                                : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                            }`}
                            title="Sesli karne bağlantısını kopyala"
                          >
                            {isCopying ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-green-600" />
                                <span>Kopyalandı</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 text-slate-500" />
                                <span>Linki Kopyala</span>
                              </>
                            )}
                          </button>

                          {/* API Direct Send */}
                          {whatsappConfig?.apiKey && (
                            <button
                              onClick={() => handleSendViaApi(student)}
                              disabled={rowSendingStatus[student.recordId] === "sending"}
                              className={`flex items-center justify-center gap-1.5 px-3 h-9 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                                rowSendingStatus[student.recordId] === "success"
                                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                                  : rowSendingStatus[student.recordId] === "error"
                                  ? "bg-rose-50 border-rose-200 text-rose-700"
                                  : "bg-sky-50 border-sky-150 hover:bg-sky-100 text-sky-850"
                              }`}
                              title="Mesajı mhatsapp.com API üzerinden doğrudan arka planda gönder"
                            >
                              {rowSendingStatus[student.recordId] === "sending" ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600" />
                                  <span>Gönderiliyor</span>
                                </>
                              ) : rowSendingStatus[student.recordId] === "success" ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>API İletildi</span>
                                </>
                              ) : rowSendingStatus[student.recordId] === "error" ? (
                                <>
                                  <span className="text-rose-500 font-bold">⚠️</span>
                                  <span>Başarısız</span>
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-3 h-3 text-sky-600 animate-pulse" />
                                  <span>API Gönder</span>
                                </>
                              )}
                            </button>
                          )}

                          {/* WhatsApp Share */}
                          <button
                            onClick={() => handleShareWhatsApp(student)}
                            className="flex items-center justify-center gap-1.5 px-3.5 h-9 rounded-xl text-[11px] font-bold text-white bg-[#25D366] hover:bg-[#20ba5a] transition-all cursor-pointer shadow-sm shadow-[#25d366]/10"
                            title="WhatsApp Web / Uygulaması ile paylaş (Tarayıcıda yeni sekme açar)"
                          >
                            <Share2 className="w-3.5 h-3.5 text-white" />
                            <span>WhatsApp Web</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sequential Sending Wizard Modal Overlay */}
      {wizardActive && currentQueue[wizardIndex] && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-100 shadow-2xl p-6 relative overflow-hidden space-y-6">
            
            {/* Top orange line indicator */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-orange-500 to-amber-500"></div>

            {/* Modal Header */}
            <div className="flex justify-between items-start pt-2">
              <div className="space-y-0.5">
                <span className="inline-flex items-center gap-1.5 bg-orange-50 text-orange-650 px-2.5 py-1 rounded-full text-[9px] font-black tracking-wider uppercase">
                  Toplu İletişim Sihirbazı
                </span>
                <h4 className="text-base font-black text-slate-850">WhatsApp Gönderim Ekranı</h4>
              </div>
              <button 
                onClick={() => setWizardActive(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] font-black text-slate-500">
                <span>Gönderilen: <strong className="text-slate-800">{wizardIndex + 1} / {currentQueue.length} Öğrenci</strong></span>
                <span>Tamamlanan: {Math.round(((wizardIndex) / currentQueue.length) * 100)}%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-orange-500 transition-all duration-300 rounded-full" 
                  style={{ width: `${((wizardIndex + 1) / currentQueue.length) * 100}%` }}
                ></div>
              </div>
            </div>

            {/* Student Info Card inside wizard */}
            {(() => {
              const student = currentQueue[wizardIndex];
              const rank = sortedCalculatedResults.findIndex(s => s.recordId === student.recordId) + 1;
              const phone = getStudentPhone(student);
              const alreadySent = wizardSentIds.has(student.recordId);

              return (
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-xs font-black text-slate-800 flex items-center gap-2">
                        <span>{student.studentName}</span>
                        <span className="text-[10px] bg-slate-200 text-slate-600 px-2 py-0.5 rounded-md font-bold">Derece: {rank}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 font-bold mt-0.5">{student.classroom} Sınıfı • Sınav No: {student.studentNumber || "-"}</p>
                    </div>

                    {alreadySent && (
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold border border-emerald-100 px-2 py-1 rounded-lg flex items-center gap-1">
                        <Check className="w-3 h-3 text-emerald-600" /> Gönderildi
                      </span>
                    )}
                  </div>

                  <div className="border-t border-slate-200/50 pt-2 flex items-center justify-between text-[11px] font-bold">
                    <div className="text-slate-500">Kayıtlı Alıcı Telefon:</div>
                    <div className="text-slate-800 flex items-center gap-1">
                      {phone ? (
                        <>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          {phone}
                        </>
                      ) : (
                        <span className="text-amber-600 italic">Bulunamadı (WhatsApp Arama Ekranı Açılacak)</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Message preview block */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-700 flex justify-between items-center">
                <span>Gönderilecek Mesaj Taslağı</span>
                <span className="text-[10px] text-slate-400 font-bold">Metni düzenleyebilirsiniz</span>
              </label>
              <textarea
                value={customWizardMessage}
                onChange={(e) => setCustomWizardMessage(e.target.value)}
                rows={4}
                className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/10 focus:border-orange-500 transition-all leading-relaxed"
              />
              <label className="flex items-center gap-2 mt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useFixedMessage}
                  onChange={(e) => setUseFixedMessage(e.target.checked)}
                  className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 border-slate-300"
                />
                <span className="text-[11px] font-bold text-slate-700">Bu mesajı tüm öğrencilere sabit olarak uygula (Şablon değişkenleri dikkate alınmaz, sadece {'{link}'} güncellenir)</span>
              </label>
            </div>

            {/* API Sending Mode Alert / Status */}
            {isSendingAuto && (
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center gap-2.5">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                <div className="text-xs text-emerald-800 font-bold">
                  Arka planda otomatik toplu gönderim yapılıyor... Başarılı: {autoSendSuccessCount} / {currentQueue.length}
                </div>
              </div>
            )}

            {/* Wizard Controls */}
            <div className="flex flex-col gap-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2 w-full">
                <button
                  onClick={handleWizardPrev}
                  disabled={wizardIndex === 0 || isSendingAuto}
                  className="px-4 h-11 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-black cursor-pointer transition-colors disabled:opacity-30"
                >
                  Önceki
                </button>

                <button
                  onClick={handleWizardSkip}
                  disabled={isSendingAuto}
                  className="px-4 h-11 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-black cursor-pointer transition-colors disabled:opacity-30"
                >
                  Atla
                </button>

                <button
                  onClick={handleWizardSend}
                  disabled={isSendingAuto}
                  className="flex-1 flex items-center justify-center gap-2 h-11 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-xl text-xs font-black cursor-pointer transition-all shadow-md shadow-[#25d366]/10 disabled:opacity-50"
                >
                  <Share2 className="w-4 h-4 text-white" />
                  <span>WhatsApp'ta Gönder & İlerle</span>
                </button>
              </div>

              {/* API Integration Direct Buttons (Visible only if API config is present) */}
              {whatsappConfig?.apiKey ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={handleSendWizardCurrentViaApi}
                    disabled={isSendingAuto}
                    className="flex items-center justify-center gap-1.5 h-11 bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 rounded-xl text-xs font-black cursor-pointer transition-all disabled:opacity-50"
                  >
                    <span>⚡ Bu Öğrenciyi API ile Gönder</span>
                  </button>

                  <button
                    onClick={handleAutoSendAll}
                    disabled={isSendingAuto}
                    className="flex items-center justify-center gap-1.5 h-11 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-black cursor-pointer transition-all shadow-md shadow-emerald-500/10 disabled:opacity-50"
                  >
                    {isSendingAuto ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                        <span>Sırayla Gönderiliyor...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-white animate-pulse" />
                        <span>Tüm Sırayı Otomatik Gönder</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="text-[10px] text-slate-400 bg-slate-50 border border-slate-100 p-2.5 rounded-xl text-center font-bold">
                  💡 Sol menüden <strong>WhatsApp Entegrasyonu</strong> ayarlarını tanımlarsanız, arka planda tek tıkla otomatik gönderim sihirbazını da kullanabilirsiniz!
                </div>
              )}
            </div>

            {/* Hint footer */}
            <p className="text-[10px] text-slate-400 font-bold text-center">
              "WhatsApp'ta Gönder" tuşuna basıldığında yeni sekme açılır, mesaj otomatik yapışır. Ardından geri dönüp sonraki öğrencilere devam edebilirsiniz.
            </p>

          </div>
        </div>
      )}

    </div>
  );
}
