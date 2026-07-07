import React, { useState, useMemo } from "react";
import * as XLSX from "xlsx";
import {
  Search,
  Plus,
  Trash2,
  Edit2,
  UserPlus,
  AlertCircle,
  Check,
  X,
  Phone,
  Mail,
  SlidersHorizontal,
  Bookmark,
  MapPin,
  Calendar,
  Image as ImageIcon,
  UploadCloud,
  CheckCircle2,
  XCircle,
  FileImage,
  RefreshCw,
  QrCode,
  Copy,
  ExternalLink,
  Users,
  UserMinus,
} from "lucide-react";
import { Student, Classroom } from "../types";

interface StudentModuleProps {
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
}

export default function StudentModule({
  students,
  setStudents,
}: StudentModuleProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedClassroom, setSelectedClassroom] = useState("Tümü");
  const [selectedStatus, setSelectedStatus] = useState("Tümü");

  // Load dynamic classrooms from localStorage
  const systemClassrooms: Classroom[] = (() => {
    try {
      const saved = localStorage.getItem("school_classrooms");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  })();

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [studentToDelete, setStudentToDelete] = useState<string | null>(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  // Group Assignment states
  const [isGroupAssignmentModalOpen, setIsGroupAssignmentModalOpen] = useState(false);
  const [assignClassroom, setAssignClassroom] = useState<string>("");
  const [assignGroup, setAssignGroup] = useState<string>("1. Grup");
  const [assignCustomGroup, setAssignCustomGroup] = useState<string>("");
  const [assignSearchQuery, setAssignSearchQuery] = useState<string>("");

  // Bulk upload states
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [bulkUploadLogs, setBulkUploadLogs] = useState<
    {
      id: string;
      filename: string;
      matchedNo: string | null;
      matchedName: string | null;
      status: "success" | "failed";
      message: string;
      preview: string;
    }[]
  >([]);

  // Form states
  const [formData, setFormData] = useState({
    id: "",
    name: "",
    classroom: systemClassrooms[0]?.name || "",
    gpa: "",
    absences: "",
    email: "",
    phone: "",
    parentName: "",
    parentPhone: "",
    status: "Aktif" as "Aktif" | "Pasif",
    dob: "",
    pob: "",
    address: "",
    oob: "",
    avatar: "",
  });

  const [formError, setFormError] = useState("");

  // Extract classrooms for filtering
  const classrooms = [
    "Tümü",
    ...Array.from(new Set(students.map((s) => s.classroom)))
      .filter(Boolean)
      .sort((a, b) =>
        a.localeCompare(b, "tr", { numeric: true, sensitivity: "base" }),
      ),
  ];

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedStudentIds(filteredStudents.map(s => s.id));
    } else {
      setSelectedStudentIds([]);
    }
  };

  const handleSelectStudent = (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    setSelectedStudentIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };


  // Filter students
  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (student.email || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesClass =
      selectedClassroom === "Tümü" || student.classroom === selectedClassroom;
    const matchesStatus =
      selectedStatus === "Tümü" || student.status === selectedStatus;

    return matchesSearch && matchesClass && matchesStatus;
  });

  // Group Assignment memoized states and actions
  const activeAssignClassroom = assignClassroom || (systemClassrooms[0]?.name || "9-A");
  
  const availableGroups = useMemo(() => {
    const clsObj = systemClassrooms.find(c => c.name === activeAssignClassroom);
    if (!clsObj) return [];
    
    const groups = new Set<string>();
    if (clsObj.groups && clsObj.groups.length > 0) {
      clsObj.groups.forEach(g => groups.add(g));
    }
    if (clsObj.group1Name) groups.add(clsObj.group1Name);
    if (clsObj.group2Name) groups.add(clsObj.group2Name);
    
    return Array.from(groups);
  }, [systemClassrooms, activeAssignClassroom]);

  React.useEffect(() => {
    if (availableGroups.length > 0 && !availableGroups.includes(assignGroup) && assignGroup !== "Özel") {
      setAssignGroup(availableGroups[0]);
    } else if (availableGroups.length === 0 && assignGroup !== "Özel") {
      setAssignGroup("");
    }
  }, [activeAssignClassroom, availableGroups]);

  const activeAssignGroup = assignGroup === "Özel" ? assignCustomGroup.trim() : assignGroup;

  const searchedStudentsForAssignment = useMemo(() => {
    const q = assignSearchQuery.trim().toLowerCase();
    if (!q) return [];
    return students.filter(s => {
      const fullName = `${s.name || ""}`.toLowerCase();
      const num = String(s.id || "").toLowerCase();
      const cls = (s.classroom || "").toLowerCase();
      const grp = (s.group || "").toLowerCase();
      return fullName.includes(q) || num.includes(q) || cls.includes(q) || grp.includes(q);
    }).slice(0, 8);
  }, [students, assignSearchQuery]);

  const currentGroupMembers = useMemo(() => {
    return students.filter(s => {
      const matchesClass = s.classroom === activeAssignClassroom;
      const matchesGroup = activeAssignGroup ? s.group === activeAssignGroup : !s.group;
      return matchesClass && matchesGroup;
    });
  }, [students, activeAssignClassroom, activeAssignGroup]);

  const addStudentToSelectedGroup = (studentId: string) => {
    setStudents(prev => prev.map(s => {
      if (s.id === studentId) {
        return {
          ...s,
          classroom: activeAssignClassroom,
          group: activeAssignGroup || undefined
        };
      }
      return s;
    }));
  };

  const removeStudentFromSelectedGroup = (studentId: string) => {
    setStudents(prev => prev.map(s => {
      if (s.id === studentId) {
        return {
          ...s,
          group: undefined
        };
      }
      return s;
    }));
  };

  const openAddModal = () => {
    setEditingStudent(null);
    setFormData({
      id: "",
      name: "",
      classroom: systemClassrooms[0]?.name || "",
      gpa: "",
      absences: "",
      email: "",
      phone: "",
      parentName: "",
      parentPhone: "",
      status: "Aktif",
      dob: "",
      pob: "",
      address: "",
      oob: "",
      avatar: "",
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setFormData({
      id: student.id,
      name: student.name,
      classroom: student.classroom,
      gpa: student.gpa !== undefined ? student.gpa.toString() : "",
      absences:
        student.absences !== undefined ? student.absences.toString() : "",
      email: student.email || "",
      phone: student.phone,
      parentName: student.parentName,
      parentPhone: student.parentPhone,
      status: student.status,
      dob: student.dob || "",
      pob: student.pob || "",
      address: student.address || "",
      oob: student.oob !== undefined ? student.oob.toString() : "",
      avatar: student.avatar || "",
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    setStudentToDelete(id);
  };

  const handleExcelTemplateDownload = () => {
    const ws = XLSX.utils.json_to_sheet([
      {
        "Numara*": "1001",
        "Adı*": "Ahmet",
        "Soyadı*": "Yılmaz",
        "Sınıf*": "12-A",
        "Öğrenci Telefonu": "5559876543",
        "Velinin Adı Soyadı*": "Mehmet Yılmaz",
        "Velinin Telefonu": "5551234567",
        "Doğum Tarihi(GG.AA.YY)": "01.01.2005",
        "Doğum Yeri": "İstanbul",
        "Açık Adres": "Örnek Mah. Çiçek Sok. No:1",
        "Okul Puanı (OOB)": "95.5",
        "Durum": "Aktif"
      }
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Ogrenciler");
    XLSX.writeFile(wb, "ogrenci_kayit_sablonu.xlsx");
  };

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);
        
        let validStudentCount = 0;
        let duplicateCount = 0;
        const newStudents: Student[] = [];

        data.forEach((row: any) => {
          const rawId = row["Numara*"]?.toString()?.trim() || row["Numara"]?.toString()?.trim();
          
          let rawName = "";
          const firstName = row["Adı*"]?.toString()?.trim() || row["Adı"]?.toString()?.trim() || row["Ad*"]?.toString()?.trim() || row["Ad"]?.toString()?.trim();
          const lastName = row["Soyadı*"]?.toString()?.trim() || row["Soyadı"]?.toString()?.trim() || row["Soyad*"]?.toString()?.trim() || row["Soyad"]?.toString()?.trim();
          
          if (firstName && lastName) {
            rawName = `${firstName} ${lastName}`;
          } else {
            rawName = firstName || row["Ad Soyad*"]?.toString()?.trim() || row["Ad Soyad"]?.toString()?.trim() || "";
          }

          const rawParentName = row["Velinin Adı Soyadı*"]?.toString()?.trim() || row["Veli Adı"]?.toString()?.trim();

          if (rawId && rawName && rawParentName) {
            const isDuplicateInState = students.some(s => s.id.toLowerCase() === rawId.toLowerCase());
            const isDuplicateInNew = newStudents.some(s => s.id.toLowerCase() === rawId.toLowerCase());
            
            if (isDuplicateInState || isDuplicateInNew) {
               duplicateCount++;
               return;
            }

            const parsedOob = parseFloat(row["Okul Puanı (OOB)"]?.toString() || "");
            
            newStudents.push({
              id: rawId,
              name: rawName,
              classroom: (() => {
                const rawClass = row["Sınıf*"]?.toString()?.trim() || row["Sınıf"]?.toString()?.trim() || "Belli Değil";
                if (rawClass === "Belli Değil") return rawClass;
                return rawClass.replace(/^-\s*/, "").replace(/(\d+)\s*([A-Za-z]+)/g, "$1-$2").replace(/\s+-\s+/g, "-");
              })(),
              phone: row["Öğrenci Telefonu"]?.toString()?.trim() || "",
              parentName: rawParentName,
              parentPhone: row["Velinin Telefonu"]?.toString()?.trim() || row["Veli Telefonu"]?.toString()?.trim() || "",
              dob: row["Doğum Tarihi(GG.AA.YY)"]?.toString()?.trim() || "",
              pob: row["Doğum Yeri"]?.toString()?.trim() || "",
              address: row["Açık Adres"]?.toString()?.trim() || "",
              oob: isNaN(parsedOob) ? undefined : parsedOob,
              status: row["Durum"]?.toString()?.trim()?.toLowerCase() === "pasif" ? "Pasif" : "Aktif",
              avatar: "",
              registerDate: new Date().toISOString()
            });
            validStudentCount++;
          }
        });

        if (newStudents.length > 0) {
          setStudents(prev => [...newStudents, ...prev]);
          alert(`${validStudentCount} öğrenci başarıyla eklendi.${duplicateCount > 0 ? ` ${duplicateCount} kayıt mevcut numaralarla (çakışma) çakıştığı için atlandı.` : ""}`);
        } else {
          if (duplicateCount > 0) {
             alert(`Tüm kayıtlar mevcut numaralarla çakıştığından eklenmedi.`);
          } else {
             alert(`Geçerli bir öğrenci kaydı bulunamadı. Lütfen zorunlu alanların (Numara*, Adı*, Soyadı*, Veli Adı*) doldurulduğundan emin olun.`);
          }
        }
      } catch (err) {
         console.error(err);
         alert("Excel dosyası okunurken hata oluştu. Lütfen formatı kontrol edin.");
      }
    };
    reader.readAsBinaryString(file);
    e.target.value = ""; // Reset file input
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.id.trim() ||
      !formData.name.trim() ||
      !formData.parentName.trim()
    ) {
      setFormError(
        "Lütfen tüm zorunlu alanları (*) doldurunuz (Öğrenci No, Ad Soyad ve Veli Adı zorunludur).",
      );
      return;
    }

    const trimmedId = formData.id.trim();

    // Check unique ID when creating a new student
    if (!editingStudent) {
      const isDuplicate = students.some(
        (s) => s.id.toLowerCase() === trimmedId.toLowerCase(),
      );
      if (isDuplicate) {
        setFormError(
          "Bu Öğrenci No zaten başka bir öğrenciye tanımlı. Lütfen benzersiz bir numara giriniz.",
        );
        return;
      }
    }

    const parsedOob = formData.oob.trim()
      ? parseFloat(formData.oob)
      : undefined;
    if (
      parsedOob !== undefined &&
      (isNaN(parsedOob) || parsedOob < 0 || parsedOob > 100)
    ) {
      setFormError(
        "OÖB (Ortaöğretim Başarı Puanı) 0 ile 100 arasında geçerli bir puan olmalıdır.",
      );
      return;
    }

    if (editingStudent) {
      // Edit mode
      setStudents((prev) =>
        prev.map((s) =>
          s.id === editingStudent.id
            ? {
                ...s,
                id: trimmedId,
                name: formData.name.trim(),
                classroom: formData.classroom,
                phone: formData.phone.trim(),
                parentName: formData.parentName.trim(),
                parentPhone: formData.parentPhone.trim(),
                status: formData.status,
                dob: formData.dob.trim(),
                pob: formData.pob.trim(),
                address: formData.address.trim(),
                oob: parsedOob,
                avatar: formData.avatar || s.avatar,
              }
            : s,
        ),
      );
    } else {
      // Create mode
      const newStudent: Student = {
        id: trimmedId,
        name: formData.name.trim(),
        classroom: formData.classroom,
        phone: formData.phone.trim(),
        parentName: formData.parentName.trim(),
        parentPhone: formData.parentPhone.trim(),
        status: formData.status,
        dob: formData.dob.trim(),
        pob: formData.pob.trim(),
        address: formData.address.trim(),
        oob: parsedOob,
        registerDate: new Date().toISOString().split("T")[0],
        avatar:
          formData.avatar ||
          `https://images.unsplash.com/photo-${Math.random() > 0.5 ? "1534528741775-53994a69daeb" : "1507003211169-0a1dd7228f2d"}?auto=format&fit=crop&q=80&w=120`,
      };
      setStudents((prev) => [newStudent, ...prev]);
    }

    setIsModalOpen(false);
  };

  const handleBulkPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newLogs: typeof bulkUploadLogs = [];
    const filesArray = Array.from(files) as File[];

    let processedCount = 0;
    let updatedStudents = [...students];

    filesArray.forEach((file) => {
      const reader = new FileReader();
      const filename = file.name;

      reader.onload = (event) => {
        const fileContent = event.target?.result as string;
        const cleanName = filename.replace(/\.[^/.]+$/, "");
        const numbers = cleanName.match(/\d+/g) || [];

        let matched: Student | undefined = undefined;
        let message = "Eşleşen öğrenci bulunamadı.";
        let logStatus: "success" | "failed" = "failed";
        let matchedNo: string | null = null;
        let matchedName: string | null = null;

        // Try to match by student No / ID
        if (numbers.length > 0) {
          matched = updatedStudents.find((s) => {
            const studentDigits = s.id.replace(/\D/g, "");
            return numbers.some(
              (num) =>
                studentDigits === num ||
                s.id.toLowerCase().includes(num.toLowerCase()),
            );
          });
        }

        // If not matched by ID digits, try matching by student name words
        if (!matched) {
          matched = updatedStudents.find((s) => {
            const words = s.name
              .toLowerCase()
              .replace(/[^a-z0-9ğışçöü\s]/g, "")
              .split(/\s+/)
              .filter((w) => w.length > 2);
            const fileLower = cleanName.toLowerCase();
            return (
              words.length > 0 && words.every((w) => fileLower.includes(w))
            );
          });
        }

        if (matched) {
          updatedStudents = updatedStudents.map((s) => {
            if (s.id === matched!.id) {
              return { ...s, avatar: fileContent };
            }
            return s;
          });

          logStatus = "success";
          message = "Numara ve İsim Eşleşti!";
          matchedNo = matched.id;
          matchedName = matched.name;
        }

        newLogs.push({
          id: Math.random().toString(36).substr(2, 9),
          filename,
          matchedNo,
          matchedName,
          status: logStatus,
          message,
          preview: fileContent,
        });

        processedCount++;

        if (processedCount === filesArray.length) {
          setStudents(updatedStudents);
          setBulkUploadLogs((prev) => [...newLogs, ...prev]);
        }
      };

      reader.readAsDataURL(file);
    });
  };

  return (
    <div id="students-tab" className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Tab Header with Statistics Overview */}
      <div className="hidden">
        <button
          id="bulk-photo-upload-toggle-btn"
          onClick={() => setIsBulkUploadOpen(!isBulkUploadOpen)}
          className="hidden"
        >
          <UploadCloud className="w-4.5 h-4.5 text-indigo-600" />
          <span>Toplu Fotoğraf Yükle</span>
        </button>

        <input
          type="file"
          id="student-excel-upload-btn"
          className="hidden"
          accept=".xlsx, .xls"
          onChange={handleExcelUpload}
        />
        
        <button
          id="student-excel-template-btn"
          onClick={handleExcelTemplateDownload}
          className="hidden"
        >
          <span>Excel Şablonu İndir</span>
        </button>

        <button
          id="student-qr-register-btn"
          onClick={() => setIsQrModalOpen(true)}
          className="hidden"
        >
          <QrCode className="w-4 h-4" />
          <span>Öğrenci Kayıt QR</span>
        </button>

        <button id="add-student-btn" onClick={openAddModal} className="hidden">
          <Plus className="w-4 h-4" />
          <span>Yeni Öğrenci Ekle</span>
        </button>

        <button
          id="student-assign-groups-btn"
          onClick={() => {
            setIsGroupAssignmentModalOpen(true);
            setAssignSearchQuery("");
            if (systemClassrooms.length > 0) {
              setAssignClassroom(systemClassrooms[0].name);
            }
          }}
          className="hidden"
        >
          <span>Gruplara Atama</span>
        </button>
      </div>

      {/* Toplu Fotoğraf Yükleme Paneli */}
      {isBulkUploadOpen && (
        <div
          id="bulk-photo-panel"
          className="bg-gradient-to-br from-indigo-50/50 to-slate-55/50 border-2 border-dashed border-indigo-200 rounded-3xl p-6 shadow-xs space-y-6 animate-fadeIn"
        >
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-indigo-600" />
                <span>Akıllı Toplu Fotoğraf Eşleştirme Paneli</span>
              </h3>
              <p className="text-xs text-slate-500">
                Öğrenci fotoğraflarını toplu olarak yükleyip sistemdeki
                kayıtlarla otomatik eşleştirebilirsiniz.
              </p>
            </div>
            <button
              onClick={() => setIsBulkUploadOpen(false)}
              className="p-1 text-slate-400 hover:text-slate-600 hover:bg-white rounded-full border border-slate-150 transition-colors shadow-xs cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Sol taraf: Drag & Drop Yükleme Alanı */}
            <div className="lg:col-span-1 bg-white border border-slate-200 p-5 rounded-2xl flex flex-col items-center justify-center text-center min-h-[200px] relative hover:border-indigo-400 transition-all group">
              <input
                type="file"
                multiple
                accept="image/*"
                id="bulk-student-photos-input"
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={handleBulkPhotoChange}
              />
              <div className="space-y-3 pointer-events-none flex flex-col items-center">
                <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <ImageIcon className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-700">
                    Fotoğrafları Buraya Bırakın
                  </p>
                  <p className="text-[11px] text-slate-400">
                    veya tıklayarak dosya seçin
                  </p>
                </div>
                <div className="bg-slate-50 px-2 rounded-md py-1 border border-slate-100">
                  <span className="text-[10px] text-slate-400 font-mono">
                    Örn. dosya adı:{" "}
                    <b className="text-slate-600 font-bold">
                      "201 Ahmet Yılmaz.jpg"
                    </b>
                  </span>
                </div>
              </div>
            </div>

            {/*  Sağ taraf: Otomatik Eşleşme Sonuç Günlüğü */}
            <div className="lg:col-span-2 bg-white border border-slate-200 p-5 rounded-2xl flex flex-col max-h-[250px]">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                <span className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  Eşleştirme Sonuç Listesi ({bulkUploadLogs.length} Dosya)
                </span>
                {bulkUploadLogs.length > 0 && (
                  <button
                    onClick={() => setBulkUploadLogs([])}
                    className="text-[10px] font-bold text-indigo-600 hover:underline transition-all cursor-pointer"
                  >
                    Günlüğü Temizle
                  </button>
                )}
              </div>

              <div className="overflow-y-auto flex-1 space-y-2 pr-1 scrollbar-thin scrollbar-thumb-slate-200">
                {bulkUploadLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center gap-3 p-2.5 bg-slate-50/50 hover:bg-slate-50 border border-slate-100 rounded-xl transition-colors"
                  >
                    <img
                      src={log.preview || undefined}
                      alt=""
                      className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p
                        className="text-xs font-semibold text-slate-700 truncate"
                        title={log.filename}
                      >
                        {log.filename}
                      </p>

                      {log.status === "success" ? (
                        <p className="text-[10px] text-emerald-600 font-medium flex items-center gap-1 mt-0.5">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                          <span>
                            Eşleşti: <b>{log.matchedNo}</b> - {log.matchedName}
                          </span>
                        </p>
                      ) : (
                        <p className="text-[10px] text-rose-500 font-medium flex items-center gap-1 mt-0.5">
                          <XCircle className="w-3.5 h-3.5 shrink-0 text-rose-500" />
                          <span>{log.message}</span>
                        </p>
                      )}
                    </div>
                  </div>
                ))}

                {bulkUploadLogs.length === 0 && (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400">
                    <FileImage className="w-8 h-8 text-slate-300 stroke-1 mb-2" />
                    <p className="text-xs font-medium">
                      Henüz yüklenmiş öğrenci fotoğrafı bulunmuyor.
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Dosya ismindeki okul numaralarından otomatik öğrenci
                      eşleşmesi yapılır.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Advanced Filters block */}
      <div
        id="filter-wrapper"
        className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4"
      >
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
          {/* Left search */}
          <div className="relative flex-1">
            <Search className="w-4.5 h-4.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="student-search-input"
              type="text"
              placeholder="Öğrenci adı, ID numarası veya e-posta ile ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200/80 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
          </div>

          {/* Filters Select boxes */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-500 font-medium">
                Filtreler:
              </span>
            </div>

            <select
              id="classroom-filter"
              value={selectedClassroom}
              onChange={(e) => setSelectedClassroom(e.target.value)}
              className="bg-slate-50 border border-slate-200/80 text-xs px-3 py-2.5 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-600 font-medium focus:outline-none"
            >
              <option value="Tümü">Sınıf: Tümü</option>
              {classrooms
                .filter((c) => c !== "Tümü")
                .map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Student Directory Table Card */}
      <div
        id="student-table"
        className="bg-white border border-slate-100 shadow-sm rounded-2xl overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="px-6 py-4">Öğrenci No</th>
                <th className="px-6 py-4">Öğrenci Bilgisi</th>
                <th className="px-6 py-4">Sınıf</th>
                <th className="px-6 py-4">Doğum Tarihi / Yeri</th>
                <th className="px-6 py-4 text-center">OÖB</th>
                <th className="px-6 py-4">Veli İrtibat</th>
                <th className="px-6 py-4">Açık Adres</th>
                <th className="px-6 py-4">Durum</th>
                <th className="px-6 py-4 text-right">
                  <div className="flex justify-end items-center px-2">
                    <input
                      type="checkbox"
                      className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      checked={
                        filteredStudents.length > 0 &&
                        selectedStudentIds.length === filteredStudents.length
                      }
                      onChange={handleSelectAll}
                      title="Tümünü Seç"
                    />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((student) => (
                <tr
                  id={`student-row-${student.id}`}
                  key={student.id}
                  className="hover:bg-slate-50/50 transition-colors group"
                >
                  {/* Student ID */}
                  <td className="px-6 py-4 whitespace-nowrap font-mono text-xs font-bold text-slate-700">
                    {student.id}
                  </td>

                  {/* Student Details avatar + name */}
                  <td className="px-6 py-4.5 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <img
                        src={student.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(student.name)}&background=4f46e5&color=fff`}
                        alt={student.name}
                        className="w-10 h-10 rounded-xl object-cover shrink-0 border border-slate-100 shadow-sm"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            `https://ui-avatars.com/api/?name=${encodeURIComponent(student.name)}&background=4f46e5&color=fff`;
                        }}
                      />
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-800 text-sm group-hover:text-indigo-600 transition-colors">
                          {student.name}
                        </span>
                        {student.phone ? (
                          <span className="text-[10px] text-slate-400 font-medium mt-0.5 flex items-center gap-1">
                            <Phone className="w-2.5 h-2.5 text-slate-300 shrink-0" />
                            <span>{student.phone}</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-300 italic mt-0.5">
                            Telefon Yok
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Classroom */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col gap-1 items-start">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100/30">
                        <Bookmark className="w-3.5 h-3.5" />
                        {student.classroom}
                      </span>
                      {student.group && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-100/30">
                          {student.group}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Birth Date / Location */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col text-xs text-slate-600 font-medium">
                      <div className="flex items-center gap-1 text-slate-700 font-bold">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{student.dob ? student.dob : "-"}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 mt-0.5 pl-4.5">
                        {student.pob ? student.pob : "-"}
                      </span>
                    </div>
                  </td>

                  {/* OÖB Success metric */}
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="flex flex-col items-center">
                      {student.oob !== undefined ? (
                        <>
                          <span className="text-sm font-extrabold text-indigo-600">
                            {student.oob}
                          </span>
                          <div className="w-16 h-1.5 bg-slate-100 rounded-full mt-1.5 overflow-hidden">
                            <div
                              className="h-full bg-indigo-500"
                              style={{
                                width: `${Math.min(student.oob, 100)}%`,
                              }}
                            ></div>
                          </div>
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </div>
                  </td>

                  {/* Parent / Contact details */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col gap-0.5 text-xs text-slate-600 font-medium">
                      <span className="font-bold text-slate-700">
                        {student.parentName}
                      </span>
                      <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                        <Phone className="w-3 h-3 shrink-0" />
                        <span>{student.parentPhone}</span>
                      </div>
                    </div>
                  </td>

                  {/* Home residency Address */}
                  <td
                    className="px-6 py-4 max-w-[180px] truncate text-xs text-slate-600 font-medium"
                    title={student.address}
                  >
                    <div className="flex items-start gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                      <span className="truncate">
                        {student.address ? (
                          student.address
                        ) : (
                          <span className="text-slate-400 italic">
                            Adres yok
                          </span>
                        )}
                      </span>
                    </div>
                  </td>

                  {/* Status badge toggler */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-extrabold border ${
                        student.status === "Aktif"
                          ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                          : "bg-slate-300/10 text-slate-400 border-slate-300/20"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${student.status === "Aktif" ? "bg-emerald-500" : "bg-slate-400"}`}
                      ></span>
                      {student.status}
                    </span>
                  </td>

                  {/* Actions column */}
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => openEditModal(student)}
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50/50 rounded-xl transition-colors cursor-pointer"
                        title="Düzenle"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(student.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50/50 rounded-xl transition-colors cursor-pointer"
                        title="Kaydı Sil"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <div className="pl-2 border-l border-slate-100 flex items-center ml-1">
                        <input
                          type="checkbox"
                          checked={selectedStudentIds.includes(student.id)}
                          onChange={(e) => handleSelectStudent(student.id, e)}
                          onClick={(e) => e.stopPropagation()}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredStudents.length === 0 && (
                <tr id="empty-results-row">
                  <td
                    colSpan={7}
                    className="px-6 py-12 text-center text-slate-400 font-medium"
                  >
                    Aradığınız kriterlere uygun herhangi bir öğrenci kaydı
                    bulunamadı.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Directory Footer counts */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 bg-slate-50/30">
          <span>
            Toplam <b>{filteredStudents.length}</b> öğrenci kaydı
            listelenmektedir.
          </span>
          <span className="font-semibold text-indigo-600">
            Sistem Çevrimiçi
          </span>
        </div>
      </div>

      {/* Slide-in Beautiful modal or card Dialog for Adding or Editing student */}
      {isModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsModalOpen(false);
            }
          }}
          id="student-modal-overlay"
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
        >
          <div
            id="student-modal-container"
            className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto flex flex-col p-6 animate-fadeIn"
          >
            {/* Modal Heading */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4 shrink-0">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-lg">
                  {editingStudent
                    ? `${editingStudent.name} Kaydını Düzenle`
                    : "Yeni Öğrenci Başvurusu / Kayıt"}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error notifications block inside modal */}
            {formError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl flex items-center gap-2 text-xs mb-4">
                <AlertCircle className="w-4.5 h-4.5 shrink-0" />
                <span className="font-semibold">{formError}</span>
              </div>
            )}

            {/* Modal entry form */}
            <form
              onSubmit={handleFormSubmit}
              className="space-y-4 text-xs font-medium text-slate-600 flex-1"
            >
              {/* Profile Image Personal Single Upload */}
              <div>
                <label className="block text-slate-700 font-bold mb-1.5">
                  Öğrenci Fotoğrafı
                </label>
                <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-2xl border border-slate-150">
                  <img
                    src={
                      formData.avatar ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.name || "Öğrenci")}&background=4f46e5&color=fff`
                    }
                    alt="Öğrenci Fotoğrafı"
                    className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shadow-xs"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.name || "Öğrenci")}&background=4f46e5&color=fff`;
                    }}
                  />
                  <div className="space-y-1">
                    <input
                      type="file"
                      accept="image/*"
                      id="student-avatar-upload-file"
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
                      htmlFor="student-avatar-upload-file"
                      className="bg-white border border-slate-200 text-slate-700 font-bold text-[11px] px-3 py-2 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors inline-block"
                    >
                      Profil Fotoğrafı Seç...
                    </label>
                    <p className="text-[10px] text-slate-400">
                      Dosya seçerek öğrencinin profil fotoğrafını tek tek
                      yükleyebilirsiniz.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    Öğrenci No *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!!editingStudent}
                    placeholder="Örn: ÖGR-208"
                    value={formData.id}
                    onChange={(e) =>
                      setFormData({ ...formData, id: e.target.value })
                    }
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500 font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    Öğrenci Adı Soyadı *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: Ahmet Yılmaz"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none font-semibold text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    Sınıf Şubesi *
                  </label>
                  {systemClassrooms.length > 0 ? (
                    <select
                      value={formData.classroom}
                      onChange={(e) =>
                        setFormData({ ...formData, classroom: e.target.value })
                      }
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none bg-white font-medium text-slate-800"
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
                      placeholder="Örn: 12-A"
                      value={formData.classroom}
                      onChange={(e) =>
                        setFormData({ ...formData, classroom: e.target.value })
                      }
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none text-slate-800 font-semibold"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    Öğrenci Cep Tel
                  </label>
                  <input
                    type="text"
                    placeholder="05XX XXX XX XX"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    Doğum Tarihi
                  </label>
                  <input
                    type="date"
                    value={formData.dob}
                    onChange={(e) =>
                      setFormData({ ...formData, dob: e.target.value })
                    }
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none bg-white text-slate-800 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    Doğum Yeri
                  </label>
                  <input
                    type="text"
                    placeholder="Örn: Üsküdar, İstanbul"
                    value={formData.pob}
                    onChange={(e) =>
                      setFormData({ ...formData, pob: e.target.value })
                    }
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none font-medium text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    OÖB (Ortaöğretim Başarı Puanı)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    placeholder="Örn: 92.45"
                    value={formData.oob}
                    onChange={(e) =>
                      setFormData({ ...formData, oob: e.target.value })
                    }
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none font-semibold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    Kayıt Durumu
                  </label>
                  <div className="flex gap-4 pt-2.5">
                    <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                      <input
                        type="radio"
                        name="status"
                        value="Aktif"
                        checked={formData.status === "Aktif"}
                        onChange={() =>
                          setFormData({ ...formData, status: "Aktif" })
                        }
                        className="text-indigo-600 focus:ring-indigo-500 text-sm"
                      />
                      <span className="text-sm">Aktif</span>
                    </label>
                    <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                      <input
                        type="radio"
                        name="status"
                        value="Pasif"
                        checked={formData.status === "Pasif"}
                        onChange={() =>
                          setFormData({ ...formData, status: "Pasif" })
                        }
                        className="text-indigo-600 focus:ring-indigo-500 text-sm"
                      />
                      <span className="text-sm">Pasif</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-slate-700 font-bold mb-1">
                  Öğrenci Açık Adresi
                </label>
                <textarea
                  rows={2}
                  placeholder="Seçili öğrencinin açık ikametgah adresi..."
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none font-medium text-slate-800"
                />
              </div>

              <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-4">
                <p className="font-extrabold text-slate-800 text-xs tracking-tight border-b border-slate-200 pb-1.5">
                  Veli İrtibat Bilgileri
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-600 font-bold mb-1">
                      Veli Ad Soyad *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Örn: Ramazan Yılmaz"
                      value={formData.parentName}
                      onChange={(e) =>
                        setFormData({ ...formData, parentName: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-bold mb-1">
                      Veli Cep Telefonu
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: 0532..."
                      value={formData.parentPhone}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          parentPhone: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl cursor-pointer transition-colors"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl cursor-pointer flex items-center gap-1.5 font-bold shadow-md shadow-indigo-600/10 transition-colors"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {editingStudent
                      ? "Değişiklikleri Kaydet"
                      : "Öğrenciyi Kaydet"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- ÖĞRENCİ ÖZ-KAYIT QR KODU MODAL --- */}
      {isQrModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsQrModalOpen(false);
            }
          }}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl border border-slate-100 max-w-md w-full p-6 shadow-2xl relative space-y-5 animate-scaleUp">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="space-y-0.5">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-emerald-600" />
                  <span>Kendi Kendine Kayıt QR Kodu</span>
                </h3>
                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                  Hızlı Öğrenci Başvuru Sistemi
                </p>
              </div>
              <button
                onClick={() => setIsQrModalOpen(false)}
                className="p-1 px-2 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-lg border border-slate-200 cursor-pointer text-xs"
              >
                Kapat
              </button>
            </div>

            {/* Explanations */}
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Aşağıdaki <strong className="text-slate-800">QR KODU</strong>{" "}
              öğrencilerinize veya velilerinize okutarak, cep telefonlarından
              hızlıca kendi kayıt formunu doldurmalarını sağlayabilirsiniz.
            </p>

            {/* QR Frame Component */}
            <div className="flex flex-col items-center justify-center bg-slate-50 border border-slate-150 rounded-2xl p-6 space-y-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200/60 shadow-lg relative shrink-0">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(window.location.origin.replace("ais-dev-", "ais-pre-") + window.location.pathname + "?mode=student-register")}`}
                  alt="Öğrenci Kayıt QR"
                  className="w-44 h-44 object-contain"
                />
                <div className="absolute inset-x-0 -bottom-2 flex justify-center">
                  <span className="bg-emerald-500 text-white font-extrabold text-[8px] px-2.5 py-1 rounded-full border border-white shadow-xs uppercase tracking-widest animate-pulse">
                    TARATINIZ
                  </span>
                </div>
              </div>
              <p className="text-[10px] text-slate-400 font-extrabold text-center font-mono">
                {window.location.origin.replace("ais-dev-", "ais-pre-") + window.location.pathname}
                ?mode=student-register
              </p>
            </div>

            {/* Input URL Copy Field */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-slate-500 uppercase">
                Açık Kayıt Bağlantısı (Link)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={
                    window.location.origin.replace("ais-dev-", "ais-pre-") +
                    window.location.pathname +
                    "?mode=student-register"
                  }
                  className="bg-slate-50 border border-slate-200 text-slate-600 font-semibold font-mono text-[10px] px-3 py-2.5 rounded-xl flex-1 focus:outline-none"
                />
                <button
                  onClick={() => {
                    const url =
                      window.location.origin.replace("ais-dev-", "ais-pre-") +
                      window.location.pathname +
                      "?mode=student-register";
                    navigator.clipboard.writeText(url);
                    setLinkCopied(true);
                    setTimeout(() => setLinkCopied(false), 2000);
                  }}
                  className="bg-slate-900 text-white font-semibold text-[11px] p-2.5 rounded-xl hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  {linkCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Kopyalandı</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Kopyala</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Quick Actions Footer */}
            <div className="pt-3 border-t border-slate-100 flex items-center gap-3">
              <a
                href={
                  window.location.origin.replace("ais-dev-", "ais-pre-") +
                  window.location.pathname +
                  "?mode=student-register"
                }
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 transition-colors text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Formu Yeni Sekmede Aç</span>
              </a>
            </div>
          </div>
        </div>
      )}
      {/* Delete Confirmation Modal */}
      {studentToDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl flex flex-col items-center p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center text-red-500 mb-6">
              <Trash2 className="w-8 h-8" />
            </div>
            <h3 className="font-extrabold justify-center text-slate-800 text-xl mb-2">
              Öğrenci Kaydını Sil?
            </h3>
            <p className="text-slate-500 font-medium text-sm mb-8">
              Bu öğrenci kaydı kalıcı olarak silinecektir ve geri alınamaz. Onaylıyor musunuz?
            </p>
            <div className="flex w-full gap-3">
              <button
                onClick={() => setStudentToDelete(null)}
                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                onClick={() => {
                  setStudents((prev) => prev.filter((student) => student.id !== studentToDelete));
                  if (selectedStudentIds.includes(studentToDelete)) {
                     setSelectedStudentIds(prev => prev.filter(id => id !== studentToDelete));
                  }
                  setStudentToDelete(null);
                }}
                className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-colors shadow-sm shadow-red-200 cursor-pointer"
              >
                Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- GRUPLARA ÖĞRENCİ ATAMA MODALI --- */}
      {isGroupAssignmentModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsGroupAssignmentModalOpen(false);
            }
          }}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-[32px] border border-slate-100 max-w-2xl w-full p-6 md:p-8 shadow-2xl relative flex flex-col max-h-[90vh] overflow-hidden space-y-6 animate-scaleUp">
            {/* Close button */}
            <button
              onClick={() => setIsGroupAssignmentModalOpen(false)}
              className="absolute top-6 right-6 p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-full transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="space-y-1 shrink-0">
              <h3 className="text-lg font-black text-slate-800 flex items-center gap-2.5">
                <Users className="w-6 h-6 text-violet-600 animate-pulse" />
                <span>Gruplara Öğrenci Atama</span>
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Sınıf şubesi ve grup seçerek öğrencileri hızlıca gruplara dahil edin veya çıkarın.
              </p>
            </div>

            {/* Scrollable Content Container */}
            <div className="flex-1 overflow-y-auto space-y-6 pr-1 scrollbar-thin">
              {/* Step 1: Selection Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100 shrink-0">
                {/* Class branch selection */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                    Sınıf Şubesi Seçin
                  </label>
                  <select
                    value={activeAssignClassroom}
                    onChange={(e) => setAssignClassroom(e.target.value)}
                    className="w-full h-11 px-3.5 bg-white border border-slate-200 focus:border-indigo-500 rounded-xl text-xs font-bold transition-all focus:ring-2 focus:ring-indigo-100 focus:outline-none cursor-pointer shadow-xs"
                  >
                    {Array.from(new Set([
                      ...systemClassrooms.map(c => c.name),
                      ...students.map(s => s.classroom)
                    ])).filter(Boolean).sort((a, b) => a.localeCompare(b, "tr", { numeric: true, sensitivity: "base" })).map((cls) => (
                      <option key={cls} value={cls}>
                        {cls} Sınıfı
                      </option>
                    ))}
                  </select>
                </div>

                {/* Group selection */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                    Sınıf İçi Grup Seçin
                  </label>
                  <div className="flex flex-col gap-2">
                    <select
                      value={assignGroup}
                      onChange={(e) => {
                        setAssignGroup(e.target.value);
                        if (e.target.value !== "Özel") {
                          setAssignCustomGroup("");
                        }
                      }}
                      className="w-full h-11 px-3.5 bg-white border border-slate-200 focus:border-indigo-500 rounded-xl text-xs font-bold transition-all focus:ring-2 focus:ring-indigo-100 focus:outline-none cursor-pointer shadow-xs"
                    >
                      {availableGroups.length > 0 ? (
                        availableGroups.map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))
                      ) : (
                        <option value="">(Grup Tanımlanmamış)</option>
                      )}
                      <option value="Özel">Özel Grup Adı Tanımla...</option>
                    </select>

                    {assignGroup === "Özel" && (
                      <input
                        type="text"
                        value={assignCustomGroup}
                        onChange={(e) => setAssignCustomGroup(e.target.value)}
                        placeholder="Örn: Dil Sınıfı, A Grubu vb..."
                        className="w-full h-10 px-3.5 bg-white border border-slate-200 focus:border-indigo-500 rounded-xl text-xs font-semibold transition-all focus:ring-2 focus:ring-indigo-100 focus:outline-none animate-fadeIn shadow-xs"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Step 2: Student Search & Add */}
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                    Öğrenci Bul ve Gruba Ekle
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={assignSearchQuery}
                      onChange={(e) => setAssignSearchQuery(e.target.value)}
                      placeholder="Eklenecek öğrencinin adı, soyadı veya okul numarası..."
                      className="w-full h-11 pl-10 pr-4 bg-slate-50 hover:bg-slate-100 focus:bg-white border border-slate-200 focus:border-indigo-500 rounded-xl text-xs font-medium transition-all focus:ring-2 focus:ring-indigo-100 focus:outline-none shadow-xs"
                    />
                  </div>
                </div>

                {/* Searched Results List */}
                {assignSearchQuery.trim() !== "" && (
                  <div className="border border-slate-100 rounded-2xl overflow-hidden bg-slate-50/50 p-2 space-y-2 animate-fadeIn max-h-52 overflow-y-auto scrollbar-thin">
                    <div className="px-2 pt-1 pb-1 flex justify-between items-center shrink-0">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                        Arama Sonuçları ({searchedStudentsForAssignment.length})
                      </span>
                    </div>
                    {searchedStudentsForAssignment.length > 0 ? (
                      <div className="divide-y divide-slate-100 bg-white border border-slate-100 rounded-xl overflow-hidden">
                        {searchedStudentsForAssignment.map((student) => {
                          const isInSelectedGroup = student.classroom === activeAssignClassroom && student.group === activeAssignGroup;
                          return (
                            <div
                              key={student.id}
                              className="p-3 flex items-center justify-between text-xs hover:bg-slate-50/80 transition-colors"
                            >
                              <div className="space-y-0.5">
                                <span className="font-extrabold text-slate-800">
                                  {student.name}
                                </span>
                                <div className="flex items-center gap-2 text-[10px] text-slate-400 font-semibold">
                                  <span className="bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-bold">
                                    No: {student.id}
                                  </span>
                                  <span>•</span>
                                  <span>{student.classroom || "Sınıfsız"}</span>
                                  {student.group && (
                                    <>
                                      <span>•</span>
                                      <span className="text-violet-600">{student.group}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                              <button
                                onClick={() => addStudentToSelectedGroup(student.id)}
                                disabled={isInSelectedGroup}
                                className={`h-8 px-3 rounded-xl text-[10px] font-extrabold transition-all flex items-center gap-1 cursor-pointer ${
                                  isInSelectedGroup
                                    ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                                    : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs"
                                }`}
                              >
                                {isInSelectedGroup ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                                    <span>Grupta</span>
                                  </>
                                ) : (
                                  <>
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Gruba Ekle</span>
                                  </>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-400 italic text-center py-4">
                        Öğrenci bulunamadı.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Step 3: Current Members of the Group */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                    Gruptaki Öğrenci Listesi ({currentGroupMembers.length})
                  </span>
                  <span className="text-[10px] font-bold text-violet-600 bg-violet-50 px-2.5 py-0.5 rounded-full uppercase">
                    {activeAssignClassroom} • {activeAssignGroup || "Grup Yok"}
                  </span>
                </div>

                {currentGroupMembers.length > 0 ? (
                  <div className="border border-slate-150/60 rounded-2xl overflow-hidden divide-y divide-slate-100 max-h-56 overflow-y-auto scrollbar-thin shadow-xs">
                    {currentGroupMembers.map((student) => (
                      <div
                        key={student.id}
                        className="p-3 bg-white hover:bg-slate-50/50 flex items-center justify-between text-xs transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold font-mono">
                            {student.avatar ? (
                              <img src={student.avatar} className="w-full h-full rounded-full object-cover" />
                            ) : (
                              student.name.charAt(0)
                            )}
                          </div>
                          <div className="space-y-0.5">
                            <span className="font-extrabold text-slate-800">{student.name}</span>
                            <p className="text-[10px] text-slate-400 font-medium">
                              Okul No: {student.id}
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => removeStudentFromSelectedGroup(student.id)}
                          className="p-1.5 hover:bg-rose-50 text-rose-500 rounded-lg transition-colors cursor-pointer"
                          title="Gruptan Çıkar"
                        >
                          <UserMinus className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-6 text-center">
                    <p className="text-xs text-slate-400 font-medium leading-relaxed max-w-sm mx-auto">
                      Seçilen <strong className="text-slate-600">{activeAssignClassroom}</strong> sınıfı{" "}
                      <strong className="text-slate-600">{activeAssignGroup || "Grupsuz"}</strong> grubunda şu an kayıtlı öğrenci bulunmuyor. Yukarıdaki arama kutusunu kullanarak bu gruba öğrenci dahil edebilirsiniz.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Footer buttons */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end shrink-0">
              <button
                onClick={() => setIsGroupAssignmentModalOpen(false)}
                className="h-11 px-6 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm"
              >
                Tamamla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
