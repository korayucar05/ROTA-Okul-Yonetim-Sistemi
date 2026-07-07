import React, { useState, useEffect } from "react";
import {
  Plus,
  Search,
  BookOpen,
  Clock,
  MapPin,
  User,
  Users,
  Trash2,
  Users2,
  CalendarDays,
  Check,
  X,
  School,
  Save,
  Building2,
  GraduationCap,
  Sliders,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Split,
  Pencil,
  FileText,
  BookmarkMinus,
  Download,
  Upload,
  LayoutTemplate,
  UserCheck,
  Grid2X2,
  UserCog,
  Heart,
  Lock,
  Unlock,
  Mic,
  MicOff,
} from "lucide-react";
import { Course, Teacher, Classroom, Student } from "../types";
import ClassSeatingPlanModule from "./ClassSeatingPlanModule";

export const COMPULSORY_COURSES = {
  "9. Sınıf": [
    { name: "Türk Dili ve Edebiyatı", hours: 5 },
    { name: "Din Kültürü ve Ahlak Bilgisi", hours: 2 },
    { name: "Tarih", hours: 2 },
    { name: "Coğrafya", hours: 2 },
    { name: "Matematik", hours: 6 },
    { name: "Fizik", hours: 2 },
    { name: "Kimya", hours: 2 },
    { name: "Biyoloji", hours: 2 },
    { name: "Birinci Yabancı Dil", hours: 4 },
    { name: "Beden Eğitimi ve Spor", hours: 2 },
    { name: "Görsel Sanatlar/Müzik", hours: 2 },
    { name: "Sağlık Bilgisi ve Trafik Kültürü", hours: 1 },
    { name: "Rehberlik", hours: 1 },
  ],
  "10. Sınıf": [
    { name: "Türk Dili ve Edebiyatı", hours: 5 },
    { name: "Din Kültürü ve Ahlak Bilgisi", hours: 2 },
    { name: "Tarih", hours: 2 },
    { name: "Coğrafya", hours: 2 },
    { name: "Matematik", hours: 6 },
    { name: "Fizik", hours: 2 },
    { name: "Kimya", hours: 2 },
    { name: "Biyoloji", hours: 2 },
    { name: "Felsefe", hours: 2 },
    { name: "Birinci Yabancı Dil", hours: 4 },
    { name: "Beden Eğitimi ve Spor", hours: 2 },
    { name: "Görsel Sanatlar/Müzik", hours: 2 },
    { name: "Rehberlik", hours: 1 },
  ],
  "11. Sınıf": [
    { name: "Türk Dili ve Edebiyatı", hours: 5 },
    { name: "Din Kültürü ve Ahlak Bilgisi", hours: 2 },
    { name: "Tarih", hours: 2 },
    { name: "Felsefe", hours: 2 },
    { name: "Birinci Yabancı Dil", hours: 4 },
    { name: "Beden Eğitimi ve Spor", hours: 2 },
    { name: "Görsel Sanatlar/Müzik", hours: 2 },
    { name: "Rehberlik", hours: 1 },
  ],
  "12. Sınıf": [
    { name: "Türk Dili ve Edebiyatı", hours: 5 },
    { name: "Din Kültürü ve Ahlak Bilgisi", hours: 2 },
    { name: "T.C. İnkılap Tarihi ve Atatürkçülük", hours: 2 },
    { name: "Birinci Yabancı Dil", hours: 4 },
    { name: "Beden Eğitimi ve Spor/Görsel Sanatlar/Müzik", hours: 2 },
    { name: "Rehberlik", hours: 1 },
  ],
};

const UNFORMATTED_ELECTIVE_COURSES_POOL = [
  // AKADEMİK ÇALIŞMALAR
  {
    id: "el-1",
    name: "SEÇMELİ MATEMATİK",
    category: "AKADEMİK ÇALIŞMALAR",
    hoursMap: { "11. Sınıf": [6], "12. Sınıf": [6] },
  },
  {
    id: "el-2",
    name: "TEMEL MATEMATİK",
    category: "AKADEMİK ÇALIŞMALAR",
    hoursMap: { "11. Sınıf": [2], "12. Sınıf": [2] },
  },
  {
    id: "el-3",
    name: "SEÇMELİ FİZİK",
    category: "AKADEMİK ÇALIŞMALAR",
    hoursMap: { "11. Sınıf": [4], "12. Sınıf": [4] },
  },
  {
    id: "el-4",
    name: "SEÇMELİ KİMYA",
    category: "AKADEMİK ÇALIŞMALAR",
    hoursMap: { "11. Sınıf": [4], "12. Sınıf": [4] },
  },
  {
    id: "el-5",
    name: "SEÇMELİ BİYOLOJİ",
    category: "AKADEMİK ÇALIŞMALAR",
    hoursMap: { "11. Sınıf": [4], "12. Sınıf": [4] },
  },
  {
    id: "el-6",
    name: "SEÇMELİ TÜRK DİLİ VE EDEBİYATI",
    category: "AKADEMİK ÇALIŞMALAR",
    hoursMap: { "11. Sınıf": [3, 5], "12. Sınıf": [3, 5] },
  },
  {
    id: "el-7",
    name: "SEÇMELİ TARİH",
    category: "AKADEMİK ÇALIŞMALAR",
    hoursMap: { "11. Sınıf": [2, 4], "12. Sınıf": [2, 4] },
  },
  {
    id: "el-8",
    name: "ÇAĞDAŞ TÜRK VE DÜNYA TARİHİ",
    category: "AKADEMİK ÇALIŞMALAR",
    hoursMap: { "12. Sınıf": [2] },
  },
  {
    id: "el-9",
    name: "SEÇMELİ COĞRAFYA",
    category: "AKADEMİK ÇALIŞMALAR",
    hoursMap: { "11. Sınıf": [2, 4], "12. Sınıf": [2, 4] },
  },
  {
    id: "el-10",
    name: "PSİKOLOJİ",
    category: "AKADEMİK ÇALIŞMALAR",
    hoursMap: { "11. Sınıf": [2], "12. Sınıf": [2] },
  },
  {
    id: "el-11",
    name: "SOSYOLOJİ",
    category: "AKADEMİK ÇALIŞMALAR",
    hoursMap: { "11. Sınıf": [2], "12. Sınıf": [2] },
  },
  {
    id: "el-12",
    name: "MANTIK",
    category: "AKADEMİK ÇALIŞMALAR",
    hoursMap: { "11. Sınıf": [2], "12. Sınıf": [2] },
  },
  {
    id: "el-13",
    name: "SEÇMELİ BİRİNCİ YABANCI DİL",
    category: "AKADEMİK ÇALIŞMALAR",
    hoursMap: { "11. Sınıf": [2, 10, 12], "12. Sınıf": [2, 10, 12] },
  },
  {
    id: "el-14",
    name: "HEDEF TEMELLİ DESTEK EĞİTİMİ",
    category: "AKADEMİK ÇALIŞMALAR",
    hoursMap: { "12. Sınıf": [3, 4, 5, 6] },
  },

  // İNSAN, TOPLUM VE BİLİM
  {
    id: "el-15",
    name: "FEN BİLİMLERİ UYGULAMALARI",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: { "11. Sınıf": [2, 3], "12. Sınıf": [2, 3] },
  },
  {
    id: "el-16",
    name: "MATEMATİK UYGULAMALARI",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: { "11. Sınıf": [2, 3], "12. Sınıf": [2, 3] },
  },
  {
    id: "el-17",
    name: "ASTRONOMİ VE UZAY BİLİMLERİ",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: {
      "9. Sınıf": [1, 2],
      "10. Sınıf": [1, 2],
      "11. Sınıf": [1, 2],
      "12. Sınıf": [1, 2],
    },
  },
  {
    id: "el-18",
    name: "SOSYAL BİLİM ÇALIŞMALARI",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: {
      "9. Sınıf": [2, 3],
      "10. Sınıf": [2, 3],
      "11. Sınıf": [2, 3],
      "12. Sınıf": [2, 3],
    },
  },
  {
    id: "el-19",
    name: "BİLİŞİM TEKNOLOJİLERİ VE YAZILIM",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: {
      "9. Sınıf": [1],
      "10. Sınıf": [1, 2, 3],
      "11. Sınıf": [1, 2, 3],
      "12. Sınıf": [1, 2, 3],
    },
  },
  {
    id: "el-20",
    name: "PROJE TAŞARIMI VE UYGULAMALARI",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: {
      "9. Sınıf": [2, 3, 4],
      "10. Sınıf": [2, 3, 4],
      "11. Sınıf": [2, 3, 4],
      "12. Sınıf": [2, 3, 4],
    },
  },
  {
    id: "el-21",
    name: "DÜŞÜNME EĞİTİMİ",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: { "9. Sınıf": [1, 2], "10. Sınıf": [1, 2] },
  },
  {
    id: "el-22",
    name: "DEMOKRASİ VE İNSAN HAKLARI",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: {
      "9. Sınıf": [1, 2],
      "10. Sınıf": [2],
      "11. Sınıf": [1, 2],
      "12. Sınıf": [1, 2],
    },
  },
  {
    id: "el-23",
    name: "SÜRDÜRÜLEBİLİR TARIM VE GIDA GÜVENLİĞİ",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: { "10. Sınıf": [1, 2], "11. Sınıf": [1, 2] },
  },
  {
    id: "el-24",
    name: "İKLİM, ÇEVRE VE YENİLİKÇİ ÇÖZÜMLER",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: { "10. Sınıf": [1, 2], "11. Sınıf": [1, 2] },
  },
  {
    id: "el-25",
    name: "TEMEL HUKUK BİLGİSİ",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: { "10. Sınıf": [1, 2], "11. Sınıf": [1, 2], "12. Sınıf": [1, 2] },
  },
  {
    id: "el-26",
    name: "GİRİŞİMCİLİK",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: { "11. Sınıf": [1, 2], "12. Sınıf": [1, 2] },
  },
  {
    id: "el-27",
    name: "METİN TAHLİLLERİ",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: { "9. Sınıf": [1, 2], "10. Sınıf": [1, 2], "11. Sınıf": [1, 2] },
  },
  {
    id: "el-28",
    name: "SEÇMELİ İKİNCİ YABANCI DİL",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: {
      "9. Sınıf": [1, 2, 4],
      "10. Sınıf": [1, 2, 4],
      "11. Sınıf": [1, 2, 4],
      "12. Sınıf": [1, 2, 4],
    },
  },
  {
    id: "el-29",
    name: "OSMANLI TÜRKÇESİ",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: {
      "9. Sınıf": [2],
      "10. Sınıf": [2],
      "11. Sınıf": [2],
      "12. Sınıf": [2],
    },
  },
  {
    id: "el-30",
    name: "TÜRK DÜNYASI COĞRAFYASI",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: { "10. Sınıf": [1, 2], "11. Sınıf": [1, 2] },
  },
  {
    id: "el-31",
    name: "ORTAK TÜRK EDEBİYATI",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: { "10. Sınıf": [1, 2], "11. Sınıf": [1, 2] },
  },
  {
    id: "el-32",
    name: "ORTAK TÜRK TARİHİ",
    category: "İNSAN, TOPLUM VE BİLİM",
    hoursMap: { "10. Sınıf": [1, 2], "11. Sınıf": [1, 2] },
  },

  // DİN, AHLAK VE DEĞER
  {
    id: "el-33",
    name: "KUR'AN-I KERİM",
    category: "DİN, AHLAK VE DEĞER",
    hoursMap: {
      "9. Sınıf": [2],
      "10. Sınıf": [2],
      "11. Sınıf": [2],
      "12. Sınıf": [2],
    },
  },
  {
    id: "el-34",
    name: "KUR'AN-I KERİM'İN ANLAM DÜNYASI",
    category: "DİN, AHLAK VE DEĞER",
    hoursMap: { "11. Sınıf": [2], "12. Sınıf": [2] },
  },
  {
    id: "el-35",
    name: "PEYGAMBERİMİZİN HAYATI",
    category: "DİN, AHLAK VE DEĞER",
    hoursMap: {
      "9. Sınıf": [1, 2],
      "10. Sınıf": [1, 2],
      "11. Sınıf": [1, 2],
      "12. Sınıf": [1, 2],
    },
  },
  {
    id: "el-36",
    name: "TEMEL DİNİ BİLGİLER",
    category: "DİN, AHLAK VE DEĞER",
    hoursMap: {
      "9. Sınıf": [1, 2],
      "10. Sınıf": [1, 2],
      "11. Sınıf": [1, 2],
      "12. Sınıf": [1, 2],
    },
  },
  {
    id: "el-37",
    name: "TÜRK DÜŞÜNCE TARİHİ",
    category: "DİN, AHLAK VE DEĞER",
    hoursMap: { "10. Sınıf": [1, 2], "11. Sınıf": [1, 2], "12. Sınıf": [1, 2] },
  },
  {
    id: "el-38",
    name: "KLASİK AHLAK METİNLERİ",
    category: "DİN, AHLAK VE DEĞER",
    hoursMap: {
      "9. Sınıf": [1, 2],
      "10. Sınıf": [1, 2],
      "11. Sınıf": [1, 2],
      "12. Sınıf": [1, 2],
    },
  },

  // KÜLTÜR, SANAT VE SPOR
  {
    id: "el-39",
    name: "ADABIMUAŞERET",
    category: "KÜLTÜR, SANAT VE SPOR",
    hoursMap: { "9. Sınıf": [1], "10. Sınıf": [1] },
  },
  {
    id: "el-40",
    name: "TÜRK SOSYAL HAYATINDA AİLE",
    category: "KÜLTÜR, SANAT VE SPOR",
    hoursMap: {
      "9. Sınıf": [1, 2],
      "10. Sınıf": [1, 2],
      "11. Sınıf": [1, 2],
      "12. Sınıf": [1, 2],
    },
  },
  {
    id: "el-41",
    name: "İSLAM BİLİM TARİHİ",
    category: "KÜLTÜR, SANAT VE SPOR",
    hoursMap: {
      "9. Sınıf": [1, 2],
      "10. Sınıf": [1, 2],
      "11. Sınıf": [1, 2],
      "12. Sınıf": [1, 2],
    },
  },
  {
    id: "el-42",
    name: "TÜRK KÜLTÜR VE MEDENİYET TARİHİ",
    category: "KÜLTÜR, SANAT VE SPOR",
    hoursMap: {
      "9. Sınıf": [2],
      "10. Sınıf": [2],
      "11. Sınıf": [2],
      "12. Sınıf": [2],
    },
  },
  {
    id: "el-43",
    name: "İSLAM KÜLTÜR VE MEDENİYETI",
    category: "KÜLTÜR, SANAT VE SPOR",
    hoursMap: {
      "9. Sınıf": [1, 2],
      "10. Sınıf": [1, 2],
      "11. Sınıf": [1, 2],
      "12. Sınıf": [1, 2],
    },
  },
  {
    id: "el-44",
    name: "SPOR EĞİTİMİ",
    category: "KÜLTÜR, SANAT VE SPOR",
    hoursMap: {
      "9. Sınıf": [1, 2, 3],
      "10. Sınıf": [1, 2, 3],
      "11. Sınıf": [1, 2],
      "12. Sınıf": [1, 2],
    },
  },
  {
    id: "el-45",
    name: "SANAT EĞİTİMİ",
    category: "KÜUKTÜR, SANAT VE SPOR",
    hoursMap: {
      "9. Sınıf": [1, 2, 3],
      "10. Sınıf": [1, 2, 3],
      "11. Sınıf": [1, 2],
      "12. Sınıf": [1, 2],
    },
  },
];

export const titleCaseTurkish = (str: string): string => {
  if (!str) return "";
  const turkishLower = str.replace(/I/g, "ı").replace(/İ/g, "i").toLowerCase();
  return turkishLower
    .split(/\s+/)
    .map((word) => {
      if (!word) return "";
      const f = word.charAt(0);
      const r = word.slice(1);
      const upperF = f === "i" ? "İ" : f === "ı" ? "I" : f.toUpperCase();
      return upperF + r;
    })
    .join(" ");
};

export const ELECTIVE_COURSES_POOL = UNFORMATTED_ELECTIVE_COURSES_POOL.map((item) => ({
  ...item,
  name: titleCaseTurkish(item.name),
}));

export const isSameCourseName = (name1: string | undefined | null, name2: string | undefined | null): boolean => {
  if (!name1 || !name2 || typeof name1 !== "string" || typeof name2 !== "string") return false;
  const normalize = (str: string) => {
    if (!str || typeof str !== 'string') return "";
    return str
      .replace(/\s*\([^)]+\)$/, "")
      .replace(/İ/g, "I")
      .replace(/i/g, "I")
      .replace(/ı/g, "I")
      .replace(/I/g, "I")
      .replace(/Ğ/g, "G")
      .replace(/ğ/g, "G")
      .replace(/Ü/g, "U")
      .replace(/ü/g, "U")
      .replace(/Ş/g, "S")
      .replace(/ş/g, "S")
      .replace(/Ö/g, "O")
      .replace(/ö/g, "O")
      .replace(/Ç/g, "C")
      .replace(/ç/g, "C")
      .toUpperCase()
      .trim()
      .replace(/\s+/g, " ");
  };
  return normalize(name1) === normalize(name2);
};

export const findMatchingTeacher = (
  courseName: string,
  teachers: Teacher[],
): { id: string; name: string } => {
  if (!courseName || !teachers || !Array.isArray(teachers)) {
    return { id: "", name: "Belirtilmedi" };
  }
  const normName = courseName.toLowerCase();
  const matched = teachers.find((t) => {
    if (!t) return false;
    const branch = (t.branch || "").toLowerCase();
    if (normName.includes("matematik") && branch.includes("matematik"))
      return true;
    if (
      (normName.includes("edebiyat") || normName.includes("türk dili")) &&
      (branch.includes("edebiyat") ||
        branch.includes("türkçe") ||
        branch.includes("öğretmen"))
    )
      return true;
    if (normName.includes("din kültürü") && branch.includes("din")) return true;
    if (
      (normName.includes("tarih") || normName.includes("inkılap")) &&
      branch.includes("tarih")
    )
      return true;
    if (normName.includes("coğrafya") && branch.includes("coğrafya"))
      return true;
    if (normName.includes("fizik") && branch.includes("fizik")) return true;
    if (normName.includes("kimya") && branch.includes("kimya")) return true;
    if (normName.includes("biyoloji") && branch.includes("biyoloji"))
      return true;
    if (normName.includes("felsefe") && branch.includes("felsefe")) return true;
    if (
      normName.includes("yabancı dil") &&
      (branch.includes("ingilizce") ||
        branch.includes("yabancı") ||
        branch.includes("dil"))
    )
      return true;
    if (normName.includes("beden eğitimi") && branch.includes("beden"))
      return true;
    if (
      (normName.includes("görsel") ||
        normName.includes("müzik") ||
        normName.includes("sanatlar")) &&
      (branch.includes("resim") ||
        branch.includes("müzik") ||
        branch.includes("görsel") ||
        branch.includes("sanat"))
    )
      return true;
    if (
      normName.includes("sağlık") &&
      (branch.includes("biyoloji") || branch.includes("sağlık"))
    )
      return true;
    return false;
  });
  return matched
    ? { id: matched.id || "", name: matched.name || "Belirtilmedi" }
    : { id: "", name: "Belirtilmedi" };
};

const getCourseRank = (type: string, groupName: string = "") => {
  if (type === "Zorunlu Ders" || type === "compulsory") return 0;
  if (!groupName || groupName.trim() === "") return 1;
  if (groupName.includes("SAY")) return 2;
  if (groupName.includes("EA")) return 3;
  if (groupName.includes("SÖZ")) return 4;
  if (groupName.includes("DİL")) return 5;
  return 6;
};

const getCourseColors = (type: string, groupName: string = "") => {
  const isCompulsory = type === "Zorunlu Ders" || type === "compulsory";
  if (isCompulsory) {
    return { bg: "bg-emerald-50/70 border-emerald-100/80", text: "text-emerald-800", badge: "bg-emerald-100 text-emerald-700" };
  }
  
  if (!groupName || groupName.trim() === "") {
    return { bg: "bg-amber-50/60 border-amber-100/80", text: "text-amber-800", badge: "bg-amber-100 text-amber-700" };
  }
  
  if (groupName.includes("SAY")) {
    return { bg: "bg-rose-50/70 border-rose-100/80", text: "text-rose-800", badge: "bg-rose-100 text-rose-700" };
  }
  
  if (groupName.includes("EA")) {
    return { bg: "bg-blue-50/70 border-blue-100/80", text: "text-blue-800", badge: "bg-blue-100 text-blue-700" };
  }

  if (groupName.includes("SÖZ")) {
    return { bg: "bg-orange-50/70 border-orange-100/80", text: "text-orange-800", badge: "bg-orange-100 text-orange-700" };
  }

  if (groupName.includes("DİL")) {
    return { bg: "bg-fuchsia-50/70 border-fuchsia-100/80", text: "text-fuchsia-800", badge: "bg-fuchsia-100 text-fuchsia-700" };
  }

  return { bg: "bg-amber-50/60 border-amber-100/80", text: "text-amber-800", badge: "bg-amber-100 text-amber-700" };
};

