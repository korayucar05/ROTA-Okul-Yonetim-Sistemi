import React, { useState, useEffect } from "react";
import localforage from "localforage";
import {
  Send,
  Paperclip,
  Users,
  Search,
  X,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  ChevronDown,
  ChevronRight,
  FileUp,
  Scan,
  MessageSquare,
  MessageCircle,
  Square,
  CheckSquare,
  Plus,
  Trash2,
  FolderPlus,
  AlertTriangle,
  UserCheck,
} from "lucide-react";

interface CustomGroupMember {
  id: string;
  name: string;
  role: string;
  class?: string;
  parentName?: string;
  studentName?: string;
}

interface CustomSubGroup {
  id: string;
  name: string;
  members: CustomGroupMember[];
}

interface CustomGroup {
  id: string;
  name: string;
  members: CustomGroupMember[];
  subGroups?: CustomSubGroup[];
}

// Mock list for searching recipients
const MOCK_RECIPIENTS = [
  { id: "t1", name: "Ahmet Yılmaz", role: "Öğretmen", branch: "Matematik", dutyDay: "Pazartesi" },
  { id: "t2", name: "Ayşe Demir", role: "Öğretmen", branch: "Fizik", dutyDay: "Salı" },
  { id: "t3", name: "Fatma Şahin", role: "Öğretmen", branch: "Matematik", dutyDay: "Çarşamba" },
  { id: "s1", name: "Mehmet Kaya", role: "Öğrenci Velisi", class: "9-A" },
  { id: "s2", name: "Zeynep Çelik", role: "Öğrenci Velisi", class: "10-C" },
  { id: "p1", name: "Hasan Tahsin", role: "Müdür", branch: "Yönetim", dutyDay: "Pazartesi" },
];

