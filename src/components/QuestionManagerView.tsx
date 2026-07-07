import React, { useState, useRef, useEffect } from "react";
import {
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  UploadCloud,
  Image as ImageIcon,
  X,
  CheckCircle2,
  FolderOpen,
  ListChecks,
  BookOpen,
  Download,
  Send,
  FileText,
  Eye,
  Trash2,
  AlertTriangle,
  Save,
  Plus,
  BarChart2,
  Sparkles,
  Lightbulb
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// Helper to read/compress file as data URL
const readAsDataURL = (file: File): Promise<string> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.6));
        } else {
          resolve(event.target?.result as string);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
};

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
  return i; // A (and other/default) booklet is normal order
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

const getImageDimensions = (dataUrl: string): Promise<{width: number, height: number}> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = reject;
    img.src = dataUrl;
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


export default function QuestionManagerView({
  exam,
  onBack,
  onUpdateExam,
  onEvaluationComplete,
  allExams = [],
  activeTab = "questions",
}: any) {
  const [activeTestIndex, setActiveTestIndex] = useState(0);
  const [activeSubjectIndex, setActiveSubjectIndex] = useState(0);

  // States for Student Optical TXT File Imports ("Eksiklikleri Tamamla")
  const [studentRecords, setStudentRecords] = useState<any[]>(exam.studentTxtRecords || []);
  const [showAppendOrReplaceModal, setShowAppendOrReplaceModal] = useState<any[] | null>(null);
  const [txtUploadOption, setTxtUploadOption] = useState<"replace" | "append" | null>(null);
  const [showDeficienciesDropdown, setShowDeficienciesDropdown] = useState(false);
  const [filterErrorType, setFilterErrorType] = useState<"Tüm" | "Kitapçık" | "Öğrenci No" | "Sınıf">("Tüm");
  const [evaluateOption, setEvaluateOption] = useState<"new" | "all" | null>(null);
  const [showEvaluateSuccessModal, setShowEvaluateSuccessModal] = useState(false);
  const [selectedStudentRecords, setSelectedStudentRecords] = useState<string[]>([]);
  const txtFileInputRef = useRef<HTMLInputElement>(null);

  const [allStudents, setAllStudents] = useState<any[]>([]);
  useEffect(() => {
    import("localforage").then((lf) => {
      lf.default.getItem("school_students").then((saved: any) => {
        if (saved) {
          setAllStudents(saved);
        } else {
          try {
            const ls = localStorage.getItem("school_students");
            if (ls) setAllStudents(JSON.parse(ls));
          } catch {}
        }
      });
    });
  }, []);

  const normalizeTurkish = (str: string) => {
    if (!str) return "";
    return str
      .toLowerCase()
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ş/g, "s")
      .replace(/ı/g, "i")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c")
      .trim();
  };

  const getSmartSuggestionsForStudent = (name: string) => {
    if (!name || name.trim().length < 2) return [];
    const normalizedSearch = normalizeTurkish(name);
    const searchWords = normalizedSearch.split(/\s+/).filter(w => w.length > 1);
    if (searchWords.length === 0) return [];

    return allStudents
      .map((student: any) => {
        const normalizedRegName = normalizeTurkish(student.name);
        const regWords = normalizedRegName.split(/\s+/);
        
        let score = 0;
        if (normalizedRegName === normalizedSearch) {
          score += 100;
        } else if (normalizedRegName.includes(normalizedSearch) || normalizedSearch.includes(normalizedRegName)) {
          score += 50;
        }

        searchWords.forEach(sWord => {
          regWords.forEach(rWord => {
            if (rWord === sWord) {
              score += 20;
            } else if (rWord.includes(sWord) || sWord.includes(rWord)) {
              score += 5;
            }
          });
        });

        return { student, score };
      })
      .filter((item: any) => item.score > 20)
      .sort((a: any, b: any) => b.score - a.score)
      .slice(0, 3)
      .map((item: any) => item.student);
  };

  React.useEffect(() => {
    setStudentRecords(exam.studentTxtRecords || []);
  }, [exam.id, exam.studentTxtRecords]);

  // Selected question for modal: { testIndex, subjectIndex, questionIndex }
  const [activeQuestion, setActiveQuestion] = useState<any | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bulkFileInputRef = useRef<HTMLInputElement>(null);
  
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [questionBank, setQuestionBank] = useState<Record<string, string[]>>({});
  
  const [teachers, setTeachers] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem("school_teachers");
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  });
  
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>("");
  const [showTeacherMessageModal, setShowTeacherMessageModal] = useState(false);
  const [showNotification, setShowNotification] = useState("");
  const [uploadProgress, setUploadProgress] = useState<{current: number, total: number} | null>(null);

  const showToast = (msg: string) => {
    setShowNotification(msg);
    setTimeout(() => {
      setShowNotification("");
    }, 3000);
  };

  React.useEffect(() => {
    const saved = localStorage.getItem("curriculumQuestionBank");
    if (saved) {
      try {
        setQuestionBank(JSON.parse(saved));
      } catch (e) {}
    }
  }, []);

  const parseTxtFileContents = (text: string) => {
    const lines = text.split(/\r?\n/);
    const parsed: any[] = [];

    // Prioritize optic form column coordinates from localStorage
    let activeCoords: any = null;
    try {
      const savedFormsStr = localStorage.getItem("opticForms");
      if (savedFormsStr) {
        const savedForms = JSON.parse(savedFormsStr);
        const matchedForm = savedForms.find((f: any) => f.name === exam.opticForm);
        if (matchedForm && matchedForm.txtCoords) {
          activeCoords = matchedForm.txtCoords;
        }
      }
    } catch (e) {
      console.error("Error reading active optic form coordinates", e);
    }

    for (let line of lines) {
      if (!line) continue;
      const trimmedLine = line.trim();
      if (!trimmedLine) continue;

      // Skip potential header lines
      const lowerLine = trimmedLine.toLowerCase();
      if (
        lowerLine.startsWith("#") ||
        (lowerLine.includes("öğrenci") && lowerLine.includes("no") && lowerLine.includes("cevap")) ||
        (lowerLine.includes("student") && lowerLine.includes("number"))
      ) {
        continue;
      }

      let studentNumber = "";
      let gradeLevel = "";
      let bookletType = "";
      let studentName = "";
      let answers = "";

      let usedCoords = false;
      if (activeCoords) {
        // Use coordinates parser
        const getVal = (coordsField: { start: number; length: number }) => {
          if (!coordsField) return "";
          const start = parseInt(coordsField.start as any, 10);
          const len = parseInt(coordsField.length as any, 10);
          if (isNaN(start) || isNaN(len) || start <= 0 || len <= 0) return "";
          const sIndex = start - 1;
          if (sIndex >= line.length) return "";
          return line.substring(sIndex, sIndex + len).trim();
        };

        studentNumber = getVal(activeCoords.studentNo);
        
        let gradeVal = getVal(activeCoords.grade);
        const sectionVal = getVal(activeCoords.section);
        if (gradeVal || sectionVal) {
          gradeLevel = (gradeVal + (sectionVal ? " " + sectionVal : "")).trim();
        }

        studentName = getVal(activeCoords.fullName);
        bookletType = getVal(activeCoords.booklet).toUpperCase();

        const turkceAns = getVal(activeCoords.turkce);
        const sosyalAns = getVal(activeCoords.sosyal);
        const matematikAns = getVal(activeCoords.matematik);
        const fenAns = getVal(activeCoords.fen);

        // Standard combination for answers
        answers = [turkceAns, sosyalAns, matematikAns, fenAns]
          .filter(a => a)
          .join(" ")
          .toUpperCase();
          
        if (studentNumber || answers) {
          usedCoords = true;
        }
      }

      if (!usedCoords) {
        // 1. Try delimiter separation (comma, tab, semicolon)
        const delimiter = trimmedLine.includes(";") ? ";" : trimmedLine.includes(",") ? "," : trimmedLine.includes("\t") ? "\t" : null;

        if (delimiter) {
          const parts = trimmedLine.split(delimiter).map(p => p.trim());
          const numberPartIdx = parts.findIndex(p => /^\d+$/.test(p) && p.length <= 8);
          if (numberPartIdx !== -1) {
            studentNumber = parts[numberPartIdx];
          }

          const gradPattern = parts.find(p => /^(9|10|11|12)([-/\s]?[A-Za-z])?$/.test(p) || /^[1-4]([-/\s]?[A-Za-z])?$/.test(p));
          if (gradPattern) {
            gradeLevel = gradPattern;
          }

          const bookletPattern = parts.find(p => /^[A-Da-d]$/.test(p));
          if (bookletPattern) {
            bookletType = bookletPattern.toUpperCase();
          }

          const remaining = parts.filter((_, idx) => idx !== numberPartIdx && parts[idx] !== gradPattern && parts[idx] !== bookletPattern);
          if (remaining.length > 0) {
            const namePart = remaining.find(p => /^[A-Za-züıöşçĞÜŞÖÇİa-z\s]+$/.test(p));
            if (namePart) {
              studentName = namePart;
            }
            const answerPart = remaining.find(p => p !== namePart && p.length > 3 && /^[A-Ea-e\s\-*]+$/.test(p));
            if (answerPart) {
              answers = answerPart.toUpperCase();
            }

            if (!studentName && remaining[0]) studentName = remaining[0];
            if (!answers && remaining[1]) answers = remaining[1].toUpperCase();
          }
        } else {
          // 2. Fixed-width or space-separated fallback
          const parts = trimmedLine.split(/\s{2,}/).map(p => p.trim()).filter(p => p);
          if (parts.length >= 3) {
            if (/^\d+/.test(parts[0])) {
              studentNumber = parts[0];
            } else {
              studentName = parts[0];
            }

            if (studentNumber) {
              if (/^(9|10|11|12|[1-4])$/.test(parts[1]) || (parts[1].length <= 5 && /\d/.test(parts[1]))) {
                gradeLevel = parts[1];
                if (parts[2] && /^[A-D]$/i.test(parts[2])) {
                  bookletType = parts[2].toUpperCase();
                  studentName = parts[3] || "";
                  answers = parts[4] || "";
                } else {
                  studentName = parts[2] || "";
                  bookletType = (parts[3] && /^[A-D]$/i.test(parts[3])) ? parts[3].toUpperCase() : "";
                  answers = parts[4] || parts[3] || "";
                }
              } else {
                studentName = parts[1];
                bookletType = parts.find(p => /^[A-D]$/i.test(p))?.toUpperCase() || "";
                answers = parts[parts.length - 1] || "";
              }
            }
          } else {
            // Simple space separation fallback
            const singleParts = trimmedLine.split(/\s+/).map(p => p.trim());
            if (singleParts.length >= 3) {
              if (/^\d+$/.test(singleParts[0])) studentNumber = singleParts[0];
              const gIdx = singleParts.findIndex(p => /^(9|10|11|12|[1-4])$/.test(p));
              if (gIdx !== -1) gradeLevel = singleParts[gIdx];
              const bIdx = singleParts.findIndex(p => /^[AB]$/i.test(p));
              if (bIdx !== -1) {
                bookletType = singleParts[bIdx].toUpperCase();
              }
              const last = singleParts[singleParts.length - 1];
              if (last.length > 3 && /^[A-E\-]+$/i.test(last)) {
                answers = last.toUpperCase();
              }
              const nameParts = singleParts.filter((p, idx) => {
                if (idx === 0 && studentNumber) return false;
                if (idx === gIdx) return false;
                if (idx === bIdx) return false;
                if (p === last && answers) return false;
                return true;
              });
              studentName = nameParts.join(" ");
            }
          }
        }
      }

      const cleanNo = (() => {
        const raw = studentNumber.trim();
        if (!raw) return "";
        const processed = raw.replace(/^0+/, "");
        return processed || "0";
      })();

      const cleanGrade = gradeLevel.trim().replace(/^-\s*/, "");

      parsed.push({
        id: Math.random().toString(36).substring(2, 9),
        studentNumber: cleanNo,
        gradeLevel: cleanGrade,
        bookletType: bookletType.trim().toUpperCase(),
        studentName: studentName.trim(),
        answers: answers.trim().toUpperCase(),
        rawLine: line
      });
    }

    return parsed;
  };

  const handleTxtFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!txtUploadOption) {
      showToast("Lütfen dosya yüklemek için önce seçeneklerden birini belirleyin!");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const parsed = parseTxtFileContents(text);
      
      if (txtUploadOption === "replace") {
        setStudentRecords(parsed);
        showToast(`Önceki tüm veriler silindi ve ${parsed.length} yeni öğrenci bilgisi başarıyla yüklendi.`);
      } else if (txtUploadOption === "append") {
        setStudentRecords([...studentRecords, ...parsed]);
        showToast(`${parsed.length} yeni öğrenci bilgisi mevcut listenin üzerine başarıyla kaydedildi.`);
      }
    };
    reader.readAsText(file, "windows-1254");
    e.target.value = ""; // reset
  };

  const saveStudentRecords = (updatedRecords: any[]) => {
    onUpdateExam({
      ...exam,
      studentTxtRecords: updatedRecords
    });
    setStudentRecords(updatedRecords);
    showToast("Öğrenci bilgileri başarıyla sınav üzerine kaydedildi.");
  };

  const handleAddEmptyStudent = () => {
    const newStudent = {
      id: Math.random().toString(36).substring(2, 9),
      studentNumber: "",
      gradeLevel: "",
      bookletType: "",
      studentName: "",
      answers: "",
      rawLine: ""
    };
    setStudentRecords([...studentRecords, newStudent]);
  };

  const handleUpdateStudentField = (id: string, field: string, value: string) => {
    const updated = studentRecords.map((rec) => {
      if (rec.id === id) {
        return { ...rec, [field]: value };
      }
      return rec;
    });
    setStudentRecords(updated);
  };

  const handleDeleteStudent = (id: string) => {
    const filtered = studentRecords.filter(rec => rec.id !== id);
    setStudentRecords(filtered);
    setSelectedStudentRecords(prev => prev.filter(rId => rId !== id));
  };

  const handleDeleteSelectedStudents = () => {
    if (selectedStudentRecords.length === 0) return;
    if (window.confirm(`${selectedStudentRecords.length} öğrenci kaydını silmek istediğinize emin misiniz?`)) {
       const filtered = studentRecords.filter(rec => !selectedStudentRecords.includes(rec.id));
       setStudentRecords(filtered);
       setSelectedStudentRecords([]);
    }
  };

  const examStructure = exam.examStructure || [];
  const activeTest = examStructure[activeTestIndex];
  const activeSubject = activeTest?.subjects?.[activeSubjectIndex];
  const questionCount = activeSubject?.count || 0;

  // Initialize questions if needed
  const questions = exam.questions || {};
  // structure: { [subjectName]: { [index]: { imageUrl, fileName, grade, unit, topic, outcome } } }

  const findDuplicateQuestionContent = (fileName: string, subjectName: string) => {
    for (const dExam of allExams) {
      if (dExam.id === exam.id) continue;
      const dQuestions = dExam.questions || {};
      const subjectQuestions = dQuestions[subjectName] || {};
      for (const qIndex in subjectQuestions) {
        if (subjectQuestions[qIndex]?.fileName === fileName) {
          return { examName: dExam.examName, questionNumber: parseInt(qIndex) + 1 };
        }
      }
    }
    const subjectQuestions = (exam.questions || {})[subjectName] || {};
    for (const qIndex in subjectQuestions) {
       if (subjectQuestions[qIndex]?.fileName === fileName) {
          return { examName: exam.examName, questionNumber: parseInt(qIndex) + 1 };
       }
    }
    return null;
  };

  const handleQuestionClick = (index: number) => {
    setActiveQuestion({
      testIndex: activeTestIndex,
      subjectIndex: activeSubjectIndex,
      questionIndex: index,
    });
  };

  const handleModalClose = () => {
    setActiveQuestion(null);
  };

  const [selectedBankFolderId, setSelectedBankFolderId] = useState<string | null>(null);

  const currentSubjectName =
    examStructure[activeTestIndex]?.subjects[activeSubjectIndex]?.name || "";

  // Fetch Curriculum Data from LocalStorage
  const getGradeString = (gl: string) => {
    if (gl === "YKS" || gl === "12") return "12. Sınıf";
    return `${gl}. Sınıf`;
  };

  const getCurriculumData = () => {
    try {
      const saved = localStorage.getItem("curriculumData");
      if (saved) {
        const parsed = JSON.parse(saved);
        const gradeKey = getGradeString(exam.gradeLevel);
        const subjectKey = currentSubjectName;
        if (gradeKey && subjectKey && parsed[gradeKey] && parsed[gradeKey][subjectKey]) {
           const units = parsed[gradeKey][subjectKey];
           return units.map((u: any) => ({
             id: u.id || `unit-${u.name}`,
             name: u.name,
             topics: (u.topics || []).map((t: any) => ({
               id: t.id || `topic-${t.name}`,
               name: t.name,
               outcomes: (t.outcomes || []).map((o: any) => ({ id: o.id || `outcome-${o.name}`, name: o.name }))
             }))
           }));
        }
      }
    } catch(e) {}
    
    // Fallback Mock Curriculum Data (Tree Structure) if not found
    return [
      {
        id: "mock-unit-1",
        name: "1. Ünite: Sayılar ve İşlemler",
        topics: [
          {
            id: "mock-topic-1-1",
            name: "1.1. Tam Sayılar",
            outcomes: [
              { id: "mock-out-1", name: "1.1.1. Tam sayılarla çarpma ve bölme işlemlerini yapar." },
              { id: "mock-out-2", name: "1.1.2. Tam sayıların kendileri ile tekrarlı çarpımını üslü nicelik olarak ifade eder." },
            ],
          },
          {
            id: "mock-topic-1-2",
            name: "1.2. Rasyonel Sayılar",
            outcomes: [
              { id: "mock-out-3", name: "1.2.1. Rasyonel sayıları tanır ve sayı doğrusunda gösterir." },
              { id: "mock-out-4", name: "1.2.2. Rasyonel sayıları ondalık gösterimle ifade eder." },
            ],
          },
        ],
      },
      {
        id: "mock-unit-2",
        name: "2. Ünite: Cebir",
        topics: [
          {
            id: "mock-topic-2-1",
            name: "2.1. Cebirsel İfadeler",
            outcomes: [
              { id: "mock-out-5", name: "2.1.1. Cebirsel ifadelerle toplama ve çıkarma işlemleri yapar." },
              { id: "mock-out-6", name: "2.1.2. Bir doğal sayı ile bir cebirsel ifadeyi çarpar." },
            ],
          },
          {
            id: "mock-topic-2-2",
            name: "2.2. Eşitlik ve Denklem",
            outcomes: [
              { id: "mock-out-7", name: "2.2.1. Eşitliğin korunumu ilkesini anlar." },
              { id: "mock-out-8", name: "2.2.2. Birinci dereceden bir bilinmeyenli denklemleri çözer." },
            ],
          },
        ],
      },
      {
        id: "mock-unit-3",
        name: "3. Ünite: Geometri",
        topics: [
          {
            id: "mock-topic-3-1",
            name: "3.1. Çokgenler",
            outcomes: [
              { id: "mock-out-9", name: "3.1.1. Düzgün çokgenlerin özelliklerini keşfeder." },
              { id: "mock-out-10", name: "3.1.2. Çokgenlerin alanlarını hesaplar." },
            ],
          },
        ],
      },
    ];
  };

  const curriculumTree = getCurriculumData();

  const handleSelectFromBank = (imgUrl: string) => {
    if (!activeQuestion) return;
    const { subjectName, qIndex } = activeQuestion;
    const newQuestions = { ...questions };
    if (!newQuestions[currentSubjectName]) newQuestions[currentSubjectName] = {};
    if (!newQuestions[currentSubjectName][activeQuestion.questionIndex])
      newQuestions[currentSubjectName][activeQuestion.questionIndex] = {};
    
    newQuestions[currentSubjectName][activeQuestion.questionIndex].imageUrl = imgUrl;

    // Resolve curriculum from selected folder id
    if (selectedBankFolderId) {
      let foundUnit = "";
      let foundTopic = "";
      let foundOutcome = "";
      
      for (const u of curriculumTree) {
        if (u.id === selectedBankFolderId) {
          foundUnit = u.name;
          break;
        }
        for (const t of u.topics) {
          if (t.id === selectedBankFolderId) {
            foundUnit = u.name;
            foundTopic = t.name;
            break;
          }
          for (const o of t.outcomes) {
            if (o.id === selectedBankFolderId) {
              foundUnit = u.name;
              foundTopic = t.name;
              foundOutcome = o.name;
              break;
            }
          }
          if (foundUnit) break;
        }
        if (foundUnit) break;
      }
      
      if (foundUnit) newQuestions[currentSubjectName][activeQuestion.questionIndex].unit = foundUnit;
      if (foundTopic) newQuestions[currentSubjectName][activeQuestion.questionIndex].topic = foundTopic;
      if (foundOutcome) newQuestions[currentSubjectName][activeQuestion.questionIndex].outcome = foundOutcome;
    }

    const updatedExam = { ...exam, questions: newQuestions };
    onUpdateExam(updatedExam);
    setShowFolderModal(false);
  };

  const handlePrevQuestion = () => {
    if (!activeQuestion) return;
    if (activeQuestion.questionIndex > 0) {
      setActiveQuestion({
        ...activeQuestion,
        questionIndex: activeQuestion.questionIndex - 1,
      });
    }
  };

  const handleNextQuestion = () => {
    if (!activeQuestion) return;
    if (activeQuestion.questionIndex < questionCount - 1) {
      setActiveQuestion({
        ...activeQuestion,
        questionIndex: activeQuestion.questionIndex + 1,
      });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (
      !activeQuestion ||
      !e.target.files ||
      e.target.files.length === 0 ||
      !activeSubject
    )
      return;
    const file = e.target.files[0];

    const duplicate = findDuplicateQuestionContent(file.name, activeSubject.name);

    const imageUrl = await readAsDataURL(file);
    const subjectName = activeSubject.name;
    const qIndex = activeQuestion.questionIndex;

    const newQuestions = { ...questions };
    if (!newQuestions[subjectName]) newQuestions[subjectName] = {};
    if (!newQuestions[subjectName][qIndex])
      newQuestions[subjectName][qIndex] = {};

    newQuestions[subjectName][qIndex].imageUrl = imageUrl;
    newQuestions[subjectName][qIndex].fileName = file.name;
    if (duplicate) {
      newQuestions[subjectName][qIndex].duplicateMessage = `Bu soru (${duplicate.examName}) adlı denemede ${duplicate.questionNumber}. soru olarak kullanılmıştır.`;
    } else {
      delete newQuestions[subjectName][qIndex].duplicateMessage;
    }

    const updatedExam = { ...exam, questions: newQuestions };
    onUpdateExam(updatedExam);
    showToast("Soru başarıyla kaydedildi.");
  };

  const handleBulkFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    if (!e.target.files || e.target.files.length === 0 || !activeSubject)
      return;

    const allFiles = Array.from(e.target.files) as File[];
    let files: File[] = allFiles;
    if (allFiles.length > 100) {
      alert("En fazla 100 soru tek seferde yüklenebilir. Sadece ilk 100 soru işlenecek.");
      files = allFiles.slice(0, 100);
    }

    // Clear the input so the same files can be selected again if needed
    e.target.value = "";

    const subjectName = activeSubject.name;
    const newQuestions = JSON.parse(JSON.stringify(questions)); // Deep copy
    if (!newQuestions[subjectName]) newQuestions[subjectName] = {};

    let currentFileIndex = 0;
    let duplicateCount = 0;

    let availableSlots = 0;
    for (let i = 0; i < questionCount; i++) {
      if (!newQuestions[subjectName][i]?.imageUrl) availableSlots++;
    }
    const filesToProcessCount = Math.min(files.length, availableSlots);
    setUploadProgress({ current: 0, total: filesToProcessCount });

    for (let i = 0; i < questionCount && currentFileIndex < files.length; i++) {
      if (!newQuestions[subjectName][i]?.imageUrl) {
        let fileProcessed = false;

        while (!fileProcessed && currentFileIndex < files.length) {
          const fileToUpload = files[currentFileIndex];
          const duplicate = findDuplicateQuestionContent(fileToUpload.name, subjectName);
          const imageUrl = await readAsDataURL(fileToUpload);
          if (!newQuestions[subjectName][i])
            newQuestions[subjectName][i] = {};
          newQuestions[subjectName][i].imageUrl = imageUrl;
          newQuestions[subjectName][i].fileName = fileToUpload.name;
          if (duplicate) {
            newQuestions[subjectName][i].duplicateMessage = `Bu soru (${duplicate.examName}) adlı denemede ${duplicate.questionNumber}. soru olarak kullanılmıştır.`;
          } else {
            delete newQuestions[subjectName][i].duplicateMessage;
          }
          currentFileIndex++;
          setUploadProgress({ current: currentFileIndex, total: filesToProcessCount });
          fileProcessed = true;
        }
      }
    }

    if (currentFileIndex < files.length) {
      alert(`Uyarı: Seçilen soru sayısı (${files.length}) planlanan boş soru alanından daha fazla. Fazla olan ${files.length - currentFileIndex} soru yüklenemedi.`);
    }

    if (duplicateCount > 0) {
      alert(
        `Uyarı: Daha önce bu ders için yüklenmiş olan ${duplicateCount} soru tekrar yüklenemediği için atlandı.`,
      );
    }

    const updatedExam = { ...exam, questions: newQuestions };
    onUpdateExam(updatedExam);
    setUploadProgress(null);
    showToast("Sorular veritabanına başarıyla kaydedildi.");
  };

  const handleDeleteQuestion = () => {
    if (!activeQuestion || !activeSubject) return;
    const subjectName = activeSubject.name;
    const qIndex = activeQuestion.questionIndex;

    const newQuestions = { ...questions };
    if (newQuestions[subjectName] && newQuestions[subjectName][qIndex]) {
      newQuestions[subjectName][qIndex] = {};
    }
    const updatedExam = { ...exam, questions: newQuestions };
    onUpdateExam(updatedExam);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleBookletCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>, booklet: string) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    const imageUrl = await readAsDataURL(file);
    const newBookletCovers = { ...(exam.bookletCovers || {}) };
    newBookletCovers[booklet] = imageUrl;
    onUpdateExam({ ...exam, bookletCovers: newBookletCovers });
    e.target.value = "";
  };

  const handleDeleteBookletCover = (booklet: string) => {
    const newBookletCovers = { ...(exam.bookletCovers || {}) };
    delete newBookletCovers[booklet];
    onUpdateExam({ ...exam, bookletCovers: newBookletCovers });
  };

  const updateQuestionData = (field: string, value: any) => {
    if (!activeQuestion || !activeSubject) return;
    const subjectName = activeSubject.name;
    const qIndex = activeQuestion.questionIndex;

    const newQuestions = { ...questions };
    if (!newQuestions[subjectName]) newQuestions[subjectName] = {};
    if (!newQuestions[subjectName][qIndex])
      newQuestions[subjectName][qIndex] = {};

    newQuestions[subjectName][qIndex][field] = value;

    const updatedExam = { ...exam, questions: newQuestions };
    onUpdateExam(updatedExam);
  };

  const [expandedUnit, setExpandedUnit] = useState<string | null>(null);
  const [expandedTopic, setExpandedTopic] = useState<string | null>(null);

  React.useEffect(() => {
    if (activeQuestion && activeSubject) {
      const qIndex = activeQuestion.questionIndex;
      const qData = questions[activeSubject.name]?.[qIndex] || {};
      if (qData.unit) setExpandedUnit(qData.unit);
      else setExpandedUnit(null);
      
      if (qData.topic) setExpandedTopic(qData.topic);
      else setExpandedTopic(null);
    }
  }, [activeQuestion?.questionIndex, activeQuestion?.subjectIndex, activeQuestion?.testIndex]);

  const handleCurriculumSelect = (
    unit: string,
    topic?: string,
    outcome?: string,
  ) => {
    if (!activeQuestion || !activeSubject) return;
    const subjectName = activeSubject.name;
    const qIndex = activeQuestion.questionIndex;

    const newQuestions = { ...questions };
    if (!newQuestions[subjectName]) newQuestions[subjectName] = {};
    if (!newQuestions[subjectName][qIndex])
      newQuestions[subjectName][qIndex] = {};

    newQuestions[subjectName][qIndex].unit = unit;
    newQuestions[subjectName][qIndex].topic = topic || "";
    newQuestions[subjectName][qIndex].outcome = outcome || "";

    const updatedExam = { ...exam, questions: newQuestions };
    onUpdateExam(updatedExam);
  };

  const updateQuestionDataAtIndex = (qIndex: number, field: string, value: any) => {
    if (!activeSubject) return;
    const subjectName = activeSubject.name;

    const newQuestions = { ...questions };
    if (!newQuestions[subjectName]) newQuestions[subjectName] = {};
    if (!newQuestions[subjectName][qIndex])
      newQuestions[subjectName][qIndex] = {};

    newQuestions[subjectName][qIndex][field] = value;

    const updatedExam = { ...exam, questions: newQuestions };
    onUpdateExam(updatedExam);
  };

  const handleCurriculumSelectAtIndex = (
    qIndex: number,
    unit: string,
    topic?: string,
    outcome?: string,
  ) => {
    if (!activeSubject) return;
    const subjectName = activeSubject.name;

    const newQuestions = { ...questions };
    if (!newQuestions[subjectName]) newQuestions[subjectName] = {};
    if (!newQuestions[subjectName][qIndex])
      newQuestions[subjectName][qIndex] = {};

    newQuestions[subjectName][qIndex].unit = unit;
    newQuestions[subjectName][qIndex].topic = topic || "";
    newQuestions[subjectName][qIndex].outcome = outcome || "";

    const updatedExam = { ...exam, questions: newQuestions };
    onUpdateExam(updatedExam);
  };

  const getFlatCurriculumOptions = () => {
    const list: { label: string; unit: string; topic?: string; outcome?: string }[] = [];
    curriculumTree.forEach((unit: any) => {
      list.push({ label: `[Ünite] ${unit.name}`, unit: unit.name });
      if (unit.topics) {
        unit.topics.forEach((topic: any) => {
          list.push({ label: `  • [Konu] ${topic.name}`, unit: unit.name, topic: topic.name });
          if (topic.outcomes) {
            topic.outcomes.forEach((out: any) => {
              list.push({ label: `    - [Kazanım] ${out.name}`, unit: unit.name, topic: topic.name, outcome: out.name });
            });
          }
        });
      }
    });
    return list;
  };

  const generateAnswerKeyData = () => {
    const structure = exam.examStructure || [];
    const qData = exam.questions || {};
    
    const getAnswer = (subjectName: string, index: number) => {
      const q = qData[subjectName]?.[index];
      if (!q) return "-";
      if (q.correctAnswer && ["A", "B", "C", "D", "E"].includes(q.correctAnswer.toUpperCase())) {
        return q.correctAnswer.toUpperCase();
      }
      if (!q.fileName) return "-";
      const dotIndex = q.fileName.lastIndexOf('.');
      if (dotIndex === -1) return "-";
      const lastChar = q.fileName.slice(dotIndex - 1, dotIndex).toUpperCase();
      if (["A", "B", "C", "D", "E"].includes(lastChar)) {
         return lastChar;
      }
      return "-";
    };

    const aBooklet: any = {};
    const bBooklet: any = {};
    
    structure.forEach((test: any) => {
      const aTestAnswers: string[] = [];
      const bTestAnswers: string[] = [];
      
      test.subjects.forEach((subj: any) => {
        const subjAnsA: string[] = [];
        const subjAnsB: string[] = [];
        
        for(let i=0; i < subj.count; i++) {
          subjAnsA.push(getAnswer(subj.name, i));
        }
        
        for(let i=0; i < subj.count; i++) {
          if (exam.examSource === "Basılı Yayın") {
            const originalQuestionIdx = getPrintedQuestionIndex(exam, "B", i + 1, subj.name, subj.count);
            subjAnsB.push(getAnswer(subj.name, originalQuestionIdx));
          } else {
            subjAnsB.push(subjAnsA[subj.count - 1 - i]);
          }
        }
        
        aTestAnswers.push(...subjAnsA);
        bTestAnswers.push(...subjAnsB);
      });

      aBooklet[test.testName] = aTestAnswers;
      bBooklet[test.testName] = bTestAnswers;
    });

    return { aBooklet, bBooklet, structure };
  };

  const handleDownloadPDF = async () => {
    showToast("Türkçe yazı tipleri hazırlanıyor, lütfen bekleyin...");
    const { aBooklet, bBooklet, structure } = generateAnswerKeyData();
    const doc = new jsPDF('p', 'mm', 'a4');
    
    const hasRoboto = await setupTurkishFonts(doc);
    const fontName = hasRoboto ? "Roboto" : "helvetica";

    const drawBlock = (startX: number, startY: number, title: string, bookData: any) => {
        // Draw elegant white card container
        doc.setFillColor(255, 255, 255);
        doc.rect(startX, startY, 95, 140, 'F');
        
        // Draw the main card border
        doc.setDrawColor(203, 213, 225); // Slate-300
        doc.setLineWidth(0.2);
        doc.rect(startX, startY, 95, 140, 'S');

        // Draw card header banner based on booklet type (A -> Indigo, B -> Teal)
        const isA = title.includes("A");
        if (isA) {
            doc.setFillColor(79, 70, 229); // Indigo-600
        } else {
            doc.setFillColor(13, 148, 136); // Teal-600
        }
        doc.rect(startX, startY, 95, 11, 'F');

        // Header text inside banner
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(9);
        doc.setFont(fontName, "bold");
        doc.text(`${exam.examName.toUpperCase()} - ${title}`, startX + 5, startY + 7);

        let py = startY + 18;
        structure.forEach((test: any) => {
            // Draw a tiny stylish left accent stripe for each subject
            if (isA) {
                doc.setFillColor(79, 70, 229);
            } else {
                doc.setFillColor(13, 148, 136);
            }
            doc.rect(startX + 4, py - 3, 1.5, 4, 'F');

            // Subject Header
            doc.setTextColor(15, 23, 42); // Slate-900
            doc.setFontSize(8.5);
            doc.setFont(fontName, "bold");
            doc.text(test.testName.toUpperCase(), startX + 7, py);
            
            // Draw subtle separator line
            doc.setDrawColor(241, 245, 249); // Slate-100
            doc.setLineWidth(0.15);
            doc.line(startX + 4, py + 1.2, startX + 91, py + 1.2);

            py += 5;
            
            // Render Answer Items horizontal flow
            const answers = bookData[test.testName] || [];
            let col = 0;
            let row = 0;
            answers.forEach((ans: string, idx: number) => {
                const itemX = startX + 4 + (col * 9.0);
                const itemY = py + (row * 4.5);
                
                // Number in slate gray regular
                doc.setTextColor(100, 116, 139); // Slate-500
                doc.setFont(fontName, "normal");
                doc.setFontSize(7.5);
                doc.text(`${idx + 1}.`, itemX, itemY);
                
                // Answer state in strong bold
                doc.setTextColor(15, 23, 42); // Slate-900
                doc.setFont(fontName, "bold");
                doc.setFontSize(8);
                // Shift answer slightly to the right of the index dot
                const numWidth = doc.getTextWidth(`${idx + 1}.`);
                doc.text(ans, itemX + numWidth + 0.5, itemY);

                col++;
                if (col === 10) {
                    col = 0;
                    row++;
                }
            });
            const rowCount = Math.ceil(answers.length / 10);
            py += (rowCount > 0 ? (rowCount * 4.5) : 0) + 3;
        });
    };

    // Draw A and B booklets
    drawBlock(8, 8, "A KİTAPÇIĞI", aBooklet);
    drawBlock(106, 8, "B KİTAPÇIĞI", bBooklet);
    drawBlock(8, 150, "A KİTAPÇIĞI", aBooklet);
    drawBlock(106, 150, "B KİTAPÇIĞI", bBooklet);

    // Draw premium dashed cutting helpers for print cutting
    doc.setDrawColor(148, 163, 184); // Slate-400
    doc.setLineWidth(0.15);
    doc.setLineDashPattern([3, 3], 0);
    // Horizontal cut line (middle of page height)
    doc.line(4, 148.5, 206, 148.5);
    // Vertical cut line (middle of page width)
    doc.line(103.5, 4, 103.5, 292);
    // Reset line dash
    doc.setLineDashPattern([], 0);

    doc.save(`${exam.examName}_Cevap_Anahtari.pdf`);
    showToast("Cevap anahtarı PDF'i indirildi!");
  };

  const handleSendWhatsApp = () => {
    const { aBooklet, bBooklet, structure } = generateAnswerKeyData();
    let text = `*${exam.examName} Cevap Anahtarı*\n\n`;
    text += `*A KİTAPÇIĞI*\n`;
    structure.forEach((test: any) => {
      text += `_${test.testName}_\n`;
      const answers = aBooklet[test.testName];
      let ansStr = "";
      answers.forEach((ans: string, idx: number) => {
        ansStr += `${idx + 1}-${ans} `;
        if ((idx + 1) % 5 === 0) ansStr += "\n";
      });
      text += ansStr + "\n";
    });

    text += `\n*B KİTAPÇIĞI*\n`;
    structure.forEach((test: any) => {
      text += `_${test.testName}_\n`;
      const answers = bBooklet[test.testName];
      let ansStr = "";
      answers.forEach((ans: string, idx: number) => {
        ansStr += `${idx + 1}-${ans} `;
        if ((idx + 1) % 5 === 0) ansStr += "\n";
      });
      text += ansStr + "\n";
    });

    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
  };

  const handleDownloadExamPDF = async () => {
    const bookletKeys = exam.bookletType ? exam.bookletType.split("-").map((s: string) => s.trim()) : ["A"];
    showToast(`Türkçe yazı tipleri hazırlanıyor, ${bookletKeys.length} adet sınav kitapçığı oluşturuluyor...`);

    for (const bookletKey of bookletKeys) {
      const doc = new jsPDF('p', 'mm', 'a4');
      let pageNum = 1;
      let colIndex = 0; // 0 or 1
      let py = 0; // current Y position

      const pageWidth = 210;
      const pageHeight = 297;
      const marginY = 15;
      const marginX = 10;
      const colWidth = 90;
      const colSpace = 10;
      const lineX = marginX + colWidth + (colSpace / 2);

      const hasRoboto = await setupTurkishFonts(doc);
      const fontName = hasRoboto ? "Roboto" : "helvetica";

      const drawPageExtras = (isFirstPageOfTest: boolean, testName: string) => {
        // Modern subtle divider line between columns
        doc.setDrawColor(203, 213, 225); // Slate-300
        doc.setLineWidth(0.15);
        doc.line(lineX, marginY, lineX, pageHeight - marginY);

        // Elegant Footer
        doc.setFont(fontName, "normal");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139); // Slate-500
        doc.text(`—  ${pageNum}  —`, pageWidth / 2, pageHeight - 8, { align: 'center' });
        
        // Left and right footer branding metadata
        doc.setFontSize(7.5);
        doc.text(`${exam.examName.toUpperCase()} - KİTAPÇIK: ${bookletKey.toUpperCase()}`, marginX, pageHeight - 8);
        if (exam.publisherName) {
          doc.text(exam.publisherName.toUpperCase(), pageWidth - marginX, pageHeight - 8, { align: 'right' });
        }

        if (isFirstPageOfTest) {
          // High-end academic top test header band
          doc.setFillColor(248, 250, 252); // Slate-50 background
          doc.setDrawColor(79, 70, 229); // Accent border (Indigo)
          doc.setLineWidth(0.5);
          doc.rect(marginX, 15, pageWidth - (marginX * 2), 12, 'FD'); // Filled & Bordered
          
          // Centered bold text
          doc.setTextColor(15, 23, 42); // Slate-900
          doc.setFontSize(10.5);
          doc.setFont(fontName, "bold");
          doc.text(`${testName.toUpperCase()} (${bookletKey.toUpperCase()} KİTAPÇIĞI)`, pageWidth / 2, 22.5, { align: 'center' });
        }
      };

      // 1. Cover Page (If user uploaded one)
      const coverUrl = exam.bookletCovers?.[bookletKey];
      if (coverUrl) {
        try {
          // Wait for Image
          await getImageDimensions(coverUrl);
          doc.addImage(coverUrl, 'JPEG', 0, 0, 210, 297);
          doc.addPage();
          pageNum++;
        } catch (err) {
          console.error(`Booklet ${bookletKey} cover loading error:`, err);
        }
      }

      let isFirstDraw = true;
      let qNumber = 1;
      
      for (const test of exam.examStructure || []) {
        const testName = test.testName;
        if (isFirstDraw) {
           isFirstDraw = false;
           py = 34; // Start right below the header banner
           drawPageExtras(true, testName);
        } else {
           doc.addPage();
           pageNum++;
           colIndex = 0;
           py = 34;
           drawPageExtras(true, testName);
        }

        for (const subj of test.subjects) {
           const subjectName = subj.name;
           const questionsForSubject = exam.questions?.[subjectName] || {};
           
           for (let i = 0; i < subj.count; i++) {
              const qIndexForBooklet = exam.examSource === "Basılı Yayın" ? getPrintedQuestionIndex(exam, bookletKey, i + 1, subj.name, subj.count) : getQuestionIndexForBooklet(bookletKey, i, subj.count);
              const q = questionsForSubject[qIndexForBooklet];
              // default space is 8mm if not set
              const baseGap = exam.questionGaps?.[subjectName] ?? 8;
              
              if (q && q.imageUrl) {
                 try {
                    const dim = await getImageDimensions(q.imageUrl);
                    const imgRatio = dim.height / dim.width;
                    const printWidth = colWidth - 8;
                    const printHeight = printWidth * imgRatio;
                    
                    const requiredHeight = 5 + printHeight + baseGap;
                    
                    if (py + requiredHeight > pageHeight - marginY) {
                       if (colIndex === 0) {
                          colIndex = 1;
                          py = marginY + 3;
                       } else {
                          doc.addPage();
                          pageNum++;
                          colIndex = 0;
                          py = marginY + 3;
                          drawPageExtras(false, testName);
                       }
                    }
                    
                    const px = colIndex === 0 ? marginX : lineX + (colSpace / 2);
                    
                    // Question Badge
                    doc.setFillColor(30, 41, 59); // Slate-800
                    doc.rect(px, py, 6, 6, 'F');
                    
                    doc.setTextColor(255, 255, 255);
                    doc.setFontSize(8);
                    doc.setFont(fontName, "bold");
                    doc.text(qNumber.toString(), px + 3, py + 4.2, { align: 'center' });
                    
                    // Reset colors for text and images
                    doc.setTextColor(15, 23, 42);
                    doc.addImage(q.imageUrl, 'JPEG', px + 8, py, printWidth, printHeight);                  
                    py += printHeight + baseGap;
                 } catch (e) {
                    console.error("Error loading image for pdf", e);
                 }
              } else {
                 const requiredHeight = 22 + baseGap;
                 if (py + requiredHeight > pageHeight - marginY) {
                       if (colIndex === 0) {
                          colIndex = 1;
                          py = marginY + 3;
                       } else {
                          doc.addPage();
                          pageNum++;
                          colIndex = 0;
                          py = marginY + 3;
                          drawPageExtras(false, testName);
                       }
                 }
                 const px = colIndex === 0 ? marginX : lineX + (colSpace / 2);
                 
                 // Question badge in gray style because there is no content yet
                 doc.setFillColor(100, 116, 139); // Slate-500
                 doc.rect(px, py, 6, 6, 'F');
                 
                 doc.setTextColor(255, 255, 255);
                 doc.setFontSize(8);
                 doc.setFont(fontName, "bold");
                 doc.text(qNumber.toString(), px + 3, py + 4.2, { align: 'center' });
                 
                 // Modern dashed placeholder box
                 doc.setDrawColor(203, 213, 225); // Slate-300
                 doc.setLineWidth(0.2);
                 doc.setLineDashPattern([2, 2], 0);
                 doc.rect(px + 8, py, colWidth - 8, 20, 'S');
                 doc.setLineDashPattern([], 0); // reset indicator
  
                 // Center aligned warning text inside the box
                 doc.setTextColor(148, 163, 184); // Slate-400
                 doc.setFont(fontName, "normal");
                 doc.setFontSize(8);
                 doc.text("(Bu soru numarası için soru yüklenmemiştir)", px + 8 + (colWidth - 8) / 2, py + 11.5, { align: 'center' });
                 
                 py += 20 + baseGap;
              }
              qNumber++;
           }
        }
      }
      
      doc.save(`${exam.examName}_Kitapcik_${bookletKey}.pdf`);
    }
    showToast("Tüm sınav kitapçıkları başarıyla oluşturuldu ve indirildi!");
  };

  const handleDownloadSingleBooklet = async (bookletKey: string) => {
    showToast(`Türkçe yazı tipleri hazırlanıyor, ${bookletKey.toUpperCase()} Kitapçığı PDF'i oluşturuluyor...`);
    const doc = new jsPDF('p', 'mm', 'a4');
    let pageNum = 1;
    let colIndex = 0; // 0 or 1
    let py = 0; // current Y position

    const pageWidth = 210;
    const pageHeight = 297;
    const marginY = 15;
    const marginX = 10;
    const colWidth = 90;
    const colSpace = 10;
    const lineX = marginX + colWidth + (colSpace / 2);

    const hasRoboto = await setupTurkishFonts(doc);
    const fontName = hasRoboto ? "Roboto" : "helvetica";

    const drawPageExtras = (isFirstPageOfTest: boolean, testName: string) => {
      // Modern subtle divider line between columns
      doc.setDrawColor(203, 213, 225); // Slate-300
      doc.setLineWidth(0.15);
      doc.line(lineX, marginY, lineX, pageHeight - marginY);

      // Elegant Footer
      doc.setFont(fontName, "normal");
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139); // Slate-500
      doc.text(`—  ${pageNum}  —`, pageWidth / 2, pageHeight - 8, { align: 'center' });
      
      // Left and right footer branding metadata
      doc.setFontSize(7.5);
      doc.text(`${exam.examName.toUpperCase()} - KİTAPÇIK: ${bookletKey.toUpperCase()}`, marginX, pageHeight - 8);
      if (exam.publisherName) {
        doc.text(exam.publisherName.toUpperCase(), pageWidth - marginX, pageHeight - 8, { align: 'right' });
      }

      if (isFirstPageOfTest) {
        // High-end academic top test header band
        doc.setFillColor(248, 250, 252); // Slate-50 background
        doc.setDrawColor(79, 70, 229); // Accent border (Indigo)
        doc.setLineWidth(0.5);
        doc.rect(marginX, 15, pageWidth - (marginX * 2), 12, 'FD'); // Filled & Bordered
        
        // Centered bold text
        doc.setTextColor(15, 23, 42); // Slate-900
        doc.setFontSize(10.5);
        doc.setFont(fontName, "bold");
        doc.text(`${testName.toUpperCase()} (${bookletKey.toUpperCase()} KİTAPÇIĞI)`, pageWidth / 2, 22.5, { align: 'center' });
      }
    };

    // 1. Cover Page (If user uploaded one)
    const coverUrl = exam.bookletCovers?.[bookletKey];
    if (coverUrl) {
      try {
        await getImageDimensions(coverUrl);
        doc.addImage(coverUrl, 'JPEG', 0, 0, 210, 297);
        doc.addPage();
        pageNum++;
      } catch (err) {
        console.error(`Booklet ${bookletKey} cover loading error:`, err);
      }
    }

    let isFirstDraw = true;
    let qNumber = 1;
    
    for (const test of exam.examStructure || []) {
      const testName = test.testName;
      if (isFirstDraw) {
         isFirstDraw = false;
         py = 34; // Start right below the header banner
         drawPageExtras(true, testName);
      } else {
         doc.addPage();
         pageNum++;
         colIndex = 0;
         py = 34;
         drawPageExtras(true, testName);
      }

      for (const subj of test.subjects) {
         const subjectName = subj.name;
         const questionsForSubject = exam.questions?.[subjectName] || {};
         
         for (let i = 0; i < subj.count; i++) {
            const qIndexForBooklet = exam.examSource === "Basılı Yayın" ? getPrintedQuestionIndex(exam, bookletKey, i + 1, subj.name, subj.count) : getQuestionIndexForBooklet(bookletKey, i, subj.count);
            const q = questionsForSubject[qIndexForBooklet];
            const baseGap = exam.questionGaps?.[subjectName] ?? 8;
            
            if (q && q.imageUrl) {
               try {
                  const dim = await getImageDimensions(q.imageUrl);
                  const imgRatio = dim.height / dim.width;
                  const printWidth = colWidth - 8;
                  const printHeight = printWidth * imgRatio;
                  
                  const requiredHeight = 5 + printHeight + baseGap;
                  
                  if (py + requiredHeight > pageHeight - marginY) {
                     if (colIndex === 0) {
                        colIndex = 1;
                        py = marginY + 3;
                     } else {
                        doc.addPage();
                        pageNum++;
                        colIndex = 0;
                        py = marginY + 3;
                        drawPageExtras(false, testName);
                     }
                  }
                  
                  const px = colIndex === 0 ? marginX : lineX + (colSpace / 2);
                  
                  // Question Badge
                  doc.setFillColor(30, 41, 59); // Slate-800
                  doc.rect(px, py, 6, 6, 'F');
                  
                  doc.setTextColor(255, 255, 255);
                  doc.setFontSize(8);
                  doc.setFont(fontName, "bold");
                  doc.text(qNumber.toString(), px + 3, py + 4.2, { align: 'center' });
                  
                  // Reset colors for text and images
                  doc.setTextColor(15, 23, 42);
                  doc.addImage(q.imageUrl, 'JPEG', px + 8, py, printWidth, printHeight);                  
                  py += printHeight + baseGap;
               } catch (e) {
                  console.error("Error loading image for pdf", e);
               }
            } else {
               const requiredHeight = 22 + baseGap;
               if (py + requiredHeight > pageHeight - marginY) {
                     if (colIndex === 0) {
                        colIndex = 1;
                        py = marginY + 3;
                     } else {
                        doc.addPage();
                        pageNum++;
                        colIndex = 0;
                        py = marginY + 3;
                        drawPageExtras(false, testName);
                     }
               }
               const px = colIndex === 0 ? marginX : lineX + (colSpace / 2);
               
               // Question badge in gray style
               doc.setFillColor(100, 116, 139); // Slate-500
               doc.rect(px, py, 6, 6, 'F');
               
               doc.setTextColor(255, 255, 255);
               doc.setFontSize(8);
               doc.setFont(fontName, "bold");
               doc.text(qNumber.toString(), px + 3, py + 4.2, { align: 'center' });
               
               // Modern dashed placeholder box
               doc.setDrawColor(203, 213, 225); // Slate-300
               doc.setLineWidth(0.2);
               doc.setLineDashPattern([2, 2], 0);
               doc.rect(px + 8, py, colWidth - 8, 20, 'S');
               doc.setLineDashPattern([], 0); // reset indicator

               // Center aligned warning text inside the box
               doc.setTextColor(148, 163, 184); // Slate-400
               doc.setFont(fontName, "normal");
               doc.setFontSize(8);
               doc.text("(Bu soru numarası için soru yüklenmemiştir)", px + 8 + (colWidth - 8) / 2, py + 11.5, { align: 'center' });
               
               py += 20 + baseGap;
            }
            qNumber++;
         }
      }
    }
    
    doc.save(`${exam.examName}_Kitapcik_${bookletKey}.pdf`);
    showToast(`${bookletKey.toUpperCase()} Kitapçığı PDF'i başarıyla indirildi!`);
  };

  const [previewBookletKey, setPreviewBookletKey] = useState<string | null>(null);

  const currentQuestionData =
    currentSubjectName && activeQuestion
      ? questions[currentSubjectName]?.[activeQuestion.questionIndex] || {}
      : {};

  return (
    <div className="space-y-6">
      {activeTab === "questions" ? (
      <div className="bg-white border rounded-3xl p-4 shadow-sm flex flex-col md:flex-row gap-4">
        {/* Test and Subject Selectors */}
        <div className="w-full md:w-64 shrink-0 space-y-4 border-r pr-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Test
            </label>
            <div className="space-y-1.5">
              {examStructure.map((test: any, i: number) => {
                const isActiveTest = activeTestIndex === i;
                const isMultiSubject = test.testName.toLowerCase().includes("sosyal") || test.testName.toLowerCase().includes("fen");
                return (
                  <div key={i} className="space-y-1">
                    <button
                      className={`w-full text-left px-3 py-2 text-sm font-bold rounded-xl transition-all cursor-pointer ${isActiveTest ? "bg-green-100 text-green-800 border-l-4 border-green-600 pl-2" : "hover:bg-slate-50 text-slate-600"}`}
                      onClick={() => {
                        setActiveTestIndex(i);
                        setActiveSubjectIndex(0);
                      }}
                    >
                      {test.testName}
                    </button>
                    {isActiveTest && isMultiSubject && (
                      <div className="pl-4 py-1 space-y-1.5 my-1 border-l-2 border-green-200 ml-2 animate-in fade-in duration-200">
                        {test.subjects.map((sub: any, subIdx: number) => {
                          const isSelectedSub = activeSubjectIndex === subIdx;
                          return (
                            <button
                              key={subIdx}
                              className={`w-full text-left px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${isSelectedSub ? "bg-green-100 text-green-850 font-bold border-l-2 border-green-600 pl-2" : "hover:bg-slate-50 text-slate-500"}`}
                              onClick={() => setActiveSubjectIndex(subIdx)}
                            >
                              {sub.name}{" "}
                              <span className="text-[10px] text-slate-400 font-normal">
                                ({sub.count} Soru)
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          {activeTest && !(activeTest.testName.toLowerCase().includes("sosyal") || activeTest.testName.toLowerCase().includes("fen")) && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                Ders
              </label>
              <div className="space-y-1">
                {activeTest.subjects.map((sub: any, i: number) => (
                  <button
                    key={i}
                    className={`w-full text-left px-3 py-2 text-sm font-semibold rounded-xl transition-colors ${activeSubjectIndex === i ? "bg-green-100 text-green-850 font-bold border-l-4 border-green-600 pl-2" : "hover:bg-slate-50 text-slate-600"}`}
                    onClick={() => setActiveSubjectIndex(i)}
                  >
                    {sub.name}{" "}
                    <span className="text-xs text-slate-400 font-normal">
                      ({sub.count} Soru)
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Questions Grid */}
        <div className="flex-1">
          <div className="flex justify-between items-center mb-4 flex-wrap gap-4">
            <h3 className="text-lg font-bold text-slate-800">
              {activeSubject?.name} Soruları
            </h3>

            {exam.examSource !== "Basılı Yayın" && (
              <div className="flex gap-3 items-center flex-wrap">
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Öğretmen:</span>
                  <select 
                    className="bg-transparent text-sm font-semibold text-slate-700 outline-none w-48 cursor-pointer"
                    value={selectedTeacherId}
                    onChange={(e) => setSelectedTeacherId(e.target.value)}
                  >
                    <option value="">Seçiniz</option>
                    {teachers
                      .filter(t => t.branch?.toLowerCase().includes(currentSubjectName?.toLowerCase()) || currentSubjectName?.toLowerCase().includes(t.branch?.toLowerCase()))
                      .map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                    <option disabled>──────────</option>
                    {teachers
                      .filter(t => !(t.branch?.toLowerCase().includes(currentSubjectName?.toLowerCase()) || currentSubjectName?.toLowerCase().includes(t.branch?.toLowerCase())))
                      .map(t => (
                        <option key={t.id} value={t.id}>{t.name} ({t.branch})</option>
                    ))}
                  </select>
                  <button
                    onClick={() => setShowTeacherMessageModal(true)}
                    disabled={!selectedTeacherId}
                    className="px-3 py-1 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-xs font-bold transition-colors"
                  >
                    Link Gönder
                  </button>
                </div>

                <div className="relative">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    ref={bulkFileInputRef}
                    onChange={handleBulkFileUpload}
                  />
                  <button
                    onClick={() => bulkFileInputRef.current?.click()}
                    className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2 rounded-xl transition-all text-xs cursor-pointer shadow-sm"
                  >
                    <UploadCloud className="w-4 h-4" />
                    Ders İçin Toplu Soru Yükle
                  </button>
                </div>
              </div>
            )}
          </div>
          {exam.examSource === "Basılı Yayın" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-4">
              {Array.from({ length: questionCount }).map((_, i) => {
                const qData = questions[activeSubject?.name]?.[i];
                const bookletKeys = (exam.bookletType ? exam.bookletType.split("-").map((s: string) => s.trim().toUpperCase()) : ["A"]);
                const otherBooklets = bookletKeys.filter((k: string) => k !== "A");
                const isConfigured = !!qData?.outcome && !!qData?.correctAnswer;

                return (
                  <div 
                    key={i} 
                    className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 bg-white border border-slate-200 hover:border-green-400 p-3 rounded-2xl shadow-xs transition-all duration-300 relative"
                  >
                    {/* Part 1: Question No & Answers */}
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`w-8 h-8 rounded-xl font-extrabold flex items-center justify-center text-xs border shrink-0 ${isConfigured ? "bg-green-50 border-green-200 text-green-700" : "bg-red-50 border-red-105 text-red-700"}`}>
                        {i + 1}
                      </span>
                      <div className="flex gap-0.5 bg-slate-50 p-0.5 rounded-lg border border-slate-100">
                        {["A", "B", "C", "D", "E"].map((opt) => {
                          const isSelected = qData?.correctAnswer?.toUpperCase() === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                updateQuestionDataAtIndex(i, "correctAnswer", opt);
                              }}
                              className={`w-6 h-6 rounded font-black text-[10px] flex items-center justify-center transition-all ${
                                isSelected
                                  ? "bg-green-100 border border-green-300 text-green-700 shadow-xs scale-105"
                                  : "hover:bg-slate-200 text-slate-500 border border-transparent"
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Part 2: Curriculum Dropdown */}
                    <div className="flex-1 min-w-0">
                      {(() => {
                        const hasCurriculum = !!qData?.outcome || !!qData?.topic || !!qData?.unit;
                        return (
                          <select
                            value={
                              qData?.outcome
                                ? `outcome:${qData.outcome}`
                                        : qData?.topic
                                ? `topic:${qData.topic}`
                                : qData?.unit
                                ? `unit:${qData.unit}`
                                : ""
                            }
                            onChange={(e) => {
                              const val = e.target.value;
                              if (!val) {
                                handleCurriculumSelectAtIndex(i, "", "", "");
                              } else {
                                const [type, name] = val.split(":");
                                if (type === "outcome") {
                                  const opt = getFlatCurriculumOptions().find(o => o.outcome === name);
                                  handleCurriculumSelectAtIndex(i, opt?.unit || "", opt?.topic || "", name);
                                } else if (type === "topic") {
                                  const opt = getFlatCurriculumOptions().find(o => o.topic === name && !o.outcome);
                                  handleCurriculumSelectAtIndex(i, opt?.unit || "", name, "");
                                } else if (type === "unit") {
                                  handleCurriculumSelectAtIndex(i, name, "", "");
                                }
                              }
                            }}
                            className={`w-full border rounded-xl px-2 py-1.5 text-xs font-bold outline-none cursor-pointer overflow-hidden text-ellipsis whitespace-nowrap transition-all ${
                              hasCurriculum
                                ? "bg-green-50 border-green-200 text-green-800 hover:bg-green-100 hover:border-green-300 focus:ring-green-150 focus:border-green-400"
                                : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300 focus:ring-red-500/20 focus:border-red-500"
                            }`}
                          >
                            <option value="">-- Kazanım Yok --</option>
                            {getFlatCurriculumOptions().map((opt, idx) => {
                              const valueKey = opt.outcome
                                ? `outcome:${opt.outcome}`
                                : opt.topic
                                ? `topic:${opt.topic}`
                                : `unit:${opt.unit}`;
                              return (
                                <option key={idx} value={valueKey}>
                                  {opt.label}
                                </option>
                              );
                            })}
                          </select>
                        );
                      })()}
                    </div>

                    {/* Part 3: Booklet map selects */}
                    {otherBooklets.length > 0 && (
                      <div className="flex items-center gap-1.5 shrink-0 bg-slate-50 hover:bg-slate-100/50 p-1 rounded-xl border border-slate-200 transition-all">
                        {otherBooklets.map((bKey) => {
                          const currentVal = qData?.bookletNumbers?.[bKey] ?? "";
                          const isBookletMapped = !!currentVal;

                          // Pre-identify numbers already selected by other questions for this particular booklet Key
                          const selectedNumbersInOtherQuestions = new Set<number>();
                          if (activeSubject?.name) {
                            const subjectQuestions = questions[activeSubject.name] || [];
                            for (let j = 0; j < questionCount; j++) {
                              if (j !== i) {
                                const otherQVal = subjectQuestions[j]?.bookletNumbers?.[bKey];
                                if (otherQVal) {
                                  selectedNumbersInOtherQuestions.add(Number(otherQVal));
                                }
                              }
                            }
                          }

                          return (
                            <div 
                              key={bKey} 
                              className={`flex items-center gap-1 px-1.5 py-0.5 rounded-lg border transition-all ${
                                isBookletMapped
                                  ? "bg-green-50 border-green-200 text-green-800"
                                  : "bg-slate-50 border-slate-200 text-slate-500"
                              }`}
                            >
                              <span className={`font-extrabold text-[9px] uppercase ${isBookletMapped ? "text-green-700" : "text-slate-400"}`}>
                                {bKey}
                              </span>
                              <select
                                value={currentVal}
                                onChange={(e) => {
                                  const valStr = e.target.value;
                                  const currentBookletNumbers = { ...(qData?.bookletNumbers || {}) };
                                  currentBookletNumbers[bKey] = valStr === "" ? "" : Number(valStr);
                                  updateQuestionDataAtIndex(i, "bookletNumbers", currentBookletNumbers);
                                }}
                                className={`bg-transparent border-none text-[10px] font-bold outline-none cursor-pointer pr-1 transition-colors ${
                                  isBookletMapped ? "text-green-800 font-extrabold" : "text-slate-700"
                                }`}
                              >
                                <option value="">({i + 1})</option>
                                {Array.from({ length: questionCount }).map((_, idx) => {
                                  const optionVal = idx + 1;
                                  if (selectedNumbersInOtherQuestions.has(optionVal)) {
                                    return null;
                                  }
                                  return (
                                    <option key={idx} value={optionVal}>
                                      {optionVal}
                                    </option>
                                  );
                                })}
                              </select>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-3">
              {Array.from({ length: questionCount }).map((_, i) => {
                const qData = questions[activeSubject?.name]?.[i];
                const hasImage = !!qData?.imageUrl;
                const isConfigured = hasImage && !!qData?.unit;

                return (
                  <button
                    key={i}
                    onClick={() => handleQuestionClick(i)}
                    className={`aspect-square rounded-xl border-2 flex flex-col items-center justify-center gap-1 transition-all hover:scale-105 cursor-pointer relative overflow-hidden group ${isConfigured ? "border-green-500 bg-green-50" : hasImage ? "border-amber-400 bg-amber-50" : "border-dashed border-slate-300 bg-slate-50 hover:border-red-400"}`}
                  >
                    {qData?.duplicateMessage ? (
                      <>
                        <div className="absolute inset-0 bg-red-100 flex flex-col items-center justify-center p-2 z-10 text-center">
                          <span className="text-xs font-black text-red-700 mb-1">{i + 1}</span>
                          <span className="text-[8px] font-bold text-red-600 leading-tight">ÇAKIŞMA</span>
                        </div>
                      </>
                    ) : hasImage ? (
                      <>
                        <div
                          className="absolute inset-0 opacity-20 bg-cover bg-center"
                          style={{ backgroundImage: `url(${qData.imageUrl})` }}
                        ></div>
                        <CheckCircle2
                          className={`w-5 h-5 z-10 ${isConfigured ? "text-green-600" : "text-amber-500"}`}
                        />
                        <span className="text-xs font-black z-10 text-slate-800">
                          Soru {i + 1}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-sm font-black text-slate-400 group-hover:text-red-650">
                          {i + 1}
                        </span>
                        <ImageIcon className="w-4 h-4 text-slate-300 group-hover:text-red-500" />
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Kaydet Butonu */}
          {(exam.examSource === "Basılı Yayın" || Array.from({ length: questionCount }).every((_, i) => !!questions[activeSubject?.name]?.[i]?.imageUrl)) && (
            <div className="mt-8 flex justify-center w-full">
              <button
                onClick={() => {
                  onUpdateExam(exam);
                  showToast("Sınav bilgileri ve kazanımları başarıyla kaydedildi.");
                }}
                className="bg-red-650 hover:bg-red-700 text-white px-12 py-3 rounded-full font-bold shadow-lg transition-transform hover:scale-105 active:scale-95 flex items-center gap-2 cursor-pointer text-sm"
              >
                <CheckCircle2 className="w-5 h-5" />
                Girilen Bilgileri Kaydet
              </button>
            </div>
          )}
        </div>
      </div>
      ) : null}

      {/* Booklet Setup Section */}
      {activeTab === "booklets" && exam.bookletType ? (
        <div className="space-y-6">
          {/* Black framed container of layout configs */}
          <div className="bg-white border-2 border-black rounded-3xl p-6 shadow-md transition-all">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Kapak Tasarımları */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-slate-900 border-b border-slate-100 pb-2">
                  <ImageIcon className="w-5 h-5 text-green-600 font-bold" />
                  <h3 className="font-extrabold text-base">Kapak Tasarımları</h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {exam.bookletType.split("-").map((booklet: string) => {
                    const coverUrl = exam.bookletCovers?.[booklet];
                    return (
                      <div key={booklet} className="relative aspect-[3/4] border border-slate-200 rounded-2xl overflow-hidden flex flex-col group bg-slate-50 max-w-[150px] shadow-xs">
                        {coverUrl ? (
                          <>
                            <div
                              className="absolute inset-0 bg-contain bg-center bg-no-repeat"
                              style={{ backgroundImage: `url(${coverUrl})` }}
                            ></div>
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 z-10 p-2 text-center">
                               <span className="text-white font-bold text-xs">{booklet} Kitapçığı</span>
                               <label className="bg-white/20 hover:bg-white/30 text-white px-2 py-1.5 rounded-lg backdrop-blur-sm cursor-pointer font-bold text-[10px] transition-colors w-full">
                                 Değiştir
                                 <input type="file" accept="image/*" className="hidden" onChange={(e) => handleBookletCoverUpload(e, booklet)} />
                               </label>
                               <button onClick={() => handleDeleteBookletCover(booklet)} className="bg-red-500 hover:bg-red-600 w-full text-white px-2 py-1.5 rounded-lg cursor-pointer font-bold text-[10px] transition-colors flex items-center justify-center gap-1">
                                 <X className="w-3 h-3" /> Sil
                               </button>
                            </div>
                          </>
                        ) : (
                          <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer hover:bg-slate-100 transition-colors border-dashed border-2 border-slate-300 bg-slate-50 absolute inset-0 p-2 text-center">
                             <UploadCloud className="w-6 h-6 text-slate-400 mb-1 group-hover:text-green-600 transition-colors" />
                             <span className="text-[10px] font-bold text-slate-500 group-hover:text-green-750">{booklet} Kitapçığı Yükle</span>
                             <input type="file" accept="image/*" className="hidden" onChange={(e) => handleBookletCoverUpload(e, booklet)} />
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>
                
                {/* Sınav Kitapçığı PDF oluşturma butonu kapakların hemen altına alındı */}
                <div className="pt-2">
                  <button
                    onClick={handleDownloadExamPDF}
                    className="flex items-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold transition-all duration-200 cursor-pointer shadow-sm text-xs active:scale-95"
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    Sınav Kitapçığı PDF'i Oluştur
                  </button>
                </div>
              </div>

              {/* Sorular Arası Mesafe */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-slate-900 border-b border-slate-100 pb-2">
                  <ListChecks className="w-5 h-5 text-green-600 font-bold" />
                  <h3 className="font-extrabold text-base">Sorular Arası Mesafe</h3>
                </div>
                <div className="max-h-[250px] overflow-y-auto pr-2 space-y-4 scrollbar-thin scrollbar-thumb-slate-200">
                   {exam.examStructure?.map((test: any) => 
                     test.subjects.map((subj: any) => {
                       const gap = exam.questionGaps?.[subj.name] ?? 8;
                       return (
                         <div key={subj.name} className="space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-150">
                           <div className="flex justify-between items-center text-xs font-bold text-slate-700">
                             <span>{subj.name}</span>
                             <span className="text-green-700 font-extrabold">{gap} mm</span>
                           </div>
                           <input
                             type="range"
                             min="0"
                             max="70"
                             value={gap}
                             onChange={(e) => {
                               const newVal = parseInt(e.target.value);
                               const newGaps = { ...(exam.questionGaps || {}) };
                               newGaps[subj.name] = newVal;
                               onUpdateExam({ ...exam, questionGaps: newGaps });
                             }}
                             className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-green-600"
                           />
                         </div>
                       );
                     })
                   )}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* PDF and Outputs Dashboard Section */}
      {activeTab === "booklets" ? (
        <div className="bg-white border rounded-3xl p-6 shadow-sm space-y-6">

          {exam.examSource === "Basılı Yayın" ? (
            <div className="space-y-6">
              {/* Header with quick download action */}
              <div className="bg-gradient-to-r from-red-50 to-orange-50/50 border border-red-100 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-550 animate-pulse"></span>
                    <h4 className="font-extrabold text-slate-800 text-sm sm:text-base">Kitapçık Cevap Anahtarları</h4>
                  </div>
                  <p className="text-xs text-slate-505 font-medium leading-relaxed">
                    Aşağıda sınav kitapçıklarının soru bazlı resmi cevapları listelenmiştir. Resmi PDF sürümünü indirmek için aşağıdaki butonu kullanın.
                  </p>
                </div>
                <button
                  onClick={handleDownloadPDF}
                  className="flex items-center gap-1.5 px-5 py-3 bg-red-650 hover:bg-red-700 text-white rounded-xl font-bold text-xs transition-colors cursor-pointer shadow-sm shrink-0 whitespace-nowrap active:scale-95"
                >
                  <Download className="w-4 h-4" />
                  Cevap Anahtarı PDF İndir
                </button>
              </div>

              {/* Booklets Answer Grid */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {(exam.bookletType ? exam.bookletType.split("-").map((s: string) => s.trim().toUpperCase()) : ["A"]).map((bookletKey) => (
                  <div key={bookletKey} className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col justify-between hover:border-green-400 transition-all duration-300">
                    <div className="space-y-4">
                      {/* Booklet Header */}
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <span className="text-xs font-black text-green-750 bg-green-50 px-3 py-1.5 rounded-xl uppercase tracking-wider border border-green-200 font-sans">
                          {bookletKey} KİTAPÇIĞI
                        </span>
                        <span className="text-xs text-slate-400 font-bold font-sans">
                          Cevap Anahtarı Tablosu
                        </span>
                      </div>

                      {/* Subjects & Question Answers */}
                      <div className="space-y-4">
                        {(exam.examStructure || []).map((test: any, testIdx: number) => (
                          <div key={testIdx} className="space-y-2">
                            <h5 className="font-extrabold text-xs text-slate-700 uppercase tracking-widest bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-100">
                              {test.testName}
                            </h5>
                            
                            {test.subjects.map((subj: any, sIdx: number) => {
                              const totalQuestions = subj.count;
                              return (
                                <div key={sIdx} className="space-y-1.5 pl-1">
                                  {test.subjects.length > 1 && (
                                    <h6 className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                                      {subj.name}
                                    </h6>
                                  )}
                                  
                                  {/* Grid of answers */}
                                  <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 xl:grid-cols-8 gap-1.5">
                                    {Array.from({ length: totalQuestions }).map((_, qIdx) => {
                                      const originalIndex = getPrintedQuestionIndex(exam, bookletKey, qIdx + 1, subj.name, totalQuestions);
                                      const q = exam.questions?.[subj.name]?.[originalIndex];
                                      let ansVal = "-";
                                      if (q) {
                                        if (q.correctAnswer && ["A", "B", "C", "D", "E"].includes(q.correctAnswer.toUpperCase())) {
                                          ansVal = q.correctAnswer.toUpperCase();
                                        } else if (q.fileName) {
                                          const dotIndex = q.fileName.lastIndexOf('.');
                                          if (dotIndex !== -1) {
                                            const lastChar = q.fileName.slice(dotIndex - 1, dotIndex).toUpperCase();
                                            if (["A", "B", "C", "D", "E"].includes(lastChar)) {
                                              ansVal = lastChar;
                                            }
                                          }
                                        }
                                      }
                                      const qNum = qIdx + 1;
                                      
                                      return (
                                        <div 
                                          key={qIdx} 
                                          className={`flex flex-col items-center justify-center p-1.5 rounded-lg border text-center transition-all ${
                                            ansVal !== "-"
                                              ? "bg-green-50 border-green-200 text-green-800 font-black"
                                              : "bg-slate-50 border-slate-200 text-slate-400"
                                          }`}
                                        >
                                          <span className="text-[9px] font-bold opacity-60 leading-none mb-0.5">
                                            S.{qNum}
                                          </span>
                                          <span className="text-[11px] font-extrabold tracking-tight leading-none font-sans">
                                            {ansVal}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {/* Left side: Booklets */}
              <div className="lg:col-span-2 space-y-4">
                <h3 className="text-base font-extrabold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <BookOpen className="w-5 h-5 text-indigo-600" />
                  Sınav Kitapçıkları
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Generate a card for each booklet key */}
                  {(exam.bookletType ? exam.bookletType.split("-").map((s: string) => s.trim()) : ["A"]).map((bookletKey) => {
                    const coverUrl = exam.bookletCovers?.[bookletKey];
                    const examFullTitle = `${exam.publisherName ? `${exam.publisherName} - ` : ""}${exam.examName}`;
                    return (
                      <div key={bookletKey} className="border border-slate-200 hover:border-indigo-300 rounded-3xl p-5 bg-slate-50/50 hover:bg-white transition-all duration-300 flex flex-col justify-between group shadow-sm hover:shadow-md relative overflow-hidden">
                        {/* Decorative Booklet Graphic */}
                        <div className="space-y-4">
                          <div className="flex justify-between items-start">
                            <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-full uppercase tracking-wider">
                              {bookletKey} Grubu
                            </span>
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-full">
                              Aktif Hazırlık
                            </span>
                          </div>

                          <div className="flex gap-4 items-center">
                            <div className="w-16 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex flex-col items-center justify-center text-white font-black text-2xl shadow-sm relative overflow-hidden shrink-0">
                              {coverUrl ? (
                                <img src={coverUrl} alt="Cover" className="w-full h-full object-cover" />
                              ) : (
                                <>
                                  <span className="relative z-10">{bookletKey}</span>
                                  <div className="absolute -bottom-2 -right-2 w-12 h-12 bg-white/10 rounded-full"></div>
                                </>
                              )}
                            </div>
                            <div>
                              <h4 className="text-base font-extrabold text-slate-800">{bookletKey} Kitapçığı</h4>
                              <p className="text-xs text-slate-550 mt-0.5 leading-relaxed truncate max-w-[180px]">
                                {examFullTitle}
                              </p>
                            </div>
                          </div>

                          {/* Booklet details table inside card */}
                          <div className="bg-white rounded-2xl p-3 border border-slate-100 space-y-1.5 text-xs">
                            <div className="flex justify-between items-center text-slate-505">
                              <span className="font-semibold">Format:</span>
                              <span className="font-bold text-slate-700">A4 Çift Sütun</span>
                            </div>
                            <div className="flex justify-between items-center text-slate-550">
                              <span className="font-semibold">Kapak:</span>
                              <span className={coverUrl ? "font-bold text-green-600" : "font-bold text-amber-600"}>
                                {coverUrl ? "Özel Kapak Yüklü" : "Sistem Mockup Kapağı"}
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-slate-550">
                              <span className="font-semibold">Toplam Soru:</span>
                              <span className="font-bold text-slate-700">
                                {examStructure.reduce(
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
                          </div>
                        </div>

                        <div className="mt-5 pt-3 border-t border-slate-100 flex gap-2">
                          <button
                            onClick={() => setPreviewBookletKey(bookletKey)}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-indigo-50 hover:bg-indigo-155 border border-indigo-200 text-indigo-700 rounded-xl font-bold transition-colors cursor-pointer text-xs"
                          >
                            <Eye className="w-4 h-4" />
                            Ön İzleme
                          </button>
                          <button
                            onClick={() => handleDownloadSingleBooklet(bookletKey)}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold transition-all duration-200 cursor-pointer text-xs shadow-sm"
                          >
                            <Download className="w-4 h-4" />
                            PDF İndir
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right side: Answer Key & Share Package */}
              <div className="space-y-4">
                <h3 className="text-base font-extrabold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <CheckCircle2 className="w-5 h-5 text-red-500" />
                  Cevap Anahtarı ve Paylaşım
                </h3>

                <div className="border border-slate-200 bg-slate-50/50 hover:bg-white transition-all duration-300 rounded-3xl p-5 flex flex-col justify-between shadow-sm min-h-[295px]">
                  <div className="space-y-4">
                    <div className="w-12 h-12 rounded-2xl bg-red-550 flex items-center justify-center text-red-650 shadow-sm">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-sm">Cevap Anahtarı Optik Kartı</h4>
                      <p className="text-xs text-slate-550 mt-1 leading-relaxed">
                        Sistem tarafından hazırlanan A ve B kitapçığı yönlendirmeli cevap anahtarı.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 mt-6 pt-4 border-t border-slate-100">
                    <button
                      onClick={handleDownloadPDF}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs transition-colors cursor-pointer shadow-sm active:scale-95"
                    >
                      <Download className="w-4 h-4" />
                      Cevap Anahtarı İndir
                    </button>
                    <button
                      onClick={handleSendWhatsApp}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-green-650 hover:bg-green-700 text-white rounded-xl font-bold text-xs transition-colors cursor-pointer shadow-sm active:scale-95"
                    >
                      <Send className="w-4 h-4" />
                      WhatsApp ile Paylaş
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* Oku-Düzenle (Eksiklikleri Tamamla) Section */}
      {activeTab === "read-edit" ? (
        <div className="bg-white border rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between border-b border-slate-100 pb-5 gap-4">
            <div className="flex flex-col sm:flex-row gap-4 flex-1 w-full items-center">
              <label 
                className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all cursor-pointer flex-1 sm:flex-none ${
                  txtUploadOption === "replace"
                    ? "border-green-600 bg-green-50/30 shadow-xs"
                    : "border-slate-200/70 hover:border-slate-300 bg-slate-50/50"
                }`}
              >
                <input
                  type="radio"
                  name="txtUploadOption"
                  value="replace"
                  checked={txtUploadOption === "replace"}
                  onChange={() => setTxtUploadOption("replace")}
                  className="text-green-600 focus:ring-green-600 h-4 w-4 cursor-pointer"
                />
                <span className="font-extrabold text-slate-800 text-xs block whitespace-nowrap">Önceki Dosyaları Sil ve Yeni Dosya Ekle</span>
              </label>

              <label 
                className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all cursor-pointer flex-1 sm:flex-none ${
                  txtUploadOption === "append"
                    ? "border-green-600 bg-green-50/30 shadow-xs"
                    : "border-slate-200/70 hover:border-slate-300 bg-slate-50/50"
                }`}
              >
                <input
                  type="radio"
                  name="txtUploadOption"
                  value="append"
                  checked={txtUploadOption === "append"}
                  onChange={() => setTxtUploadOption("append")}
                  className="text-green-600 focus:ring-green-600 h-4 w-4 cursor-pointer"
                />
                <span className="font-extrabold text-slate-800 text-xs block whitespace-nowrap">Önceki Dosyanın Üzerine Ekle</span>
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                id="txt-file-uploader"
                type="file"
                accept=".txt"
                ref={txtFileInputRef}
                onChange={handleTxtFileChange}
                className="hidden"
              />
              <button
                id="btn-upload-txt"
                onClick={() => {
                  if (!txtUploadOption) {
                    showToast("Dosya yüklemek için lütfen önce seçeneklerden birini belirleyin!");
                    return;
                  }
                  txtFileInputRef.current?.click();
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-colors shadow-sm cursor-pointer whitespace-nowrap ${
                  !txtUploadOption
                    ? "bg-slate-300 hover:bg-slate-300 text-slate-500 cursor-not-allowed opacity-75"
                    : "bg-green-600 hover:bg-green-700 text-white"
                }`}
              >
                <UploadCloud className="w-4 h-4" />
                TXT Dosyası Yükle
              </button>
              <button
                id="btn-save-students"
                onClick={() => saveStudentRecords(studentRecords)}
                className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-extrabold text-xs transition-colors shadow-sm cursor-pointer whitespace-nowrap"
              >
                <Save className="w-4 h-4" />
                Değişiklikleri Kaydet
              </button>
            </div>
          </div>

          {/* Stats Bar */}
          {studentRecords.length > 0 && (
            <div id="student-records-stats" className="grid grid-cols-1 sm:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/60">
              <div className="p-3 bg-white rounded-xl border border-slate-100 shadow-xs">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Toplam Öğrenci</span>
                <span className="text-lg font-extrabold text-slate-800">{studentRecords.length}</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-100 shadow-xs">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Eksik Öğrenci No</span>
                <span className={`text-lg font-extrabold ${studentRecords.filter(r => !r.studentNumber).length > 0 ? "text-red-600 font-black" : "text-green-600"}`}>
                  {studentRecords.filter(r => !r.studentNumber).length}
                </span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-100 shadow-xs">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Eksik Sınıf düzeyi</span>
                <span className={`text-lg font-extrabold ${studentRecords.filter(r => !r.gradeLevel).length > 0 ? "text-red-600 font-black" : "text-green-600"}`}>
                  {studentRecords.filter(r => !r.gradeLevel).length}
                </span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-100 shadow-xs">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Eksik Kitapçık türü</span>
                <span className={`text-lg font-extrabold ${studentRecords.filter(r => !r.bookletType).length > 0 ? "text-red-600 font-black" : "text-green-600"}`}>
                  {studentRecords.filter(r => !r.bookletType).length}
                </span>
              </div>
            </div>
          )}

          {/* Akıllı Asistan Paneli */}
          {(() => {
            const missingNoRecords = studentRecords.filter(r => !r.studentNumber && r.studentName);
            if (missingNoRecords.length === 0) return null;

            // Find how many have computable suggestions
            const computableSuggestionsCount = missingNoRecords.filter(r => getSmartSuggestionsForStudent(r.studentName).length > 0).length;

            return (
              <div className="bg-gradient-to-r from-emerald-50/70 to-teal-50/70 border border-emerald-100/80 rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="p-3 bg-emerald-600 text-white rounded-xl shadow-md border border-emerald-500/30 flex items-center justify-center">
                      <Sparkles className="w-5 h-5 animate-pulse" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5 Turkish">
                        Akıllı Eksik Öğrenci No Asistanı 💡
                      </h3>
                      <p className="text-xs text-slate-600 font-medium">
                        Öğrenci numarası boş olan <strong className="text-emerald-700">{missingNoRecords.length} öğrenci</strong> bulundu. Sistemdeki kayıtlı öğrenciler taranarak <strong className="text-indigo-700">{computableSuggestionsCount} öğrenci</strong> için ad soyad eşleşmeli numara önerileri hazırlandı!
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2.5">
                    <button
                      onClick={() => {
                        let filledCount = 0;
                        const updated = studentRecords.map(rec => {
                          if (!rec.studentNumber && rec.studentName) {
                            const suggestions = getSmartSuggestionsForStudent(rec.studentName);
                            if (suggestions.length === 1 || (suggestions.length > 1 && suggestions[0])) {
                              const bestMatch = suggestions[0];
                              filledCount++;
                              return {
                                ...rec,
                                studentNumber: bestMatch.id,
                                gradeLevel: bestMatch.classroom || rec.gradeLevel,
                                studentName: bestMatch.name || rec.studentName
                              };
                            }
                          }
                          return rec;
                        });
                        setStudentRecords(updated);
                        showToast(`Akıllı Asistan ${filledCount} eşleşmeyi otomatik tamamladı!`);
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-xs rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer"
                      disabled={computableSuggestionsCount === 0}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Tüm Güvenli Eşleşmeleri Doldur
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {missingNoRecords.slice(0, 6).map((rec) => {
                    const suggestions = getSmartSuggestionsForStudent(rec.studentName);
                    return (
                      <div key={rec.id} className="bg-white border border-slate-200 p-3.5 rounded-xl text-left flex flex-col justify-between hover:border-emerald-300 transition-colors shadow-xs">
                        <div>
                          <div className="text-[10px] uppercase font-bold text-slate-450 mb-1">
                            TXT Satır No: #{studentRecords.findIndex(r => r.id === rec.id) + 1}
                          </div>
                          <div className="font-extrabold text-slate-800 text-xs truncate" title={rec.studentName}>
                            🔍 {rec.studentName || "Bilinmeyen İsim"}
                          </div>
                        </div>

                        <div className="mt-2.5 pt-2.5 border-t border-slate-100">
                          {suggestions.length === 0 ? (
                            <div className="text-[10px] font-bold text-slate-400">
                              ⚠️ Sistem de öğrenci kaydı bulunamadı
                            </div>
                          ) : (
                            <div className="space-y-1.5">
                              <div className="text-[9px] uppercase font-extrabold text-emerald-600 flex items-center gap-1">
                                <Lightbulb className="w-3 h-3 text-emerald-500" />
                                Olası Eşleşmeler:
                              </div>
                              {suggestions.map((s: any) => (
                                <button
                                  key={s.id}
                                  onClick={() => {
                                    handleUpdateStudentField(rec.id, "studentNumber", s.id);
                                    if (s.classroom) {
                                      handleUpdateStudentField(rec.id, "gradeLevel", s.classroom);
                                    }
                                    if (s.name) {
                                      handleUpdateStudentField(rec.id, "studentName", s.name);
                                    }
                                    showToast(`${s.name} isimli öğrenci bilgileri uygulandı.`);
                                  }}
                                  className="w-full text-left bg-emerald-50/30 hover:bg-emerald-50 border border-emerald-100/50 hover:border-emerald-200 p-1.5 rounded-lg flex items-center justify-between text-[11px] font-medium transition-colors cursor-pointer group"
                                >
                                  <div>
                                    <span className="font-mono font-bold text-slate-900">No: {s.id}</span>
                                    <p className="text-slate-600 text-[10px] font-semibold truncate max-w-[140px]">{s.name}</p>
                                  </div>
                                  <span className="text-[9px] bg-emerald-100 text-emerald-800 font-extrabold px-1.5 py-0.5 rounded-md group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                                    Eşleştir
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {missingNoRecords.length > 6 && (
                    <div className="bg-emerald-50/50 border border-emerald-100 border-dashed p-4 rounded-xl flex items-center justify-center text-center text-xs font-bold text-emerald-700">
                      ve {missingNoRecords.length - 6} daha fazla kayıt eksik...
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          <div id="student-table-container" className="overflow-x-auto border border-slate-200 rounded-2xl max-h-[600px] overflow-y-auto">
              <table className="w-full text-left border-collapse table-auto relative">
                <thead className="sticky top-0 bg-slate-50 z-20 shadow-xs">
                  <tr className="bg-slate-50 text-slate-700 text-[11px] font-bold border-b border-slate-200">
                    <th className="px-4 py-3.5 w-12 text-center">#</th>
                    <th className="px-4 py-3.5 w-44">Öğrenci Numarası *</th>
                    <th className="px-4 py-3.5 w-36">Sınıf Düzeyi *</th>
                    <th className="px-4 py-3.5 w-36">Kitapçık Türü *</th>
                    <th className="px-4 py-3.5">Öğrenci Adı Soyadı</th>
                    <th className="px-4 py-3.5">Cevap Anahtarı Karşılıkları</th>
                    <th className="px-4 py-3.5 text-center whitespace-nowrap">
                      <div className="flex flex-col items-center justify-center gap-1">
                        <input
                          type="checkbox"
                          className="w-4 h-4 cursor-pointer text-indigo-600 focus:ring-indigo-500 rounded border-slate-300"
                          title="Tümünü Seç / Kaldır"
                          checked={studentRecords.length > 0 && selectedStudentRecords.length === studentRecords.length}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedStudentRecords(studentRecords.map((r) => r.id));
                            } else {
                              setSelectedStudentRecords([]);
                            }
                          }}
                        />
                        {selectedStudentRecords.length > 0 && (
                          <button
                            onClick={handleDeleteSelectedStudents}
                            className="text-[9px] text-red-600 font-bold bg-red-50 border border-red-200 px-1.5 py-0.5 rounded hover:bg-red-100"
                            title="Seçilenleri Sil"
                          >
                            Tümünü Sil ({selectedStudentRecords.length})
                          </button>
                        )}
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 text-xs">
                  {studentRecords
                    .filter(rec => {
                      if (filterErrorType === "Tüm") return true;
                      if (filterErrorType === "Kitapçık") return !rec.bookletType;
                      if (filterErrorType === "Öğrenci No") return !rec.studentNumber;
                      if (filterErrorType === "Sınıf") return !rec.gradeLevel;
                      return true;
                    })
                    .map((rec) => {
                      const originalIndex = studentRecords.findIndex(r => r.id === rec.id);
                      const isNumMissing = !rec.studentNumber;
                      const isGradeMissing = !rec.gradeLevel;
                      const isBookletMissing = !rec.bookletType;

                      return (
                        <tr key={rec.id} className="hover:bg-slate-50/40 transition-colors">
                          <td className="px-4 py-2 text-center font-bold text-slate-400">
                            {originalIndex + 1}
                          </td>
                          <td className="px-4 py-2">
                          <input
                            type="text"
                            value={rec.studentNumber || ""}
                            onChange={(e) => handleUpdateStudentField(rec.id, "studentNumber", e.target.value)}
                            placeholder="BOŞ - (Zorunlu)"
                            className={`w-full px-3 py-2 rounded-lg border text-xs font-bold transition-all focus:outline-none focus:ring-1 ${
                              isNumMissing
                                ? "border-red-500 bg-red-50 text-red-900 focus:ring-red-500"
                                : "border-slate-200 bg-white text-slate-800 focus:ring-green-600 focus:border-green-600"
                            }`}
                          />
                          {isNumMissing && rec.studentName && (() => {
                            const suggestions = getSmartSuggestionsForStudent(rec.studentName);
                            if (suggestions.length === 0) return null;
                            return (
                              <div className="mt-1.5 space-y-1 block max-w-xs">
                                <div className="text-[9px] font-black text-emerald-600 flex items-center gap-1">
                                  <Sparkles className="w-3 h-3 text-emerald-500 animate-pulse" />
                                  <span>Öneri:</span>
                                </div>
                                <div className="flex flex-col gap-1 max-h-32 overflow-y-auto">
                                  {suggestions.map((s: any) => (
                                    <button
                                      key={s.id}
                                      onClick={() => {
                                        handleUpdateStudentField(rec.id, "studentNumber", s.id);
                                        if (s.classroom) {
                                          handleUpdateStudentField(rec.id, "gradeLevel", s.classroom);
                                        }
                                        if (s.name) {
                                          handleUpdateStudentField(rec.id, "studentName", s.name);
                                        }
                                        showToast(`${s.name} isimli öğrenci bilgileri uygulandı.`);
                                      }}
                                      className="text-[10px] bg-emerald-50/50 hover:bg-emerald-100/70 border border-emerald-100 hover:border-emerald-200 text-emerald-800 font-bold px-2 py-1 rounded text-left transition-all flex items-center justify-between cursor-pointer"
                                      title="Öneriyi Uygula"
                                    >
                                      <span>
                                        No: <span className="font-mono text-emerald-950">{s.id}</span>
                                        <span className="ml-1 text-[9px] text-slate-500 italic font-normal">({s.name} - {s.classroom})</span>
                                      </span>
                                      <span className="text-[8px] bg-emerald-600 text-white font-black px-1.5 py-0.5 rounded-sm shrink-0">Seç</span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            );
                          })()}
                        </td>
                        <td className="px-4 py-2">
                          <input
                            type="text"
                            value={rec.gradeLevel || ""}
                            onChange={(e) => handleUpdateStudentField(rec.id, "gradeLevel", e.target.value)}
                            placeholder="BOŞ - (Zorunlu)"
                            className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold transition-all focus:outline-none focus:ring-1 ${
                              isGradeMissing
                                ? "border-red-500 bg-red-50 text-red-900 focus:ring-red-500"
                                : "border-slate-200 bg-white text-slate-800 focus:ring-green-600 focus:border-green-600"
                            }`}
                          />
                        </td>
                        <td className="px-4 py-2">
                          <input
                            type="text"
                            value={rec.bookletType || ""}
                            onChange={(e) => handleUpdateStudentField(rec.id, "bookletType", e.target.value.toUpperCase())}
                            placeholder="BOŞ - (Zorunlu)"
                            className={`w-full px-3 py-2 rounded-lg border text-xs font-bold transition-all focus:outline-none focus:ring-1 uppercase ${
                              isBookletMissing
                                ? "border-red-500 bg-red-50 text-red-900 focus:ring-red-500"
                                : "border-slate-200 bg-white text-slate-800 focus:ring-green-600 focus:border-green-600"
                            }`}
                          />
                        </td>
                        <td className="px-4 py-2">
                          <input
                            type="text"
                            value={rec.studentName || ""}
                            onChange={(e) => handleUpdateStudentField(rec.id, "studentName", e.target.value)}
                            placeholder="Ad Soyad girin"
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold transition-all focus:outline-none focus:ring-1 focus:ring-green-600 focus:border-green-600 bg-white text-slate-800"
                          />
                        </td>
                        <td className="px-4 py-2">
                          <input
                            type="text"
                            value={rec.answers || ""}
                            onChange={(e) => handleUpdateStudentField(rec.id, "answers", e.target.value.toUpperCase())}
                            placeholder="Örn: ABCDE..."
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono transition-all focus:outline-none focus:ring-1 focus:ring-green-600 focus:border-green-600 bg-white text-slate-800"
                          />
                        </td>
                        <td className="px-4 py-2 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <input
                              type="checkbox"
                              checked={selectedStudentRecords.includes(rec.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedStudentRecords((prev) => [...prev, rec.id]);
                                } else {
                                  setSelectedStudentRecords((prev) =>
                                    prev.filter((id) => id !== rec.id)
                                  );
                                }
                              }}
                              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                            <button
                              onClick={() => handleDeleteStudent(rec.id)}
                              className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded-lg transition-all cursor-pointer inline-flex items-center justify-center border border-transparent hover:border-red-100"
                              title="Öğrenciyi Sil"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Çelişkiler ve Çakışmalar Alanı */}
            {(() => {
              const numberCounts = studentRecords.reduce((acc, rec) => {
                const num = rec.studentNumber?.trim();
                if (num) {
                  acc[num] = (acc[num] || 0) + 1;
                }
                return acc;
              }, {} as Record<string, number>);

              const duplicateNumbers = Object.entries(numberCounts)
                .filter(([_, count]) => (count as number) > 1)
                .map(([num]) => num);

              const hasConflicts = duplicateNumbers.length > 0;

              return (
                <div className="mt-8 bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-slate-100 pb-4 gap-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                        <AlertTriangle className={`w-6 h-6 ${hasConflicts ? 'text-red-500' : 'text-amber-500'}`} />
                        Çelişkiler ve Çakışmalar
                      </h2>
                      <p className="text-xs text-slate-500 font-medium mt-1">
                        Öğrenci optik formlarındaki olası uyumsuzlukları ve çakışmaları inceleyin.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        onUpdateExam({ ...exam, studentTxtRecords: studentRecords });
                        showToast("Sınav verileri değerlendirme yapabilmeniz için hazırdır");
                      }}
                      className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-extrabold text-xs transition-colors shadow-sm cursor-pointer whitespace-nowrap"
                    >
                      <Save className="w-4 h-4" />
                      Değişiklikleri Kaydet
                    </button>
                  </div>
                  <div className={`mt-6 border-2 ${hasConflicts ? 'border-red-200 bg-red-50' : 'border-dashed border-slate-200 bg-slate-50'} rounded-2xl p-6 text-center`}>
                    {!hasConflicts ? (
                      <p className="text-sm font-semibold text-slate-500 py-2">
                        Şu an için çelişki veya çakışma tespit edilmedi.
                      </p>
                    ) : (
                      <div className="text-left space-y-4">
                        <div className="flex items-center gap-2 text-red-600 font-bold mb-2">
                          <AlertTriangle className="w-5 h-5" />
                          <span>Aynı Öğrenci Numarasına Sahip Kayıtlar Bulundu</span>
                        </div>
                        <div className="overflow-hidden border border-red-200 rounded-xl">
                          <table className="w-full text-left text-xs bg-white">
                            <thead className="bg-red-50 text-red-800 font-bold border-b border-red-200">
                              <tr>
                                <th className="px-4 py-2">Öğrenci Numarası</th>
                                <th className="px-4 py-2">Ad Soyad Bilgileri</th>
                                <th className="px-4 py-2">Çakışan Kayıt Sayısı</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-red-100 text-slate-700">
                              {duplicateNumbers.map(num => {
                                const namesInfo = studentRecords
                                  .filter(rec => rec.studentNumber?.trim() === num)
                                  .map(rec => rec.studentName ? rec.studentName : "İsimsiz")
                                  .join(", ");
                                return (
                                  <tr key={num}>
                                    <td className="px-4 py-2 font-bold text-slate-800">{num}</td>
                                    <td className="px-4 py-2 font-medium text-slate-600">{namesInfo}</td>
                                    <td className="px-4 py-2 text-red-600 font-semibold">{numberCounts[num]} adet kayıt tespit edildi</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

        </div>
      ) : null}

      {activeTab === "evaluate" ? (
        <div className="bg-white border rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-slate-100 pb-4 gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                <BarChart2 className="w-6 h-6 text-green-600" />
                Sınavı Değerlendir
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Okutulan optik form sonuçlarına göre sınav istatistiklerini ve raporları görüntüleyin.
              </p>
            </div>
          </div>
          
          <div className="flex flex-col md:flex-row gap-4 items-start">
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex-1 w-full">
              <div className="flex flex-col gap-3">
                <label 
                  className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all cursor-pointer ${
                    evaluateOption === "new"
                      ? "border-green-600 bg-white shadow-xs"
                      : "border-slate-200/70 hover:border-slate-300 bg-slate-50/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="evaluateOption"
                    value="new"
                    checked={evaluateOption === "new"}
                    onChange={() => setEvaluateOption("new")}
                    className="text-green-600 focus:ring-green-600 h-4 w-4"
                  />
                  <span className="font-extrabold text-slate-800 text-xs block">Yeni Eklenen Dosyaları Değerlendir</span>
                </label>

                <label 
                  className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all cursor-pointer ${
                    evaluateOption === "all"
                      ? "border-green-600 bg-white shadow-xs"
                      : "border-slate-200/70 hover:border-slate-300 bg-slate-50/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="evaluateOption"
                    value="all"
                    checked={evaluateOption === "all"}
                    onChange={() => setEvaluateOption("all")}
                    className="text-green-600 focus:ring-green-600 h-4 w-4"
                  />
                  <span className="font-extrabold text-slate-800 text-xs block">Tüm Dosyaları Tekrar Değerlendir</span>
                </label>
              </div>
            </div>

            {evaluateOption && (
              <div className="flex items-center md:items-end h-full">
                <button
                  onClick={() => {
                    // Simulate evaluation process
                    setTimeout(() => {
                      onUpdateExam({ ...exam, isEvaluated: true });
                      setShowEvaluateSuccessModal(true);
                    }, 500);
                  }}
                  className="flex items-center justify-center gap-2 px-6 py-4 bg-green-600 hover:bg-green-700 text-white rounded-xl font-extrabold text-sm transition-colors shadow-sm cursor-pointer whitespace-nowrap h-full"
                >
                  <BarChart2 className="w-5 h-5" />
                  Sınavı Değerlendir
                </button>
              </div>
            )}
          </div>
          
        </div>
      ) : null}



      {previewBookletKey !== null && (
        <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-sm flex p-4 sm:p-6 items-center justify-center overflow-y-auto">
          <div className="bg-slate-100 w-full max-w-[1250px] h-[90vh] flex flex-col rounded-3xl overflow-hidden shadow-2xl relative border border-slate-200">
            {/* Modal Header */}
            <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                  <BookOpen className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-lg">
                    {previewBookletKey.toUpperCase()} KİTAPÇIĞI ÖN İZLEME
                  </h3>
                  <p className="text-xs text-slate-500 font-semibold">
                    {exam.examName} — Düzen & Çıktı Kontrolü
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => handleDownloadSingleBooklet(previewBookletKey)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold text-xs transition-colors cursor-pointer shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  PDF İndir
                </button>
                <button
                  onClick={() => setPreviewBookletKey(null)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-600 p-2 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Preview Area */}
            <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 flex flex-col items-center">
              {/* Cover Page */}
              <div className="bg-white w-full max-w-[800px] aspect-[1/1.414] shadow-xl border border-slate-250 rounded-2xl overflow-hidden relative p-8 flex flex-col justify-between shrink-0">
                {exam.bookletCovers?.[previewBookletKey] ? (
                  <img
                    src={exam.bookletCovers[previewBookletKey]}
                    alt="Cover"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain"
                  />
                ) : (
                  <>
                    {/* Mockup Cover design */}
                    <div className="border-4 border-slate-900 h-full p-8 flex flex-col justify-between">
                      <div className="text-center space-y-4">
                        <span className="text-sm font-black text-slate-500 tracking-wider">
                          {exam.publisherName?.toUpperCase() || "SAYGIN YAYINCILIK"}
                        </span>
                        <div className="h-0.5 bg-slate-950 w-24 mx-auto font-bold"></div>
                      </div>

                      <div className="text-center space-y-6">
                        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight leading-none px-4">
                          {exam.examName.toUpperCase()}
                        </h1>
                        <p className="text-base font-bold text-slate-500 uppercase tracking-widest">
                          {exam.examType} - {exam.gradeLevel} SINAVI
                        </p>
                      </div>

                      <div className="flex justify-center my-6">
                        <div className="border-8 border-slate-900 w-28 h-28 flex items-center justify-center font-black text-6xl text-slate-900 rounded-2xl bg-slate-50 shadow-md">
                          {previewBookletKey.toUpperCase()}
                        </div>
                      </div>

                      <div className="space-y-4 bg-slate-50 p-6 rounded-2xl border border-slate-200 pb-8">
                        <h4 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider text-center border-b pb-2">
                          Öğrenci Bilgileri & Kurallar
                        </h4>
                        <div className="grid grid-cols-2 gap-4 text-xs">
                          <div className="space-y-2">
                            <div className="flex gap-2">
                              <span className="font-bold text-slate-500">Adı:</span>
                              <div className="border-b-2 border-slate-300 flex-1"></div>
                            </div>
                            <div className="flex gap-2">
                              <span className="font-bold text-slate-500">Soyadı:</span>
                              <div className="border-b-2 border-slate-300 flex-1"></div>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="flex gap-2">
                              <span className="font-bold text-slate-500">Sınıfı:</span>
                              <div className="border-b-2 border-slate-300 flex-1"></div>
                            </div>
                            <div className="flex gap-2">
                              <span className="font-bold text-slate-500">No:</span>
                              <div className="border-b-2 border-slate-300 flex-1"></div>
                            </div>
                          </div>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-5 text-center leading-tight font-medium">
                          Bu kitapçıkta toplam {
                            (exam.examStructure || []).reduce(
                              (total: number, test: any) =>
                                total +
                                test.subjects.reduce(
                                  (sum: number, sub: any) => sum + sub.count,
                                  0,
                                ),
                              0,
                            )
                          } soru bulunmaktadır. Sınav süresi {exam.duration || 40} dakikadır. Başarılar dileriz.
                        </p>
                      </div>
                    </div>
                  </>
                )}
                {/* Visual page indicator banner */}
                <div className="absolute bottom-2 right-4 text-[10px] font-bold text-slate-400 font-mono">SAYFA 1 / KAPAK</div>
              </div>

              {/* Inner Questions pages - Two Column layout simulation */}
              <div className="bg-white w-full max-w-[800px] shadow-xl border border-slate-200 rounded-2xl p-6 relative flex flex-col justify-start shrink-0 min-h-[90vh]">
                <div className="border-b-2 border-slate-100 pb-3 mb-4 flex items-center justify-between text-xs text-slate-500 font-bold uppercase tracking-wider font-sans">
                  <span>{exam.examName}</span>
                  <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100">{previewBookletKey.toUpperCase()} KİTAPÇIĞI</span>
                </div>

                <div className="grid grid-cols-2 gap-6 flex-1 relative">
                  {/* Subtle divider line */}
                  <div className="absolute top-0 bottom-0 left-1/2 -ml-[1px] w-[2px] bg-slate-100"></div>

                  {/* Inside left column simulation */}
                  <div className="space-y-6">
                    <h3 className="bg-slate-100 text-slate-800 text-[11px] font-black px-3 py-1.5 rounded-lg border border-slate-200 text-center uppercase tracking-wider mb-4">
                      Sınav Soruları (Sol Sütun)
                    </h3>
                    {(() => {
                      let globalQNum = 0;
                      return (exam.examStructure || []).map((test: any) => {
                        return test.subjects.map((subj: any) => {
                          const subjectName = subj.name;
                          const questionsForSubject = exam.questions?.[subjectName] || {};
                          
                          return Array.from({ length: subj.count }).map((_, i) => {
                            globalQNum++;
                            // Only render odd numbered questions in left column for visual layout look
                            if (globalQNum % 2 === 0) return null;

                            const qIndexForBooklet = exam.examSource === "Basılı Yayın" ? getPrintedQuestionIndex(exam, previewBookletKey, i + 1, subj.name, subj.count) : getQuestionIndexForBooklet(previewBookletKey, i, subj.count);
                            const q = questionsForSubject[qIndexForBooklet];

                            return (
                              <div key={`${subjectName}-${i}`} className="space-y-2 border-b border-dashed border-slate-100 pb-4 last:border-0">
                                <span className="bg-slate-800 text-white font-extrabold text-[10px] px-2 py-0.5 rounded inline-block">
                                  {globalQNum}
                                </span>
                                {q && q.imageUrl ? (
                                  <img 
                                    src={q.imageUrl} 
                                    alt={`Soru ${globalQNum}`} 
                                    referrerPolicy="no-referrer"
                                    className="w-full max-h-[220px] object-contain rounded border border-slate-100 shadow-xs" 
                                  />
                                ) : (
                                  <div className="border border-dashed border-slate-350 bg-slate-50 rounded-lg p-4 text-center">
                                    <span className="text-[10px] text-slate-400 font-medium font-sans">Soru henüz yüklenmemiştir</span>
                                  </div>
                                )}
                              </div>
                            );
                          });
                        });
                      });
                    })()}
                  </div>

                  {/* Inside right column simulation */}
                  <div className="space-y-6">
                    <h3 className="bg-slate-100 text-slate-800 text-[11px] font-black px-3 py-1.5 rounded-lg border border-slate-200 text-center uppercase tracking-wider mb-4">
                      Sınav Soruları (Sağ Sütun)
                    </h3>
                    {(() => {
                      let globalQNum = 0;
                      return (exam.examStructure || []).map((test: any) => {
                        return test.subjects.map((subj: any) => {
                          const subjectName = subj.name;
                          const questionsForSubject = exam.questions?.[subjectName] || {};
                          
                          return Array.from({ length: subj.count }).map((_, i) => {
                            globalQNum++;
                            // Only render even numbered questions in right column
                            if (globalQNum % 2 !== 0) return null;

                            const qIndexForBooklet = exam.examSource === "Basılı Yayın" ? getPrintedQuestionIndex(exam, previewBookletKey, i + 1, subj.name, subj.count) : getQuestionIndexForBooklet(previewBookletKey, i, subj.count);
                            const q = questionsForSubject[qIndexForBooklet];

                            return (
                              <div key={`${subjectName}-${i}`} className="space-y-2 border-b border-dashed border-slate-100 pb-4 last:border-0">
                                <span className="bg-slate-800 text-white font-extrabold text-[10px] px-2 py-0.5 rounded inline-block">
                                  {globalQNum}
                                </span>
                                {q && q.imageUrl ? (
                                  <img 
                                    src={q.imageUrl} 
                                    alt={`Soru ${globalQNum}`} 
                                    referrerPolicy="no-referrer"
                                    className="w-full max-h-[220px] object-contain rounded border border-slate-100 shadow-xs" 
                                  />
                                ) : (
                                  <div className="border border-dashed border-slate-300 bg-slate-50 rounded-lg p-4 text-center">
                                    <span className="text-[10px] text-slate-400 font-medium font-sans">Soru henüz yüklenmemiştir</span>
                                  </div>
                                )}
                              </div>
                            );
                          });
                        });
                      });
                    })()}
                  </div>
                </div>

                {/* Footer bar */}
                <div className="mt-8 border-t-2 border-slate-100 pt-3 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                  <span>{exam.publisherName || "Sınav Kitapçığı"}</span>
                  <span>SAYFA 2 / İÇERİK</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeQuestion !== null && exam.examSource !== "Basılı Yayın" && (
        <div className="fixed inset-0 z-[100] bg-slate-900/90 backdrop-blur-sm flex p-4 sm:p-8 items-center justify-center">
          <div className="bg-white w-full h-full max-w-[1600px] flex flex-col lg:flex-row rounded-3xl overflow-hidden shadow-2xl relative">
            <button
              onClick={handleModalClose}
              className="absolute right-4 top-4 z-50 bg-white/50 hover:bg-white text-slate-700 p-2 rounded-full transition-colors backdrop-blur-md shadow-sm"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Image Viewer Area */}
            <div className="flex-1 bg-slate-100 relative flex items-center justify-center p-8 group">
              {exam.examSource === "Basılı Yayın" ? (
                <div className="text-center p-8 bg-white rounded-3xl border border-slate-200 shadow-xl max-w-xl space-y-6">
                  <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto shadow-sm">
                    <FileText className="w-10 h-10 text-red-650" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-2xl font-black text-slate-800">
                      Basılı Yayın Modu
                    </h3>
                    <p className="text-slate-500 text-sm leading-relaxed max-w-md mx-auto">
                      Bu sınav <strong className="text-slate-800">Basılı Yayın</strong> tipinde hazırlandığı için, optik cevapları ve kazanımları işlemek amacıyla soru görseli yüklenmesi veya soru havuzundan seçme yapılmasına gerek yoktur.
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex flex-col gap-2.5 text-left text-xs">
                    <div className="flex items-center gap-2 text-slate-705">
                      <span className="w-5 h-5 bg-red-50 text-red-700 font-bold rounded-lg flex items-center justify-center">1</span>
                      <span>Sağ menüden bu sorunun müfredat kazanım bilgisini girin.</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-705">
                      <span className="w-5 h-5 bg-red-50 text-red-700 font-bold rounded-lg flex items-center justify-center">2</span>
                      <span>Soru için doğru cevap seçeneğini (A, B, C, D, E) belirleyin.</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-705">
                      <span className="w-5 h-5 bg-red-50 text-red-700 font-bold rounded-lg flex items-center justify-center">3</span>
                      <span>Varsa diğer kitapçıklardaki (A-B-C-D) çapraz soru sıralamasını belirleyin.</span>
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest">
                    DEĞİŞİKLİKLER ANLIK OLARAK KAYDEDİLMEKTEDİR
                  </div>
                </div>
              ) : currentQuestionData?.duplicateMessage ? (
                <div className="text-center p-8 bg-red-50 rounded-3xl border border-red-200 shadow-xl max-w-lg">
                  <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ImageIcon className="w-10 h-10 text-red-500" />
                  </div>
                  <h3 className="text-2xl font-black text-red-700 mb-2">
                    Çakışma Tespit Edildi
                  </h3>
                  <p className="text-red-600 font-bold text-lg">
                    {currentQuestionData.duplicateMessage}
                  </p>
                </div>
              ) : currentQuestionData?.imageUrl ? (
                <img
                  src={currentQuestionData.imageUrl}
                  alt="Soru"
                  className="max-w-full max-h-full object-contain drop-shadow-xl rounded-lg"
                />
              ) : (
                <div className="text-center">
                  <div className="w-24 h-24 bg-white/80 backdrop-blur rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg border border-slate-200">
                    <ImageIcon className="w-10 h-10 text-slate-400" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-700">
                    Soru Görseli Yok
                  </h3>
                  <p className="text-slate-500 mt-2">
                    Sağ taraftan soru görselini yükleyin.
                  </p>
                </div>
              )}

              {/* Navigation Overlays */}
              <div className="absolute inset-y-0 left-4 flex items-center">
                <button
                  onClick={handlePrevQuestion}
                  disabled={activeQuestion.questionIndex === 0}
                  className="p-4 bg-white/80 hover:bg-white text-slate-800 rounded-full shadow-lg backdrop-blur disabled:opacity-50 disabled:cursor-not-allowed transition-all opacity-0 group-hover:opacity-100"
                >
                  <ChevronLeft className="w-8 h-8" />
                </button>
              </div>
              <div className="absolute inset-y-0 right-4 flex items-center">
                <button
                  onClick={handleNextQuestion}
                  disabled={activeQuestion.questionIndex === questionCount - 1}
                  className="p-4 bg-white/80 hover:bg-white text-slate-800 rounded-full shadow-lg backdrop-blur disabled:opacity-50 disabled:cursor-not-allowed transition-all opacity-0 group-hover:opacity-100"
                >
                  <ChevronLeft className="w-8 h-8 rotate-180" />
                </button>
              </div>

              <div className="absolute top-4 left-4 flex flex-col gap-2 z-20">
                <div className="bg-white/90 backdrop-blur px-4 py-2 rounded-2xl shadow-sm text-sm font-bold text-slate-800 w-max">
                  {currentSubjectName} - Soru {activeQuestion.questionIndex + 1} /{" "}
                  {questionCount}
                </div>
                {(currentQuestionData?.unit || currentQuestionData?.topic || currentQuestionData?.outcome) && (
                  <div className="bg-white/95 backdrop-blur px-4 py-3 rounded-2xl shadow-sm flex flex-col gap-1.5 w-max max-w-sm lg:max-w-md border border-slate-100">
                    {currentQuestionData?.unit && (
                      <span className="text-xs font-bold text-green-700 leading-tight">
                        <span className="text-green-900 bg-green-100 px-1.5 py-0.5 rounded mr-1">Ünite</span> 
                        {currentQuestionData.unit}
                      </span>
                    )}
                    {currentQuestionData?.topic && (
                      <span className="text-[11px] font-bold text-green-600 leading-tight">
                        <span className="text-green-900 bg-green-100 px-1.5 py-0.5 rounded mr-1">Konu</span> 
                        {currentQuestionData.topic}
                      </span>
                    )}
                    {currentQuestionData?.outcome && (
                      <span className="text-[10px] font-semibold text-green-500 leading-tight">
                        <span className="text-green-900 bg-green-100 px-1.5 py-0.5 rounded mr-1">Kazanım</span> 
                        {currentQuestionData.outcome}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Curriculum Info Sidebar */}
            <div className="w-full lg:w-[400px] shrink-0 bg-white border-l border-slate-100 flex flex-col max-h-full overflow-y-auto">
              <div className="p-6 border-b border-slate-100 bg-slate-50">
                <h3 className="font-extrabold text-lg text-slate-800">
                  Soru Bilgileri
                </h3>
                <p className="text-xs font-medium text-slate-500">
                  Görsel ve müfredat eşleştirmesi
                </p>
              </div>

              <div className="p-6 space-y-6">
                {exam.examSource !== "Basılı Yayın" && (
                  <div className="space-y-3">
                    <label className="block text-xs font-bold text-slate-700">
                      Soru Dosyası Yükle (Görsel)
                    </label>
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="flex-1 py-2 border border-dashed border-purple-300 bg-purple-50 hover:bg-purple-100 rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors"
                        >
                          <UploadCloud className="w-4 h-4 text-purple-600" />
                          <span className="text-xs font-bold text-purple-600">
                            {currentQuestionData?.imageUrl
                              ? "Görseli Değiştir"
                              : "Görsel Seç"}
                          </span>
                        </button>
                        {currentQuestionData?.imageUrl && (
                          <button
                            onClick={handleDeleteQuestion}
                            className="w-10 flex-none border border-dashed border-red-300 bg-red-50 hover:bg-red-100 rounded-xl flex items-center justify-center cursor-pointer transition-colors"
                            title="Sil"
                          >
                            <X className="w-4 h-4 text-red-600" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {exam.examSource === "Basılı Yayın" && (
                  <div className="space-y-4 bg-red-50/50 p-5 rounded-2xl border border-red-200 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-full -mr-6 -mt-6"></div>
                    <h4 className="text-xs font-extrabold text-red-800 uppercase tracking-wider flex items-center gap-1.5 border-b border-red-100 pb-2">
                      <FileText className="w-4 h-4 text-red-600" />
                      Basılı Yayın Özel Ayarları
                    </h4>

                    {/* 1. Soru Kazanımı */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        Soru Kazanımı (Müfredat)
                      </label>
                      <textarea
                        value={currentQuestionData?.outcome || ""}
                        onChange={(e) => updateQuestionData("outcome", e.target.value)}
                        placeholder="Müfredat kazanımını buraya yazabilir veya aşağıdaki listeden seçebilirsiniz."
                        rows={2}
                        className="w-full px-3 py-2 text-xs font-medium text-slate-705 bg-white border border-slate-205 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 resize-none"
                      />
                    </div>

                    {/* 2. Doğru Cevap Şıkkı */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        Doğru Cevap Şıkkı
                      </label>
                      <div className="flex gap-2.5">
                        {["A", "B", "C", "D", "E"].map((opt) => {
                          const isSelected = currentQuestionData?.correctAnswer?.toUpperCase() === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => updateQuestionData("correctAnswer", opt)}
                              className={`w-9 h-9 rounded-full font-black text-xs border flex items-center justify-center transition-all ${
                                isSelected
                                  ? "bg-red-600 border-red-600 text-white shadow-sm scale-110"
                                  : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200"
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 3. Diğer Kitapçıklardaki Soru Numarası */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-700">
                        Kitapçık Soru Numaraları
                      </label>
                      <p className="text-[10px] text-slate-500 leading-normal mb-1">
                        Bu sorunun diğer kitapçıklardaki soru sıralamasını belirleyin (1 - {questionCount} arası).
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {(exam.bookletType ? exam.bookletType.split("-").map((s: string) => s.trim().toUpperCase()) : ["A"]).map((bKey: string) => {
                          const currentVal = currentQuestionData?.bookletNumbers?.[bKey] ?? "";
                          return (
                            <div key={bKey} className="flex items-center gap-1.5 bg-white border border-slate-200 p-2 rounded-xl">
                              <span className="font-extrabold text-[10px] text-red-700 w-7 text-center bg-red-50 border border-red-100 py-1 rounded">
                                {bKey}
                              </span>
                              <input
                                type="number"
                                min="1"
                                max={questionCount}
                                value={currentVal}
                                onChange={(e) => {
                                  const valStr = e.target.value;
                                  let num: any = "";
                                  if (valStr !== "") {
                                    num = Math.max(1, Math.min(questionCount, Number(valStr)));
                                  }
                                  const currentBookletNumbers = { ...(currentQuestionData?.bookletNumbers || {}) };
                                  currentBookletNumbers[bKey] = num;
                                  updateQuestionData("bookletNumbers", currentBookletNumbers);
                                }}
                                placeholder={`${activeQuestion.questionIndex + 1}`}
                                className="w-full bg-transparent border-none p-0 text-slate-800 text-xs font-bold outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-widest border-b pb-2">
                    Müfredat Bilgileri
                  </h4>

                  <div className="flex gap-3">
                    <div className="space-y-1 flex-1">
                      <label className="block text-[10px] uppercase font-bold text-slate-500">
                        Sınıf Düzeyi
                      </label>
                      <div className="bg-slate-100 rounded-xl p-2 font-semibold text-xs text-slate-700">
                        {exam.gradeLevel}. Sınıf
                      </div>
                    </div>

                    <div className="space-y-1 flex-1">
                      <label className="block text-[10px] uppercase font-bold text-slate-500">
                        Ders
                      </label>
                      <div className="bg-slate-100 rounded-xl p-2 font-semibold text-xs text-slate-700 truncate" title={currentSubjectName}>
                        {currentSubjectName}
                      </div>
                    </div>
                  </div>

                  {currentQuestionData?.imageUrl ? (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        {curriculumTree.map((unit, uIndex) => (
                          <div key={uIndex} className="space-y-1">
                            <div className="flex items-center gap-2">
                              <input
                                type="radio"
                                name={`curriculum_select_${activeQuestion?.questionIndex}`}
                                checked={
                                  currentQuestionData?.unit === unit.name &&
                                  !currentQuestionData?.topic
                                }
                                onChange={() => handleCurriculumSelect(unit.name)}
                                className="w-5 h-5 text-green-600 accent-green-600"
                              />
                              <button
                                onClick={() => {
                                  setExpandedUnit(
                                    expandedUnit === unit.name ? null : unit.name,
                                  );
                                  if (expandedUnit !== unit.name)
                                    setExpandedTopic(null); // Reset topic
                                }}
                                className="flex-1 text-left px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl flex justify-between items-center transition-colors shadow-sm"
                              >
                                <span className="text-sm truncate pr-2">
                                  {unit.name}
                                </span>
                                {expandedUnit === unit.name ? (
                                  <ChevronDown className="w-5 h-5 flex-shrink-0" />
                                ) : (
                                  <ChevronRight className="w-5 h-5 flex-shrink-0" />
                                )}
                              </button>
                            </div>

                            {expandedUnit === unit.name && (
                              <div className="pl-6 space-y-1 mt-1">
                                {unit.topics.map((topic, tIndex) => (
                                  <div key={tIndex} className="space-y-1">
                                    <div className="flex items-center gap-2">
                                      <input
                                        type="radio"
                                        name={`curriculum_select_${activeQuestion?.questionIndex}`}
                                        checked={
                                          currentQuestionData?.unit ===
                                            unit.name &&
                                          currentQuestionData?.topic ===
                                            topic.name &&
                                          !currentQuestionData?.outcome
                                        }
                                        onChange={() =>
                                          handleCurriculumSelect(
                                            unit.name,
                                            topic.name,
                                          )
                                        }
                                        className="w-5 h-5 text-green-500 accent-green-500"
                                      />
                                      <button
                                        onClick={() =>
                                          setExpandedTopic(
                                            expandedTopic === topic.name
                                              ? null
                                              : topic.name,
                                          )
                                        }
                                        className="flex-1 text-left px-4 py-2 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-xl flex justify-between items-center text-xs transition-colors shadow-sm"
                                      >
                                        <span className="truncate pr-2">
                                          {topic.name}
                                        </span>
                                        {expandedTopic === topic.name ? (
                                          <ChevronDown className="w-4 h-4 flex-shrink-0" />
                                        ) : (
                                          <ChevronRight className="w-4 h-4 flex-shrink-0" />
                                        )}
                                      </button>
                                    </div>

                                    {expandedTopic === topic.name && (
                                      <div className="pl-6 space-y-1 mt-1">
                                        {topic.outcomes.map((outcome, oIndex) => (
                                          <div
                                            key={oIndex}
                                            className="flex items-center gap-2"
                                          >
                                            <input
                                              type="radio"
                                              name={`curriculum_select_${activeQuestion?.questionIndex}`}
                                              checked={
                                                currentQuestionData?.unit ===
                                                  unit.name &&
                                                currentQuestionData?.topic ===
                                                  topic.name &&
                                                currentQuestionData?.outcome ===
                                                  outcome.name
                                              }
                                              onChange={() =>
                                                handleCurriculumSelect(
                                                  unit.name,
                                                  topic.name,
                                                  outcome.name,
                                                )
                                              }
                                              className="w-5 h-5 text-green-400 accent-green-400"
                                            />
                                            <div className="flex-1 text-left px-4 py-2 bg-green-400 text-white font-medium rounded-xl text-[10px] leading-tight shadow-sm">
                                              {outcome.name}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-col items-center justify-center text-center space-y-2">
                       <ImageIcon className="w-8 h-8 text-amber-300" />
                       <p className="text-xs font-bold text-amber-700">Müfredat seçebilmek için lütfen önce soruyu yükleyin veya klasörden seçin.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Select From Folder Modal */}
      {showFolderModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-6xl shadow-2xl overflow-hidden flex flex-col md:flex-row h-[90vh]">
            {/* Sidebar for Curriculum Tree */}
            <div className="w-full md:w-1/3 bg-slate-50 border-r border-slate-100 flex flex-col h-full shrink-0">
               <div className="p-6 border-b border-slate-100 bg-white">
                  <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <FolderOpen className="w-5 h-5 text-amber-500" /> Soru Kasası Kasaları
                  </h3>
                  <p className="text-xs font-medium text-slate-500 mt-1">Ders: {currentSubjectName}</p>
               </div>
               <div className="flex-1 overflow-y-auto p-4 space-y-2">
                 {curriculumTree.map((unit, uIndex) => (
                    <div key={`unit-${uIndex}`} className="space-y-1">
                      <button 
                        onClick={() => setSelectedBankFolderId(unit.id)}
                        className={`w-full text-left px-3 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors ${selectedBankFolderId === unit.id ? 'bg-amber-100 text-amber-800' : 'hover:bg-slate-200 text-slate-700'}`}
                      >
                         <FolderOpen className={`w-4 h-4 ${selectedBankFolderId === unit.id ? 'text-amber-600' : 'text-slate-400'}`} />
                         <span className="truncate">{unit.name}</span>
                      </button>
                      <div className="pl-4 space-y-1">
                        {unit.topics.map((topic, tIndex) => (
                          <div key={`topic-${tIndex}`} className="space-y-1">
                            <button
                              onClick={() => setSelectedBankFolderId(topic.id)}
                              className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors ${selectedBankFolderId === topic.id ? 'bg-amber-100 text-amber-800' : 'hover:bg-slate-200 text-slate-600'}`}
                            >
                               <FolderOpen className={`w-3.5 h-3.5 ${selectedBankFolderId === topic.id ? 'text-amber-500' : 'text-slate-400'}`} />
                               <span className="truncate">{topic.name}</span>
                            </button>
                            <div className="pl-4 space-y-1">
                              {topic.outcomes.map((outcome, oIndex) => (
                                <button
                                  key={`outcome-${oIndex}`}
                                  onClick={() => setSelectedBankFolderId(outcome.id)}
                                  className={`w-full text-left px-3 py-1.5 rounded-xl text-[10px] font-semibold flex items-center gap-2 transition-colors ${selectedBankFolderId === outcome.id ? 'bg-amber-100 text-amber-800' : 'hover:bg-slate-200 text-slate-500'}`}
                                >
                                   <FolderOpen className={`w-3 h-3 flex-shrink-0 ${selectedBankFolderId === outcome.id ? 'text-amber-500' : 'text-slate-400'}`} />
                                   <span className="truncate">{outcome.name}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                 ))}
               </div>
            </div>

            {/* Main Area config */}
            <div className="flex-1 bg-white flex flex-col h-full overflow-hidden relative">
               <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white sticky top-0 z-10">
                 <h4 className="font-bold text-slate-800">Seçilen Klasördeki Sorular</h4>
                 <button onClick={() => setShowFolderModal(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500">
                    <X className="w-5 h-5" />
                 </button>
               </div>
               <div className="flex-1 overflow-y-auto p-6">
                 {selectedBankFolderId ? (
                   <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                     {(questionBank[selectedBankFolderId] || []).map((imgUrl, i) => (
                        <div key={i} className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm flex items-center justify-center cursor-pointer hover:border-amber-400 transition-colors" onClick={() => handleSelectFromBank(imgUrl)}>
                           <img src={imgUrl} alt={`Soru ${i+1}`} className="max-w-full max-h-full object-contain" />
                           <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                             <span className="text-white font-bold bg-amber-500 px-4 py-2 rounded-full text-xs shadow-lg">Bu Soruyu Seç</span>
                           </div>
                        </div>
                     ))}
                     {(!questionBank[selectedBankFolderId] || questionBank[selectedBankFolderId].length === 0) && (
                       <div className="col-span-full py-20 flex flex-col items-center justify-center text-slate-400 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                          <FolderOpen className="w-12 h-12 mb-3 text-slate-300" />
                          <p className="font-medium text-sm">Bu klasörde soru bulunmuyor.</p>
                       </div>
                     )}
                   </div>
                 ) : (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400">
                       <FolderOpen className="w-16 h-16 mb-4 text-slate-200" />
                       <p className="font-medium">Soru seçmek için yandaki menüden bir klasör seçin.</p>
                    </div>
                 )}
               </div>
            </div>
          </div>
        </div>
      )}
      {/* Teacher Message Modal */}
      {showTeacherMessageModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[150] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col relative transform transition-all">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-50">
               <div>
                  <h3 className="font-bold text-indigo-800 flex items-center gap-2">
                    Soru Seçimi Linki Gönder
                  </h3>
                  <p className="text-xs text-indigo-600 font-medium mt-1">Öğretmen paneline mesaj olarak iletilecek</p>
               </div>
               <button onClick={() => setShowTeacherMessageModal(false)} className="p-2 hover:bg-indigo-100 rounded-full transition-colors text-indigo-500">
                  <X className="w-5 h-5" />
               </button>
            </div>
            <div className="p-6 space-y-4">
               <div>
                  <label className="text-xs font-bold text-slate-500 block mb-1">Alıcı Öğretmen</label>
                  <div className="font-bold text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-100">
                     {teachers.find(t => t.id === selectedTeacherId)?.name || "Bilinmeyen Öğretmen"}
                  </div>
               </div>
               <div>
                  <label className="text-xs font-bold text-slate-500 block mb-1">Mesaj İçeriği</label>
                  <textarea 
                    className="w-full h-32 bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20"
                    defaultValue={`Sayın ${teachers.find(t => t.id === selectedTeacherId)?.name || 'Öğretmenim'},\n\n"${exam.examName}" sınavı "${currentSubjectName}" dersi için soruları seçip kazanımlarını belirleyebilirsiniz.\n\nLütfen linke tıklayın:\nhttps://ais-edu.app/select-questions?exam=${exam.id}&subject=${encodeURIComponent(currentSubjectName)}`}
                  />
               </div>
            </div>
            <div className="p-6 bg-slate-50 flex justify-end gap-3 border-t border-slate-100">
               <button onClick={() => setShowTeacherMessageModal(false)} className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-200 rounded-xl transition-colors text-sm">İptal</button>
               <button 
                 onClick={() => {
                   alert("Link ilgili öğretmene iletilmiştir!");
                   setShowTeacherMessageModal(false);
                 }} 
                 className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-colors shadow-sm text-sm"
               >
                 Gönder
               </button>
            </div>
          </div>
        </div>
      )}

      {showNotification && (
        <div className="fixed bottom-6 inset-x-0 mx-auto w-max z-[200] max-w-[90vw]">
          <div className="bg-slate-800 text-white px-6 py-3 rounded-2xl shadow-xl flex items-center justify-center gap-3 animate-in fade-in slide-in-from-bottom-4">
             <CheckCircle2 className="w-5 h-5 text-green-400" />
             <span className="font-medium text-sm sm:text-base">{showNotification}</span>
          </div>
        </div>
      )}

      {uploadProgress && (
        <div className="fixed inset-0 z-[200] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-white p-8 rounded-3xl shadow-2xl flex flex-col items-center gap-4 w-[90%] max-w-sm">
            <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
            <h3 className="text-xl font-bold text-slate-800">Sorular Yükleniyor</h3>
            <p className="text-slate-600 font-medium font-mono text-lg">
              {uploadProgress.current} / {uploadProgress.total}
            </p>
            <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
              <div 
                className="bg-indigo-600 h-full transition-all duration-300"
                style={{ width: `${Math.round((uploadProgress.current / (uploadProgress.total || 1)) * 100)}%` }}
              ></div>
            </div>
          </div>
        </div>
      )}

      {showEvaluateSuccessModal && (
        <div className="fixed inset-0 z-[150] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden flex flex-col items-center p-8 relative transform transition-all text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-6">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2">Başarılı!</h3>
            <p className="text-slate-500 font-medium text-sm mb-8 leading-relaxed">
              Sınav Analizler İçin Hazırdır
            </p>
            <button
              onClick={() => {
                setShowEvaluateSuccessModal(false);
                if (onEvaluationComplete) onEvaluationComplete();
              }}
              className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-colors shadow-sm"
            >
              Tamam
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