export interface CourseModuleProps {
  courses: Course[];
  setCourses: React.Dispatch<React.SetStateAction<Course[]>>;
  teachers: Teacher[];
  classrooms: Classroom[];
  setClassrooms: React.Dispatch<React.SetStateAction<Classroom[]>>;
  students: Student[];
  displayMode?: "classes" | "courses" | "all";
  customCreatedCourses: any[];
  setCustomCreatedCourses: React.Dispatch<React.SetStateAction<any[]>>;
}

export default function CourseModule({
  courses,
  setCourses,
  teachers,
  classrooms,
  setClassrooms,
  students,
  displayMode = "all",
  customCreatedCourses,
  setCustomCreatedCourses,
}: CourseModuleProps) {
  const [currentSubTab, setCurrentSubTab] = useState<
    "classrooms" | "courses" | "electives" | "split-classes" | "curriculum" | "seating-plan"
  >(displayMode === "courses" ? "courses" : "classrooms");
  const [activeCourseGradeTab, setActiveCourseGradeTab] = useState("9. Sınıf");
  const [searchTerm, setSearchTerm] = useState("");
  const [poolGradeLevel, setPoolGradeLevel] = useState<string>("9. Sınıf");
  const [poolElectiveId, setPoolElectiveId] = useState<string>("");
  const [deletedCurriculumCourses, setDeletedCurriculumCourses] = useState<string[]>([]);

  const handleSaveCustomCourse = () => {
    if (!newCourseName.trim()) {
      alert("Lütfen ders adı giriniz.");
      return;
    }
    const formattedName = newCourseName.trim().toLocaleUpperCase('tr-TR');

    let finalClassroomIds: string[] = [];
    const initialClassGroups: Record<string, string[]> = {};
    if (newCourseType === "Zorunlu Ders") {
      finalClassroomIds = classrooms.filter(c => c.level === newCourseGrade).map(c => c.id);
      classrooms.filter(c => c.level === newCourseGrade).forEach(c => {
        if (c.groups && c.groups.length > 0) {
          initialClassGroups[c.id] = [...c.groups];
        }
      });
    } else {
      finalClassroomIds = [];
    }

    setClassrooms(prev => prev.map(cls => {
      if (finalClassroomIds.includes(cls.id)) {
        if (cls.assignedCourses?.some(c => c.courseName.toLocaleLowerCase('tr-TR') === formattedName.toLocaleLowerCase('tr-TR'))) {
          return cls;
        }
        let targetGroup = undefined;
        if (newCourseType === "Zorunlu Ders" && cls.groups && cls.groups.length > 0) {
          targetGroup = cls.groups.join(", ");
        }
        return {
          ...cls,
          assignedCourses: [
            ...(cls.assignedCourses || []),
            {
              courseName: formattedName,
              teacherId: "",
              teacherName: "Belirtilmedi",
              weeklyHours: newCourseHours,
              type: "compulsory",
              groupName: targetGroup
            }
          ]
        };
      }
      return cls;
    }));

    if (editingClassId && finalClassroomIds.includes(editingClassId)) {
      setClassCourses(prev => {
        if (prev.some(c => c.courseName.toLocaleLowerCase('tr-TR') === formattedName.toLocaleLowerCase('tr-TR'))) {
          return prev;
        }
        const currentClass = classrooms.find(c => c.id === editingClassId);
        let targetGroup = undefined;
        if (newCourseType === "Zorunlu Ders" && currentClass && currentClass.groups && currentClass.groups.length > 0) {
          targetGroup = currentClass.groups.join(", ");
        }
        return [
          ...prev,
          {
            courseName: formattedName,
            teacherId: "",
            teacherName: "Belirtilmedi",
            weeklyHours: newCourseHours,
            studentIds: [],
            type: newCourseType === "Zorunlu Ders" ? "compulsory" : "elective",
            uiGroupSelectVisible: false,
            uiTempSelectedGroup: "SAY",
            groupName: targetGroup
          }
        ];
      });
    }

    setCourses(prev => {
      const newGlobalCourses = classrooms
        .filter(cls => finalClassroomIds.includes(cls.id))
        .filter(cls => !prev.some(c => c.name.toLocaleLowerCase('tr-TR') === formattedName.toLocaleLowerCase('tr-TR') && c.classroom === cls.name))
        .map((cls, index) => {
          const safeCode = String(formattedName).substring(0, 3).toUpperCase().replace(/[^A-Za-z0-9]/g, "DRS");
          let targetGroup = undefined;
          if (newCourseType === "Zorunlu Ders" && cls.groups && cls.groups.length > 0) {
            targetGroup = cls.groups.join(", ");
          }
          return {
            id: `course-${Date.now()}-${cls.id}-${index}`,
            name: formattedName,
            code: `${safeCode}-${cls.name.replace(/\s+/g, '')}-${index}`,
            weeklyHours: newCourseHours,
            type: newCourseType === "Zorunlu Ders" ? "compulsory" : "elective",
            color: newCourseType === "Zorunlu Ders" ? "bg-emerald-100" : "bg-amber-100",
            classroom: cls.name,
            teacherId: "",
            teacherName: "Belirtilmedi",
            schedule: `Haftalık ${newCourseHours} Saat`,
            studentCount: 24,
            groupName: targetGroup,
          };
        });
      return [...prev, ...newGlobalCourses];
    });

    const newCustomCourseItem = {
      id: `cc-${Date.now()}`,
      gradeLevel: newCourseGrade,
      courseType: newCourseType,
      courseName: formattedName,
      courseGroup: undefined,
      weeklyHours: newCourseHours,
      selectedClassrooms: finalClassroomIds,
      classGroups: initialClassGroups,
    };

    setCustomCreatedCourses(prev => {
      if (prev.some(c => c.courseName.toLocaleLowerCase('tr-TR') === formattedName.toLocaleLowerCase('tr-TR') && c.gradeLevel === newCourseGrade)) {
        return prev;
      }
      return [...prev, newCustomCourseItem];
    });

    setNewCourseName("");
    setIsAddCourseModalOpen(false);
  };

  const [curriculumActiveGrade, setCurriculumActiveGrade] = useState("9. Sınıf");
  const [curriculumModalState, setCurriculumModalState] = useState<{ isOpen: boolean; courseId: string | null }>({ isOpen: false, courseId: null });
  const [teacherAssignmentModal, setTeacherAssignmentModal] = useState<{ isOpen: boolean; courseIndex: number | null; courseName: string }>({ isOpen: false, courseIndex: null, courseName: "" });
  const [tempTeacherToAssign, setTempTeacherToAssign] = useState<string>("");

  // Expanded categories state
  const [expandedCategories, setExpandedCategories] = useState<{
    [key: string]: boolean;
  }>({
    "AKADEMİK ÇALIŞMALAR": true,
    "İNSAN, TOPLUM VE BİLİM": false,
    "DİN, AHLAK VE DEĞER": false,
    "KÜLTÜR, SANAT VE SPOR": false,
  });

  // Selected electives state
  // Key format: `${courseId}_${gradeLevel}` -> hours value
  const [selectedElectives, setSelectedElectives] = useState<{
    [key: string]: number;
  }>(() => {
    try {
      const saved = localStorage.getItem("selected_electives_pool");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Custom Electives State
  const [customElectives, setCustomElectives] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem("custom_electives_pool");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [createElectiveName, setCreateElectiveName] = useState("");
  const [createElectiveGrade, setCreateElectiveGrade] = useState("9. Sınıf");

  useEffect(() => {
    try {
      localStorage.setItem(
        "selected_electives_pool",
        JSON.stringify(selectedElectives),
      );
    } catch (e) {
      console.warn("Local storage quota exceeded for selected_electives_pool", e);
    }
  }, [selectedElectives]);

  useEffect(() => {
    try {
      localStorage.setItem("custom_electives_pool", JSON.stringify(customElectives));
    } catch (e) {
      console.warn("Local storage quota exceeded for custom_electives_pool", e);
    }
  }, [customElectives]);

  // New States and Handlers for Custom Courses and Sections (Şubeler)
  const [newCourseGrade, setNewCourseGrade] = useState<string>("9. Sınıf");
  const [newCourseType, setNewCourseType] = useState<"Zorunlu Ders" | "Seçmeli Ders">("Zorunlu Ders");
  const [newCourseName, setNewCourseName] = useState<string>("");
  const [newCourseHours, setNewCourseHours] = useState<number>(2);
  const [isAddCourseModalOpen, setIsAddCourseModalOpen] = useState(false);
  const [newCourseGroups, setNewCourseGroups] = useState<string[]>([]);
  const [isNewCourseGroupDropdownOpen, setIsNewCourseGroupDropdownOpen] = useState(false);
  const [newCourseClassrooms, setNewCourseClassrooms] = useState<string[]>([]);
  const [isClassroomSelectModalOpen, setIsClassroomSelectModalOpen] = useState(false);
  const [selectedCustomCourseIds, setSelectedCustomCourseIds] = useState<string[]>([]);
  const [editingCustomCourse, setEditingCustomCourse] = useState<{
    id: string;
    gradeLevel: string;
    courseType: "Zorunlu Ders" | "Seçmeli Ders";
    courseName: string;
    courseGroup?: string;
    weeklyHours: number;
    selectedClassrooms: string[];
    classGroups?: Record<string, string[]>;
  } | null>(null);
  const [isEditCourseGroupDropdownOpen, setIsEditCourseGroupDropdownOpen] = useState(false);
  const [isEditingCompulsoryLocked, setIsEditingCompulsoryLocked] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState("");
  const recognitionRef = React.useRef<any>(null);

  const startSpeechRecognition = (courseIndex: number) => {
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.error(e);
      }
      setIsListening(false);
      setVoiceFeedback("Dinleme durduruldu.");
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      triggerNotification("Tarayıcınız sesli aramayı desteklemiyor. Lütfen Google Chrome veya uyumlu bir tarayıcı kullanın.");
      return;
    }

    setIsListening(true);
    setVoiceFeedback("Mikrofon izni kontrol ediliyor...");

    navigator.mediaDevices.getUserMedia({ audio: true })
      .then((stream) => {
        stream.getTracks().forEach(track => track.stop());

        const recognition = new SpeechRecognition();
        recognitionRef.current = recognition;
        recognition.lang = "tr-TR";
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          setVoiceFeedback("Dinleniyor... Lütfen öğretmen adını söyleyin.");
        };

        recognition.onerror = (event: any) => {
          if (event.error !== 'no-speech') {
            console.warn("Speech recognition error:", event.error);
          }
          setIsListening(false);
          let errorMsg = "Ses algılanamadı.";
          let feedbackMsg = "Hata oluştu. Lütfen tekrar deneyin.";
          
          if (event.error === 'not-allowed') {
            errorMsg = "Mikrofon izni reddedildi veya engelleniyor.";
            feedbackMsg = "Mikrofon izni reddedildi. İframe kısıtlaması olabilir; lütfen sağ üstteki 'Yeni Sekmede Aç' butonu ile yeni sekmede deneyin.";
          } else if (event.error === 'no-speech') {
            errorMsg = "Konuşma algılanamadı.";
            feedbackMsg = "Ses duyulmadı. Lütfen konuşun.";
          } else if (event.error === 'audio-capture') {
            errorMsg = "Mikrofon bulunamadı.";
            feedbackMsg = "Mikrofon donanımı bulunamadı.";
          } else if (event.error) {
            errorMsg = `Ses tanıma hatası: ${event.error}`;
            feedbackMsg = `Hata: ${event.error}. Sağ üstten yeni sekmede açarak deneyebilirsiniz.`;
          }
          
          setVoiceFeedback(feedbackMsg);
          triggerNotification(errorMsg);
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognition.onresult = (event: any) => {
          const speechToText = event.results[0][0].transcript;
          console.log("Speech text received:", speechToText);
          setVoiceFeedback(`Algılanan: "${speechToText}"`);

          const spoken = speechToText.toLocaleLowerCase('tr-TR').trim();
          if (!spoken) {
            triggerNotification("Herhangi bir ses algılanmadı.");
            return;
          }

          // Check if there is "ve" in Turkish to split teachers
          const parts = spoken.split(/\s+ve\s+/);
          const cleanName = (n: string) => n.toLocaleLowerCase('tr-TR').trim().replace(/\s+/g, ' ');

          const matchedTeachers: Teacher[] = [];
          for (const part of parts) {
            const cleanPart = cleanName(part.trim());
            if (!cleanPart) continue;

            let found = teachers.find(t => cleanName(t.name) === cleanPart);
            if (!found) {
              found = teachers.find(t => cleanName(t.name).includes(cleanPart) || cleanPart.includes(cleanName(t.name)));
            }
            if (found) {
              matchedTeachers.push(found);
            }
          }

          if (matchedTeachers.length > 0) {
            setClassCourses(prev => {
              const updatedLocal = [...prev];
              
              if (matchedTeachers.length === 1) {
                updatedLocal[courseIndex] = {
                  ...updatedLocal[courseIndex],
                  teacherId: matchedTeachers[0].id,
                  teacherName: matchedTeachers[0].name,
                  teacherId2: undefined,
                  teacherName2: undefined,
                };
                triggerNotification(`'${matchedTeachers[0].name}' öğretmeni başarıyla atandı.`);
              } else {
                updatedLocal[courseIndex] = {
                  ...updatedLocal[courseIndex],
                  teacherId: matchedTeachers[0].id,
                  teacherName: matchedTeachers[0].name,
                  teacherId2: matchedTeachers[1].id,
                  teacherName2: matchedTeachers[1].name,
                };
                triggerNotification(`'${matchedTeachers[0].name}' ve '${matchedTeachers[1].name}' öğretmenleri başarıyla atandı.`);
              }
              return updatedLocal;
            });
            
            setVoiceFeedback("Başarıyla kaydedildi. Kapatılıyor...");

            setTimeout(() => {
              setTeacherAssignmentModal({ isOpen: false, courseIndex: null, courseName: "" });
              setTempTeacherToAssign("");
              setVoiceFeedback("");
            }, 1200);

          } else {
            triggerNotification(`Öğretmen bulunamadı: "${speechToText}"`);
            setVoiceFeedback(`Öğretmen bulunamadı: "${speechToText}"`);
          }
        };

        recognition.start();
      })
      .catch(err => {
        console.warn("Mikrofon izni hatası:", err);
        setIsListening(false);
        setVoiceFeedback("Mikrofon izni alınamadı. Yeni sekmede açmayı deneyin.");
        triggerNotification("Mikrofon erişimi reddedildi.");
      });
  };

  const handleStartEditingCustomCourse = (cc: any) => {
    let updated = { ...cc };
    setIsEditingCompulsoryLocked(true);
    setEditingCustomCourse(updated);
  };

  const handleRemoveClassroomFromCustomCourse = (courseId: string, classroomId: string, classroomName: string) => {
    const course = customCreatedCourses.find(c => c.id === courseId);
    if (!course) return;

    setDeleteConfirm({
      isOpen: true,
      type: "custom-course-class",
      id: courseId,
      name: `${course.courseName} (${classroomName})`,
      extraId: classroomId,
    });
  };

  const handleClearCustomCourseClassrooms = (courseId: string) => {
    const course = customCreatedCourses.find(c => c.id === courseId);
    if (!course) return;

    setDeleteConfirm({
      isOpen: true,
      type: "custom-course-clear",
      id: courseId,
      name: course.courseName,
    });
  };

  const handleDeleteCustomCourse = (courseId: string) => {
    const courseToDelete = customCreatedCourses.find(c => c.id === courseId);
    if (!courseToDelete) return;

    setDeleteConfirm({
      isOpen: true,
      type: "custom-course",
      id: courseId,
      name: courseToDelete.courseName,
    });
  };

  const handleSaveEditedCustomCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomCourse || !editingCustomCourse.courseName.trim()) return;

    let finalClassroomIds = editingCustomCourse.selectedClassrooms;
    let finalClassGroups = { ...(editingCustomCourse.classGroups || {}) };

    if (editingCustomCourse.courseType === "Zorunlu Ders" && isEditingCompulsoryLocked) {
      const levelClasses = classrooms.filter(c => c.level === editingCustomCourse.gradeLevel);
      finalClassroomIds = levelClasses.map(c => c.id);
      levelClasses.forEach(cls => {
        if (cls.groups && cls.groups.length > 0) {
          finalClassGroups[cls.id] = [...cls.groups];
        } else {
          finalClassGroups[cls.id] = [];
        }
      });
    }
    
    const updatedCourse = {
      ...editingCustomCourse,
      selectedClassrooms: finalClassroomIds,
      classGroups: finalClassGroups,
      courseName: editingCustomCourse.courseName
        .split(' ')
        .map(word => word.charAt(0).toLocaleUpperCase('tr-TR') + word.slice(1).toLocaleLowerCase('tr-TR'))
        .join(' ')
    };

    setCustomCreatedCourses(prev => prev.map(c => c.id === updatedCourse.id ? updatedCourse : c));
    
    const previousCourse = customCreatedCourses.find(c => c.id === updatedCourse.id);
    const cleanOldName = (previousCourse?.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
    const cleanNewName = updatedCourse.courseName.trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");

    // Update classroom assignments
    setClassrooms(prev => prev.map(cls => {
      if (cls.level !== updatedCourse.gradeLevel) {
        return cls;
      }

      const assignedList = Array.isArray(cls.assignedCourses) ? cls.assignedCourses : [];

      let oldAssignment = assignedList.find(ac => {
        const cleanACName = (ac.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
        return cleanACName === cleanOldName;
      });

      let newAssigned = assignedList.filter(ac => {
        const cleanACName = (ac.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
        return cleanACName !== cleanOldName;
      });

      if (finalClassroomIds.includes(cls.id)) {
        let targetGroup = undefined;
        if (updatedCourse.classGroups && updatedCourse.classGroups[cls.id] && updatedCourse.classGroups[cls.id].length > 0) {
          targetGroup = updatedCourse.classGroups[cls.id].join(", ");
        } else if (updatedCourse.courseGroup) {
          targetGroup = updatedCourse.courseGroup;
        }

        newAssigned.push({
          id: oldAssignment?.id || `assigned_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          courseId: updatedCourse.id,
          courseName: updatedCourse.courseName,
          type: updatedCourse.courseType === "Zorunlu Ders" ? "compulsory" : "elective",
          weeklyHours: updatedCourse.weeklyHours,
          teacherId: oldAssignment?.teacherId || "",
          teacherName: oldAssignment?.teacherName || "Belirtilmedi",
          teacherId2: oldAssignment?.teacherId2,
          teacherName2: oldAssignment?.teacherName2,
          schedule: `Haftalık ${updatedCourse.weeklyHours} Saat`,
          studentCount: 24,
          groupName: targetGroup,
          splitGroupId: oldAssignment?.splitGroupId
        });
      }
      
      if (editingClassId && cls.id === editingClassId) {
        // Sync classCourses for the currently open class view
        setClassCourses(prev => {
          let updatedCC = prev.filter(cc => {
            const cleanCCName = (cc.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
            return cleanCCName !== cleanOldName;
          });
          
          if (finalClassroomIds.includes(cls.id)) {
            let targetGroup = undefined;
            if (updatedCourse.classGroups && updatedCourse.classGroups[cls.id] && updatedCourse.classGroups[cls.id].length > 0) {
              targetGroup = updatedCourse.classGroups[cls.id].join(", ");
            } else if (updatedCourse.courseGroup) {
              targetGroup = updatedCourse.courseGroup;
            }
            
            updatedCC.push({
              courseName: updatedCourse.courseName,
              teacherId: oldAssignment?.teacherId || "",
              teacherName: oldAssignment?.teacherName || "Belirtilmedi",
              teacherId2: oldAssignment?.teacherId2,
              teacherName2: oldAssignment?.teacherName2,
              weeklyHours: updatedCourse.weeklyHours,
              studentIds: [],
              type: updatedCourse.courseType === "Zorunlu Ders" ? "compulsory" : "elective",
              groupName: targetGroup,
              splitGroupId: oldAssignment?.splitGroupId
            });
          }
          return updatedCC;
        });
      }

      return { ...cls, assignedCourses: newAssigned };
    }));

    // Rebuild global courses based on customCreatedCourses (simplified synchronization)
    setCourses(prev => {
      // Remove all instances of the old course ONLY for the affected grade level's classrooms
      let updatedCourses = prev.filter(c => {
        const cleanCName = (c.name || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
        if (cleanCName === cleanOldName) {
          const targetCls = classrooms.find(cls => cls.name === c.classroom);
          if (targetCls && targetCls.level === updatedCourse.gradeLevel) {
            return false; // remove
          }
        }
        return true; // keep
      });

      // Add new instances
      const targetClassrooms = classrooms.filter(c => finalClassroomIds.includes(c.id));
      const newGlobalCourses = targetClassrooms.map(cls => {
        let oldGlobalCourse = prev.find(c => {
           const cleanCName = (c.name || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
           return cleanCName === cleanOldName && c.classroom === cls.name;
        });

        const safeCode = String(updatedCourse.courseName).substring(0, 3).toUpperCase().replace(/[^A-Za-z0-9]/g, "DRS");
        return {
          id: oldGlobalCourse?.id || `${updatedCourse.id}_${cls.id}`,
          name: updatedCourse.courseName,
          code: oldGlobalCourse?.code || `${safeCode}-${cls.name.replace(/\s+/g, '')}`,
          type: updatedCourse.courseType === "Zorunlu Ders" ? "compulsory" : "elective",
          color: oldGlobalCourse?.color || (updatedCourse.courseType === "Zorunlu Ders" ? "bg-emerald-100" : "bg-amber-100"),
          weeklyHours: updatedCourse.weeklyHours,
          classroom: cls.name,
          teacher: oldGlobalCourse?.teacher || "Atanmadı",
          teacherId: oldGlobalCourse?.teacherId || "",
          teacherName: oldGlobalCourse?.teacherName || "Belirtilmedi",
          teacherId2: oldGlobalCourse?.teacherId2,
          teacherName2: oldGlobalCourse?.teacherName2,
          schedule: oldGlobalCourse?.schedule || `Haftalık ${updatedCourse.weeklyHours} Saat`,
          studentCount: oldGlobalCourse?.studentCount || 24,
          groupName: oldGlobalCourse?.groupName,
        };
      });

      return [...updatedCourses, ...newGlobalCourses];
    });

    setEditingCustomCourse(null);
    triggerNotification(`'${updatedCourse.courseName}' dersi güncellendi.`);
  };

  const handleBulkDeleteCustomCourses = () => {
    if (selectedCustomCourseIds.length === 0) return;
    
    setDeleteConfirm({
      isOpen: true,
      type: "custom-course-bulk",
      id: "bulk",
      name: `${selectedCustomCourseIds.length} ders`,
    });
  };

  useEffect(() => {
    // Migration: scrub corrupted Sanat Eğitimi groups that were duplicated.
    const scrubbedStr = localStorage.getItem("scrubbed_sanat_egitimi");
    if (!scrubbedStr && classrooms.length > 0) {
      setClassrooms(prev => prev.map(cls => {
        if (!cls.assignedCourses) return cls;
        return {
          ...cls,
          assignedCourses: cls.assignedCourses.filter(ac => {
            if (!ac || !ac.courseName || typeof ac.courseName !== "string") return false;
            const lowerName = ac.courseName.toLowerCase();
            if (lowerName.includes("sanat eğitimi (1. grup) (1. grup)")) return false;
            if (lowerName.includes("sanat eğitimi (2. grup) (2. grup)")) return false;
            return true;
          })
        };
      }));
      localStorage.setItem("scrubbed_sanat_egitimi", "true");
    }
  }, [classrooms, setClassrooms]);

  // Synchronize classrooms' assignedCourses into customCreatedCourses
  useEffect(() => {
    if (!classrooms || classrooms.length === 0) return;

    // Map through all classrooms' assigned courses to collect unique courses per grade level
    const detectedCoursesMap: { [key: string]: {
      gradeLevel: string;
      courseType: 'Zorunlu Ders' | 'Seçmeli Ders';
      courseName: string;
      weeklyHours: number;
      selectedClassrooms: string[];
      classGroups: Record<string, string[]>;
    }} = {};

    classrooms.forEach(cls => {
      if (!cls || !cls.assignedCourses) return;
      cls.assignedCourses.forEach(ac => {
        if (!ac || !ac.courseName) return;
        const cleanName = ac.courseName.trim().replace(/\s*\([^)]+\)$/, "");
        const normalizedName = cleanName;
        const gradeLevel = cls.level || "9. Sınıf";
        const courseType = (ac.type as string === "elective" || ac.type as string === "Seçmeli Ders") ? "Seçmeli Ders" : "Zorunlu Ders";
        const key = `${gradeLevel}_${normalizedName.toLocaleLowerCase('tr-TR')}`;

        // Parse any assigned course group names (e.g. "SAY, EA" -> ["SAY", "EA"])
        let groups: string[] = [];
        if (ac.groupName && typeof ac.groupName === "string") {
          groups = ac.groupName.split(",").map(g => g.trim()).filter(Boolean);
        }

        if (!detectedCoursesMap[key]) {
          detectedCoursesMap[key] = {
            gradeLevel,
            courseType,
            courseName: normalizedName,
            weeklyHours: ac.weeklyHours || 2,
            selectedClassrooms: [cls.id],
            classGroups: groups.length > 0 ? { [cls.id]: groups } : {}
          };
        } else {
          if (!detectedCoursesMap[key].selectedClassrooms.includes(cls.id)) {
            detectedCoursesMap[key].selectedClassrooms.push(cls.id);
          }
          if (ac.weeklyHours && ac.weeklyHours !== detectedCoursesMap[key].weeklyHours) {
            detectedCoursesMap[key].weeklyHours = ac.weeklyHours;
          }
          if (groups.length > 0) {
            detectedCoursesMap[key].classGroups[cls.id] = groups;
          }
        }
      });
    });

    setCustomCreatedCourses(prev => {
      let changed = false;

      // Update existing ones in customCreatedCourses to match actual classrooms exactly
      const updatedCustom = (prev || []).map(existing => {
        const cleanExistingName = existing.courseName.trim().replace(/\s*\([^)]+\)$/, "");
        const key = `${existing.gradeLevel}_${cleanExistingName.toLocaleLowerCase('tr-TR')}`;
        const detected = detectedCoursesMap[key];

        if (detected) {
          const existingSorted = [...existing.selectedClassrooms].sort();
          const detectedSorted = [...detected.selectedClassrooms].sort();
          
          const classroomsChanged = JSON.stringify(existingSorted) !== JSON.stringify(detectedSorted);
          const groupsChanged = JSON.stringify(existing.classGroups || {}) !== JSON.stringify(detected.classGroups || {});

          if (classroomsChanged || groupsChanged) {
            changed = true;
            return {
              ...existing,
              selectedClassrooms: detected.selectedClassrooms,
              weeklyHours: detected.weeklyHours,
              classGroups: detected.classGroups || {}
            };
          }
        } else {
          // If no classrooms are detected for a custom course, clear its selectedClassrooms and groups
          if (existing.selectedClassrooms.length > 0 || (existing.classGroups && Object.keys(existing.classGroups).length > 0)) {
            changed = true;
            return {
              ...existing,
              selectedClassrooms: [],
              classGroups: {}
            };
          }
        }
        return existing;
      });

      // Now add any newly detected courses that are not in updatedCustom at all
      Object.values(detectedCoursesMap).forEach(detected => {
        const exists = updatedCustom.some(cc => 
          cc.gradeLevel === detected.gradeLevel && 
          cc.courseName.toLocaleLowerCase('tr-TR') === detected.courseName.toLocaleLowerCase('tr-TR')
        );

        if (!exists) {
          updatedCustom.push({
            id: `cc-auto-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
            gradeLevel: detected.gradeLevel,
            courseType: detected.courseType,
            courseName: detected.courseName,
            weeklyHours: detected.weeklyHours,
            selectedClassrooms: detected.selectedClassrooms,
            classGroups: detected.classGroups
          });
          changed = true;
        }
      });

      return changed ? updatedCustom : prev;
    });
  }, [classrooms, setCustomCreatedCourses]);

  // Modals
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    type: "class" | "course" | "class-course" | "elective-pool" | "custom-course" | "custom-course-bulk" | "custom-course-class" | "custom-course-clear";
    id: string; // will store the key `${courseId}_${gradeLevel}` for elective pool or course ID
    name: string;
    grade?: string; // Add optional grade parameter for elective-pool deletion display
    extraId?: string; // For classroom ID when removing course from a specific class
  } | null>(null);

  // Elective Assignments Modal
  const [electiveModalState, setElectiveModalState] = useState<{
    isOpen: boolean;
    course: (typeof ELECTIVE_COURSES_POOL)[0] | null;
    grade: string;
    hours: number;
    hourOptions: number[];
  }>({ isOpen: false, course: null, grade: "", hours: 0, hourOptions: [] });

  const [electiveClassSelections, setElectiveClassSelections] = useState<
    Record<string, "all" | "group1" | "group2" | "none">
  >({});

  // Errors
  const [classError, setClassError] = useState("");
  const [courseError, setCourseError] = useState("");

  // Class Form states
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [isClassroomModalOpen, setIsClassroomModalOpen] = useState(false);
  const [selectedUIClassGroup, setSelectedUIClassGroup] = useState<string>("");
  const [activeMainDropdown, setActiveMainDropdown] = useState<string | null>(null);
  const [isClassGroupDropdownOpen, setIsClassGroupDropdownOpen] = useState(false);
  const [classCoursesClassId, setClassCoursesClassId] = useState<string | null>(null);
  const [classModalTab, setClassModalTab] = useState<"compulsory" | "electives">("compulsory");
  const [classForm, setClassForm] = useState<{
    name: string;
    level: string;
    groups: string[];
    group1Name?: string;
    group2Name?: string;
    advisorTeacherId: string;
    counselorTeacherId: string;
    vicePrincipal: string;
  }>({
    name: "",
    level: "12. Sınıf",
    groups: [],
    group1Name: "",
    group2Name: "",
    advisorTeacherId: "",
    counselorTeacherId: "",
    vicePrincipal: "",
  });

  // Dynamic state for course-teacher pairs in the Class modal
  const [rawClassCourses, rawSetClassCourses] = useState<
    {
      courseName: string;
      teacherId: string;
      teacherName?: string;
      teacherId2?: string;
      teacherName2?: string;
      weeklyHours: number;
      groupName?: string;
      splitGroupId?: string;
      studentIds?: string[];
      uiGroupSelectVisible?: boolean;
      uiTempSelectedGroup?: string;
      uiCommonCourseVisible?: boolean;
      uiTempCommonCourseName?: string;
      uiTempCommonTeacherId?: string;
      type?: string;
    }[]
  >([]);

  const classCourses = React.useMemo(() => {
    const is11A = editingClassId && (() => {
      const cls = classrooms.find(c => c && c.id === editingClassId);
      return cls && cls.name && (
        cls.name.trim() === "11-A" ||
        cls.name.trim() === "11 A" ||
        cls.name.trim() === "11A"
      );
    })();

    if (is11A) {
      return rawClassCourses.filter(cc => {
        if (!cc || !cc.courseName) return true;
        const lowerName = cc.courseName.toLowerCase();
        return (
          !lowerName.includes("seçmeli ingilizce") &&
          !lowerName.includes("s. ingilizce")
        );
      });
    }
    return rawClassCourses;
  }, [rawClassCourses, editingClassId, classrooms]);

  const setClassCourses = (
    val: any[] | ((prev: any[]) => any[])
  ) => {
    rawSetClassCourses(prev => {
      const next = typeof val === "function" ? val(prev) : val;
      const is11A = editingClassId && (() => {
        const cls = classrooms.find(c => c && c.id === editingClassId);
        return cls && cls.name && (
          cls.name.trim() === "11-A" ||
          cls.name.trim() === "11 A" ||
          cls.name.trim() === "11A"
        );
      })();

      if (is11A) {
        return next.filter(cc => {
          if (!cc || !cc.courseName) return true;
          const lowerName = cc.courseName.toLowerCase();
          return (
            !lowerName.includes("seçmeli ingilizce") &&
            !lowerName.includes("s. ingilizce")
          );
        });
      }
      return next;
    });
  };

  const totalClassHours = classCourses.reduce((sum, cc) => sum + (cc.weeklyHours || 0), 0);

  const groupHours = (classForm.groups || []).reduce((acc, g) => {
    const hours = classCourses.reduce((sum, cc) => {
      const isCompulsory = !cc.type || cc.type === "Zorunlu Ders" || cc.type === "compulsory";
      
      if (isCompulsory) {
        return sum + (cc.weeklyHours || 0);
      }

      if (cc.groupName && cc.groupName.trim() !== "") {
        const belongsToGroup = cc.groupName.split(",").map((s) => s.trim().toUpperCase()).includes(g.toUpperCase());
        if (belongsToGroup) {
          return sum + (cc.weeklyHours || 0);
        }
      }
      
      return sum;
    }, 0);
    acc[g] = hours;
    return acc;
  }, {} as Record<string, number>);

  // Automatically save classCourses changes to database (local storage)
  useEffect(() => {
    if (editingClassId && classCoursesClassId === editingClassId && classCourses) {
      const currentClassroom = classrooms.find(c => c && c.id === editingClassId);
      const actualLevel = currentClassroom?.level || classForm.level || "9. Sınıf";
      const actualName = currentClassroom?.name || classForm.name || "Sınıf";

      const assignedCoursesFormatted = classCourses
        .filter((cc) => cc && cc.courseName && typeof cc.courseName === "string" && cc.courseName.trim() !== "")
        .map((cc) => {
          const assignedTeacherObj = teachers.find((t) => t && t.id === cc.teacherId);
          const cleanCourseName = (cc.courseName || "").trim().replace(/\s*\([^)]+\)$/, "");
          const finalCourseName = (cc.groupName && typeof cc.groupName === "string" && cc.groupName.trim())
            ? `${cleanCourseName} (${cc.groupName.trim()})`
            : cleanCourseName;
          
          return {
            courseName: finalCourseName,
            teacherId: cc.teacherId || "",
            teacherName: cc.teacherName && cc.teacherName !== "Belirtilmedi"
              ? cc.teacherName
              : (assignedTeacherObj ? assignedTeacherObj.name : "Belirtilmedi"),
            teacherId2: cc.teacherId2 || undefined,
            teacherName2: cc.teacherName2 || undefined,
            weeklyHours: Number(cc.weeklyHours) || 2,
            groupName: cc.groupName || undefined,
            splitGroupId: cc.splitGroupId || undefined,
            studentIds: Array.isArray(cc.studentIds) ? cc.studentIds : [],
            type: (cc as any).type || undefined,
          };
        });

      const compulsoryList = COMPULSORY_COURSES[actualLevel as keyof typeof COMPULSORY_COURSES] || [];
      const compCourses = assignedCoursesFormatted.filter(ac => 
        compulsoryList.some(c => isSameCourseName(c.name, ac.courseName))
      );
      const electCourses = assignedCoursesFormatted.filter(ac => 
        !compulsoryList.some(c => isSameCourseName(c.name, ac.courseName))
      );

      compCourses.sort((a, b) => {
        const idxA = compulsoryList.findIndex(c => isSameCourseName(c.name, a.courseName));
        const idxB = compulsoryList.findIndex(c => isSameCourseName(c.name, b.courseName));
        return idxA - idxB;
      });

      electCourses.sort((a, b) => {
        const nameA = a.courseName.toLocaleUpperCase("tr-TR");
        const nameB = b.courseName.toLocaleUpperCase("tr-TR");
        if (nameA !== nameB) return nameA.localeCompare(nameB, "tr");
        
        const grpA = (a.groupName || "").toLocaleUpperCase("tr-TR");
        const grpB = (b.groupName || "").toLocaleUpperCase("tr-TR");
        if (grpA !== grpB) return grpA.localeCompare(grpB, "tr");
        
        const sgA = a.splitGroupId || "";
        const sgB = b.splitGroupId || "";
        return sgA.localeCompare(sgB);
      });

      const sortedAssignedCourses = [...compCourses, ...electCourses];

      // Helper to normalize assigned courses for accurate comparison (ignoring null vs undefined difference)
      const normalizeForCompare = (list: any[]) => {
        if (!list) return "[]";
        return JSON.stringify(list.map(cc => {
          if (!cc) return null;
          return {
            courseName: cc.courseName || "",
            teacherId: cc.teacherId || "",
            teacherName: cc.teacherName || "Belirtilmedi",
            teacherId2: cc.teacherId2 || null,
            teacherName2: cc.teacherName2 || null,
            weeklyHours: Number(cc.weeklyHours) || 2,
            groupName: cc.groupName || null,
            splitGroupId: cc.splitGroupId || null,
            studentIds: Array.isArray(cc.studentIds) ? cc.studentIds : [],
            type: cc.type || null,
          };
        }));
      };

      const existingNormalized = normalizeForCompare(currentClassroom?.assignedCourses || []);
      const newNormalized = normalizeForCompare(sortedAssignedCourses);

      if (existingNormalized !== newNormalized) {
        setClassrooms(prev => {
          const currentClass = prev.find(c => c.id === editingClassId);
          if (!currentClass) return prev;
          return prev.map(c => 
            c.id === editingClassId 
              ? { ...c, assignedCourses: sortedAssignedCourses } 
              : c
          );
        });

        // Synchronize global courses
        setCourses(prev => {
          const className = actualName;
          const withoutOld = prev.filter(c => c && c.classroom !== className);
          const generatedCourses = sortedAssignedCourses.map((cc, index) => {
            const safeName = cc.courseName || "Adsız Ders";
            const safeCode = String(safeName)
              .substring(0, 3)
              .toUpperCase()
              .replace(/[^A-Za-z0-9]/g, "DRS");

            return {
              id: `CRS-${Math.floor(100 + Math.random() * 899) + index + Date.now()}-${className.replace(/\s+/g, '')}`,
              name: safeName,
              code: `${safeCode}-${className.replace(/\s+/g, '')}-${index}`,
              classroom: className,
              teacherId: cc.teacherId || "",
              teacherName: cc.teacherName || "Belirtilmedi",
              teacherId2: cc.teacherId2,
              teacherName2: cc.teacherName2,
              schedule: cc.weeklyHours ? `Haftalık ${cc.weeklyHours} Saat` : "Belirtilmedi",
              studentCount: 24,
              groupName: cc.groupName,
              splitGroupId: cc.splitGroupId
            };
          });
          return [...withoutOld, ...generatedCourses];
        });
      }
    }
  }, [classCourses, editingClassId, classCoursesClassId, classForm.level, classForm.name, classrooms, teachers]);

  const [addElectiveModalOpen, setAddElectiveModalOpen] = useState(false);
  const [addElectiveForm, setAddElectiveForm] = useState<{
    courseName: string;
    hours: number;
    mode: 'all' | 'group' | 'common' | 'split' | 'two_teachers' | 'merge' | '';
    teacherId: string;
    teacher1Id: string;
    teacher2Id: string;
    groupName: string;
    commonCourseName: string;
    commonCourseTeacherId: string;
    splitCourseName1: string;
    splitTeacherId1: string;
    splitCourseName2: string;
    splitTeacherId2: string;
  }>({
    courseName: '',
    hours: 2,
    mode: '',
    teacherId: '',
    teacher1Id: '',
    teacher2Id: '',
    groupName: 'SAY',
    commonCourseName: '',
    commonCourseTeacherId: '',
    splitCourseName1: '',
    splitTeacherId1: '',
    splitCourseName2: '',
    splitTeacherId2: ''
  });

  // Student association for elective courses
  const [isStudentSelectModalOpen, setIsStudentSelectModalOpen] = useState(false);
  const [activeCourseIndexForStudents, setActiveCourseIndexForStudents] = useState<number | null>(null);
  const [studentSearchTerm, setStudentSearchTerm] = useState("");

  const toggleStudentSelected = (studentId: string) => {
    if (activeCourseIndexForStudents === null) return;
    const updated = [...classCourses];
    if (!updated[activeCourseIndexForStudents]) return;
    const currentList = updated[activeCourseIndexForStudents].studentIds || [];
    let newList;
    if (currentList.includes(studentId)) {
      newList = currentList.filter(id => id !== studentId);
    } else {
      newList = [...currentList, studentId];
    }
    updated[activeCourseIndexForStudents] = {
      ...updated[activeCourseIndexForStudents],
      studentIds: newList
    };
    setClassCourses(updated);
  };

  const selectAllStudents = (classStudents: Student[]) => {
    if (activeCourseIndexForStudents === null) return;
    const updated = [...classCourses];
    if (!updated[activeCourseIndexForStudents]) return;
    updated[activeCourseIndexForStudents] = {
      ...updated[activeCourseIndexForStudents],
      studentIds: classStudents.map(s => s.id)
    };
    setClassCourses(updated);
  };

  const deselectAllStudents = () => {
    if (activeCourseIndexForStudents === null) return;
    const updated = [...classCourses];
    if (!updated[activeCourseIndexForStudents]) return;
    updated[activeCourseIndexForStudents] = {
      ...updated[activeCourseIndexForStudents],
      studentIds: []
    };
    setClassCourses(updated);
  };

  // Course Form states
  const [courseForm, setCourseForm] = useState({
    name: "",
    code: "",
    classroom: "",
    teacherId: "",
    schedule: "Pazartesi 09:00 - 11:20",
    studentCount: "25",
  });

  // Split Class Form State
  const [splitForm, setSplitForm] = useState({
    classroomName: "",
    weeklyHours: 2,
    group1Name: "1. Grup",
    group1ElectiveId: "",
    group1TeacherId: "",
    group2Name: "2. Grup",
    group2ElectiveId: "",
    group2TeacherId: "",
  });



  // Filter lists
  const filteredClassrooms = classrooms.filter((c) => {
    if (!c) return false;
    const advisor =
      teachers.find((t) => t && t.id === c.advisorTeacherId)?.name || "";
    const vicePrincipal = c.vicePrincipal || "";
    const nameLower = (c.name || "").toLowerCase();
    const levelLower = (c.level || "").toLowerCase();
    const searchLower = (searchTerm || "").toLowerCase();
    return (
      nameLower.includes(searchLower) ||
      levelLower.includes(searchLower) ||
      advisor.toLowerCase().includes(searchLower) ||
      vicePrincipal.toLowerCase().includes(searchLower)
    );
  });

  const sortedFilteredClassrooms = [...filteredClassrooms].sort((a, b) => {
    const getGradeLevel = (lvl: string | undefined | null) => {
      if (!lvl) return 99;
      const match = lvl.match(/(\d+)/);
      return match ? parseInt(match[1], 10) : 99;
    };
    const levelA = getGradeLevel(a.level);
    const levelB = getGradeLevel(b.level);
    if (levelA !== levelB) return levelA - levelB;
    const nameA = a.name || "";
    const nameB = b.name || "";
    return nameA.localeCompare(nameB, "tr", { numeric: true, sensitivity: "base" });
  });

  const calculateTotalHours = (courses: any) => {
    if (!courses || !Array.isArray(courses)) return 0;
    
    let total = 0;
    const splitGroups = new Set<string>();
    
    for (const c of courses) {
      if (!c || typeof c !== 'object') continue;
      
      const hours = Number(c.weeklyHours) || 0;
      
      if (c.splitGroupId) {
        if (!splitGroups.has(c.splitGroupId)) {
          total += hours;
          splitGroups.add(c.splitGroupId);
        }
      } else {
        total += hours;
      }
    }
    return total;
  };

  const getLevelColorVars = (level: string | undefined | null) => {
    if (!level)
      return {
        bg: "bg-indigo-50",
        text: "text-indigo-600",
        fill: "bg-indigo-500",
      };
    if (level.includes("9."))
      return {
        bg: "bg-emerald-50",
        text: "text-emerald-600",
        fill: "bg-emerald-500",
      };
    if (level.includes("10."))
      return { bg: "bg-cyan-50", text: "text-cyan-600", fill: "bg-cyan-500" };
    if (level.includes("11."))
      return {
        bg: "bg-amber-50",
        text: "text-amber-600",
        fill: "bg-amber-500",
      };
    if (level.includes("12."))
      return {
        bg: "bg-purple-50",
        text: "text-purple-600",
        fill: "bg-purple-500",
      };
    return {
      bg: "bg-indigo-50",
      text: "text-indigo-600",
      fill: "bg-indigo-500",
    };
  };

  const filteredCourses = courses.filter((course) => {
    if (!course) return false;
    const term = (searchTerm || "").toLowerCase();
    return (
      (course.name || "").toLowerCase().includes(term) ||
      (course.code || "").toLowerCase().includes(term) ||
      (course.teacherName || "").toLowerCase().includes(term) ||
      (course.classroom || "").toLowerCase().includes(term)
    );
  });

  // --- ACTIONS FOR CLASSES ---
  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    setClassError("");

    if (!classForm.name.trim()) {
      setClassError("Sınıf adı girmek zorunludur.");
      return;
    }

    let trimmedName = classForm.name.toUpperCase().trim();
    // Format to ensure hyphen (e.g., "12 - A")
    trimmedName = trimmedName.replace(/^-\s*/, "").replace(/(\d+)\s*-?\s*([A-Za-z]+)/g, "$1 - $2").replace(/\s*-\s*/g, " - ");

    // Format manually assigned courses from dynamic lines
    const assignedCoursesFormatted = (classCourses || [])
      .filter((cc) => cc && cc.courseName && typeof cc.courseName === "string" && cc.courseName.trim() !== "")
      .map((cc) => {
        const assignedTeacherObj = teachers.find((t) => t && t.id === cc.teacherId);
        const cleanCourseName = (cc.courseName || "").trim().replace(/\s*\([^)]+\)$/, "");
        const finalCourseName = (cc.groupName && typeof cc.groupName === "string" && cc.groupName.trim())
          ? `${cleanCourseName} (${cc.groupName.trim()})`
          : cleanCourseName;
        
        return {
          courseName: finalCourseName,
          teacherId: cc.teacherId || "",
          teacherName: cc.teacherName && cc.teacherName !== "Belirtilmedi"
            ? cc.teacherName
            : (assignedTeacherObj ? assignedTeacherObj.name : "Belirtilmedi"),
          teacherId2: cc.teacherId2 || undefined,
          teacherName2: cc.teacherName2 || undefined,
          weeklyHours: Number(cc.weeklyHours) || 2,
          groupName: cc.groupName || undefined,
          splitGroupId: cc.splitGroupId || undefined,
          studentIds: Array.isArray(cc.studentIds) ? cc.studentIds : [],
          type: (cc as any).type || undefined,
        };
      });

    // Sort electives and compulsory courses deterministically in the same format/order
    const compulsoryList = COMPULSORY_COURSES[classForm.level as keyof typeof COMPULSORY_COURSES] || [];
    const compCourses = assignedCoursesFormatted.filter(ac => 
      compulsoryList.some(c => isSameCourseName(c.name, ac.courseName))
    );
    const electCourses = assignedCoursesFormatted.filter(ac => 
      !compulsoryList.some(c => isSameCourseName(c.name, ac.courseName))
    );

    compCourses.sort((a, b) => {
      const idxA = compulsoryList.findIndex(c => isSameCourseName(c.name, a.courseName));
      const idxB = compulsoryList.findIndex(c => isSameCourseName(c.name, b.courseName));
      return idxA - idxB;
    });

    electCourses.sort((a, b) => {
      const nameA = a.courseName.toLocaleUpperCase("tr-TR");
      const nameB = b.courseName.toLocaleUpperCase("tr-TR");
      if (nameA !== nameB) return nameA.localeCompare(nameB, "tr");
      
      const grpA = (a.groupName || "").toLocaleUpperCase("tr-TR");
      const grpB = (b.groupName || "").toLocaleUpperCase("tr-TR");
      if (grpA !== grpB) return grpA.localeCompare(grpB, "tr");
      
      const sgA = a.splitGroupId || "";
      const sgB = b.splitGroupId || "";
      return sgA.localeCompare(sgB);
    });

    const sortedAssignedCourses = [...compCourses, ...electCourses];

    console.log("Saving class:", trimmedName, "with assignedCourses:", sortedAssignedCourses);

    if (editingClassId) {
      const isDuplicate = classrooms.some(
        (c) => c && c.name === trimmedName && c.id !== editingClassId,
      );
      if (isDuplicate) {
        setClassError(`'${trimmedName}' adında bir sınıf zaten kayıtlı.`);
        return;
      }

      const totalHours = calculateTotalHours(sortedAssignedCourses);
      if (totalHours > 80) {
        setClassError(
          `Sınıfa en fazla 80 saat ders eklenebilir. Şu anki toplam: ${totalHours} Saat`,
        );
        return;
      }

      const advisor = teachers.find((t) => t && t.id === classForm.advisorTeacherId);
      const counselor = teachers.find((t) => t && t.id === classForm.counselorTeacherId);
      const oldClass = classrooms.find((c) => c && c.id === editingClassId);
      const oldClassName = oldClass ? oldClass.name : trimmedName;

      // Ensure courses globally reflect the edits (teachers, hours, overrides)
      try {
        setCourses((prev) => {
          if (!prev || !Array.isArray(prev)) return [];
          const withoutOld = prev.filter((c) => c && c.classroom !== oldClassName);
          
          let generatedCourses: Course[] = [];
          try {
            generatedCourses = (sortedAssignedCourses || []).map(
              (cc, index) => {
                const safeName = cc.courseName || "Adsız Ders";
                const safeCode = String(safeName)
                  .substring(0, 3)
                  .toUpperCase()
                  .replace(/[^A-Za-z0-9]/g, "DRS");

                return {
                  id: `CRS-${Math.floor(100 + Math.random() * 899) + index + Date.now()}-${trimmedName.replace(/\s+/g, '')}`,
                  name: safeName,
                  code: `${safeCode}-${trimmedName.replace(/\s+/g, '')}-${index}`,
                  classroom: trimmedName,
                  teacherId: cc.teacherId || "",
                  teacherName: cc.teacherName || "Belirtilmedi",
                  teacherId2: cc.teacherId2,
                  teacherName2: cc.teacherName2,
                  schedule: cc.weeklyHours
                    ? `Haftalık ${cc.weeklyHours} Saat`
                    : "Belirtilmedi",
                  studentCount: 24,
                  groupName: cc.groupName,
                  splitGroupId: cc.splitGroupId
                };
              },
            );
          } catch (e) {
            console.error("Critical error generating courses during class update:", e);
          }
          
          return [...withoutOld, ...generatedCourses];
        });

        setClassrooms((prev) => {
          if (!prev || !Array.isArray(prev)) return [];
          return prev.map((c) =>
            c && c.id === editingClassId
              ? {
                  ...c,
                  name: trimmedName,
                  level: classForm.level || "9. Sınıf",
                  groups: classForm.groups,
                  group1Name: classForm.group1Name || undefined,
                  group2Name: classForm.group2Name || undefined,
                  advisorTeacherId: advisor?.id,
                  advisorTeacherName: advisor?.name,
                  counselorTeacherId: counselor?.id,
                  counselorTeacherName: counselor?.name,
                  vicePrincipal: (classForm.vicePrincipal || "").trim(),
                  assignedCourses: sortedAssignedCourses || [],
                }
              : c,
          );
        });
      } catch (err) {
        console.error("Error updating classrooms/courses:", err);
        setClassError("Sınıf güncellenirken bir hata oluştu: " + (err instanceof Error ? err.message : String(err)));
        return;
      }

      triggerNotification(`'${trimmedName}' sınıf bilgileri güncellendi.`);
      setIsClassroomModalOpen(false);
      return;
    }

    const isDuplicate = classrooms.some((c) => c && c.name === trimmedName);
    if (isDuplicate) {
      setClassError(`'${trimmedName}' adında bir sınıf zaten kayıtlı.`);
      return;
    }

    const advisor = teachers.find((t) => t && t.id === classForm.advisorTeacherId);
    const counselor = teachers.find((t) => t && t.id === classForm.counselorTeacherId);

    const totalHours = calculateTotalHours(sortedAssignedCourses);
    if (totalHours > 80) {
      setClassError(
        `Sınıfa en fazla 80 saat ders eklenebilir. Şu anki toplam: ${totalHours} Saat`,
      );
      return;
    }

    const newClass: Classroom = {
      id: `CLS-${Math.floor(1000 + Math.random() * 9000)}`,
      name: trimmedName,
      level: classForm.level || "9. Sınıf",
      groups: classForm.groups,
      group1Name: classForm.group1Name || undefined,
      group2Name: classForm.group2Name || undefined,
      advisorTeacherId: advisor?.id,
      advisorTeacherName: advisor?.name,
      counselorTeacherId: counselor?.id,
      counselorTeacherName: counselor?.name,
      vicePrincipal: (classForm.vicePrincipal || "").trim(),
      assignedCourses: sortedAssignedCourses || [],
    };

    // Save Classroom state
    setClassrooms((prev) => [...(prev || []), newClass]);

    // Generate actual Course objects inside global Course list for scheduling
    if (sortedAssignedCourses.length > 0) {
      const generatedCourses: Course[] = sortedAssignedCourses.map(
        (cc, index) => {
          const safeName = cc.courseName || "Adsız Ders";
          const safeCode = String(safeName)
            .substring(0, 3)
            .toUpperCase()
            .replace(/[^A-Za-z0-9]/g, "DRS");
          return {
            id: `CRS-${Math.floor(100 + Math.random() * 899) + index + Date.now()}-${trimmedName.replace(/\s+/g, '')}`,
            name: safeName,
            code: `${safeCode}-${trimmedName.replace(/\s+/g, '')}-${index}`,
            classroom: trimmedName,
            teacherId: cc.teacherId || "",
            teacherName: cc.teacherName || "Belirtilmedi",
            schedule: cc.weeklyHours
              ? `Haftalık ${cc.weeklyHours} Saat`
              : "Belirtilmedi",
            studentCount: 24,
            groupName: cc.groupName,
            splitGroupId: cc.splitGroupId
          };
        },
      );
      setCourses((prev) => [...(prev || []), ...generatedCourses]);
    }

    setEditingClassId(newClass.id);
    setClassCoursesClassId(newClass.id);
    triggerNotification(
      "Yeni sınıf kuruldu ve ders çizelgesi dersleri otomatik olarak tanımlandı!",
    );
    setIsClassroomModalOpen(false);
  };

  const handleCreateCustomElective = () => {
    if (!createElectiveName.trim()) return;
    
    const newId = `custom-el-${Date.now()}`;
    const newCourse = {
      id: newId,
      name: createElectiveName.toUpperCase(),
      category: "ÖZEL",
      hoursMap: {
        [createElectiveGrade]: [1, 2, 3, 4, 5, 6, 7, 8], // Default wide range for custom ones
        "9. Sınıf": [1, 2, 3, 4],
        "10. Sınıf": [1, 2, 3, 4],
        "11. Sınıf": [1, 2, 3, 4],
        "12. Sınıf": [1, 2, 3, 4],
      },
      isCustom: true
    };
    
    setCustomElectives(prev => [...prev, newCourse]);
    setCreateElectiveName("");
    triggerNotification(`'${createElectiveName}' seçmeli dersi oluşturuldu.`);
  };

  const [notification, setNotification] = useState("");
  const triggerNotification = (message: string) => {
    setNotification(message);
    setTimeout(() => {
      setNotification("");
    }, 4500);
  };

  const openElectiveModal = (
    course: (typeof ELECTIVE_COURSES_POOL)[0],
    grade: string,
    defaultHours: number,
    hourOptions: number[],
  ) => {
    if (!course) return;
    const selections: Record<string, "all" | "group1" | "group2" | "none"> = {};
    const classesInGrade = (classrooms || []).filter((c) => c && c.level === grade);

    const anyAssigned = classesInGrade.some((c) => {
      if (!c) return false;
      return (c.assignedCourses || []).some(
        (ac) => ac && isSameCourseName(ac.courseName, course.name),
      );
    });

    classesInGrade.forEach((c) => {
      if (!c) return;
      const assigned = (c.assignedCourses || []).find(
        (ac) => ac && isSameCourseName(ac.courseName, course.name),
      );
      if (assigned) {
        if (assigned.groupName) {
          if (assigned.groupName === c.group1Name) selections[c.id] = "group1";
          else if (assigned.groupName === c.group2Name)
            selections[c.id] = "group2";
          else selections[c.id] = "all";
        } else {
          selections[c.id] = "all";
        }
      } else {
        selections[c.id] = "none";
      }
    });

    setElectiveClassSelections(selections);
    setElectiveModalState({
      isOpen: true,
      course,
      grade: grade || "",
      hours: defaultHours || (hourOptions && hourOptions[0]) || 2,
      hourOptions: hourOptions || [2],
    });
  };

  const saveElectiveSelection = () => {
    try {
      if (!electiveModalState || !electiveModalState.course) return;

      const { course, grade, hours } = electiveModalState;
      if (!course || !course.name) return;

      const key = `${course.id}_${grade}`;

      const isAnySelected = Object.values(electiveClassSelections || {}).some(
        (val) => val !== "none",
      );

      // Always keep it in selectedElectives when saved
      setSelectedElectives((prev) => {
        const newSelect = { ...(prev || {}) };
        newSelect[key] = hours;
        return newSelect;
      });

      let newlyAssignedToClass = 0;
      const newCoursesToCreate: Course[] = [];
      const removedClassroomNames: string[] = [];

      const updatedClassrooms = (classrooms || [])
        .filter(Boolean)
        .map((c) => {
          if (c.level !== grade) return c;

          const selection = (electiveClassSelections || {})[c.id] || "none";
          const existingAssigned = Array.isArray(c.assignedCourses) ? c.assignedCourses.filter(Boolean) : [];
          const hasCourse = existingAssigned.some(
            (ac) => ac && isSameCourseName(ac.courseName, course.name),
          );

          if (selection === "none") {
            if (hasCourse) {
              removedClassroomNames.push(c.name || "");
            }
            return {
              ...c,
              assignedCourses: existingAssigned.filter(
                (ac) => ac && !isSameCourseName(ac.courseName, course.name),
              ),
            };
          }

          let groupName: string | undefined;
          if (selection === "group1") groupName = c.group1Name;
          if (selection === "group2") groupName = c.group2Name;

          if (hasCourse) {
            return {
              ...c,
              assignedCourses: existingAssigned.map((ac) =>
                ac && isSameCourseName(ac.courseName, course.name)
                  ? { ...ac, weeklyHours: hours, groupName }
                  : ac,
              ),
            };
          } else {
            newlyAssignedToClass++;
            const matchedTeacher = findMatchingTeacher(course.name, teachers || []);
            const courseNameStr = course.name || "";
            const safeCode = courseNameStr
              .substring(0, 3)
              .toUpperCase()
              .replace(/[^A-Za-z0-9]/g, "DRS");
            newCoursesToCreate.push({
              id: `CRS-${Math.floor(100 + Math.random() * 899) + newlyAssignedToClass + Date.now()}`,
              name: courseNameStr,
              code: `${safeCode}-${c.name || ""}`,
              classroom: c.name || "",
              teacherId: matchedTeacher?.id || "",
              teacherName: matchedTeacher?.name || "Belirtilmedi",
              schedule: `Haftalık ${hours} Saat`,
              studentCount: 24,
            });

            return {
              ...c,
              assignedCourses: [
                ...existingAssigned,
                {
                  courseName: courseNameStr,
                  teacherId: matchedTeacher?.id || "",
                  teacherName: matchedTeacher?.name || "Belirtilmedi",
                  weeklyHours: hours,
                  groupName,
                },
              ],
            };
          }
        });

      setClassrooms(updatedClassrooms as Classroom[]);
      
      // Synchronize global courses list
      setCourses((prev) => {
        const prevList = prev || [];
        const filtered = prevList.filter(
          (crs) =>
            !(
              crs &&
              isSameCourseName(crs.name, course.name) &&
              crs.classroom &&
              removedClassroomNames.includes(crs.classroom)
            ),
        ).filter(Boolean);
        return [...filtered, ...newCoursesToCreate] as Course[];
      });

      triggerNotification(
        isAnySelected
          ? `${course.name} dersi seçili sınıflara atandı.`
          : `${course.name} dersinin şube atamaları güncellendi (hiçbir şubeye atanmadı).`,
      );

      setElectiveModalState({
        isOpen: false,
        course: null,
        grade: "",
        hours: 0,
        hourOptions: [],
      });
    } catch (error: any) {
      console.error("Save elective selection error:", error);
      triggerNotification(`Hata: ${error?.message || "Ders kaydedilirken bir hata oluştu"}`);
    }
  };

  const handleAutoLoadCompulsoryStructure = () => {
    const defaultClasses = [
      { name: "9-A", level: "9. Sınıf", vicePrincipal: "Müdür Yard. Ahmet Ak" },
      {
        name: "10-A",
        level: "10. Sınıf",
        vicePrincipal: "Müdür Yard. Can Demir",
      },
      {
        name: "11-A",
        level: "11. Sınıf",
        vicePrincipal: "Müdür Yard. Elif Yurt",
      },
      {
        name: "12-A",
        level: "12. Sınıf",
        vicePrincipal: "Müdür Yard. Seda Şen",
      },
    ];

    const newClassrooms: Classroom[] = [];
    const newCourses: Course[] = [];

    defaultClasses.forEach((defClass) => {
      // Skip if already exists
      if (classrooms.some((c) => c.name === defClass.name)) {
        return;
      }

      const levelKey = defClass.level as keyof typeof COMPULSORY_COURSES;
      const compulsoryForLevel = COMPULSORY_COURSES[levelKey] || [];

      const assignedCourses = compulsoryForLevel.map((cc) => {
        const matchedTeacher = findMatchingTeacher(cc.name, teachers);
        return {
          courseName: cc.name,
          teacherId: matchedTeacher.id,
          teacherName: matchedTeacher.name,
          weeklyHours: cc.hours,
        };
      });

      const newCls: Classroom = {
        id: `CLS-${Math.floor(1000 + Math.random() * 9000)}`,
        name: defClass.name,
        level: defClass.level,
        vicePrincipal: defClass.vicePrincipal,
        assignedCourses,
      };

      newClassrooms.push(newCls);

      assignedCourses.forEach((cc, index) => {
        const safeCode = cc.courseName
          .substring(0, 3)
          .toUpperCase()
          .replace(/[^A-Za-z0-9]/g, "DRS");
        newCourses.push({
          id: `CRS-${Math.floor(100 + Math.random() * 899) + index + Date.now()}`,
          name: cc.courseName,
          code: `${safeCode}-${defClass.name}`,
          classroom: defClass.name,
          teacherId: cc.teacherId,
          teacherName: cc.teacherName,
          schedule: `Haftalık ${cc.weeklyHours} Saat`,
          studentCount: 24,
        });
      });
    });

    if (newClassrooms.length === 0) {
      triggerNotification(
        "Sınıflar (9-A, 10-A, 11-A, 12-A) zaten mevcut olduğu için işlem yapılmadı.",
      );
      return;
    }

    setClassrooms((prev) => [...prev, ...newClassrooms]);
    setCourses((prev) => [...prev, ...newCourses]);
    triggerNotification(
      "Tüm ortak zorunlu dersler ve sınıflar haftalık çizelgeye göre yüklendi!",
    );
  };


  // Editor state for selected class
  const handleUpdateClassCourseTeacher = (
    idx: number,
    newTeacherId: string,
  ) => {
    const updatedLocal = [...classCourses];
    updatedLocal[idx].teacherId = newTeacherId;
    const teacher = teachers.find(t => t.id === newTeacherId);
    updatedLocal[idx].teacherName = teacher ? teacher.name : "";
    setClassCourses(updatedLocal);
  };

  const handleRemoveClassCourse = (idx: number, courseName: string) => {
    setDeleteConfirm({
      isOpen: true,
      type: "class-course",
      id: idx.toString(),
      name: courseName,
    });
  };

  const handleDeleteClass = (id: string, name: string) => {
    setDeleteConfirm({ isOpen: true, type: "class", id, name });
  };

  // --- ACTIONS FOR COURSES ---
  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    setCourseError("");

    if (
      !courseForm.name.trim() ||
      !courseForm.code.trim() ||
      !courseForm.schedule.trim()
    ) {
      setCourseError(
        "Ders adı, benzersiz ders kodu ve zaman planlaması zorunludur.",
      );
      return;
    }

    const assignedTeacher = teachers.find((t) => t && t.id === courseForm.teacherId);
    if (!assignedTeacher) {
      setCourseError("Sorumlu bir öğretmen atanmış olmalıdır.");
      return;
    }

    const studentCountNum = parseInt(courseForm.studentCount);
    if (isNaN(studentCountNum) || studentCountNum < 0) {
      setCourseError("Öğrenci kapasitesi geçerli bir sayı olmalıdır.");
      return;
    }

    // Determine classroom name
    let selectedClassroom = courseForm.classroom.trim();
    if (!selectedClassroom) {
      if (classrooms.length > 0) {
        selectedClassroom = classrooms[0].name;
      } else {
        selectedClassroom = "Belirtilmedi";
      }
    }

    const newCourse: Course = {
      id: `CRS-${Math.floor(100 + Math.random() * 900)}`,
      name: courseForm.name.trim(),
      code: courseForm.code.toUpperCase().trim(),
      classroom: selectedClassroom,
      teacherId: assignedTeacher.id,
      teacherName: assignedTeacher.name,
      schedule: courseForm.schedule.trim(),
      studentCount: studentCountNum,
    };

    setCourses((prev) => [...prev, newCourse]);
    setIsCourseModalOpen(false);
  };

  const handleDeleteCourse = (id: string, name: string) => {
    setDeleteConfirm({ isOpen: true, type: "course", id, name });
  };

  const confirmDelete = () => {
    if (!deleteConfirm) return;

    if (deleteConfirm.type === "class") {
      setClassrooms((prev) => prev.filter((c) => c.id !== deleteConfirm.id));
    } else if (deleteConfirm.type === "course") {
      setCourses((prev) => prev.filter((c) => c.id !== deleteConfirm.id));
    } else if (deleteConfirm.type === "class-course") {
      const idx = parseInt(deleteConfirm.id, 10);
      const updatedLocal = [...classCourses];
      updatedLocal.splice(idx, 1);
      setClassCourses(updatedLocal);
    } else if (deleteConfirm.type === "elective-pool") {
      const key = deleteConfirm.id;
      const [courseId, grade] = key.split('_');
      
      setSelectedElectives(prev => {
        const copy = {...prev};
        delete copy[key];
        return copy;
      });
      
      const affectedClassrooms = classrooms.filter(c => c.level === grade).map(c => c.name);

      setClassrooms(prev => prev.map(c => {
        if(c.level === grade) {
          return {
            ...c,
            assignedCourses: (c.assignedCourses || []).filter(ac => ac && ac.courseName !== deleteConfirm.name)
          }
        }
        return c;
      }));

      setCourses(prev => prev.filter(c => !(c.name === deleteConfirm.name && affectedClassrooms.includes(c.classroom || ""))));
    } else if (deleteConfirm.type === "custom-course") {
      const courseId = deleteConfirm.id;
      const courseToDelete = customCreatedCourses.find(c => c.id === courseId);
      if (courseToDelete) {
        setCustomCreatedCourses(prev => prev.filter(c => c.id !== courseId));

        setClassrooms(prev => prev.map(cls => {
          if (cls.level === courseToDelete.gradeLevel && cls.assignedCourses) {
            return {
              ...cls,
              assignedCourses: cls.assignedCourses.filter(c => {
                const cleanCName = (c.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
                const cleanDelName = (courseToDelete.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
                return cleanCName !== cleanDelName;
              })
            };
          }
          return cls;
        }));

        setClassCourses(prev => {
          const activeCls = classrooms.find(c => c.id === editingClassId);
          if (activeCls && activeCls.level === courseToDelete.gradeLevel) {
            return prev.filter(c => {
              const cleanCName = (c.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
              const cleanDelName = (courseToDelete.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
              return cleanCName !== cleanDelName;
            });
          }
          return prev;
        });

        setCourses(prev => prev.filter(c => {
          const cleanCName = (c.name || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
          const cleanDelName = (courseToDelete.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
          if (cleanCName === cleanDelName) {
            const targetCls = classrooms.find(cls => cls.name === c.classroom);
            if (targetCls && targetCls.level === courseToDelete.gradeLevel) {
              return false;
            }
          }
          return true;
        }));
      }
    } else if (deleteConfirm.type === "custom-course-bulk") {
      const coursesToDelete = customCreatedCourses.filter(c => selectedCustomCourseIds.includes(c.id));
      const namesByGrade = new Map<string, Set<string>>();
      coursesToDelete.forEach(c => {
        const cleanName = c.courseName.trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
        if (!namesByGrade.has(c.gradeLevel)) {
          namesByGrade.set(c.gradeLevel, new Set());
        }
        namesByGrade.get(c.gradeLevel)!.add(cleanName);
      });

      setCustomCreatedCourses(prev => prev.filter(c => !selectedCustomCourseIds.includes(c.id)));

      setClassrooms(prev => prev.map(cls => {
        if (cls.assignedCourses && namesByGrade.has(cls.level)) {
          const namesForThisGrade = namesByGrade.get(cls.level)!;
          return {
            ...cls,
            assignedCourses: cls.assignedCourses.filter(c => {
              const cleanCName = (c.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
              return !namesForThisGrade.has(cleanCName);
            })
          };
        }
        return cls;
      }));

      setClassCourses(prev => {
        const activeCls = classrooms.find(c => c.id === editingClassId);
        if (activeCls && namesByGrade.has(activeCls.level)) {
          const namesForThisGrade = namesByGrade.get(activeCls.level)!;
          return prev.filter(c => {
            const cleanCName = (c.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
            return !namesForThisGrade.has(cleanCName);
          });
        }
        return prev;
      });

      setCourses(prev => prev.filter(c => {
        const cleanCName = (c.name || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
        const targetCls = classrooms.find(cls => cls.name === c.classroom);
        if (targetCls && namesByGrade.has(targetCls.level)) {
          const namesForThisGrade = namesByGrade.get(targetCls.level)!;
          return !namesForThisGrade.has(cleanCName);
        }
        return true;
      }));

      setSelectedCustomCourseIds([]);
      triggerNotification(`${selectedCustomCourseIds.length} ders başarıyla silindi.`);
    } else if (deleteConfirm.type === "custom-course-class") {
      const courseId = deleteConfirm.id;
      const classroomId = deleteConfirm.extraId;
      const course = customCreatedCourses.find(c => c.id === courseId);
      
      if (course && classroomId) {
        const classroomNameMatch = deleteConfirm.name.match(/\((.*?)\)/);
        const classroomName = classroomNameMatch ? classroomNameMatch[1] : "";

        setCustomCreatedCourses(prev => prev.map(cc => {
          if (cc.id === courseId) {
            return {
              ...cc,
              selectedClassrooms: cc.selectedClassrooms.filter(id => id !== classroomId)
            };
          }
          return cc;
        }));

        setClassrooms(prev => prev.map(cls => {
          if (cls.id === classroomId && cls.assignedCourses) {
            return {
              ...cls,
              assignedCourses: cls.assignedCourses.filter(ac => {
                const cleanCName = (ac.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
                const cleanDelName = (course.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
                return cleanCName !== cleanDelName;
              })
            };
          }
          return cls;
        }));

        setClassCourses(prev => prev.filter(c => {
          const cleanCName = (c.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
          const cleanDelName = (course.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
          return cleanCName !== cleanDelName;
        }));

        setCourses(prev => prev.filter(c => {
          const cleanCName = (c.name || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
          const cleanDelName = (course.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
          if (cleanCName === cleanDelName && c.classroom === classroomName) {
            return false;
          }
          return true;
        }));
      }
    } else if (deleteConfirm.type === "custom-course-clear") {
      const courseId = deleteConfirm.id;
      const course = customCreatedCourses.find(c => c.id === courseId);
      
      if (course) {
        setCustomCreatedCourses(prev => prev.map(cc => {
          if (cc.id === courseId) {
            return {
              ...cc,
              selectedClassrooms: []
            };
          }
          return cc;
        }));

        setClassrooms(prev => prev.map(cls => {
          if (cls.level === course.gradeLevel && cls.assignedCourses) {
            return {
              ...cls,
              assignedCourses: cls.assignedCourses.filter(ac => {
                const cleanCName = (ac.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
                const cleanDelName = (course.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
                return cleanCName !== cleanDelName;
              })
            };
          }
          return cls;
        }));

        setClassCourses(prev => {
          const activeCls = classrooms.find(c => c.id === editingClassId);
          if (activeCls && activeCls.level === course.gradeLevel) {
            return prev.filter(c => {
              const cleanCName = (c.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
              const cleanDelName = (course.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
              return cleanCName !== cleanDelName;
            });
          }
          return prev;
        });

        setCourses(prev => prev.filter(c => {
          const cleanCName = (c.name || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
          const cleanDelName = (course.courseName || "").trim().toLocaleLowerCase('tr-TR').replace(/\s*\([^)]+\)$/, "");
          if (cleanCName === cleanDelName) {
            const targetCls = classrooms.find(cls => cls.name === c.classroom);
            if (targetCls && targetCls.level === course.gradeLevel) {
              return false;
            }
          }
          return true;
        }));

        triggerNotification(`'${course.courseName}' dersi tüm şubelerden kaldırıldı.`);
      }
    }

    setDeleteConfirm(null);
  };

  const getBranchLetter = (fullName: string) => {
    if (!fullName) return "";
    const match = fullName.match(/[A-Za-z0-9ğüşıöçĞÜŞİÖÇ]+$/);
    return match ? match[0] : fullName;
  };

  const handleBranchNameChange = (letter: string) => {
    const levelNumber = classForm.level.match(/\d+/)?.[0] || "9";
    const combinedName = letter ? `${levelNumber} - ${letter.toUpperCase().trim()}` : "";
    setClassForm(prev => ({ ...prev, name: combinedName }));
  };

  const handleLevelChangeInModal = (newLevel: string) => {
    const currentLetter = getBranchLetter(classForm.name);
    const levelNumber = newLevel.match(/\d+/)?.[0] || "9";
    const combinedName = currentLetter ? `${levelNumber} - ${currentLetter}` : "";
    setClassForm(prev => ({ ...prev, level: newLevel, name: combinedName }));
  };

  const handleUpdateActiveClassField = (field: string, value: any) => {
    if (!editingClassId) return;
    setClassrooms(prev => prev.map(cls => {
      if (cls.id === editingClassId) {
        const updated = { ...cls };
        if (field === 'vicePrincipal') {
          updated.vicePrincipal = value;
        } else if (field === 'advisorTeacherId') {
          const t = teachers.find(teach => teach.id === value);
          updated.advisorTeacherId = value;
          updated.advisorTeacherName = t ? t.name : "";
        } else if (field === 'counselorTeacherId') {
          const t = teachers.find(teach => teach.id === value);
          updated.counselorTeacherId = value;
          updated.counselorTeacherName = t ? t.name : "";
        }
        return updated;
      }
      return cls;
    }));
    
    setClassForm(prev => {
      const updated = { ...prev };
      if (field === 'vicePrincipal') updated.vicePrincipal = value;
      else if (field === 'advisorTeacherId') updated.advisorTeacherId = value;
      else if (field === 'counselorTeacherId') updated.counselorTeacherId = value;
      return updated;
    });
    triggerNotification("Sınıf görevlisi güncellendi.");
  };

  const openAddClassModal = () => {
    setEditingClassId(null);
    setClassCoursesClassId(null);
    const newLevel = "12. Sınıf";
    setClassForm({
      name: "",
      level: newLevel,
      groups: [],
      group1Name: "",
      group2Name: "",
      advisorTeacherId: teachers[0]?.id || "",
      counselorTeacherId: "",
      vicePrincipal: "",
    });

    const levelKey = newLevel as keyof typeof COMPULSORY_COURSES;
    const compulsoryForLevel = COMPULSORY_COURSES[levelKey] || [];
    const customForLevel = customCreatedCourses.filter(c => c.gradeLevel === newLevel && c.courseType === "Zorunlu Ders");

    setClassCourses([
      ...compulsoryForLevel.map((cc) => ({
        courseName: cc.name,
        teacherId: findMatchingTeacher(cc.name, teachers).id,
        weeklyHours: cc.hours,
      })),
      ...customForLevel.map((cc) => ({
        courseName: cc.courseName,
        teacherId: "",
        teacherName: "Belirtilmedi",
        weeklyHours: cc.weeklyHours,
        type: cc.courseType === "Zorunlu Ders" ? "compulsory" : "elective",
        uiGroupSelectVisible: false,
        uiTempSelectedGroup: "SAY",
        groupName: cc.courseGroup || undefined
      }))
    ]);

    setClassError("");
  };

  const openEditClassModal = (cls: Classroom) => {
    setEditingClassId(cls.id);
    setClassCoursesClassId(cls.id);
    let detectedLevel = cls.level;
    if (detectedLevel === "Diğer" || !detectedLevel) {
      if (/^9(\D|$)/.test(cls.name)) detectedLevel = "9. Sınıf";
      else if (/^10(\D|$)/.test(cls.name)) detectedLevel = "10. Sınıf";
      else if (/^11(\D|$)/.test(cls.name)) detectedLevel = "11. Sınıf";
      else if (/^12(\D|$)/.test(cls.name)) detectedLevel = "12. Sınıf";
    }
    setClassForm({
      name: cls.name,
      level: detectedLevel,
      groups: cls.groups || [],
      group1Name: cls.group1Name || "",
      group2Name: cls.group2Name || "",
      advisorTeacherId: cls.advisorTeacherId || "",
      counselorTeacherId: cls.counselorTeacherId || "",
      vicePrincipal: cls.vicePrincipal || "",
    });

    let finalClassCourses = cls.assignedCourses ? cls.assignedCourses.map((cc) => ({
      courseName: cc.courseName,
      teacherId: cc.teacherId || "",
      teacherName: cc.teacherName || "",
      teacherId2: cc.teacherId2 || "",
      teacherName2: cc.teacherName2 || "",
      weeklyHours: cc.weeklyHours || 2,
      groupName: cc.groupName || "",
      splitGroupId: cc.splitGroupId || "",
      studentIds: cc.studentIds || [],
      uiGroupSelectVisible: !!cc.groupName,
      uiTempSelectedGroup: cc.groupName || "SAY",
      type: (cc as any).type || "",
    })) : [];

    const customForLevel = customCreatedCourses.filter(c => 
      c.gradeLevel === detectedLevel && 
      c.selectedClassrooms && c.selectedClassrooms.includes(cls.id)
    );
    customForLevel.forEach(customCourse => {
      const alreadyExists = finalClassCourses.some(fc => 
        isSameCourseName(fc.courseName, customCourse.courseName)
      );
      if (!alreadyExists) {
        let targetGroup = undefined;
        if (customCourse.classGroups && customCourse.classGroups[cls.id] && customCourse.classGroups[cls.id].length > 0) {
          targetGroup = customCourse.classGroups[cls.id].join(", ");
        } else if (customCourse.courseGroup) {
          targetGroup = customCourse.courseGroup;
        }
        
        finalClassCourses.push({
          courseName: customCourse.courseName,
          teacherId: "",
          teacherName: "Belirtilmedi",
          teacherId2: undefined,
          teacherName2: undefined,
          weeklyHours: customCourse.weeklyHours,
          type: customCourse.courseType === "Zorunlu Ders" ? "compulsory" : "elective",
          uiGroupSelectVisible: false,
          uiTempSelectedGroup: "SAY",
          groupName: targetGroup,
          splitGroupId: undefined,
          studentIds: []
        });
      }
    });

    setClassCourses(finalClassCourses);

    setClassError("");
  };

  const openAddCourseModal = () => {
    setCourseForm({
      name: "",
      code: "",
      classroom: classrooms[0]?.name || "",
      teacherId: teachers[0]?.id || "",
      schedule: "Çarşamba 13:00 - 15:20",
      studentCount: "24",
    });
    setCourseError("");
    setIsCourseModalOpen(true);
  };

  return (
    <div id="courses-tab" className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Dynamic Tab Switcher */}
      <div className="bg-white border-2 border-dashed border-purple-950 rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="bg-purple-950 bg-theme-pattern p-1.5 rounded-2xl flex items-center overflow-x-auto max-w-3xl w-full sm:w-[600px] gap-1.5 scrollbar-hide h-[52px] shrink-0">
          {(displayMode === "all" || displayMode === "classes") && (
            <button
              id="subtab-classrooms-btn"
              onClick={() => {
                setCurrentSubTab("classrooms");
                setSearchTerm("");
                if (classrooms.length > 0 && !editingClassId) {
                  openEditClassModal(classrooms[0]);
                }
              }}
              className={`flex-none flex items-center justify-center gap-1.5 px-4 rounded-xl text-[11px] font-bold transition-all cursor-pointer border whitespace-nowrap h-[40px] ${
                currentSubTab === "classrooms"
                  ? "bg-white text-purple-900 shadow-sm border-transparent"
                  : "text-purple-200 hover:text-white hover:bg-purple-900/50 border-white"
              }`}
            >
              <Building2 className="w-4 h-4 shrink-0" />
              Sınıf / Ders / Öğretmen
            </button>
          )}
          {displayMode === "classes" && (
            <button
              onClick={() => setCurrentSubTab("seating-plan")}
              className={`flex-none flex items-center justify-center gap-1.5 px-4 rounded-xl text-[11px] font-bold transition-all cursor-pointer border whitespace-nowrap h-[40px] ${
                currentSubTab === "seating-plan"
                  ? "bg-white text-purple-900 shadow-sm border-transparent"
                  : "text-purple-200 hover:text-white hover:bg-purple-900/50 border-white"
              }`}
            >
              <LayoutTemplate className="w-4 h-4 shrink-0" />
              Sınıf Yerleşim Planı
            </button>
          )}
          {(displayMode === "all" || displayMode === "courses") && (
            <button
              id="subtab-courses-btn"
              onClick={() => {
                setCurrentSubTab("courses");
                setSearchTerm("");
              }}
              className={`flex-none flex items-center justify-center gap-1.5 px-4 rounded-xl text-[11px] font-bold transition-all cursor-pointer border whitespace-nowrap h-[40px] ${
                currentSubTab === "courses"
                  ? "bg-white text-purple-900 shadow-sm border-transparent"
                  : "text-purple-200 hover:text-white hover:bg-purple-900/50 border-white"
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              Ders / Sınıf Atama
            </button>
          )}
          {(displayMode === "all" || displayMode === "courses") && (
            <button
              id="subtab-curriculum-btn"
              onClick={() => {
                setCurrentSubTab("curriculum");
                setSearchTerm("");
              }}
              className={`flex-none flex items-center justify-center gap-1.5 px-4 rounded-xl text-[11px] font-bold transition-all cursor-pointer border whitespace-nowrap h-[40px] ${
                currentSubTab === "curriculum"
                  ? "bg-white text-purple-900 shadow-sm border-transparent"
                  : "text-purple-200 hover:text-white hover:bg-purple-900/50 border-white"
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              Müfredat
            </button>
          )}
        </div>

        <div className="shrink-0 flex items-center gap-3">
          {(currentSubTab === "courses" || currentSubTab === "curriculum") && (
            <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-2xl border border-slate-200 h-[52px]">
              {["9. Sınıf", "10. Sınıf", "11. Sınıf", "12. Sınıf"].map((grade) => {
                const isActive = (currentSubTab === "courses" && activeCourseGradeTab === grade) || (currentSubTab === "curriculum" && curriculumActiveGrade === grade);
                return (
                  <button
                    key={grade}
                    onClick={() => {
                      if (currentSubTab === "courses") setActiveCourseGradeTab(grade);
                      if (currentSubTab === "curriculum") setCurriculumActiveGrade(grade);
                    }}
                    className={`px-4 h-full rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? "bg-purple-950 text-white shadow-sm"
                        : "bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    {grade}
                  </button>
                );
              })}
            </div>
          )}
          {currentSubTab === "classrooms" ? (
            <div className="flex items-center gap-2">
              {editingClassId && (
                <button
                  type="button"
                  onClick={() => {
                    const currentClass = classrooms.find(c => c.id === editingClassId);
                    if (currentClass) {
                      openEditClassModal(currentClass);
                      setIsClassroomModalOpen(true);
                    }
                  }}
                  className="bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 rounded-2xl cursor-pointer flex items-center justify-center gap-2 transition-all whitespace-nowrap h-[52px]"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Sınıfı Düzenle</span>
                </button>
              )}
              <button
                id="add-classroom-btn"
                type="button"
                onClick={() => {
                  openAddClassModal();
                  setIsClassroomModalOpen(true);
                }}
                className="bg-purple-950 hover:bg-purple-900 water-ripple-hover text-white font-bold text-xs px-5 rounded-2xl cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-purple-950/10 hover:scale-[1.01] transition-all whitespace-nowrap h-[52px]"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Yeni Sınıf Oluştur</span>
              </button>
            </div>
          ) : currentSubTab === "courses" ? (
            <button
              onClick={() => setIsAddCourseModalOpen(true)}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-5 rounded-2xl cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-rose-600/10 hover:scale-[1.01] transition-all whitespace-nowrap h-[52px]"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Ders Ekle ve Kaydet</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Content Canvas */}
      {currentSubTab === "classrooms" ? (
        /* --- CLASROOMS MAIN PANEL --- */
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 space-y-4">
            {classError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl flex items-center gap-2 text-xs font-bold">
                <span className="font-semibold">{classError}</span>
              </div>
            )}

            {classrooms.length === 0 ? (
              <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-100 border-dashed">
                <School className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <h3 className="text-slate-500 font-bold mb-1">Henüz hiç sınıf oluşturulmadı</h3>
                <p className="text-slate-400 text-xs mb-4">Sınıf oluşturarak ders atamalarına başlayabilirsiniz.</p>
                <button
                  type="button"
                  onClick={() => {
                    openAddClassModal();
                    setIsClassroomModalOpen(true);
                  }}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Yeni Sınıf Oluştur
                </button>
              </div>
            ) : (
              <>
            {/* Dropdowns Toolbar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2 bg-slate-50 p-2 items-center rounded-2xl border border-slate-100 select-none">
              {activeMainDropdown && <div className="fixed inset-0 z-20" onClick={() => setActiveMainDropdown(null)} />}
              
              {/* 1. Sınıf Seçimi */}
              <div className="relative z-30">
                <label className="block text-[10px] text-slate-500 font-bold mb-1 ml-1">Sınıf Seçimi</label>
                <button
                  type="button"
                  onClick={() => setActiveMainDropdown(activeMainDropdown === 'classroom' ? null : 'classroom')}
                  className="w-full flex items-center justify-between px-3 py-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 font-bold text-slate-800 transition-all cursor-pointer h-10"
                >
                  <span className="truncate pr-1 flex items-center gap-1.5 text-xs">
                    <School className="w-3.5 h-3.5 text-indigo-500" />
                    {classrooms.find(c => c.id === editingClassId)?.name || "Sınıf Seçiniz"}
                  </span>
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
                {activeMainDropdown === 'classroom' && (
                  <div className="absolute z-30 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto p-1.5 space-y-1">

                    {[...classrooms].sort((a, b) => {
                      const lvlA = parseInt((a.level || "").match(/\d+/)?.[0] || "99", 10);
                      const lvlB = parseInt((b.level || "").match(/\d+/)?.[0] || "99", 10);
                      if (lvlA !== lvlB) return lvlA - lvlB;
                      return (a.name || "").localeCompare(b.name || "", 'tr-TR', { numeric: true });
                    }).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          openEditClassModal(c);
                          setActiveMainDropdown(null);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          c.id === editingClassId
                            ? "bg-indigo-600 text-white font-bold"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. Sınıf İçi Gruplar */}
              <div className="relative z-30">
                <label className="block text-[10px] text-slate-500 font-bold mb-1 ml-1">Sınıf İçi Gruplar</label>
                <button
                  type="button"
                  onClick={() => editingClassId && setActiveMainDropdown(activeMainDropdown === 'group' ? null : 'group')}
                  className={`w-full flex items-center justify-between px-3 py-2 border rounded-xl font-bold transition-all h-10 ${
                    editingClassId 
                      ? "bg-white border-slate-200 text-slate-800 hover:bg-slate-50 cursor-pointer" 
                      : "bg-slate-100/50 border-slate-200/60 text-slate-400 cursor-not-allowed"
                  }`}
                  disabled={!editingClassId}
                >
                  <span className="truncate pr-1 flex items-center gap-1.5 text-xs">
                    <Grid2X2 className="w-3.5 h-3.5 text-pink-500" />
                    {selectedUIClassGroup || "Ortak / Tüm Dersler"}
                  </span>
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
                {activeMainDropdown === 'group' && editingClassId && (
                  <div className="absolute z-30 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg p-1.5 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUIClassGroup("");
                        setActiveMainDropdown(null);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                        !selectedUIClassGroup
                          ? "bg-indigo-600 text-white font-bold"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      Ortak / Tüm Dersler
                    </button>
                    {(classrooms.find(c => c.id === editingClassId)?.groups || []).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => {
                          setSelectedUIClassGroup(g);
                          setActiveMainDropdown(null);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          g === selectedUIClassGroup
                            ? "bg-indigo-600 text-white font-bold"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {g} Grubu
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. Sorumlu Müdür Yardımcısı */}
              <div className="relative z-30">
                <label className="block text-[10px] text-slate-500 font-bold mb-1 ml-1">Müdür Yardımcısı</label>
                <button
                  type="button"
                  onClick={() => editingClassId && setActiveMainDropdown(activeMainDropdown === 'vicePrincipal' ? null : 'vicePrincipal')}
                  className={`w-full flex items-center justify-between px-3 py-2 border rounded-xl font-bold transition-all h-10 ${
                    editingClassId 
                      ? "bg-white border-slate-200 text-slate-800 hover:bg-slate-50 cursor-pointer" 
                      : "bg-slate-100/50 border-slate-200/60 text-slate-400 cursor-not-allowed"
                  }`}
                  disabled={!editingClassId}
                >
                  <span className="truncate pr-1 flex items-center gap-1.5 text-xs">
                    <UserCog className="w-3.5 h-3.5 text-cyan-500" />
                    {classrooms.find(c => c.id === editingClassId)?.vicePrincipal || "Belirtilmedi"}
                  </span>
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
                {activeMainDropdown === 'vicePrincipal' && editingClassId && (
                  <div className="absolute z-30 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto p-1.5 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        handleUpdateActiveClassField('vicePrincipal', "");
                        setActiveMainDropdown(null);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      Temizle
                    </button>
                    {teachers.filter(t => t.adminRole === "Müdür Yardımcısı").map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          handleUpdateActiveClassField('vicePrincipal', t.name);
                          setActiveMainDropdown(null);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          classrooms.find(c => c.id === editingClassId)?.vicePrincipal === t.name
                            ? "bg-indigo-600 text-white font-bold"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {t.name}
                      </button>
                    ))}
                    {/* fallback list */}
                    {teachers.filter(t => t.adminRole !== "Müdür Yardımcısı").map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          handleUpdateActiveClassField('vicePrincipal', t.name);
                          setActiveMainDropdown(null);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          classrooms.find(c => c.id === editingClassId)?.vicePrincipal === t.name
                            ? "bg-indigo-600 text-white font-bold"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {t.name} (Öğr.)
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 4. Sınıf Rehber Öğretmeni */}
              <div className="relative z-30">
                <label className="block text-[10px] text-slate-500 font-bold mb-1 ml-1">Sınıf Rehber Öğretmeni</label>
                <button
                  type="button"
                  onClick={() => editingClassId && setActiveMainDropdown(activeMainDropdown === 'advisor' ? null : 'advisor')}
                  className={`w-full flex items-center justify-between px-3 py-2 border rounded-xl font-bold transition-all h-10 ${
                    editingClassId 
                      ? "bg-white border-slate-200 text-slate-800 hover:bg-slate-50 cursor-pointer" 
                      : "bg-slate-100/50 border-slate-200/60 text-slate-400 cursor-not-allowed"
                  }`}
                  disabled={!editingClassId}
                >
                  <span className="truncate pr-1 flex items-center gap-1.5 text-xs">
                    <User className="w-3.5 h-3.5 text-emerald-500" />
                    {classrooms.find(c => c.id === editingClassId)?.advisorTeacherName || "Belirtilmedi"}
                  </span>
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
                {activeMainDropdown === 'advisor' && editingClassId && (
                  <div className="absolute z-30 mt-1 w-64 bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto p-1.5 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        handleUpdateActiveClassField('advisorTeacherId', "");
                        setActiveMainDropdown(null);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      Temizle
                    </button>
                    {teachers.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          handleUpdateActiveClassField('advisorTeacherId', t.id);
                          setActiveMainDropdown(null);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          classrooms.find(c => c.id === editingClassId)?.advisorTeacherId === t.id
                            ? "bg-indigo-600 text-white font-bold"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {t.name} ({t.branch})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 5. Rehber Öğretmen (Okul PDR) */}
              <div className="relative z-30">
                <label className="block text-[10px] text-slate-500 font-bold mb-1 ml-1">Rehber Öğretmen (Okul PDR)</label>
                <button
                  type="button"
                  onClick={() => editingClassId && setActiveMainDropdown(activeMainDropdown === 'counselor' ? null : 'counselor')}
                  className={`w-full flex items-center justify-between px-3 py-2 border rounded-xl font-bold transition-all h-10 ${
                    editingClassId 
                      ? "bg-white border-slate-200 text-slate-800 hover:bg-slate-50 cursor-pointer" 
                      : "bg-slate-100/50 border-slate-200/60 text-slate-400 cursor-not-allowed"
                  }`}
                  disabled={!editingClassId}
                >
                  <span className="truncate pr-1 flex items-center gap-1.5 text-xs">
                    <Heart className="w-3.5 h-3.5 text-rose-500" />
                    {classrooms.find(c => c.id === editingClassId)?.counselorTeacherName || "Belirtilmedi"}
                  </span>
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
                {activeMainDropdown === 'counselor' && editingClassId && (
                  <div className="absolute z-30 mt-1 w-64 bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto p-1.5 space-y-1 right-0 md:right-auto font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        handleUpdateActiveClassField('counselorTeacherId', "");
                        setActiveMainDropdown(null);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 animate-fadeIn"
                    >
                      Temizle
                    </button>
                    {teachers.filter(t => {
                      const b = t.branch.toLocaleLowerCase('tr-TR').trim();
                      return b === "rehberlik" || b === "rehber öğretmen" || b === "pdr";
                    }).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          handleUpdateActiveClassField('counselorTeacherId', t.id);
                          setActiveMainDropdown(null);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          classrooms.find(c => c.id === editingClassId)?.counselorTeacherId === t.id
                            ? "bg-indigo-600 text-white font-bold"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

            </div>

            {/* Ders Atamaları Listesi */}
            {classCourses.length > 0 && (
              <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-200 pb-1.5 mb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-bold text-slate-700 text-sm">Şube Ders Atamaları</h4>
                    {classForm.groups && classForm.groups.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 ml-1">
                        {classForm.groups.map(g => {
                          const hours = groupHours[g] || 0;
                          return (
                            <span
                              key={g}
                              onClick={() => setSelectedUIClassGroup(g)}
                              className={`px-2.5 py-0.5 border rounded-full text-[10px] font-extrabold shadow-sm cursor-pointer transition-all ${
                                g === selectedUIClassGroup
                                  ? "bg-indigo-600 border-indigo-700 text-white scale-105"
                                  : "bg-indigo-50 border-indigo-100 text-indigo-700 hover:bg-indigo-100"
                              }`}
                            >
                              {g}: {hours} Saat
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <div className="text-xs font-extrabold text-slate-500 bg-slate-200/60 px-2.5 py-1 rounded-lg shrink-0">
                    Haftalık Ders Saati: <span className="text-indigo-600 font-black">
                      {selectedUIClassGroup ? (groupHours[selectedUIClassGroup] || totalClassHours) : totalClassHours}
                    </span> Saat
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {classCourses
                    .map((cc, originalIdx) => ({ cc, originalIdx }))
                    .filter(({ cc }) => {
                      if (!selectedUIClassGroup) return true;
                      
                      const isCompulsory = !cc.type || cc.type === "Zorunlu Ders" || cc.type === "compulsory";
                      if (isCompulsory) return true;

                      if (cc.groupName && cc.groupName.trim() !== "") {
                        const courseGroups = cc.groupName.split(",").map(g => g.trim().toUpperCase());
                        return courseGroups.includes(selectedUIClassGroup.toUpperCase());
                      }
                      
                      return false;
                    })
                    .sort((a, b) => {
                      const rankA = getCourseRank(a.cc.type || "", a.cc.groupName);
                      const rankB = getCourseRank(b.cc.type || "", b.cc.groupName);
                      if (rankA !== rankB) return rankA - rankB;
                      return a.cc.courseName.localeCompare(b.cc.courseName, 'tr-TR');
                    })
                    .map(({ cc, originalIdx }) => {
                      const colors = getCourseColors(cc.type || "", cc.groupName);
                      
                      return (
                        <div key={originalIdx} onClick={() => setTeacherAssignmentModal({ isOpen: true, courseIndex: originalIdx, courseName: cc.courseName })} className={`flex items-center justify-between px-2 py-1.5 rounded-lg border shadow-sm cursor-pointer hover:shadow-md transition-all ${colors.bg}`}>
                          <div className="flex flex-col">
                            <span className={`font-bold text-[11px] leading-tight flex items-center flex-wrap gap-1 ${colors.text}`}>
                              <span>{cc.courseName}</span>
                              {cc.teacherName && cc.teacherName !== "Öğretmen Atanmadı" && cc.teacherName !== "Belirtilmedi" && (
                                <UserCheck className="w-4 h-4 shrink-0 text-red-600 stroke-[3px]" title="Öğretmen Atanmış" />
                              )}
                              {cc.groupName && !cc.courseName.includes(`(${cc.groupName})`) && (
                                <span className={`px-1 py-0.5 rounded text-[8px] font-extrabold uppercase shrink-0 ${colors.badge}`}>
                                  {cc.groupName}
                                </span>
                              )}
                            </span>
                            <span className={`text-[9px] font-light mt-0.5 ${colors.text}`}>
                              {(() => {
                                const names = [];
                                if (cc.teacherName && cc.teacherName !== "Öğretmen Atanmadı" && cc.teacherName !== "Belirtilmedi") names.push(cc.teacherName);
                                if (cc.teacherName2) names.push(cc.teacherName2);
                                return names.length > 0 ? names.join(" - ") : "Belirtilmedi";
                              })()}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 ml-2">
                            <span className={`text-xs font-black ${colors.text}`}>
                              {cc.weeklyHours}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleRemoveClassCourse(originalIdx, cc.courseName); }}
                              className={`p-1 hover:bg-white/50 rounded-md transition-colors cursor-pointer shrink-0 ${colors.text}`}
                              title="Bu dersi şubeden kaldır"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              {editingClassId ? (
                <>
                  <button type="button" className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl font-bold flex items-center gap-2 transition-all cursor-pointer text-xs" onClick={() => handleDeleteClass(editingClassId, classForm.name)}>
                    <Trash2 className="w-4 h-4" />
                    Bu Sınıfı Sil
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleAddClass(e as unknown as React.FormEvent)}
                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-2 transition-all cursor-pointer text-xs shadow-md"
                  >
                    <Save className="w-4 h-4" />
                    Sınıfı Güncelle (Kaydet)
                  </button>
                </>
              ) : <div />}
            </div>
          </>
            )}
          </div>
        </div>
      ) : currentSubTab === "seating-plan" ? (
        <ClassSeatingPlanModule students={students} />
      ) : currentSubTab === "courses" ? (
        /* --- COURSES/MÜFREDAT MAIN PANEL --- */
        <div className="space-y-6">
          {/* Alttaki Liste */}
          <div className="space-y-4">
            <h4 className="font-bold text-sm text-slate-800 px-1 border-b border-slate-100 pb-2 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {selectedCustomCourseIds.length > 0 && (
                  <button 
                    onClick={handleBulkDeleteCustomCourses}
                    className="bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10px] font-bold px-2 py-1 rounded-md transition-colors flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    Seçilenleri Sil ({selectedCustomCourseIds.length})
                  </button>
                )}
              </div>

            </h4>

            {customCreatedCourses.length === 0 ? (
              <div className="text-center py-12 text-xs text-slate-400 font-bold bg-white rounded-3xl border border-slate-100 shadow-sm flex flex-col items-center justify-center gap-2">
                <BookOpen className="w-8 h-8 text-slate-300 pointer-events-none" />
                <span>Henüz eklenmiş ders bulunmuyor. Yukarıdaki formdan ekleyebilirsiniz.</span>
              </div>
            ) : (
              <div className="grid grid-cols-1">
                {(() => {
                  const grade = activeCourseGradeTab;
                  const gradeCourses = customCreatedCourses
                    .filter(cc => cc.gradeLevel === grade)
                    .sort((a, b) => {
                      const rankA = getCourseRank(a.courseType || "", a.courseGroup);
                      const rankB = getCourseRank(b.courseType || "", b.courseGroup);
                      if (rankA !== rankB) return rankA - rankB;
                      return a.courseName.localeCompare(b.courseName, 'tr-TR');
                    });
                  return (
                    <div key={grade} className="bg-slate-50/70 p-4 rounded-3xl border border-slate-100 flex flex-col gap-3 min-h-[300px]">
                      {gradeCourses.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center py-8 px-4 text-center text-[11px] text-slate-400 font-bold bg-white rounded-2xl border border-dashed border-slate-200/60">
                          Ders bulunmuyor
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 flex-1 overflow-y-auto max-h-[550px] pr-0.5 scrollbar-thin content-start">
                          {gradeCourses.map(cc => {
                            const colors = getCourseColors(cc.courseType || "", cc.courseGroup);
                            return (
                            <div
                              key={cc.id}
                              onClick={() => handleStartEditingCustomCourse(cc)}
                              className={`cursor-pointer relative border rounded-xl p-2.5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-1 ${colors.bg}`}
                            >
                              {/* Top Row: Course Name (Left) and Hours (Right) */}
                              <div className="flex items-start justify-between gap-3 pr-1">
                                <div className="flex items-start gap-2">
                                  <input 
                                    type="checkbox"
                                    onClick={(e) => e.stopPropagation()}
                                    checked={selectedCustomCourseIds.includes(cc.id)}
                                    onChange={(e) => {
                                      if (e.target.checked) setSelectedCustomCourseIds(prev => [...prev, cc.id]);
                                      else setSelectedCustomCourseIds(prev => prev.filter(id => id !== cc.id));
                                    }}
                                    className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500/20 w-3 h-3 cursor-pointer"
                                  />
                                  <div className="flex flex-col gap-0.5">
                                    <h5 className={`font-extrabold text-[11px] leading-tight line-clamp-2 ${colors.text}`} title={cc.courseName}>
                                      {cc.courseName}
                                    </h5>
                                    {cc.courseGroup && (
                                      <span className={`text-[9px] font-bold opacity-80 ${colors.text}`}>
                                        {cc.courseGroup} Grubu
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <span className={`text-xs font-black tracking-tight ${colors.text}`}>
                                    {cc.weeklyHours}
                                  </span>
                                  <span className={`text-[8px] font-bold opacity-80 ml-0.5 lowercase ${colors.text}`}>saat</span>
                                </div>
                              </div>

                              {/* Bottom Row: Classroom Names (Left) and Trash (Right) */}
                              <div className="pt-1.5 border-t border-slate-100/60 flex items-center justify-between gap-2 mt-auto">
                                <div className="flex-1 min-w-0">
                                  {(() => {
                                    const sortedClassrooms = cc.selectedClassrooms
                                      .map(id => classrooms.find(c => c.id === id))
                                      .filter((c): c is NonNullable<typeof c> => !!c)
                                      .sort((a, b) => {
                                        const getLevelNumber = (levelStr: string) => {
                                          const match = levelStr.match(/\d+/);
                                          return match ? parseInt(match[0], 10) : 999;
                                        };
                                        const lvlA = getLevelNumber(a.level);
                                        const lvlB = getLevelNumber(b.level);
                                        if (lvlA !== lvlB) return lvlA - lvlB;
                                        return a.name.localeCompare(b.name, "tr");
                                      });

                                    return (
                                      <div className="flex flex-wrap gap-1">
                                        {sortedClassrooms.length > 0 ? (
                                          sortedClassrooms.map(c => (
                                            <span key={c.id} className="inline-flex items-center gap-1 bg-slate-100 text-slate-600 text-[9px] font-extrabold px-1.5 py-0.5 rounded-md border border-slate-200">
                                              {(() => {
                                                const gradeMatch = c.level.match(/\d+/);
                                                const grade = gradeMatch ? gradeMatch[0] : "";
                                                const cleanedName = c.name.replace(/[\s-]/g, '');
                                                return (grade && cleanedName.startsWith(grade)) ? cleanedName : `${grade}${cleanedName}`;
                                              })()}
                                              <button 
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleRemoveClassroomFromCustomCourse(cc.id, c.id, c.name);
                                                }}
                                                className="hover:text-red-600 hover:bg-red-50 rounded-full transition-colors cursor-pointer"
                                                title="Şubeden Kaldır"
                                              >
                                                <X className="w-2.5 h-2.5" />
                                              </button>
                                            </span>
                                          ))
                                        ) : (
                                          <span className="text-[10px] text-slate-400 font-extrabold">Belirtilmedi</span>
                                        )}
                                      </div>
                                    );
                                  })()}
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  {cc.selectedClassrooms && cc.selectedClassrooms.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleClearCustomCourseClassrooms(cc.id);
                                      }}
                                      className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all cursor-pointer"
                                      title="Tüm Şubelerden Atamayı Kaldır"
                                    >
                                      <BookmarkMinus className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteCustomCourse(cc.id);
                                    }}
                                    className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                                    title="Dersi Tamamen Sil"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      ) : currentSubTab === "curriculum" ? (
        <div className="space-y-6">
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-6">

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customCreatedCourses
                .filter(cc => cc.gradeLevel === curriculumActiveGrade && !deletedCurriculumCourses.includes(cc.id))
                .sort((a, b) => a.courseName.localeCompare(b.courseName, 'tr-TR'))
                .map(cc => {
                  const colors = getCourseColors(cc.courseType || "", cc.courseGroup);
                  return (
                    <div key={cc.id} className={`border rounded-2xl p-4 shadow-sm flex items-center justify-between transition-all ${colors.bg}`}>
                      <div>
                        <h4 className={`font-extrabold text-sm ${colors.text}`}>{cc.courseName}</h4>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => setCurriculumModalState({ isOpen: true, courseId: cc.id })}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all shadow-sm ${colors.badge} hover:brightness-95 cursor-pointer`}
                        >
                          Müfredatı Gör
                        </button>
                        <button
                          onClick={() => setDeletedCurriculumCourses(prev => [...prev, cc.id])}
                          className={`p-1.5 hover:bg-white/50 rounded-lg transition-colors cursor-pointer ${colors.text}`}
                          title="Müfredattan Sil"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
              })}
              {customCreatedCourses.filter(cc => cc.gradeLevel === curriculumActiveGrade && !deletedCurriculumCourses.includes(cc.id)).length === 0 && (
                <div className="col-span-1 md:col-span-2 text-center py-12 text-xs text-slate-400 font-bold bg-white rounded-3xl border border-slate-100 shadow-sm">
                  Henüz bu sınıfa ait ders bulunmuyor.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      
      {isAddCourseModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-rose-600" />
                Ders Ekle
              </h3>
              <button
                onClick={() => setIsAddCourseModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-1.5 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-600">Sınıf Seviyesi</label>
                <select
                  value={newCourseGrade}
                  onChange={(e) => setNewCourseGrade(e.target.value)}
                  className="w-full h-[42px] px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none"
                >
                  {["9. Sınıf", "10. Sınıf", "11. Sınıf", "12. Sınıf"].map(grade => (
                    <option key={grade} value={grade}>{grade}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-600">Ders Türü</label>
                <select
                  value={newCourseType}
                  onChange={(e) => setNewCourseType(e.target.value as any)}
                  className="w-full h-[42px] px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none"
                >
                  <option value="Zorunlu Ders">Zorunlu Ders</option>
                  <option value="Seçmeli Ders">Seçmeli Ders</option>
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-600">Ders Adı</label>
                <input
                  type="text"
                  placeholder="Örn: Görsel Sanatlar, Matematik vb."
                  value={newCourseName}
                  onChange={(e) => setNewCourseName(e.target.value)}
                  className="w-full h-[42px] px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-600">Haftalık Ders Saati</label>
                <input
                  type="number"
                  min="1"
                  max="40"
                  value={newCourseHours}
                  onChange={(e) => setNewCourseHours(Math.max(1, parseInt(e.target.value) || 2))}
                  className="w-full h-[42px] px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none"
                />
              </div>
              
              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  onClick={() => setIsAddCourseModalOpen(false)}
                  className="px-5 py-2 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  İptal
                </button>
                <button
                  onClick={handleSaveCustomCourse}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-500/10 transition-all cursor-pointer"
                >
                  Kaydet
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {curriculumModalState.isOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6 animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl flex flex-col overflow-hidden max-h-[90vh] animate-slideUp">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-white/80 backdrop-blur-md z-10 sticky top-0">
              <div>
                <h3 className="font-extrabold text-slate-800 text-lg">Ders Müfredatı</h3>
                <p className="text-xs text-slate-500 font-medium mt-1">Ünite, konu ve kazanımları yönetin.</p>
              </div>
              <div className="flex items-center gap-2">
                <button className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-[11px] font-bold transition-colors border border-emerald-200 cursor-pointer">
                  <Download className="w-3.5 h-3.5 shrink-0" /> <span className="hidden sm:inline">Şablon İndir</span>
                </button>
                <button className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-[11px] font-bold transition-colors border border-indigo-200 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 shrink-0" /> <span className="hidden sm:inline">Excel ile Yükle</span>
                </button>
                <button
                  onClick={() => setCurriculumModalState({ isOpen: false, courseId: null })}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer ml-2"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 bg-slate-50 min-h-[300px]">
              <div className="space-y-4">
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                  <div className="bg-indigo-50 px-4 py-3 border-b border-indigo-100/50 flex items-center justify-between">
                    <span className="font-bold text-indigo-900 text-sm">1. Ünite: Sayılar ve Cebir</span>
                  </div>
                  <div className="p-4 space-y-4">
                    <div className="space-y-2">
                      <h5 className="font-bold text-slate-700 text-xs border-b border-slate-100 pb-1">1.1. Mantık</h5>
                      <ul className="list-disc list-inside text-[11px] text-slate-600 space-y-1 ml-2 font-medium">
                        <li>Önermeyi, önermenin doğruluk değerini, iki önermenin denkliğini ve önermenin olumsuzunu açıklar.</li>
                        <li>Bileşik önermeyi örneklerle açıklar, "ve, veya, ya da" bağlaçları ile kurulan bileşik önermelerin özelliklerini ve De Morgan kurallarını doğruluk tablosu kullanarak gösterir.</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {addElectiveModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm flex flex-col gap-5 shadow-2xl relative">
            <div className="flex flex-col gap-1 items-center justify-center text-center">
              <h3 className="text-lg font-bold text-slate-800">Ders Atama Modu</h3>
              <p className="text-xs font-bold text-slate-500">"{addElectiveForm.courseName}" dersini nasıl eklemek istersiniz?</p>
            </div>
            <div className="flex flex-col gap-3">
              <button className="p-4 bg-indigo-50 border border-indigo-200 hover:border-indigo-400 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl transition-all" onClick={() => { setAddElectiveForm({...addElectiveForm, mode: 'all'}); setAddElectiveModalOpen(false); }}>
                Tüm Sınıfa Ata
              </button>
              <button className="p-4 bg-emerald-50 border border-emerald-200 hover:border-emerald-400 hover:bg-emerald-100 text-emerald-700 font-bold rounded-xl transition-all" onClick={() => { setAddElectiveForm({...addElectiveForm, mode: 'group'}); setAddElectiveModalOpen(false); }}>
                Gruba Ata (SAY, EA vb.)
              </button>
              <button className="p-4 bg-amber-50 border border-amber-200 hover:border-amber-400 hover:bg-amber-100 text-amber-700 font-bold rounded-xl transition-all" onClick={() => { setAddElectiveForm({...addElectiveForm, mode: 'common'}); setAddElectiveModalOpen(false); }}>
                Ortak Ders Oluştur
              </button>
              <button className="p-4 bg-rose-50 border border-rose-200 hover:border-rose-400 hover:bg-rose-100 text-rose-700 font-bold rounded-xl transition-all" onClick={() => { setAddElectiveForm({...addElectiveForm, mode: 'split', splitCourseName1: addElectiveForm.courseName}); setAddElectiveModalOpen(false); }}>
                Sınıfı Böl
              </button>
            </div>
            <button onClick={() => setAddElectiveModalOpen(false)} className="mt-2 text-xs font-bold text-slate-400 hover:text-slate-600">Vazgeç</button>
          </div>
        </div>
      )}

      {/* --- EDIT CUSTOM COURSE MODAL --- */}
      {editingCustomCourse && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setEditingCustomCourse(null);
            }
          }}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[100] p-4 animate-fadeIn"
        >
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto flex flex-col p-6 space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-base">
                  Dersi Düzenle
                </h3>
              </div>
              <button
                onClick={() => setEditingCustomCourse(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedCustomCourse} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-2 flex flex-col gap-2">
                  <label className="text-xs font-bold text-slate-600">Sınıf Seviyesi</label>
                  <select
                    value={editingCustomCourse.gradeLevel}
                    onChange={(e) => setEditingCustomCourse({ ...editingCustomCourse, gradeLevel: e.target.value })}
                    className="w-full h-[42px] px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-slate-50 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                    disabled
                  >
                    <option value="9. Sınıf">9. Sınıf</option>
                    <option value="10. Sınıf">10. Sınıf</option>
                    <option value="11. Sınıf">11. Sınıf</option>
                    <option value="12. Sınıf">12. Sınıf</option>
                  </select>
                </div>
                <div className="md:col-span-3 flex flex-col gap-2">
                  <label className="text-xs font-bold text-slate-600">Ders Türü</label>
                  <select
                    value={editingCustomCourse.courseType}
                    onChange={(e) => {
                      const newType = e.target.value as any;
                      let updated = { ...editingCustomCourse, courseType: newType };
                      if (newType === "Zorunlu Ders") {
                        const levelClasses = classrooms.filter(c => c.level === editingCustomCourse.gradeLevel);
                        const allClassroomIds = levelClasses.map(c => c.id);
                        updated.selectedClassrooms = allClassroomIds;
                        
                        const classGroups = { ...(editingCustomCourse.classGroups || {}) };
                        levelClasses.forEach(cls => {
                          if (cls.groups && cls.groups.length > 0) {
                            classGroups[cls.id] = [...cls.groups];
                          }
                        });
                        updated.classGroups = classGroups;
                      }
                      setEditingCustomCourse(updated);
                    }}
                    className="w-full h-[42px] px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                  >
                    <option value="Zorunlu Ders">Zorunlu Ders</option>
                    <option value="Seçmeli Ders">Seçmeli Ders</option>
                  </select>
                </div>
                <div className="md:col-span-5 flex flex-col gap-2">
                  <label className="text-xs font-bold text-slate-600">Ders Adı</label>
                  <input
                    type="text"
                    value={editingCustomCourse.courseName}
                    onChange={(e) => setEditingCustomCourse({ ...editingCustomCourse, courseName: e.target.value })}
                    className="w-full h-[42px] px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                    placeholder="Ders adı giriniz"
                  />
                </div>
                <div className="md:col-span-2 flex flex-col gap-2">
                  <label className="text-xs font-bold text-slate-600">Saat</label>
                  <input
                    type="number"
                    min="1"
                    max="40"
                    value={editingCustomCourse.weeklyHours}
                    onChange={(e) => setEditingCustomCourse({ ...editingCustomCourse, weeklyHours: Math.max(1, parseInt(e.target.value) || 2) })}
                    className="w-full h-[42px] px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-600">Atanacak Şubeler ve Gruplar</label>
                  {editingCustomCourse.courseType === "Zorunlu Ders" && (
                    <button
                      type="button"
                      onClick={() => {
                        const newLocked = !isEditingCompulsoryLocked;
                        setIsEditingCompulsoryLocked(newLocked);
                        if (newLocked) {
                          const levelClasses = classrooms.filter(c => c.level === editingCustomCourse.gradeLevel);
                          const allClassroomIds = levelClasses.map(c => c.id);
                          const classGroups = { ...(editingCustomCourse.classGroups || {}) };
                          levelClasses.forEach(cls => {
                            if (cls.groups && cls.groups.length > 0) {
                              classGroups[cls.id] = [...cls.groups];
                            } else {
                              classGroups[cls.id] = [];
                            }
                          });
                          setEditingCustomCourse({
                            ...editingCustomCourse,
                            selectedClassrooms: allClassroomIds,
                            classGroups: classGroups
                          });
                        } else {
                          if (editingCustomCourse.selectedClassrooms.length === 0) {
                            const levelClasses = classrooms.filter(c => c.level === editingCustomCourse.gradeLevel);
                            const allClassroomIds = levelClasses.map(c => c.id);
                            const classGroups = { ...(editingCustomCourse.classGroups || {}) };
                            levelClasses.forEach(cls => {
                              if (cls.groups && cls.groups.length > 0) {
                                classGroups[cls.id] = [...cls.groups];
                              } else {
                                classGroups[cls.id] = [];
                              }
                            });
                            setEditingCustomCourse({
                              ...editingCustomCourse,
                              selectedClassrooms: allClassroomIds,
                              classGroups: classGroups
                            });
                          }
                        }
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-xl border text-xs font-bold transition-all select-none cursor-pointer ${
                        isEditingCompulsoryLocked
                          ? "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100"
                          : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      {isEditingCompulsoryLocked ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>Seçimleri Düzenlemek İçin Kilidi Aç</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Seçimler Serbest (Kilitle)</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 flex flex-col gap-3">
                  {(() => {
                    const levelClasses = [...classrooms]
                      .filter(c => c.level === editingCustomCourse.gradeLevel)
                      .sort((a, b) => a.name.localeCompare(b.name, "tr"));

                    if (levelClasses.length === 0) {
                      return (
                        <p className="text-xs text-slate-500 font-semibold py-1">
                          Bu sınıf seviyesinde henüz şube bulunmuyor.
                        </p>
                      );
                    }

                    return (
                      <>
                        {(editingCustomCourse.courseType !== "Zorunlu Ders" || !isEditingCompulsoryLocked) && (
                          <div className="flex items-center justify-end">
                             <button
                               type="button"
                               onClick={() => {
                                 const allLevelClassIds = levelClasses.map(c => c.id);
                                 if (editingCustomCourse.selectedClassrooms.length === allLevelClassIds.length) {
                                   setEditingCustomCourse({ ...editingCustomCourse, selectedClassrooms: [] });
                                 } else {
                                   setEditingCustomCourse({ ...editingCustomCourse, selectedClassrooms: allLevelClassIds });
                                 }
                               }}
                               className="text-[10px] text-indigo-600 font-bold hover:underline px-2"
                             >
                               {editingCustomCourse.selectedClassrooms.length === levelClasses.length ? "Tüm Şube Seçimlerini Kaldır" : "Tüm Şubeleri Seç"}
                             </button>
                          </div>
                        )}
                        <div className="grid grid-cols-1 gap-2 max-h-[300px] overflow-y-auto pr-1">
                          {levelClasses.map(cls => {
                            const isChecked = (editingCustomCourse.courseType === "Zorunlu Ders" && isEditingCompulsoryLocked) ? true : editingCustomCourse.selectedClassrooms.includes(cls.id);
                            const classGroupsArray = editingCustomCourse.classGroups && editingCustomCourse.classGroups[cls.id] ? editingCustomCourse.classGroups[cls.id] : [];
                            const hasGroups = cls.groups && cls.groups.length > 0;
                            const groupsToRender = hasGroups ? cls.groups : [];
                            const isAllGroupsSelected = isChecked && hasGroups && groupsToRender.every(g => classGroupsArray.includes(g));
                            
                            return (
                              <div
                                key={cls.id}
                                className={`flex flex-col gap-2 p-3 border rounded-xl transition-all ${
                                  isChecked
                                    ? "bg-white border-indigo-200 shadow-sm"
                                    : "bg-slate-50 border-slate-200 opacity-70 hover:opacity-100"
                                }`}
                                style={isChecked && isAllGroupsSelected && hasGroups ? { borderColor: "#ef4444", backgroundColor: "#fffbfa" } : undefined}
                              >
                                <div className="flex items-center justify-between">
                                  <label className="flex items-center gap-3 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      disabled={editingCustomCourse.courseType === "Zorunlu Ders" && isEditingCompulsoryLocked}
                                      onChange={(e) => {
                                        let newSelected = [...editingCustomCourse.selectedClassrooms];
                                        if (e.target.checked) {
                                          newSelected.push(cls.id);
                                        } else {
                                          newSelected = newSelected.filter(id => id !== cls.id);
                                        }
                                        setEditingCustomCourse({ ...editingCustomCourse, selectedClassrooms: newSelected });
                                      }}
                                      className="rounded text-indigo-600 focus:ring-indigo-500/20 w-4 h-4 disabled:opacity-50"
                                    />
                                    <span className="text-sm font-bold text-slate-800">{cls.name}</span>
                                  </label>

                                  {isChecked && editingCustomCourse.courseType === "Seçmeli Ders" && hasGroups && (
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const currentClassGroups = { ...(editingCustomCourse.classGroups || {}) };
                                          if (isAllGroupsSelected) {
                                            currentClassGroups[cls.id] = [];
                                          } else {
                                            currentClassGroups[cls.id] = [...groupsToRender];
                                          }
                                          setEditingCustomCourse({ ...editingCustomCourse, classGroups: currentClassGroups });
                                        }}
                                        className="flex items-center gap-1.5 px-2 py-1 rounded-lg border transition-all text-[10px] font-extrabold cursor-pointer select-none"
                                        style={{
                                          borderColor: isAllGroupsSelected ? "#ef4444" : "#cbd5e1",
                                          color: isAllGroupsSelected ? "#b91c1c" : "#64748b",
                                          backgroundColor: isAllGroupsSelected ? "#fef2f2" : "#f8fafc"
                                        }}
                                      >
                                        <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${isAllGroupsSelected ? "border-red-500 bg-red-50 text-red-600" : "border-slate-300 bg-white text-transparent"}`}>
                                          <Check className={`w-3 h-3 stroke-[4] ${isAllGroupsSelected ? "text-red-600 block" : "hidden"}`} />
                                        </div>
                                        <span>Ortak Ders</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                                
                                {isChecked && hasGroups && (
                                  <div className="pl-7 pt-1 border-t border-slate-100 mt-1 flex flex-wrap gap-2">
                                    <span className="text-[10px] font-bold text-slate-500 w-full mb-1">Dersin Verileceği Gruplar (İsteğe Bağlı)</span>
                                    {(() => {
                                      const groupsToRenderLocal = groupsToRender;
                                      return groupsToRenderLocal.map(groupName => {
                                        const isGroupChecked = (editingCustomCourse.courseType === "Zorunlu Ders" && isEditingCompulsoryLocked) ? true : classGroupsArray.includes(groupName);
                                        return (
                                          <label key={groupName} className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border cursor-pointer text-[10px] font-bold transition-colors ${isGroupChecked ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                                            <input 
                                              type="checkbox" 
                                              checked={isGroupChecked}
                                              disabled={editingCustomCourse.courseType === "Zorunlu Ders" && isEditingCompulsoryLocked}
                                              onChange={(e) => {
                                                const currentClassGroups = { ...(editingCustomCourse.classGroups || {}) };
                                                let updatedGroups = [...(currentClassGroups[cls.id] || [])];
                                                
                                                if (e.target.checked) {
                                                  updatedGroups.push(groupName);
                                                } else {
                                                  updatedGroups = updatedGroups.filter(g => g !== groupName);
                                                }
                                                
                                                currentClassGroups[cls.id] = updatedGroups;
                                                setEditingCustomCourse({ ...editingCustomCourse, classGroups: currentClassGroups });
                                              }}
                                              className="rounded text-indigo-600 focus:ring-indigo-500/20 w-3 h-3 disabled:opacity-50"
                                            />
                                            {groupName}
                                          </label>
                                        );
                                      });
                                    })()}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingCustomCourse(null)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-colors cursor-pointer shadow-sm shadow-indigo-600/20"
                >
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- ADD COURSE MODAL --- */}
      {isCourseModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsCourseModalOpen(false);
            }
          }}
          id="course-modal-overlay"
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fadeIn"
        >
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto flex flex-col p-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4 shrink-0">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-base">
                  Müfredat ve Ders Atama
                </h3>
              </div>
              <button
                onClick={() => setIsCourseModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {courseError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl flex items-center gap-2 text-xs mb-4">
                <span className="font-semibold">{courseError}</span>
              </div>
            )}

            <form
              onSubmit={handleAddCourse}
              className="space-y-4 text-xs font-semibold text-slate-600"
            >
              <div>
                <label className="block text-slate-700 font-bold mb-1.5">
                  Ders Adı *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Örn: İleri Düzey Organik Kimya"
                  value={courseForm.name}
                  onChange={(e) =>
                    setCourseForm({ ...courseForm, name: e.target.value })
                  }
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />

              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    Ders Kodu *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: KIM-402"
                    value={courseForm.code}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, code: e.target.value })
                    }
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    Sınıf Salonu *
                  </label>
                  {classrooms.length > 0 ? (
                    <select
                      value={courseForm.classroom}
                      onChange={(e) =>
                        setCourseForm({
                          ...courseForm,
                          classroom: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none bg-white text-slate-800"
                    >
                      {[...classrooms]
                        .sort((a, b) =>
                          a.name.localeCompare(b.name, "tr", {
                            numeric: true,
                            sensitivity: "base",
                          }),
                        )
                        .map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name} Salonu
                          </option>
                        ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      placeholder="Örn: 12-A Salonu"
                      value={courseForm.classroom}
                      onChange={(e) =>
                        setCourseForm({
                          ...courseForm,
                          classroom: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none text-slate-800"
                    />
                  )}

                </div>
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1.5">
                  Sorumlu Öğretmen *
                </label>
                <select
                  value={courseForm.teacherId}
                  onChange={(e) =>
                    setCourseForm({ ...courseForm, teacherId: e.target.value })
                  }
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none bg-white text-slate-800"
                  required
                >
                  <option value="">Seçiniz...</option>
                  {teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.name} ({teacher.branch})
                    </option>
                  ))}
                </select>

              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    Öğrenci Sayısı
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="25"
                    value={courseForm.studentCount}
                    onChange={(e) =>
                      setCourseForm({
                        ...courseForm,
                        studentCount: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">
                    Haftalık Takvim Seansı *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: Cuma 14:00 - 16:20"
                    value={courseForm.schedule}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, schedule: e.target.value })
                    }
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />

                </div>
              </div>
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCourseModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl cursor-pointer flex items-center gap-1.5 font-bold shadow-md shadow-indigo-600/10"
                >
                  <Check className="w-4 h-4" />
                  <span>Programı Kesinleştir</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- DELETE CONFIRMATION MODAL --- */}
      {deleteConfirm?.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[100] p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-center text-slate-800 text-lg">
              Emin misiniz?
            </h3>
            <p className="text-center text-sm text-slate-500">
              <span className="font-bold text-slate-700">
                '{deleteConfirm.name}'
              </span>{" "}
              {deleteConfirm.type === "class"
                ? "sınıfını sistemden tamamen kaldırmak istediğinizden emin misiniz? Sınıfa kayıtlı öğrencilerin sınıf haneleri korunur ancak sınıf listesinden çıkarılacaktır."
                : deleteConfirm.type === "elective-pool"
                ? `seçmeli dersini ${deleteConfirm.grade?.replace(". Sınıf", ". Sınıf Seviyesi")} havuzundan tamamen kaldırmak istediğinize emin misiniz? Atandığı tüm şubelerden de temizlenecektir.`
                : deleteConfirm.type === "custom-course"
                ? "dersini silmek istediğinize emin misiniz? Bu işlem atandığı tüm şubelerden ve zaman planlamasından bu dersi tamamen kaldıracaktır."
                : deleteConfirm.type === "custom-course-bulk"
                ? "silmek istediğinize emin misiniz? Bu işlem geri alınamaz ve atandıkları tüm şubelerden bu dersler temizlenecektir."
                : deleteConfirm.type === "custom-course-class"
                ? "şubesinden atamasını kaldırmak istediğinize emin misiniz?"
                : deleteConfirm.type === "custom-course-clear"
                ? "dersini tanımlandığı tüm şubelerden/sınıflardan kaldırmak istediğinize emin misiniz? (Ders havuzunda kalmaya devam edecektir)"
                : "müfredat kaydını sistemden tamamen silmek istediğinizden emin misiniz?"}
            </p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors cursor-pointer"
              >
                İptal
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition-colors cursor-pointer"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- ELECTIVE ASSIGNMENT / CLASS SELECTION MODAL --- */}
      {electiveModalState.isOpen && electiveModalState.course && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[100] p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl max-w-xl w-[95%] max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-500" />
                  Seçmeli Ders Atama
                </h2>
                <button
                  onClick={() =>
                    setElectiveModalState({
                      isOpen: false,
                      course: null,
                      grade: "",
                      hours: 0,
                      hourOptions: [],
                    })
                  }
                  className="w-8 h-8 flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs font-semibold text-slate-500 flex items-center gap-2">
                <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                  Sınıf Seviyesi: {electiveModalState.grade.replace(". Sınıf", "")}
                </span>
                {electiveModalState.course.name}
              </p>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Hours Selection */}
              {electiveModalState.hourOptions.length > 1 && (
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Haftalık Ders Saati
                  </label>
                  <select
                    value={electiveModalState.hours}
                    onChange={(e) =>
                      setElectiveModalState((prev) => ({
                        ...prev,
                        hours: parseInt(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-200 bg-white text-slate-800 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {electiveModalState.hourOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt} Saat
                      </option>
                    ))}
                  </select>
                </div>
              )}

               {/* Classrooms Selection */}
              <div className="space-y-3">
                {(() => {
                  const classesInGrade = (classrooms || []).filter(
                    (c) => c && c.level === electiveModalState.grade,
                  );
                  const classNames = classesInGrade
                    .map((c) => c.name)
                    .filter(Boolean)
                    .join(", ");
                  const isLevelActive = classesInGrade.some(
                    (c) => c && (electiveClassSelections || {})[c.id] !== "none",
                  );

                  if (classesInGrade.length === 0) {
                    return (
                      <div className="text-center p-8 bg-slate-50 border border-slate-100 rounded-2xl">
                        <p className="text-xs text-slate-500 font-semibold mb-3">
                          Bu seviyede ( {electiveModalState.grade} ) hiç sınıf kaydedilmemiş.
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Modülü kapatıp önce "Sınıflar" sekmesinden yeni{" "}
                          {electiveModalState.grade} sınıfı eklemelisiniz.
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-4">
                      <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 transition-all space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="space-y-1 pr-4">
                            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
                              Sınıf Seviyesi Seçimi
                            </span>
                            <h4 className="text-sm font-extrabold text-slate-800">
                              {electiveModalState.grade} Seviyesindeki Tüm Şubeler
                            </h4>
                            <p className="text-xs text-slate-500 leading-relaxed">
                              Tüm şubelere toplu olarak atamak veya kaldırmak için bu seçeneği kullanabilirsiniz.
                            </p>
                          </div>
                          <div className="shrink-0">
                            <label className="relative inline-flex items-center cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={classesInGrade.length > 0 && classesInGrade.every((c) => (electiveClassSelections || {})[c.id] !== "none")}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  const updated = { ...electiveClassSelections };
                                  classesInGrade.forEach((c) => {
                                    if (c) {
                                      updated[c.id] = checked ? "all" : "none";
                                    }
                                  });
                                  setElectiveClassSelections(updated);
                                }}
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                            </label>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                        <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                          Şube Bazlı Seçim
                        </h4>
                        <div className="grid grid-cols-2 gap-3">
                          {classesInGrade.map((c) => {
                            const isClassActive = (electiveClassSelections || {})[c.id] !== "none";
                            return (
                              <label
                                key={c.id}
                                className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer select-none transition-all ${
                                  isClassActive
                                    ? "bg-indigo-50/50 border-indigo-200 text-indigo-900 font-bold"
                                    : "bg-slate-50/30 border-slate-100 text-slate-600 hover:bg-slate-50"
                                }`}
                              >
                                <span className="text-xs">{c.name} Sınıfı</span>
                                <input
                                  type="checkbox"
                                  checked={isClassActive}
                                  onChange={(e) => {
                                    const checked = e.target.checked;
                                    setElectiveClassSelections((prev) => ({
                                      ...prev,
                                      [c.id]: checked ? "all" : "none",
                                    }));
                                  }}
                                  className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                                />
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 shrink-0">
              <button
                onClick={() =>
                  setElectiveModalState({
                    isOpen: false,
                    course: null,
                    grade: "",
                    hours: 0,
                    hourOptions: [],
                  })
                }
                className="px-6 py-2.5 rounded-xl font-bold bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer text-sm"
              >
                İptal
              </button>
              <button
                onClick={saveElectiveSelection}
                className="px-6 py-2.5 rounded-xl font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/20 transition-all hover:-translate-y-0.5 cursor-pointer text-sm"
              >
                Kaydet ve Ata
              </button>
            </div>
          </div>
        </div>
      )}

      {isStudentSelectModalOpen && activeCourseIndexForStudents !== null && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[110] animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-100 animate-scaleUp mx-4">
            <div className="px-6 py-5 bg-gradient-to-r from-indigo-50 to-slate-50 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="text-sm font-black text-slate-800">Seçmeli Ders Öğrenci Yönetimi</h3>
                <p className="text-xs text-indigo-600 font-bold mt-0.5">
                  {classCourses[activeCourseIndexForStudents]?.courseName} ({classForm.name})
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsStudentSelectModalOpen(false);
                  setStudentSearchTerm("");
                }}
                className="p-1 px-2.5 bg-white hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-lg text-sm border border-slate-200/60 font-semibold cursor-pointer"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              {/* Search Bar & Multi-Select Operations */}
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  placeholder="Öğrenci adı ile ara..."
                  value={studentSearchTerm}
                  onChange={(e) => setStudentSearchTerm(e.target.value)}
                  className="flex-1 px-3 py-2 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 rounded-xl text-xs font-semibold bg-slate-50/50"
                />
                
                <button
                  type="button"
                  onClick={() => {
                    const classStudents = students.filter(
                      (s) =>
                        (s.classroom || "") === (classForm.name || "") ||
                        (s.classroom || "").replace(/\s/g, "") === (classForm.name || "").replace(/\s/g, "")
                    );
                    selectAllStudents(classStudents);
                  }}
                  className="px-2.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-[10px] font-black cursor-pointer uppercase transition-colors"
                >
                  Tümünü Seç
                </button>
                <button
                  type="button"
                  onClick={deselectAllStudents}
                  className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-[10px] font-black cursor-pointer uppercase transition-colors"
                >
                  Temizle
                </button>

              </div>
              {/* Checklist Scroll Area */}
              <div className="border border-slate-100 rounded-2xl max-h-[40vh] overflow-y-auto divide-y divide-slate-50 p-1 bg-slate-50/30">
                {(() => {
                  const classStudents = students.filter(
                    (s) =>
                      (s.classroom || "") === (classForm.name || "") ||
                      (s.classroom || "").replace(/\s/g, "") === (classForm.name || "").replace(/\s/g, "")
                  );
                  const filtered = classStudents.filter((s) =>
                    (s.name || "").toLowerCase().includes((studentSearchTerm || "").toLowerCase())
                  );
                  const currentSelectedIds = classCourses[activeCourseIndexForStudents]?.studentIds || [];

                  if (classStudents.length === 0) {
                    return (
                      <div className="p-8 text-center text-xs font-semibold text-slate-400">
                        Bu sınıfa ait ('{classForm.name}') henüz öğrenci kaydı bulunmamaktadır.
                      </div>
                    );
                  }

                  if (filtered.length === 0) {
                    return (
                      <div className="p-8 text-center text-xs font-semibold text-slate-400">
                        Arama kriterlerine uygun öğrenci bulunamadı.
                      </div>
                    );
                  }

                  return filtered.map((st) => {
                    const isChecked = currentSelectedIds.includes(st.id);
                    return (
                      <label
                        key={st.id}
                        className="flex items-center gap-3 px-4 py-2.5 hover:bg-white rounded-xl transition-colors cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleStudentSelected(st.id)}
                          className="w-4 h-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500/20"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-700">{st.name}</p>
                          {st.group && (
                            <p className="text-[10px] text-slate-400 font-semibold">{st.group}</p>
                          )}
                        </div>
                        {isChecked && (
                          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full text-[9px] font-black">
                            EKLENDİ
                          </span>
                        )}
                      </label>
                    );
                  });
                })()}
              </div>
            </div>

            <div className="px-6 py-4.5 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
              <span className="text-[11px] font-bold text-slate-500">
                Seçilen Öğrenci Sayısı: <b className="text-indigo-600 text-xs">{(classCourses[activeCourseIndexForStudents]?.studentIds || []).length}</b>
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsStudentSelectModalOpen(false);
                  setStudentSearchTerm("");
                }}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black shadow-md shadow-indigo-500/10 cursor-pointer transition-all hover:-translate-y-0.5"
              >
                Değişiklikleri Uygula
              </button>
            </div>
          </div>
        </div>
      )}

      

      {teacherAssignmentModal.isOpen && teacherAssignmentModal.courseIndex !== null && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-800 text-base line-clamp-1 mr-2">{teacherAssignmentModal.courseName} - Öğretmen Atama</h3>
              <button onClick={() => {
                setTeacherAssignmentModal({ isOpen: false, courseIndex: null, courseName: "" });
                setTempTeacherToAssign("");
              }} className="p-1 text-slate-400 hover:bg-slate-100 rounded-lg shrink-0">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-3">
              <div className="flex gap-2 items-center">
                <select
                  value={tempTeacherToAssign}
                  onChange={(e) => setTempTeacherToAssign(e.target.value)}
                  className="flex-1 text-xs p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">Öğretmen Seçin</option>
                  {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (!tempTeacherToAssign) return;
                    const idx = teacherAssignmentModal.courseIndex!;
                    const updatedLocal = [...classCourses];
                    const teacher = teachers.find(t => t.id === tempTeacherToAssign);
                    
                    if (!updatedLocal[idx].teacherId || updatedLocal[idx].teacherName === "Öğretmen Atanmadı") {
                      updatedLocal[idx].teacherId = tempTeacherToAssign;
                      updatedLocal[idx].teacherName = teacher ? teacher.name : "";
                    } else if (!updatedLocal[idx].teacherId2) {
                      updatedLocal[idx].teacherId2 = tempTeacherToAssign;
                      updatedLocal[idx].teacherName2 = teacher ? teacher.name : "";
                    } else {
                      // Already has 2 teachers
                      return;
                    }
                    setClassCourses(updatedLocal);
                    setTempTeacherToAssign("");
                  }}
                  disabled={!tempTeacherToAssign || (!!classCourses[teacherAssignmentModal.courseIndex]?.teacherId && !!classCourses[teacherAssignmentModal.courseIndex]?.teacherId2 && classCourses[teacherAssignmentModal.courseIndex]?.teacherName !== "Öğretmen Atanmadı")}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold transition-colors"
                >
                  Ekle
                </button>
              
              </div>

              {/* Sesli Komut ile Öğretmen Atama */}
              <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">Sesli Komut ile Atama</span>
                </div>
                <div className="flex items-center gap-2 bg-indigo-50/50 p-2.5 rounded-2xl border border-indigo-100/50">
                  <button
                    type="button"
                    onClick={() => startSpeechRecognition(teacherAssignmentModal.courseIndex!)}
                    className={`flex items-center justify-center w-9 h-9 rounded-xl transition-all cursor-pointer ${
                      isListening
                        ? "bg-rose-500 text-white animate-pulse"
                        : "bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-105"
                    }`}
                    title="Sesli komutla öğretmen ata"
                  >
                    {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-bold text-slate-700 truncate">
                      {isListening ? "Sizi dinliyorum..." : "Mikrofona tıklayıp konuşun"}
                    </p>
                    <p className="text-[9px] text-slate-500 truncate leading-tight">
                      {voiceFeedback || 'Örn: "Ahmet Yılmaz" veya "Zeynep Kaya ve Emre Can"'}
                    </p>
                  </div>
                </div>
                <p className="text-[9px] text-amber-600 font-bold bg-amber-50 p-1.5 rounded-lg border border-amber-100 leading-tight">
                  💡 <b>İpucu:</b> Iframe kısıtlamaları nedeniyle mikrofon çalışmazsa, lütfen bu sayfayı sağ üstteki <b>"Yeni Sekmede Aç"</b> butonu ile yeni sekmede açın.
                </p>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-2 mt-4">
                <h4 className="text-[11px] font-bold text-slate-500">Atanan Öğretmenler:</h4>
                <div className="space-y-1.5">
                  {classCourses[teacherAssignmentModal.courseIndex]?.teacherName && classCourses[teacherAssignmentModal.courseIndex]?.teacherName !== "Öğretmen Atanmadı" && (
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
                      <span>{classCourses[teacherAssignmentModal.courseIndex]?.teacherName}</span>
                      <button
                        onClick={() => {
                          const idx = teacherAssignmentModal.courseIndex!;
                          const updatedLocal = [...classCourses];
                          
                          if (updatedLocal[idx].teacherId2) {
                            updatedLocal[idx].teacherId = updatedLocal[idx].teacherId2!;
                            updatedLocal[idx].teacherName = updatedLocal[idx].teacherName2!;
                            delete updatedLocal[idx].teacherId2;
                            delete updatedLocal[idx].teacherName2;
                          } else {
                            updatedLocal[idx].teacherId = "";
                            updatedLocal[idx].teacherName = "Öğretmen Atanmadı";
                          }
                          setClassCourses(updatedLocal);
                        }}
                        className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  {classCourses[teacherAssignmentModal.courseIndex]?.teacherName2 && (
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
                      <span>{classCourses[teacherAssignmentModal.courseIndex]?.teacherName2}</span>
                      <button
                        onClick={() => {
                          const idx = teacherAssignmentModal.courseIndex!;
                          const updatedLocal = [...classCourses];
                          delete updatedLocal[idx].teacherId2;
                          delete updatedLocal[idx].teacherName2;
                          setClassCourses(updatedLocal);
                        }}
                        className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  {(!classCourses[teacherAssignmentModal.courseIndex]?.teacherName || classCourses[teacherAssignmentModal.courseIndex]?.teacherName === "Öğretmen Atanmadı") && (
                    <div className="text-xs text-slate-400 italic">Henüz öğretmen atanmadı.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      
      {/* Sınıf Oluşturma/Düzenleme Modal */}
      {isClassroomModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <School className="w-5 h-5 text-indigo-500" />
                {editingClassId ? "Sınıf Düzenle" : "Yeni Sınıf Oluştur"}
              </h3>
              <button
                onClick={() => setIsClassroomModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-1.5 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleAddClass} className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Sınıf Seviyesi *</label>
                  <select
                    value={classForm.level}
                    onChange={(e) => handleLevelChangeInModal(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none bg-slate-50 text-slate-800 text-sm font-bold"
                  >
                    <option value="9. Sınıf">9. Sınıf</option>
                    <option value="10. Sınıf">10. Sınıf</option>
                    <option value="11. Sınıf">11. Sınıf</option>
                    <option value="12. Sınıf">12. Sınıf</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Şube (Örn: A, B) *</label>
                  <input
                    type="text"
                    required
                    maxLength={5}
                    value={getBranchLetter(classForm.name)}
                    onChange={(e) => handleBranchNameChange(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none bg-white text-slate-800 text-sm font-bold uppercase"
                    placeholder="A"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Sınıf İçi Gruplar</label>
                <div className="flex flex-wrap gap-2">
                  {["SAY", "EA", "SÖZ", "DİL"].map((groupName) => {
                    const isChecked = classForm.groups.includes(groupName);
                    return (
                      <label
                        key={groupName}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl cursor-pointer border transition-colors ${
                          isChecked ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            let newGroups = [...classForm.groups];
                            if (e.target.checked) {
                              newGroups.push(groupName);
                            } else {
                              newGroups = newGroups.filter(g => g !== groupName);
                            }
                            setClassForm({ ...classForm, groups: newGroups });
                          }}
                          className="rounded text-indigo-600 focus:ring-indigo-500/20 w-3.5 h-3.5"
                        />
                        <span className="text-xs font-bold">{groupName}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Müdür Yardımcısı</label>
                <select
                  value={classForm.vicePrincipal}
                  onChange={(e) => setClassForm({ ...classForm, vicePrincipal: e.target.value })}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none bg-white text-slate-800 text-sm font-medium"
                >
                  <option value="">Seçiniz...</option>
                  {teachers.filter((t) => t.adminRole === "Müdür Yardımcısı").map((t) => (
                    <option key={t.id} value={t.name}>{t.name}</option>
                  ))}
                  {teachers.filter(t => t.adminRole !== "Müdür Yardımcısı").map((t) => (
                    <option key={t.id} value={t.name}>{t.name} (Öğr.)</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Rehber Öğretmen</label>
                  <select
                    value={classForm.advisorTeacherId}
                    onChange={(e) => setClassForm({ ...classForm, advisorTeacherId: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none bg-white text-slate-800 text-sm font-medium"
                  >
                    <option value="">Seçiniz...</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Okul PDR</label>
                  <select
                    value={classForm.counselorTeacherId}
                    onChange={(e) => setClassForm({ ...classForm, counselorTeacherId: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none bg-white text-slate-800 text-sm font-medium"
                  >
                    <option value="">Seçiniz...</option>
                    {teachers.filter(t => {
                      const b = t.branch.toLocaleLowerCase('tr-TR').trim();
                      return b === "rehberlik" || b === "rehber öğretmen" || b === "pdr";
                    }).map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsClassroomModalOpen(false)}
                  className="px-5 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded-xl shadow-md shadow-indigo-600/20 transition-all flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  {editingClassId ? "Güncelle" : "Oluştur"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {notification && (
        <div
          id="course-toast-notification"
          className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl flex items-center gap-3 text-xs shadow-md animate-fadeIn fixed bottom-6 right-6 z-50"
        >
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
          <span className="font-bold">{notification}</span>
        </div>
      )}
    </div>
  );
}