export default function MessagesModule() {
  const [messageText, setMessageText] = useState("");
  const [recipientGroup, setRecipientGroup] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");

  const [allRecipients, setAllRecipients] = useState<any[]>(MOCK_RECIPIENTS);
  const [students, setStudents] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [expandedClasses, setExpandedClasses] = useState<{ [key: string]: boolean }>({});
  const [expandedBranches, setExpandedBranches] = useState<{ [key: string]: boolean }>({});
  
  const [customGroups, setCustomGroups] = useState<CustomGroup[]>([]);
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");

  const [newGroupDraftMembers, setNewGroupDraftMembers] = useState<CustomGroupMember[]>([]);
  const [groupCreationSearch, setGroupCreationSearch] = useState("");
  const [manualMemberName, setManualMemberName] = useState("");
  const [manualMemberRole, setManualMemberRole] = useState("Öğrenci");
  const [manualMemberClass, setManualMemberClass] = useState("");

  const [activeGroupSearch, setActiveGroupSearch] = useState("");
  const [activeManualName, setActiveManualName] = useState("");
  const [activeManualRole, setActiveManualRole] = useState("Öğrenci");
  const [activeManualClass, setActiveManualClass] = useState("");
  
  const [whatsappConfig, setWhatsappConfig] = useState<any>(null);

  // Load custom groups on mount
  useEffect(() => {
    localforage.getItem("school_whatsapp_custom_groups").then((saved: any) => {
      if (saved) {
        setCustomGroups(saved);
      } else {
        try {
          const ls = localStorage.getItem("school_whatsapp_custom_groups");
          if (ls) {
            setCustomGroups(JSON.parse(ls));
          }
        } catch {}
      }
    });
    localforage.getItem("whatsappConfig").then((saved: any) => {
      if (saved) setWhatsappConfig(saved);
    });
  }, []);
  
  useEffect(() => {
    localforage.getItem("school_students").then((savedStudents: any) => {
      let studentsList = [];
      if (savedStudents) {
        studentsList = savedStudents;
      } else {
        try {
          const lsStudents = localStorage.getItem("school_students");
          if (lsStudents) {
            studentsList = JSON.parse(lsStudents);
          }
        } catch {}
      }
      setStudents(studentsList);

      // Group and set expanded classes to false by default
      const initialExpanded: { [key: string]: boolean } = {};
      studentsList.forEach((s: any) => {
        if (s.classroom) {
          initialExpanded[s.classroom] = false;
        }
      });
      setExpandedClasses(initialExpanded);

      localforage.getItem("school_teachers").then((savedTeachers: any) => {
        let teachersList = [];
        if (savedTeachers) {
          teachersList = savedTeachers;
        } else {
          try {
            const lsTeachers = localStorage.getItem("school_teachers");
            if (lsTeachers) {
              teachersList = JSON.parse(lsTeachers);
            }
          } catch {}
        }
        setTeachers(teachersList);

        // Build allRecipients
        const recipients: any[] = [];
        
        // Add teachers
        recipients.push(
          ...teachersList.map((t: any) => ({
            id: t.id,
            name: t.name,
            role: "Öğretmen",
            branch: t.branch,
          }))
        );

        // Add students
        recipients.push(
          ...studentsList.map((s: any) => ({
            id: s.id,
            name: s.name,
            role: "Öğrenci",
            class: s.classroom,
            parentName: s.parentName,
          }))
        );

        // Add parents
        recipients.push(
          ...studentsList.map((s: any) => ({
            id: s.id + "-parent",
            name: s.parentName || s.name,
            role: "Öğrenci Velisi",
            studentName: s.name,
            class: s.classroom,
            studentId: s.id,
          }))
        );

        if (recipients.length > 0) {
          setAllRecipients(recipients);
        }
      });
    });
  }, []);

  const [selectedRecipients, setSelectedRecipients] = useState<any[]>([]);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isSmartDragging, setIsSmartDragging] = useState(false);
  const [notification, setNotification] = useState("");
  const [recipientSmartFiles, setRecipientSmartFiles] = useState<Record<string, File[]>>({});
  const [sentReport, setSentReport] = useState<any[] | null>(null);

  // Load draft birthday message and recipients if redirecting from Dashboard
  useEffect(() => {
    if (allRecipients.length > 0) {
      try {
        const draftStr = localStorage.getItem("birthday_message_draft");
        if (draftStr) {
          const draft = JSON.parse(draftStr);
          if (draft && draft.studentId) {
            // Check if real data is loaded. Mock data doesn't contain students ("Öğrenci" role)
            const isRealDataLoaded = allRecipients.some(r => r && r.role === "Öğrenci");
            if (!isRealDataLoaded) {
              return; // Wait until real database loads
            }

            let studentRec = allRecipients.find(r => r && r.id === draft.studentId && r.role === "Öğrenci");
            let parentRec = allRecipients.find(r => r && r.id === (draft.studentId + "-parent") && r.role === "Öğrenci Velisi");
            
            // Fallback for fallback/unloaded students
            if (!studentRec) {
              studentRec = {
                id: draft.studentId || `fallback-${Date.now()}`,
                name: draft.studentName || "Öğrenci",
                role: "Öğrenci",
                class: draft.classroom || "Sınıf Bilgisi Yok",
                parentName: draft.parentName
              };
            }
            if (!parentRec && draft.parentName) {
              parentRec = {
                id: (draft.studentId || `fallback-${Date.now()}`) + "-parent",
                name: draft.parentName,
                role: "Öğrenci Velisi",
                studentName: draft.studentName || "Öğrenci",
                class: draft.classroom || "Sınıf Bilgisi Yok",
                studentId: draft.studentId
              };
            }

            // Create a virtual File representing the prepared birthday card as a JPG named with student's ID/number
            const studentIdClean = draft.studentId.toString();
            const fileName = `${studentIdClean}.jpg`;
            const birthdayCardFile = new File(
              [draft.message || ""],
              fileName,
              { type: "image/jpeg" }
            );

            // Send to recipientSmartFiles (Akıllı Dosya Seçimi)
            setRecipientSmartFiles((prev) => {
              const updated = { ...prev };
              if (studentRec) {
                updated[studentRec.id] = [birthdayCardFile];
              }
              if (parentRec) {
                updated[parentRec.id] = [birthdayCardFile];
              }
              return updated;
            });

            const toSelect = [];
            if (studentRec) toSelect.push(studentRec);
            if (parentRec) toSelect.push(parentRec);
            
            if (toSelect.length > 0) {
              setSelectedRecipients(toSelect);
              setRecipientGroup("custom");
            }
            if (draft.message) {
              setMessageText(draft.message);
            }

            // Clear draft so it only acts once
            localStorage.removeItem("birthday_message_draft");
          }
        }
      } catch (err) {
        console.error("Error loading birthday message draft", err);
      }
    }
  }, [allRecipients]);

  const handleSearchDrop = (recipient: any) => {
    if (!selectedRecipients.find((r) => r.id === recipient.id)) {
      setSelectedRecipients((prev) => [...prev, recipient]);
    }
    setSearchTerm("");
  };

  const removeRecipient = (id: string) => {
    setSelectedRecipients((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSelectAllRecipients = () => {
    setSelectedRecipients(allRecipients);
    triggerNotification("Sistemdeki tüm alıcılar seçilenler listesine eklendi.");
  };

  const handleClearAllRecipients = () => {
    setSelectedRecipients([]);
    setRecipientSmartFiles({});
    triggerNotification("Seçilen tüm alıcılar ve dosyalar temizlendi.");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachedFiles((prev) => [
        ...prev,
        ...Array.from(e.target.files || []),
      ]);
    }
  };

  const processSmartFiles = (filesArray: File[]) => {
    if (filesArray.length === 0) return;
    const matchedRecs: any[] = [];
    const newSmartFiles = { ...recipientSmartFiles } as any;
    let matchedCount = 0;
    let unmatchedCount = 0;

    // Clean string helper for Turkish letters
    const cleanStr = (s: string) => {
      return (s || "").toLowerCase()
        .replace(/ı/g, 'i')
        .replace(/ğ/g, 'g')
        .replace(/ü/g, 'u')
        .replace(/ş/g, 's')
        .replace(/ö/g, 'o')
        .replace(/ç/g, 'c');
    };

    // Determine custom group members if active
    let groupMembers: any[] = [];
    if (recipientGroup.startsWith("custom_group_")) {
      const activeGroupId = recipientGroup.replace("custom_group_", "");
      const activeGroup = customGroups.find(g => g.id === activeGroupId);
      if (activeGroup) {
        groupMembers = activeGroup.members || [];
      }
    } else if (recipientGroup.startsWith("custom_subgroup_")) {
      const parts = recipientGroup.replace("custom_subgroup_", "").split("_");
      const activeGroupId = parts[0];
      const activeSubGroupId = parts[1];
      const activeGroup = customGroups.find(g => g.id === activeGroupId);
      if (activeGroup) {
        const activeSubGroup = (activeGroup.subGroups || []).find(sg => sg.id === activeSubGroupId);
        if (activeSubGroup) {
          groupMembers = activeSubGroup.members || [];
        }
      }
    }

    // Build active candidates pool based on recipientGroup and searchTerm
    const term = searchTerm.toLowerCase().trim();
    const candidatesPool = allRecipients.filter((r) => {
      // 1. Filter by recipientGroup
      if (recipientGroup === "custom") {
        if (r.role !== "Öğrenci") return false;
      } else if (recipientGroup === "parents") {
        if (r.role !== "Öğrenci Velisi") return false;
      } else if (recipientGroup.startsWith("teachers")) {
        if (r.role !== "Öğretmen" && r.role !== "Müdür" && r.role !== "Yönetim") return false;
      } else if (recipientGroup.startsWith("custom_group_") || recipientGroup.startsWith("custom_subgroup_")) {
        const inGroup = groupMembers.some(m => m.id === r.id);
        if (!inGroup) return false;
      }

      // 2. Filter by searchTerm if not empty
      if (term) {
        const nameMatch = (r.name || "").toLowerCase().includes(term);
        const roleMatch = (r.role || "").toLowerCase().includes(term);
        const studentMatch = r.studentName && r.studentName.toLowerCase().includes(term);
        const classMatch = r.class && r.class.toLowerCase().includes(term);
        const branchMatch = r.branch && r.branch.toLowerCase().includes(term);
        const idMatch = r.id && r.id.toString().toLowerCase().includes(term);
        if (!(nameMatch || roleMatch || studentMatch || classMatch || branchMatch || idMatch)) {
          return false;
        }
      }

      return true;
    });

    filesArray.forEach((file) => {
      const fileName = file.name;
      const baseName = fileName.substring(0, fileName.lastIndexOf('.')) || fileName;
      const cleanFileName = cleanStr(baseName);

      // Extract digits (school/student numbers)
      const fileDigits = baseName.match(/\d+/g) || [];
      const hasNumber = fileDigits.length > 0;

      let matchedForThisFile = false;

      if (hasNumber) {
        // Rule 3: If both school number and name-surname exist, compare ONLY school number.
        // Rule 1: Match school number with student details inside the candidatesPool.
        candidatesPool.forEach((rec) => {
          let isIdMatch = false;

          if (rec.role === "Öğrenci Velisi") {
            // Compare with the student's ID (school number)
            const cleanStudentId = (rec.studentId || "").toString().replace("-parent", "");
            isIdMatch = fileDigits.some(digitGroup => digitGroup === cleanStudentId);
          } else {
            // Clean the recipient's school number (remove parent suffix if checking raw student id)
            const cleanRecId = rec.id.toString().replace("-parent", "");
            isIdMatch = fileDigits.some(digitGroup => digitGroup === cleanRecId);
          }

          if (isIdMatch) {
            matchedForThisFile = true;
            if (!matchedRecs.find(r => r.id === rec.id)) {
              matchedRecs.push(rec);
            }
            if (!newSmartFiles[rec.id]) {
              newSmartFiles[rec.id] = [];
            }
            if (!newSmartFiles[rec.id].some((f: any) => f.name === file.name)) {
              newSmartFiles[rec.id].push(file);
            }
          }
        });
      } else {
        // Rule 2: If there's no student number, and only student/teacher name and surname are present,
        // match first name and last name together (both words must match) inside the candidatesPool.
        candidatesPool.forEach((rec) => {
          const targetName = rec.role === "Öğrenci Velisi" ? (rec.studentName || "") : (rec.name || "");
          const cleanName = cleanStr(targetName);
          const nameWords = cleanName.split(/\s+/).filter(w => w.length >= 2);

          // Require both name and surname to be present together in the filename
          const isNameMatch = nameWords.length >= 2 && nameWords.every(word => cleanFileName.includes(word));

          if (isNameMatch) {
            matchedForThisFile = true;
            if (!matchedRecs.find(r => r.id === rec.id)) {
              matchedRecs.push(rec);
            }
            if (!newSmartFiles[rec.id]) {
              newSmartFiles[rec.id] = [];
            }
            if (!newSmartFiles[rec.id].some((f: any) => f.name === file.name)) {
              newSmartFiles[rec.id].push(file);
            }
          }
        });
      }

      // Rule 4: If no match was found, add unmatched info to the list, but make it unselectable (isUnmatchedFile: true) and deletable.
      if (!matchedForThisFile) {
        const unmatchedId = `unmatched-file-${file.name}`;
        const unmatchedItem = {
          id: unmatchedId,
          name: file.name,
          role: "Eşleşmeyen Dosya",
          isUnmatchedFile: true,
          file: file
        };
        if (!matchedRecs.find(r => r.id === unmatchedId)) {
          matchedRecs.push(unmatchedItem);
        }
        if (!newSmartFiles[unmatchedId]) {
          newSmartFiles[unmatchedId] = [file];
        }
        unmatchedCount++;
      } else {
        matchedCount++;
      }
    });

    if (matchedRecs.length > 0) {
      setSelectedRecipients((prev) => {
        const updated = [...prev];
        matchedRecs.forEach((r) => {
          if (!updated.some(existing => existing.id === r.id)) {
            updated.push(r);
          }
        });
        return updated;
      });
      setRecipientSmartFiles(newSmartFiles);

      let msg = `${matchedCount} dosya başarıyla eşleşti.`;
      if (unmatchedCount > 0) {
        msg += ` ${unmatchedCount} eşleşmeyen dosya listeye eklendi (alıcı bulunamadı).`;
      }
      triggerNotification(msg);
    } else {
      triggerNotification("Dosya isimlerinden okul numarası veya isim soyisim eşleşen alıcı bulunamadı.");
    }
  };

  const handleSmartFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processSmartFiles(Array.from(e.target.files));
    }
  };

  const removeFile = (index: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const triggerNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(""), 4000);
  };

  const getPhoneForRecipient = (rec: any) => {
    if (rec.phone) return rec.phone;
    if (rec.role === "Öğretmen") {
      const found = teachers.find(t => t.id === rec.id);
      return found ? found.phone : "";
    } else if (rec.role === "Öğrenci") {
      const found = students.find(s => s.id === rec.id);
      return found ? found.phone : "";
    } else if (rec.role === "Öğrenci Velisi") {
      const found = students.find(s => s.id === rec.studentId);
      return found ? found.parentPhone : "";
    }
    return "";
  };

  const cleanPhone = (phone: string) => {
    if (!phone) return "";
    let clean = phone.replace(/\D/g, "");
    if (clean.startsWith("0") && clean.length === 11) {
      clean = "9" + clean;
    } else if (clean.length === 10) {
      clean = "90" + clean;
    }
    return clean;
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          const base64Data = reader.result.split(",")[1] || "";
          resolve(base64Data);
        } else {
          reject(new Error("Dosya okunamadı."));
        }
      };
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (recipientGroup === "custom" && selectedRecipients.length === 0) {
      alert("Lütfen en az bir alıcı seçin.");
      return;
    }
    
    const hasFiles = attachedFiles.length > 0 || Object.values(recipientSmartFiles).some((files: any) => files && files.length > 0);
    if (!messageText.trim() && !hasFiles) {
      alert("Lütfen bir mesaj metni veya en az bir dosya/belge ekleyin.");
      return;
    }

    let targets: any[] = [];
    if (recipientGroup.startsWith("teachers")) {
      targets = allRecipients.filter(r => r.role === "Öğretmen" || r.role === "Müdür" || r.role === "Yönetim");
    } else if (recipientGroup === "students") {
      targets = allRecipients.filter(r => r.role === "Öğrenci");
    } else if (recipientGroup === "parents") {
      targets = allRecipients.filter(r => r.role === "Öğrenci Velisi");
    } else if (recipientGroup.startsWith("custom_group_")) {
      const activeGroupId = recipientGroup.replace("custom_group_", "");
      const activeGroup = customGroups.find(g => g.id === activeGroupId);
      targets = activeGroup ? (activeGroup.members || []) : [];
    } else if (recipientGroup.startsWith("custom_subgroup_")) {
      const parts = recipientGroup.replace("custom_subgroup_", "").split("_");
      const activeGroupId = parts[0];
      const activeSubGroupId = parts[1];
      const activeGroup = customGroups.find(g => g.id === activeGroupId);
      if (activeGroup) {
        const activeSubGroup = (activeGroup.subGroups || []).find(sg => sg.id === activeSubGroupId);
        targets = activeSubGroup ? (activeSubGroup.members || []) : [];
      }
    } else {
      targets = selectedRecipients.filter(r => !r.isUnmatchedFile);
    }

    if (targets.length === 0) {
      alert("Lütfen geçerli alıcıları seçin veya grubun boş olmadığından emin olun.");
      return;
    }

    const report = targets.map((rec) => {
      const recSpecificFiles = recipientSmartFiles[rec.id] || [];
      const generalFiles = attachedFiles;
      const combinedFiles = [...generalFiles, ...recSpecificFiles];
      const phone = getPhoneForRecipient(rec);

      return {
        id: rec.id,
        name: rec.name,
        role: rec.role,
        class: rec.class,
        studentName: rec.studentName,
        files: combinedFiles.map(f => f.name),
        rawFiles: combinedFiles, // Keep raw files for base64 upload
        message: messageText,
        phone: phone
      };
    });

    setSentReport(report);
    triggerNotification("Mesaj gönderimi başlatıldı...");

    const sendViaApi = async () => {
      let config = whatsappConfig;
      try {
        const freshConfig = await localforage.getItem("whatsappConfig");
        if (freshConfig) {
          config = freshConfig;
          setWhatsappConfig(freshConfig);
        }
      } catch (errConfig) {
        console.error("Config load error:", errConfig);
      }

      if (!config || !config.apiKey) {
        alert("WhatsApp API ayarları (API Anahtarı) yapılandırılmamış. Lütfen 'WhatsApp Entegrasyonu' sayfasından API ayarlarını yapın. Sadece rapor oluşturuldu.");
        return;
      }
      
      let successCount = 0;
      let failCount = 0;
      const failedTargets: string[] = [];

      for (const target of report) {
        if (!target.phone) {
          failCount++;
          failedTargets.push(`${target.name} (Telefon no eksik)`);
          continue;
        }
        const cleanPh = cleanPhone(target.phone);
        if (!cleanPh) {
          failCount++;
          failedTargets.push(`${target.name} (Geçersiz telefon formatı)`);
          continue;
        }
        
        try {
          const payload: any = {
            apiUrl: config.apiUrl,
            apiKey: config.apiKey,
            phone: cleanPh,
            message: target.message,
            type: "text"
          };

          if (target.rawFiles && target.rawFiles.length > 0) {
            const firstFile = target.rawFiles[0];
            const nameLower = firstFile.name.toLowerCase();
            const isImg = nameLower.endsWith(".jpg") || nameLower.endsWith(".jpeg") || nameLower.endsWith(".png");
            const isPdf = nameLower.endsWith(".pdf");

            if (isImg || isPdf) {
              try {
                const b64 = await fileToBase64(firstFile);
                payload.type = isImg ? "image" : "document";
                payload.file = b64;
                payload.filename = firstFile.name;
              } catch (fileErr) {
                console.error("Attachment processing error:", fileErr);
              }
            }
          }

          const res = await fetch("/api/whatsapp/send-direct", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          
          if (res.ok) {
            successCount++;
          } else {
            failCount++;
            const errData = await res.json().catch(() => ({}));
            failedTargets.push(`${target.name} (${errData.error || "Sunucu Hatası"})`);
          }
        } catch (e: any) {
          failCount++;
          failedTargets.push(`${target.name} (${e.message || "Bağlantı Hatası"})`);
          console.error("API send error:", e);
        }
        await new Promise(r => setTimeout(r, 1000));
      }
      
      if (failCount > 0) {
        alert(`${successCount} adet mesaj başarıyla iletildi. ${failCount} adet mesaj gönderilemedi:\n- ${failedTargets.slice(0, 5).join("\n- ")}${failedTargets.length > 5 ? "\n... ve diğerleri." : ""}`);
      } else {
        triggerNotification(`${successCount} adet mesaj API üzerinden başarıyla iletildi!`);
      }
    };

    sendViaApi();
    
    setMessageText("");
    setAttachedFiles([]);
    setSelectedRecipients([]);
    setRecipientSmartFiles({});
    setRecipientGroup("custom");
  };

  const handleCreateCustomGroup = () => {
    if (!newGroupName.trim()) {
      alert("Lütfen bir grup adı girin.");
      return;
    }
    if (newGroupDraftMembers.length === 0) {
      alert("Lütfen gruba eklemek için en az bir kişi (seçilen alıcı) bulundurun.");
      return;
    }
    
    const newGroup: CustomGroup = {
      id: "cg-" + Date.now(),
      name: newGroupName.trim(),
      members: [...newGroupDraftMembers]
    };
    
    const updatedGroups = [...customGroups, newGroup];
    setCustomGroups(updatedGroups);
    
    // Save
    import("localforage").then((lf) => {
      lf.default.setItem("school_whatsapp_custom_groups", updatedGroups).catch(e => console.error(e));
    });
    try {
      localStorage.setItem("school_whatsapp_custom_groups", JSON.stringify(updatedGroups));
    } catch {}
    
    setNewGroupName("");
    setNewGroupDraftMembers([]);
    setIsCreatingGroup(false);
    triggerNotification(`"${newGroup.name}" adlı özel grup başarıyla oluşturuldu!`);
    // Automatically select the newly created group
    setRecipientGroup(`custom_group_${newGroup.id}`);
  };

  const handleRemoveMemberFromCustomGroup = (groupId: string, memberId: string) => {
    let updatedGroups;
    if (groupId.startsWith("custom_subgroup_")) {
      const parts = groupId.replace("custom_subgroup_", "").split("_");
      const activeGroupId = parts[0];
      const activeSubGroupId = parts[1];
      updatedGroups = customGroups.map(g => {
        if (g.id === activeGroupId) {
          const subGroups = (g.subGroups || []).map(sg => {
            if (sg.id === activeSubGroupId) {
              return { ...sg, members: sg.members.filter(m => m.id !== memberId) };
            }
            return sg;
          });
          return { ...g, subGroups };
        }
        return g;
      });
    } else {
      updatedGroups = customGroups.map(g => {
        if (g.id === groupId) {
          return {
            ...g,
            members: g.members.filter(m => m.id !== memberId)
          };
        }
        return g;
      });
    }
    setCustomGroups(updatedGroups);
    
    // Save
    import("localforage").then((lf) => {
      lf.default.setItem("school_whatsapp_custom_groups", updatedGroups).catch(e => console.error(e));
    });
    try {
      localStorage.setItem("school_whatsapp_custom_groups", JSON.stringify(updatedGroups));
    } catch {}
    
    // Also remove from selected recipients if it's there
    setSelectedRecipients(prev => prev.filter(r => r.id !== memberId));
    triggerNotification("Üye özel gruptan çıkarıldı.");
  };

  const handleAddMemberToCustomGroup = (groupId: string, member: CustomGroupMember) => {
    let updatedGroups;
    if (groupId.startsWith("custom_subgroup_")) {
      const parts = groupId.replace("custom_subgroup_", "").split("_");
      const activeGroupId = parts[0];
      const activeSubGroupId = parts[1];
      
      const group = customGroups.find(g => g.id === activeGroupId);
      if (!group) return;
      const subGroup = group.subGroups?.find(sg => sg.id === activeSubGroupId);
      if (!subGroup) return;
      
      if (subGroup.members.some(m => m.id === member.id)) {
        alert("Bu kişi zaten alt grupta ekli.");
        return;
      }
      
      updatedGroups = customGroups.map(g => {
        if (g.id === activeGroupId) {
          const subGroups = (g.subGroups || []).map(sg => {
            if (sg.id === activeSubGroupId) {
              return { ...sg, members: [...sg.members, member] };
            }
            return sg;
          });
          return { ...g, subGroups };
        }
        return g;
      });
    } else {
      const group = customGroups.find(g => g.id === groupId);
      if (!group) return;
      
      if (group.members.some(m => m.id === member.id)) {
        alert("Bu kişi zaten grupta ekli.");
        return;
      }
      
      updatedGroups = customGroups.map(g => {
        if (g.id === groupId) {
          return {
            ...g,
            members: [...g.members, member]
          };
        }
        return g;
      });
    }
    setCustomGroups(updatedGroups);
    
    // Save
    import("localforage").then((lf) => {
      lf.default.setItem("school_whatsapp_custom_groups", updatedGroups).catch(e => console.error(e));
    });
    try {
      localStorage.setItem("school_whatsapp_custom_groups", JSON.stringify(updatedGroups));
    } catch {}
    
    triggerNotification(`"${member.name}" başarıyla gruba eklendi.`);
  };

  const handleDeleteCustomGroup = (groupId: string) => {
    const groupToDelete = customGroups.find(g => g.id === groupId);
    if (!groupToDelete) return;
    
    if (!confirm(`"${groupToDelete.name}" grubunu silmek istediğinize emin misiniz?`)) {
      return;
    }
    
    const updatedGroups = customGroups.filter(g => g.id !== groupId);
    setCustomGroups(updatedGroups);
    
    // Save
    import("localforage").then((lf) => {
      lf.default.setItem("school_whatsapp_custom_groups", updatedGroups).catch(e => console.error(e));
    });
    try {
      localStorage.setItem("school_whatsapp_custom_groups", JSON.stringify(updatedGroups));
    } catch {}
    
    triggerNotification(`"${groupToDelete.name}" grubu silindi.`);
    setRecipientGroup("custom");
  };

  const filteredCustomGroupMembers = React.useMemo(() => {
    if (recipientGroup.startsWith("custom_group_")) {
      const activeGroupId = recipientGroup.replace("custom_group_", "");
      const activeGroup = customGroups.find(g => g.id === activeGroupId);
      if (!activeGroup) return [];
      
      if (!searchTerm.trim()) return activeGroup.members || [];
      const term = searchTerm.toLowerCase().trim();
      return (activeGroup.members || []).filter((m) => {
        const nameMatch = (m.name || "").toLowerCase().includes(term);
        const roleMatch = (m.role || "").toLowerCase().includes(term);
        const classMatch = m.class && m.class.toLowerCase().includes(term);
        return nameMatch || roleMatch || classMatch;
      });
    } else if (recipientGroup.startsWith("custom_subgroup_")) {
      const parts = recipientGroup.replace("custom_subgroup_", "").split("_");
      const activeGroupId = parts[0];
      const activeSubGroupId = parts[1];
      const activeGroup = customGroups.find(g => g.id === activeGroupId);
      if (!activeGroup || !activeGroup.subGroups) return [];
      const activeSubGroup = activeGroup.subGroups.find(sg => sg.id === activeSubGroupId);
      if (!activeSubGroup) return [];
      
      if (!searchTerm.trim()) return activeSubGroup.members || [];
      const term = searchTerm.toLowerCase().trim();
      return (activeSubGroup.members || []).filter((m) => {
        const nameMatch = (m.name || "").toLowerCase().includes(term);
        const roleMatch = (m.role || "").toLowerCase().includes(term);
        const classMatch = m.class && m.class.toLowerCase().includes(term);
        return nameMatch || roleMatch || classMatch;
      });
    }
    return [];
  }, [recipientGroup, customGroups, searchTerm]);

  // Helper to toggle a class expansion in the tree
  const toggleClassExpand = (clsName: string) => {
    setExpandedClasses((prev) => ({
      ...prev,
      [clsName]: !prev[clsName],
    }));
  };

  // Check if a specific student (or parent) is currently selected
  const isStudentSelected = (studentId: string) => {
    if (recipientGroup === "custom" || recipientGroup.startsWith("custom_group_") || recipientGroup.startsWith("custom_subgroup_")) {
      return selectedRecipients.some((r) => r.id === studentId);
    } else if (recipientGroup === "parents") {
      return selectedRecipients.some((r) => r.id === studentId + "-parent");
    }
    return false;
  };

  // Toggle selection for a single teacher
  const toggleTeacherSelection = (teacher: any) => {
    const isSelected = selectedRecipients.some((r) => r.id === teacher.id);
    if (isSelected) {
      setSelectedRecipients((prev) => prev.filter((r) => r.id !== teacher.id));
    } else {
      setSelectedRecipients((prev) => [...prev, teacher]);
    }
  };

  // Toggle selection for a single student or parent
  const toggleStudentSelection = (student: any) => {
    if (recipientGroup === "custom") {
      const targetId = student.id;
      const isSelected = selectedRecipients.some((r) => r.id === targetId);
      if (isSelected) {
        setSelectedRecipients((prev) => prev.filter((r) => r.id !== targetId));
      } else {
        setSelectedRecipients((prev) => [
          ...prev,
          {
            id: student.id,
            name: student.name,
            role: "Öğrenci",
            class: student.classroom,
            parentName: student.parentName,
          },
        ]);
      }
    } else if (recipientGroup === "parents") {
      const targetId = student.id + "-parent";
      const isSelected = selectedRecipients.some((r) => r.id === targetId);
      if (isSelected) {
        setSelectedRecipients((prev) => prev.filter((r) => r.id !== targetId));
      } else {
        setSelectedRecipients((prev) => [
          ...prev,
          {
            id: targetId,
            name: student.parentName || student.name,
            role: "Öğrenci Velisi",
            studentName: student.name,
            class: student.classroom,
            studentId: student.id,
          },
        ]);
      }
    }
  };

  // Memoized list of students filtered by search term (searches ID, name, parentName)
  const filteredStudents = React.useMemo(() => {
    if (!searchTerm.trim()) return students;
    const term = searchTerm.toLowerCase().trim();
    return students.filter((s) => {
      const studentId = (s.id || "").toString().toLowerCase();
      const studentName = (s.name || "").toLowerCase();
      const parentName = (s.parentName || "").toLowerCase();
      return (
        studentId.includes(term) ||
        studentName.includes(term) ||
        parentName.includes(term)
      );
    });
  }, [students, searchTerm]);

  // Group the filtered students by classroom to form the tree
  const groupedFilteredStudents = React.useMemo(() => {
    const groups: { [key: string]: any[] } = {};
    filteredStudents.forEach((s) => {
      const cls = s.classroom || "Sınıf Belirtilmemiş";
      if (!groups[cls]) {
        groups[cls] = [];
      }
      groups[cls].push(s);
    });
    return groups;
  }, [filteredStudents]);

  // Check if all students/parents of a class are selected
  const isClassAllSelected = (clsName: string, classStudents: any[]) => {
    if (classStudents.length === 0) return false;
    return classStudents.every((s) => isStudentSelected(s.id));
  };

  // Toggle selection for all students/parents in a class
  const toggleClassSelection = (clsName: string, classStudents: any[]) => {
    const allSelected = isClassAllSelected(clsName, classStudents);
    if (allSelected) {
      const idsToRemove = classStudents.map((s) =>
        recipientGroup === "custom" ? s.id : s.id + "-parent"
      );
      setSelectedRecipients((prev) =>
        prev.filter((r) => !idsToRemove.includes(r.id))
      );
    } else {
      setSelectedRecipients((prev) => {
        const newItems = [...prev];
        classStudents.forEach((student) => {
          const targetId = recipientGroup === "custom" ? student.id : student.id + "-parent";
          if (!newItems.some((r) => r.id === targetId)) {
            if (recipientGroup === "custom") {
              newItems.push({
                id: student.id,
                name: student.name,
                role: "Öğrenci",
                class: student.classroom,
                parentName: student.parentName,
              });
            } else {
              newItems.push({
                id: targetId,
                name: student.parentName || student.name,
                role: "Öğrenci Velisi",
                studentName: student.name,
                class: student.classroom,
                studentId: student.id,
              });
            }
          }
        });
        return newItems;
      });
    }
  };

  // General filtered list for non-tree views (Teachers / All)
  const filteredSearch = React.useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    let filtered = allRecipients.filter((r) => {
      // Filter out roles if group is specified
      if (recipientGroup.startsWith("teachers") && r.role !== "Öğretmen" && r.role !== "Müdür" && r.role !== "Yönetim") {
        return false;
      }
      
      const nameMatch = (r.name || "").toLowerCase().includes(term);
      const roleMatch = (r.role || "").toLowerCase().includes(term);
      const studentMatch = r.studentName && r.studentName.toLowerCase().includes(term);
      const classMatch = r.class && r.class.toLowerCase().includes(term);
      const branchMatch = r.branch && r.branch.toLowerCase().includes(term);
      const dutyDayMatch = r.dutyDay && r.dutyDay.toLowerCase().includes(term);
      const idMatch = r.id && r.id.toString().toLowerCase().includes(term);

      return nameMatch || roleMatch || studentMatch || classMatch || branchMatch || dutyDayMatch || idMatch;
    });

    if (recipientGroup === "teachers_alphabetical" || recipientGroup === "teachers" || recipientGroup === "all") {
      filtered.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    } else if (recipientGroup === "teachers_branches") {
      filtered.sort((a, b) => {
        const bA = a.branch || "";
        const bB = b.branch || "";
        if (bA === bB) return (a.name || "").localeCompare(b.name || "");
        return bA.localeCompare(bB);
      });
    } else if (recipientGroup === "teachers_duty") {
      filtered.sort((a, b) => {
        const dA = a.dutyDay || "";
        const dB = b.dutyDay || "";
        if (dA === dB) return (a.name || "").localeCompare(b.name || "");
        return dA.localeCompare(dB);
      });
    }

    return filtered;
  }, [allRecipients, searchTerm, recipientGroup]);

  // Group the filtered teachers by branch to form the tree
  const groupedFilteredTeachersByBranch = React.useMemo(() => {
    const groups: { [key: string]: any[] } = {};
    if (recipientGroup === "teachers_branches") {
      filteredSearch.forEach((t) => {
        const branch = t.branch || "Branş Belirtilmemiş";
        if (!groups[branch]) {
          groups[branch] = [];
        }
        groups[branch].push(t);
      });
    }
    return groups;
  }, [filteredSearch, recipientGroup]);

  // Check if all teachers of a branch are selected
  const isBranchAllSelected = (branchName: string, branchTeachers: any[]) => {
    if (branchTeachers.length === 0) return false;
    return branchTeachers.every((t) => selectedRecipients.some(sr => sr.id === t.id));
  };

  // Toggle selection for all teachers in a branch
  const toggleBranchSelection = (branchName: string, branchTeachers: any[]) => {
    const allSelected = isBranchAllSelected(branchName, branchTeachers);
    if (allSelected) {
      const idsToRemove = branchTeachers.map((t) => t.id);
      setSelectedRecipients((prev) =>
        prev.filter((r) => !idsToRemove.includes(r.id))
      );
    } else {
      setSelectedRecipients((prev) => {
        const newItems = [...prev];
        branchTeachers.forEach((t) => {
          if (!newItems.some((r) => r.id === t.id)) {
            newItems.push({
              id: t.id,
              name: t.name,
              role: t.role,
              branch: t.branch,
              dutyDay: t.dutyDay,
            });
          }
        });
        return newItems;
      });
    }
  };

  return (
    <div className="h-full flex flex-col pt-8 pb-8 px-6 md:px-10 overflow-y-auto w-full max-w-[1450px] mx-auto space-y-6">
      {/* Success Notification */}
      {notification && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl flex items-center gap-3 text-sm font-semibold shadow-sm animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          {notification}
        </div>
      )}

      {/* Main Messaging Layout Form */}
      <form onSubmit={handleSend} className="space-y-6 flex-1 flex flex-col">
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch w-full">
          
          {/* COLUMN 1: Metin Mesajı & Dosya Gönder - Merged Card */}
          <div className="flex flex-col gap-6 h-full">
            <div className="bg-white border-2 border-orange-500 rounded-[28px] p-6 shadow-sm flex flex-col gap-6 h-full">
              {/* Metin Mesajı Section */}
              <div className="flex flex-col gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 bg-sky-50 rounded-2xl flex items-center justify-center text-sky-500 shrink-0">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-green-600 text-sm leading-tight">Metin Mesajı</h3>
                    <p className="text-[11px] text-slate-400 font-medium mt-0.5">Yazılı mesaj gönderir.</p>
                  </div>
                </div>

                <div className="flex-1 flex flex-col relative">
                  <textarea
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Mesajınızı buraya yazın..."
                    className="w-full flex-1 min-h-[150px] p-5 bg-emerald-50/50 hover:bg-emerald-100/30 focus:bg-white border border-emerald-100/70 rounded-2xl text-xs font-semibold text-slate-700 placeholder-slate-400 outline-none focus:ring-2 focus:ring-emerald-500/10 transition-all resize-none"
                  />
                </div>
              </div>

              {/* Divider */}
              <hr className="border-slate-100" />

              {/* Dosya Gönder Section */}
              <div className="flex flex-col gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-500 shrink-0">
                    <FileUp className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-green-600 text-sm leading-tight">Dosya Gönder</h3>
                    <p className="text-[11px] text-slate-400 font-medium mt-0.5">Bireysel veya Toplu (Tanıyarak) Gönderim</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Listeleyerek Gönder */}
                  <label 
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      if (e.dataTransfer.files) {
                        setAttachedFiles((prev) => [
                          ...prev,
                          ...Array.from(e.dataTransfer.files),
                        ]);
                      }
                    }}
                    className={`border-2 border-dashed rounded-2xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all h-[120px] ${
                      isDragging 
                        ? "border-sky-500 bg-sky-50 scale-[1.02] shadow-md shadow-sky-100" 
                        : "border-slate-100 hover:border-sky-400 bg-slate-50/40 hover:bg-slate-50/80"
                    }`}
                  >
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={handleFileChange}
                    />
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                      isDragging ? "bg-sky-500 text-white animate-pulse" : "bg-sky-50 text-sky-500"
                    }`}>
                      <FileUp className="w-4 h-4" />
                    </div>
                    <div className="text-center">
                      <span className="block text-xs font-black text-slate-800">Dosyaları Seç / Sürükle</span>
                      <span className="block text-[8px] text-slate-400 font-bold mt-0.5 tracking-wider uppercase">LİSTE İÇİN GENEL DOSYA</span>
                    </div>
                  </label>

                  {/* Tanıyarak Gönder */}
                  <label 
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsSmartDragging(true);
                    }}
                    onDragLeave={() => setIsSmartDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsSmartDragging(false);
                      if (e.dataTransfer.files) {
                        processSmartFiles(Array.from(e.dataTransfer.files));
                      }
                    }}
                    className={`border-2 border-dashed rounded-2xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all h-[120px] ${
                      isSmartDragging 
                        ? "border-indigo-500 bg-indigo-50 scale-[1.02] shadow-md shadow-indigo-100" 
                        : "border-slate-100 hover:border-indigo-400 bg-slate-50/40 hover:bg-slate-50/80"
                    }`}
                  >
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={handleSmartFileChange}
                    />
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                      isSmartDragging ? "bg-indigo-500 text-white animate-pulse" : "bg-indigo-50 text-indigo-500"
                    }`}>
                      <Scan className="w-4 h-4" />
                    </div>
                    <div className="text-center">
                      <span className="block text-xs font-black text-slate-800">Akıllı Dosya Seç / Sürükle</span>
                      <span className="block text-[8px] text-slate-400 font-bold mt-0.5 tracking-wider uppercase text-slate-500/70">TANIYARAK EŞLER</span>
                    </div>
                  </label>
                </div>

                {/* Dosya Açıklaması */}
                <div className="flex flex-col gap-2">
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Dosya ile birlikte gidecek mesaj..."
                    className="w-full bg-emerald-50/50 hover:bg-emerald-100/30 focus:bg-white border border-emerald-100/70 rounded-2xl px-5 py-3.5 text-xs font-semibold text-slate-700 placeholder-slate-400 outline-none focus:ring-2 focus:ring-emerald-500/10 transition-all"
                  />
                </div>

                {/* Attached Files List */}
                {attachedFiles.length > 0 && (
                  <div className="flex flex-col gap-2 border-t border-slate-50 pt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Yüklenecek Dosyalar ({attachedFiles.length})</span>
                      <button 
                        type="button" 
                        onClick={() => setAttachedFiles([])} 
                        className="text-[9px] font-bold text-rose-500 hover:underline uppercase"
                      >
                        Tümünü Temizle
                      </button>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-2">
                      {attachedFiles.map((file, idx) => {
                        const nameLower = file.name.toLowerCase();
                        const isImg = nameLower.endsWith(".jpg") || nameLower.endsWith(".jpeg") || nameLower.endsWith(".png");
                        const isPdf = nameLower.endsWith(".pdf");
                        const sizeKB = Math.round(file.size / 1024);
                        
                        let previewUrl = "";
                        if (isImg) {
                          try {
                            previewUrl = URL.createObjectURL(file);
                          } catch (err) {
                            console.error(err);
                          }
                        }

                        return (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-100 hover:border-slate-200/80 p-2.5 rounded-2xl transition-all"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {/* Visual Preview / Thumbnail */}
                              {isImg && previewUrl ? (
                                <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/50 shrink-0 shadow-sm">
                                  <img 
                                    src={previewUrl} 
                                    alt={file.name} 
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                </div>
                              ) : isPdf ? (
                                <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 shrink-0 flex flex-col items-center justify-center text-rose-500 shadow-sm">
                                  <FileText className="w-4 h-4" />
                                  <span className="text-[7px] font-black tracking-tighter uppercase mt-0.5">PDF</span>
                                </div>
                              ) : (
                                <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 shrink-0 flex items-center justify-center text-sky-500 shadow-sm">
                                  <FileText className="w-5 h-5" />
                                </div>
                              )}

                              <div className="min-w-0 flex flex-col">
                                <span className="text-xs font-bold text-slate-800 truncate max-w-[200px]" title={file.name}>
                                  {file.name}
                                </span>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-[10px] font-bold text-slate-400">{sizeKB} KB</span>
                                  <span className="text-[10px] text-slate-300 font-bold">•</span>
                                  {isImg ? (
                                    <span className="bg-emerald-50 text-emerald-600 border border-emerald-100/50 px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider">
                                      Görsel (JPEG)
                                    </span>
                                  ) : isPdf ? (
                                    <span className="bg-rose-50 text-rose-600 border border-rose-100/50 px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider">
                                      PDF Belgesi
                                    </span>
                                  ) : (
                                    <span className="bg-slate-100 text-slate-500 border border-slate-200/50 px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider">
                                      Dosya
                                    </span>
                                  )}
                                  
                                  <span className="bg-blue-50 text-blue-600 border border-blue-100/50 px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider">
                                    BASE64 HAZIR
                                  </span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeFile(idx)}
                              className="w-8 h-8 rounded-xl hover:bg-rose-50 text-slate-400 hover:text-rose-500 transition-all flex items-center justify-center shrink-0 border border-slate-100 hover:border-rose-100/60"
                              title="Dosyayı Kaldır"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* COLUMN 2: Alıcı Grubu & Alıcı Ara & Ağaç Görünümü */}
          <div className="bg-white border-2 border-slate-600 rounded-[28px] p-6 shadow-sm flex flex-col gap-4 h-full">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-500 shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-green-600 text-sm leading-tight">Alıcı Grubu ve Arama</h3>
                <p className="text-[11px] text-slate-400 font-medium mt-0.5">Alıcıları seçin veya arayın</p>
              </div>
            </div>

            {/* ALICI GRUBU Dropdown */}
            <div className="flex flex-col gap-2 mt-2">
              <div className="relative">
                <select
                  value={recipientGroup}
                  onChange={(e: any) => setRecipientGroup(e.target.value)}
                  className="w-full bg-emerald-50/50 hover:bg-emerald-100/30 border border-emerald-100/70 rounded-2xl px-5 py-3.5 text-xs font-extrabold text-slate-800 appearance-none outline-none focus:border-emerald-500 transition-all cursor-pointer pr-10"
                >
                  <option value="all" className="font-black text-[13px]">TÜM ÜYELER</option>
                  <option value="teachers" className="font-black text-[13px]">ÖĞRETMENLER</option>
                  {recipientGroup.startsWith("teachers") && (
                    <>
                      <option value="teachers_alphabetical" className="font-medium text-xs">&nbsp;&nbsp;&nbsp;&nbsp;↳ Öğretmenler - Alfabetik Sıra</option>
                      <option value="teachers_branches" className="font-medium text-xs">&nbsp;&nbsp;&nbsp;&nbsp;↳ Öğretmenler - Branş İsimleri</option>
                      <option value="teachers_duty" className="font-medium text-xs">&nbsp;&nbsp;&nbsp;&nbsp;↳ Öğretmenler - Nöbet Günleri</option>
                    </>
                  )}
                  <option value="custom" className="font-black text-[13px]">ÖĞRENCİLER</option>
                  <option value="parents" className="font-black text-[13px]">VELİLER</option>
                  {customGroups.length > 0 && (
                    <>
                      <option value="groups" className="font-black text-[13px]">GRUPLAR</option>
                      {(recipientGroup === "groups" || recipientGroup.startsWith("custom_group_") || recipientGroup.startsWith("custom_subgroup_")) && customGroups.flatMap((cg) => [
                        <option key={cg.id} value={`custom_group_${cg.id}`} className="font-medium text-xs">
                          &nbsp;&nbsp;&nbsp;&nbsp;↳ 👥 Gruplar - {cg.name} ({cg.members?.length || 0} Üye)
                        </option>,
                        ...(cg.subGroups || []).map((sg) => (
                          <option key={`${cg.id}-${sg.id}`} value={`custom_subgroup_${cg.id}_${sg.id}`} className="font-medium text-xs">
                            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;↳ 📂 Alt Grup - {sg.name} ({sg.members?.length || 0} Üye)
                          </option>
                        ))
                      ])}
                    </>
                  )}
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>


            </div>

            {/* ALICI ARA Input */}
            <div className="flex flex-col gap-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-emerald-600" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="İsim, soyisim veya no ile ara..."
                  className="w-full pl-11 pr-5 py-3.5 bg-emerald-50/50 hover:bg-emerald-100/30 border border-emerald-100/70 rounded-2xl text-xs font-bold text-slate-950 placeholder-slate-400 outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all shadow-sm"
                />
              </div>
            </div>

            {/* Results Tree Panel */}
            <div className="flex flex-col gap-2 mt-2 flex-1">
              <span className="text-[10px] font-black text-sky-600 tracking-widest uppercase text-center">
                {recipientGroup.startsWith("custom_group_") || recipientGroup.startsWith("custom_subgroup_")
                  ? "ÖZEL GRUP ÜYELERİ"
                  : recipientGroup === "custom" || recipientGroup === "parents"
                  ? "SINIFLAR VE ÜYELER"
                  : "ARAMA SONUÇLARI"}
              </span>
              <div className="border border-slate-100 rounded-[24px] p-4 min-h-[350px] max-h-[500px] flex-1 overflow-y-auto flex flex-col gap-2 bg-slate-50/30">
                {recipientGroup.startsWith("custom_group_") || recipientGroup.startsWith("custom_subgroup_") ? (
                  /* CUSTOM GROUP MEMBER LIST VIEW */
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 select-none">
                      <span className="text-[10px] font-black text-indigo-500 uppercase tracking-wider">
                        ÜYELER ({filteredCustomGroupMembers.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const allSelected = filteredCustomGroupMembers.every(m => selectedRecipients.some(sr => sr.id === m.id));
                          if (allSelected) {
                            // Remove all
                            const idsToRemove = filteredCustomGroupMembers.map(m => m.id);
                            setSelectedRecipients(prev => prev.filter(r => !idsToRemove.includes(r.id)));
                          } else {
                            // Add all
                            setSelectedRecipients(prev => {
                              const newItems = [...prev];
                              filteredCustomGroupMembers.forEach(m => {
                                if (!newItems.some(sr => sr.id === m.id)) {
                                  newItems.push(m);
                                }
                              });
                              return newItems;
                            });
                          }
                        }}
                        className="text-[10px] font-black px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-sky-500 rounded-lg border border-sky-100 transition-all"
                      >
                        {filteredCustomGroupMembers.every(m => selectedRecipients.some(sr => sr.id === m.id)) ? "TÜMÜNÜ KALDIR" : "TÜMÜNÜ SEÇ"}
                      </button>
                    </div>

                    <div className="space-y-2">
                      {filteredCustomGroupMembers.map((m) => {
                        const isSelected = selectedRecipients.some((sr) => sr.id === m.id);
                        return (
                          <div
                            key={m.id}
                            onClick={() => {
                              if (isSelected) {
                                setSelectedRecipients(prev => prev.filter(sr => sr.id !== m.id));
                              } else {
                                setSelectedRecipients(prev => [...prev, m]);
                              }
                            }}
                            className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs transition-all cursor-pointer ${
                              isSelected
                                ? "bg-sky-50/50 text-slate-800"
                                : "hover:bg-slate-50 text-slate-700 bg-white border border-slate-50 shadow-sm"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className="shrink-0 text-slate-400">
                                {isSelected ? (
                                  <CheckSquare className="w-4 h-4 text-sky-500 fill-sky-100/50" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-300" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-extrabold text-slate-800 truncate">
                                    {m.name}
                                  </span>
                                  <span className="text-[9px] text-slate-400 font-bold bg-slate-100 px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                                    {m.role}
                                  </span>
                                  {m.class && (
                                    <span className="text-[10px] text-slate-500 font-bold bg-slate-100 px-1.5 py-0.5 rounded-full">
                                      {m.class}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveMemberFromCustomGroup(recipientGroup, m.id);
                              }}
                              className="text-rose-400 hover:text-rose-600 p-1.5 rounded-full hover:bg-rose-50 transition-colors shrink-0 cursor-pointer"
                              title="Üyeyi Gruptan Çıkar"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                      {filteredCustomGroupMembers.length === 0 && (
                        <div className="p-4 text-center text-slate-400 text-xs font-semibold">
                          Bu grupta aranan kriterlere uygun üye bulunamadı.
                        </div>
                      )}
                    </div>
                  </div>
                ) : recipientGroup === "custom" || recipientGroup === "parents" ? (
                  searchTerm.trim() !== "" ? (
                    /* FLAT LIST OF SEARCHED STUDENTS/PARENTS FOR CUSTOM/PARENTS SEARCH */
                    <div className="space-y-2">
                      {filteredStudents.map((student) => {
                        const selected = isStudentSelected(student.id);
                        return (
                          <div
                            key={student.id}
                            onClick={() => toggleStudentSelection(student)}
                            className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-xs transition-all cursor-pointer ${
                              selected
                                ? "bg-sky-50/50 text-slate-800"
                                : "hover:bg-slate-50 text-slate-700 bg-white border border-slate-100 shadow-sm"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className="shrink-0 text-slate-400">
                                {selected ? (
                                  <CheckSquare className="w-4 h-4 text-sky-500 fill-sky-100/50" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-300" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {recipientGroup === "parents" ? (
                                    <>
                                      <span className="font-extrabold text-slate-800">
                                        {student.parentName || student.name}
                                      </span>
                                      <span className="text-[9px] text-slate-400 font-bold bg-slate-100 px-1.5 py-0.5 rounded-full uppercase tracking-wider shrink-0">
                                        Veli
                                      </span>
                                      <span className="text-slate-400 font-medium text-[11px]">
                                        ({student.name} - {student.classroom})
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <span className="font-extrabold text-slate-800">
                                        {student.name}
                                      </span>
                                      <span className="text-[9px] text-slate-400 font-bold bg-slate-100 px-1.5 py-0.5 rounded-full uppercase tracking-wider shrink-0">
                                        Öğrenci
                                      </span>
                                      {student.classroom && (
                                        <span className="text-[10px] text-slate-500 font-bold bg-slate-100 px-1.5 py-0.5 rounded-full shrink-0">
                                          {student.classroom}
                                        </span>
                                      )}
                                      {student.parentName && (
                                        <span className="text-slate-400 font-medium text-[11px]">
                                          ({student.parentName})
                                        </span>
                                      )}
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="shrink-0 text-[10px] font-mono text-slate-400 font-bold bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">
                              No: {student.id}
                            </div>
                          </div>
                        );
                      })}
                      {filteredStudents.length === 0 && (
                        <div className="p-4 text-center text-slate-400 text-xs font-semibold">
                          Aranan kriterlere uygun öğrenci veya veli bulunamadı.
                        </div>
                      )}
                    </div>
                  ) : (
                    /* CLASS-BY-CLASS TREE VIEW */
                    <div className="space-y-3">
                      {Object.keys(groupedFilteredStudents).sort((a, b) => {
                        const numA = parseInt(a, 10);
                        const numB = parseInt(b, 10);
                        const hasNumA = !isNaN(numA);
                        const hasNumB = !isNaN(numB);
                        if (hasNumA && hasNumB) {
                          if (numA !== numB) {
                            return numA - numB;
                          }
                          return a.localeCompare(b, "tr", { sensitivity: "base" });
                        } else if (hasNumA) {
                          return -1;
                        } else if (hasNumB) {
                          return 1;
                        } else {
                          return a.localeCompare(b, "tr", { sensitivity: "base" });
                        }
                      }).map((clsName) => {
                        const classStudents = groupedFilteredStudents[clsName];
                        // Sort students inside each class alphabetically by name
                        const sortedClassStudents = [...classStudents].sort((a, b) =>
                          (a.name || "").localeCompare(b.name || "", "tr", { sensitivity: "base" })
                        );
                        const isExpanded = !!expandedClasses[clsName]; // defaults to false
                        const allSelected = isClassAllSelected(clsName, classStudents);
                        
                        return (
                          <div key={clsName} className="border border-slate-100/80 rounded-2xl bg-white shadow-sm overflow-hidden transition-all duration-200">
                            {/* Class Header Node */}
                            <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-100 select-none">
                              <div className="flex items-center gap-2 cursor-pointer" onClick={() => toggleClassExpand(clsName)}>
                                {isExpanded ? (
                                  <ChevronDown className="w-4 h-4 text-slate-400" />
                                ) : (
                                  <ChevronRight className="w-4 h-4 text-slate-400" />
                                )}
                                <Users className="w-4 h-4 text-sky-500" />
                                <span className="font-extrabold text-slate-800 text-xs">
                                  {clsName} Sınıfı
                                </span>
                                <span className="text-[10px] text-slate-400 font-bold bg-slate-100 px-1.5 py-0.5 rounded-full">
                                  {classStudents.length} {recipientGroup === "custom" ? "Öğrenci" : "Veli"}
                                </span>
                              </div>
                              
                              <button
                                type="button"
                                onClick={() => toggleClassSelection(clsName, classStudents)}
                                className={`text-[10px] font-black px-2.5 py-1 rounded-lg border transition-all ${
                                  allSelected
                                    ? "bg-rose-50 border-rose-100 text-rose-500 hover:bg-rose-100"
                                    : "bg-sky-50 border-sky-100 text-sky-500 hover:bg-sky-100"
                                }`}
                              >
                                {allSelected ? "TÜMÜNÜ KALDIR" : "TÜMÜNÜ SEÇ"}
                              </button>
                            </div>

                            {/* Classroom Members List */}
                            {isExpanded && (
                              <div className="p-2 divide-y divide-slate-50">
                                {sortedClassStudents.map((student) => {
                                  const selected = isStudentSelected(student.id);
                                  return (
                                    <div
                                      key={student.id}
                                      onClick={() => toggleStudentSelection(student)}
                                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-all cursor-pointer ${
                                        selected
                                          ? "bg-sky-50/50 text-slate-800"
                                          : "hover:bg-slate-50 text-slate-700"
                                      }`}
                                    >
                                      <div className="shrink-0 text-slate-400">
                                        {selected ? (
                                          <CheckSquare className="w-4 h-4 text-sky-500 fill-sky-100/50" />
                                        ) : (
                                          <Square className="w-4 h-4 text-slate-300" />
                                        )}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span className="font-extrabold text-slate-800">
                                            {student.name}
                                          </span>
                                          {student.parentName && (
                                            <span className="text-slate-400 font-medium text-[11px]">
                                              (<strong className="font-extrabold text-slate-600">{student.parentName}</strong>)
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                      <div className="shrink-0 text-[10px] font-mono text-slate-400 font-bold bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">
                                        No: {student.id}
                                      </div>
                                    </div>
                                  );
                                })}
                                {classStudents.length === 0 && (
                                  <div className="p-4 text-center text-slate-400 text-xs font-semibold">
                                    Aranan kriterlere uygun üye bulunamadı.
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {Object.keys(groupedFilteredStudents).length === 0 && (
                        <div className="flex flex-col items-center justify-center p-8 text-slate-400 text-xs font-semibold">
                          Arama sonucuna uygun sınıf ve üye bulunamadı.
                        </div>
                      )}
                    </div>
                  )
                ) : recipientGroup === "teachers_branches" ? (
                  /* BRANCH TREE VIEW */
                  <div className="space-y-3">
                    {Object.keys(groupedFilteredTeachersByBranch).sort((a, b) => a.localeCompare(b, "tr", { sensitivity: "base" })).map((branchName) => {
                      const branchTeachers = groupedFilteredTeachersByBranch[branchName];
                      const sortedBranchTeachers = [...branchTeachers].sort((a, b) =>
                        (a.name || "").localeCompare(b.name || "", "tr", { sensitivity: "base" })
                      );
                      const isExpanded = !!expandedBranches[branchName];
                      const allSelected = isBranchAllSelected(branchName, branchTeachers);
                      
                      return (
                        <div key={branchName} className="border border-slate-100/80 rounded-2xl bg-white shadow-sm overflow-hidden transition-all duration-200">
                          {/* Branch Header Node */}
                          <div className="flex items-center justify-between p-1 pr-3 bg-slate-50/50">
                            <div 
                              className="flex items-center gap-2 cursor-pointer flex-1 py-1.5 px-2 hover:bg-slate-100/50 rounded-xl transition-all"
                              onClick={() => setExpandedBranches(prev => ({ ...prev, [branchName]: !isExpanded }))}
                            >
                              <div className={`p-1 rounded-lg transition-all duration-200 ${isExpanded ? "bg-slate-200 text-slate-600" : "bg-white text-slate-400 border border-slate-100 shadow-sm"}`}>
                                {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                              </div>
                              <span className="font-extrabold text-slate-800 text-xs">
                                {branchName}
                              </span>
                              <span className="text-[10px] font-black text-slate-400 bg-white border border-slate-100 px-1.5 py-0.5 rounded-lg ml-1">
                                {branchTeachers.length} Öğretmen
                              </span>
                            </div>
                            
                            <button
                              type="button"
                              onClick={() => toggleBranchSelection(branchName, branchTeachers)}
                              className={`text-[10px] font-black px-2.5 py-1 rounded-lg border transition-all ${
                                allSelected
                                  ? "bg-rose-50 border-rose-100 text-rose-500 hover:bg-rose-100"
                                  : "bg-sky-50 border-sky-100 text-sky-500 hover:bg-sky-100"
                              }`}
                            >
                              {allSelected ? "TÜMÜNÜ KALDIR" : "TÜMÜNÜ SEÇ"}
                            </button>
                          </div>

                          {/* Branch Members List */}
                          {isExpanded && (
                            <div className="p-2 divide-y divide-slate-50">
                              {sortedBranchTeachers.map((teacher) => {
                                const isSelected = selectedRecipients.some((sr) => sr.id === teacher.id);
                                return (
                                  <div
                                    key={teacher.id}
                                    onClick={() => toggleTeacherSelection(teacher)}
                                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs transition-all cursor-pointer ${
                                      isSelected
                                        ? "bg-sky-50/50 text-slate-800"
                                        : "hover:bg-slate-50 text-slate-700"
                                    }`}
                                  >
                                    <div className="shrink-0 text-slate-400">
                                      {isSelected ? (
                                        <CheckSquare className="w-4 h-4 text-sky-500 fill-sky-100/50" />
                                      ) : (
                                        <Square className="w-4 h-4 text-slate-300" />
                                      )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="font-extrabold text-slate-800">
                                          {teacher.name}
                                        </span>
                                        <span className="text-[9px] text-slate-400 font-bold mt-0.5 uppercase tracking-wider flex items-center gap-1">
                                          {teacher.role} {teacher.dutyDay ? `• Nöbet: ${teacher.dutyDay}` : ""}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {Object.keys(groupedFilteredTeachersByBranch).length === 0 && (
                      <div className="flex flex-col items-center justify-center p-8 text-slate-400 text-xs font-semibold">
                        Arama sonucuna uygun branş ve öğretmen bulunamadı.
                      </div>
                    )}
                  </div>
                ) : recipientGroup === "groups" ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-500">
                      <Users className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-800 text-sm">Gruplar Menüsü</h4>
                      <p className="text-[11px] text-slate-400 font-medium mt-1">Lütfen açılır menüden bir özel grup veya alt grup seçin.</p>
                    </div>
                  </div>
                ) : (
                  /* FLAT LIST FOR TEACHERS / ALL */
                  filteredSearch.length > 0 ? (
                    filteredSearch.map((r) => {
                      const isSelected = selectedRecipients.some((sr) => sr.id === r.id);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          disabled={isSelected}
                          onClick={() => handleSearchDrop(r)}
                          className={`w-full text-left px-4 py-3 rounded-2xl text-xs transition-all flex items-center justify-between border ${
                            isSelected
                              ? "bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed"
                              : "bg-white hover:bg-sky-50/50 border-slate-100/80 hover:border-sky-100 text-slate-700 shadow-sm"
                          }`}
                        >
                          <div className="flex flex-col">
                            <span className="font-extrabold text-slate-800">{r.name}</span>
                            <span className="text-[9px] text-slate-400 font-bold mt-0.5 uppercase tracking-wider flex items-center gap-1">
                              {r.role} {r.branch ? `• ${r.branch}` : ""} {r.dutyDay ? `• Nöbet: ${r.dutyDay}` : ""} {r.class ? `• ${r.class}` : ""}
                            </span>
                          </div>
                          {!isSelected && (
                            <div className="text-[10px] font-bold text-sky-500 bg-sky-50 px-2.5 py-1 rounded-lg">
                              Seç
                            </div>
                          )}
                        </button>
                      );
                    })
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-slate-400 text-xs font-semibold">
                      Aranan kriterlere uygun personel bulunamadı.
                    </div>
                  )
                )}
              </div>
            </div>
          </div>

          {/* COLUMN 3: Seçilenler & Gönder Butonu */}
          <div className="bg-white border-2 border-green-500 rounded-[28px] p-6 shadow-sm flex flex-col gap-4 h-full">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-500 shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-green-600 text-sm leading-tight">Seçilen Alıcılar</h3>
                <p className="text-[11px] text-slate-400 font-medium mt-0.5">Gönderilecek kişi listesi</p>
              </div>
            </div>

            <div className="flex flex-col gap-2 mt-2 flex-1">
              <span className="text-[10px] font-black text-green-600 tracking-widest uppercase text-center">
                SEÇİLENLER ({selectedRecipients.length})
              </span>

              {/* Single action toggle button: Tümünü Seç / Tümünü Sil */}
              <div className="px-1 py-0.5">
                {selectedRecipients.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleClearAllRecipients}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700 border border-rose-200 rounded-xl font-bold text-xs transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4 shrink-0 text-rose-500" />
                    Tümünü Temizle / Sil
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSelectAllRecipients}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 hover:text-indigo-700 border border-indigo-100 rounded-xl font-bold text-xs transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4 shrink-0 text-indigo-500" />
                    Tümünü Seç / Ekle
                  </button>
                )}
              </div>

              <div className="border border-slate-100 rounded-[24px] p-4 min-h-[350px] max-h-[500px] flex-1 overflow-y-auto flex flex-col gap-2 bg-slate-50/30">
                {selectedRecipients.length > 0 ? (
                  selectedRecipients.map((r) => {
                    if (r.isUnmatchedFile) {
                      return (
                        <div
                          key={r.id}
                          className="bg-rose-50/40 border border-rose-100/60 rounded-2xl px-4 py-3 text-xs flex items-center justify-between shadow-sm animate-in fade-in duration-200"
                        >
                          <div className="flex flex-col gap-1 flex-1 pr-2">
                            <div className="flex items-center gap-1.5 font-extrabold text-rose-700">
                              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                              <span className="truncate max-w-[150px]" title={r.name}>{r.name}</span>
                            </div>
                            <span className="text-[9px] text-rose-400 font-bold uppercase tracking-wider">
                              EŞLEŞMEYEN DOSYA (Alıcı Bulunamadı)
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeRecipient(r.id)}
                            className="p-1.5 hover:bg-rose-100 text-rose-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={r.id}
                        className="bg-white border border-slate-100/80 rounded-2xl px-4 py-3 text-xs flex items-center justify-between shadow-sm animate-in fade-in duration-200"
                      >
                        <div className="flex flex-col gap-1 flex-1 pr-2">
                          <span className="font-extrabold text-slate-800">{r.name}</span>
                          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                            {r.role} {r.class ? `• ${r.class}` : ""}
                            {r.studentName && ` (${r.studentName} Velisi)`}
                          </span>
                          {recipientSmartFiles[r.id] && recipientSmartFiles[r.id].length > 0 && (
                            <div className="mt-1.5 flex flex-col gap-1 text-[10px] text-emerald-700 bg-emerald-50/70 border border-emerald-100 p-2 rounded-xl">
                              {recipientSmartFiles[r.id].map((f, i) => (
                                <div key={i} className="flex items-center gap-1.5 font-bold">
                                  <FileText className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                  <span className="truncate max-w-[130px]" title={f.name}>{f.name}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeRecipient(r.id)}
                          className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-lg transition-colors cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 gap-2">
                    <div className="w-12 h-12 bg-slate-100/60 rounded-full flex items-center justify-center text-slate-400">
                      <Users className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-black text-slate-400 tracking-wider uppercase mt-1">KİMSE YOK</span>
                  </div>
                )}
              </div>
            </div>

            {/* SEND BUTTON AT THE BOTTOM */}
            <div className="pt-2 border-t border-slate-100 mt-2">
              <button
                type="submit"
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-sm py-4 rounded-2xl transition-all shadow-md hover:shadow-lg hover:shadow-emerald-500/10 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                MESAJ / KART GÖNDER
              </button>
            </div>
          </div>

        </div>
      </form>

      {sentReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl border border-slate-100 w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-emerald-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center border border-emerald-200">
                  <CheckCircle2 className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-800 text-base">WhatsApp Gönderim Raporu</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Seçili kişilere kendilerine özel dosyalar ve genel mesajlar başarıyla iletildi.</p>
                </div>
              </div>
              <button
                onClick={() => setSentReport(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1 bg-slate-50/30">
              <div className="space-y-2.5">
                {sentReport.map((rep, idx) => (
                  <div key={idx} className="bg-white border border-slate-100 p-4 rounded-2xl flex flex-col gap-2.5 shadow-sm">
                    <div className="flex items-start justify-between">
                      <div className="flex flex-col">
                        <span className="text-xs font-black text-slate-800">{rep.name}</span>
                        <span className="text-[9px] text-slate-400 font-bold mt-0.5 uppercase tracking-wider">
                          {rep.role} {rep.class ? `• ${rep.class}` : ""}
                          {rep.studentName && ` (${rep.studentName} Velisi)`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {rep.phone && (
                          <button
                            type="button"
                            onClick={async () => {
                              const cleanPh = cleanPhone(rep.phone);
                              if (cleanPh) {
                                let config = whatsappConfig;
                                try {
                                  const freshConfig = await localforage.getItem("whatsappConfig");
                                  if (freshConfig) {
                                    config = freshConfig;
                                    setWhatsappConfig(freshConfig);
                                  }
                                } catch {}
                                if (!config || !config.apiKey) {
                                  alert("API Anahtarı bulunamadı. Lütfen Ayarlar > WhatsApp Entegrasyonu bölümünden yapılandırın.");
                                  return;
                                }
                                try {
                                  const res = await fetch("/api/whatsapp/send-direct", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({
                                      apiUrl: config.apiUrl,
                                      apiKey: config.apiKey,
                                      phone: cleanPh,
                                      message: rep.message
                                    })
                                  });
                                  if (res.ok) alert("Mesaj başarıyla gönderildi!");
                                  else alert("Gönderim başarısız oldu.");
                                } catch (e) {
                                  alert("Hata oluştu.");
                                }
                              }
                            }}
                            className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all shadow-sm cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>API ile Gönder</span>
                          </button>
                        )}
                        <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-lg text-[9px] font-extrabold flex items-center gap-1">
                          ✓ GÖNDERİLDİ
                        </span>
                      </div>
                    </div>

                    {/* Files received */}
                    <div className="flex flex-col gap-1.5 border-t border-slate-50 pt-2.5">
                      <span className="text-[9px] font-black text-slate-400 tracking-wider uppercase">İLETİLEN DOSYALAR</span>
                      {rep.files.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {rep.files.map((fileName, fIdx) => (
                            <div key={fIdx} className="flex items-center gap-1.5 bg-emerald-50 text-emerald-800 border border-emerald-100 px-2.5 py-1 rounded-lg text-[10px] font-bold">
                              <FileText className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              <span>{fileName}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic font-semibold">Dosya eklenmedi (Sadece metin mesajı)</span>
                      )}
                    </div>

                    {/* Message content */}
                    <div className="flex flex-col gap-1.5 border-t border-slate-50 pt-2.5">
                      <span className="text-[9px] font-black text-slate-400 tracking-wider uppercase">MESAJ İÇERİĞİ</span>
                      <p className="text-[11px] text-slate-600 font-medium leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100 whitespace-pre-wrap">
                        {rep.message}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="pt-4 p-6 flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/50">
              <button
                type="button"
                onClick={() => setSentReport(null)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md active:scale-95 cursor-pointer"
              >
                Raporu Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
