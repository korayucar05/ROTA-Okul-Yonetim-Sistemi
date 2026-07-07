import React, { useState, useEffect } from "react";
import html2pdf from 'html2pdf.js';
import { Search, Heart, MessageSquare, Trash2, AlertTriangle, CheckCircle2, X, Check, FileText, Printer, Plus, Calendar, UserPlus, Users, Save, Archive } from "lucide-react";
import { BehaviorRecord, safeStorage } from "./BehaviorModule";

// --- OKLCH and OKLAB to RGB conversion helper to prevent html2canvas parsing errors ---
function oklabToRgb(L_val: number, a_val: number, b_val: number): { r: number; g: number; b: number } {
  // OKLAB -> LMS
  const l_ = L_val + 0.3963377774 * a_val + 0.2158037573 * b_val;
  const m_ = L_val - 0.1055613458 * a_val - 0.0638541728 * b_val;
  const s_ = L_val - 0.0894841775 * a_val - 1.2914855414 * b_val;

  const l_cube = l_ * l_ * l_;
  const m_cube = m_ * m_ * m_;
  const s_cube = s_ * s_ * s_;

  // LMS -> Linear sRGB
  const r = +4.0767416621 * l_cube - 3.3077115913 * m_cube + 0.2309699292 * s_cube;
  const g = -1.2684380046 * l_cube + 2.6097574011 * m_cube - 0.3413193965 * s_cube;
  const b = -0.0041960863 * l_cube - 0.7034186147 * m_cube + 1.7076147010 * s_cube;

  // Gamma correction
  const f = (x: number) => {
    const abs = Math.abs(x);
    const res = abs >= 0.0031308 ? 1.055 * Math.pow(abs, 1 / 2.4) - 0.055 : 12.92 * abs;
    return x < 0 ? -res : res;
  };

  const R = Math.round(Math.max(0, Math.min(1, f(r))) * 255);
  const G = Math.round(Math.max(0, Math.min(1, f(g))) * 255);
  const B = Math.round(Math.max(0, Math.min(1, f(b))) * 255);

  return { r: R, g: G, b: B };
}

function parseOklch(str: string): { l: number; c: number; h: number; a: number } | null {
  const match = str.match(/oklch\(([^)]+)\)/i);
  if (!match) return null;
  const cleaned = match[1].trim();
  const tokens = cleaned.split(/[\s,+/]+/).filter(Boolean);
  if (tokens.length < 3) return null;

  let lVal = parseFloat(tokens[0]);
  if (tokens[0].endsWith("%")) {
    lVal = lVal / 100;
  }
  const cVal = parseFloat(tokens[1]);
  let hVal = parseFloat(tokens[2]);
  if (tokens[2].endsWith("deg")) {
    hVal = parseFloat(tokens[2].slice(0, -3));
  } else if (tokens[2].endsWith("rad")) {
    hVal = parseFloat(tokens[2].slice(0, -3)) * (180 / Math.PI);
  } else if (tokens[2].endsWith("turn")) {
    hVal = parseFloat(tokens[2].slice(0, -4)) * 360;
  }

  let aVal = 1;
  if (tokens.length >= 4) {
    const alphaToken = tokens[3];
    aVal = parseFloat(alphaToken);
    if (alphaToken.endsWith("%")) {
      aVal = aVal / 100;
    }
  }

  if (isNaN(lVal) || isNaN(cVal) || isNaN(hVal)) return null;
  return { l: lVal, c: cVal, h: hVal, a: aVal };
}

function parseOklab(str: string): { l: number; a: number; b: number; alpha: number } | null {
  const match = str.match(/oklab\(([^)]+)\)/i);
  if (!match) return null;
  const cleaned = match[1].trim();
  const tokens = cleaned.split(/[\s,+/]+/).filter(Boolean);
  if (tokens.length < 3) return null;

  let lVal = parseFloat(tokens[0]);
  if (tokens[0].endsWith("%")) {
    lVal = lVal / 100;
  }
  const aVal = parseFloat(tokens[1]);
  const bVal = parseFloat(tokens[2]);

  let alphaVal = 1;
  if (tokens.length >= 4) {
    const alphaToken = tokens[3];
    alphaVal = parseFloat(alphaToken);
    if (alphaToken.endsWith("%")) {
      alphaVal = alphaVal / 100;
    }
  }

  if (isNaN(lVal) || isNaN(aVal) || isNaN(bVal)) return null;
  return { l: lVal, a: aVal, b: bVal, alpha: alphaVal };
}

function oklchToRgbString(str: string): string {
  return str.replace(/oklch\([^)]+\)/gi, (match) => {
    const parsed = parseOklch(match);
    if (!parsed) return match;
    const { l, c, h, a } = parsed;

    // OKLCH -> OKLAB
    const L_val = l;
    const hRad = (h * Math.PI) / 180;
    const a_val = c * Math.cos(hRad);
    const b_val = c * Math.sin(hRad);

    const { r, g, b } = oklabToRgb(L_val, a_val, b_val);

    if (a < 1) {
      return `rgba(${r}, ${g}, ${b}, ${a})`;
    }
    return `rgb(${r}, ${g}, ${b})`;
  });
}

function oklabToRgbString(str: string): string {
  return str.replace(/oklab\([^)]+\)/gi, (match) => {
    const parsed = parseOklab(match);
    if (!parsed) return match;
    const { l, a, b, alpha } = parsed;
    const { r, g, b: rgbB } = oklabToRgb(l, a, b);
    if (alpha < 1) {
      return `rgba(${r}, ${g}, ${rgbB}, ${alpha})`;
    }
    return `rgb(${r}, ${g}, ${rgbB})`;
  });
}

function convertColorsToRgb(str: string): string {
  if (typeof str !== "string") return str;
  let val = str;
  if (val.includes("oklch")) {
    val = oklchToRgbString(val);
  }
  if (val.includes("oklab")) {
    val = oklabToRgbString(val);
  }
  return val;
}

// Hook getComputedStyle globally to intercept color functions and prevent html2canvas failures
if (typeof window !== "undefined" && !(window as any).__oklch_patched) {
  (window as any).__oklch_patched = true;
  const originalGetComputedStyle = window.getComputedStyle;
  window.getComputedStyle = function (elt, pseudoElt) {
    const style = originalGetComputedStyle(elt, pseudoElt);
    return new Proxy(style, {
      get(target, prop) {
        if (prop === "getPropertyValue") {
          return function (propertyName: string) {
            const val = target.getPropertyValue(propertyName);
            return convertColorsToRgb(val);
          };
        }
        if (typeof prop !== "string" && typeof prop !== "number") {
          return (target as any)[prop];
        }
        const value = (target as any)[prop];
        if (typeof value === "string") {
          return convertColorsToRgb(value);
        }
        if (typeof value === "function") {
          return value.bind(target);
        }
        return value;
      },
    });
  };
}


