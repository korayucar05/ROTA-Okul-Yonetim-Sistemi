import React, { useState, useEffect, useRef } from "react";
import { Plus, X, Search, Calendar, ChevronDown, Heart, MessageSquare, Download, Trash2, Pencil, Check, Send, MessageCircle, FileText, Printer, Users, Link } from "lucide-react";
import localforage from "localforage";
import { toPng } from "html-to-image";

// Fail-safe storage utility for iframe environments where storage is blocked or restricted
const getHeaderLines = () => ["T.C.", "MİLLİ EĞİTİM BAKANLIĞI", "Okul Müdürlüğü"];
const memoryStorage: Record<string, any> = {};
export const safeStorage = {
  async getItem<T>(key: string): Promise<T | null> {
    if (memoryStorage[key] !== undefined && memoryStorage[key] !== null) {
      return memoryStorage[key] as T;
    }
    try {
      const value = await localforage.getItem<T>(key);
      if (value !== null && value !== undefined) {
        memoryStorage[key] = value;
        return value;
      }
    } catch (e) {
      console.warn(`localforage read failed for "${key}":`, e);
    }
    try {
      const localValue = localStorage.getItem(key);
      if (localValue !== null) {
        const parsed = JSON.parse(localValue) as T;
        memoryStorage[key] = parsed;
        return parsed;
      }
    } catch (e) {
      console.warn(`localStorage read failed for "${key}":`, e);
    }
    return (memoryStorage[key] as T) || null;
  },
  async setItem<T>(key: string, value: T): Promise<T> {
    memoryStorage[key] = value;
    try {
      await localforage.setItem(key, value);
    } catch (e) {
      console.warn(`localforage write failed for "${key}":`, e);
    }
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn(`localStorage write failed for "${key}":`, e);
    }
    return value;
  }
};
import { Student, Teacher } from "../types";

export interface BehaviorRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentClassroom: string;
  studentNumber: string;
  behaviorType: "Olumlu" | "Olumsuz" | "Gözlem";
  behaviorName: string;
  sanctionType?: string;
  date: string;
  description: string;
  teacherName: string;
  notePrepared?: boolean;
  messageSent?: boolean;
  warningCount?: number;
  boardReason?: string;
  createdAt?: number;
  sentTo?: string;
  letterSent?: boolean;
  studentsList?: { id: string; name: string; classroom: string; number: string; }[];
  completedSteps?: Record<string, boolean>;
  recordReason?: "Tutanak" | "Şikayet";
  complainantStudents?: { id: string; name: string; classroom: string; number: string; }[];
  complaintRegulationArticle?: string;
  cagriData?: any;
  ifadeData?: any;
  kararData?: any;
}

interface CustomBehavior {
  id: string;
  type: "Olumlu" | "Olumsuz";
  name: string;
  regulationName?: string;
  article?: string;
  paragraph?: string;
  sanctionType?: string;
  points?: number;
  content?: string;
}

interface Sanction {
  id: string;
  regulationName: string;
  article: string;
  paragraph: string;
  sanctionType?: string;
  content: string;
  behaviorIds: string[];
}

interface Reward {
  id: string;
  name: string;
  points: number;
  behaviorIds: string[];
}

interface BehaviorModuleProps {
  students: Student[];
  teachers: Teacher[];
  initialFilterType?: string;
  hideFilterHeader?: boolean;
}

export default function BehaviorModule({ students, teachers, initialFilterType = "All", hideFilterHeader = false }: BehaviorModuleProps) {
  const [filterType, setFilterType] = useState(initialFilterType);
  const [records, setRecords] = useState<BehaviorRecord[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTeacherLinkView, setIsTeacherLinkView] = useState(false);
  const [recordSearchQuery, setRecordSearchQuery] = useState("");
  const [recordStartDate, setRecordStartDate] = useState("");
  const [recordEndDate, setRecordEndDate] = useState("");
  
  // Form States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedStudentsList, setSelectedStudentsList] = useState<Student[]>([]);
  const [isJointBehavior, setIsJointBehavior] = useState(false);
  const [recordReason, setRecordReason] = useState<"Tutanak" | "Şikayet">("Tutanak");
  const [complaintRegulationArticle, setComplaintRegulationArticle] = useState<string>("");
  const [complainantSearchQuery, setComplainantSearchQuery] = useState("");
  const [selectedComplainantsList, setSelectedComplainantsList] = useState<Student[]>([]);
  const [whatsappRecord, setWhatsappRecord] = useState<BehaviorRecord | null>(null);
  const [behaviorType, setBehaviorType] = useState<"Olumlu" | "Olumsuz" | "Gözlem">("Olumlu");
  const [behaviorName, setBehaviorName] = useState("");
  const [behaviorSanctionType, setBehaviorSanctionType] = useState<string | undefined>(undefined);
  const [behaviorSearchQuery, setBehaviorSearchQuery] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [description, setDescription] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState("");

  const [customBehaviors, setCustomBehaviors] = useState<CustomBehavior[]>([]);
  const [sanctions, setSanctions] = useState<Sanction[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);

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
    behavior?: string;
  }>>([]);
  const [selectedRecordIdsForTutanak, setSelectedRecordIdsForTutanak] = useState<string[]>([]);
  const [showTeacherSuggestions, setShowTeacherSuggestions] = useState(false);
  const [allTeachersList, setAllTeachersList] = useState<any[]>([]);

  // Öğretmen Linki States
  const [isTeacherLinkModalOpen, setIsTeacherLinkModalOpen] = useState(false);
  const [teacherLinkSelectedTeacher, setTeacherLinkSelectedTeacher] = useState("");
  const [teacherLinkSelectedBehavior, setTeacherLinkSelectedBehavior] = useState("");
  const [teacherLinkGeneratedUrl, setTeacherLinkGeneratedUrl] = useState("");
  const [teacherLinkGeneratedUrls, setTeacherLinkGeneratedUrls] = useState<Array<{name: string, url: string}>>([]);

  // Şikayet Dilekçesi states
  const [complaintComplainants, setComplaintComplainants] = useState<Array<{
    id: string;
    name: string;
    classroom: string;
    number: string;
  }>>([]);
  const [complaintAccused, setComplaintAccused] = useState<Array<{
    id: string;
    name: string;
    classroom: string;
    number: string;
    behavior?: string;
  }>>([]);
  const [complaintSanction, setComplaintSanction] = useState("Kınama");
  const [complaintDescription, setComplaintDescription] = useState("");
  const [complaintComplainantSearchQuery, setComplaintComplainantSearchQuery] = useState("");
  const [complaintAccusedSearchQuery, setComplaintAccusedSearchQuery] = useState("");
  const [showComplaintComplainantSuggestions, setShowComplaintComplainantSuggestions] = useState(false);
  const [showComplaintAccusedSuggestions, setShowComplaintAccusedSuggestions] = useState(false);

  // Settings UI States
  const [settingsTab, setSettingsTab] = useState<"Davranışlar" | "Ödüller" | "Yaptırımlar">("Davranışlar");

  // Note Modal
  const [selectedRecordForNote, setSelectedRecordForNote] = useState<BehaviorRecord | null>(null);
  const noteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const savedTeachers = localStorage.getItem("school_teachers");
      if (savedTeachers) {
        setAllTeachersList(JSON.parse(savedTeachers));
      }
    } catch (e) {
      console.error("Error loading teachers for tutanak", e);
    }
  }, [isTutanakModalOpen]);

  // Behavior Form Modal
  const [isBehaviorModalOpen, setIsBehaviorModalOpen] = useState(false);
  const [newBehaviorType, setNewBehaviorType] = useState<"Olumlu" | "Olumsuz">("Olumlu");
  const [newBehaviorRegName, setNewBehaviorRegName] = useState("Ortaöğretim Kurumları Yönetmeliği");
  const [newBehaviorArticle, setNewBehaviorArticle] = useState("164");
  const [newBehaviorParagraph, setNewBehaviorParagraph] = useState("");
  const [newBehaviorSanctionType, setNewBehaviorSanctionType] = useState("Kınama");
  const [newBehaviorPoints, setNewBehaviorPoints] = useState<number | "">("");
  const [newBehaviorRegContent, setNewBehaviorRegContent] = useState("");
  const [newBehaviorInputName, setNewBehaviorInputName] = useState("");
  const [newBehaviorNamesList, setNewBehaviorNamesList] = useState<string[]>([]);
  const [editingBehaviorId, setEditingBehaviorId] = useState<string | null>(null);
  const [editingBehaviorName, setEditingBehaviorName] = useState("");
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteRecordId, setDeleteRecordId] = useState<string | null>(null);
  const [isDisciplineWarningModalOpen, setIsDisciplineWarningModalOpen] = useState(false);
  const [isDisciplineBoardModalOpen, setIsDisciplineBoardModalOpen] = useState(false);
  const [disciplineBoardReason, setDisciplineBoardReason] = useState("");
  const [recordToDiscipline, setRecordToDiscipline] = useState<BehaviorRecord | null>(null);
  const [disciplineWarningKinamaCount, setDisciplineWarningKinamaCount] = useState(1);
  const [jointStudentsDetails, setJointStudentsDetails] = useState<{
    studentName: string;
    classroom: string;
    number: string;
    hasPriorKinama: boolean;
    hasWarnings: boolean;
    isRepeatingThis: boolean;
    priorKinamaCount: number;
    warningCount: number;
    specificCount: number;
  }[]>([]);

  // Reward Form Modal
  const [isRewardModalOpen, setIsRewardModalOpen] = useState(false);
  const [newRewardName, setNewRewardName] = useState("");
  const [newRewardPoints, setNewRewardPoints] = useState<number | "">("");
  const [newRewardBehaviorIds, setNewRewardBehaviorIds] = useState<string[]>([]);

  // Sanction Form Modal
  const [isSanctionModalOpen, setIsSanctionModalOpen] = useState(false);
  const [newSanctionRegName, setNewSanctionRegName] = useState("");
  const [newSanctionArticle, setNewSanctionArticle] = useState("");
  const [newSanctionParagraph, setNewSanctionParagraph] = useState("");
  const [newSanctionType, setNewSanctionType] = useState("");
  const [newSanctionContent, setNewSanctionContent] = useState("");
  const [newSanctionBehaviorIds, setNewSanctionBehaviorIds] = useState<string[]>([]);

  const behaviorOptions = {
    Olumlu: customBehaviors.filter(b => b.type === "Olumlu"),
    Olumsuz: customBehaviors.filter(b => b.type === "Olumsuz"),
    Gözlem: ["İçe Kapanıklık", "Dikkat Dağınıklığı", "Aşırı Hareketlilik", "Arkadaş İlişkilerinde Sorun", "Aile İçi Sorun Şüphesi"]
  };

  const toggleSelectRecordForTutanak = (recordId: string) => {
    setSelectedRecordIdsForTutanak((prev) => {
      if (prev.includes(recordId)) {
        return prev.filter((id) => id !== recordId);
      }

      const targetRecord = records.find(r => r.id === recordId);
      if (!targetRecord) return prev;

      const isTargetJoint = targetRecord.studentsList && targetRecord.studentsList.length > 1;

      if (isTargetJoint) {
        if (prev.length > 0) {
          alert("Ortak davranış kaydı seçildiğinde diğer kayıtlar seçilemez.");
          return prev;
        }
      } else {
        const hasJointSelected = prev.some(id => {
          const r = records.find(rec => rec.id === id);
          return r && r.studentsList && r.studentsList.length > 1;
        });
        if (hasJointSelected) {
          alert("Ortak davranış kaydı seçilmişken başka bir davranış kaydı seçilemez.");
          return prev;
        }
      }

      return [...prev, recordId];
    });
  };

  const handlePrintTutanak = () => {
    if (tutanakStudents.length === 0) {
      alert("Lütfen tutanağa en az bir öğrenci ekleyin.");
      return;
    }

    const formattedDate = new Date(tutanakDate).toLocaleDateString("tr-TR");
    
    // Force specific header format
    const headerLines = getHeaderLines();

    const formatHeaderLine = (line: string) => line.trim().toLocaleUpperCase("tr-TR");

    const htmlContent = `
      <html>
        <head>
          <title>Davranış Tespit Tutanağı</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; color: #000000; line-height: 1.5; background: white; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 40px; }
            th { border: none; padding: 8px 12px; font-size: 11pt; }
            td { border: none; padding: 8px 12px; }
            .student-info { font-size: 11pt; }
            .behavior-info { font-size: 9pt; }
          </style>
        </head>
        <body>
          <div style="max-width: 800px; margin: 0 auto;">
            <!-- Header -->
            <div style="text-align: center; margin-bottom: 25px;">
              ${headerLines.map((line, index) => {
                const formatted = formatHeaderLine(line);
                const isTC = index === 0;
                const isValilik = index === 1;
                return '<h1 style="font-size: 13px; margin: 0 0 ' + (isTC ? '0px' : '4px') + ' 0; line-height: 1.1; color: #000000; font-weight: bold; font-family: Arial, sans-serif;">' + formatted + '</h1>';
              }).join("")}
            </div>

            <!-- Date & Title Row -->
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 15px; margin-bottom: 25px;">
              <div style="width: 30%;"></div>
              <h2 style="font-size: 15px; text-align: center; font-weight: bold; margin: 0; text-decoration: underline; flex: 1;">DAVRANIŞ TESPİT TUTANAĞI</h2>
              <div style="font-size: 13px; font-weight: bold; width: 30%; text-align: right;">
                Tarih: ${formattedDate}
              </div>
            </div>

            <!-- Statement / Body -->
            <p style="font-size: 13px; text-align: justify; text-indent: 30px; margin-bottom: 20px;">
              Aşağıda bilgileri bulunan öğrencinin okul içerisindeki davranışları; öğretmenlerin ders içi ve ders dışı gözlemleri ile okulda yürütülen denetim faaliyetleri sonucunda değerlendirilmiş, tespit edilen olumsuz davranışlar aşağıdaki tabloda belirtilmiştir. 
              Bu tutanak, eğitim sürecinin sağlıklı yürütülmesi ve gerekli rehberlik ile disiplin süreçlerinde değerlendirilmek üzere düzenlenmiştir.
            </p>
            
            <!-- Signatures Box -->
            <div style="margin-top: 20px; margin-bottom: 40px; display: flex; flex-wrap: wrap; gap: 40px;">
              ${tutanakTeachers.map(teacher => {
                return '<div style="text-align: center; min-width: 150px;">' +
                  '<div style="border-bottom: 1px solid #000000; width: 100%; height: 35px; margin-bottom: 5px;"></div>' +
                  '<div style="font-size: 13px; font-weight: bold;">' + teacher + '</div>' +
                '</div>';
              }).join("")}
            </div>

            <!-- Students Table -->
            <table>
              <thead>
                <tr style="background-color: #f1f5f9;">
                  <th style="text-align: center; font-weight: bold; width: 10%;">Sınıfı</th>
                  <th style="text-align: center; font-weight: bold; width: 15%;">Öğrenci No</th>
                  <th style="text-align: left; font-weight: bold; width: 25%;">Adı Soyadı</th>
                  <th style="text-align: left; font-weight: bold; width: 50%;">Tespit Edilen Davranış</th>
                </tr>
              </thead>
              <tbody>
                ${tutanakStudents.map(student => {
                  return '<tr>' +
                    '<td class="student-info" style="text-align: center;">' + student.classroom + '</td>' +
                    '<td class="student-info" style="text-align: center;">' + student.number + '</td>' +
                    '<td class="student-info" style="text-align: left; font-weight: bold;">' + student.name + '</td>' +
                    '<td class="behavior-info" style="text-align: left;">' + (student.behavior || 'Belirtilmedi') + '</td>' +
                  '</tr>';
                }).join("")}
              </tbody>
            </table>
          </div>
        </body>
      </html>
    `;

    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.focus();
      
      // Wait for content to load before printing
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 500);
    } else {
      alert("Lütfen tarayıcınızda açılır pencerelere izin verin.");
    }
  };

  const handlePrintComplaint = () => {
    if (complaintComplainants.length === 0) {
      alert("Lütfen en az bir şikayetçi öğrenci ekleyin.");
      return;
    }
    if (complaintAccused.length === 0) {
      alert("Lütfen en az bir şikayet edilen öğrenci ekleyin.");
      return;
    }

    const formattedDate = new Date(tutanakDate).toLocaleDateString("tr-TR");
    const headerLines = getHeaderLines();

    const formatHeaderLine = (line: string) => line.trim().toLocaleUpperCase("tr-TR");

    const htmlContent = `
      <html>
        <head>
          <title>Şikayet Dilekçesi</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 50px; color: #000000; line-height: 1.6; background: white; }
            .header { text-align: center; margin-bottom: 30px; }
            .header h1 { font-size: 13px; margin: 0 0 4px 0; line-height: 1.2; font-weight: bold; }
            .date { text-align: right; font-weight: bold; font-size: 12px; margin-bottom: 25px; }
            .subject { font-weight: bold; font-size: 13px; margin-bottom: 25px; }
            .content { font-size: 13px; text-align: justify; text-indent: 40px; margin-bottom: 30px; }
            .signatures-title { font-weight: bold; font-size: 13px; margin-top: 40px; margin-bottom: 15px; }
            .signatures-box { display: flex; justify-content: flex-end; gap: 60px; margin-top: 10px; }
            .signature-item { text-align: center; min-width: 180px; }
            .signature-line { border-bottom: 1px solid #000000; width: 100%; height: 40px; margin-bottom: 6px; }
            .signature-name { font-size: 12px; font-weight: bold; }
            .signature-class { font-size: 11px; color: #333; }
            table { width: 100%; border-collapse: collapse; margin-top: 25px; margin-bottom: 25px; }
            th { border: none; padding: 8px; font-size: 11px; font-weight: bold; background-color: #f8fafc; }
            td { border: none; padding: 8px; font-size: 11px; }
          </style>
        </head>
        <body>
          <div style="max-width: 800px; margin: 0 auto;">
            <!-- Header -->
            <div class="header">
              ${headerLines.map((line, idx) => {
                const formatted = formatHeaderLine(line);
                return '<h1>' + formatted + '</h1>';
              }).join("")}
            </div>

            <!-- Date -->
            <div class="date">
              Tarih: ${formattedDate}
            </div>

            <!-- Body -->
            <p class="content">
              Okulumuz ${complaintAccused.map(std => `${std.classroom} sınıfı ${std.number || std.id} nolu öğrencisi ${std.name}`).join(", ")} hakkında ${complaintDescription || 'belirtilen olay'} dolayısıyla şikayetçiyim.
            </p>

            <!-- Conclusion/Legal Reference -->
            <p class="content">
              Söz konusu işlemlerin, Milli Eğitim Bakanlığı Ortaöğretim Kurumları Yönetmeliğinin değerlendirilerek gerekli incelemenin yapılması ve işleyişin düzenlenmesinin düzenlenmesi / disiplin işlemlerinin davranış hususlarını bilgilerinize saygılarımla arz ederim.
            </p>

            <!-- Signatures -->
            <div class="signatures-title" style="text-align: right; padding-right: 40px;">Şikayetçi Öğrenci / Öğrenciler (İmza):</div>
            <div class="signatures-box">
              ${complaintComplainants.map(std => `
                <div class="signature-item">
                  <div class="signature-line"></div>
                  <div class="signature-name">${std.name}</div>
                  <div class="signature-class">${std.classroom} - No: ${std.number || std.id}</div>
                </div>
              `).join("")}
            </div>
          </div>
        </body>
      </html>
    `;

    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.focus();
      
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 500);
    } else {
      alert("Lütfen tarayıcınızda açılır pencerelere izin verin.");
    }
  };

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const teacherParam = searchParams.get("teacher");
    const isAddRecord = searchParams.get("addRecord");

    if (isAddRecord === "true") {
      const teacher = searchParams.get("t");
      const studentsStr = searchParams.get("s");
      const behavior = searchParams.get("b");
      const reason = searchParams.get("r");
      
      if (teacher && studentsStr && behavior) {
        // Auto add record
        const addIncomingRecord = async () => {
           const savedRecords = await safeStorage.getItem<BehaviorRecord[]>("behaviorRecords") || [];
           
           const newRecord: BehaviorRecord = {
             id: `REC-${Date.now()}`,
             studentId: "0",
             studentName: decodeURIComponent(studentsStr),
             studentClassroom: "",
             studentNumber: "",
             studentsList: [{id: "0", name: decodeURIComponent(studentsStr), classroom: "", number: ""}],
             behaviorType: "Olumsuz",
             behaviorName: decodeURIComponent(behavior),
             sanctionType: "Kınama",
             date: new Date().toISOString().split("T")[0],
             description: "Öğretmen tarafından iletildi.",
             teacherName: decodeURIComponent(teacher),
             createdAt: Date.now(),
             recordReason: (decodeURIComponent(reason || "Tutanak")) as "Tutanak" | "Şikayet",
             complainantStudents: []
           };
           
           const updatedRecords = [newRecord, ...savedRecords];
           setRecords(updatedRecords);
           await safeStorage.setItem("behaviorRecords", updatedRecords);
           alert("Öğretmenden gelen davranış kaydı başarıyla eklendi!");
        };
        addIncomingRecord();
      }
      
      const newUrl = window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
    } else if (teacherParam) {
      // Decode params
      const decodedTeacher = decodeURIComponent(teacherParam);

      // Open the modal
      setIsModalOpen(true);
      setIsTeacherLinkView(true);
      setSelectedTeacher(decodedTeacher);
      
      // Default to "Olumsuz" behavior tab since this is usually for incidents, or leave as default.
      setBehaviorType("Olumsuz");
      
      // Clean up the URL so it doesn't happen on reload
      const newUrl = window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
    }
  }, []);

  useEffect(() => {
    const loadRecords = async () => {
      const savedRecords = await safeStorage.getItem<BehaviorRecord[]>("behaviorRecords");
      if (savedRecords) {
        let hasChanges = false;
        const updatedSavedRecords = savedRecords.map((r, index) => {
          if (r.createdAt === undefined) {
            hasChanges = true;
            // Assign a decreasing timestamp based on index so elements at the end have older timestamps
            return {
              ...r,
              createdAt: Date.now() - (index * 1000)
            };
          }
          return r;
        });
        setRecords(updatedSavedRecords);
        if (hasChanges) {
          await safeStorage.setItem("behaviorRecords", updatedSavedRecords);
        }
      }
      
      // One-time clear of all registered behaviors as requested by the user
      const hasCleared = await safeStorage.getItem<string>("hasClearedBehaviors_v1");
      if (!hasCleared) {
        await safeStorage.setItem("customBehaviors", []);
        setCustomBehaviors([]);
        await safeStorage.setItem("hasClearedBehaviors_v1", "true");
      } else {
        const savedBehaviors = await safeStorage.getItem<CustomBehavior[]>("customBehaviors");
        if (savedBehaviors) {
          // Remove specific unwanted default behaviors
          const unwantedNames = ["Örnek Davranış", "Yardımlaşma", "Dersi Bölme", "Geç Kalma"];
          const filteredBehaviors = savedBehaviors.filter(b => !unwantedNames.includes(b.name));
          
          if (filteredBehaviors.length !== savedBehaviors.length) {
            setCustomBehaviors(filteredBehaviors);
            await safeStorage.setItem("customBehaviors", filteredBehaviors);
          } else {
            setCustomBehaviors(savedBehaviors);
          }
        }
      }

      const savedSanctions = await safeStorage.getItem<Sanction[]>("sanctions");
      if (savedSanctions) {
        setSanctions(savedSanctions);
      }

      const savedRewards = await safeStorage.getItem<Reward[]>("rewards");
      if (savedRewards) {
        setRewards(savedRewards);
      }
    };
    loadRecords();
  }, []);

  const saveRecord = async () => {
    let finalStudents = [...selectedStudentsList];
    if (finalStudents.length === 0 && selectedStudent) {
      finalStudents = [selectedStudent];
    }

    if (finalStudents.length === 0 || !behaviorName) {
      alert("Lütfen en az bir öğrenci ve davranış seçiniz.");
      return;
    }

    const complainantStdsList = recordReason === "Şikayet" 
      ? selectedComplainantsList.map(s => ({
          id: s.id,
          name: s.name,
          classroom: s.classroom || "",
          number: s.id || ""
        }))
      : [];

    let updatedRecords = [...records];

    if (isJointBehavior && finalStudents.length > 1) {
      const firstStudent = finalStudents[0];
      const recStdsList = finalStudents.map(s => ({
        id: s.id,
        name: s.name,
        classroom: s.classroom || "",
        number: s.id || ""
      }));
      const joinedNames = finalStudents.map(s => s.name).join(", ");

      if (editingRecordId) {
        updatedRecords = records.map(r => {
          if (r.id === editingRecordId) {
            return {
              ...r,
              studentId: firstStudent.id,
              studentName: joinedNames,
              studentClassroom: firstStudent.classroom || "",
              studentNumber: firstStudent.id || "",
              studentsList: recStdsList,
              behaviorType,
              behaviorName,
              sanctionType: behaviorSanctionType,
              date,
              description,
              teacherName: selectedTeacher || "",
              createdAt: r.createdAt || Date.now(),
              recordReason,
              complainantStudents: complainantStdsList,
              complaintRegulationArticle: recordReason === "Şikayet" ? complaintRegulationArticle : undefined,
            };
          }
          return r;
        });
      } else {
        const newRecord: BehaviorRecord = {
          id: Math.random().toString(36).substring(2, 9),
          studentId: firstStudent.id,
          studentName: joinedNames,
          studentClassroom: firstStudent.classroom || "",
          studentNumber: firstStudent.id || "",
          studentsList: recStdsList,
          behaviorType,
          behaviorName,
          sanctionType: behaviorSanctionType,
          date,
          description,
          teacherName: selectedTeacher || "",
          createdAt: Date.now(),
          recordReason,
          complainantStudents: complainantStdsList,
          complaintRegulationArticle: recordReason === "Şikayet" ? complaintRegulationArticle : undefined,
        };
        updatedRecords = [newRecord, ...records];
      }
    } else {
      // Single student or multiple separate students (not joint)
      if (editingRecordId) {
        const firstStudent = finalStudents[0];
        updatedRecords = records.map(r => {
          if (r.id === editingRecordId) {
            return {
              ...r,
              studentId: firstStudent.id,
              studentName: firstStudent.name,
              studentClassroom: firstStudent.classroom || "",
              studentNumber: firstStudent.id || "",
              studentsList: [], // empty for separate
              behaviorType,
              behaviorName,
              sanctionType: behaviorSanctionType,
              date,
              description,
              teacherName: selectedTeacher || "",
              createdAt: r.createdAt || Date.now(),
              recordReason,
              complainantStudents: complainantStdsList,
              complaintRegulationArticle: recordReason === "Şikayet" ? complaintRegulationArticle : undefined,
            };
          }
          return r;
        });

        // Add the rest as separate records
        for (let i = 1; i < finalStudents.length; i++) {
          const std = finalStudents[i];
          const extraRecord: BehaviorRecord = {
            id: Math.random().toString(36).substring(2, 9),
            studentId: std.id,
            studentName: std.name,
            studentClassroom: std.classroom || "",
            studentNumber: std.id || "",
            studentsList: [],
            behaviorType,
            behaviorName,
            sanctionType: behaviorSanctionType,
            date,
            description,
            teacherName: selectedTeacher || "",
            createdAt: Date.now() + i,
            recordReason,
            complainantStudents: complainantStdsList,
            complaintRegulationArticle: recordReason === "Şikayet" ? complaintRegulationArticle : undefined,
          };
          updatedRecords = [extraRecord, ...updatedRecords];
        }
      } else {
        const newRecords: BehaviorRecord[] = finalStudents.map((std, idx) => ({
          id: Math.random().toString(36).substring(2, 9),
          studentId: std.id,
          studentName: std.name,
          studentClassroom: std.classroom || "",
          studentNumber: std.id || "",
          studentsList: [],
          behaviorType,
          behaviorName,
          sanctionType: behaviorSanctionType,
          date,
          description,
          teacherName: selectedTeacher || "",
          createdAt: Date.now() + idx,
          recordReason,
          complainantStudents: complainantStdsList,
          complaintRegulationArticle: recordReason === "Şikayet" ? complaintRegulationArticle : undefined,
        }));
        updatedRecords = [...newRecords, ...records];
      }
    }

    setRecords(updatedRecords);
    
    if (isTeacherLinkView) {
      const stdNames = finalStudents.map(s => s.name).join(", ");
      const typeStr = behaviorType === "Olumlu" ? "Olumlu" : behaviorType === "Olumsuz" ? "Olumsuz" : "Gözlem";
      const baseUrl = (window.location.origin + window.location.pathname).replace("ais-dev", "ais-pre");
      const addRecordUrl = `${baseUrl}?addRecord=true&t=${encodeURIComponent(selectedTeacher || "")}&s=${encodeURIComponent(stdNames)}&b=${encodeURIComponent(behaviorName)}&r=${encodeURIComponent(recordReason)}`;
      
      const whatsappText = `Yeni Davranış Kaydı:\n\nÖğretmen: ${selectedTeacher}\nÖğrenci(ler): ${stdNames}\nDavranış: ${behaviorName} (${typeStr})\n\nSisteme Kaydetmek İçin Tıklayın:\n${addRecordUrl}`;
      const a = document.createElement('a');
      a.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(whatsappText)}`;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    await safeStorage.setItem("behaviorRecords", updatedRecords);
    
    // Reset and close
    closeModal();
  };

  const deleteRecord = (id: string) => {
    setDeleteRecordId(id);
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteRecord = async () => {
    if (deleteRecordId) {
      const updatedRecords = records.filter(r => r.id !== deleteRecordId);
      setRecords(updatedRecords);
      await safeStorage.setItem("behaviorRecords", updatedRecords);
      setDeleteRecordId(null);
      setIsDeleteModalOpen(false);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSearchQuery("");
    setSelectedStudent(null);
    setSelectedStudentsList([]);
    setIsJointBehavior(false);
    setRecordReason("Tutanak");
    setComplainantSearchQuery("");
    setSelectedComplainantsList([]);
    setComplaintRegulationArticle("");
    setBehaviorType("Olumlu");
    setBehaviorName("");
    setBehaviorSanctionType(undefined);
    setBehaviorSearchQuery("");
    setDate(new Date().toISOString().split("T")[0]);
    setDescription("");
    setSelectedTeacher("");
    setEditingRecordId(null);
  };

  const handleSendForProcessing = async (record: BehaviorRecord) => {
    const isJoint = record.studentsList && record.studentsList.length > 1;
    const storedWarnings = await safeStorage.getItem<BehaviorRecord[]>("disciplineWarnings") || [];
    const storedBoardRecords = await safeStorage.getItem<BehaviorRecord[]>("disciplineBoardRecords") || [];

    // Eğer davranış kınama cezası değil de diğer yaptırımlardan birine aitse, "Ön İnceleme" alanına sevk edilir.
    if (record.sanctionType && record.sanctionType !== "Kınama") {
      setRecordToDiscipline(record);
      setDisciplineBoardReason(record.sanctionType);
      setIsDisciplineBoardModalOpen(true);
      return;
    }

    const getStudentHistory = (studentId: string) => {
      const belongsToStudent = (r: BehaviorRecord) => {
        if (r.studentId === studentId) return true;
        if (r.studentsList && r.studentsList.some(s => s.id === studentId)) return true;
        return false;
      };

      const studentKinamaInActive = records.filter(r => belongsToStudent(r) && r.sanctionType === "Kınama");
      const studentKinamaInWarnings = storedWarnings.filter(r => belongsToStudent(r) && r.sanctionType === "Kınama");
      const studentKinamaInBoard = storedBoardRecords.filter(r => belongsToStudent(r) && r.sanctionType === "Kınama");

      const allStudentKinamaRecords = [
        ...studentKinamaInActive,
        ...studentKinamaInWarnings,
        ...studentKinamaInBoard
      ];

      const uniqueStudentKinamaRecords = Array.from(new Map(allStudentKinamaRecords.map(r => [r.id, r])).values());
      
      uniqueStudentKinamaRecords.sort((a, b) => {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        if (dateA !== dateB) return dateA - dateB;
        return (a.createdAt || 0) - (b.createdAt || 0);
      });

      const recordIndex = uniqueStudentKinamaRecords.findIndex(r => r.id === record.id);
      const currentAndPreviousRecords = recordIndex !== -1 
        ? uniqueStudentKinamaRecords.slice(0, recordIndex + 1)
        : [...uniqueStudentKinamaRecords, record];

      const specificBehaviorCount = currentAndPreviousRecords.filter(r => r.behaviorName === record.behaviorName).length;
      const totalKinamaCount = currentAndPreviousRecords.length;

      // Check if they have other prior negative behaviors (excluding this event)
      const hasPriorNegative = records.some(r => {
        if (r.id === record.id) return false;
        
        const dateA = new Date(r.date).getTime();
        const dateCurr = new Date(record.date).getTime();
        if (dateA > dateCurr) return false;
        if (dateA === dateCurr && (r.createdAt || 0) >= (record.createdAt || 0)) return false;

        return r.behaviorType === "Olumsuz" && belongsToStudent(r);
      });

      return {
        specificBehaviorCount,
        totalKinamaCount,
        hasPriorNegative
      };
    };

    if (isJoint) {
      let anyStudentHasPriorNegative = false;
      let highestSpecificBehaviorCount = 0;
      let highestTotalKinamaCount = 0;
      const detailsList = [];

      for (const std of record.studentsList || []) {
        const stats = getStudentHistory(std.id);
        if (stats.hasPriorNegative) {
          anyStudentHasPriorNegative = true;
        }
        if (stats.specificBehaviorCount > highestSpecificBehaviorCount) {
          highestSpecificBehaviorCount = stats.specificBehaviorCount;
        }
        if (stats.totalKinamaCount > highestTotalKinamaCount) {
          highestTotalKinamaCount = stats.totalKinamaCount;
        }

        const belongsToStudent = (r: BehaviorRecord) => {
          if (r.studentId === std.id) return true;
          if (r.studentsList && r.studentsList.some(s => s.id === std.id)) return true;
          return false;
        };

        const studentKinamaInActive = records.filter(r => r.id !== record.id && belongsToStudent(r) && r.sanctionType === "Kınama");
        const studentKinamaInWarnings = storedWarnings.filter(r => r.id !== record.id && belongsToStudent(r) && r.sanctionType === "Kınama");
        const studentKinamaInBoard = storedBoardRecords.filter(r => r.id !== record.id && belongsToStudent(r) && r.sanctionType === "Kınama");
        
        const priorKinamaCount = studentKinamaInActive.length + studentKinamaInWarnings.length + studentKinamaInBoard.length;
        const hasPriorKinama = priorKinamaCount > 0;

        const warningRecords = storedWarnings.filter(r => belongsToStudent(r));
        const warningCount = warningRecords.length;
        const hasWarnings = warningCount > 0;

        const specificInActive = records.filter(r => r.id !== record.id && belongsToStudent(r) && r.behaviorName === record.behaviorName);
        const specificInWarnings = storedWarnings.filter(r => r.id !== record.id && belongsToStudent(r) && r.behaviorName === record.behaviorName);
        const specificInBoard = storedBoardRecords.filter(r => r.id !== record.id && belongsToStudent(r) && r.behaviorName === record.behaviorName);
        const specificCount = specificInActive.length + specificInWarnings.length + specificInBoard.length;
        const isRepeatingThis = specificCount > 0;

        detailsList.push({
          studentName: std.name,
          classroom: std.classroom,
          number: std.number,
          hasPriorKinama,
          hasWarnings,
          isRepeatingThis,
          priorKinamaCount,
          warningCount,
          specificCount
        });
      }

      setJointStudentsDetails(detailsList);

      if (anyStudentHasPriorNegative || highestSpecificBehaviorCount >= 2 || highestTotalKinamaCount >= 3) {
        setRecordToDiscipline(record);
        setDisciplineBoardReason("Birlikte işlenen suçta katılımcı öğrencilerden en az birinin önceden olumsuz davranışı bulunması / Ön İnceleme");
        setIsDisciplineBoardModalOpen(true);
        return;
      } else {
        setRecordToDiscipline(record);
        setDisciplineWarningKinamaCount(1);
        setIsDisciplineWarningModalOpen(true);
        return;
      }
    } else {
      setJointStudentsDetails([]);
    }

    // Normal single-student record
    if (record.sanctionType === "Kınama") {
      const stats = getStudentHistory(record.studentId);
      
      if (stats.specificBehaviorCount >= 2 || stats.totalKinamaCount >= 3) {
         setRecordToDiscipline(record);
         setDisciplineBoardReason(stats.specificBehaviorCount >= 2 ? "Aynı kınama cezasını gerektiren davranışın ikinci kez tekrarı" : "Farklı kınama cezası gerektiren davranışların üçüncü kez tekrarı");
         setIsDisciplineBoardModalOpen(true);
         return;
      } else {
         setRecordToDiscipline(record);
         setDisciplineWarningKinamaCount(stats.totalKinamaCount);
         setIsDisciplineWarningModalOpen(true);
         return;
      }
    } else if (
      record.sanctionType === "Okuldan kısa süreli uzaklaştırma" || 
      record.sanctionType === "Okul değiştirme" || 
      record.sanctionType === "Örgün eğitim dışına çıkarma" ||
      record.sanctionType?.toLowerCase().includes("uzaklaştırma") ||
      record.sanctionType?.toLowerCase().includes("değiştirme") ||
      record.sanctionType?.toLowerCase().includes("örgün eğitim")
    ) {
      setRecordToDiscipline(record);
      setDisciplineBoardReason(record.sanctionType);
      setIsDisciplineBoardModalOpen(true);
      return;
    }

    setRecordToDiscipline(record);
    setDisciplineBoardReason(record.sanctionType || "Detaylı İnceleme");
    setIsDisciplineBoardModalOpen(true);
  };

  const confirmSendToDisciplineBoard = async () => {
    if (!recordToDiscipline) return;
    const existing = await safeStorage.getItem<any[]>("disciplineBoardRecords") || [];
    if (!existing.some(r => r.id === recordToDiscipline.id)) {
      const boardRecord = { ...recordToDiscipline, boardReason: disciplineBoardReason, sentTo: "Ön İnceleme" };
      await safeStorage.setItem("disciplineBoardRecords", [...existing, boardRecord]);
    }
    await markAsSent(recordToDiscipline.id, "Ön İnceleme");
    setIsDisciplineBoardModalOpen(false);
    setRecordToDiscipline(null);
    alert("Kayıt, Disiplin > Ön İnceleme sekmesine gönderildi.");
  };

  const sendToKurulaSevk = async (record: BehaviorRecord) => {
    const existing = await safeStorage.getItem<any[]>("disciplineBoardRecords") || [];
    if (!existing.some(r => r.id === record.id)) {
      await safeStorage.setItem("disciplineBoardRecords", [...existing, { ...record, sentTo: "Ön İnceleme" }]);
    }
    await markAsSent(record.id, "Ön İnceleme");
    alert("Kayıt Ön İnceleme'ye gönderildi.");
  };

  const confirmSendToDisciplineWarning = async () => {
    if (!recordToDiscipline) return;
    const existing = await safeStorage.getItem<any[]>("disciplineWarnings") || [];
    if (!existing.some(r => r.id === recordToDiscipline.id)) {
      const warningRecord = { ...recordToDiscipline, warningCount: disciplineWarningKinamaCount, sentTo: "Uyarı Bildirimi" };
      await safeStorage.setItem("disciplineWarnings", [...existing, warningRecord]);
    }
    await markAsSent(recordToDiscipline.id, "Uyarı Bildirimi");
    setIsDisciplineWarningModalOpen(false);
    setRecordToDiscipline(null);
    alert("Kayıt, Disiplin > Uyarı Bildirimi sekmesine gönderildi.");
  };

  const handleSendWhatsAppInline = async (record: BehaviorRecord) => {
    const recStds = record.studentsList && record.studentsList.length > 0 
      ? record.studentsList 
      : [{ id: record.studentId, name: record.studentName, classroom: record.studentClassroom, number: record.studentNumber }];
    
    if (recStds.length > 1) {
      setWhatsappRecord(record);
    } else {
      const std = recStds[0];
      const studentObj = students.find(s => s.id === std.id);
      const phone = studentObj?.parentPhone || "";
      if (!phone) {
        alert("Velinin telefon numarası kayıtlı değil.");
        return;
      }
      const text = `Sayın Veli,\n\nÖğrencimiz ${std.name}, ${new Date(record.date).toLocaleDateString('tr-TR')} tarihinde okulumuzda '${record.behaviorName}' ${record.behaviorType === 'Olumlu' ? 'davranışını sergileyerek örnek olmuştur.' : record.behaviorType === 'Olumsuz' ? 'davranışını sergilemiştir.' : 'durumu ile gözlemlenmiştir.'}\n\n${record.behaviorType === 'Olumlu' ? 'Öğrencimizi bu olumlu davranışından dolayı tebrik eder, destekleriniz için teşekkür ederiz.' : 'Öğrencimizin gelişimine destek olmak adına bu durumu bilgilerinize sunarız.'}\n\nİyi çalışmalar dileriz.\n\n${record.teacherName || "Okul Yönetimi"}\nÖğretmen`;
      const cleanPhone = phone.replace(/\D/g, '');
      const url = `https://api.whatsapp.com/send?phone=90${cleanPhone.startsWith('0') ? cleanPhone.slice(1) : cleanPhone}?text=${encodeURIComponent(text)}`;
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      const updatedRecords = records.map((r) =>
        r.id === record.id ? { ...r, messageSent: true } : r
      );
      setRecords(updatedRecords);
      await safeStorage.setItem("behaviorRecords", updatedRecords);
    }
  };

  const markAsSent = async (id: string, sentToDestination?: string) => {
    const updatedRecords = records.map((r) =>
      r.id === id ? { ...r, notePrepared: true, sentTo: sentToDestination || "Disiplin İşlemi" } : r
    );
    setRecords(updatedRecords);
    await safeStorage.setItem("behaviorRecords", updatedRecords);
  };

  const handlePrepareNote = async (record: BehaviorRecord) => {
    setSelectedRecordForNote(record);
    if (!record.notePrepared) {
      await markAsSent(record.id, "Disiplin İşlemi");
    }
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.id?.includes(searchQuery)
  ).slice(0, 50);

  const filteredComplainants = students.filter(s => 
    s.name.toLowerCase().includes(complainantSearchQuery.toLowerCase()) || 
    s.id?.includes(complainantSearchQuery)
  );

  const filteredComplaintComplainantsSearch = students.filter(s =>
    s.name.toLowerCase().includes(complaintComplainantSearchQuery.toLowerCase()) ||
    s.id?.includes(complaintComplainantSearchQuery)
  );

  const filteredComplaintAccusedSearch = students.filter(s =>
    s.name.toLowerCase().includes(complaintAccusedSearchQuery.toLowerCase()) ||
    s.id?.includes(complaintAccusedSearchQuery)
  );

  const isComplaintSelected = selectedRecordIdsForTutanak.some(id => {
    const match = records.find(r => r.id === id);
    return match?.recordReason === "Şikayet";
  });

  const filteredTeachersForSearch = allTeachersList.filter(t => 
    t.name?.toLowerCase().includes(newTeacherInput.toLowerCase())
  );

  const allBehaviorsList = [
    ...customBehaviors.map(b => ({ id: b.id, name: b.name, type: b.type, sanctionType: b.sanctionType, article: b.article, content: b.content })),
    ...(behaviorOptions["Gözlem"] as string[]).map((name, index) => ({ id: `gozlem-${index}`, name, type: "Gözlem" as const, sanctionType: undefined, article: undefined, content: undefined }))
  ];

  const filteredBehaviorsForSelect = allBehaviorsList.filter(b => {
    const searchTerms = behaviorSearchQuery.toLowerCase().split(' ').filter(Boolean);
    return searchTerms.length === 0 || searchTerms.every(term => 
      b.name.toLowerCase().includes(term) ||
      (b.article && b.article.toLowerCase().includes(term)) ||
      (b.content && b.content.toLowerCase().includes(term))
    );
  });

  const filteredRecords = records.filter(r => {
    let matchesType = false;
    if (filterType === "All") {
      matchesType = !r.notePrepared;
    } else if (filterType === "Olumsuz") {
      matchesType = r.behaviorType === "Olumsuz" && !r.notePrepared;
    } else if (filterType === "Olumlu") {
      matchesType = true; // Kayıt Listesi lists everything
    } else {
      matchesType = r.behaviorType === filterType;
    }
    const searchLower = recordSearchQuery.toLowerCase();
    const matchesSearch = (() => {
      if (r.studentsList && r.studentsList.length > 0) {
        return r.studentsList.some(std => 
          std.name.toLowerCase().includes(searchLower) || 
          std.number.includes(recordSearchQuery)
        );
      }
      return r.studentName.toLowerCase().includes(searchLower) || r.studentNumber.includes(recordSearchQuery);
    })();
    
    let matchesDate = true;
    if (recordStartDate || recordEndDate) {
      const recordDate = new Date(r.date);
      recordDate.setHours(0, 0, 0, 0);
      
      if (recordStartDate) {
        const start = new Date(recordStartDate);
        start.setHours(0, 0, 0, 0);
        if (recordDate < start) matchesDate = false;
      }
      
      if (recordEndDate) {
        const end = new Date(recordEndDate);
        end.setHours(0, 0, 0, 0);
        if (recordDate > end) matchesDate = false;
      }
    }
    
    return matchesType && matchesSearch && matchesDate;
  });

  return (
    <div
      id="behavior-module-container"
      className="p-6 lg:p-8 space-y-6 max-w-7xl mx-auto"
    >
      {/* Filter and Add Button */}
      {!hideFilterHeader && (
        <div className="bg-white border-2 border-dashed border-teal-600 rounded-3xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center overflow-x-auto gap-1.5 bg-teal-600 bg-theme-pattern p-1.5 rounded-2xl w-full flex-1 md:w-auto scrollbar-hide shrink-0 h-[52px]">
            {["All", "Olumlu", "Olumsuz"].map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`flex-none flex items-center justify-center px-4 text-[11px] font-bold rounded-xl transition-all cursor-pointer border text-center whitespace-nowrap h-[40px] ${
                  filterType === type
                    ? "bg-white text-teal-700 shadow-sm border-transparent"
                    : "text-teal-50 hover:text-white hover:bg-teal-700/50 border-white"
                }`}
              >
                {type === "All" ? "Davranış kaydı" : type === "Olumlu" ? "Kayıt Listesi" : "İstatistikler"}
              </button>
            ))}
            <div className="h-6 w-[1px] bg-teal-800/40 self-center mx-1 shrink-0" />
            <button
              onClick={() => {
                const baseUrl = (window.location.origin + window.location.pathname).replace("ais-dev", "ais-pre");
                const urls = allTeachersList.map(t => ({
                  name: t.name,
                  url: `${baseUrl}?teacher=${encodeURIComponent(t.name)}`
                }));
                setTeacherLinkGeneratedUrls(urls);
                setIsTeacherLinkModalOpen(true);
              }}
              className="flex-none flex items-center justify-center px-4 text-[11px] font-bold rounded-xl transition-all cursor-pointer border border-white text-center whitespace-nowrap h-[40px] text-teal-50 hover:text-white hover:bg-teal-700/50"
            >
              Öğretmen Linki
            </button>
            {filterType === "All" && (
              <>
                <div className="h-6 w-[1px] bg-teal-800/40 self-center mx-1 shrink-0" />
                <button
                  onClick={() => {
                    const preSelectedStudents: any[] = [];
                    const preSelectedComplainants: any[] = [];
                    let initialDescription = "";
                    let initialSanction = "Kınama";

                    selectedRecordIdsForTutanak.forEach(id => {
                      const match = records.find(r => r.id === id);
                      if (match) {
                        if (match.description) {
                          if (initialDescription) {
                            initialDescription += "\n" + match.description;
                          } else {
                            initialDescription = match.description;
                          }
                        }
                        if (match.complaintRegulationArticle) {
                          initialSanction = match.complaintRegulationArticle;
                        } else if (match.sanctionType) {
                          initialSanction = match.sanctionType;
                        } else if (match.behaviorSanctionType) {
                          initialSanction = match.behaviorSanctionType;
                        }

                        // Add accused
                        if (match.studentsList && match.studentsList.length > 0) {
                          match.studentsList.forEach(std => {
                            preSelectedStudents.push({
                              id: std.id,
                              name: std.name,
                              classroom: std.classroom || "Belirtilmedi",
                              number: std.number || "Belirtilmedi",
                              behavior: match.behaviorName,
                            });
                          });
                        } else {
                          preSelectedStudents.push({
                            id: match.studentId,
                            name: match.studentName,
                            classroom: match.studentClassroom || "Belirtilmedi",
                            number: match.studentNumber || "Belirtilmedi",
                            behavior: match.behaviorName,
                          });
                        }

                        // Add complainants
                        if (match.complainantStudents && match.complainantStudents.length > 0) {
                          match.complainantStudents.forEach(cStd => {
                            if (!preSelectedComplainants.some(c => c.id === cStd.id)) {
                              preSelectedComplainants.push({
                                id: cStd.id,
                                name: cStd.name,
                                classroom: cStd.classroom || "Belirtilmedi",
                                number: cStd.number || "Belirtilmedi"
                              });
                            }
                          });
                        }
                      }
                    });

                    setTutanakStudents(preSelectedStudents);
                    setTutanakTeachers([]);

                    setComplaintComplainants(preSelectedComplainants);
                    setComplaintAccused(preSelectedStudents);
                    setComplaintSanction(initialSanction);
                    setComplaintDescription(initialDescription);
                    setComplaintComplainantSearchQuery("");
                    setComplaintAccusedSearchQuery("");

                    setIsTutanakModalOpen(true);
                  }}
                  className="ml-auto flex-none flex items-center justify-center gap-1.5 px-4 text-[11px] font-bold rounded-xl transition-all cursor-pointer bg-[#8b5a2b] hover:bg-[#a06833] text-white shadow-sm border border-transparent h-[40px] whitespace-nowrap font-sans"
                  title="Davranış Tespit Tutanağı Oluştur"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Tutanak / Dilekçe Oluştur
                </button>
              </>
            )}
          </div>

          <div className="shrink-0 flex items-center">
            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-teal-600 hover:bg-teal-700 water-ripple-hover text-white font-bold text-xs px-5 rounded-2xl cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-teal-600/10 hover:scale-[1.01] transition-all whitespace-nowrap h-[52px]"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Yeni Davranış Girişi</span>
            </button>
          </div>
        </div>
      )}

      {filterType === "Davranışlar / Ödüller - Yaptırımlar" ? (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm flex flex-col min-h-[500px]">
          <div className="flex items-center gap-4 p-6 border-b border-slate-100 bg-slate-50">
            {["Davranışlar", "Ödüller"].map(tab => (
              <button
                key={tab}
                onClick={() => setSettingsTab(tab as any)}
                className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${settingsTab === tab ? "bg-teal-600 text-white shadow-md shadow-teal-600/20" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"}`}
              >
                {tab === "Davranışlar" ? "Olumsuz davranışlar" : "Olumlu davranışlar"}
              </button>
            ))}
          </div>
          
          <div className="p-6 lg:p-8 flex-1">
            {settingsTab === "Davranışlar" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <h3 className="text-lg font-bold text-slate-800">Davranış Listesi</h3>
                  <div className="flex items-center gap-2">
                    {customBehaviors.length > 0 && (
                      <button
                        onClick={async () => {
                          if (confirm("Sistemdeki TÜM davranışları silmek istediğinize emin misiniz? Bu işlem geri alınamaz.")) {
                            setCustomBehaviors([]);
                            await safeStorage.setItem("customBehaviors", []);
                          }
                        }}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs px-4 py-2.5 rounded-xl transition-colors flex items-center gap-2"
                      >
                        <Trash2 className="w-4 h-4" />
                        Tümünü Sil
                      </button>
                    )}
                    <button
                      onClick={() => setIsBehaviorModalOpen(true)}
                      className="bg-teal-50 hover:bg-teal-100 text-teal-700 font-bold text-xs px-4 py-2.5 rounded-xl transition-colors flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Davranış Ekle
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
                  <table className="w-full text-left border-collapse min-w-[750px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-xs font-black uppercase tracking-wider">
                        <th className="px-6 py-4">Davranış Adı</th>
                        <th className="px-6 py-4">Yönetmelik Maddesi</th>
                        <th className="px-6 py-4">Yaptırım Türü</th>
                        <th className="px-6 py-4">Yönetmelik Bilgisi</th>
                        <th className="px-6 py-4 text-right">İşlemler</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs font-semibold">
                      {[...customBehaviors].sort((a, b) => {
                        const pA = a.paragraph || "";
                        const pB = b.paragraph || "";
                        if (!pA && pB) return 1;
                        if (pA && !pB) return -1;
                        return pA.localeCompare(pB, "tr", { numeric: true, sensitivity: "base" });
                      }).map(b => (
                        <tr key={b.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4 font-bold text-slate-900">
                            <div className="flex items-center gap-2">
                              <span className={`w-2.5 h-2.5 rounded-full ${b.type === 'Olumlu' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]' : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.4)]'}`} />
                              <span>{b.name}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-slate-600 max-w-xs break-words font-medium text-[11px]">
                            {b.content || <span className="text-slate-400 italic font-normal">-</span>}
                          </td>
                          <td className="px-6 py-4 text-slate-700">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-slate-800">{b.sanctionType || <span className="text-slate-400 italic font-normal">-</span>}</span>
                              {b.points !== undefined && b.points !== "" && (
                                <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${Number(b.points) < 0 ? 'text-rose-600 bg-rose-50' : 'text-emerald-600 bg-emerald-50'}`}>
                                  {b.points > 0 ? `+${b.points}` : b.points} Puan
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-slate-600 font-medium text-[11px]">
                            {b.regulationName ? (
                              <div className="space-y-0.5">
                                <div className="text-slate-800 font-bold">{b.regulationName}</div>
                                <div className="text-slate-500 font-medium">
                                  {b.article}. madde {b.paragraph ? `- ${b.paragraph}` : ''}
                                </div>
                              </div>
                            ) : (
                              <span className="text-slate-400 italic font-normal">-</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 shrink-0">
                              <button
                                onClick={() => {
                                  setEditingBehaviorId(b.id);
                                  setNewBehaviorType(b.type);
                                  setNewBehaviorRegName(b.regulationName || "Ortaöğretim Kurumları Yönetmeliği");
                                  setNewBehaviorArticle(b.article || "164");
                                  setNewBehaviorParagraph(b.paragraph || "");
                                  setNewBehaviorSanctionType(b.sanctionType || "Kınama");
                                  setNewBehaviorPoints(b.points !== undefined ? b.points : "");
                                  setNewBehaviorRegContent(b.content || "");
                                  setNewBehaviorInputName(b.name);
                                  setIsBehaviorModalOpen(true);
                                }}
                                className="p-1.5 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                                title="Düzenle"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={async () => {
                                  if (confirm("Bu davranışı silmek istediğinize emin misiniz?")) {
                                    const updated = customBehaviors.filter(cb => cb.id !== b.id);
                                    setCustomBehaviors(updated);
                                    await safeStorage.setItem("customBehaviors", updated);
                                  }
                                }}
                                className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                                title="Sil"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {customBehaviors.length === 0 && (
                        <tr>
                          <td colSpan={5} className="text-center py-12 text-slate-400 italic font-medium bg-slate-50/50">
                            Kayıtlı davranış bulunmuyor.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {settingsTab === "Ödüller" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-800">Ödül Listesi</h3>
                  <button
                    onClick={() => setIsRewardModalOpen(true)}
                    className="bg-teal-50 hover:bg-teal-100 text-teal-700 font-bold text-xs px-4 py-2 rounded-xl transition-colors flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Ödül Ekle
                  </button>
                </div>
                <div className="space-y-3">
                  {rewards.map(reward => (
                    <div key={reward.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-slate-800">{reward.name}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-emerald-600 font-bold text-sm bg-emerald-50 px-2 py-1 rounded-lg">+{reward.points} Puan</span>
                          <button
                            onClick={async () => {
                              if (confirm("Bu ödülü silmek istediğinize emin misiniz?")) {
                                const updated = rewards.filter(r => r.id !== reward.id);
                                setRewards(updated);
                                await safeStorage.setItem("rewards", updated);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="text-xs text-slate-500 font-medium">İlişkili Davranışlar:</div>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {reward.behaviorIds.map(bid => {
                          const b = customBehaviors.find(cb => cb.id === bid);
                          return b ? <span key={bid} className="bg-white border border-slate-200 px-2 py-1 rounded text-xs text-slate-600">{b.name}</span> : null;
                        })}
                      </div>
                    </div>
                  ))}
                  {rewards.length === 0 && <div className="text-sm text-slate-500 italic">Kayıtlı ödül yok.</div>}
                </div>
              </div>
            )}

            {settingsTab === "Yaptırımlar" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-800">Yaptırım Listesi (Yönetmelik)</h3>
                  <button
                    onClick={() => setIsSanctionModalOpen(true)}
                    className="bg-teal-50 hover:bg-teal-100 text-teal-700 font-bold text-xs px-4 py-2 rounded-xl transition-colors flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Yaptırım Ekle
                  </button>
                </div>
                <div className="space-y-4">
                  {sanctions.map(sanction => (
                    <div key={sanction.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-2 border-b border-slate-200 pb-3">
                        <div>
                          <div className="font-bold text-slate-800">{sanction.regulationName}</div>
                          <div className="text-sm text-rose-600 font-medium mt-0.5 flex flex-wrap items-center gap-2">
                            <span>Madde {sanction.article} - Fıkra {sanction.paragraph}</span>
                            {sanction.sanctionType && sanction.sanctionType !== "Belirtilmedi" && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                {sanction.sanctionType}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={async () => {
                            if (confirm("Bu yaptırımı silmek istediğinize emin misiniz?")) {
                              const updated = sanctions.filter(s => s.id !== sanction.id);
                              setSanctions(updated);
                              await safeStorage.setItem("sanctions", updated);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors shrink-0"
                          title="Sil"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="text-sm text-slate-700 leading-relaxed bg-white p-3 rounded-lg border border-slate-100">
                        {sanction.content}
                      </div>
                      <div>
                        <div className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-2">İlişkili Olumsuz Davranışlar</div>
                        <div className="flex flex-wrap gap-2">
                          {sanction.behaviorIds.map(bid => {
                            const b = customBehaviors.find(cb => cb.id === bid);
                            return b ? <span key={bid} className="bg-rose-50 border border-rose-100 px-2 py-1 rounded text-xs font-semibold text-rose-700">{b.name}</span> : null;
                          })}
                          {sanction.behaviorIds.length === 0 && <span className="text-xs text-slate-400 italic">Eşleştirilmiş davranış yok</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                  {sanctions.length === 0 && <div className="text-sm text-slate-500 italic">Kayıtlı yaptırım (yönetmelik) yok.</div>}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm p-4 flex flex-col md:flex-row gap-4 items-center">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Öğrenci adı, soyadı veya numarası ile ara..."
                value={recordSearchQuery}
                onChange={(e) => setRecordSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50"
              />
            </div>
            <div className="flex items-center gap-2 w-full md:w-auto">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <span className="text-xs font-bold text-slate-500">Başlangıç:</span>
                <input
                  type="date"
                  value={recordStartDate}
                  onChange={(e) => setRecordStartDate(e.target.value)}
                  className="bg-transparent text-sm focus:outline-none text-slate-700"
                />
              </div>
              <span className="text-slate-400">-</span>
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <span className="text-xs font-bold text-slate-500">Bitiş:</span>
                <input
                  type="date"
                  value={recordEndDate}
                  onChange={(e) => setRecordEndDate(e.target.value)}
                  className="bg-transparent text-sm focus:outline-none text-slate-700"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            {filteredRecords.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-slate-500 font-medium">Davranış kaydı bulunamadı.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredRecords.map((record) => (
                <div key={record.id} className="p-4 md:p-6 flex flex-col md:flex-row md:items-center gap-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-2 md:w-32 shrink-0">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-bold text-slate-600">{new Date(record.date).toLocaleDateString('tr-TR')}</span>
                  </div>
                  
                  <div className="flex-1 flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                    <div className="flex flex-col gap-1 md:w-1/3 shrink-0">
                      <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                        {record.recordReason === "Şikayet" ? "Şikayet Edilenler" : "Öğrenciler"}
                      </div>
                      {record.studentsList && record.studentsList.length > 0 ? (
                        record.studentsList.map((std, idx) => (
                          <div key={idx} className="font-bold text-slate-800 flex items-center gap-2 flex-wrap">
                            <span className="text-sm">{std.name}</span>
                            <span className="text-[10px] font-medium bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-md">
                              {std.classroom} - {std.number}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="font-bold text-slate-800 flex items-center gap-2 flex-wrap">
                          <span className="text-sm">{record.studentName}</span>
                          <span className="text-[10px] font-medium bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-md">
                            {record.studentClassroom} - {record.studentNumber}
                          </span>
                        </div>
                      )}

                      {/* Display complainant students if this is a Şikayet */}
                      {record.recordReason === "Şikayet" && (
                        <div className="mt-2 pt-1.5 border-t border-slate-100">
                          <div className="text-[10px] font-black uppercase text-teal-600 tracking-wider flex items-center gap-1 mb-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                            Şikayetçi olanlar
                          </div>
                          {record.complainantStudents && record.complainantStudents.length > 0 ? (
                            <div className="space-y-1">
                              {record.complainantStudents.map((cStd, cIdx) => (
                                <div key={cIdx} className="font-bold text-teal-800 text-xs flex items-center gap-1.5 flex-wrap">
                                  <span>{cStd.name}</span>
                                  <span className="text-[9px] font-medium bg-teal-50 text-teal-600 px-1 rounded-sm">
                                    {cStd.classroom} - {cStd.number}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400 italic">Şikayetçi seçilmedi</span>
                          )}
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1 flex flex-col md:flex-row md:items-center gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Heart className={`w-4 h-4 shrink-0 ${record.behaviorType === 'Olumsuz' ? 'text-red-500' : record.behaviorType === 'Olumlu' ? 'text-slate-800' : 'text-amber-500'}`} />
                        <span className={`text-sm font-bold ${record.behaviorType === 'Olumsuz' ? 'text-red-600' : record.behaviorType === 'Olumlu' ? 'text-slate-900' : 'text-amber-600'}`}>
                          {record.behaviorName}
                          {record.sanctionType && <span className="text-xs ml-2 text-rose-500 bg-rose-50 px-2 py-0.5 rounded-full font-bold border border-rose-200">Yaptırım: {record.sanctionType}</span>}
                        </span>
                        {record.notePrepared ? (
                          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0 border ${
                            record.sentTo === "Uyarı Bildirimi"
                              ? "text-yellow-800 bg-yellow-100 border-yellow-300 animate-pulse-subtle"
                              : "text-indigo-700 bg-indigo-50 border-indigo-200"
                          }`}>
                            Sevk Edilen Yer: {record.sentTo || "Disiplin İşlemi"}
                          </span>
                        ) : (
                          <span className="text-[11px] font-bold text-slate-500 bg-slate-50 border border-slate-200 px-2.5 py-0.5 rounded-full shrink-0">
                            Gönderim: Beklemede
                          </span>
                        )}
                      </div>
                      {record.description && (
                        <span className="text-xs text-slate-500 italic truncate max-w-xs mt-1 md:mt-0 md:ml-2">{record.description}</span>
                      )}
                    </div>
                  </div>

                  <div className="md:w-auto shrink-0 flex items-center justify-between md:justify-end gap-2 mt-2 md:mt-0">
                    <button
                      onClick={() => handleSendWhatsAppInline(record)}
                      disabled={record.messageSent}
                      className={`p-2 rounded-xl transition-colors shrink-0 ${record.messageSent ? 'text-slate-300 cursor-not-allowed' : 'text-[#25D366] hover:bg-[#25D366]/10'}`}
                      title="WhatsApp'tan Gönder"
                    >
                      <MessageCircle className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => {
                        const stdsList: Student[] = [];
                        if (record.studentsList && record.studentsList.length > 0) {
                          record.studentsList.forEach(item => {
                            const found = students.find(s => s.id === item.id);
                            if (found) {
                              stdsList.push(found);
                            } else {
                              stdsList.push({
                                id: item.id,
                                name: item.name,
                                classroom: item.classroom,
                                phone: "",
                                parentName: "",
                                parentPhone: "",
                                status: "Aktif",
                                registerDate: "",
                                avatar: ""
                              } as Student);
                            }
                          });
                        } else {
                          const found = students.find(s => s.id === record.studentId);
                          if (found) {
                            stdsList.push(found);
                          } else {
                            stdsList.push({
                              id: record.studentId,
                              name: record.studentName,
                              classroom: record.studentClassroom,
                              phone: "",
                              parentName: "",
                              parentPhone: "",
                              status: "Aktif",
                              registerDate: "",
                              avatar: ""
                            } as Student);
                          }
                        }
                        setSelectedStudentsList(stdsList);
                        setSelectedStudent(stdsList[0] || null);
                        setIsJointBehavior(stdsList.length > 1);
                        
                        const complainantsList: Student[] = [];
                        if (record.complainantStudents && record.complainantStudents.length > 0) {
                          record.complainantStudents.forEach(item => {
                            const found = students.find(s => s.id === item.id);
                            if (found) {
                              complainantsList.push(found);
                            } else {
                              complainantsList.push({
                                id: item.id,
                                name: item.name,
                                classroom: item.classroom,
                                phone: "",
                                parentName: "",
                                parentPhone: "",
                                status: "Aktif",
                                registerDate: "",
                                avatar: ""
                              } as Student);
                            }
                          });
                        }
                        setSelectedComplainantsList(complainantsList);
                        setRecordReason(record.recordReason || "Tutanak");
                        setComplaintRegulationArticle(record.complaintRegulationArticle || "");

                        setBehaviorType(record.behaviorType);
                        setBehaviorName(record.behaviorName);
                        setBehaviorSanctionType(record.sanctionType);
                        setDate(record.date);
                        setDescription(record.description || "");
                        setEditingRecordId(record.id);
                        setIsModalOpen(true);
                      }}
                      className="p-2 text-teal-600 hover:bg-teal-50 rounded-xl transition-colors shrink-0"
                      title="Düzenle"
                    >
                      <Pencil className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => deleteRecord(record.id)}
                      className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-colors shrink-0"
                      title="Sil"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                    {record.notePrepared ? (
                      <div className="p-2 text-emerald-600 bg-emerald-50 rounded-xl" title="İşlem İçin Gönderildi">
                        <Check className="w-5 h-5" />
                      </div>
                    ) : (
                      <button
                        onClick={() => handleSendForProcessing(record)}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors shrink-0"
                        title="İşlem İçin Gönder"
                      >
                        <Send className="w-5 h-5" />
                      </button>
                    )}
                    
                    {/* Tutanak İçin Seç Tik Alanı */}
                    {record.behaviorType === "Olumsuz" && (() => {
                      const hasJointTutanakSelected = selectedRecordIdsForTutanak.some(id => {
                        const r = records.find(rec => rec.id === id);
                        return r && r.studentsList && r.studentsList.length > 1;
                      });
                      const hasAnyTutanakSelected = selectedRecordIdsForTutanak.length > 0;
                      const isRecordJoint = record.studentsList && record.studentsList.length > 1;
                      const isSelected = selectedRecordIdsForTutanak.includes(record.id);
                      const isTutanakDisabled = !isSelected && (
                        hasJointTutanakSelected || 
                        (hasAnyTutanakSelected && isRecordJoint)
                      );

                      return (
                        <div className={`flex items-center gap-1.5 shrink-0 bg-emerald-50 border border-emerald-200 p-1.5 rounded-xl h-[40px] ml-1 transition-opacity ${
                          isTutanakDisabled ? "opacity-40 cursor-not-allowed select-none pointer-events-none" : ""
                        }`}>
                          <button
                            disabled={isTutanakDisabled}
                            onClick={() => toggleSelectRecordForTutanak(record.id)}
                            className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                              isSelected
                                ? "bg-emerald-600 border-emerald-700 text-white shadow-sm"
                                : "bg-white border-emerald-300 text-transparent hover:border-emerald-400"
                            }`}
                            title={isSelected ? "Seçimi Kaldır" : isTutanakDisabled ? "Diğer seçimlerle uyumsuz" : (record.recordReason === "Şikayet" ? "Şikayet Dilekçesi için Seç" : "Tutanak için Seç")}
                          >
                            <Check className={`w-3.5 h-3.5 stroke-[3px] ${isSelected ? "block" : "hidden"}`} />
                          </button>
                          <span className="text-[10px] font-bold text-emerald-800 select-none px-1">
                            {record.recordReason === "Şikayet" ? "Şikayet Dilekçesi" : "Tutanak"}
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        </div>
      )}

      {/* Öğretmen Linki Modal */}
      {isTeacherLinkModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl flex flex-col p-6 animate-fade-in">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Link className="w-5 h-5 text-teal-600" />
                Öğretmen Özel Link Oluştur
              </h3>
              <button
                onClick={() => {
                  setIsTeacherLinkModalOpen(false);
                  setTeacherLinkSelectedTeacher("");
                  setTeacherLinkSelectedBehavior("");
                  setTeacherLinkGeneratedUrl("");
                  setTeacherLinkGeneratedUrls([]);
                }}
                className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              {teacherLinkGeneratedUrls.length > 0 ? (
                <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl space-y-3 animate-slide-up max-h-[60vh] overflow-y-auto">
                  <div className="flex items-center justify-between sticky top-0 bg-teal-50 pb-2 z-10">
                    <p className="text-xs font-bold text-teal-800">Tüm Öğretmenler İçin Linkler ({teacherLinkGeneratedUrls.length})</p>
                    <button
                      onClick={() => {
                        const allLinksText = teacherLinkGeneratedUrls.map(u => `${u.name}:\n${u.url}`).join("\n\n");
                        navigator.clipboard.writeText(allLinksText);
                        alert("Tüm linkler kopyalandı!");
                      }}
                      className="bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer shadow-sm"
                    >
                      Tümünü Kopyala
                    </button>
                  </div>
                  <div className="space-y-3">
                    {teacherLinkGeneratedUrls.map((item, i) => (
                      <div key={i} className="space-y-1">
                        <p className="text-[11px] font-semibold text-slate-700">{item.name}</p>
                        <div className="flex gap-2">
                          <input 
                            type="text" 
                            readOnly 
                            value={item.url} 
                            className="flex-1 bg-white border border-teal-200 rounded-lg px-3 py-1.5 text-[10px] text-slate-600 outline-none"
                          />
                          <button 
                            onClick={() => {
                              navigator.clipboard.writeText(item.url);
                              alert(`${item.name} için link kopyalandı!`);
                            }}
                            className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 rounded-lg text-[10px] font-bold cursor-pointer shrink-0"
                          >
                            Kopyala
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-slate-500 text-sm font-medium">
                  Öğretmen listesi bulunamadı.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-5xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 shrink-0 sticky top-0 bg-white/95 backdrop-blur z-10">
              <div className="flex flex-wrap items-center gap-4">
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-teal-600" />
                  Yeni Davranış Girişi
                </h3>
                {/* Kayıt sebebi açılır butonu */}
                <div className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
                  <span className="text-xs font-bold text-slate-600">Kayıt Sebebi:</span>
                  <select
                    value={recordReason}
                    onChange={(e) => setRecordReason(e.target.value as "Tutanak" | "Şikayet")}
                    className="bg-transparent text-xs font-bold text-teal-700 focus:outline-none cursor-pointer border-0 p-0 pr-1"
                  >
                    <option value="Tutanak">Tutanak</option>
                    <option value="Şikayet">Şikayet</option>
                  </select>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Complainant Selection section (only shown if recordReason is Şikayet) */}
              {recordReason === "Şikayet" && (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-3">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-teal-500" />
                    Şikayetçi Öğrenci Seçimi (Birden fazla seçebilirsiniz)
                  </label>
                  
                  {/* Complainant Search Input */}
                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Şikayetçi öğrenci eklemek için arayın (Ad Soyadı veya Okul No)..."
                        value={complainantSearchQuery}
                        onChange={(e) => setComplainantSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                      />
                    </div>
                    {complainantSearchQuery.length > 1 && (
                      <div className="border border-slate-200 rounded-xl overflow-hidden max-h-40 overflow-y-auto relative z-30 bg-white shadow-lg">
                        {filteredComplainants.length > 0 ? (
                          filteredComplainants
                            .filter(student => !selectedComplainantsList.some(s => s.id === student.id))
                            .map(student => (
                              <button
                                type="button"
                                key={student.id}
                                onClick={() => {
                                  setSelectedComplainantsList([...selectedComplainantsList, student]);
                                  setComplainantSearchQuery("");
                                }}
                                className="w-full text-left px-4 py-3 hover:bg-teal-50 border-b border-slate-100 last:border-0 text-sm flex items-center justify-between transition-colors cursor-pointer"
                              >
                                <span className="font-semibold text-slate-800">{student.name}</span>
                                <span className="text-xs text-slate-500 font-medium">{student.classroom} - {student.id}</span>
                              </button>
                            ))
                        ) : (
                          <div className="px-4 py-3 text-sm text-slate-500">Öğrenci bulunamadı.</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Selected Complainants List */}
                  {selectedComplainantsList.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {selectedComplainantsList.map((student) => (
                        <div key={student.id} className="flex items-center gap-2 pl-3 pr-1.5 py-1.5 bg-teal-50 border border-teal-200 rounded-xl animate-fade-in">
                          <div className="w-6 h-6 bg-teal-100 text-teal-700 rounded-lg flex items-center justify-center font-bold text-xs">
                            {student.name.charAt(0)}
                          </div>
                          <div className="text-left">
                            <div className="font-bold text-teal-900 text-xs">{student.name}</div>
                            <div className="text-[10px] text-teal-700 font-medium">{student.classroom} - {student.id}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedComplainantsList(selectedComplainantsList.filter(s => s.id !== student.id));
                            }}
                            className="text-teal-600 hover:bg-teal-200 p-1 rounded-lg transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Regulation Article Selection */}
                  <div className="pt-2">
                    <label className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                      <span className="w-2 h-2 rounded-full bg-teal-500" />
                      Şikayet Konusu Yönetmelik Maddesi
                    </label>
                    <select
                      value={complaintRegulationArticle}
                      onChange={(e) => setComplaintRegulationArticle(e.target.value)}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50 text-slate-700 font-medium"
                    >
                      <option value="">Belirtilmedi</option>
                      {Array.from(new Set(customBehaviors.filter(b => b.article).map(b => `Madde ${b.article}`))).map((articleText, idx) => (
                        <option key={idx} value={articleText}>{articleText}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Top Row: Student, Date */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Student Search & Selection */}
                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {recordReason === "Şikayet" ? "Şikayet Edilen Öğrenci Seçimi (Birden fazla seçebilirsiniz)" : "Öğrenci Seçimi (Birden fazla seçebilirsiniz)"}
                  </label>
                  
                  {/* Search Input */}
                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Öğrenci eklemek için arayın (Ad Soyadı veya Okul No)..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                      />
                    </div>
                    {searchQuery.length > 1 && (
                      <div className="border border-slate-200 rounded-xl overflow-hidden max-h-40 overflow-y-auto relative z-20 bg-white shadow-lg">
                        {filteredStudents.length > 0 ? (
                          filteredStudents
                            .filter(student => !selectedStudentsList.some(s => s.id === student.id))
                            .map(student => (
                              <button
                                type="button"
                                key={student.id}
                                onClick={() => {
                                  const newList = [...selectedStudentsList, student];
                                  setSelectedStudentsList(newList);
                                  if (!selectedStudent) {
                                    setSelectedStudent(student);
                                  }
                                  if (newList.length > 1) {
                                    setIsJointBehavior(true);
                                  }
                                  setSearchQuery("");
                                }}
                                className="w-full text-left px-4 py-3 hover:bg-teal-50 border-b border-slate-100 last:border-0 text-sm flex items-center justify-between transition-colors cursor-pointer"
                              >
                                <span className="font-semibold text-slate-800">{student.name}</span>
                                <span className="text-xs text-slate-500 font-medium">{student.classroom} - {student.id}</span>
                              </button>
                            ))
                        ) : (
                          <div className="px-4 py-3 text-sm text-slate-500">Öğrenci bulunamadı.</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Selected Students Grid/List */}
                  {selectedStudentsList.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {selectedStudentsList.map((student) => (
                        <div key={student.id} className="flex items-center gap-2 pl-3 pr-1.5 py-1.5 bg-teal-50 border border-teal-200 rounded-xl animate-fade-in">
                          <div className="w-6 h-6 bg-teal-100 text-teal-700 rounded-lg flex items-center justify-center font-bold text-xs">
                            {student.name.charAt(0)}
                          </div>
                          <div className="text-left">
                            <div className="font-bold text-teal-900 text-xs">{student.name}</div>
                            <div className="text-[10px] text-teal-700 font-medium">{student.classroom} - {student.id}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const updatedList = selectedStudentsList.filter(s => s.id !== student.id);
                              setSelectedStudentsList(updatedList);
                              setSelectedStudent(updatedList[0] || null);
                              if (updatedList.length <= 1) {
                                setIsJointBehavior(false);
                              }
                            }}
                            className="text-teal-600 hover:bg-teal-200 p-1 rounded-lg transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tarih</label>
                  <div className="relative">
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full appearance-none pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                    />
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Behavior Selection and Joint Checkbox */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                <div className="md:col-span-2 space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Davranış Seçimi</label>
                  {!behaviorName ? (
                    <div className="space-y-3">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Davranış ara..."
                          value={behaviorSearchQuery}
                          onChange={(e) => setBehaviorSearchQuery(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                        />
                      </div>
                      {behaviorSearchQuery.length > 0 && (
                        <div className="border border-slate-200 rounded-xl overflow-hidden max-h-40 overflow-y-auto relative z-30 bg-white shadow-lg">
                          {filteredBehaviorsForSelect.length > 0 ? (
                            filteredBehaviorsForSelect.map(behavior => (
                              <button
                                type="button"
                                key={behavior.id}
                                onClick={() => {
                                  setBehaviorType(behavior.type);
                                  setBehaviorName(behavior.name);
                                  setBehaviorSanctionType(behavior.sanctionType);
                                }}
                                className="w-full text-left px-4 py-3 hover:bg-teal-50 border-b border-slate-100 last:border-0 text-sm flex flex-col gap-1 transition-colors cursor-pointer"
                              >
                                <div className="flex items-center justify-between w-full">
                                  <span className="font-semibold text-slate-800">{behavior.name}</span>
                                  <span className={`text-xs font-bold px-2 py-1 rounded-md shrink-0 ${
                                    behavior.type === 'Olumlu' ? 'bg-emerald-100 text-emerald-700' :
                                    behavior.type === 'Olumsuz' ? 'bg-rose-100 text-rose-700' :
                                    'bg-blue-100 text-blue-700'
                                  }`}>{behavior.type}</span>
                                </div>
                                {behavior.article && (
                                  <div className="text-[10px] text-slate-500 font-medium">Madde {behavior.article}: {behavior.content}</div>
                                )}
                              </button>
                            ))
                          ) : (
                            <div className="px-4 py-3 text-sm text-slate-500">Davranış bulunamadı.</div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-3 bg-teal-50 border border-teal-200 rounded-xl h-[54px]">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold shrink-0 ${
                          behaviorType === 'Olumlu' ? 'bg-emerald-100 text-emerald-700' :
                          behaviorType === 'Olumsuz' ? 'bg-rose-100 text-rose-700' :
                          'bg-blue-100 text-blue-700'
                        }`}>
                          {behaviorType.charAt(0)}
                        </div>
                        <div className="truncate">
                          <div className="font-bold text-teal-900 text-sm truncate">{behaviorName}</div>
                          <div className="text-xs text-teal-700 font-medium truncate">{behaviorType} {behaviorSanctionType ? `(${behaviorSanctionType})` : ''}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setBehaviorName("");
                          setBehaviorSanctionType(undefined);
                        }}
                        className="text-teal-600 hover:bg-teal-200 p-2 rounded-lg transition-colors text-xs font-bold shrink-0 cursor-pointer"
                      >
                        Değiştir
                      </button>
                    </div>
                  )}
                </div>

                {/* Joint Behavior Checkbox */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Davranış İlişkisi</label>
                  <label className={`flex items-center gap-3 px-4 py-3 border rounded-xl cursor-pointer select-none transition-all h-[54px] ${
                    isJointBehavior 
                      ? "bg-teal-50/50 border-teal-200 shadow-sm" 
                      : "bg-slate-50/50 border-slate-200 hover:bg-slate-50"
                  }`}>
                    <input
                      type="checkbox"
                      checked={isJointBehavior}
                      onChange={(e) => setIsJointBehavior(e.target.checked)}
                      className="w-4 h-4 text-teal-600 border-slate-300 rounded focus:ring-teal-500 cursor-pointer"
                    />
                    <div className="text-left">
                      <span className="text-xs font-bold text-slate-800 block">Ortak Davranış</span>
                      <span className="text-[10px] text-slate-500 block leading-tight">Birlikte işlendi / Tek kayıt</span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Açıklama <span className="text-slate-400 font-normal normal-case">(İsteğe Bağlı)</span></label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Davranışla ilgili eklemek istedikleriniz..."
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50 min-h-[100px] resize-y"
                />
              </div>

            </div>

            <div className="p-6 border-t border-slate-100 flex items-center justify-end gap-3 bg-slate-50 shrink-0 sticky bottom-0 z-10">
              <button
                onClick={closeModal}
                className="px-6 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-200 transition-colors"
              >
                İptal
              </button>
              <button
                onClick={saveRecord}
                disabled={!selectedStudent || !behaviorName}
                className="px-6 py-2.5 rounded-xl font-bold text-sm bg-teal-600 hover:bg-teal-700 text-white shadow-md shadow-teal-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                {isTeacherLinkView ? "Kaydet & Bildir" : "Kaydet"}
              </button>
            </div>
          </div>
        </div>
      )}
      {isBehaviorModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 shrink-0">
              <h3 className="text-lg font-extrabold text-slate-800">
                {editingBehaviorId ? "Davranış Tanımını Düzenle" : "Yönetmelik ve Davranış Tanımlama"}
              </h3>
              <button
                onClick={() => {
                  setIsBehaviorModalOpen(false);
                  setEditingBehaviorId(null);
                  setNewBehaviorRegName("Ortaöğretim Kurumları Yönetmeliği");
                  setNewBehaviorArticle("164");
                  setNewBehaviorParagraph("");
                  setNewBehaviorSanctionType("Kınama");
                  setNewBehaviorPoints("");
                  setNewBehaviorRegContent("");
                  setNewBehaviorInputName("");
                  setNewBehaviorNamesList([]);
                }}
                className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Davranış Türü</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewBehaviorType("Olumlu")}
                    className={`py-2 rounded-xl text-sm font-bold border transition-colors ${newBehaviorType === "Olumlu" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"}`}
                  >
                    Olumlu
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewBehaviorType("Olumsuz")}
                    className={`py-2 rounded-xl text-sm font-bold border transition-colors ${newBehaviorType === "Olumsuz" ? "bg-rose-50 text-rose-700 border-rose-200" : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"}`}
                  >
                    Olumsuz
                  </button>
                </div>
              </div>

              {/* Regulation Fields */}
              <div className="space-y-3 p-4 bg-slate-50/50 rounded-2xl border border-slate-100">
                <h4 className="text-xs font-black text-teal-700 uppercase tracking-wider">1. Yönetmelik Maddesi Bilgileri</h4>
                
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600">Yönetmelik Adı</label>
                  <input
                    type="text"
                    value={newBehaviorRegName}
                    onChange={e => setNewBehaviorRegName(e.target.value)}
                    placeholder="Örn: Ortaöğretim Kurumları Yönetmeliği"
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600">Madde</label>
                    <input
                      type="text"
                      value={newBehaviorArticle}
                      onChange={e => setNewBehaviorArticle(e.target.value)}
                      placeholder="Örn: 164"
                      className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600">Fıkra</label>
                    <input
                      type="text"
                      value={newBehaviorParagraph}
                      onChange={e => setNewBehaviorParagraph(e.target.value)}
                      placeholder="Örn: 1-a"
                      className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-slate-600">Yaptırım Türü</label>
                    <div className="relative">
                      <select
                        value={newBehaviorSanctionType}
                        onChange={e => setNewBehaviorSanctionType(e.target.value)}
                        className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/50 appearance-none pr-10"
                      >
                        <option value="Kınama">Kınama</option>
                        <option value="Okuldan kısa süreli uzaklaştırma">Okuldan kısa süreli uzaklaştırma</option>
                        <option value="Okul değiştirme">Okul değiştirme</option>
                        <option value="Örgün eğitim dışına çıkarma">Örgün eğitim dışına çıkarma</option>
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600">Puan Değeri</label>
                    <input
                      type="number"
                      value={newBehaviorPoints}
                      onChange={e => {
                        const val = e.target.value;
                        setNewBehaviorPoints(val === "" ? "" : Number(val));
                      }}
                      placeholder="Örn: -5"
                      className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600">Metin Kısmı (İçerik)</label>
                  <textarea
                    value={newBehaviorRegContent}
                    onChange={e => setNewBehaviorRegContent(e.target.value)}
                    placeholder="Örn: Okul eşyalarına zarar vermek..."
                    className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/50 min-h-[70px] resize-none"
                  />
                </div>
              </div>

              {editingBehaviorId ? (
                <div className="space-y-3 p-4 bg-slate-50/50 rounded-2xl border border-slate-100">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600">Davranış Adı</label>
                    <input
                      type="text"
                      value={newBehaviorInputName}
                      onChange={e => setNewBehaviorInputName(e.target.value)}
                      placeholder="Örn: Derse geç kalmak"
                      className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3 p-4 bg-slate-50/50 rounded-2xl border border-slate-100">
                  <h4 className="text-xs font-black text-teal-700 uppercase tracking-wider">2. Bu Madde Kapsamına Giren Davranışlar</h4>
                  
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newBehaviorInputName}
                      onChange={e => setNewBehaviorInputName(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const trimmed = newBehaviorInputName.trim();
                          if (trimmed) {
                            if (newBehaviorNamesList.includes(trimmed)) {
                              alert("Bu davranış zaten listeye eklenmiş.");
                              return;
                            }
                            setNewBehaviorNamesList(prev => [...prev, trimmed]);
                            setNewBehaviorInputName("");
                          }
                        }
                      }}
                      placeholder="Davranış adını yazın ve enter veya ekleye basın..."
                      className="flex-1 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const trimmed = newBehaviorInputName.trim();
                        if (trimmed) {
                          if (newBehaviorNamesList.includes(trimmed)) {
                            alert("Bu davranış zaten listeye eklenmiş.");
                            return;
                          }
                          setNewBehaviorNamesList(prev => [...prev, trimmed]);
                          setNewBehaviorInputName("");
                        }
                      }}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-sm transition-colors shrink-0"
                    >
                      Ekle
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {newBehaviorNamesList.map((name, index) => (
                      <div key={index} className="flex items-center justify-between p-2.5 bg-white border border-slate-150 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.01)]">
                        <span className="text-xs font-semibold text-slate-700">{name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm("Bu davranışı listeden silmek istediğinize emin misiniz?")) {
                              setNewBehaviorNamesList(prev => prev.filter((_, i) => i !== index));
                            }
                          }}
                          className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-lg transition-all"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    {newBehaviorNamesList.length === 0 && (
                      <div className="text-[11px] text-slate-400 italic text-center py-2 bg-white/50 border border-dashed border-slate-200 rounded-xl">
                        Henüz hiçbir davranış eklenmedi. Yukarıdan el ile yazıp ekleyebilirsiniz.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="p-6 border-t border-slate-100 flex justify-end gap-3 bg-slate-50 rounded-b-3xl shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsBehaviorModalOpen(false);
                  setNewBehaviorRegName("Ortaöğretim Kurumları Yönetmeliği");
                  setNewBehaviorArticle("164");
                  setNewBehaviorParagraph("");
                  setNewBehaviorSanctionType("Kınama");
                  setNewBehaviorPoints("");
                  setNewBehaviorRegContent("");
                  setNewBehaviorInputName("");
                  setNewBehaviorNamesList([]);
                }}
                className="px-6 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-200 transition-colors"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (editingBehaviorId) {
                    if (!newBehaviorInputName.trim()) {
                      alert("Lütfen davranış adını giriniz.");
                      return;
                    }
                    
                    const updatedBehaviors = customBehaviors.map(b => {
                      if (b.id === editingBehaviorId) {
                        return {
                          ...b,
                          type: newBehaviorType,
                          name: newBehaviorInputName.trim(),
                          regulationName: newBehaviorRegName,
                          article: newBehaviorArticle,
                          paragraph: newBehaviorParagraph,
                          sanctionType: newBehaviorSanctionType,
                          points: newBehaviorPoints ? Number(newBehaviorPoints) : undefined,
                          content: newBehaviorRegContent
                        };
                      }
                      return b;
                    });
                    
                    setCustomBehaviors(updatedBehaviors);
                    await safeStorage.setItem("customBehaviors", updatedBehaviors);
                  } else {
                    if (newBehaviorNamesList.length === 0) {
                      alert("Lütfen en az bir davranış ekleyiniz.");
                      return;
                    }
                    
                    const newBehaviors: CustomBehavior[] = newBehaviorNamesList.map(name => ({
                      id: Math.random().toString(36).substring(2, 9),
                      type: newBehaviorType,
                      name: name,
                      regulationName: newBehaviorRegName,
                      article: newBehaviorArticle,
                      paragraph: newBehaviorParagraph,
                      sanctionType: newBehaviorSanctionType,
                      points: newBehaviorPoints ? Number(newBehaviorPoints) : undefined,
                      content: newBehaviorRegContent
                    }));
                    
                    const updatedBehaviors = [...customBehaviors, ...newBehaviors];
                    setCustomBehaviors(updatedBehaviors);
                    await safeStorage.setItem("customBehaviors", updatedBehaviors);

                    if (newBehaviorType === "Olumsuz") {
                      const behaviorIds = newBehaviors.map(b => b.id);
                      const newSanction: Sanction = {
                        id: Math.random().toString(36).substring(2, 9),
                        regulationName: newBehaviorRegName || "Ortaöğretim Kurumları Yönetmeliği",
                        article: newBehaviorArticle || "Belirtilmedi",
                        paragraph: newBehaviorParagraph || "Belirtilmedi",
                        sanctionType: newBehaviorSanctionType || "Belirtilmedi",
                        content: newBehaviorRegContent || "Gerekçe belirtilmemiş",
                        behaviorIds: behaviorIds
                      };
                      const updatedSanctions = [...sanctions, newSanction];
                      setSanctions(updatedSanctions);
                      await safeStorage.setItem("sanctions", updatedSanctions);
                    }
                  }

                  setIsBehaviorModalOpen(false);
                  setEditingBehaviorId(null);
                  setNewBehaviorRegName("Ortaöğretim Kurumları Yönetmeliği");
                  setNewBehaviorArticle("164");
                  setNewBehaviorParagraph("");
                  setNewBehaviorSanctionType("Kınama");
                  setNewBehaviorPoints("");
                  setNewBehaviorRegContent("");
                  setNewBehaviorInputName("");
                  setNewBehaviorNamesList([]);
                }}
                disabled={!editingBehaviorId && newBehaviorNamesList.length === 0}
                className="px-6 py-2.5 rounded-xl font-bold text-sm bg-teal-600 hover:bg-teal-700 text-white shadow-md shadow-teal-600/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}

      {isRewardModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-800">Yeni Ödül Ekle</h3>
              <button onClick={() => setIsRewardModalOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Ödül Adı</label>
                <input type="text" value={newRewardName} onChange={e => setNewRewardName(e.target.value)} placeholder="Örn: Kantin Çeki" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/50" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Puan</label>
                <input type="number" value={newRewardPoints} onChange={e => setNewRewardPoints(e.target.value === "" ? "" : Number(e.target.value))} placeholder="Örn: 50" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/50" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">İlişkili Olumlu Davranışlar</label>
                <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {customBehaviors.filter(b => b.type === "Olumlu").map(b => (
                    <label key={b.id} className="flex items-center gap-3 p-3 hover:bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newRewardBehaviorIds.includes(b.id)}
                        onChange={(e) => {
                          if (e.target.checked) setNewRewardBehaviorIds(prev => [...prev, b.id]);
                          else setNewRewardBehaviorIds(prev => prev.filter(id => id !== b.id));
                        }}
                        className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
                      />
                      <span className="text-sm font-medium text-slate-700">{b.name}</span>
                    </label>
                  ))}
                  {customBehaviors.filter(b => b.type === "Olumlu").length === 0 && (
                    <div className="p-3 text-sm text-slate-500 italic">Önce olumlu davranış ekleyiniz.</div>
                  )}
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-slate-100 flex justify-end gap-3 bg-slate-50 rounded-b-3xl">
              <button onClick={() => setIsRewardModalOpen(false)} className="px-6 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-200 transition-colors">İptal</button>
              <button
                onClick={async () => {
                  if (!newRewardName || newRewardPoints === "") return;
                  const newReward: Reward = { id: Math.random().toString(36).substring(2, 9), name: newRewardName, points: Number(newRewardPoints), behaviorIds: newRewardBehaviorIds };
                  const updated = [...rewards, newReward];
                  setRewards(updated);
                  await safeStorage.setItem("rewards", updated);
                  setIsRewardModalOpen(false);
                  setNewRewardName("");
                  setNewRewardPoints("");
                  setNewRewardBehaviorIds([]);
                }}
                disabled={!newRewardName || newRewardPoints === ""}
                className="px-6 py-2.5 rounded-xl font-bold text-sm bg-teal-600 hover:bg-teal-700 text-white shadow-md shadow-teal-600/20 transition-all disabled:opacity-50"
              >
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}

      {isSanctionModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 shrink-0">
              <h3 className="text-lg font-bold text-slate-800">Yeni Yaptırım Ekle (Yönetmelik)</h3>
              <button
                onClick={() => {
                  setIsSanctionModalOpen(false);
                  setNewSanctionRegName("");
                  setNewSanctionArticle("");
                  setNewSanctionParagraph("");
                  setNewSanctionType("");
                  setNewSanctionContent("");
                  setNewSanctionBehaviorIds([]);
                }}
                className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Yönetmelik Adı</label>
                <input type="text" value={newSanctionRegName} onChange={e => setNewSanctionRegName(e.target.value)} placeholder="Örn: Ortaöğretim Kurumları Yönetmeliği" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/50" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Madde</label>
                  <input type="text" value={newSanctionArticle} onChange={e => setNewSanctionArticle(e.target.value)} placeholder="Örn: 164" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/50" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Fıkra</label>
                  <input type="text" value={newSanctionParagraph} onChange={e => setNewSanctionParagraph(e.target.value)} placeholder="Örn: 2-a" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/50" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Yaptırım Türü</label>
                <input type="text" value={newSanctionType} onChange={e => setNewSanctionType(e.target.value)} placeholder="Örn: Kınama, Uyarı, Okuldan Uzaklaştırma" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/50" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">İçerik</label>
                <textarea value={newSanctionContent} onChange={e => setNewSanctionContent(e.target.value)} placeholder="Yönetmelik maddesinin içeriği..." className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50 min-h-[100px] resize-y" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">İlişkili Olumsuz Davranışlar</label>
                <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {customBehaviors.filter(b => b.type === "Olumsuz").map(b => (
                    <label key={b.id} className="flex items-center gap-3 p-3 hover:bg-slate-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newSanctionBehaviorIds.includes(b.id)}
                        onChange={(e) => {
                          if (e.target.checked) setNewSanctionBehaviorIds(prev => [...prev, b.id]);
                          else setNewSanctionBehaviorIds(prev => prev.filter(id => id !== b.id));
                        }}
                        className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
                      />
                      <span className="text-sm font-medium text-slate-700">{b.name}</span>
                    </label>
                  ))}
                  {customBehaviors.filter(b => b.type === "Olumsuz").length === 0 && (
                    <div className="p-3 text-sm text-slate-500 italic">Önce olumsuz davranış ekleyiniz.</div>
                  )}
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-slate-100 flex justify-end gap-3 bg-slate-50 rounded-b-3xl shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsSanctionModalOpen(false);
                  setNewSanctionRegName("");
                  setNewSanctionArticle("");
                  setNewSanctionParagraph("");
                  setNewSanctionType("");
                  setNewSanctionContent("");
                  setNewSanctionBehaviorIds([]);
                }}
                className="px-6 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-200 transition-colors"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!newSanctionRegName || !newSanctionArticle || !newSanctionContent) return;
                  const newSanction: Sanction = {
                    id: Math.random().toString(36).substring(2, 9),
                    regulationName: newSanctionRegName,
                    article: newSanctionArticle,
                    paragraph: newSanctionParagraph,
                    sanctionType: newSanctionType || "Belirtilmedi",
                    content: newSanctionContent,
                    behaviorIds: newSanctionBehaviorIds
                  };
                  const updated = [...sanctions, newSanction];
                  setSanctions(updated);
                  await safeStorage.setItem("sanctions", updated);
                  setIsSanctionModalOpen(false);
                  setNewSanctionRegName("");
                  setNewSanctionArticle("");
                  setNewSanctionParagraph("");
                  setNewSanctionType("");
                  setNewSanctionContent("");
                  setNewSanctionBehaviorIds([]);
                }}
                disabled={!newSanctionRegName || !newSanctionArticle || !newSanctionContent}
                className="px-6 py-2.5 rounded-xl font-bold text-sm bg-teal-600 hover:bg-teal-700 text-white shadow-md shadow-teal-600/20 transition-all disabled:opacity-50"
              >
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}
      {selectedRecordForNote && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-white">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-teal-600" />
                Veli Bilgi Notu
              </h3>
              <button
                onClick={() => setSelectedRecordForNote(null)}
                className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-8 bg-slate-50 flex justify-center">
              {/* Note Card - This is what will be exported to PNG */}
              <div 
                ref={noteRef}
                className="relative w-full max-w-md bg-white rounded-2xl shadow-lg overflow-hidden border border-slate-100"
              >
                {/* Header Decoration */}
                <div className={`h-2 w-full ${
                  selectedRecordForNote.behaviorType === 'Olumlu' ? 'bg-emerald-500' : 
                  selectedRecordForNote.behaviorType === 'Olumsuz' ? 'bg-rose-500' : 'bg-amber-500'
                }`} />
                
                <div className="p-8">
                  {/* Logo/Icon Area */}
                  <div className="flex justify-center mb-6">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
                      selectedRecordForNote.behaviorType === 'Olumlu' ? 'bg-emerald-50 text-emerald-500' : 
                      selectedRecordForNote.behaviorType === 'Olumsuz' ? 'bg-rose-50 text-rose-500' : 'bg-amber-50 text-amber-500'
                    }`}>
                      <Heart className="w-8 h-8" />
                    </div>
                  </div>

                  {/* Content */}
                  <div className="text-center space-y-6">
                    <div>
                      <h4 className="font-bold text-slate-800 text-lg mb-1">Sayın Veli,</h4>
                      <p className="text-sm font-medium text-slate-500">{new Date(selectedRecordForNote.date).toLocaleDateString('tr-TR')} Tarihli Bilgilendirme</p>
                    </div>

                    <div className="text-slate-700 text-sm leading-relaxed">
                      Öğrencimiz <span className="font-bold text-slate-900">{selectedRecordForNote.studentName}</span>, okulumuzda <span className="font-bold text-slate-900">'{selectedRecordForNote.behaviorName}'</span> {
                        selectedRecordForNote.behaviorType === 'Olumlu' ? 'davranışını sergileyerek örnek olmuştur.' : 
                        selectedRecordForNote.behaviorType === 'Olumsuz' ? 'davranışını sergilemiştir.' : 
                        'durumu ile gözlemlenmiştir.'
                      }
                    </div>

                    <div className={`text-sm font-medium p-4 rounded-xl ${
                      selectedRecordForNote.behaviorType === 'Olumlu' ? 'bg-emerald-50 text-emerald-800' : 
                      selectedRecordForNote.behaviorType === 'Olumsuz' ? 'bg-rose-50 text-rose-800' : 
                      'bg-amber-50 text-amber-800'
                    }`}>
                      {selectedRecordForNote.behaviorType === 'Olumlu' ? 'Öğrencimizi bu olumlu davranışından dolayı tebrik eder, destekleriniz için teşekkür ederiz.' : 'Öğrencimizin gelişimine destek olmak adına bu durumu bilgilerinize sunarız.'}
                    </div>

                    <div className="pt-4 border-t border-slate-100">
                      <p className="font-bold text-slate-800 text-sm">{selectedRecordForNote.teacherName}</p>
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mt-0.5">Öğretmen</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 flex justify-end gap-3 bg-white">
              <button
                onClick={() => setSelectedRecordForNote(null)}
                className="px-6 py-2.5 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Kapat
              </button>
              <button
                onClick={async () => {
                  if (noteRef.current) {
                    try {
                      const dataUrl = await toPng(noteRef.current, {
                        quality: 1.0,
                        backgroundColor: '#ffffff',
                        pixelRatio: 2
                      });
                      const link = document.createElement("a");
                      link.href = dataUrl;
                      link.download = `Bilgi_Notu_${selectedRecordForNote.studentName.replace(/\s+/g, '_')}.png`;
                      link.click();
                    } catch (error) {
                      console.error("Error generating image:", error);
                      alert("Görsel oluşturulurken bir hata oluştu.");
                    }
                  }
                }}
                className="px-6 py-2.5 rounded-xl font-bold text-sm bg-teal-600 hover:bg-teal-700 text-white shadow-md shadow-teal-600/20 transition-all flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                PNG Olarak İndir
              </button>
            </div>
          </div>
        </div>
      )}


      {isDisciplineWarningModalOpen && recordToDiscipline && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className={`bg-white rounded-3xl w-full ${jointStudentsDetails.length > 0 ? "max-w-2xl" : "max-w-md"} shadow-2xl flex flex-col p-6 border-l-4 border-amber-500 max-h-[90vh] overflow-y-auto`}>
            <h3 className="text-lg font-bold text-slate-800 mb-2">
              {disciplineWarningKinamaCount === 1 ? "İlk Uyarı Bildirimi" : "Tekrarlayan Kınama Davranışı"}
            </h3>
            <p className="text-slate-600 text-sm mb-4 leading-relaxed">
              {disciplineWarningKinamaCount === 1 ? (
                <>Öğrencinin sergilediği bu davranış <span className="font-bold text-slate-800">Kınama</span> cezası yaptırımı gerektirmektedir. Fakat öğrenci bu fiili ilk defa işlediği için <span className="font-bold text-slate-800">Yazılı Uyarı</span> ile uyarılacaktır. Onaylıyor musunuz?</>
              ) : (
                <>Öğrencinin sergilediği bu davranış <span className="font-bold text-slate-800">Kınama</span> cezası yaptırımı gerektirmektedir. Öğrenci daha önce de Kınama gerektiren bir davranışta bulunduğu için <span className="font-bold text-slate-800">Uyarı Bildirimi</span> alanına yönlendirilecektir. Onaylıyor musunuz?</>
              )}
            </p>

            {jointStudentsDetails.length > 0 && (
              <div className="mt-2 mb-6 space-y-3">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1.5">
                  Birlikte İşlenen Suç - Katılımcı Öğrencilerin Durum Özeti
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
                  {jointStudentsDetails.map((detail, idx) => (
                    <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2 hover:bg-slate-100/50 transition-colors">
                      <div className="flex items-center justify-between border-b border-slate-200/60 pb-1">
                        <span className="font-bold text-slate-800 text-xs truncate max-w-[150px]">{detail.studentName}</span>
                        <span className="text-[10px] font-semibold text-slate-500 shrink-0 bg-slate-200 px-1.5 py-0.5 rounded-md">{detail.classroom} - {detail.number}</span>
                      </div>
                      
                      <div className="space-y-1.5 text-xs text-slate-600">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-slate-500">Önceki Kınama Cezası:</span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            detail.hasPriorKinama 
                              ? "bg-rose-100 text-rose-700" 
                              : "bg-emerald-100 text-emerald-700"
                          }`}>
                            {detail.hasPriorKinama ? `Evet (${detail.priorKinamaCount} Adet)` : "Hayır (0)"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-slate-500">Uyarı Yazısı Almış mı:</span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            detail.hasWarnings 
                              ? "bg-amber-100 text-amber-700" 
                              : "bg-emerald-100 text-emerald-700"
                          }`}>
                            {detail.hasWarnings ? `Evet (${detail.warningCount} Adet)` : "Hayır (0)"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-slate-500">Davranışın Tekrarı:</span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            detail.isRepeatingThis 
                              ? "bg-rose-100 text-rose-700" 
                              : "bg-emerald-100 text-emerald-700"
                          }`}>
                            {detail.isRepeatingThis ? `Evet (${detail.specificCount} Kez)` : "İlk Defa"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 mt-4">
              <button
                onClick={() => {
                  setIsDisciplineWarningModalOpen(false);
                  setRecordToDiscipline(null);
                }}
                className="px-4 py-2 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-100 transition-colors"
              >
                İptal
              </button>
              <button
                onClick={confirmSendToDisciplineWarning}
                className="px-4 py-2 rounded-xl font-bold text-sm bg-amber-500 hover:bg-amber-600 text-white shadow-md shadow-amber-500/20 transition-all"
              >
                Gönder
              </button>
            </div>
          </div>
        </div>
      )}

      {isDisciplineBoardModalOpen && recordToDiscipline && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className={`bg-white rounded-3xl w-full ${jointStudentsDetails.length > 0 ? "max-w-2xl" : "max-w-md"} shadow-2xl flex flex-col p-6 border-l-4 border-rose-500 max-h-[90vh] overflow-y-auto`}>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Ön İnceleme</h3>
            <p className="text-slate-600 text-sm mb-4 leading-relaxed">
              Öğrenci, <span className="font-bold text-slate-800">{disciplineBoardReason.toLowerCase()}</span> sebebiyle ön incelemeye sevk edilecektir. Bu davranış kaydı Ön İnceleme alanına aktarılacaktır. Onaylıyor musunuz?
            </p>

            {jointStudentsDetails.length > 0 && (
              <div className="mt-2 mb-6 space-y-3">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1.5">
                  Birlikte İşlenen Suç - Katılımcı Öğrencilerin Durum Özeti
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
                  {jointStudentsDetails.map((detail, idx) => (
                    <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2 hover:bg-slate-100/50 transition-colors">
                      <div className="flex items-center justify-between border-b border-slate-200/60 pb-1">
                        <span className="font-bold text-slate-800 text-xs truncate max-w-[150px]">{detail.studentName}</span>
                        <span className="text-[10px] font-semibold text-slate-500 shrink-0 bg-slate-200 px-1.5 py-0.5 rounded-md">{detail.classroom} - {detail.number}</span>
                      </div>
                      
                      <div className="space-y-1.5 text-xs text-slate-600">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-slate-500">Önceki Kınama Cezası:</span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            detail.hasPriorKinama 
                              ? "bg-rose-100 text-rose-700" 
                              : "bg-emerald-100 text-emerald-700"
                          }`}>
                            {detail.hasPriorKinama ? `Evet (${detail.priorKinamaCount} Adet)` : "Hayır (0)"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-slate-500">Uyarı Yazısı Almış mı:</span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            detail.hasWarnings 
                              ? "bg-amber-100 text-amber-700" 
                              : "bg-emerald-100 text-emerald-700"
                          }`}>
                            {detail.hasWarnings ? `Evet (${detail.warningCount} Adet)` : "Hayır (0)"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-slate-500">Davranışın Tekrarı:</span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            detail.isRepeatingThis 
                              ? "bg-rose-100 text-rose-700" 
                              : "bg-emerald-100 text-emerald-700"
                          }`}>
                            {detail.isRepeatingThis ? `Evet (${detail.specificCount} Kez)` : "İlk Defa"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 mt-4">
              <button
                onClick={() => {
                  setIsDisciplineBoardModalOpen(false);
                  setRecordToDiscipline(null);
                }}
                className="px-4 py-2 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-100 transition-colors"
              >
                İptal
              </button>
              <button
                onClick={confirmSendToDisciplineBoard}
                className="px-4 py-2 rounded-xl font-bold text-sm bg-rose-500 hover:bg-rose-600 text-white shadow-md shadow-rose-500/20 transition-all flex items-center gap-2"
              >
                Ön İnceleme
              </button>
            </div>
          </div>
        </div>
      )}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl flex flex-col p-6">
            <h3 className="text-lg font-bold text-slate-800 mb-2">Davranış Kaydını Sil</h3>
            <p className="text-slate-600 text-sm mb-6">Bu davranış kaydını silmek istediğinize emin misiniz? Bu işlem geri alınamaz.</p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  setDeleteRecordId(null);
                  setIsDeleteModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-100 transition-colors"
              >
                İptal
              </button>
              <button
                onClick={confirmDeleteRecord}
                className="px-4 py-2 rounded-xl font-bold text-sm bg-rose-500 hover:bg-rose-600 text-white shadow-md shadow-rose-500/20 transition-all"
              >
                Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tutanak / Şikayet Dilekçesi Oluşturma Modali */}
      {isTutanakModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fadeIn font-sans">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl border border-slate-100 flex flex-col relative animate-scaleUp">
            
            {isComplaintSelected ? (
              // ŞİKAYET DİLEKÇESİ MODU
              <>
                {/* Header */}
                <div className="px-6 py-4 bg-teal-50 border-b border-teal-200 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-teal-600/10 text-teal-700 rounded-xl">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-base font-black text-slate-800 tracking-tight">Şikayet Dilekçesi Oluştur</h3>
                      <p className="text-[11px] font-semibold text-slate-500">Seçilen şikayet kaydı için şikayet dilekçesi hazırlayın ve yazdırın</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsTutanakModalOpen(false)}
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200/50 hover:bg-slate-200 text-slate-500 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto flex-1 bg-slate-50/30 space-y-6">
                  {/* Tarih ve Yaptırım Seçimi */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                    {/* Tarih */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Dilekçe Tarihi</label>
                      <input
                        type="date"
                        value={tutanakDate}
                        onChange={(e) => setTutanakDate(e.target.value)}
                        className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 text-slate-700 font-medium"
                      />
                    </div>

                    {/* Şikayet Konusu Yönetmelik Maddesi */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Şikayet Konusu Yönetmelik Maddesi</label>
                      <select
                        value={complaintSanction}
                        onChange={(e) => setComplaintSanction(e.target.value)}
                        className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 text-slate-700 font-medium cursor-pointer"
                      >
                        <option value="">Seçiniz...</option>
                        {Array.from(new Set(customBehaviors.filter(b => b.article).map(b => `Madde ${b.article}: ${b.content || b.name}`))).map((articleText, idx) => (
                          <option key={idx} value={articleText}>{articleText}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Şikayetçi Öğrenciler */}
                  <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <label className="block text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1">
                      <Users className="w-4 h-4 text-teal-600" />
                      Şikayetçi Öğrenciler ({complaintComplainants.length})
                    </label>
                    
                    {/* Şikayetçi Ekleme Arama Kutusu */}
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Yeni şikayetçi eklemek için arayın (Ad veya No)..."
                        value={complaintComplainantSearchQuery}
                        onChange={(e) => {
                          setComplaintComplainantSearchQuery(e.target.value);
                          setShowComplaintComplainantSuggestions(e.target.value.length > 0);
                        }}
                        onFocus={() => {
                          if (complaintComplainantSearchQuery.length > 0) setShowComplaintComplainantSuggestions(true);
                        }}
                        onBlur={() => {
                          setTimeout(() => setShowComplaintComplainantSuggestions(false), 200);
                        }}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                      />

                      {showComplaintComplainantSuggestions && filteredComplaintComplainantsSearch.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-40 overflow-y-auto overflow-hidden divide-y divide-slate-100">
                          {filteredComplaintComplainantsSearch
                            .filter(s => !complaintComplainants.some(c => c.id === s.id))
                            .map((student, index) => (
                              <button
                                key={index}
                                type="button"
                                onClick={() => {
                                  setComplaintComplainants([...complaintComplainants, {
                                    id: student.id,
                                    name: student.name,
                                    classroom: student.classroom || "Belirtilmedi",
                                    number: student.id
                                  }]);
                                  setComplaintComplainantSearchQuery("");
                                  setShowComplaintComplainantSuggestions(false);
                                }}
                                className="w-full text-left px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition-colors cursor-pointer flex justify-between"
                              >
                                <span>{student.name}</span>
                                <span className="text-slate-400 font-medium">{student.classroom}</span>
                              </button>
                            ))}
                        </div>
                      )}
                    </div>

                    {/* Şikayetçi Listesi Chip'leri */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {complaintComplainants.map((student, idx) => (
                        <div key={idx} className="flex items-center gap-1.5 px-2.5 py-1 bg-teal-50 border border-teal-100 text-teal-800 rounded-lg text-xs font-bold animate-fade-in">
                          <span>{student.name} ({student.classroom})</span>
                          <button
                            type="button"
                            onClick={() => setComplaintComplainants(complaintComplainants.filter((_, i) => i !== idx))}
                            className="w-4 h-4 flex items-center justify-center rounded-full hover:bg-teal-100 text-teal-500 hover:text-rose-500 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Şikayet Edilen Öğrenciler */}
                  <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <label className="block text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1">
                      <Users className="w-4 h-4 text-rose-600" />
                      Şikayet Edilen Öğrenciler ({complaintAccused.length})
                    </label>

                    {/* Şikayet Edilen Ekleme Arama Kutusu */}
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Şikayet edilen eklemek için arayın (Ad veya No)..."
                        value={complaintAccusedSearchQuery}
                        onChange={(e) => {
                          setComplaintAccusedSearchQuery(e.target.value);
                          setShowComplaintAccusedSuggestions(e.target.value.length > 0);
                        }}
                        onFocus={() => {
                          if (complaintAccusedSearchQuery.length > 0) setShowComplaintAccusedSuggestions(true);
                        }}
                        onBlur={() => {
                          setTimeout(() => setShowComplaintAccusedSuggestions(false), 200);
                        }}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/50"
                      />

                      {showComplaintAccusedSuggestions && filteredComplaintAccusedSearch.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-40 overflow-y-auto overflow-hidden divide-y divide-slate-100">
                          {filteredComplaintAccusedSearch
                            .filter(s => !complaintAccused.some(c => c.id === s.id))
                            .map((student, index) => (
                              <button
                                key={index}
                                type="button"
                                onClick={() => {
                                  setComplaintAccused([...complaintAccused, {
                                    id: student.id,
                                    name: student.name,
                                    classroom: student.classroom || "Belirtilmedi",
                                    number: student.id,
                                    behavior: "Mevzuata aykırı olumsuz davranış"
                                  }]);
                                  setComplaintAccusedSearchQuery("");
                                  setShowComplaintAccusedSuggestions(false);
                                }}
                                className="w-full text-left px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer flex justify-between"
                              >
                                <span>{student.name}</span>
                                <span className="text-slate-400 font-medium">{student.classroom}</span>
                              </button>
                            ))}
                        </div>
                      )}
                    </div>

                    {/* Şikayet Edilenler Listesi */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {complaintAccused.map((student, idx) => (
                        <div key={idx} className="flex flex-col gap-1 p-2.5 bg-rose-50/50 border border-rose-100 text-rose-950 rounded-lg text-xs font-bold animate-fade-in w-full">
                          <div className="flex items-center justify-between">
                            <span>{student.name} ({student.classroom})</span>
                            <button
                              type="button"
                              onClick={() => setComplaintAccused(complaintAccused.filter((_, i) => i !== idx))}
                              className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-rose-100 text-rose-500 hover:text-rose-700 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] text-rose-600 uppercase tracking-wide">Şikayete Konu Davranış:</span>
                            <input
                              type="text"
                              value={student.behavior || ""}
                              onChange={(e) => {
                                const updated = [...complaintAccused];
                                updated[idx] = { ...updated[idx], behavior: e.target.value };
                                setComplaintAccused(updated);
                              }}
                              placeholder="Davranış detayı giriniz..."
                              className="flex-1 px-2 py-1 bg-white border border-rose-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-rose-500/50"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Olay Açıklaması */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Olay Açıklaması ve Detaylar</label>
                    <textarea
                      value={complaintDescription}
                      onChange={(e) => setComplaintDescription(e.target.value)}
                      placeholder="Şikayete konu olayın detaylı açıklaması..."
                      className="w-full h-32 px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 text-slate-700 font-medium placeholder-slate-400"
                    />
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
                    onClick={handlePrintComplaint}
                    disabled={complaintComplainants.length === 0 || complaintAccused.length === 0}
                    className={`px-5 py-2.5 text-white font-extrabold rounded-xl transition-all shadow-md text-xs flex items-center gap-2 cursor-pointer ${
                      complaintComplainants.length === 0 || complaintAccused.length === 0
                        ? "bg-slate-300 shadow-none cursor-not-allowed opacity-60"
                        : "bg-teal-600 hover:bg-teal-700 shadow-teal-600/10"
                    }`}
                  >
                    <Printer className="w-4 h-4" />
                    <span>Dilekçeyi Yazdır / PDF</span>
                  </button>
                </div>
              </>
            ) : (
              // TUTANAK MODU (Mevcut Davranış Tespit Tutanağı)
              <>
                {/* Header */}
                <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-[#8b5a2b]/10 text-[#8b5a2b] rounded-xl">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-base font-black text-slate-800 tracking-tight">Davranış Tespit Tutanağı</h3>
                      <p className="text-[11px] font-semibold text-slate-500">Seçilen öğrenciler için toplu davranış tespit tutanağı hazırlayın</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsTutanakModalOpen(false)}
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200/50 hover:bg-slate-200 text-slate-500 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto flex-1 bg-slate-50/30">
                  <div className="space-y-6">
                    
                    {/* Tarih ve Nöbetçi Öğretmen Ekleme */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                      {/* Sol Sütun: Tarih */}
                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Tutanak Tarihi</label>
                        <input
                          type="date"
                          value={tutanakDate}
                          onChange={(e) => setTutanakDate(e.target.value)}
                          className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#8b5a2b]/50 focus:border-[#8b5a2b] text-slate-700 font-medium"
                        />
                      </div>

                      {/* Sağ Sütun: Nöbetçi Öğretmen Ekleme */}
                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                          İmzalayacak Nöbetçi Öğretmenler
                        </label>
                        
                        <div className="relative">
                          <div className="flex gap-2 relative">
                            <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                              type="text"
                              placeholder="Öğretmen adı soyadı..."
                              value={newTeacherInput}
                              onChange={(e) => {
                                setNewTeacherInput(e.target.value);
                                setShowTeacherSuggestions(e.target.value.length > 0);
                              }}
                              onFocus={() => {
                                if (newTeacherInput.length > 0) setShowTeacherSuggestions(true);
                              }}
                              onBlur={() => {
                                setTimeout(() => setShowTeacherSuggestions(false), 200);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  if (newTeacherInput.trim() !== "") {
                                    if (!tutanakTeachers.includes(newTeacherInput.trim())) {
                                      setTutanakTeachers([...tutanakTeachers, newTeacherInput.trim()]);
                                    }
                                    setNewTeacherInput("");
                                    setShowTeacherSuggestions(false);
                                  }
                                }
                              }}
                              className="w-full pl-9 pr-3.5 py-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#8b5a2b]/50 focus:border-[#8b5a2b] text-slate-700 font-medium"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (newTeacherInput.trim() !== "") {
                                  if (!tutanakTeachers.includes(newTeacherInput.trim())) {
                                    setTutanakTeachers([...tutanakTeachers, newTeacherInput.trim()]);
                                  }
                                  setNewTeacherInput("");
                                  setShowTeacherSuggestions(false);
                                }
                              }}
                              className="px-4 py-2 bg-[#8b5a2b] hover:bg-[#a06833] text-white font-bold rounded-xl transition-colors cursor-pointer shrink-0 text-sm"
                            >
                              Ekle
                            </button>
                          </div>
                          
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
                                  className="w-full text-left px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-[#8b5a2b]/10 hover:text-[#8b5a2b] transition-colors cursor-pointer"
                                >
                                  {teacher.name} {teacher.branch ? `(${teacher.branch})` : ""}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 mt-3 min-h-[32px]">
                          {tutanakTeachers.length === 0 ? (
                            <span className="text-[11px] text-slate-400 font-medium italic py-1">Henüz öğretmen eklenmedi...</span>
                          ) : (
                            tutanakTeachers.map((teacher, idx) => (
                              <div key={idx} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold">
                                <span>{teacher}</span>
                                <button
                                  type="button"
                                  onClick={() => setTutanakTeachers(tutanakTeachers.filter((_, i) => i !== idx))}
                                  className="w-4 h-4 flex items-center justify-center rounded-full hover:bg-slate-200 text-slate-400 hover:text-rose-500 cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="w-full h-px bg-slate-200" />

                    {/* Eklenen Öğrenciler Listesi */}
                    {tutanakStudents.length > 0 && (
                      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-slate-500" />
                            <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">Tutanaktaki Öğrenci Listesi ({tutanakStudents.length})</h4>
                          </div>
                        </div>
                        
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="bg-slate-100/50 border-b border-slate-200 uppercase tracking-wider text-[10px] text-slate-500">
                              <th className="px-4 py-3 text-center w-12">Sınıf</th>
                              <th className="px-4 py-3 text-center w-16">No</th>
                              <th className="px-4 py-3 font-bold text-slate-700 w-1/4">Öğrenci Adı Soyadı</th>
                              <th className="px-4 py-3 font-bold text-slate-700">Tespit Edilen Davranış</th>
                              <th className="px-4 py-3 text-center w-12">İşlem</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {tutanakStudents.map((student, idx) => (
                              <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-4 py-3 text-center font-bold text-slate-800">{student.classroom}</td>
                                <td className="px-4 py-3 text-center font-mono text-slate-500 font-bold">{student.number}</td>
                                <td className="px-4 py-3 font-extrabold text-slate-900">{student.name}</td>
                                <td className="px-4 py-3 text-slate-600 line-clamp-1">{student.behavior || 'Belirtilmedi'}</td>
                                <td className="px-4 py-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => setTutanakStudents(tutanakStudents.filter((s, i) => i !== idx))}
                                    className="w-6 h-6 inline-flex items-center justify-center rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                                    title="Listeden Çıkar"
                                  >
                                    <X className="w-4 h-4" />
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
                        : "bg-[#8b5a2b] hover:bg-[#a06833] shadow-[#8b5a2b]/10"
                    }`}
                  >
                    <Printer className="w-4 h-4" />
                    <span>Tutanağı Yazdır / PDF</span>
                  </button>
                </div>
              </>
            )}

          </div>
        </div>
      )}

      {/* WhatsApp Multi-student Selection Modal */}
      {whatsappRecord && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-[#25D366]" />
                WhatsApp Bildirimi Gönder
              </h3>
              <button
                onClick={() => setWhatsappRecord(null)}
                className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-500">
              Bu olayda birden fazla öğrenci bulunmaktadır. Lütfen WhatsApp bildirimi göndermek istediğiniz öğrencinin velisini seçiniz:
            </p>

            <div className="space-y-3 max-h-64 overflow-y-auto">
              {(whatsappRecord.studentsList || []).map((std) => {
                const studentObj = students.find(s => s.id === std.id);
                const parentName = studentObj?.parentName || "Veli";
                const parentPhone = studentObj?.parentPhone || "Kayıtlı Değil";
                const hasPhone = !!studentObj?.parentPhone;

                return (
                  <div key={std.id} className="p-3 border border-slate-150 rounded-2xl hover:bg-slate-50 transition-colors flex items-center justify-between gap-3">
                    <div className="text-left">
                      <div className="font-bold text-slate-800 text-sm">{std.name}</div>
                      <div className="text-xs text-slate-500">{std.classroom} • {parentName} ({parentPhone})</div>
                    </div>
                    <button
                      disabled={!hasPhone}
                      onClick={() => {
                        if (!studentObj?.parentPhone) return;
                        const text = `Sayın Veli,\n\nÖğrencimiz ${std.name}, ${new Date(whatsappRecord.date).toLocaleDateString('tr-TR')} tarihinde okulumuzda '${whatsappRecord.behaviorName}' ${whatsappRecord.behaviorType === 'Olumlu' ? 'davranışını sergileyerek örnek olmuştur.' : whatsappRecord.behaviorType === 'Olumsuz' ? 'davranışını sergilemiştir.' : 'durumu ile gözlemlenmiştir.'}\n\n${whatsappRecord.behaviorType === 'Olumlu' ? 'Öğrencimizi bu olumlu davranışından dolayı tebrik eder, destekleriniz için teşekkür ederiz.' : 'Öğrencimizin gelişimine destek olmak adına bu durumu bilgilerinize sunarız.'}\n\nİyi çalışmalar dileriz.\n\n${whatsappRecord.teacherName || "Okul Yönetimi"}\nÖğretmen`;
                        const cleanPhone = studentObj.parentPhone.replace(/\D/g, '');
                        const url = `https://api.whatsapp.com/send?phone=90${cleanPhone.startsWith('0') ? cleanPhone.slice(1) : cleanPhone}?text=${encodeURIComponent(text)}`;
                        const a = document.createElement('a');
                        a.href = url;
                        a.target = '_blank';
                        a.rel = 'noopener noreferrer';
                        document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
                      }}
                      className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                        hasPhone
                          ? "bg-[#25D366] text-white hover:bg-[#20ba56]"
                          : "bg-slate-100 text-slate-400 cursor-not-allowed"
                      }`}
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Gönder
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={async () => {
                  const updatedRecords = records.map((r) =>
                    r.id === whatsappRecord.id ? { ...r, messageSent: true } : r
                  );
                  setRecords(updatedRecords);
                  await safeStorage.setItem("behaviorRecords", updatedRecords);
                  setWhatsappRecord(null);
                }}
                className="px-4 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Gönderildi Olarak İşaretle & Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