const printHtmlSafely = (htmlContent: string, customPrintStyles: string = "") => {
  const printWindow = window.open("", "_blank");
  if (printWindow) {
    printWindow.document.write(`
      <html>
        <head>
          <title>Yazdır</title>
          <style>
            body { font-family: Arial, Helvetica, sans-serif; background: white; color: black; }
            ${customPrintStyles}
          </style>
        </head>
        <body>
          ${htmlContent}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  } else {
    alert("Lütfen tarayıcınızda açılır pencerelere (pop-up) izin verin.");
  }
};

export default function DisciplineModule() {
  const [activeTab, setActiveTab] = useState("Uyarı Bildirimi");
  const [warnings, setWarnings] = useState<BehaviorRecord[]>([]);
  const [boardRecords, setBoardRecords] = useState<BehaviorRecord[]>([]);
  const [archiveRecords, setArchiveRecords] = useState<BehaviorRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [recordToRevert, setRecordToRevert] = useState<BehaviorRecord | null>(null);
  const [revertType, setRevertType] = useState<"warnings" | "board" | "disiplin-sureci" | null>(null);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isSevkConfirmModalOpen, setIsSevkConfirmModalOpen] = useState(false);
  const [recordToSevk, setRecordToSevk] = useState<BehaviorRecord | null>(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [selectedWarningForLetter, setSelectedWarningForLetter] = useState<BehaviorRecord | null>(null);
  const [warningLetterPrintPreviewContent, setWarningLetterPrintPreviewContent] = useState<string | null>(null);
  const [customBehaviors, setCustomBehaviors] = useState<any[]>([]);
  const [selectedRecordIdsForTutanak, setSelectedRecordIdsForTutanak] = useState<string[]>([]);

   // Manual student inputs
   const [isManualStudent, setIsManualStudent] = useState(false);
   const [manualStudentName, setManualStudentName] = useState("");
   const [manualStudentClassroom, setManualStudentClassroom] = useState("");
   const [manualStudentNumber, setManualStudentNumber] = useState("");
 
   // Rehberlik form states
   const [isRehberlikModalOpen, setIsRehberlikModalOpen] = useState(false);
   const [selectedRecordForRehberlik, setSelectedRecordForRehberlik] = useState<BehaviorRecord | null>(null);
   const [rehberlikSevkTarihi, setRehberlikSevkTarihi] = useState("");
   const [rehberlikDilekceKonu, setRehberlikDilekceKonu] = useState("");
   const [rehberlikGorusulenKisiler, setRehberlikGorusulenKisiler] = useState("");
   const [rehberlikGorusmeOzeti, setRehberlikGorusmeOzeti] = useState("");
   const [rehberlikPsikososyal, setRehberlikPsikososyal] = useState("");
   const [rehberlikOneriler, setRehberlikOneriler] = useState("");
   const [rehberlikOlayTarihi, setRehberlikOlayTarihi] = useState("");
   const [isRehberlikPrintPreviewOpen, setIsRehberlikPrintPreviewOpen] = useState(false);
   
   // Öğrenci İfade Formu states
   const [isIfadeModalOpen, setIsIfadeModalOpen] = useState(false);
   const [selectedRecordForIfade, setSelectedRecordForIfade] = useState<BehaviorRecord | null>(null);
   const [ifadeOlayTarihi, setIfadeOlayTarihi] = useState("");
   const [ifadeTarihi, setIfadeTarihi] = useState("");
   const [ifadeKonusu, setIfadeKonusu] = useState("");
   const [ifadeMetni, setIfadeMetni] = useState("");
   const [ifadeKurulBaskani, setIfadeKurulBaskani] = useState("");
   const [ifadeSelectedStudent, setIfadeSelectedStudent] = useState("");

   // Yazılı İfadeler Formu states
   const [isYaziliIfadeModalOpen, setIsYaziliIfadeModalOpen] = useState(false);
   const [yaziliIfadePrintPreviewContent, setYaziliIfadePrintPreviewContent] = useState<string | null>(null);
   const [selectedRecordForYaziliIfade, setSelectedRecordForYaziliIfade] = useState<BehaviorRecord | null>(null);
   const [yaziliIfadeTuru, setYaziliIfadeTuru] = useState("Öğrenci İfadesi"); // "Öğrenci İfadesi", "Şikayetçi (Mağdur) Öğrenci İfadesi", "Tanık İfadesi"
   const [yaziliIfadeTarih, setYaziliIfadeTarih] = useState("");
   const [yaziliIfadeTarihi, setYaziliIfadeTarihi] = useState("");
   const [yaziliIfadeSaati, setYaziliIfadeSaati] = useState("");
   const [yaziliIfadeYeri, setYaziliIfadeYeri] = useState("Disiplin Kurulu Odası");
   const [yaziliIfadeSelectedStudent, setYaziliIfadeSelectedStudent] = useState("");
   const [yaziliIfadeKonusu, setYaziliIfadeKonusu] = useState("");
   const [yaziliIfadeMetni, setYaziliIfadeMetni] = useState("");
   const [yaziliIfadeOlayTarihi, setYaziliIfadeOlayTarihi] = useState("");
   const [yaziliIfadeDilekceTarihi, setYaziliIfadeDilekceTarihi] = useState("");

   // Çağrı Pusulası states
   const [isCagriPusulasiModalOpen, setIsCagriPusulasiModalOpen] = useState(false);
   const [selectedRecordForCagri, setSelectedRecordForCagri] = useState<BehaviorRecord | null>(null);
   const [cagriDate, setCagriDate] = useState("");
   const [cagriMeetingDate, setCagriMeetingDate] = useState("");
   const [cagriMeetingTime, setCagriMeetingTime] = useState("");
   const [cagriMeetingPlace, setCagriMeetingPlace] = useState("Okul Müdürlüğü");
   const [cagriPrintPreviewContent, setCagriPrintPreviewContent] = useState<string | null>(null);
   const [cagriType, setCagriType] = useState("Öğrenci Çağrı Yazısı");
   const [cagriSelectedStudent, setCagriSelectedStudent] = useState("");
   
   const [cagriWitnesses, setCagriWitnesses] = useState<Array<{ id: string; name: string; classroom: string; number: string; }>>([]);
   const [cagriWitnessSearchMode, setCagriWitnessSearchMode] = useState<"search" | "manual">("search");
   const [cagriWitnessSearchTerm, setCagriWitnessSearchTerm] = useState("");
   const [cagriShowWitnessSuggestions, setCagriShowWitnessSuggestions] = useState(false);
   const [cagriSelectedWitnessForAdd, setCagriSelectedWitnessForAdd] = useState<any>(null);
   const [cagriManualWitnessName, setCagriManualWitnessName] = useState("");
   const [cagriManualWitnessClass, setCagriManualWitnessClass] = useState("");
   const [cagriManualWitnessNumber, setCagriManualWitnessNumber] = useState("");
   const [isWhatsAppPreviewOpen, setIsWhatsAppPreviewOpen] = useState(false);
   const [whatsAppMessageText, setWhatsAppMessageText] = useState("");
   const [isToplantiBilgileriModalOpen, setIsToplantiBilgileriModalOpen] = useState(false);
   const [toplantiBilgileriStudent, setToplantiBilgileriStudent] = useState("");
   const [toplantiBilgileriMeetingWith, setToplantiBilgileriMeetingWith] = useState("");
   const [toplantiBilgileriDate, setToplantiBilgileriDate] = useState("");
   const [toplantiBilgileriTime, setToplantiBilgileriTime] = useState("");
   
   // Karar states
   const [isKararModalOpen, setIsKararModalOpen] = useState(false);
   const [selectedRecordForKarar, setSelectedRecordForKarar] = useState<BehaviorRecord | null>(null);
   const [kararSelectedStudent, setKararSelectedStudent] = useState("");
   const [kararDataState, setKararDataState] = useState<any>({});

  // Tebliğler states
  const [isTebligModalOpen, setIsTebligModalOpen] = useState(false);
  const [selectedRecordForTeblig, setSelectedRecordForTeblig] = useState<BehaviorRecord | null>(null);
  const [tebligSelectedStudent, setTebligSelectedStudent] = useState("");
  const [tebligType, setTebligType] = useState("Öğrenci Tebliğ Belgesi");
  const [tebligDate, setTebligDate] = useState("");
  const [tebligSubject, setTebligSubject] = useState("");
  const [tebligText, setTebligText] = useState("");
  const [tebligSender, setTebligSender] = useState("");
  const [tebligSenderTitle, setTebligSenderTitle] = useState("");
  const [tebligReceiver, setTebligReceiver] = useState("");
   
   // Tutanak states
   const [isTutanakModalOpen, setIsTutanakModalOpen] = useState(false);
   const [tutanakDate, setTutanakDate] = useState(() => {
     const today = new Date();
     const yyyy = today.getFullYear();
     const mm = String(today.getMonth() + 1).padStart(2, '0');
     const dd = String(today.getDate()).padStart(2, '0');
     return `${yyyy}-${mm}-${dd}`;
   });
   const [tutanakTeachers, setTutanakTeachers] = useState<string[]>([]);
   const [newTeacherInput, setNewTeacherInput] = useState("");
   const [tutanakStudents, setTutanakStudents] = useState<Array<{
     id: string;
     name: string;
     classroom: string;
     number: string;
   }>>([]);
   const [studentSearchTerm, setStudentSearchTerm] = useState("");
   const [selectedStudentForTutanak, setSelectedStudentForTutanak] = useState<any | null>(null);
   const [showTeacherSuggestions, setShowTeacherSuggestions] = useState(false);
   const [showStudentSuggestions, setShowStudentSuggestions] = useState(false);
 
   const [allStudentsList, setAllStudentsList] = useState<any[]>([]);
   const [allTeachersList, setAllTeachersList] = useState<any[]>([]);
 
   useEffect(() => {
     try {
       const savedStudents = localStorage.getItem("school_students");
       if (savedStudents) {
         setAllStudentsList(JSON.parse(savedStudents));
       }
       const savedTeachers = localStorage.getItem("school_teachers");
       if (savedTeachers) {
         setAllTeachersList(JSON.parse(savedTeachers));
       }
     } catch (e) {
       console.error("Error loading students/teachers for tutanak", e);
     }
   }, [isTutanakModalOpen]);

  const getBehaviorDetails = (behaviorName: string) => {
    const match = customBehaviors.find((b) => b.name === behaviorName);
    const regName = match?.regulationName || "Milli Eğitim Bakanlığı Ortaöğretim Kurumları Yönetmeliği";
    const art = match?.article || "Madde 164";
    const sub = match?.paragraph || "1. fıkra";
    const detail = match?.content || behaviorName;
    return { regulationName: regName, article: art, paragraph: sub, content: detail };
  };

  const getRecordStudents = (record: BehaviorRecord) => {
    if (record.studentsList && record.studentsList.length > 0) {
      return record.studentsList;
    }
    return [{
      id: record.studentId,
      name: record.studentName,
      classroom: record.studentClassroom || "",
      number: record.studentNumber || ""
    }];
  };

  const formatHeaderLine = (line: string): string => {
    const trimmed = line.trim();
    if (trimmed.toUpperCase() === "T.C." || trimmed.toUpperCase() === "T.C") return "T.C.";
    
    return trimmed
      .split(" ")
      .map(word => {
        if (!word) return "";
        if (word.toUpperCase() === "T.C." || word.toUpperCase() === "T.C") return "T.C.";
        
        const upper = word.toUpperCase();
        const trUpper = word.toLocaleUpperCase("tr-TR");
        
        if (upper === "ORDU" || trUpper === "ORDU") return "ORDU";
        if (upper === "VALİLİĞİ" || upper === "VALILIGI" || trUpper === "VALİLİĞİ") return "VALİLİĞİ";
        
        if (upper === "MÜDÜRLÜĞÜ" || upper === "MUDURLUGU" || trUpper === "MÜDÜRLÜĞÜ") return "Müdürlüğü";
        if (upper === "LİSESİ" || upper === "LISESI" || trUpper === "LİSESİ") return "Lisesi";
        if (upper === "MİLLÎ" || upper === "MILLI" || trUpper === "MİLLÎ") return "Millî";
        if (upper === "EĞİTİM" || upper === "EGITIM" || trUpper === "EĞİTİM") return "Eğitim";
        if (upper === "BAKANLIĞI" || upper === "BAKANLIGI" || trUpper === "BAKANLIĞI") return "Bakanlığı";
        
        const first = word.charAt(0).toLocaleUpperCase("tr-TR");
        const rest = word.slice(1).toLocaleLowerCase("tr-TR");
        return first + rest;
      })
      .join(" ");
  };

    const getHeaderLines = (): string[] => {
    try {
      const savedA = localStorage.getItem("school_info_a_profile");
      if (savedA) {
        const parsedA = JSON.parse(savedA);
        if (parsedA && (parsedA.instLine1 || parsedA.instLine2 || parsedA.instLine3)) {
          const lines = [parsedA.instLine1, parsedA.instLine2, parsedA.instLine3].filter(Boolean);
          if (lines.length > 0) return lines;
        }
      }
      const saved = localStorage.getItem("school_inst_lines");
      let lines: string[] = [];
      if (saved) {
        lines = JSON.parse(saved);
      }
      if (!Array.isArray(lines) || lines.length === 0) {
        lines = [
          "T.C.",
          "ORDU VALİLİĞİ",
          "ORDU LİSESİ MÜDÜRLÜĞÜ",
        ];
      }
      
      const modifiedLines = [...lines];
      if (modifiedLines.length > 0) {
        const lastIdx = modifiedLines.length - 1;
        const lastLine = modifiedLines[lastIdx].trim();
        if (!lastLine.toUpperCase().endsWith("MÜDÜRLÜĞÜ")) {
          const isAllUpper = lastLine === lastLine.toUpperCase();
          const suffix = isAllUpper ? " MÜDÜRLÜĞÜ" : " Müdürlüğü";
          modifiedLines[lastIdx] = lastLine + suffix;
        }
      }
      return modifiedLines;
    } catch (e) {
      console.error(e);
      return [
        "T.C.",
        "ORDU VALİLİĞİ",
        "ORDU LİSESİ MÜDÜRLÜĞÜ",
      ];
    }
  };

    const getPrincipalName = (): string => {
    try {
      const savedA = localStorage.getItem("school_info_a_profile");
      if (savedA) {
        const parsedA = JSON.parse(savedA);
        if (parsedA && parsedA.principalName) {
          return parsedA.principalName;
        }
      }
      const saved = localStorage.getItem("school_info");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.principalName) {
          return parsed.principalName;
        }
      }
    } catch (error) {
      console.error("Error reading principalName:", error);
    }
    return "Koray Uçar";
  };

  const toggleLetterSent = async (warningId: string) => {
    try {
      const updatedWarnings = warnings.map((w) =>
        w.id === warningId ? { ...w, letterSent: !w.letterSent } : w
      );
      setWarnings(updatedWarnings);
      await safeStorage.setItem("disciplineWarnings", updatedWarnings);
    } catch (error) {
      console.error("Error toggling letter sent state:", error);
    }
  };

  const toggleSelectRecordForTutanak = (recordId: string) => {
    setSelectedRecordIdsForTutanak((prev) =>
      prev.includes(recordId) ? prev.filter((id) => id !== recordId) : [...prev, recordId]
    );
  };

  const handleSaveRehberlik = async () => {
    if (!selectedRecordForRehberlik) return;
    
    // Save the form data to the record
    try {
      const updatedBoardRecords = boardRecords.map((rec) => {
        if (rec.id === selectedRecordForRehberlik.id) {
          const completedSteps = rec.completedSteps ? { ...rec.completedSteps } : {};
          completedSteps["Rehberlik Servisi Raporu"] = true; // Mark as completed
          return { 
            ...rec, 
            completedSteps,
            rehberlikData: {
              ...rec.rehberlikData,
              rehberlikSevkTarihi,
              rehberlikOlayTarihi,
              rehberlikDilekceKonu,
              rehberlikGorusulenKisiler,
              rehberlikGorusmeOzeti,
              rehberlikPsikososyal,
              rehberlikOneriler
            }
          };
        }
        return rec;
      });
      setBoardRecords(updatedBoardRecords);
      await safeStorage.setItem("disciplineBoardRecords", updatedBoardRecords);
      
      setSuccessMessage(`${selectedRecordForRehberlik.studentName || "Öğrenci"} için Rehberlik Görüşme Formu başarıyla kaydedildi.`);
      setIsSuccessModalOpen(true);
      setIsRehberlikModalOpen(false);
    } catch (error) {
      console.error("Error saving rehberlik form:", error);
      alert("Kaydetme sırasında bir hata oluştu.");
    }
  };

  const handleActualPrintRehberlik = () => {
    if (!selectedRecordForRehberlik) return;

    let printSection = document.getElementById("print-section");
    if (!printSection) {
      printSection = document.createElement("div");
      printSection.id = "print-section";
      document.body.appendChild(printSection);
    }

    const studentsText = getRecordStudents(selectedRecordForRehberlik)
      .map((s) => `${s.name} (${s.classroom} - No: ${s.number || s.id})`)
      .join(", ");
    
    const headerLines = getHeaderLines();
    const schoolName = headerLines.length > 2 ? headerLines[2] : "Okulu";

    const htmlContent = `
      <div style="font-family: 'Times New Roman', Times, serif; color: #000; padding: 20px; line-height: 1.5; font-size: 14px; max-width: 900px; margin: 0 auto;">
        
        <!-- Header Image & Title -->
        <div style="text-align: center; margin-bottom: 20px; border-bottom: 3px solid #0f766e; padding-bottom: 10px; display: flex; align-items: center; justify-content: center; gap: 15px;">
          <h2 style="font-size: 18px; font-weight: bold; margin: 0; color: #0f766e; text-transform: uppercase;">DİSİPLİN KURULU İÇİN ÖĞRENCİ GÖRÜŞME FORMU</h2>
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 13px;">
          <tbody>
            <tr>
              <td style="border: none; padding: 8px; width: 25%; font-weight: bold; background-color: #f1f5f9;">Okulu:</td>
              <td style="border: none; padding: 8px; width: 75%;" colspan="3">${schoolName}</td>
            </tr>
            <tr>
              <td style="border: none; padding: 8px; width: 25%; font-weight: bold; background-color: #f1f5f9;">Olay Tarihi:</td>
              <td style="border: none; padding: 8px; width: 25%;">${rehberlikOlayTarihi.split('-').reverse().join('.')}</td>
              <td style="border: none; padding: 8px; width: 25%; font-weight: bold; background-color: #f1f5f9;">Rehberlik Servisine<br/>Sevk Tarihi:</td>
              <td style="border: none; padding: 8px; width: 25%;">${rehberlikSevkTarihi.split('-').reverse().join('.')}</td>
            </tr>
            <tr>
              <td style="border: none; padding: 8px; font-weight: bold; background-color: #f1f5f9;">Dilekçe Konu/Sayı/No:</td>
              <td style="border: none; padding: 8px;" colspan="3">${rehberlikDilekceKonu || ""}</td>
            </tr>
          </tbody>
        </table>

        <!-- Olayda Adı Geçenler -->
        <div style="border: none; padding: 10px; margin-bottom: 10px; min-height: 80px;">
          <div style="font-weight: bold; color: #475569; font-size: 12px; margin-bottom: 5px;">Olayda Adı Geçen Öğrenci/Öğrenciler (Ad Soyad, Sınıf, No):</div>
          <div style="font-size: 13px;">${studentsText}</div>
        </div>

        <!-- Görüşülen Kişiler -->
        <div style="border: none; padding: 10px; margin-bottom: 10px; min-height: 80px;">
          <div style="font-weight: bold; color: #475569; font-size: 12px; margin-bottom: 5px;">Olayla İlgili Görüşülen Kişiler:</div>
          <div style="font-size: 13px; white-space: pre-wrap;">${rehberlikGorusulenKisiler}</div>
        </div>

        <!-- Görüşmenin Özeti -->
        <div style="border: none; padding: 10px; margin-bottom: 10px; min-height: 120px;">
          <div style="font-weight: bold; color: #475569; font-size: 12px; margin-bottom: 5px;">Olayla İlgili Görüşmenin Özeti:</div>
          <div style="font-size: 13px; text-align: justify; white-space: pre-wrap;">${rehberlikGorusmeOzeti}</div>
        </div>

        <!-- Psikososyal İnceleme -->
         <div style="border: none; padding: 10px; margin-bottom: 10px; min-height: 120px;">
          <div style="font-weight: bold; color: #475569; font-size: 12px; margin-bottom: 5px;">Olayla İlgili Öğrenci/Öğrencilerin Psikososyal İncelenmesi:</div>
          <div style="font-size: 13px; text-align: justify; white-space: pre-wrap;">${rehberlikPsikososyal}</div>
        </div>

        <!-- Görüş ve Öneriler -->
        <div style="border: none; padding: 10px; margin-bottom: 40px; min-height: 120px;">
          <div style="font-weight: bold; color: #475569; font-size: 12px; margin-bottom: 5px;">Rehberlik Öğretmeninin Konuyla İlgili Görüş ve Önerileri:</div>
          <div style="font-size: 13px; text-align: justify; white-space: pre-wrap;">${rehberlikOneriler}</div>
        </div>

        <!-- Imza Alanı -->
        <div style="display: flex; justify-content: flex-end; margin-top: 50px;">
          <div style="text-align: center; width: 250px;">
            <div style="font-size: 13px; margin-bottom: 10px;">..../..../.......</div>
            <div style="border-bottom: 1px dotted #000; width: 100%; height: 30px; margin-bottom: 5px;"></div>
            <div style="font-size: 13px; font-weight: bold;">Okul Rehberlik Öğretmeni</div>
          </div>
        </div>

      </div>
    `;

    printHtmlSafely(htmlContent, "@page { size: A4 portrait; margin: 10mm; }");
  };

  const handleDownloadPdfRehberlik = () => {
    const element = document.getElementById('rehberlik-print-section');
    if (element) {
      const opt = {
        margin: 10,
        filename: 'Rehberlik_Gorusme_Formu.pdf',
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const }
      };
      html2pdf().set(opt).from(element).save();
    }
  };

  const handleWhatsAppPreview = () => {
    if (!selectedRecordForCagri) return;

    let stdName = "";
    if (selectedRecordForCagri.studentsList) {
      const std = selectedRecordForCagri.studentsList.find(s => s.id === cagriSelectedStudent);
      if (std) {
        stdName = std.name;
      }
    } else {
      stdName = selectedRecordForCagri.studentName;
    }

    if (cagriType === "Tanık Çağrı Yazısı") {
      if (cagriWitnesses.length > 0) {
        stdName = cagriWitnesses.map(w => w.name).join(", ");
      }
    } else if (cagriType === "Şikayetçi (Mağdur) Çağrı Yazısı") {
      const complainants = selectedRecordForCagri.complainantStudents || [];
      if (complainants.length > 0) {
        stdName = complainants.map(c => c.name).join(", ");
      }
    }

    const targetName = cagriType === "Veli Çağrı Yazısı" ? `Sayın ${stdName} velisi` : `Sayın ${stdName}`;
    const dateStr = cagriMeetingDate ? cagriMeetingDate.split('-').reverse().join('.') : "..../..../202...";
    const timeStr = cagriMeetingTime || "....:....";
    const placeStr = cagriMeetingPlace || "Okul Müdürlüğü";

    const msg = `${targetName},\n\nOkulumuz Öğrenci Davranışlarını Değerlendirme Kurulu tarafından yürütülmekte olan bir konuyla ilgili olarak bilginize/ifadenize başvurulmak üzere aşağıda belirtilen tarih, saat ve yerde bulunmanız gerekmektedir.\n\nToplantı Tarihi: ${dateStr}\nToplantı Saati: ${timeStr}\nToplantı Yeri: ${placeStr}\n\nGereğini rica ederim.\nOkul Müdürü: ${getPrincipalName()}`;

    setWhatsAppMessageText(msg);
    setIsWhatsAppPreviewOpen(true);
  };

  const handleSaveCagriPusulasi = async () => {
    if (!selectedRecordForCagri) return;
    
    try {
      let updatedRecord: any = null;
      const updatedBoardRecords = boardRecords.map((rec) => {
        if (rec.id === selectedRecordForCagri.id) {
          const completedSteps = rec.completedSteps ? { ...rec.completedSteps } : {};
          completedSteps["Çağrı Yazısı"] = true; // Mark as completed
          const newRec = { 
            ...rec, 
            completedSteps,
            cagriData: {
              ...rec.cagriData,
              [cagriType === "Tanık Çağrı Yazısı" ? "witnesses" : cagriType === "Şikayetçi (Mağdur) Çağrı Yazısı" ? "complainants" : cagriSelectedStudent]: {
                cagriDate,
                cagriMeetingDate,
                cagriMeetingTime,
                cagriMeetingPlace,
                cagriType,
                ...(cagriType === "Tanık Çağrı Yazısı" ? { witnesses: cagriWitnesses } : {})
              }
            }
          };
          updatedRecord = newRec;
          return newRec;
        }
        return rec;
      });
      if (updatedRecord) {
        setSelectedRecordForCagri(updatedRecord);
      }
      setBoardRecords(updatedBoardRecords);
      await safeStorage.setItem("disciplineBoardRecords", updatedBoardRecords);
    } catch (error) {
      console.error("Error saving cagri form:", error);
    }
  };

  const handleSaveAndPreviewCagriPusulasi = async () => {
    if (!selectedRecordForCagri) return;
    
    try {
      let updatedRecord: any = null;
      const updatedBoardRecords = boardRecords.map((rec) => {
        if (rec.id === selectedRecordForCagri.id) {
          const completedSteps = rec.completedSteps ? { ...rec.completedSteps } : {};
          completedSteps["Çağrı Yazısı"] = true; // Mark as completed
          const newRec = { 
            ...rec, 
            completedSteps,
            cagriData: {
              ...rec.cagriData,
              [cagriType === "Tanık Çağrı Yazısı" ? "witnesses" : cagriType === "Şikayetçi (Mağdur) Çağrı Yazısı" ? "complainants" : cagriSelectedStudent]: {
                cagriDate,
                cagriMeetingDate,
                cagriMeetingTime,
                cagriMeetingPlace,
                cagriType,
                ...(cagriType === "Tanık Çağrı Yazısı" ? { witnesses: cagriWitnesses } : {})
              }
            }
          };
          updatedRecord = newRec;
          return newRec;
        }
        return rec;
      });
      if (updatedRecord) {
        setSelectedRecordForCagri(updatedRecord);
      }
      setBoardRecords(updatedBoardRecords);
      await safeStorage.setItem("disciplineBoardRecords", updatedBoardRecords);
    } catch (error) {
      console.error("Error saving cagri form:", error);
    }

    const headerLines = getHeaderLines();
    const formattedHeader = headerLines.map((line: string) => {
      const formatted = line.replace(/(\r\n|\n|\r)/gm, "");
      const isTC = formatted === "T.C.";
      return '<h1 style="font-size: 14px; margin: 0 0 ' + (isTC ? '1px' : '4px') + ' 0; line-height: 1.1; font-weight: bold;">' + formatted + '</h1>';
    }).join("");

    let htmlContent = "";

    const generatePageHTML = (addresseeName: string, isLast: boolean) => {
      return `
        <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; color: #000; font-size: 12pt; line-height: 1.5; ${!isLast ? 'page-break-after: always;' : ''}">
          <div style="text-align: center; margin-bottom: 30px;">
            ${formattedHeader}
            <h2 style="font-size: 14pt; font-weight: bold; margin: 20px 0 10px 0; text-transform: uppercase;">${cagriType.toLocaleUpperCase('tr-TR')}</h2>
          </div>
          
          <div style="text-align: right; margin-bottom: 40px;">
            Tarih: ${cagriDate ? cagriDate.split('-').reverse().join('.') : "..../..../202..."}
          </div>

          <div style="margin-bottom: 30px;">
            Sayın: ${addresseeName}
          </div>

          <div style="text-indent: 40px; margin-bottom: 20px; text-align: justify; line-height: 1.8;">
            Okulumuz Öğrenci Davranışlarını Değerlendirme Kurulu tarafından yürütülmekte olan bir konuyla ilgili olarak bilginize/ifadenize başvurulmak üzere aşağıda belirtilen tarih, saat ve yerde bulunmanız gerekmektedir.
          </div>
          
          <div style="margin-left: 40px; margin-bottom: 30px; line-height: 1.8;">
            <table style="border-collapse: collapse; font-size: inherit; font-family: inherit; color: inherit;">
              <tr>
                <td style="padding: 0 10px 0 0;"><strong>Toplantı Tarihi</strong></td>
                <td style="padding: 0 10px 0 0;">:</td>
                <td style="padding: 0;">${cagriMeetingDate ? cagriMeetingDate.split('-').reverse().join('.') : "..../..../202..."}</td>
              </tr>
              <tr>
                <td style="padding: 0 10px 0 0;"><strong>Toplantı Saati</strong></td>
                <td style="padding: 0 10px 0 0;">:</td>
                <td style="padding: 0;">${cagriMeetingTime || "....:...."}</td>
              </tr>
              <tr>
                <td style="padding: 0 10px 0 0;"><strong>Toplantı Yeri</strong></td>
                <td style="padding: 0 10px 0 0;">:</td>
                <td style="padding: 0;">${cagriMeetingPlace || "...................................."}</td>
              </tr>
            </table>
          </div>

          <div style="margin-bottom: 50px;">
            Gereğini rica ederim.
          </div>

          <div style="display: flex; justify-content: flex-end; margin-top: 50px; padding-right: 40px;">
            <div style="text-align: center;">
              <div style="margin-bottom: 10px; font-weight: bold;">${getPrincipalName()}</div>
              <div>Okul Müdürü</div>
            </div>
          </div>
        </div>
      `;
    };

    if (cagriType === "Tanık Çağrı Yazısı") {
      if (cagriWitnesses.length === 0) {
        htmlContent = generatePageHTML("<strong>......................................................................</strong>", true);
      } else {
        htmlContent = cagriWitnesses.map((witness, idx) => {
          const addresseeName = `<strong>${witness.name}</strong> (${witness.classroom} sınıfı, ${witness.number ? witness.number + ' numaralı öğrenci' : 'öğrencisi'})`;
          return generatePageHTML(addresseeName, idx === cagriWitnesses.length - 1);
        }).join("");
      }
    } else if (cagriType === "Şikayetçi (Mağdur) Çağrı Yazısı") {
      const complainants = selectedRecordForCagri.complainantStudents || [];
      if (complainants.length === 0) {
        htmlContent = generatePageHTML("<strong>......................................................................</strong>", true);
      } else {
        htmlContent = complainants.map((comp, idx) => {
          const addresseeName = `<strong>${comp.name}</strong> (${comp.classroom} sınıfı, ${comp.number ? comp.number + ' numaralı öğrenci' : 'öğrencisi'})`;
          return generatePageHTML(addresseeName, idx === complainants.length - 1);
        }).join("");
      }
    } else {
      let addressee = "";
      let stdName = "";
      let stdClass = "";
      let stdNumber = "";
      if (selectedRecordForCagri.studentsList) {
        const std = selectedRecordForCagri.studentsList.find(s => s.id === cagriSelectedStudent);
        if (std) {
          stdName = std.name;
          stdClass = std.classroom;
          stdNumber = std.number;
        }
      } else {
        stdName = selectedRecordForCagri.studentName;
        stdClass = selectedRecordForCagri.studentClassroom;
        stdNumber = selectedRecordForCagri.studentNumber;
      }

      if (!stdName) {
        addressee = "<strong>......................................................................</strong>";
      } else if (cagriType === "Veli Çağrı Yazısı") {
        addressee = `<strong>${stdName}</strong>'nın Velisi (${stdClass} sınıfı)`;
      } else {
        addressee = `<strong>${stdName}</strong> (${stdClass} - No: ${stdNumber || 'Belirtilmedi'})`;
      }
      
      htmlContent = generatePageHTML(addressee, true);
    }

    setCagriPrintPreviewContent(htmlContent);
    printHtmlSafely(htmlContent, "@page { size: A5 portrait; margin: 15mm; }");
    setTimeout(() => {
      setCagriPrintPreviewContent(null);
    }, 1000);
  };

  const handleActualCagriPrint = () => {
    if (!cagriPrintPreviewContent) return;
    printHtmlSafely(cagriPrintPreviewContent, "@page { size: A5 portrait; margin: 15mm; }");
  };

  const handleSaveAndPrintKarar = async () => {
    if (!selectedRecordForKarar) return;
    
    // Save the form data to the record
    try {
      let updatedRecord: any = null;
      const updatedBoardRecords = boardRecords.map((rec) => {
        if (rec.id === selectedRecordForKarar.id) {
          const completedSteps = rec.completedSteps ? { ...rec.completedSteps } : {};
          completedSteps["Karar"] = true; // Mark as completed
          const newRec = { 
            ...rec, 
            completedSteps,
            kararData: {
              ...rec.kararData,
              [kararSelectedStudent]: {
                ...kararDataState
              }
            }
          };
          updatedRecord = newRec;
          return newRec;
        }
        return rec;
      });
      if (updatedRecord) {
        setSelectedRecordForKarar(updatedRecord);
      }
      setBoardRecords(updatedBoardRecords);
      await safeStorage.setItem("disciplineBoardRecords", updatedBoardRecords);
    } catch (error) {
      console.error("Error saving karar form:", error);
    }
    
    let stdName = "";
    let stdClass = "";
    let stdNumber = "";
    if (selectedRecordForKarar.studentsList) {
      const std = selectedRecordForKarar.studentsList.find(s => s.id === kararSelectedStudent);
      if (std) {
        stdName = std.name;
        stdClass = std.classroom;
        stdNumber = std.number;
      }
    } else {
      stdName = selectedRecordForKarar.studentName;
      stdClass = selectedRecordForKarar.studentClassroom;
      stdNumber = selectedRecordForKarar.studentNumber;
    }
    
    const k = kararDataState;
    const dateFormatted = k.kararTarihi ? k.kararTarihi.split('-').reverse().join('.') : "";

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; line-height: 1.4; color: #000; font-size: 12pt;">
        <h2 style="text-align: center; margin-bottom: 20px; font-size: 14pt; padding-bottom: 10px;">OKUL ÖDÜL ve DİSİPLİN KURULU KARARI</h2>
        
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 15px;">
          <tr>
            <td style="border: none; padding: 4px 8px; width: 30%;">Karar No</td>
            <td style="border: none; padding: 4px 8px; width: 70%;">: ${k.kararNo || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">Karar Tarihi</td>
            <td style="border: none; padding: 4px 8px;">: ${dateFormatted}</td>
          </tr>
        </table>
        
        <div style="font-weight: bold; margin-bottom: 5px;"><u>Öğrencinin</u></div>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 15px;">
          <tr>
            <td style="border: none; padding: 4px 8px; width: 30%;">1. Adı Soyadı</td>
            <td style="border: none; padding: 4px 8px; width: 70%;">: ${stdName}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">2. Doğum Tarihi</td>
            <td style="border: none; padding: 4px 8px;">: ${k.dogumTarihi || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">3. T.C.</td>
            <td style="border: none; padding: 4px 8px;">: ${k.tcNo || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">4. Sınıfı, dönemi, bölümü ve okul numarası</td>
            <td style="border: none; padding: 4px 8px;">: ${stdClass} / No: ${stdNumber}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">5. Paralı/parasız yatılı veya gündüzlü olduğu</td>
            <td style="border: none; padding: 4px 8px;">: ${k.ogrenimDurumu || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">6. Başarı Durumu</td>
            <td style="border: none; padding: 4px 8px;">: ${k.basariDurumu || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">7. Sağlık Durumu</td>
            <td style="border: none; padding: 4px 8px;">: ${k.saglikDurumu || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">8. Ailesinin ekonomik durumu</td>
            <td style="border: none; padding: 4px 8px;">: ${k.ekonomikDurum || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">9. Ailesinin birlikte oturup oturmadığı</td>
            <td style="border: none; padding: 4px 8px;">: ${k.birlikteOturma || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">10. Anne-babasının sağ olup olmadığı</td>
            <td style="border: none; padding: 4px 8px;">: ${k.anneBabaSag || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">11. Anne-babasının öz olup olmadığı</td>
            <td style="border: none; padding: 4px 8px;">: ${k.anneBabaOz || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">12. Ailesinin yanında okuyup okumadığı</td>
            <td style="border: none; padding: 4px 8px;">: ${k.ailesiYaninda || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">13. Büyüyüp yetiştiği çevre</td>
            <td style="border: none; padding: 4px 8px;">: ${k.yetistigiCevre || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">14. Ailesinin oturduğu yer ve açık adresi</td>
            <td style="border: none; padding: 4px 8px;">: ${k.adres || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">15. Şimdiye kadar aldığı cezalar ve genel durumu</td>
            <td style="border: none; padding: 4px 8px;">: ${k.oncekiCezalar || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">16. Cezayı gerektiren davranışın yapıldığı yer ve tarih</td>
            <td style="border: none; padding: 4px 8px;">: ${k.olayYeriTarihi || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">17. Cezayı gerektiren davranışın çeşidi</td>
            <td style="border: none; padding: 4px 8px;">: ${k.davranisCesidi || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px;">18. Cezayı gerektiren davranışın nedeni</td>
            <td style="border: none; padding: 4px 8px;">: ${k.davranisNedeni || ""}</td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px; vertical-align: top;">
              19. Olayla ilgili olarak;<br/>
              a) Cezalandırılan öğrencinin ifadesinin özeti<br/>
              b) Tanıkların ifadesinin özeti<br/>
              c) Varsa cezayı gerektiren davranışın tespitine yarayan diğer deliller
            </td>
            <td style="border: none; padding: 4px 8px; vertical-align: top;">
              <b>A)</b> ${k.ifadeOzeti || ""}<br/><br/>
              <b>B)</b> ${k.tanikOzeti || ""}<br/><br/>
              <b>C)</b> ${k.digerDeliller || ""}
            </td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px; vertical-align: top;">
              20. Cezayı hafifleten veya şiddetlendiren nedenler
            </td>
            <td style="border: none; padding: 4px 8px; vertical-align: top;">
              <div style="margin-bottom: 5px;">M.E.B. Ortaöğretim Kurumları Ödül ve Disiplin Yön. Madde 16 "Ceza Takdirinde Dikkat Edilecek Hususlar" incelenmiştir.</div>
              <div style="display: flex; margin-bottom: 2px;"><div style="width: 250px;">Sınıf Arkadaşlarının Öğrenci Hakkında Kanaati</div><div>: ${k.arkadasKanaati || ""}</div></div>
              <div style="display: flex;"><div style="width: 250px;">Sınıf Öğretmeninin ve Diğer Öğretmenlerinin Kanaati</div><div>: ${k.ogretmenKanaati || ""}</div></div>
            </td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px; vertical-align: top;">21. Okul Öğrenci Ödül ve Disiplin Kurulunun kanaati</td>
            <td style="border: none; padding: 4px 8px; vertical-align: top; text-align: justify;">
              : Öğrencinin yapmış olduğu davranışın <u>M.E.B.</u> Ortaöğretim Kurumları Ödül ve Disiplin Yönetmeliğindeki karşılığı 12 / ${k.kurulKanaatiMaddeBendi || "..."} 'a göre "<b>${k.kurulKanaatiDavranis || "........................................................"}</b>" dır. Okul Ödül ve Disiplin Kurulu ceza takdirinde dikkat edilecek hususları ve rehberlik servisinin raporunu da inceleyerek öğrenciye gerekli konularda bilgilendirme de yaparak cezasının uygulanmasına-indirilmesine ve "<b>${k.kurulKanaatiCeza || "........................................................"}</b>" cezasının verilmesi kanaat getirmiştir.
            </td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px; vertical-align: top;">22. Verilen Cezanın çeşidi ve dayandığı yönetmelik maddesi</td>
            <td style="border: none; padding: 4px 8px; vertical-align: top;">
              : <u>M.E.B.</u> Ortaöğretim Kurumları Ödül ve Disiplin Yön. Madde <u>12 / ${k.cezaMaddeBendi || "...."}</u> bendi <u>${k.cezaFikrasi || "......."}</u> numaralı fıkrası uygulanmıştır.
            </td>
          </tr>
          <tr>
            <td style="border: none; padding: 4px 8px; vertical-align: top;">23. Okul Öğrenci Ödül ve Disiplin Kurulunun kararı</td>
            <td style="border: none; padding: 4px 8px; vertical-align: top;">: ${k.kurulKarari || ""}</td>
          </tr>
        </table>
        
        <table style="width: 100%; text-align: center; margin-top: 30px; margin-bottom: 30px; table-layout: fixed; font-weight: bold; font-size: 11px;">
          <tr>
            <td style="width: 22%; vertical-align: top;">
              Üye<br/>
              <span style="font-weight: normal; font-size: 10px; display: block; margin: 10px 0;">${k.uye1 || "..................................."}</span>
              <div style="border-top: 1px dotted #000; padding-top: 4px;">
                ${k.uye1Unvan || "Öğretmeni"}
              </div>
            </td>
            <td style="width: 4%;"></td>
            <td style="width: 22%; vertical-align: top;">
              Üye<br/>
              <span style="font-weight: normal; font-size: 10px; display: block; margin: 10px 0;">${k.uye2 || "..................................."}</span>
              <div style="border-top: 1px dotted #000; padding-top: 4px;">
                ${k.uye2Unvan || "Öğretmeni"}
              </div>
            </td>
            <td style="width: 4%;"></td>
            <td style="width: 22%; vertical-align: top;">
              Üye<br/>
              <span style="font-weight: normal; font-size: 10px; display: block; margin: 10px 0;">${k.uye3 || "..................................."}</span>
              <div style="border-top: 1px dotted #000; padding-top: 4px;">
                Okul Aile Birliği Üyesi
              </div>
            </td>
            <td style="width: 4%;"></td>
            <td style="width: 22%; vertical-align: top;">
              Üye<br/>
              <span style="font-weight: normal; font-size: 10px; display: block; margin: 10px 0;">${k.uye4 || "..................................."}</span>
              <div style="border-top: 1px dotted #000; padding-top: 4px;">
                Onur Kurulu İkinci Başkanı
              </div>
            </td>
          </tr>
        </table>
        
        <table style="width: 100%; text-align: center; font-weight: bold; font-size: 11px; table-layout: fixed;">
          <tr>
            <td style="width: 50%; vertical-align: top;">
              Okul Disiplin Kurulu Başkanı<br/>
              <span style="font-weight: normal; font-size: 10px; display: block; margin: 15px 0;">${k.baskan || "..................................."}</span>
              <div style="border-top: 1px dotted #000; width: 70%; margin: 0 auto; padding-top: 4px;">
                Müdür Başyardımcısı
              </div>
            </td>
            <td style="width: 50%; vertical-align: top;">
              <u>U Y G U N D U R</u><br/>
              <span style="font-weight: normal; font-size: 10px; display: block; margin: 3px 0;">${dateFormatted || ".... / .... / 20...."}</span>
              <span style="font-weight: normal; font-size: 10px; display: block; margin: 5px 0 10px 0;">${k.mudur || "..................................."}</span>
              <div style="border-top: 1px dotted #000; width: 70%; margin: 0 auto; padding-top: 4px;">
                Okul Müdürü
              </div>
            </td>
          </tr>
        </table>
      </div>
    `;

    const printStyles = `
        #print-section table {
          border-collapse: collapse !important;
          border: none !important;
          margin-bottom: 12px;
        }
        #print-section td {
          border: none !important;
          padding: 4px 8px !important;
        }
        #print-section * {
          font-size: 12pt !important;
        }
        #print-section h2 {
          font-size: 14pt !important;
        }
        @page { size: A4 portrait; margin: 10mm; }
    `;

    printHtmlSafely(htmlContent, printStyles);
  };

  const handleSaveYaziliIfadeOnly = async () => {
    if (!selectedRecordForYaziliIfade) return;
    
    // Save the form data to the record
    try {
      let updatedRecord: any = null;
      const updatedBoardRecords = boardRecords.map((rec) => {
        if (rec.id === selectedRecordForYaziliIfade.id) {
          const completedSteps = rec.completedSteps ? { ...rec.completedSteps } : {};
          completedSteps["Yazılı İfadeler"] = true; // Mark as completed
          const newRec = { 
            ...rec, 
            completedSteps,
            yaziliIfadeData: {
              ...rec.yaziliIfadeData,
              [yaziliIfadeSelectedStudent]: {
                yaziliIfadeTuru,
                yaziliIfadeTarih,
                yaziliIfadeTarihi,
                yaziliIfadeSaati,
                yaziliIfadeYeri,
                yaziliIfadeSelectedStudent,
                yaziliIfadeKonusu,
                yaziliIfadeMetni,
                yaziliIfadeOlayTarihi,
                yaziliIfadeDilekceTarihi
              }
            }
          };
          updatedRecord = newRec;
          return newRec;
        }
        return rec;
      });
      if (updatedRecord) {
        setSelectedRecordForYaziliIfade(updatedRecord);
      }
      setBoardRecords(updatedBoardRecords);
      await safeStorage.setItem("disciplineBoardRecords", updatedBoardRecords);
    } catch (error) {
      console.error("Error saving yazili ifade form:", error);
    }
  };

  const handleSaveAndPreviewYaziliIfade = async () => {
    if (!selectedRecordForYaziliIfade) return;
    
    // First save the data
    await handleSaveYaziliIfadeOnly();

    let students: any[] = [];
    if (yaziliIfadeTuru === "Öğrenci İfadesi") {
      students = getRecordStudents(selectedRecordForYaziliIfade);
    } else if (yaziliIfadeTuru === "Şikayetçi (Mağdur) Öğrenci İfadesi") {
      students = selectedRecordForYaziliIfade.complainantStudents || [];
    } else if (yaziliIfadeTuru === "Tanık İfadesi") {
      students = selectedRecordForYaziliIfade.cagriData?.["witnesses"]?.witnesses || [];
    }

    const selectedStudentObj = students.find(s => (s.id || s.name) === yaziliIfadeSelectedStudent) || students[0];
    const studentName = selectedStudentObj ? selectedStudentObj.name : "";

    const formattedTarihi = yaziliIfadeTarihi ? yaziliIfadeTarihi.split('-').reverse().join('.') : "..../..../20....";
    const formattedOlayTarihi = yaziliIfadeOlayTarihi ? yaziliIfadeOlayTarihi.split('-').reverse().join('.') : "..../..../20....";
    const formattedDilekceTarihi = yaziliIfadeDilekceTarihi ? yaziliIfadeDilekceTarihi.split('-').reverse().join('.') : "..../..../20....";

    const headerLines = getHeaderLines();
    const schoolNameLine = headerLines.find(l => l.toUpperCase().endsWith("MÜDÜRLÜĞÜ")) || "ORDU LİSESİ MÜDÜRLÜĞÜ";

    const isTanik = yaziliIfadeTuru === "Tanık İfadesi";
    let htmlContent = "";

    const primaryStudents = getRecordStudents(selectedRecordForYaziliIfade);
    const primaryStdsString = primaryStudents.map(s => {
      const parts = [];
      if (s.classroom) parts.push(`${s.classroom} sınıfı`);
      if (s.number || s.id) parts.push(`${s.number || s.id} numaralı`);
      const details = parts.length > 0 ? ` (${parts.join(", ")})` : "";
      return `<strong>${s.name}</strong>${details}`;
    }).join(", ");


    let committeeMembersHTML = "";
    let baskanName = "";
    try {
      const saved = localStorage.getItem("school_committees");
      if (saved) {
        const committees = JSON.parse(saved);
        const disciplineCommittee = committees.find((c: any) => c.name.toLowerCase().includes("davranışlarını değerlendirme") || c.name.toLowerCase().includes("disiplin"));
        if (disciplineCommittee) {
          baskanName = disciplineCommittee.presidentName || "";
          
          if (!isTanik) {
            const activeMembers = disciplineCommittee.members.filter((m: any) => !m.role.toLowerCase().includes("yedek")).slice(0, 2);
            
            let signatures = activeMembers.map((m: any) => `
              <div style="flex: 1;">
                <div style="font-weight: normal; font-size: 12pt; display: block;">Üye</div>
                <div style="font-weight: bold;">${m.teacherName}</div>
                <div style="font-weight: normal; font-size: 12pt; margin-top: 30px; display: block;">İmza</div>
              </div>
            `);
            
            signatures.push(`
              <div style="flex: 1;">
                <div style="font-weight: normal; font-size: 12pt; display: block;">Kurul Başkanı</div>
                <div style="font-weight: bold;">${baskanName}</div>
                <div style="font-weight: normal; font-size: 12pt; margin-top: 30px; display: block;">İmza</div>
              </div>
            `);
            
            committeeMembersHTML = `
              <div style="display: flex; justify-content: space-between; margin-top: 25px; margin-bottom: 25px; font-family: Arial, sans-serif; font-size: 12pt; text-align: center; page-break-inside: avoid;">
                ${signatures.join('')}
              </div>
            `;
          }
        }
      }
    } catch (e) {}

    if (!committeeMembersHTML && !isTanik) {
        committeeMembersHTML = `
        <div style="display: flex; justify-content: space-between; margin-top: 25px; margin-bottom: 25px; font-family: Arial, sans-serif; font-size: 12pt; font-weight: bold; text-align: center; page-break-inside: avoid;">
          <div style="width: 33.33%;">
            Üye (Öğretmen)<br>
            <span style="font-weight: normal; font-size: 12pt; margin-top: 40px; display: block;">İmza</span>
          </div>
          <div style="width: 33.33%;">
            Üye (Öğretmen)<br>
            <span style="font-weight: normal; font-size: 12pt; margin-top: 40px; display: block;">İmza</span>
          </div>
          <div style="width: 33.33%;">
            Disiplin Kurulu Başkanı<br>
            <span style="font-weight: normal; font-size: 12pt; margin-top: 40px; display: block;">İmza</span>
          </div>
        </div>
        `;
    }

    if (isTanik) {
      htmlContent = `
      <div class="print-container" style="font-family: Arial, Helvetica, sans-serif; color: #000; padding: 25px 30px; line-height: 1.4; font-size: 12pt; max-width: 800px; margin: 0 auto; background: #fff; box-sizing: border-box; text-align: justify;">
        
        <!-- School Title -->
        <div style="text-align: center; font-weight: bold; font-size: 12pt; margin-bottom: 25px; font-family: Arial, sans-serif; line-height: 1.5;">
          ${getHeaderLines().map(l => l.toUpperCase()).join("<br>")}
        </div>

        <!-- Document Main Title -->
        <div style="text-align: center; margin-bottom: 5px; position: relative; height: 45px;">
          <h2 style="font-size: 14pt; font-weight: bold; margin: 0; font-family: Arial, sans-serif; letter-spacing: 0.5px;">DİSİPLİN KURULU TANIK ÖĞRENCİ İFADE TUTANAĞI</h2>
          
          <!-- Date in title row (right aligned) -->
          <div style="position: absolute; right: 5px; bottom: 0; font-size: 12pt; font-weight: bold; font-family: Arial, sans-serif;">
            ${formattedTarihi}
          </div>
        </div>

        <!-- Main Form Table -->
        <table style="width: 100%; border-collapse: collapse; margin-top: 15px; font-family: Arial, sans-serif; font-size: 12pt;">
          <tbody>
            <tr>
              <td style="padding: 10px 12px; font-weight: bold; width: 18%; text-align: left; text-transform: uppercase;">ADI- SOYADI</td>
              <td style="padding: 10px 12px; width: 32%; text-align: left; font-weight: 500;">${studentName}</td>
              <td rowspan="3" style="padding: 10px 8px; font-weight: bold; width: 12%; text-align: center; vertical-align: middle;">Olayın<br>Özeti</td>
              <td rowspan="3" style="padding: 10px 12px; width: 38%; text-align: left; vertical-align: top; line-height: 1.5;">${yaziliIfadeKonusu}</td>
            </tr>
            <tr>
              <td style="padding: 10px 12px; font-weight: bold; text-align: left; text-transform: uppercase;">SINIFI</td>
              <td style="padding: 10px 12px; text-align: left; font-weight: 500;">${selectedStudentObj ? (selectedStudentObj.classroom || "—") : "—"}</td>
            </tr>
            <tr>
              <td style="padding: 10px 12px; font-weight: bold; text-align: left; text-transform: uppercase;">OKUL NO</td>
              <td style="padding: 10px 12px; text-align: left; font-weight: 500;">${selectedStudentObj ? (selectedStudentObj.number || selectedStudentObj.id || "—") : "—"}</td>
            </tr>
          </tbody>
        </table>

        <!-- Question Content (Borders and SORULAR row removed as requested) -->
        <div style="margin-top: 20px; text-align: justify; line-height: 1.6; font-size: 12pt; font-family: Arial, sans-serif;">
          Okulumuz öğrencilerinden ${primaryStdsString}'in, ${formattedOlayTarihi} tarihinde gerçekleştirdiği iddia edilen <strong>${yaziliIfadeKonusu}</strong> davranışı/fiili ile ilgili olarak bildiklerinizi, gördüklerinizi ve söylemek istediklerinizi aşağıdaki bölüme yazınız.
        </div>

        <!-- Disiplin Kurulu Başkanı Signature (Borderless and "2" row removed as requested) -->
        <div style="display: flex; justify-content: flex-end; margin-top: 25px; margin-bottom: 20px; font-family: Arial, sans-serif; font-size: 12pt; font-weight: bold; text-align: center; page-break-inside: avoid;">
          <div style="text-align: center; min-width: 200px;">
            <div style="font-weight: normal; font-size: 12pt; display: block;">Disiplin Kurulu Başkanı</div>
            ${baskanName ? `<div style="font-weight: bold;">${baskanName}</div>` : ""}
            <div style="font-weight: normal; font-size: 12pt; margin-top: 30px; display: block;">İmza</div>
          </div>
        </div>

        <!-- Prompt Text -->
        <div style="margin-top: 15px; margin-bottom: 10px; font-weight: bold; font-size: 12pt; font-family: Arial, sans-serif;">
          ifadenize buradan başlayınız ve sayfanın arkasına yazmayınız.
        </div>

        <!-- Response Area Dotted Lines -->
        <div style="margin-top: 10px; position: relative;">
          ${yaziliIfadeMetni ? 
            `<div style="line-height: 2.2; text-align: justify; font-size: 12pt; text-indent: 40px; padding: 10px 5px; white-space: pre-wrap; background-image: linear-gradient(to bottom, transparent 33px, rgba(0,0,0,0.1) 34px), none; background-size: 100% 34px; background-repeat: repeat-y; min-height: 340px;">${yaziliIfadeMetni}</div>` 
            : 
            `${Array(10).fill('<div style="border-bottom: 1px dotted #333333; margin-bottom: 28px; width: 100%; height: 1px;"></div>').join('')}`
          }
        </div>

        <!-- Witness Name & Signature under response area -->
        <div style="display: flex; justify-content: flex-end; margin-top: 35px; padding-right: 40px; font-family: Arial, sans-serif; page-break-inside: avoid;">
          <div style="text-align: center; min-width: 220px;">
            <div style="font-size: 12pt; font-weight: normal; color: #555; margin-bottom: 2px;">İfadeyi Veren Tanık</div>
            <div style="font-weight: bold; font-size: 12pt; text-transform: uppercase;">${studentName}</div>
            <div style="font-size: 12pt; margin-top: 45px; border-top: 1px dotted #000; padding-top: 4px; font-weight: normal;">İmza</div>
          </div>
        </div>

      </div>
      `;
    } else {
      const titleText = yaziliIfadeTuru === "Öğrenci İfadesi" 
        ? "DİSİPLİN KURULU ÖĞRENCİ İFADE TUTANAĞI" 
        : "DİSİPLİN KURULU ŞİKAYETÇİ (MAĞDUR) ÖĞRENCİ İFADE TUTANAĞI";

      htmlContent = `
      <div class="print-container" style="font-family: Arial, Helvetica, sans-serif; color: #000; padding: 25px 30px; line-height: 1.4; font-size: 12pt; max-width: 800px; margin: 0 auto; background: #fff; box-sizing: border-box; text-align: justify;">
        
        <!-- School Title -->
        <div style="text-align: center; font-weight: bold; font-size: 12pt; margin-bottom: 25px; font-family: Arial, sans-serif; line-height: 1.5;">
          ${getHeaderLines().map(l => l.toUpperCase()).join("<br>")}
        </div>

        <!-- Document Main Title -->
        <div style="text-align: center; margin-bottom: 5px; position: relative; height: 45px;">
          <h2 style="font-size: 14pt; font-weight: bold; margin: 0; font-family: Arial, sans-serif;">${titleText}</h2>
          
          <!-- Date in title row (right aligned) -->
          <div style="position: absolute; right: 5px; bottom: 0; font-size: 12pt; font-weight: bold; font-family: Arial, sans-serif;">
            ${formattedTarihi}
          </div>
        </div>

        <!-- Main Form Table -->
        <table style="width: 100%; border-collapse: collapse; margin-top: 15px; font-family: Arial, sans-serif; font-size: 12pt;">
          <tbody>
            <tr>
              <td style="padding: 10px 12px; font-weight: bold; width: 18%; text-align: left; text-transform: uppercase;">ADI- SOYADI</td>
              <td style="padding: 10px 12px; width: 32%; text-align: left; font-weight: 500;">${studentName}</td>
              <td rowspan="3" style="padding: 10px 8px; font-weight: bold; width: 12%; text-align: center; vertical-align: middle;">Olayın<br>Özeti</td>
              <td rowspan="3" style="padding: 10px 12px; width: 38%; text-align: left; vertical-align: top; line-height: 1.5;">${yaziliIfadeKonusu}</td>
            </tr>
            <tr>
              <td style="padding: 10px 12px; font-weight: bold; text-align: left; text-transform: uppercase;">SINIFI</td>
              <td style="padding: 10px 12px; text-align: left; font-weight: 500;">${selectedStudentObj ? (selectedStudentObj.classroom || "—") : "—"}</td>
            </tr>
            <tr>
              <td style="padding: 10px 12px; font-weight: bold; text-align: left; text-transform: uppercase;">OKUL NO</td>
              <td style="padding: 10px 12px; text-align: left; font-weight: 500;">${selectedStudentObj ? (selectedStudentObj.number || selectedStudentObj.id || "—") : "—"}</td>
            </tr>
          </tbody>
        </table>

        <!-- Question Content Row (Borders removed as requested) -->
        <div style="margin-top: 20px; text-align: justify; line-height: 1.6; font-size: 12pt; font-family: Arial, sans-serif;">
          ${formattedOlayTarihi} tarihinde <strong>${yaziliIfadeKonusu}</strong> fiilini işlediğiniz <strong>${formattedDilekceTarihi}</strong> tarihli disiplin dilekçesinden anlaşılmaktadır. Olayla ilgili bildiklerinizi ve söylemek istediklerinizi aşağıdaki bölüme yazınız.
        </div>

        <!-- Committee Signatures -->
        ${committeeMembersHTML}

        <!-- Response Area Dotted Lines -->
        <div style="margin-top: 20px; position: relative;">
          ${yaziliIfadeMetni ? 
            `<div style="line-height: 2.2; text-align: justify; font-size: 12pt; text-indent: 40px; padding: 10px 5px; white-space: pre-wrap; background-image: linear-gradient(to bottom, transparent 33px, rgba(0,0,0,0.1) 34px), none; background-size: 100% 34px; background-repeat: repeat-y; min-height: 340px;">${yaziliIfadeMetni}</div>` 
            : 
            `<div style="display: flex; align-items: flex-end; margin-bottom: 20px;">
              <div style="font-weight: bold; font-size: 12pt; margin-right: 10px; font-family: Arial, sans-serif;">İfadenizi Yazmaya Buradan Başlayınız:</div>
              <div style="flex-grow: 1; border-bottom: 1px dotted #000; height: 20px;"></div>
            </div>
            ${Array(11).fill('<div style="border-bottom: 1px dotted #333333; margin-bottom: 28px; width: 100%; height: 1px;"></div>').join('')}`
          }
        </div>

        <!-- Student Name & Signature under response area -->
        <div style="display: flex; justify-content: flex-end; margin-top: 35px; padding-right: 40px; font-family: Arial, sans-serif; page-break-inside: avoid;">
          <div style="text-align: center; min-width: 220px;">
            <div style="font-size: 12pt; font-weight: normal; color: #555; margin-bottom: 2px;">İfadeyi Veren Öğrenci</div>
            <div style="font-weight: bold; font-size: 12pt; text-transform: uppercase;">${studentName}</div>
            <div style="font-size: 12pt; margin-top: 45px; border-top: 1px dotted #000; padding-top: 4px; font-weight: normal;">İmza</div>
          </div>
        </div>

      </div>
      `;
    }

    setYaziliIfadePrintPreviewContent(htmlContent);
    printHtmlSafely(htmlContent, `
      .print-container { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      @page { size: A4 portrait; margin: 15mm; }
    `);
  };

  const handleActualYaziliIfadePrint = () => {
    if (!yaziliIfadePrintPreviewContent) return;
    printHtmlSafely(yaziliIfadePrintPreviewContent, `
      .print-container { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      @page { size: A4 portrait; margin: 15mm; }
    `);
  };

  const handleSaveAndPrintIfade = async () => {
    if (!selectedRecordForIfade) return;
    
    // Save the form data to the record
    try {
      let updatedRecord: any = null;
      const updatedBoardRecords = boardRecords.map((rec) => {
        if (rec.id === selectedRecordForIfade.id) {
          const completedSteps = rec.completedSteps ? { ...rec.completedSteps } : {};
          completedSteps["Öğrenci İfadesi"] = true; // Mark as completed
          const newRec = { 
            ...rec, 
            completedSteps,
            ifadeData: {
              ...rec.ifadeData,
              [ifadeSelectedStudent]: {
                ifadeOlayTarihi,
                ifadeTarihi,
                ifadeKonusu,
                ifadeMetni,
                ifadeKurulBaskani,
              }
            }
          };
          updatedRecord = newRec;
          return newRec;
        }
        return rec;
      });
      if (updatedRecord) {
        setSelectedRecordForIfade(updatedRecord);
      }
      setBoardRecords(updatedBoardRecords);
      await safeStorage.setItem("disciplineBoardRecords", updatedBoardRecords);
    } catch (error) {
      console.error("Error saving ifade form:", error);
    }

    const students = getRecordStudents(selectedRecordForIfade);
    const selectedStudentObj = students.find(s => s.id === ifadeSelectedStudent) || students[0];
    const studentName = selectedStudentObj ? selectedStudentObj.name : "";
    const studentClassAndNo = selectedStudentObj ? `${selectedStudentObj.classroom} / ${selectedStudentObj.number || selectedStudentObj.id}` : "";

    const htmlContent = `
      <div style="font-family: 'Times New Roman', Times, serif; color: #000; padding: 40px; line-height: 1.5; font-size: 15px; max-width: 900px; margin: 0 auto; text-align: justify;">
        
        <div style="text-align: center; margin-bottom: 40px;">
          <h2 style="font-size: 16px; font-weight: bold; margin: 0 0 10px 0;">ÖĞRENCİ DAVRANIŞLARINI DEĞERLENDİRME KURULU</h2>
          <h2 style="font-size: 16px; font-weight: bold; margin: 0;">ÖĞRENCİ İFADE TUTANAĞI</h2>
        </div>

        <div style="text-align: center; margin-bottom: 20px;">
          Sayın : <span style="font-weight: bold;">${studentName || '.................................................................................................'}</span> <span style="font-weight: normal;">(${studentClassAndNo || '............./...................'})</span>
        </div>

        <div style="text-indent: 40px; margin-bottom: 30px; line-height: 1.8;">
          ${ifadeOlayTarihi ? ifadeOlayTarihi.split('-').reverse().join('.') : "...../...../202..."} tarihinde aşağıda belirtilen konunun gerçekleştiği iddia edilmektedir. Konuyla ilgili ifadenizi, ayrıntılı bir şekilde yazmanızı rica ederim.
        </div>

        <div style="display: flex; justify-content: flex-end; margin-bottom: 40px;">
          <div style="text-align: center; width: 300px;">
            <div style="margin-bottom: 20px;">${ifadeTarihi ? ifadeTarihi.split('-').reverse().join('.') : "..../....../202..."}</div>
            <div style="margin-bottom: 10px;">.....................................................</div>
            <div>Öğrenci Davranışlarını Değerlendirme</div>
            <div>Kurulu Başkanı</div>
          </div>
        </div>

        <div style="margin-bottom: 30px;">
          <div style="display: flex; margin-bottom: 15px;">
            <div style="width: 150px; font-weight: bold;">İfadenin Konusu</div>
            <div style="flex-grow: 1;">: ${ifadeKonusu || '..........................................................................................................................................'}</div>
          </div>
        </div>

        <div style="margin-bottom: 30px; min-height: 200px;">
          ${ifadeMetni ? 
            `<div style="line-height: 2; text-align: justify;"><span style="font-weight: bold; margin-right: 10px;">İfadenizi Yazmaya Buradan Başlayınız:</span><span style="white-space: pre-wrap;">${ifadeMetni}</span></div>` 
            : 
            `<div style="display: flex; align-items: flex-end; margin-bottom: 30px;">
              <div style="font-weight: bold; margin-right: 10px;">İfadenizi Yazmaya Buradan Başlayınız:</div>
              <div style="flex-grow: 1; border-bottom: 1px dotted #000; height: 20px;"></div>
            </div>
            ${Array(11).fill('<div style="border-bottom: 1px dotted #000; margin-bottom: 30px; width: 100%; height: 1px;"></div>').join('')}`
          }
        </div>

        <div style="display: flex; justify-content: space-between; margin-top: 40px; padding: 0 40px; page-break-inside: avoid;">
          <div style="width: 45%;">
            <div style="text-align: center; font-weight: bold; text-decoration: underline; margin-bottom: 20px;">Öğrencinin</div>
            <div style="display: flex; margin-bottom: 15px;">
              <div style="width: 80px; font-weight: bold;">Tarih</div>
              <div>: ${ifadeTarihi ? ifadeTarihi.split('-').reverse().join('.') : "..../...../202...."}</div>
            </div>
            <div style="display: flex; margin-bottom: 15px;">
              <div style="width: 80px; font-weight: bold;">İmzası</div>
              <div style="flex-grow: 1;">: ........................................</div>
            </div>
          </div>
          
          <div style="width: 45%;">
            <div style="text-align: center; font-weight: bold; text-decoration: underline; margin-bottom: 20px;">Rehber Öğretmenin</div>
            <div style="display: flex; margin-bottom: 15px;">
              <div style="width: 90px; font-weight: bold;">Adı - Soyadı</div>
              <div style="flex-grow: 1;">: ........................................</div>
            </div>
            <div style="display: flex; margin-bottom: 15px;">
              <div style="width: 90px; font-weight: bold;">İmza</div>
              <div style="flex-grow: 1;">: ........................................</div>
            </div>
          </div>
        </div>

      </div>
    `;

    printHtmlSafely(htmlContent, "@page { size: A4 portrait; margin: 15mm; }");
  };

  const handleToggleStep = async (recordId: string, step: string) => {
    try {
      const updatedBoardRecords = boardRecords.map((rec) => {
        if (rec.id === recordId) {
          const completedSteps = rec.completedSteps ? { ...rec.completedSteps } : {};
          completedSteps[step] = !completedSteps[step];
          return { ...rec, completedSteps };
        }
        return rec;
      });
      setBoardRecords(updatedBoardRecords);
      await safeStorage.setItem("disciplineBoardRecords", updatedBoardRecords);
    } catch (error) {
      console.error("Error toggling step completion:", error);
    }
  };

  const getWarningLetterHTML = (warning: BehaviorRecord): string => {
    const headerLines = getHeaderLines();
    const details = getBehaviorDetails(warning.behaviorName);
    const recStudents = getRecordStudents(warning);
    
    let htmlContent = "";
    recStudents.forEach((std, index) => {
      const pageBreak = index < recStudents.length - 1 ? '<div style="page-break-after: always;"></div>' : '';
      htmlContent += `
      <div style="font-family: Arial, sans-serif; padding: 40px; color: #1e293b; line-height: 1.6; background: white; max-width: 800px; margin: 0 auto; font-size: 12pt;">
        <div style="text-align: center; margin-bottom: 30px; padding-bottom: 10px;">
          ${headerLines.map(line => {
            const formatted = formatHeaderLine(line);
            const isTC = formatted === "T.C.";
            return `<h1 style="font-size: 12pt; margin: 0 0 ${isTC ? '1px' : '4px'} 0; line-height: 1.1; color: #0f172a; font-weight: bold; font-family: Arial, sans-serif;">${formatted}</h1>`;
          }).join("")}
        </div>

        <p style="font-size: 12pt; margin-bottom: 15px;">Sayın Veli,</p>

        <div style="margin-bottom: 25px; font-size: 12pt; text-align: justify;">
          <p style="text-indent: 30px; margin-bottom: 15px; margin-top: 0;">Okulumuz öğrencilerinden <b>${std.name}</b> (<b>${std.classroom}</b> sınıfı, ${std.number} numaralı öğrencimiz) ile ilgili olarak yapılan değerlendirmeler neticesinde, ${details.regulationName}, ${details.article}, ${details.paragraph} hükmüne göre <strong style="color: #000000; font-weight: bold;">"${details.content}"</strong> davranışı gösterdiği tespit edilmiştir.</p>
          
          <p style="text-indent: 30px; margin-bottom: 15px;">Öğrencimizin okul kurallarına uyumunu sağlamak, kendisinin ve sınıf arkadaşlarının eğitim öğretim faaliyetlerinden en üst düzeyde verim almasını desteklemek amacıyla aşağıda belirtilen hususta <strong style="color: #000000; font-weight: bold;">yazılı olarak uyarılmasına</strong> karar verilmiştir.</p>
        </div>

        <div style="margin-top: 15px; margin-bottom: 25px; display: flex; justify-content: flex-end;">
          <div style="text-align: center; width: 220px; font-family: sans-serif;">
            <p style="margin: 0 0 5px 0; font-size: 12pt; font-weight: normal; color: #475569;">Tarih: ${new Date(warning.date).toLocaleDateString("tr-TR")}</p>
            <div style="height: 40px;"></div>
            <p style="margin: 0; font-size: 12pt; font-weight: bold; color: #0f172a;">${getPrincipalName()}</p>
            <p style="margin: 4px 0 0 0; font-size: 12pt; font-weight: normal; color: #475569;">Okul Müdürü</p>
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px; font-size: 12pt;">
          <tbody>
            <tr>
              <th style="padding: 10px; text-align: left; background-color: #f8fafc; width: 35%; font-weight: bold;">Öğrenci Adı Soyadı</th>
              <td style="padding: 10px; text-align: left;">${std.name}</td>
            </tr>
            <tr>
              <th style="padding: 10px; text-align: left; background-color: #f8fafc; font-weight: bold;">Sınıfı / Okul Numarası</th>
              <td style="padding: 10px; text-align: left;">${std.classroom} / ${std.number}</td>
            </tr>
            <tr>
              <th style="padding: 10px; text-align: left; background-color: #f8fafc; font-weight: bold;">Sergilenen Olumsuz Davranış</th>
              <td style="padding: 10px; text-align: left;">${warning.behaviorName}</td>
            </tr>
            <tr>
              <th style="padding: 10px; text-align: left; background-color: #f8fafc; font-weight: bold;">Açıklama / Detaylar</th>
              <td style="padding: 10px; text-align: left; font-style: italic;">${warning.description || "Belirtilmemiş."}</td>
            </tr>
            <tr>
              <th style="padding: 10px; text-align: left; background-color: #f8fafc; font-weight: bold;">Karar / İşlem Türü</th>
              <td style="padding: 10px; text-align: left; color: #000000;">
                Yazılı Uyarı
              </td>
            </tr>
          </tbody>
        </table>

        <div style="margin-top: 50px; border-top: 1px dashed #cbd5e1; padding-top: 20px; font-size: 12pt;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 25px;">
            <div style="width: 55%;">
              <span style="font-weight: normal; color: #475569;">Öğrencinin Adı Soyadı:</span> <b style="color: #0f172a; font-weight: bold;">${std.name}</b>
            </div>
            <div style="width: 40%; text-align: center;">
              <div style="border-bottom: 1px dotted #94a3b8; width: 100%; height: 35px; margin-bottom: 5px;"></div>
              <span style="font-size: 11px; color: #475569; display: block; font-weight: bold;">İmza</span>
              <span style="font-size: 11px; color: #64748b;">Aslını elden teslim aldım.</span>
            </div>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: flex-start;">
            <div style="width: 55%;">
              <span style="font-weight: normal; color: #475569;">Velisinin Adı Soyadı:</span> ...................................................
            </div>
            <div style="width: 40%; text-align: center;">
              <div style="border-bottom: 1px dotted #94a3b8; width: 100%; height: 35px; margin-bottom: 5px;"></div>
              <span style="font-size: 11px; color: #475569; display: block; font-weight: bold;">İmza</span>
              <span style="font-size: 11px; color: #64748b;">Aslını elden teslim aldım.</span>
            </div>
          </div>
        </div>
      </div>
      ${pageBreak}
      `;
    });
    return htmlContent;
  };

  const printLetter = (warning: BehaviorRecord) => {
    const htmlContent = getWarningLetterHTML(warning);
    printHtmlSafely(htmlContent, "@page { margin: 0; }");
  };

  const handlePrintSevkYazisi = (singleRecord?: BehaviorRecord) => {
    const selectedRecords = singleRecord 
      ? [singleRecord]
      : boardRecords.filter(r => selectedRecordIdsForTutanak.includes(r.id));
    
    if (selectedRecords.length === 0) {
      alert("Lütfen sevk yazısı oluşturmak için listeden en az bir öğrenci seçin (öğrencinin yanındaki Tutanak seçim kutucuğunu kullanın).");
      return;
    }

    const formattedDate = new Date().toLocaleDateString("tr-TR");
    const headerLines = getHeaderLines();
    const principalName = getPrincipalName();

    let printSection = document.getElementById("print-section");
    if (!printSection) {
      printSection = document.createElement("div");
      printSection.id = "print-section";
      document.body.appendChild(printSection);
    }

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; padding: 40px; color: #000000; line-height: 1.6; background: white; font-size: 12pt;">
        <div style="max-width: 800px; margin: 0 auto;">
          <!-- Header -->
          <div style="text-align: center; margin-bottom: 35px;">
            ${headerLines.map((line, index) => {
              const formatted = formatHeaderLine(line);
              const isTC = index === 0;
              return '<h1 style="font-size: 12pt; margin: 0 0 ' + (isTC ? '1px' : '4px') + ' 0; line-height: 1.1; color: #000000; font-weight: bold; font-family: Arial, sans-serif;">' + formatted + '</h1>';
            }).join("")}
          </div>

          <!-- Sayı / Konu / Tarih -->
          <div style="display: flex; justify-content: space-between; margin-bottom: 30px; font-size: 12pt;">
            <div>
              <div><b>Sayı:</b> E-70494665-208.01-</div>
              <div><b>Konu:</b> Ödül ve Disiplin Kurulu Sevk İşlemi</div>
            </div>
            <div style="text-align: right;">
              <b>Tarih:</b> ${formattedDate}
            </div>
          </div>

          <!-- Muhatap -->
          <div style="text-align: center; margin-top: 20px; margin-bottom: 25px; font-weight: bold; font-size: 12pt;">
            ÖDÜL VE DİSİPLİN KURULU BAŞKANLIĞINA
          </div>

          <!-- İçerik -->
          <p style="font-size: 12pt; text-align: justify; text-indent: 30px; margin-bottom: 20px;">
            Okulumuz öğrencilerinden aşağıda bilgileri bulunan öğrencilerin sergilemiş oldukları olumsuz davranışlar nedeniyle, Milli Eğitim Bakanlığı Ortaöğretim Kurumları Yönetmeliği'nin ilgili ödül ve disiplin hükümleri uyarınca Ödül ve Disiplin Kurulu'na sevk edilmesi uygun görülmüştür.
          </p>

          <p style="font-size: 12pt; text-align: justify; text-indent: 30px; margin-bottom: 30px;">
            Gerekli inceleme ve değerlendirmenin yapılarak kurul kararının müdürlüğümüze bildirilmesini rica ederim.
          </p>

          <!-- Okul Müdürü İmza -->
          <div style="display: flex; justify-content: flex-end; margin-bottom: 40px;">
            <div style="text-align: center; width: 250px;">
              <div style="font-size: 12pt; font-weight: bold;">${principalName}</div>
              <div style="font-size: 12pt; color: #475569; margin-top: 2px;">Okul Müdürü</div>
              <div style="border-bottom: 1px dotted #000000; width: 100%; height: 35px; margin-top: 5px;"></div>
              <span style="font-size: 10px; color: #64748b;">İmza</span>
            </div>
          </div>

          <!-- Öğrenci Bilgileri Başlığı -->
          <div style="font-size: 12pt; font-weight: bold; text-decoration: underline; margin-bottom: 10px;">
            SEVK EDİLEN ÖĞRENCİ LİSTESİ:
          </div>

          <!-- Table -->
          <table style="width: 100%; border-collapse: collapse; margin-top: 20px; margin-bottom: 30px; font-size: 12pt;">
            <thead>
              <tr>
                <th style="padding: 8px 12px; background-color: #f8fafc; text-align: left; width: 15%;">Sınıfı</th>
                <th style="padding: 8px 12px; background-color: #f8fafc; text-align: left; width: 20%;">Öğrenci No</th>
                <th style="padding: 8px 12px; background-color: #f8fafc; text-align: left; width: 30%;">Adı Soyadı</th>
                <th style="padding: 8px 12px; background-color: #f8fafc; text-align: left; width: 35%;">Sevk Nedeni / Davranış</th>
              </tr>
            </thead>
            <tbody>
              ${selectedRecords.flatMap(record => {
                const recStds = getRecordStudents(record);
                return recStds.map(std => `
                  <tr>
                    <td style="padding: 8px 12px;">${std.classroom || "Belirtilmedi"}</td>
                    <td style="padding: 8px 12px;">${std.number || "Belirtilmedi"}</td>
                    <td style="padding: 8px 12px;"><b>${std.name}</b></td>
                    <td style="padding: 8px 12px;">${record.behaviorName || record.boardReason || "Belirtilmedi"}</td>
                  </tr>
                `);
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    printHtmlSafely(htmlContent, "@page { size: A4 portrait; margin: 15mm; }");
  };

  const handleMoveToDisciplineProcess = (record: BehaviorRecord) => {
    setRecordToSevk(record);
    setIsSevkConfirmModalOpen(true);
  };

  const confirmSevkAction = async () => {
    if (!recordToSevk) return;
    try {
      const updatedBoardRecords = boardRecords.map((rec) => {
        if (rec.id === recordToSevk.id) {
          const completedSteps = rec.completedSteps ? { ...rec.completedSteps } : {};
          completedSteps["Disiplin Kuruluna Sevk"] = true;
          return { ...rec, completedSteps, disciplineStatus: "Disiplin Süreci" };
        }
        return rec;
      });
      setBoardRecords(updatedBoardRecords);
      await safeStorage.setItem("disciplineBoardRecords", updatedBoardRecords);
      
      setIsSevkConfirmModalOpen(false);
      const studentName = recordToSevk.studentName;
      setRecordToSevk(null);
      
      setSuccessMessage(`${studentName} isimli öğrencinin davranış bilgileri başarıyla Disiplin Süreci arayüzüne aktarıldı.`);
      setIsSuccessModalOpen(true);
    } catch (error) {
      console.error("Error moving record to discipline process:", error);
    }
  };

  const tabs = ["Uyarı Bildirimi", "Ön İnceleme", "Disiplin Süreci", "Arşiv"];

  const filteredWarnings = warnings.filter((warning) => {
    const query = searchQuery.toLowerCase();
    return (
      warning.studentName.toLowerCase().includes(query) ||
      (warning.studentNumber && warning.studentNumber.includes(query)) ||
      (warning.studentClassroom && warning.studentClassroom.toLowerCase().includes(query)) ||
      (warning.behaviorName && warning.behaviorName.toLowerCase().includes(query))
    );
  });

  const filteredBoardRecords = boardRecords.filter((record) => {
    const query = searchQuery.toLowerCase();
    
    // Filter by tab status
    if (activeTab === "Ön İnceleme" && record.disciplineStatus === "Disiplin Süreci") {
      return false;
    }
    if (activeTab === "Disiplin Süreci" && record.disciplineStatus !== "Disiplin Süreci") {
      return false;
    }

    return (
      record.studentName.toLowerCase().includes(query) ||
      (record.studentNumber && record.studentNumber.includes(query)) ||
      (record.studentClassroom && record.studentClassroom.toLowerCase().includes(query)) ||
      (record.behaviorName && record.behaviorName.toLowerCase().includes(query))
    );
  });

  const filteredStudentsForSearch = studentSearchTerm.trim() === ""
    ? []
    : allStudentsList.filter(student => 
        (student.name && student.name.toLocaleLowerCase("tr-TR").includes(studentSearchTerm.toLocaleLowerCase("tr-TR"))) ||
        (student.id && student.id.toString().includes(studentSearchTerm)) ||
        (student.number && student.number.toString().includes(studentSearchTerm)) ||
        (student.classroom && student.classroom.toLocaleLowerCase("tr-TR").includes(studentSearchTerm.toLocaleLowerCase("tr-TR")))
      ).slice(0, 10);

  const filteredWitnessesForSearch = cagriWitnessSearchTerm.trim() === ""
    ? []
    : allStudentsList.filter(student => 
        (student.name && student.name.toLocaleLowerCase("tr-TR").includes(cagriWitnessSearchTerm.toLocaleLowerCase("tr-TR"))) ||
        (student.id && student.id.toString().includes(cagriWitnessSearchTerm)) ||
        (student.number && student.number.toString().includes(cagriWitnessSearchTerm)) ||
        (student.classroom && student.classroom.toLocaleLowerCase("tr-TR").includes(cagriWitnessSearchTerm.toLocaleLowerCase("tr-TR")))
      ).slice(0, 10);

  const filteredTeachersForSearch = newTeacherInput.trim() === ""
    ? []
    : allTeachersList.filter(teacher => 
        (teacher.name && teacher.name.toLocaleLowerCase("tr-TR").includes(newTeacherInput.toLocaleLowerCase("tr-TR"))) &&
        !tutanakTeachers.includes(teacher.name)
      ).slice(0, 5);

  const handlePrintTutanak = () => {
    if (tutanakStudents.length === 0) {
      alert("Lütfen tutanağa en az bir öğrenci ekleyin.");
      return;
    }

    const printSection = document.createElement("div");
    printSection.id = "print-section";
    
    const formattedDate = new Date(tutanakDate).toLocaleDateString("tr-TR");
    const headerLines = getHeaderLines();

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; padding: 40px; color: #000000; line-height: 1.5; background: white; max-width: 800px; margin: 0 auto; font-size: 12pt;">
        <!-- Header -->
        <div style="text-align: center; margin-bottom: 25px;">
          ${headerLines.map((line) => {
            const formatted = formatHeaderLine(line);
            const isTC = formatted === "T.C.";
            return '<h1 style="font-size: 12pt; margin: 0 0 ' + (isTC ? '1px' : '4px') + ' 0; line-height: 1.1; color: #000000; font-weight: bold; font-family: Arial, sans-serif;">' + formatted + '</h1>';
          }).join("")}
        </div>

        <!-- Date & Title Row -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 15px; margin-bottom: 25px;">
          <div style="width: 30%;"></div>
          <h2 style="font-size: 14pt; text-align: center; font-weight: bold; margin: 0; text-decoration: underline; flex: 1;">DAVRANIŞ TESPİT TUTANAĞI</h2>
          <div style="font-size: 12pt; font-weight: bold; width: 30%; text-align: right;">
            Tarih: ${formattedDate}
          </div>
        </div>

        <!-- Statement / Body -->
        <p style="font-size: 12pt; text-align: justify; text-indent: 30px; margin-bottom: 20px;">
          Okulumuz bünyesinde eğitim öğretim saatleri ile ara dinlenme zamanlarında gerçekleştirilen nöbet görevi esnasında, aşağıda sınıfı, okul numarası, adı soyadı belirtilen öğrencilerin yanlarında yazılı bulunan kurallara aykırı ve disiplini bozucu davranışları gösterdikleri yerinde tespit edilmiş olup; durum işbu tutanak ile imza altına alınmıştır.
        </p>

        <!-- Students Table -->
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 40px; font-size: 12pt;">
          <thead>
            <tr style="background-color: #f1f5f9;">
              <th style="padding: 8px 12px; text-align: center; font-weight: bold; width: 15%;">Sınıfı</th>
              <th style="padding: 8px 12px; text-align: center; font-weight: bold; width: 25%;">Öğrenci No</th>
              <th style="padding: 8px 12px; text-align: left; font-weight: bold; width: 60%;">Adı Soyadı</th>
            </tr>
          </thead>
          <tbody>
            ${tutanakStudents.map(student => {
              return '<tr>' +
                '<td style="padding: 8px 12px; text-align: center;">' + student.classroom + '</td>' +
                '<td style="padding: 8px 12px; text-align: center;">' + student.number + '</td>' +
                '<td style="padding: 8px 12px; text-align: left; font-weight: bold;">' + student.name + '</td>' +
              '</tr>';
            }).join("")}
          </tbody>
        </table>

        <!-- Signatures Box -->
        <div style="margin-top: 40px;">
          <p style="font-size: 12pt; font-weight: bold; margin-bottom: 25px;">Tutanak Düzenleyen Nöbetçi Öğretmenler:</p>
          <div style="display: flex; flex-wrap: wrap; justify-content: flex-start; gap: 40px 10%;">
            ${tutanakTeachers.length === 0 ? `
              <div style="width: 26%; text-align: center;">
                <div style="font-size: 12pt; font-weight: bold; margin-bottom: 5px;">Nöbetçi Öğretmen</div>
                <div style="border-bottom: 1px dotted #000000; width: 100%; height: 35px; margin-bottom: 5px;"></div>
                <span style="font-size: 11px; color: #475569;">İmza</span>
              </div>
            ` : tutanakTeachers.map(teacher => {
              return '<div style="width: 26%; text-align: center; min-width: 150px;">' +
                '<div style="font-size: 12pt; font-weight: bold; margin-bottom: 2px;">' + teacher + '</div>' +
                '<div style="font-size: 12pt; color: #475569; margin-bottom: 8px;">Nöbetçi Öğretmen</div>' +
                '<div style="border-bottom: 1px dotted #000000; width: 100%; height: 35px; margin-bottom: 5px;"></div>' +
                '<span style="font-size: 11px; color: #475569; display: block;">İmza</span>' +
              '</div>';
            }).join("")}
          </div>
        </div>
      </div>
    `;

    printHtmlSafely(htmlContent, "@page { size: A4 portrait; margin: 15mm; }");
  };

  useEffect(() => {
    if (isKararModalOpen && selectedRecordForKarar) {
      const data = selectedRecordForKarar.kararData?.[kararSelectedStudent] || {};
      setKararDataState({
        kararNo: data.kararNo || "",
        kararTarihi: data.kararTarihi || new Date().toISOString().split("T")[0],
        dogumTarihi: data.dogumTarihi || "",
        tcNo: data.tcNo || "",
        ogrenimDurumu: data.ogrenimDurumu || "",
        basariDurumu: data.basariDurumu || "",
        saglikDurumu: data.saglikDurumu || "",
        ekonomikDurum: data.ekonomikDurum || "",
        birlikteOturma: data.birlikteOturma || "",
        anneBabaSag: data.anneBabaSag || "",
        anneBabaOz: data.anneBabaOz || "",
        ailesiYaninda: data.ailesiYaninda || "",
        yetistigiCevre: data.yetistigiCevre || "",
        adres: data.adres || "",
        oncekiCezalar: data.oncekiCezalar || "",
        olayYeriTarihi: data.olayYeriTarihi || "",
        davranisCesidi: data.davranisCesidi || selectedRecordForKarar.behaviorName || "",
        davranisNedeni: data.davranisNedeni || "",
        ifadeOzeti: data.ifadeOzeti || "",
        tanikOzeti: data.tanikOzeti || "",
        digerDeliller: data.digerDeliller || "",
        arkadasKanaati: data.arkadasKanaati || "",
        ogretmenKanaati: data.ogretmenKanaati || "",
        kurulKanaatiMaddeBendi: data.kurulKanaatiMaddeBendi || "",
        kurulKanaatiDavranis: data.kurulKanaatiDavranis || "",
        kurulKanaatiCeza: data.kurulKanaatiCeza || "",
        cezaMaddeBendi: data.cezaMaddeBendi || "",
        cezaFikrasi: data.cezaFikrasi || "",
        kurulKarari: data.kurulKarari || "",
        uye1: data.uye1 || "",
        uye1Unvan: data.uye1Unvan || "",
        uye2: data.uye2 || "",
        uye2Unvan: data.uye2Unvan || "",
        uye3: data.uye3 || "",
        uye4: data.uye4 || "",
        baskan: data.baskan || "",
        mudur: data.mudur || ""
      });
    }
  }, [isKararModalOpen, selectedRecordForKarar, kararSelectedStudent]);

  useEffect(() => {
    if (isIfadeModalOpen && selectedRecordForIfade) {
      const data = selectedRecordForIfade.ifadeData?.[ifadeSelectedStudent];
      if (data) {
        setIfadeOlayTarihi(data.ifadeOlayTarihi || new Date(selectedRecordForIfade.createdAt || Date.now()).toISOString().split("T")[0]);
        setIfadeTarihi(data.ifadeTarihi || new Date().toISOString().split("T")[0]);
        setIfadeKonusu(data.ifadeKonusu || selectedRecordForIfade.behaviorName || "");
        setIfadeMetni(data.ifadeMetni || "");
        setIfadeKurulBaskani(data.ifadeKurulBaskani || "");
      } else {
        setIfadeOlayTarihi(new Date(selectedRecordForIfade.createdAt || Date.now()).toISOString().split("T")[0]);
        setIfadeTarihi(new Date().toISOString().split("T")[0]);
        setIfadeKonusu(selectedRecordForIfade.behaviorName || "");
        setIfadeMetni("");
        setIfadeKurulBaskani("");
      }
    }
  }, [isIfadeModalOpen, selectedRecordForIfade, ifadeSelectedStudent]);

  useEffect(() => {
    if (selectedRecordForYaziliIfade) {
      let students: any[] = [];
      if (yaziliIfadeTuru === "Öğrenci İfadesi") {
        students = getRecordStudents(selectedRecordForYaziliIfade);
      } else if (yaziliIfadeTuru === "Şikayetçi (Mağdur) Öğrenci İfadesi") {
        students = selectedRecordForYaziliIfade.complainantStudents || [];
      } else if (yaziliIfadeTuru === "Tanık İfadesi") {
        students = selectedRecordForYaziliIfade.cagriData?.["witnesses"]?.witnesses || [];
      }
      if (students.length > 0) {
        const firstStudentVal = students[0].id || students[0].name;
        setYaziliIfadeSelectedStudent((prev) => {
          const exists = students.some(s => (s.id || s.name) === prev);
          return exists ? prev : firstStudentVal;
        });
      } else {
        setYaziliIfadeSelectedStudent("");
      }
    }
  }, [yaziliIfadeTuru, selectedRecordForYaziliIfade]);

  useEffect(() => {
    if (isYaziliIfadeModalOpen && selectedRecordForYaziliIfade) {
      const data = selectedRecordForYaziliIfade.yaziliIfadeData?.[yaziliIfadeSelectedStudent];
      if (data) {
        let loadedTuru = data.yaziliIfadeTuru || "Öğrenci İfadesi";
        if (selectedRecordForYaziliIfade.recordReason !== "Şikayet" && loadedTuru === "Şikayetçi (Mağdur) Öğrenci İfadesi") {
          loadedTuru = "Öğrenci İfadesi";
        }
        setYaziliIfadeTuru(loadedTuru);
        setYaziliIfadeTarih(data.yaziliIfadeTarih || new Date().toISOString().split("T")[0]);
        setYaziliIfadeTarihi(data.yaziliIfadeTarihi || new Date().toISOString().split("T")[0]);
        setYaziliIfadeSaati(data.yaziliIfadeSaati || "");
        setYaziliIfadeYeri(data.yaziliIfadeYeri || "Disiplin Kurulu Odası");
        setYaziliIfadeKonusu(data.yaziliIfadeKonusu || selectedRecordForYaziliIfade.behaviorName || "");
        setYaziliIfadeMetni(data.yaziliIfadeMetni || "");
        setYaziliIfadeOlayTarihi(data.yaziliIfadeOlayTarihi || selectedRecordForYaziliIfade.date || new Date().toISOString().split("T")[0]);
        setYaziliIfadeDilekceTarihi(data.yaziliIfadeDilekceTarihi || selectedRecordForYaziliIfade.date || new Date().toISOString().split("T")[0]);
      } else {
        setYaziliIfadeTarih(new Date().toISOString().split("T")[0]);
        setYaziliIfadeTarihi(new Date().toISOString().split("T")[0]);
        setYaziliIfadeSaati("");
        setYaziliIfadeYeri("Disiplin Kurulu Odası");
        setYaziliIfadeKonusu(selectedRecordForYaziliIfade.behaviorName || "");
        setYaziliIfadeMetni("");
        setYaziliIfadeOlayTarihi(selectedRecordForYaziliIfade.date || new Date().toISOString().split("T")[0]);
        setYaziliIfadeDilekceTarihi(selectedRecordForYaziliIfade.date || new Date().toISOString().split("T")[0]);
      }
    }
  }, [isYaziliIfadeModalOpen, selectedRecordForYaziliIfade, yaziliIfadeSelectedStudent]);

  useEffect(() => {
    if (isCagriPusulasiModalOpen && selectedRecordForCagri) {
      const key = cagriType === "Tanık Çağrı Yazısı" ? "witnesses" : cagriType === "Şikayetçi (Mağdur) Çağrı Yazısı" ? "complainants" : cagriSelectedStudent;
      const data = selectedRecordForCagri.cagriData?.[key];
      if (data) {
        setCagriDate(data.cagriDate || new Date().toISOString().split("T")[0]);
        setCagriMeetingDate(data.cagriMeetingDate || "");
        setCagriMeetingTime(data.cagriMeetingTime || "");
        setCagriMeetingPlace(data.cagriMeetingPlace || "Disiplin Kurulu Odası");
        if (cagriType === "Tanık Çağrı Yazısı") {
          setCagriWitnesses(data.witnesses || []);
        }
      } else {
        setCagriDate(new Date().toISOString().split("T")[0]);
        setCagriMeetingDate("");
        setCagriMeetingTime("");
        setCagriMeetingPlace("Disiplin Kurulu Odası");
        if (cagriType === "Tanık Çağrı Yazısı") {
          setCagriWitnesses([]);
        }
      }
    }
  }, [isCagriPusulasiModalOpen, selectedRecordForCagri, cagriType, cagriSelectedStudent]);

  useEffect(() => {
    if (isTebligModalOpen && selectedRecordForTeblig) {
      const student = getRecordStudents(selectedRecordForTeblig).find(s => s.id === tebligSelectedStudent) || getRecordStudents(selectedRecordForTeblig)[0];
      const stdName = student ? student.name : selectedRecordForTeblig.studentName;
      const stdClass = student ? student.classroom : selectedRecordForTeblig.studentClassroom;
      const stdNumber = student ? student.number : selectedRecordForTeblig.studentNumber;
      
      const savedData = selectedRecordForTeblig.tebligData?.[tebligSelectedStudent] || {};
      
      setTebligDate(savedData.tebligDate || new Date().toISOString().split("T")[0]);
      setTebligType(savedData.tebligType || "Öğrenci Tebliğ Belgesi");
      setTebligSubject(savedData.tebligSubject || "Ödül ve Disiplin Kurulu Kararının Tebliği");
      
      const defaultText = savedData.tebligType === "Veli Tebliğ Belgesi"
        ? `Okulumuz Ödül ve Disiplin Kurulu'nun yaptığı inceleme ve değerlendirme sonucunda, velisi bulunduğunuz ${stdClass} sınıfı ${stdNumber} numaralı ${stdName} isimli öğrenciye dair kurul kararı ve ilgili tebligat detayları bu belge ile tarafınıza tebliğ edilmiştir.`
        : `Okulumuz Ödül ve Disiplin Kurulu'nun yaptığı inceleme ve değerlendirme sonucunda, ${stdClass} sınıfı ${stdNumber} numaralı ${stdName} olarak şahsınıza/öğrencinize dair kurul kararı ve ilgili tebligat detayları bu belge ile tarafınıza tebliğ edilmiştir.`;

      setTebligText(savedData.tebligText || defaultText);
      setTebligSender(savedData.tebligSender || getPrincipalName() || "Okul Müdürü");
      setTebligSenderTitle(savedData.tebligSenderTitle || "Okul Müdürü");
      setTebligReceiver(savedData.tebligReceiver || (savedData.tebligType === "Veli Tebliğ Belgesi" ? `${stdName} Velisi` : stdName));
    }
  }, [isTebligModalOpen, selectedRecordForTeblig, tebligSelectedStudent, tebligType]);

  const handleSaveAndPrintTeblig = async () => {
    if (!selectedRecordForTeblig) return;

    try {
      let updatedRecord: any = null;
      const updatedBoardRecords = boardRecords.map((rec) => {
        if (rec.id === selectedRecordForTeblig.id) {
          const completedSteps = rec.completedSteps ? { ...rec.completedSteps } : {};
          completedSteps["Tebliğler"] = true;
          const newRec = { 
            ...rec, 
            completedSteps,
            tebligData: {
              ...rec.tebligData,
              [tebligSelectedStudent]: {
                tebligDate,
                tebligType,
                tebligSubject,
                tebligText,
                tebligSender,
                tebligSenderTitle,
                tebligReceiver
              }
            }
          };
          updatedRecord = newRec;
          return newRec;
        }
        return rec;
      });
      if (updatedRecord) {
        setSelectedRecordForTeblig(updatedRecord);
      }
      setBoardRecords(updatedBoardRecords);
      await safeStorage.setItem("disciplineBoardRecords", updatedBoardRecords);
    } catch (error) {
      console.error("Error saving teblig form:", error);
    }

    const formattedHeader = getHeaderLines().map(line => `<div style="text-transform: uppercase; font-size: 12pt; font-weight: bold; margin-bottom: 2px;">${line}</div>`).join("");

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; color: #000; padding: 40px; line-height: 1.6; font-size: 12pt; max-width: 800px; margin: 0 auto; text-align: justify; background: #fff;">
        <div style="text-align: center; margin-bottom: 30px; padding-bottom: 15px;">
          ${formattedHeader}
          <h2 style="font-size: 14pt; font-weight: bold; margin: 20px 0 5px 0; text-transform: uppercase;">TEBLİĞ TEBELLÜĞ BELGESİ</h2>
        </div>
        
        <div style="display: flex; justify-content: space-between; margin-bottom: 30px;">
          <div>
            <strong>Konu:</strong> ${tebligSubject}
          </div>
          <div>
            <strong>Tarih:</strong> ${tebligDate ? tebligDate.split('-').reverse().join('.') : "..../..../202..."}
          </div>
        </div>

        <div style="margin-bottom: 40px; line-height: 1.8; text-indent: 40px;">
          ${tebligText.replace(/\n/g, "<br/>")}
        </div>

        <table style="width: 100%; margin-top: 80px; font-size: 12pt;">
          <tr>
            <td style="width: 50%; text-align: center; vertical-align: top;">
              <p style="margin-bottom: 40px;"><strong>TEBLİĞ EDEN</strong></p>
              <p><strong>${tebligSender}</strong></p>
              <p style="font-size: 12pt; color: #444; margin-top: 2px;">${tebligSenderTitle}</p>
              <p style="font-size: 12pt; margin-top: 15px; border-top: 1px dashed #ccc; pt-2; display: inline-block; width: 120px;">İmza</p>
            </td>
            <td style="width: 50%; text-align: center; vertical-align: top;">
              <p style="margin-bottom: 40px;"><strong>TEBELLÜĞ EDEN</strong></p>
              <p><strong>${tebligReceiver}</strong></p>
              <p style="font-size: 12pt; color: #444; margin-top: 2px;">Öğrenci / Veli</p>
              <p style="font-size: 12pt; margin-top: 15px; border-top: 1px dashed #ccc; pt-2; display: inline-block; width: 120px;">İmza / Tarih</p>
            </td>
          </tr>
        </table>
      </div>
    `;

    printHtmlSafely(htmlContent, "@page { size: A4 portrait; margin: 20mm; }");
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        const storedWarnings = await safeStorage.getItem<BehaviorRecord[]>("disciplineWarnings") || [];
        setWarnings(storedWarnings.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        
        const storedBoardRecords = await safeStorage.getItem<BehaviorRecord[]>("disciplineBoardRecords") || [];
        setBoardRecords(storedBoardRecords.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));

        const storedArchive = await safeStorage.getItem<BehaviorRecord[]>("disciplineArchiveRecords") || [];
        setArchiveRecords(storedArchive.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));

        const storedBehaviors = await safeStorage.getItem<any[]>("customBehaviors") || [];
        setCustomBehaviors(storedBehaviors);
      } catch (error) {
        console.error("Error loading discipline records:", error);
      }
    };
    loadData();
  }, [activeTab]);

  const handleRevert = (record: BehaviorRecord, type: "warnings" | "board" | "disiplin-sureci") => {
    setRecordToRevert(record);
    setRevertType(type);
    setIsConfirmModalOpen(true);
  };

  const confirmRevertAction = async () => {
    if (!recordToRevert || !revertType) return;
    try {
      if (revertType === "warnings") {
        const updatedWarnings = warnings.filter((w) => w.id !== recordToRevert.id);
        setWarnings(updatedWarnings);
        await safeStorage.setItem("disciplineWarnings", updatedWarnings);

        const behaviorRecords = await safeStorage.getItem<BehaviorRecord[]>("behaviorRecords") || [];
        const exists = behaviorRecords.some((r) => r.id === recordToRevert.id);
        let updatedBehaviorRecords: BehaviorRecord[];
        
        if (exists) {
          updatedBehaviorRecords = behaviorRecords.map((r) =>
            r.id === recordToRevert.id ? { ...r, notePrepared: false, boardReason: undefined, warningCount: undefined, messageSent: false, sentTo: undefined } : r
          );
        } else {
          const restoredRecord: BehaviorRecord = {
            ...recordToRevert,
            notePrepared: false,
            boardReason: undefined,
            warningCount: undefined,
            messageSent: false,
            sentTo: undefined
          };
          updatedBehaviorRecords = [restoredRecord, ...behaviorRecords];
        }
        
        await safeStorage.setItem("behaviorRecords", updatedBehaviorRecords);
        setSuccessMessage("Öğrenci davranış bilgisi başarıyla silindi ve işlem yapılmak üzere davranış kaydı alanına ilk defa kaydediliyormuş gibi geri gönderildi.");
      } else if (revertType === "board") {
        const updatedBoardRecords = boardRecords.filter((b) => b.id !== recordToRevert.id);
        setBoardRecords(updatedBoardRecords);
        await safeStorage.setItem("disciplineBoardRecords", updatedBoardRecords);

        const behaviorRecords = await safeStorage.getItem<BehaviorRecord[]>("behaviorRecords") || [];
        const exists = behaviorRecords.some((r) => r.id === recordToRevert.id);
        let updatedBehaviorRecords: BehaviorRecord[];
        
        if (exists) {
          updatedBehaviorRecords = behaviorRecords.map((r) =>
            r.id === recordToRevert.id ? { ...r, notePrepared: false, boardReason: undefined, warningCount: undefined, messageSent: false, sentTo: undefined } : r
          );
        } else {
          const restoredRecord: BehaviorRecord = {
            ...recordToRevert,
            notePrepared: false,
            boardReason: undefined,
            warningCount: undefined,
            messageSent: false,
            sentTo: undefined
          };
          updatedBehaviorRecords = [restoredRecord, ...behaviorRecords];
        }
        
        await safeStorage.setItem("behaviorRecords", updatedBehaviorRecords);
        setSuccessMessage("Öğrenci davranış bilgisi başarıyla silindi ve işlem yapılmak üzere davranış kaydı alanına ilk defa kaydediliyormuş gibi geri gönderildi.");
      } else if (revertType === "disiplin-sureci") {
        const updatedBoardRecords = boardRecords.map((b) => {
          if (b.id === recordToRevert.id) {
            // Remove disciplineStatus so it goes back to Ön İnceleme stage
            const { disciplineStatus, ...rest } = b;
            return rest;
          }
          return b;
        });
        setBoardRecords(updatedBoardRecords);
        await safeStorage.setItem("disciplineBoardRecords", updatedBoardRecords);
        setSuccessMessage("Kayıt başarıyla Disiplin Sürecinden çıkarılarak Ön İnceleme aşamasına eski haliyle geri gönderildi.");
      }

      setIsConfirmModalOpen(false);
      setRecordToRevert(null);
      setRevertType(null);
      setIsSuccessModalOpen(true);
    } catch (error) {
      console.error("Error reverting record:", error);
      setIsConfirmModalOpen(false);
      alert("Geri gönderme işlemi sırasında bir hata oluştu.");
    }
  };

  const handleArchiveWarning = async (record: BehaviorRecord) => {
    try {
      const updatedWarnings = warnings.filter((w) => w.id !== record.id);
      setWarnings(updatedWarnings);
      await safeStorage.setItem("disciplineWarnings", updatedWarnings);

      const updatedArchive = [record, ...archiveRecords];
      setArchiveRecords(updatedArchive);
      await safeStorage.setItem("disciplineArchiveRecords", updatedArchive);

      setSuccessMessage(`${record.studentName} isimli öğrencinin davranış bilgileri başarıyla Arşive gönderildi.`);
      setIsSuccessModalOpen(true);
    } catch (error) {
      console.error("Error archiving record:", error);
      alert("Arşive gönderme sırasında bir hata oluştu.");
    }
  };

  const handleRestoreFromArchive = async (record: BehaviorRecord) => {
    try {
      const updatedArchive = archiveRecords.filter((r) => r.id !== record.id);
      setArchiveRecords(updatedArchive);
      await safeStorage.setItem("disciplineArchiveRecords", updatedArchive);

      const updatedWarnings = [record, ...warnings];
      setWarnings(updatedWarnings);
      await safeStorage.setItem("disciplineWarnings", updatedWarnings);

      setSuccessMessage(`${record.studentName} isimli öğrencinin davranış bilgileri başarıyla Uyarı Bildirimi alanına geri yüklendi.`);
      setIsSuccessModalOpen(true);
    } catch (error) {
      console.error("Error restoring record:", error);
      alert("Geri yükleme sırasında bir hata oluştu.");
    }
  };

  const handleDeleteArchiveRecord = async (recordId: string) => {
    if (!window.confirm("Bu kaydı arşivden tamamen silmek istediğinize emin misiniz?")) return;
    try {
      const updatedArchive = archiveRecords.filter((r) => r.id !== recordId);
      setArchiveRecords(updatedArchive);
      await safeStorage.setItem("disciplineArchiveRecords", updatedArchive);
      
      setSuccessMessage("Kayıt arşivden tamamen silindi.");
      setIsSuccessModalOpen(true);
    } catch (error) {
      console.error("Error deleting archived record:", error);
      alert("Silme işlemi sırasında bir hata oluştu.");
    }
  };

  return (
    <div className="p-4 md:p-8 space-y-6 w-full max-w-7xl mx-auto flex flex-col h-full animate-fadeIn">
      <div className="bg-white border-2 border-dashed border-amber-800 rounded-3xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center overflow-x-auto gap-1.5 bg-amber-800 bg-theme-pattern p-1.5 rounded-2xl w-full flex-1 md:w-auto scrollbar-hide shrink-0 h-[52px]">
          {tabs.map((type) => (
            <button
              key={type}
              onClick={() => setActiveTab(type)}
              className={`flex-none flex items-center justify-center px-4 text-[11px] font-bold rounded-xl transition-all cursor-pointer border text-center whitespace-nowrap h-[40px] ${
                activeTab === type
                  ? "bg-white text-amber-900 shadow-sm border-transparent"
                  : "text-amber-50 hover:text-white hover:bg-amber-900/50 border-white"
              }`}
            >
              {type}
            </button>
          ))}
          {activeTab === "Ön İnceleme" && (
            <button
              onClick={() => {
                const selectedRecords = boardRecords.filter(r => selectedRecordIdsForTutanak.includes(r.id));
                if (selectedRecords.length === 0) {
                  alert("Lütfen toplantı bilgileri için listeden en az bir kayıt seçin.");
                  return;
                }
                const firstRecord = selectedRecords[0];
                setToplantiBilgileriStudent(firstRecord.studentName);
                setIsToplantiBilgileriModalOpen(true);
              }}
              className="ml-auto flex-none flex items-center justify-center gap-1.5 px-4 text-[11px] font-bold rounded-xl transition-all cursor-pointer bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm border border-transparent h-[40px] whitespace-nowrap font-sans shrink-0"
              title="Toplantı Bilgilerini Görüntüle"
            >
              <FileText className="w-3.5 h-3.5" />
              Toplantı Bilgileri
            </button>
          )}
        </div>


      </div>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm flex flex-col flex-1 min-h-[500px]">
        {activeTab === "Uyarı Bildirimi" ? (
          <div className="p-6 h-full flex flex-col">
            {filteredWarnings.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-slate-400 font-medium h-full flex-1 min-h-[300px]">
                <p>Henüz gönderilmiş veya arama kriterine uygun bir uyarı bildirimi kaydı bulunmamaktadır.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredWarnings.map((warning) => (
                  <div key={warning.id} className="flex flex-col gap-2">
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-2xl hover:bg-slate-100/50 transition-colors gap-4">
                      <div className="flex items-start gap-4 w-full md:w-auto">
                        <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-xl flex items-center justify-center font-bold text-lg shrink-0 shadow-inner mt-1">
                          {warning.studentName.charAt(0)}
                        </div>
                        <div className="flex-1">
                          <div className="flex flex-col gap-1.5">
                            {getRecordStudents(warning).map((std, idx) => (
                              <h4 key={idx} className="font-bold text-slate-800 flex items-center gap-2 flex-wrap">
                                <span>{std.name}</span>
                                <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                                  {std.classroom} - {std.number}
                                </span>
                              </h4>
                            ))}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs font-medium mt-1.5 text-slate-500">
                            <span className={`px-2 py-0.5 rounded-md border ${
                              warning.warningCount && warning.warningCount > 1 
                                ? "text-rose-600 bg-rose-100 border-rose-200/50 font-semibold" 
                                : "text-amber-600 bg-amber-100 border-amber-200/50 font-semibold"
                            }`}>
                              {warning.warningCount && warning.warningCount > 1 ? "Uyarı (Tekrarlayan Kınama)" : "Yazılı Uyarı (İlk Kınama)"}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/30 font-medium">Davranış: {warning.behaviorName}</span>
                            <span className="text-slate-300">•</span>
                            <span>Tarih: {new Date(warning.date).toLocaleDateString("tr-TR")}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 self-end md:self-center ml-auto">
                        {/* Uyarı Mektubu Butonu */}
                        <div className="relative shrink-0">
                          <button
                            onClick={() => {
                              setSelectedWarningForLetter(warning);
                              const htmlContent = getWarningLetterHTML(warning);
                              setWarningLetterPrintPreviewContent(htmlContent);
                            }}
                            className={`w-[90px] h-[40px] ${
                              warning.letterSent ? "bg-[#8b5a2b] hover:bg-[#a06833] border-[#7a4e25]" : "bg-amber-800 hover:bg-amber-900 border-amber-950"
                            } text-white text-[10px] font-bold rounded-xl flex flex-col justify-center items-center text-center leading-tight transition-colors border shadow-sm cursor-pointer`}
                            title="Uyarı Mektubu PDF'i Görüntüle / Oluştur"
                          >
                            <span>Uyarı</span>
                            <span>Mektubu</span>
                          </button>
                          <button
                            onClick={() => toggleLetterSent(warning.id)}
                            className={`absolute -top-2 -right-2 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer ${
                              warning.letterSent
                                ? "bg-emerald-500 border-white text-white z-10 shadow-sm"
                                : "bg-white border-slate-300 text-transparent hover:border-slate-400 z-10"
                            }`}
                            title={warning.letterSent ? "Gönderildi İşaretini Kaldır" : "Gönderildi Olarak İşaretle"}
                          >
                            <Check className={`w-3.5 h-3.5 stroke-[3px] ${warning.letterSent ? "block" : "hidden"}`} />
                          </button>
                        </div>

                        {/* Sil ve Geri Gönder Butonu */}
                        <button
                          onClick={() => handleRevert(warning, "warnings")}
                          className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors border border-slate-200 hover:border-rose-100 h-[40px] w-[40px] flex items-center justify-center shrink-0 cursor-pointer"
                          title="Sil ve Geri Gönder"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>

                        {/* Arşive Gönder Butonu */}
                        <button
                          onClick={() => handleArchiveWarning(warning)}
                          className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-[10px] font-bold rounded-xl flex flex-col justify-center items-center text-center leading-tight transition-all border border-slate-950 shadow-sm cursor-pointer h-[40px] min-w-[70px]"
                          title="Arşive Gönder"
                        >
                          <Archive className="w-4 h-4 mb-0.5" />
                          <span>Arşive Gönder</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (activeTab === "Ön İnceleme" || activeTab === "Disiplin Süreci") ? (
          <div className="p-6 h-full flex flex-col">
            {filteredBoardRecords.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-slate-400 font-medium h-full flex-1 min-h-[300px]">
                <p>
                  {activeTab === "Ön İnceleme" 
                    ? "Henüz Ön İnceleme'ye alınmış bir kayıt bulunmamaktadır." 
                    : "Henüz Disiplin Süreci'ne aktarılmış bir kayıt bulunmamaktadır."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredBoardRecords.map((record) => (
                  <div
                    key={record.id}
                    className={`flex flex-col p-4 bg-slate-50 rounded-2xl hover:bg-slate-100/50 transition-colors gap-3 ${
                      activeTab === "Ön İnceleme"
                        ? "border-2 border-emerald-500"
                        : "border border-slate-200"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex-1">
                        <div className="flex flex-col gap-2">
                          {getRecordStudents(record).map((std, idx) => (
                            <div key={idx} className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-slate-800 text-base">{std.name}</span>
                              <span className="text-xs font-semibold bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md">
                                {std.classroom} - {std.number}
                              </span>
                              <span className="text-sm text-slate-600 font-medium italic">
                                ({record.behaviorName})
                              </span>
                              <span className="text-xs text-slate-400 font-normal ml-auto md:ml-2">
                                Tarih: {new Date(record.date).toLocaleDateString("tr-TR")}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-4">
                        <button
                          onClick={() => handleRevert(record, activeTab === "Disiplin Süreci" ? "disiplin-sureci" : "board")}
                          className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors border border-slate-200 hover:border-rose-100 h-[36px] w-[36px] flex items-center justify-center shrink-0 cursor-pointer"
                          title={activeTab === "Disiplin Süreci" ? "Disiplin Sürecinden Kaldır ve Ön İncelemeye Geri Gönder" : "Sil ve Geri Gönder"}
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </button>
                      </div>
                    </div>

                    {/* Alt Bölüm: İşlem Adımları Butonları */}
                    {activeTab === "Ön İnceleme" && (
                      <div className="pt-2 border-t border-slate-200/60 w-full">
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 w-full">
                          {[
                            "Rehberlik Servisi Raporu",
                            "Çağrı Yazısı",
                            "Yazılı İfadeler",
                            "Disiplin Kuruluna Sevk"
                          ].map((step) => {
                            const isCompleted = !!record.completedSteps?.[step];
                            const isSevk = step === "Disiplin Kuruluna Sevk";
                            
                            return (
                              <button
                                key={step}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  
                                  if (step === "Rehberlik Servisi Raporu") {
                                    setSelectedRecordForRehberlik(record);
                                    const rData = record.rehberlikData || {};
                                    setRehberlikSevkTarihi(rData.rehberlikSevkTarihi || new Date().toISOString().split("T")[0]);
                                    setRehberlikOlayTarihi(rData.rehberlikOlayTarihi || new Date(record.createdAt || Date.now()).toISOString().split("T")[0]);
                                    setRehberlikDilekceKonu(rData.rehberlikDilekceKonu || (record.recordReason === "Şikayet" ? "Şikayet Dilekçesi" : "Tutanak"));
                                    setRehberlikGorusulenKisiler(rData.rehberlikGorusulenKisiler || "");
                                    setRehberlikGorusmeOzeti(rData.rehberlikGorusmeOzeti || "");
                                    setRehberlikPsikososyal(rData.rehberlikPsikososyal || "");
                                    setRehberlikOneriler(rData.rehberlikOneriler || "");
                                    setIsRehberlikModalOpen(true);
                                  } else if (step === "Çağrı Yazısı") {
                                    setSelectedRecordForCagri(record);
                                    const students = getRecordStudents(record);
                                    setCagriSelectedStudent(students.length > 0 ? students[0].id : "");
                                    setCagriType(record.recordReason === "Şikayet" ? "Şikayetçi (Mağdur) Çağrı Yazısı" : "Öğrenci Çağrı Yazısı");
                                    setIsCagriPusulasiModalOpen(true);
                                  } else if (step === "Yazılı İfadeler") {
                                    setSelectedRecordForYaziliIfade(record);
                                    setYaziliIfadeTuru("Öğrenci İfadesi");
                                    const students = getRecordStudents(record);
                                    setYaziliIfadeSelectedStudent(students.length > 0 ? (students[0].id || students[0].name) : "");
                                    setIsYaziliIfadeModalOpen(true);
                                  } else if (step === "Disiplin Kuruluna Sevk") {
                                    handleMoveToDisciplineProcess(record);
                                  }
                                }}
                                onDoubleClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  
                                  if (step === "Rehberlik Servisi Raporu") {
                                    setSelectedRecordForRehberlik(record);
                                    const rData = record.rehberlikData || {};
                                    setRehberlikSevkTarihi(rData.rehberlikSevkTarihi || new Date().toISOString().split("T")[0]);
                                    setRehberlikOlayTarihi(rData.rehberlikOlayTarihi || new Date(record.createdAt || Date.now()).toISOString().split("T")[0]);
                                    setRehberlikDilekceKonu(rData.rehberlikDilekceKonu || (record.recordReason === "Şikayet" ? "Şikayet Dilekçesi" : "Tutanak"));
                                    setRehberlikGorusulenKisiler(rData.rehberlikGorusulenKisiler || "");
                                    setRehberlikGorusmeOzeti(rData.rehberlikGorusmeOzeti || "");
                                    setRehberlikPsikososyal(rData.rehberlikPsikososyal || "");
                                    setRehberlikOneriler(rData.rehberlikOneriler || "");
                                    setIsRehberlikModalOpen(true);
                                  } else if (step === "Çağrı Yazısı") {
                                    setSelectedRecordForCagri(record);
                                    const students = getRecordStudents(record);
                                    setCagriSelectedStudent(students.length > 0 ? students[0].id : "");
                                    setCagriType(record.recordReason === "Şikayet" ? "Şikayetçi (Mağdur) Çağrı Yazısı" : "Öğrenci Çağrı Yazısı");
                                    setIsCagriPusulasiModalOpen(true);
                                  } else if (step === "Yazılı İfadeler") {
                                    setSelectedRecordForYaziliIfade(record);
                                    setYaziliIfadeTuru("Öğrenci İfadesi");
                                    const students = getRecordStudents(record);
                                    setYaziliIfadeSelectedStudent(students.length > 0 ? (students[0].id || students[0].name) : "");
                                    setIsYaziliIfadeModalOpen(true);
                                  } else if (step === "Disiplin Kuruluna Sevk") {
                                    handleMoveToDisciplineProcess(record);
                                  }
                                }}
                                className={`relative flex items-center ${isSevk ? "justify-center px-4" : "justify-between pl-3 pr-1.5"} p-1.5 rounded-lg border-2 text-left transition-all duration-200 select-none ${
                                  isSevk
                                    ? (isCompleted
                                        ? "bg-red-700 border-red-800 text-white shadow-sm"
                                        : "bg-red-600 border-red-700 text-white hover:bg-red-700 hover:border-red-800 cursor-pointer")
                                    : (isCompleted
                                        ? "bg-emerald-600 border-emerald-700 text-white shadow-sm"
                                        : "bg-white border-emerald-500 text-slate-700 hover:border-emerald-600 hover:bg-emerald-50/40 cursor-pointer")
                                }`}
                              >
                                <span className={`text-[12px] font-bold leading-tight select-none ${isSevk ? "" : "pr-2"}`}>
                                  {step}
                                </span>
                                {!isSevk && (
                                  <div
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      handleToggleStep(record.id, step);
                                    }}
                                    className={`w-7 h-7 rounded-md border flex items-center justify-center transition-all shrink-0 ${
                                      isCompleted
                                        ? "bg-yellow-400 border-yellow-500 text-yellow-950 cursor-pointer"
                                        : "bg-yellow-100 border-yellow-300 text-transparent group-hover:text-yellow-500/40 cursor-pointer"
                                    }`}
                                    title={isCompleted ? "İptal et" : "Tamamlandı olarak işaretle"}
                                  >
                                    <Check className={`w-4 h-4 stroke-[3px] ${isCompleted ? "text-yellow-950" : "text-yellow-500"}`} />
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {activeTab === "Disiplin Süreci" && (
                      <div className="pt-2 border-t border-slate-200/60 w-full">
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 w-full">
                          {[
                            "Disipline Sevk Dilekçesi",
                            "Disiplin Kurulu Çağrı Yazısı",
                            "Tebliğler",
                            "Karar"
                          ].map((step) => {
                            const isCompleted = !!record.completedSteps?.[step];
                            
                            return (
                              <button
                                key={step}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  
                                  if (step === "Disipline Sevk Dilekçesi") {
                                    handlePrintSevkYazisi(record);
                                  } else if (step === "Disiplin Kurulu Çağrı Yazısı") {
                                    setSelectedRecordForCagri(record);
                                    const students = getRecordStudents(record);
                                    setCagriSelectedStudent(students.length > 0 ? students[0].id : "");
                                    setCagriType("Öğrenci Çağrı Yazısı");
                                    setIsCagriPusulasiModalOpen(true);
                                  } else if (step === "Tebliğler") {
                                    setSelectedRecordForTeblig(record);
                                    const students = getRecordStudents(record);
                                    setTebligSelectedStudent(students.length > 0 ? students[0].id : "");
                                    setIsTebligModalOpen(true);
                                  } else if (step === "Karar") {
                                    setSelectedRecordForKarar(record);
                                    const students = getRecordStudents(record);
                                    setKararSelectedStudent(students.length > 0 ? students[0].id : "");
                                    setIsKararModalOpen(true);
                                  }
                                }}
                                className={`relative flex items-center justify-between pl-3 pr-1.5 p-1.5 rounded-lg border text-left transition-all duration-200 select-none ${
                                  isCompleted
                                    ? "bg-emerald-600 border-emerald-700 text-white shadow-sm"
                                    : "bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
                                }`}
                              >
                                <span className="text-[12px] font-bold leading-tight select-none pr-2">
                                  {step}
                                </span>
                                <div
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleToggleStep(record.id, step);
                                  }}
                                  className={`w-7 h-7 rounded-md border flex items-center justify-center transition-all shrink-0 ${
                                    isCompleted
                                      ? "bg-yellow-400 border-yellow-500 text-yellow-950 cursor-pointer"
                                      : "bg-yellow-100 border-yellow-300 text-transparent group-hover:text-yellow-500/40 cursor-pointer"
                                  }`}
                                  title={isCompleted ? "İptal et" : "Tamamlandı olarak işaretle"}
                                >
                                  <Check className={`w-4 h-4 stroke-[3px] ${isCompleted ? "text-yellow-950" : "text-yellow-500"}`} />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === "Arşiv" ? (
          <div className="p-6 h-full flex flex-col animate-fadeIn">
            {archiveRecords.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-slate-400 font-medium h-full flex-1 min-h-[300px]">
                <p>Henüz arşive gönderilmiş bir kayıt bulunmamaktadır.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {archiveRecords.map((record) => (
                  <div key={record.id} className="flex flex-col md:flex-row items-start md:items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-2xl hover:bg-slate-100/50 transition-colors gap-4">
                    <div className="flex items-start gap-4 w-full md:w-auto">
                      <div className="w-12 h-12 bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center font-bold text-lg shrink-0 shadow-inner mt-1">
                        {record.studentName.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <div className="flex flex-col gap-1.5">
                          {getRecordStudents(record).map((std, idx) => (
                            <h4 key={idx} className="font-bold text-slate-800 flex items-center gap-2 flex-wrap">
                              <span>{std.name}</span>
                              <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                                {std.classroom} - {std.number}
                              </span>
                            </h4>
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-medium mt-1.5 text-slate-500">
                          <span className="px-2 py-0.5 rounded-md border text-slate-600 bg-slate-100 border-slate-200/50 font-semibold">
                            Arşivlenmiş Kayıt
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/30 font-medium">Davranış: {record.behaviorName}</span>
                          <span className="text-slate-300">•</span>
                          <span>Tarih: {new Date(record.date).toLocaleDateString("tr-TR")}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 self-end md:self-center ml-auto">
                      {/* Geri Yükle (Restore) Butonu */}
                      <button
                        onClick={() => handleRestoreFromArchive(record)}
                        className="px-3.5 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer h-[40px]"
                        title="Arşivden Çıkar ve Uyarı Bildirimi Alanına Geri Yükle"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Geri Yükle</span>
                      </button>

                      {/* Tamamen Sil Butonu */}
                      <button
                        onClick={() => handleDeleteArchiveRecord(record.id)}
                        className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors border border-slate-200 hover:border-rose-100 h-[40px] w-[40px] flex items-center justify-center shrink-0 cursor-pointer"
                        title="Arşivden Tamamen Sil"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-12 text-slate-400 font-medium h-full flex-1">
            <p>{activeTab} sekmesi yapım aşamasındadır.</p>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {isConfirmModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl border border-slate-100 flex flex-col items-center text-center gap-4 relative animate-scaleUp">
            <button 
              onClick={() => {
                setIsConfirmModalOpen(false);
                setRecordToRevert(null);
                setRevertType(null);
              }}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center text-amber-500 shrink-0 shadow-inner">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-slate-800">İşlemi Onaylıyor musunuz?</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                {revertType === "disiplin-sureci"
                  ? "Seçilen kaydı Disiplin Sürecinden çıkarıp Ön İnceleme aşamasına geri göndermeyi onaylıyor musunuz?"
                  : "Öğrenci davranış bilgilerini davranış kaydı arayüzüne göndermeyi onaylıyor musunuz?"}
              </p>
              {recordToRevert && (
                <div className="mt-3 p-3 bg-slate-50 border border-slate-200/60 rounded-xl text-left">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Öğrenci ve Davranış</p>
                  <p className="text-sm font-bold text-slate-700 mt-1">{recordToRevert.studentName}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{recordToRevert.behaviorName}</p>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 w-full mt-4">
              <button
                onClick={() => {
                  setIsConfirmModalOpen(false);
                  setRecordToRevert(null);
                  setRevertType(null);
                }}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl transition-all text-sm"
              >
                İptal
              </button>
              <button
                onClick={confirmRevertAction}
                className="flex-1 py-2.5 bg-amber-800 hover:bg-amber-900 text-white font-bold rounded-xl transition-all shadow-md shadow-amber-800/10 text-sm"
              >
                {revertType === "disiplin-sureci" ? "Evet, Geri Gönder" : "Evet, Gönder"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {isSuccessModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl border border-slate-100 flex flex-col items-center text-center gap-4 relative animate-scaleUp">
            <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 shrink-0 shadow-inner">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-800">İşlem Başarılı</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                {successMessage}
              </p>
            </div>
            <button
              onClick={() => {
                setIsSuccessModalOpen(false);
                setSuccessMessage("");
              }}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl transition-all text-sm shadow-md mt-2"
            >
              Kapat
            </button>
          </div>
        </div>
      )}

      {/* Sevk Confirmation Modal */}
      {isSevkConfirmModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl border border-slate-100 flex flex-col items-center text-center gap-4 relative animate-scaleUp">
            <button 
              onClick={() => {
                setIsSevkConfirmModalOpen(false);
                setRecordToSevk(null);
              }}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center text-red-600 shrink-0 shadow-inner">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-slate-800">Disiplin Kuruluna Sevk Onayı</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Öğrenci Disiplin kuruluna sevk edilecektir. Onaylıyor musunuz?
              </p>
              {recordToSevk && (
                <div className="mt-3 p-3 bg-rose-50/50 border border-rose-100 rounded-xl text-left">
                  <p className="text-xs font-semibold text-rose-500 uppercase tracking-wider">Sevk Edilecek Öğrenci</p>
                  <p className="text-sm font-bold text-slate-800 mt-1">{recordToSevk.studentName}</p>
                  <p className="text-xs text-slate-600 mt-0.5">Sınıf/No: {recordToSevk.studentClassroom} - {recordToSevk.studentNumber}</p>
                  <p className="text-xs text-slate-500 mt-1 italic">Davranış: {recordToSevk.behaviorName}</p>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 w-full mt-4">
              <button
                onClick={() => {
                  setIsSevkConfirmModalOpen(false);
                  setRecordToSevk(null);
                }}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl transition-all text-sm"
              >
                İptal
              </button>
              <button
                onClick={confirmSevkAction}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-all shadow-md shadow-red-600/10 text-sm"
              >
                Evet, Onayla ve Sevk Et
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rehberlik Görüşme Formu Modali */}
      {isRehberlikModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] shadow-2xl border border-slate-100 flex flex-col relative animate-scaleUp overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-600 flex items-center justify-center shadow-inner">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-800 tracking-tight">Rehberlik Öğrenci Görüşme Formu</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">Disiplin Kurulu İçin Form Oluştur</p>
                </div>
              </div>
              <button 
                onClick={() => setIsRehberlikModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Olay Tarihi</label>
                  <input
                    type="date"
                    value={rehberlikOlayTarihi}
                    onChange={(e) => setRehberlikOlayTarihi(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Sevk Tarihi</label>
                  <input
                    type="date"
                    value={rehberlikSevkTarihi}
                    onChange={(e) => setRehberlikSevkTarihi(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Dilekçe Konu/Sayı/No</label>
                <input
                  type="text"
                  value={rehberlikDilekceKonu}
                  onChange={(e) => setRehberlikDilekceKonu(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                  placeholder="Konu/Sayı/No..."
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Olayla İlgili Görüşülen Kişiler</label>
                <textarea
                  value={rehberlikGorusulenKisiler}
                  onChange={(e) => setRehberlikGorusulenKisiler(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50 min-h-[80px] resize-none"
                  placeholder="Görüşülen kişileri yazınız..."
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Olayla İlgili Görüşmenin Özeti</label>
                <textarea
                  value={rehberlikGorusmeOzeti}
                  onChange={(e) => setRehberlikGorusmeOzeti(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50 min-h-[100px] resize-none"
                  placeholder="Görüşme özetini yazınız..."
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Öğrenci/Öğrencilerin Psikososyal İncelenmesi</label>
                <textarea
                  value={rehberlikPsikososyal}
                  onChange={(e) => setRehberlikPsikososyal(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50 min-h-[100px] resize-none"
                  placeholder="Psikososyal incelemeyi yazınız..."
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Rehberlik Öğretmeninin Görüş ve Önerileri</label>
                <textarea
                  value={rehberlikOneriler}
                  onChange={(e) => setRehberlikOneriler(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50 min-h-[100px] resize-none"
                  placeholder="Görüş ve önerileri yazınız..."
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={handleSaveRehberlik}
                className="px-5 py-2.5 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer bg-teal-600 hover:bg-teal-700 shadow-teal-600/10 font-bold"
              >
                <Save className="w-4 h-4" />
                <span>Kaydet</span>
              </button>
              
              <span className="text-xs text-slate-400 italic hidden sm:inline">Boş bırakılan alanlar çıktıda el ile doldurulmak üzere boş alan olarak ayrılır.</span>
              
              <button
                type="button"
                onClick={() => {
                  handleActualPrintRehberlik();
                  setIsRehberlikPrintPreviewOpen(true);
                }}
                className="px-5 py-2.5 text-slate-700 hover:text-white bg-slate-100 hover:bg-teal-600 font-extrabold rounded-xl transition-all border border-slate-200 hover:border-teal-600 text-xs flex items-center gap-2 cursor-pointer font-bold"
              >
                <Printer className="w-4 h-4" />
                <span>Formu Yazdır</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rehberlik Görüşme Formu Yazdır Önizleme Modali */}
      {isRehberlikPrintPreviewOpen && selectedRecordForRehberlik && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex items-center justify-center z-[60] p-4 animate-fadeIn">
          <div className="bg-slate-800 text-white rounded-3xl w-full max-w-4xl h-[90vh] shadow-2xl border border-slate-700 flex flex-col relative animate-scaleUp overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-700 flex items-center justify-between shrink-0 bg-slate-850">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center shadow-inner">
                  <Printer className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-100 tracking-tight">Yazdır Ön İzleme</h3>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">Rehberlik Öğrenci Görüşme Formu</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsRehberlikPrintPreviewOpen(false);
                }}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-xl transition-colors cursor-pointer relative z-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 bg-slate-900 custom-scrollbar flex justify-center">
              {/* Simulated A4 Page */}
              <div id="rehberlik-print-section" className="bg-white text-black p-12 w-[210mm] min-h-[297mm] flex flex-col justify-between font-serif animate-fadeIn" style={{ fontFamily: "'Times New Roman', Times, serif", fontSize: "12pt" }}>
                <div>
                  {/* Title */}
                  <div className="text-center mb-6 border-b-2 border-teal-700 pb-3">
                    <h2 className="text-lg font-bold uppercase tracking-wide text-slate-800">DİSİPLİN KURULU İÇİN ÖĞRENCİ GÖRÜŞME FORMU</h2>
                  </div>

                  {/* Info Table */}
                  <table className="w-full border-collapse mb-4 text-[12pt] text-black">
                    <tbody>
                      <tr>
                        <td className="p-2 w-1/4 font-bold bg-slate-100">Okulu:</td>
                        <td className="p-2 w-3/4" colSpan={3}>
                          {getHeaderLines().length > 2 ? getHeaderLines()[2] : "Okulu"}
                        </td>
                      </tr>
                      <tr>
                        <td className="p-2 w-1/4 font-bold bg-slate-100">Olay Tarihi:</td>
                        <td className="p-2 w-1/4">
                          {rehberlikOlayTarihi ? rehberlikOlayTarihi.split('-').reverse().join('.') : ""}
                        </td>
                        <td className="p-2 w-1/4 font-bold bg-slate-100">Rehberlik Servisine<br/>Sevk Tarihi:</td>
                        <td className="p-2 w-1/4">
                          {rehberlikSevkTarihi ? rehberlikSevkTarihi.split('-').reverse().join('.') : ""}
                        </td>
                      </tr>
                      <tr>
                        <td className="p-2 font-bold bg-slate-100">Dilekçe Konu/Sayı/No:</td>
                        <td className="p-2" colSpan={3}>
                          {rehberlikDilekceKonu || ""}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Sections */}
                  <div className="space-y-4">
                    {/* Olayda Adı Geçenler */}
                    <div className="p-3 min-h-[60px]">
                      <div className="font-bold text-slate-700 text-[12pt] mb-1">Olayda Adı Geçen Öğrenci/Öğrenciler (Ad Soyad, Sınıf, No):</div>
                      <div className="text-slate-950 text-[12pt]">
                        {getRecordStudents(selectedRecordForRehberlik)
                          .map((s) => `${s.name} (${s.classroom} - No: ${s.number || s.id})`)
                          .join(", ")}
                      </div>
                    </div>

                    {/* Görüşülen Kişiler */}
                    <div className="p-3 min-h-[60px]">
                      <div className="font-bold text-slate-700 text-[12pt] mb-1">Olayla İlgili Görüşülen Kişiler:</div>
                      <div className="text-slate-950 text-[12pt] whitespace-pre-wrap">{rehberlikGorusulenKisiler || "—"}</div>
                    </div>

                    {/* Görüşmenin Özeti */}
                    <div className="p-3 min-h-[100px]">
                      <div className="font-bold text-slate-700 text-[12pt] mb-1">Olayla İlgili Görüşmenin Özeti:</div>
                      <div className="text-slate-950 text-[12pt] text-justify whitespace-pre-wrap">{rehberlikGorusmeOzeti || "—"}</div>
                    </div>

                    {/* Psikososyal İnceleme */}
                    <div className="p-3 min-h-[100px]">
                      <div className="font-bold text-slate-700 text-[12pt] mb-1">Olayla İlgili Öğrenci/Öğrencilerin Psikososyal İncelenmesi:</div>
                      <div className="text-slate-950 text-[12pt] text-justify whitespace-pre-wrap">{rehberlikPsikososyal || "—"}</div>
                    </div>

                    {/* Görüş ve Öneriler */}
                    <div className="p-3 min-h-[100px]">
                      <div className="font-bold text-slate-700 text-[12pt] mb-1">Rehberlik Öğretmeninin Konuyla İlgili Görüş ve Önerileri:</div>
                      <div className="text-slate-950 text-[12pt] text-justify whitespace-pre-wrap">{rehberlikOneriler || "—"}</div>
                    </div>
                  </div>
                </div>

                {/* Signature Block */}
                <div className="flex justify-end mt-12">
                  <div className="text-center w-[200px]">
                    <div className="text-[12pt] mb-2">.... / .... / .......</div>
                    <div className="border-b border-dotted border-slate-600 w-full h-[25px] mb-1"></div>
                    <div className="text-[12pt] font-bold text-slate-800">Okul Rehberlik Öğretmeni</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="px-6 py-4 bg-slate-800 border-t border-slate-700 flex items-center justify-between shrink-0">
              <span className="text-xs text-slate-400 italic">Yazdır veya PDF indir butonuna tıklayarak çıktıyı alabilirsiniz.</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleDownloadPdfRehberlik}
                  className="px-6 py-3 text-white font-extrabold rounded-xl transition-all shadow-lg text-sm flex items-center gap-2 cursor-pointer bg-blue-500 hover:bg-blue-600 shadow-blue-500/20 font-bold"
                >
                  <FileText className="w-5 h-5" />
                  <span>PDF İndir</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleActualPrintRehberlik();
                    setIsRehberlikPrintPreviewOpen(false);
                  }}
                  className="px-6 py-3 text-white font-extrabold rounded-xl transition-all shadow-lg text-sm flex items-center gap-2 cursor-pointer bg-teal-500 hover:bg-teal-600 shadow-teal-500/20 font-bold"
                >
                  <Printer className="w-5 h-5" />
                  <span>Yazdır</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Karar Modali */}
      {isKararModalOpen && selectedRecordForKarar && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] shadow-2xl border border-slate-100 flex flex-col relative animate-scaleUp overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center shadow-inner">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-800 tracking-tight">Okul Ödül ve Disiplin Kurulu Kararı</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">Karar formunu doldurun ve kaydedin/yazdırın</p>
                </div>
              </div>
              <button 
                onClick={() => setIsKararModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/30">
              {selectedRecordForKarar.studentsList && selectedRecordForKarar.studentsList.length > 1 && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">İlgili Öğrenci</label>
                  <select
                    value={kararSelectedStudent}
                    onChange={(e) => setKararSelectedStudent(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  >
                    <option value="">Seçiniz</option>
                    {selectedRecordForKarar.studentsList.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.classroom})</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Karar No</label>
                  <input
                    type="text"
                    value={kararDataState.kararNo || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, kararNo: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Karar Tarihi</label>
                  <input
                    type="date"
                    value={kararDataState.kararTarihi || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, kararTarihi: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Doğum Tarihi</label>
                  <input
                    type="text"
                    value={kararDataState.dogumTarihi || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, dogumTarihi: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">T.C. Kimlik No</label>
                  <input
                    type="text"
                    value={kararDataState.tcNo || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, tcNo: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Öğrenim Durumu (Yatılı/Gündüzlü vb.)</label>
                <input
                  type="text"
                  value={kararDataState.ogrenimDurumu || ""}
                  onChange={(e) => setKararDataState({ ...kararDataState, ogrenimDurumu: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Başarı Durumu</label>
                  <input
                    type="text"
                    value={kararDataState.basariDurumu || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, basariDurumu: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Sağlık Durumu</label>
                  <input
                    type="text"
                    value={kararDataState.saglikDurumu || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, saglikDurumu: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Ekonomik Durum</label>
                  <input
                    type="text"
                    value={kararDataState.ekonomikDurum || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, ekonomikDurum: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Birlikte Oturma Durumu</label>
                  <input
                    type="text"
                    value={kararDataState.birlikteOturma || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, birlikteOturma: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Anne-Baba Sağ mı?</label>
                  <input
                    type="text"
                    value={kararDataState.anneBabaSag || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, anneBabaSag: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Anne-Baba Öz mü?</label>
                  <input
                    type="text"
                    value={kararDataState.anneBabaOz || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, anneBabaOz: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Ailesi Yanında mı Okuyor?</label>
                  <input
                    type="text"
                    value={kararDataState.ailesiYaninda || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, ailesiYaninda: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Yetiştiği Çevre</label>
                  <input
                    type="text"
                    value={kararDataState.yetistigiCevre || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, yetistigiCevre: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Adres</label>
                <textarea
                  value={kararDataState.adres || ""}
                  onChange={(e) => setKararDataState({ ...kararDataState, adres: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 resize-y min-h-[60px]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Önceki Cezalar ve Genel Durumu</label>
                <input
                  type="text"
                  value={kararDataState.oncekiCezalar || ""}
                  onChange={(e) => setKararDataState({ ...kararDataState, oncekiCezalar: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Olay Yeri ve Tarihi</label>
                  <input
                    type="text"
                    value={kararDataState.olayYeriTarihi || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, olayYeriTarihi: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Davranışın Çeşidi</label>
                  <input
                    type="text"
                    value={kararDataState.davranisCesidi || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, davranisCesidi: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Davranışın Nedeni</label>
                <textarea
                  value={kararDataState.davranisNedeni || ""}
                  onChange={(e) => setKararDataState({ ...kararDataState, davranisNedeni: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 resize-y min-h-[60px]"
                />
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-4">
                <h4 className="text-sm font-bold text-slate-700">Olayla İlgili İfadeler ve Deliller</h4>
                
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Öğrenci İfadesi Özeti</label>
                  <textarea
                    value={kararDataState.ifadeOzeti || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, ifadeOzeti: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 resize-y min-h-[60px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Tanıkların İfadesi Özeti</label>
                  <textarea
                    value={kararDataState.tanikOzeti || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, tanikOzeti: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 resize-y min-h-[60px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Diğer Deliller</label>
                  <textarea
                    value={kararDataState.digerDeliller || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, digerDeliller: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 resize-y min-h-[60px]"
                  />
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-4">
                <h4 className="text-sm font-bold text-slate-700">Hafifleten/Şiddetlendiren Nedenler</h4>
                
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Sınıf Arkadaşları Kanaati</label>
                  <input
                    type="text"
                    value={kararDataState.arkadasKanaati || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, arkadasKanaati: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Öğretmen Kanaati</label>
                  <input
                    type="text"
                    value={kararDataState.ogretmenKanaati || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, ogretmenKanaati: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-4">
                <h4 className="text-sm font-bold text-slate-700">21. Kurulun Kanaati</h4>
                
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Madde / Bendi (Örn: 1. fıkrası (a) bendi)</label>
                  <input
                    type="text"
                    value={kararDataState.kurulKanaatiMaddeBendi || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, kurulKanaatiMaddeBendi: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Davranış Karşılığı (Örn: İzinsiz okuldan ayrılmak)</label>
                  <input
                    type="text"
                    value={kararDataState.kurulKanaatiDavranis || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, kurulKanaatiDavranis: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Verilecek Ceza (Örn: Kınama)</label>
                  <input
                    type="text"
                    value={kararDataState.kurulKanaatiCeza || ""}
                    onChange={(e) => setKararDataState({ ...kararDataState, kurulKanaatiCeza: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-4">
                <h4 className="text-sm font-bold text-slate-700">22. Verilen Cezanın Çeşidi ve Dayandığı Yönetmelik Maddesi</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Madde 12 / (Bendi)</label>
                    <input
                      type="text"
                      value={kararDataState.cezaMaddeBendi || ""}
                      onChange={(e) => setKararDataState({ ...kararDataState, cezaMaddeBendi: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Fıkra Numarası</label>
                    <input
                      type="text"
                      value={kararDataState.cezaFikrasi || ""}
                      onChange={(e) => setKararDataState({ ...kararDataState, cezaFikrasi: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Kurul Kararı</label>
                <textarea
                  value={kararDataState.kurulKarari || ""}
                  onChange={(e) => setKararDataState({ ...kararDataState, kurulKarari: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 resize-y min-h-[60px]"
                />
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-4">
                <h4 className="text-sm font-bold text-slate-700">İmza Yetkilileri (Kurul Üyeleri)</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">1. Üye (Öğretmen)</label>
                    <input
                      type="text"
                      placeholder="Adı Soyadı"
                      value={kararDataState.uye1 || ""}
                      onChange={(e) => setKararDataState({ ...kararDataState, uye1: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Branşı / Unvanı</label>
                    <input
                      type="text"
                      placeholder="Öğretmeni (Örn: Matematik Öğretmeni)"
                      value={kararDataState.uye1Unvan || ""}
                      onChange={(e) => setKararDataState({ ...kararDataState, uye1Unvan: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">2. Üye (Öğretmen)</label>
                    <input
                      type="text"
                      placeholder="Adı Soyadı"
                      value={kararDataState.uye2 || ""}
                      onChange={(e) => setKararDataState({ ...kararDataState, uye2: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Branşı / Unvanı</label>
                    <input
                      type="text"
                      placeholder="Öğretmeni (Örn: Kimya Öğretmeni)"
                      value={kararDataState.uye2Unvan || ""}
                      onChange={(e) => setKararDataState({ ...kararDataState, uye2Unvan: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">3. Üye (Okul Aile Birliği Üyesi)</label>
                    <input
                      type="text"
                      placeholder="Adı Soyadı"
                      value={kararDataState.uye3 || ""}
                      onChange={(e) => setKararDataState({ ...kararDataState, uye3: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">4. Üye (Onur Kurulu İkinci Başkanı)</label>
                    <input
                      type="text"
                      placeholder="Adı Soyadı"
                      value={kararDataState.uye4 || ""}
                      onChange={(e) => setKararDataState({ ...kararDataState, uye4: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Okul Disiplin Kurulu Başkanı</label>
                    <input
                      type="text"
                      placeholder="Adı Soyadı"
                      value={kararDataState.baskan || ""}
                      onChange={(e) => setKararDataState({ ...kararDataState, baskan: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Okul Müdürü</label>
                    <input
                      type="text"
                      placeholder="Adı Soyadı"
                      value={kararDataState.mudur || ""}
                      onChange={(e) => setKararDataState({ ...kararDataState, mudur: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>
                </div>
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end bg-slate-50 shrink-0">
              <button
                type="button"
                onClick={handleSaveAndPrintKarar}
                className="px-5 py-2.5 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer bg-purple-600 hover:bg-purple-700 shadow-purple-600/10"
              >
                <Printer className="w-4 h-4" />
                <span>Karar Formunu Kaydet ve Yazdır</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Öğrenci İfadesi Modali */}
      {isIfadeModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] shadow-2xl border border-slate-100 flex flex-col relative animate-scaleUp overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shadow-inner">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-800 tracking-tight">Öğrenci İfade Tutanağı Formu</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">Öğrenci İfadesi Formu Oluştur</p>
                </div>
              </div>
              <button 
                onClick={() => setIsIfadeModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
              {selectedRecordForIfade && getRecordStudents(selectedRecordForIfade).length > 1 && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">İfadesi Alınacak Öğrenci</label>
                  <select
                    value={ifadeSelectedStudent}
                    onChange={(e) => setIfadeSelectedStudent(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  >
                    {getRecordStudents(selectedRecordForIfade).map(student => (
                      <option key={student.id} value={student.id}>
                        {student.name} ({student.classroom} - No: {student.number || student.id})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Olay Tarihi</label>
                  <input
                    type="date"
                    value={ifadeOlayTarihi}
                    onChange={(e) => setIfadeOlayTarihi(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">İfade Tarihi</label>
                  <input
                    type="date"
                    value={ifadeTarihi}
                    onChange={(e) => setIfadeTarihi(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">İfadenin Konusu</label>
                <input
                  type="text"
                  value={ifadeKonusu}
                  onChange={(e) => setIfadeKonusu(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  placeholder="İfadenin konusunu yazınız..."
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Öğrenci İfadesi (Opsiyonel)</label>
                <textarea
                  value={ifadeMetni}
                  onChange={(e) => setIfadeMetni(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 min-h-[120px] resize-none"
                  placeholder="Eğer ifade sistem üzerinden girilecekse buraya yazabilirsiniz. Boş bırakılırsa çıktı üzerinde el ile yazılması için boş çizgiler bırakılır..."
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
              <span className="text-xs text-slate-400 italic">Boş bırakılan alanlar çıktıda el ile doldurulmak üzere boş alan olarak ayrılır.</span>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsIfadeModalOpen(false)}
                  className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-600 font-bold rounded-xl transition-all border border-slate-200 text-xs cursor-pointer"
                >
                  İptal Et
                </button>
                <button
                  type="button"
                  onClick={handleSaveAndPrintIfade}
                  className="px-5 py-2.5 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/10"
                >
                  <Printer className="w-4 h-4" />
                  <span>Kaydet ve Yazdır</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Yazılı İfadeler Modali */}
      {isYaziliIfadeModalOpen && selectedRecordForYaziliIfade && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] shadow-2xl border border-slate-100 flex flex-col relative animate-scaleUp overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center shadow-inner">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-800 tracking-tight">Yazılı İfade Tutanağı Formu</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">Öğrenci, Şikayetçi ve Tanık İfade Formları</p>
                </div>
              </div>
              <button 
                onClick={() => setIsYaziliIfadeModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
              {/* İfade Türü & Tarih (Yanyana) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">İfade Türü</label>
                  <select
                    value={yaziliIfadeTuru}
                    onChange={(e) => setYaziliIfadeTuru(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  >
                    <option value="Öğrenci İfadesi">Öğrenci İfadesi</option>
                    {selectedRecordForYaziliIfade?.recordReason === "Şikayet" && (
                      <option value="Şikayetçi (Mağdur) Öğrenci İfadesi">Şikayetçi (Mağdur) Öğrenci İfadesi</option>
                    )}
                    <option value="Tanık İfadesi">Tanık İfadesi</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tarih</label>
                  <input
                    type="date"
                    value={yaziliIfadeTarih}
                    onChange={(e) => setYaziliIfadeTarih(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
              </div>

              {/* Öğrenci Seçimi */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">İfadesi Alınacak Kişi</label>
                {(() => {
                  let studentsList: any[] = [];
                  if (yaziliIfadeTuru === "Öğrenci İfadesi") {
                    studentsList = getRecordStudents(selectedRecordForYaziliIfade);
                  } else if (yaziliIfadeTuru === "Şikayetçi (Mağdur) Öğrenci İfadesi") {
                    studentsList = selectedRecordForYaziliIfade.complainantStudents || [];
                  } else if (yaziliIfadeTuru === "Tanık İfadesi") {
                    studentsList = selectedRecordForYaziliIfade.cagriData?.["witnesses"]?.witnesses || [];
                  }

                  if (studentsList.length === 0) {
                    return (
                      <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl font-medium">
                        {yaziliIfadeTuru === "Tanık İfadesi" 
                          ? "Çağrı yazısı adımından eklenen tanık öğrenci bulunamadı. Lütfen önce Çağrı Yazısı adımından tanık öğrencileri ekleyiniz." 
                          : "Bu olayda bu türde kayıtlı bir öğrenci bulunmamaktadır."}
                      </div>
                    );
                  }

                  return (
                    <select
                      value={yaziliIfadeSelectedStudent}
                      onChange={(e) => setYaziliIfadeSelectedStudent(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    >
                      {studentsList.map((student, idx) => {
                        const val = student.id || student.name;
                        return (
                          <option key={val || idx} value={val}>
                            {student.name} ({student.classroom || "Sınıf Belirtilmedi"} - No: {student.number || "No Belirtilmedi"})
                          </option>
                        );
                      })}
                    </select>
                  );
                })()}
              </div>

              {/* İfade Bilgileri Bölümü */}
              <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100 space-y-4">
                <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">İfade Bilgileri</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">İfade Tarihi</label>
                    <input
                      type="date"
                      value={yaziliIfadeTarihi}
                      onChange={(e) => setYaziliIfadeTarihi(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">İfade Saati</label>
                    <input
                      type="text"
                      placeholder="Örn: 10:30"
                      value={yaziliIfadeSaati}
                      onChange={(e) => setYaziliIfadeSaati(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Olay Tarihi (Fiilin İşlendiği Tarih)</label>
                    <input
                      type="date"
                      value={yaziliIfadeOlayTarihi}
                      onChange={(e) => setYaziliIfadeOlayTarihi(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Dilekçe / Şikayet Tarihi</label>
                    <input
                      type="date"
                      value={yaziliIfadeDilekceTarihi}
                      onChange={(e) => setYaziliIfadeDilekceTarihi(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">İfade Yeri</label>
                  <input
                    type="text"
                    placeholder="Örn: Disiplin Kurulu Odası"
                    value={yaziliIfadeYeri}
                    onChange={(e) => setYaziliIfadeYeri(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
              </div>

              {/* İfadenin Konusu */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">İfadenin Konusu</label>
                <input
                  type="text"
                  value={yaziliIfadeKonusu}
                  onChange={(e) => setYaziliIfadeKonusu(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  placeholder="İfadenin konusunu yazınız..."
                />
              </div>

              {/* İfade Metni */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">İfade Metni (Opsiyonel)</label>
                <textarea
                  value={yaziliIfadeMetni}
                  onChange={(e) => setYaziliIfadeMetni(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 min-h-[120px] resize-none"
                  placeholder="Eğer ifade sistem üzerinden girilecekse buraya yazabilirsiniz. Boş bırakılırsa çıktı üzerinde el ile yazılması için boş çizgiler bırakılır..."
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={handleSaveYaziliIfadeOnly}
                className="px-5 py-2.5 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer bg-slate-600 hover:bg-slate-700 shadow-slate-600/10"
              >
                <Save className="w-4 h-4" />
                <span>Kaydet</span>
              </button>
              <span className="text-[11px] text-slate-400 italic hidden sm:inline">Boş bırakılan alanlar çıktıda el ile doldurulmak üzere boş alan olarak ayrılır.</span>
              <button
                type="button"
                onClick={handleSaveAndPreviewYaziliIfade}
                className="px-5 py-2.5 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer bg-purple-600 hover:bg-purple-700 shadow-purple-600/10"
              >
                <FileText className="w-4 h-4" />
                <span>PDF Önizleme</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Çağrı Yazısı Modali */}
      {isCagriPusulasiModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] shadow-2xl border border-slate-100 flex flex-col relative animate-scaleUp overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shadow-inner">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-800 tracking-tight">Çağrı Yazısı</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">Çağrı Yazısı Oluştur</p>
                </div>
              </div>
              <button
                onClick={() => setIsCagriPusulasiModalOpen(false)}
                className="p-2 hover:bg-slate-200 rounded-xl transition-colors text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Çağrı Türü</label>
                  <select
                    value={cagriType}
                    onChange={(e) => setCagriType(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                  >
                    <option value="Öğrenci Çağrı Yazısı">Öğrenci Çağrı Yazısı</option>
                    <option value="Tanık Çağrı Yazısı">Tanık Çağrı Yazısı</option>
                    {selectedRecordForCagri?.recordReason === "Şikayet" && (
                      <option value="Şikayetçi (Mağdur) Çağrı Yazısı">Şikayetçi (Mağdur) Çağrı Yazısı</option>
                    )}
                    <option value="Veli Çağrı Yazısı">Veli Çağrı Yazısı</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Düzenlenme Tarihi</label>
                  <input
                    type="date"
                    value={cagriDate}
                    onChange={(e) => setCagriDate(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                  />
                </div>
              </div>

              <div className="bg-amber-50/50 border border-amber-100 rounded-2xl p-4 space-y-4">
                <h4 className="text-xs font-black text-amber-800 uppercase tracking-wider border-b border-amber-200/50 pb-2">Toplantı Bilgileri</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Toplantı Tarihi</label>
                    <input
                      type="date"
                      value={cagriMeetingDate}
                      onChange={(e) => setCagriMeetingDate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Toplantı Saati</label>
                    <input
                      type="time"
                      value={cagriMeetingTime}
                      onChange={(e) => setCagriMeetingTime(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Toplantı Yeri</label>
                    <input
                      type="text"
                      placeholder="Örn: Müdür Odası"
                      value={cagriMeetingPlace}
                      onChange={(e) => setCagriMeetingPlace(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                    />
                  </div>
                </div>
              </div>

              {cagriType === "Tanık Çağrı Yazısı" ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tanık Öğrenci Ekle</label>
                    <div className="flex bg-slate-100 p-1 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setCagriWitnessSearchMode("search")}
                        className={`px-3 py-1 text-[10px] font-bold rounded-md transition-colors ${cagriWitnessSearchMode === "search" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"} cursor-pointer`}
                      >
                        Arama
                      </button>
                      <button
                        type="button"
                        onClick={() => setCagriWitnessSearchMode("manual")}
                        className={`px-3 py-1 text-[10px] font-bold rounded-md transition-colors ${cagriWitnessSearchMode === "manual" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"} cursor-pointer`}
                      >
                        El İle Yaz
                      </button>
                    </div>
                  </div>

                  {cagriWitnessSearchMode === "search" ? (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-left items-end">
                      <div className="md:col-span-9 relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Search className="h-4 w-4 text-slate-400" />
                        </div>
                        <input
                          type="text"
                          placeholder="İsim veya okul numarası yazın..."
                          value={cagriWitnessSearchTerm}
                          onFocus={() => setCagriShowWitnessSuggestions(true)}
                          onBlur={() => setTimeout(() => setCagriShowWitnessSuggestions(false), 200)}
                          onChange={(e) => {
                            setCagriWitnessSearchTerm(e.target.value);
                            setCagriShowWitnessSuggestions(true);
                            if (cagriSelectedWitnessForAdd) {
                              setCagriSelectedWitnessForAdd(null);
                            }
                          }}
                          className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 text-slate-700 font-medium"
                        />
                        {cagriShowWitnessSuggestions && filteredWitnessesForSearch.length > 0 && (
                          <div className="absolute z-20 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-52 overflow-y-auto divide-y divide-slate-100">
                            {filteredWitnessesForSearch.map((student, idx) => {
                              const studentNo = student.number || student.id || "";
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    setCagriSelectedWitnessForAdd(student);
                                    setCagriWitnessSearchTerm(`${student.name} (${student.classroom || "Sınıfsız"} - No: ${studentNo})`);
                                    setCagriShowWitnessSuggestions(false);
                                  }}
                                  className="w-full text-left px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-800 transition-colors flex items-center justify-between cursor-pointer"
                                >
                                  <span>{student.name}</span>
                                  <span className="text-[10px] text-slate-400 font-bold bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200/50">
                                    {student.classroom || "Sınıfsız"} • No: {studentNo}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                      <div className="md:col-span-3">
                        <button
                          type="button"
                          onClick={() => {
                            if (!cagriSelectedWitnessForAdd) {
                              alert("Lütfen arama listesinden bir öğrenci seçin.");
                              return;
                            }
                            const alreadyExists = cagriWitnesses.some(s => s.id === cagriSelectedWitnessForAdd.id);
                            if (alreadyExists) {
                              alert("Bu öğrenci zaten listeye eklenmiş.");
                              return;
                            }
                            const studentNo = cagriSelectedWitnessForAdd.number || cagriSelectedWitnessForAdd.id || "Belirtilmedi";
                            setCagriWitnesses([
                              ...cagriWitnesses,
                              {
                                id: cagriSelectedWitnessForAdd.id,
                                name: cagriSelectedWitnessForAdd.name,
                                classroom: cagriSelectedWitnessForAdd.classroom || "Belirtilmedi",
                                number: studentNo,
                              }
                            ]);
                            setCagriWitnessSearchTerm("");
                            setCagriSelectedWitnessForAdd(null);
                          }}
                          className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold rounded-xl transition-colors text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-amber-600/15"
                        >
                          <Plus className="w-4 h-4" />
                          Listeye Ekle
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-left">
                      <div className="md:col-span-4 relative text-left">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 text-left">Öğrenci Adı Soyadı</label>
                        <input
                          type="text"
                          placeholder="Örn: Ahmet Yılmaz"
                          value={cagriManualWitnessName}
                          onChange={(e) => setCagriManualWitnessName(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 text-slate-700 font-medium"
                        />
                      </div>
                      <div className="md:col-span-3 relative text-left">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 text-left">Sınıfı</label>
                        <input
                          type="text"
                          placeholder="Örn: 10-A"
                          value={cagriManualWitnessClass}
                          onChange={(e) => setCagriManualWitnessClass(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 text-slate-700 font-medium font-bold"
                        />
                      </div>
                      <div className="md:col-span-3 relative text-left">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 text-left">Okul No</label>
                        <input
                          type="text"
                          placeholder="Örn: 1453"
                          value={cagriManualWitnessNumber}
                          onChange={(e) => setCagriManualWitnessNumber(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 text-slate-700 font-medium font-mono"
                        />
                      </div>
                      <div className="md:col-span-2 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            if (!cagriManualWitnessName.trim()) {
                              alert("Lütfen öğrenci adı ve soyadı girin.");
                              return;
                            }
                            const manualId = `manual-${Date.now()}`;
                            const alreadyExists = cagriWitnesses.some(s => s.name.toLocaleLowerCase("tr-TR") === cagriManualWitnessName.trim().toLocaleLowerCase("tr-TR") && s.number === (cagriManualWitnessNumber.trim() || "Belirtilmedi"));
                            if (alreadyExists) {
                              alert("Bu öğrenci zaten listeye eklenmiş.");
                              return;
                            }
                            setCagriWitnesses([
                              ...cagriWitnesses,
                              {
                                id: manualId,
                                name: cagriManualWitnessName.trim(),
                                classroom: cagriManualWitnessClass.trim() || "Belirtilmedi",
                                number: cagriManualWitnessNumber.trim() || "Belirtilmedi",
                              }
                            ]);
                            setCagriManualWitnessName("");
                            setCagriManualWitnessClass("");
                            setCagriManualWitnessNumber("");
                          }}
                          className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold rounded-xl transition-colors text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-amber-600/15"
                        >
                          <Plus className="w-4 h-4" />
                          Listeye Ekle
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white text-left mt-4">
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                      <span className="text-xs font-black text-slate-700 uppercase tracking-wider">Tanık Listesi ({cagriWitnesses.length})</span>
                      {cagriWitnesses.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setCagriWitnesses([])}
                          className="text-[10px] font-bold text-red-600 hover:text-red-800 hover:underline cursor-pointer"
                        >
                          Tümünü Temizle
                        </button>
                      )}
                    </div>
                    {cagriWitnesses.length === 0 ? (
                      <div className="py-6 px-4 text-center">
                        <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center mx-auto mb-2 text-slate-300">
                          <Users className="w-5 h-5" />
                        </div>
                        <p className="text-xs font-medium text-slate-500">Henüz tanık öğrenci eklenmemiş.</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50/50">
                              <th className="px-4 py-2 text-[10px] font-black text-slate-500 uppercase tracking-wider border-b border-slate-200 text-center w-24">Sınıf</th>
                              <th className="px-4 py-2 text-[10px] font-black text-slate-500 uppercase tracking-wider border-b border-slate-200 text-center w-24">Okul No</th>
                              <th className="px-4 py-2 text-[10px] font-black text-slate-500 uppercase tracking-wider border-b border-slate-200">Adı Soyadı</th>
                              <th className="px-4 py-2 border-b border-slate-200 w-12"></th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs">
                            {cagriWitnesses.map((student, idx) => (
                              <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-4 py-3 text-center font-bold text-slate-800">{student.classroom}</td>
                                <td className="px-4 py-3 text-center font-mono text-slate-500 font-bold">{student.number}</td>
                                <td className="px-4 py-3 font-extrabold text-slate-900">{student.name}</td>
                                <td className="px-4 py-3 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setCagriWitnesses(cagriWitnesses.filter((s, i) => i !== idx))}
                                    className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              ) : cagriType === "Şikayetçi (Mağdur) Çağrı Yazısı" ? (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Şikayetçi (Mağdur) Öğrenci Listesi</label>
                  <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white text-left">
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                      <span className="text-xs font-black text-slate-700 uppercase tracking-wider">Şikayetçi Listesi ({selectedRecordForCagri?.complainantStudents?.length || 0})</span>
                    </div>
                    {(!selectedRecordForCagri?.complainantStudents || selectedRecordForCagri.complainantStudents.length === 0) ? (
                      <div className="py-6 px-4 text-center">
                        <p className="text-xs font-medium text-slate-500">Bu olayda kayıtlı şikayetçi öğrenci bulunmuyor.</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50/50">
                              <th className="px-4 py-2 text-[10px] font-black text-slate-500 uppercase tracking-wider border-b border-slate-200 text-center w-24">Sınıf</th>
                              <th className="px-4 py-2 text-[10px] font-black text-slate-500 uppercase tracking-wider border-b border-slate-200 text-center w-24">Okul No</th>
                              <th className="px-4 py-2 text-[10px] font-black text-slate-500 uppercase tracking-wider border-b border-slate-200">Adı Soyadı</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs">
                            {selectedRecordForCagri.complainantStudents.map((student) => (
                              <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-4 py-3 text-center font-bold text-slate-800">{student.classroom}</td>
                                <td className="px-4 py-3 text-center font-mono text-slate-500 font-bold">{student.number}</td>
                                <td className="px-4 py-3 font-extrabold text-slate-900">{student.name}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                selectedRecordForCagri && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Öğrenci Seçimi</label>
                    <select
                      value={cagriSelectedStudent}
                      onChange={(e) => setCagriSelectedStudent(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                    >
                      <option value="">Seçiniz (Boş bırakmak için)</option>
                      {selectedRecordForCagri.studentsList?.map((s) => (
                        <option key={s.id} value={s.id}>{s.name} ({s.classroom})</option>
                      ))}
                      {!selectedRecordForCagri.studentsList && (
                        <option value={selectedRecordForCagri.studentId}>{selectedRecordForCagri.studentName} ({selectedRecordForCagri.studentClassroom})</option>
                      )}
                    </select>
                  </div>
                )
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between bg-slate-50 shrink-0 rounded-b-3xl">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={handleSaveCagriPusulasi}
                  className="px-5 py-2.5 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer bg-amber-600 hover:bg-amber-700 shadow-amber-600/10"
                >
                  <Save className="w-4 h-4" />
                  <span>Kaydet</span>
                </button>
                <span className="text-xs text-slate-400 italic hidden sm:block">Boş bırakılan alanlar çıktıda el ile doldurulmak üzere boş alan olarak ayrılır.</span>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleWhatsAppPreview}
                  className="px-5 py-2.5 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer bg-blue-600 hover:bg-blue-700 shadow-blue-600/10"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Mesaj Gönder</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveAndPreviewCagriPusulasi}
                  className="px-5 py-2.5 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/10"
                >
                  <FileText className="w-4 h-4" />
                  <span>PDF Önizleme</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tebliğler Modali */}
      {isTebligModalOpen && selectedRecordForTeblig && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] shadow-2xl border border-slate-100 flex flex-col relative animate-scaleUp overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-inner">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-800 tracking-tight">Tebliğ Tebellüğ Formu</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">Tebliğ Tebellüğ Belgesi Düzenle ve Yazdır</p>
                </div>
              </div>
              <button 
                onClick={() => setIsTebligModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tebliğ Belgesi Türü</label>
                  <select
                    value={tebligType}
                    onChange={(e) => setTebligType(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  >
                    <option value="Öğrenci Tebliğ Belgesi">Öğrenci Tebliğ Belgesi</option>
                    <option value="Veli Tebliğ Belgesi">Veli Tebliğ Belgesi</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tebliğ Tarihi</label>
                  <input
                    type="date"
                    value={tebligDate}
                    onChange={(e) => setTebligDate(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tebliğ Edilecek Kişi</label>
                <select
                  value={tebligSelectedStudent}
                  onChange={(e) => setTebligSelectedStudent(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                >
                  {getRecordStudents(selectedRecordForTeblig).map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.classroom} - No: {s.number})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tebliğ Konusu</label>
                <input
                  type="text"
                  value={tebligSubject}
                  onChange={(e) => setTebligSubject(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tebliğ Metni</label>
                <textarea
                  value={tebligText}
                  onChange={(e) => setTebligText(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 resize-y"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tebliğ Eden (Adı Soyadı)</label>
                  <input
                    type="text"
                    value={tebligSender}
                    onChange={(e) => setTebligSender(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tebliğ Eden Ünvanı</label>
                  <input
                    type="text"
                    value={tebligSenderTitle}
                    onChange={(e) => setTebligSenderTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Tebellüğ Eden (Teslim Alan Kişi)</label>
                <input
                  type="text"
                  value={tebligReceiver}
                  onChange={(e) => setTebligReceiver(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end bg-slate-50 shrink-0 gap-3">
              <button
                type="button"
                onClick={() => setIsTebligModalOpen(false)}
                className="px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-extrabold rounded-xl transition-all text-xs cursor-pointer"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={handleSaveAndPrintTeblig}
                className="px-5 py-2.5 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/10"
              >
                <Printer className="w-4 h-4" />
                <span>Kaydet ve Yazdır</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Önizleme Modali */}
      {isWhatsAppPreviewOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-100 flex flex-col relative animate-scaleUp overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-[#25D366]/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#25D366] text-white flex items-center justify-center shadow-inner">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-800 tracking-tight">WhatsApp Davetiye Önizlemesi</h3>
                  <p className="text-xs text-[#25D366] font-bold mt-0.5">Mesaj içeriğini düzenleyip gönderebilirsiniz</p>
                </div>
              </div>
              <button
                onClick={() => setIsWhatsAppPreviewOpen(false)}
                className="p-2 hover:bg-[#25D366]/20 rounded-xl transition-colors text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              <label className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2 block">Mesaj İçeriği</label>
              <textarea
                value={whatsAppMessageText}
                onChange={(e) => setWhatsAppMessageText(e.target.value)}
                className="w-full h-64 p-4 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#25D366]/50 resize-none font-sans"
              />
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsWhatsAppPreviewOpen(false)}
                className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-600 font-bold rounded-xl transition-all border border-slate-200 text-xs cursor-pointer"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={() => {
                  const a = document.createElement('a');
                  a.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(whatsAppMessageText)}`;
                  a.target = '_blank';
                  a.rel = 'noopener noreferrer';
                  document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
                  setIsWhatsAppPreviewOpen(false);
                }}
                className="px-5 py-2.5 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer bg-[#25D366] hover:bg-[#20b858] shadow-[#25D366]/10"
              >
                <MessageSquare className="w-4 h-4" />
                <span>WhatsApp'ta Gönder</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Çağrı Yazısı Önizleme Modali */}
      {cagriPrintPreviewContent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-fadeIn font-sans">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] shadow-2xl border border-slate-100 flex flex-col relative animate-scaleUp overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-inner">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-800 tracking-tight">Yazdır - Ön İzleme</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">Çağrı yazısını yazdırabilirsiniz</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const element = document.getElementById("cagri-preview-container");
                    if (element) {
                      let stdName = "";
                      if (selectedRecordForCagri) {
                        const std = selectedRecordForCagri.studentsList?.find(s => s.id === cagriSelectedStudent);
                        if (std) {
                          stdName = std.name;
                        } else {
                          stdName = selectedRecordForCagri.studentName || "";
                        }
                      }
                      const filename = `Cagri_Yazisi_${(stdName || cagriType).replace(/\s+/g, "_")}.pdf`;
                      const opt = {
                        margin: 10,
                        filename,
                        image: { type: 'jpeg' as const, quality: 0.98 },
                        html2canvas: { scale: 2 },
                        jsPDF: { unit: 'mm', format: 'a5', orientation: 'portrait' as const }
                      };
                      html2pdf().set(opt).from(element).save();
                    }
                  }}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer shadow-blue-600/10"
                >
                  <FileText className="w-4 h-4" />
                  <span>PDF İndir</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleActualCagriPrint();
                    setCagriPrintPreviewContent(null);
                  }}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer shadow-emerald-600/10"
                >
                  <Printer className="w-4 h-4" />
                  <span>PDF Yazdır</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCagriPrintPreviewContent(null);
                  }}
                  className="p-2 hover:bg-slate-200 rounded-xl transition-colors text-slate-400 hover:text-slate-600 cursor-pointer ml-2 relative z-50"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 bg-slate-100">
              <div id="cagri-preview-container" className="bg-white mx-auto" dangerouslySetInnerHTML={{ __html: cagriPrintPreviewContent }} />
            </div>
          </div>
        </div>
      )}

      {/* Yazılı İfade Önizleme Modali */}
      {yaziliIfadePrintPreviewContent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-fadeIn font-sans">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] shadow-2xl border border-slate-100 flex flex-col relative animate-scaleUp overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center shadow-inner">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-800 tracking-tight">Yazılı İfade Tutanağı - Ön İzleme</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">Öğrenci ifade tutanağını yazdırabilirsiniz</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const element = document.getElementById("yazili-ifade-preview-container");
                    if (element) {
                      const opt = {
                        margin: 10,
                        filename: `Yazili_Ifade_Tutanagi_${yaziliIfadeSelectedStudent || "Ogrenci"}.pdf`,
                        image: { type: 'jpeg' as const, quality: 0.98 },
                        html2canvas: { scale: 2 },
                        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const }
                      };
                      html2pdf().set(opt).from(element).save();
                    }
                  }}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer shadow-blue-600/10"
                >
                  <FileText className="w-4 h-4" />
                  <span>PDF İndir</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleActualYaziliIfadePrint();
                    setYaziliIfadePrintPreviewContent(null);
                  }}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer shadow-emerald-600/10"
                >
                  <Printer className="w-4 h-4" />
                  <span>PDF Yazdır</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setYaziliIfadePrintPreviewContent(null);
                  }}
                  className="p-2 hover:bg-slate-200 rounded-xl transition-colors text-slate-400 hover:text-slate-600 cursor-pointer ml-2 relative z-50"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 bg-slate-100">
              <div id="yazili-ifade-preview-container" className="bg-white mx-auto" dangerouslySetInnerHTML={{ __html: yaziliIfadePrintPreviewContent }} />
            </div>
          </div>
        </div>
      )}

      {/* Yazılı Uyarı Mektubu Önizleme Modali */}
      {warningLetterPrintPreviewContent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-fadeIn font-sans">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] shadow-2xl border border-slate-100 flex flex-col relative animate-scaleUp overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shadow-inner">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-800 tracking-tight">Yazılı Uyarı Mektubu - Ön İzleme</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">Öğrenci uyarı mektubunu yazdırabilir veya indirebilirsiniz</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const element = document.getElementById("warning-letter-preview-container");
                    if (element && selectedWarningForLetter) {
                      const students = getRecordStudents(selectedWarningForLetter);
                      const filename = students.length === 1 
                        ? `Uyari_Mektubu_${students[0].name.replace(/\s+/g, "_")}.pdf`
                        : `Uyari_Mektubu_Toplu_${students.length}_Ogrenci.pdf`;
                      const opt = {
                        margin: 10,
                        filename,
                        image: { type: 'jpeg' as const, quality: 0.98 },
                        html2canvas: { scale: 2 },
                        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const }
                      };
                      html2pdf().set(opt).from(element).save();
                      if (!selectedWarningForLetter.letterSent) {
                        toggleLetterSent(selectedWarningForLetter.id);
                      }
                    }
                  }}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer shadow-blue-600/10"
                >
                  <FileText className="w-4 h-4" />
                  <span>PDF İndir</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (selectedWarningForLetter) {
                      printLetter(selectedWarningForLetter);
                      if (!selectedWarningForLetter.letterSent) {
                        toggleLetterSent(selectedWarningForLetter.id);
                      }
                      setWarningLetterPrintPreviewContent(null);
                      setSelectedWarningForLetter(null);
                    }
                  }}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer shadow-emerald-600/10"
                >
                  <Printer className="w-4 h-4" />
                  <span>PDF Yazdır</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setWarningLetterPrintPreviewContent(null);
                    setSelectedWarningForLetter(null);
                  }}
                  className="p-2 hover:bg-slate-200 rounded-xl transition-colors text-slate-400 hover:text-slate-600 cursor-pointer ml-2 relative z-50"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 bg-slate-100">
              <div id="warning-letter-preview-container" className="bg-white mx-auto" dangerouslySetInnerHTML={{ __html: warningLetterPrintPreviewContent }} />
            </div>
          </div>
        </div>
      )}

      {/* Toplantı Bilgileri Modali */}
      {isToplantiBilgileriModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-100 flex flex-col relative animate-scaleUp overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-blue-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-inner">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-800 tracking-tight">Toplantı Bilgileri</h3>
                  <p className="text-xs text-blue-600 font-bold mt-0.5">Toplantı detaylarını görüntüleyin</p>
                </div>
              </div>
              <button
                onClick={() => setIsToplantiBilgileriModalOpen(false)}
                className="p-2 hover:bg-blue-100 rounded-xl transition-colors text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2 block">Olumsuz Davranışın Sahibi Öğrenci</label>
                <input
                  type="text"
                  value={toplantiBilgileriStudent}
                  readOnly
                  className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2 block">Kimle Görüşülecek</label>
                <input
                  type="text"
                  value={toplantiBilgileriMeetingWith}
                  onChange={(e) => setToplantiBilgileriMeetingWith(e.target.value)}
                  placeholder="Örn: Veli, Sınıf Öğretmeni..."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2 block">Toplantı Tarihi</label>
                  <input
                    type="date"
                    value={toplantiBilgileriDate}
                    onChange={(e) => setToplantiBilgileriDate(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2 block">Toplantı Saati</label>
                  <input
                    type="time"
                    value={toplantiBilgileriTime}
                    onChange={(e) => setToplantiBilgileriTime(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                  />
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end shrink-0">
              <button
                type="button"
                onClick={() => setIsToplantiBilgileriModalOpen(false)}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl transition-all shadow-md text-xs cursor-pointer shadow-blue-600/10"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tutanak Oluşturma Modali */}
      {isTutanakModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fadeIn font-sans">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl border border-slate-100 flex flex-col relative animate-scaleUp">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <h3 className="text-base font-black text-slate-800 tracking-tight">Davranış Tespit Tutanağı</h3>
                  <p className="text-[11px] text-slate-500 font-medium">Hızlı ve düzenli bir şekilde resmi evrak formatında tutanak hazırlayın</p>
                </div>
              </div>
              <button
                onClick={() => setIsTutanakModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-left">
              {/* Tarih ve Öğretmen Belirleme Satırı */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                {/* Sol Sütun: Tarih Seçimi */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-150 space-y-3 text-left">
                  <div className="flex items-center gap-2 text-slate-700 font-bold text-xs uppercase tracking-wider">
                    <Calendar className="w-4 h-4 text-emerald-600" />
                    Tarih Belirleme
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 text-left">Tutanak Tarihi</label>
                    <input
                      type="date"
                      value={tutanakDate}
                      onChange={(e) => setTutanakDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 font-bold text-slate-700"
                    />
                  </div>
                </div>

                {/* Sağ Sütun: Nöbetçi Öğretmen Ekleme */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-150 space-y-3 relative text-left">
                  <div className="flex items-center gap-2 text-slate-700 font-bold text-xs uppercase tracking-wider">
                    <UserPlus className="w-4 h-4 text-emerald-600" />
                    İmzalayacak Nöbetçi Öğretmenler
                  </div>
                  
                  <div className="flex gap-2 relative">
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        placeholder="Öğretmen ismi yazın veya seçin..."
                        value={newTeacherInput}
                        onFocus={() => setShowTeacherSuggestions(true)}
                        onBlur={() => setTimeout(() => setShowTeacherSuggestions(false), 200)}
                        onChange={(e) => {
                          setNewTeacherInput(e.target.value);
                          setShowTeacherSuggestions(true);
                        }}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 text-slate-700 font-medium"
                      />
                      
                      {/* Suggestions Dropdown */}
                      {showTeacherSuggestions && filteredTeachersForSearch.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-40 overflow-y-auto overflow-hidden divide-y divide-slate-100">
                          {filteredTeachersForSearch.map((teacher, index) => (
                            <button
                              key={index}
                              type="button"
                              onClick={() => {
                                if (teacher.name && !tutanakTeachers.includes(teacher.name)) {
                                  setTutanakTeachers([...tutanakTeachers, teacher.name]);
                                }
                                setNewTeacherInput("");
                              }}
                              className="w-full text-left px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors cursor-pointer"
                            >
                              {teacher.name} {teacher.branch ? `(${teacher.branch})` : ""}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (newTeacherInput.trim() !== "" && !tutanakTeachers.includes(newTeacherInput.trim())) {
                          setTutanakTeachers([...tutanakTeachers, newTeacherInput.trim()]);
                          setNewTeacherInput("");
                        }
                      }}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-colors text-xs flex items-center justify-center cursor-pointer shadow-sm shadow-emerald-600/10"
                    >
                      Ekle
                    </button>
                  </div>

                  {/* Added Teachers Badges */}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {tutanakTeachers.length === 0 ? (
                      <p className="text-[10px] text-slate-400 italic">Henüz nöbetçi öğretmen eklenmedi. (En az bir adet eklenmesi önerilir)</p>
                    ) : (
                      tutanakTeachers.map((teacher, idx) => (
                        <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 border border-emerald-100 rounded-lg text-[10px] font-bold text-emerald-800">
                          {teacher}
                          <button
                            type="button"
                            onClick={() => setTutanakTeachers(tutanakTeachers.filter((t) => t !== teacher))}
                            className="text-emerald-500 hover:text-emerald-800 p-0.5 rounded-full hover:bg-emerald-100/50 transition-colors"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Öğrenci Ekleme Bölümü */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-150 space-y-4 text-left">
                {/* Ekleme Modu Başlığı ve Seçici */}
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-2 text-slate-700 font-bold text-xs uppercase tracking-wider">
                    <Users className="w-4 h-4 text-emerald-600" />
                    Öğrenci Belirleme
                  </div>
                  <div className="flex items-center gap-1 bg-slate-200/60 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setIsManualStudent(false);
                        setSelectedStudentForTutanak(null);
                        setStudentSearchTerm("");
                      }}
                      className={`px-3 py-1.5 text-[10px] font-black rounded-lg transition-all cursor-pointer ${
                        !isManualStudent
                          ? "bg-white text-emerald-700 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Öğrenci Ara
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsManualStudent(true);
                        setSelectedStudentForTutanak(null);
                        setStudentSearchTerm("");
                      }}
                      className={`px-3 py-1.5 text-[10px] font-black rounded-lg transition-all cursor-pointer ${
                        isManualStudent
                          ? "bg-white text-emerald-700 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      El İle (Manuel) Gir
                    </button>
                  </div>
                </div>

                {!isManualStudent ? (
                  /* MOD 1: Öğrenci Arayarak Ekleme */
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-left">
                    {/* Öğrenci Arama Inputu */}
                    <div className="md:col-span-9 relative text-left">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 text-left">Öğrenci Arayın (İsim veya Okul No)</label>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-450" />
                        <input
                          type="text"
                          placeholder="İsim veya okul numarası yazın..."
                          value={studentSearchTerm}
                          onFocus={() => setShowStudentSuggestions(true)}
                          onBlur={() => setTimeout(() => setShowStudentSuggestions(false), 200)}
                          onChange={(e) => {
                            setStudentSearchTerm(e.target.value);
                            setShowStudentSuggestions(true);
                            if (selectedStudentForTutanak) {
                              setSelectedStudentForTutanak(null);
                            }
                          }}
                          className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 text-slate-700 font-medium"
                        />
                      </div>

                      {/* Student Autocomplete Dropdown */}
                      {showStudentSuggestions && filteredStudentsForSearch.length > 0 && (
                        <div className="absolute z-20 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-52 overflow-y-auto divide-y divide-slate-100">
                          {filteredStudentsForSearch.map((student, idx) => {
                            const studentNo = student.number || student.id || "";
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  setSelectedStudentForTutanak(student);
                                  setStudentSearchTerm(`${student.name} (${student.classroom || "Sınıfsız"} - No: ${studentNo})`);
                                  setShowStudentSuggestions(false);
                                }}
                                className="w-full text-left px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors flex items-center justify-between cursor-pointer"
                              >
                                <span>{student.name}</span>
                                <span className="text-[10px] text-slate-400 font-bold bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200/50">
                                  {student.classroom || "Sınıfsız"} • No: {studentNo}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Ekle Butonu */}
                    <div className="md:col-span-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (!selectedStudentForTutanak) {
                            alert("Lütfen arama listesinden bir öğrenci seçin.");
                            return;
                          }
                          
                          const alreadyExists = tutanakStudents.some(s => s.id === selectedStudentForTutanak.id);
                          if (alreadyExists) {
                            alert("Bu öğrenci zaten tutanak listesine eklenmiş.");
                            return;
                          }

                          const studentNo = selectedStudentForTutanak.number || selectedStudentForTutanak.id || "Belirtilmedi";

                          setTutanakStudents([
                            ...tutanakStudents,
                            {
                              id: selectedStudentForTutanak.id,
                              name: selectedStudentForTutanak.name,
                              classroom: selectedStudentForTutanak.classroom || "Belirtilmedi",
                              number: studentNo,
                            }
                          ]);

                          // Clear student inputs
                          setStudentSearchTerm("");
                          setSelectedStudentForTutanak(null);
                        }}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl transition-colors text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-emerald-600/15"
                      >
                        <Plus className="w-4 h-4" />
                        Listeye Ekle
                      </button>
                    </div>
                  </div>
                ) : (
                  /* MOD 2: El ile Manuel Giriş */
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-left">
                    {/* Manuel Öğrenci Adı Soyadı */}
                    <div className="md:col-span-4 relative text-left">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 text-left">Öğrenci Adı Soyadı</label>
                      <input
                        type="text"
                        placeholder="Örn: Ahmet Yılmaz"
                        value={manualStudentName}
                        onChange={(e) => setManualStudentName(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 text-slate-700 font-medium"
                      />
                    </div>

                    {/* Sınıfı */}
                    <div className="md:col-span-3 relative text-left">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 text-left">Sınıfı</label>
                      <input
                        type="text"
                        placeholder="Örn: 10-A"
                        value={manualStudentClassroom}
                        onChange={(e) => setManualStudentClassroom(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 text-slate-700 font-medium font-bold"
                      />
                    </div>

                    {/* Okul Numarası */}
                    <div className="md:col-span-3 relative text-left">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 text-left">Okul Numarası</label>
                      <input
                        type="text"
                        placeholder="Örn: 482"
                        value={manualStudentNumber}
                        onChange={(e) => setManualStudentNumber(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 text-slate-700 font-mono font-bold"
                      />
                    </div>

                    {/* Manuel Ekle Butonu */}
                    <div className="md:col-span-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (manualStudentName.trim() === "") {
                            alert("Lütfen öğrenci adı soyadını girin.");
                            return;
                          }

                          const manualId = `manual-${Date.now()}`;
                          const alreadyExists = tutanakStudents.some(s => s.name.toLocaleLowerCase("tr-TR") === manualStudentName.trim().toLocaleLowerCase("tr-TR") && s.number === (manualStudentNumber.trim() || "Belirtilmedi"));
                          if (alreadyExists) {
                            alert("Bu öğrenci zaten tutanak listesine eklenmiş.");
                            return;
                          }

                          setTutanakStudents([
                            ...tutanakStudents,
                            {
                              id: manualId,
                              name: manualStudentName.trim(),
                              classroom: manualStudentClassroom.trim() || "Belirtilmedi",
                              number: manualStudentNumber.trim() || "Belirtilmedi",
                            }
                          ]);

                          // Clear manual inputs
                          setManualStudentName("");
                          setManualStudentClassroom("");
                          setManualStudentNumber("");
                        }}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl transition-colors text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-emerald-600/15"
                      >
                        <Plus className="w-4 h-4" />
                        Listeye Ekle
                      </button>
                    </div>
                  </div>
                )}

                {/* Seçilen Öğrenci Detay Kartı (Sadece Arama Modunda Varsa) */}
                {!isManualStudent && selectedStudentForTutanak && (
                  <div className="p-3 bg-white border border-emerald-100 rounded-xl flex items-center justify-between text-xs animate-fadeIn">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-emerald-100 text-emerald-800 rounded-md flex items-center justify-center font-bold text-[10px]">
                        {selectedStudentForTutanak.name.charAt(0)}
                      </div>
                      <span className="font-extrabold text-slate-800">{selectedStudentForTutanak.name}</span>
                      <span className="text-slate-300">|</span>
                      <span className="text-slate-500 font-semibold">{selectedStudentForTutanak.classroom || "Sınıfsız"} - No: {selectedStudentForTutanak.number || selectedStudentForTutanak.id}</span>
                    </div>
                    <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">Öğrenci Seçildi</span>
                  </div>
                )}
              </div>

              {/* Eklenen Öğrenciler Listesi Tablosu */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white text-left">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-black text-slate-700 uppercase tracking-wider">Tutanaktaki Öğrenci Listesi ({tutanakStudents.length})</span>
                  {tutanakStudents.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTutanakStudents([])}
                      className="text-[10px] font-bold text-red-600 hover:text-red-800 hover:underline cursor-pointer"
                    >
                      Tümünü Temizle
                    </button>
                  )}
                </div>

                {tutanakStudents.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 text-xs font-medium space-y-1">
                    <p>Tutanağa henüz hiç öğrenci eklenmedi.</p>
                    <p className="text-[10px] text-slate-400">Yukarıdaki arama alanını kullanarak öğrencileri arayıp listeye ekleyebilirsiniz.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left text-slate-600">
                      <thead className="bg-slate-50/50 text-[10px] font-bold uppercase text-slate-400 border-b border-slate-100">
                        <tr>
                          <th className="px-4 py-3 text-center w-16">Sınıf</th>
                          <th className="px-4 py-3 text-center w-24">No</th>
                          <th className="px-4 py-3 font-bold text-slate-700">Öğrenci Adı Soyadı</th>
                          <th className="px-4 py-3 text-center w-16">İşlem</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {tutanakStudents.map((student, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-4 py-3 text-center font-bold text-slate-800">{student.classroom}</td>
                            <td className="px-4 py-3 text-center font-mono text-slate-500 font-bold">{student.number}</td>
                            <td className="px-4 py-3 font-extrabold text-slate-900">{student.name}</td>
                            <td className="px-4 py-3 text-center">
                              <button
                                type="button"
                                onClick={() => setTutanakStudents(tutanakStudents.filter((s, i) => i !== idx))}
                                className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                title="Öğrenciyi Tutanaktan Çıkar"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsTutanakModalOpen(false)}
                className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-600 font-bold rounded-xl transition-all border border-slate-200 text-xs cursor-pointer"
              >
                İptal Et
              </button>
              <button
                type="button"
                onClick={handlePrintTutanak}
                disabled={tutanakStudents.length === 0}
                className={`px-5 py-2.5 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer ${
                  tutanakStudents.length === 0
                    ? "bg-slate-300 shadow-none cursor-not-allowed opacity-60"
                    : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/10"
                }`}
              >
                <Printer className="w-4 h-4" />
                <span>Tutanağı Yazdır / PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
