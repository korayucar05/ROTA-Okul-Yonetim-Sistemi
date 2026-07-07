import React, { useState, useRef, useMemo } from "react";
import {
  Sparkles,
  Columns,
  Printer,
  Trash2,
  FileText,
  Eye,
  Settings,
  LayoutGrid,
  Image as ImageIcon,
  Upload,
  ArrowUp,
  ArrowDown,
  X,
  BookOpen,
  GraduationCap,
  Award,
  Check,
  HelpCircle,
  Calendar
} from "lucide-react";

// Müfredat Veritabanı (Milli Eğitim Bakanlığı Müfredat Şablonu)
const CURRICULUM_DATA = {
  gradeLevels: ["9. Sınıf", "10. Sınıf", "11. Sınıf", "12. Sınıf"],
  courses: ["Matematik", "Fizik", "Kimya", "Biyoloji", "Türk Dili ve Edebiyatı"],
  units: {
    "Matematik": [
      {
        id: "mat_u1",
        name: "Mantık ve Kümeler",
        topics: [
          {
            id: "mat_t1_1",
            name: "Önermeler ve Bileşik Önermeler",
            objectives: [
              "9.1.1.1. Önermeyi, önermenin doğruluk değerini açıklar.",
              "9.1.1.2. Bileşik önermeyi açıklar, ve, veya, ya da bağlaçlarını kullanır.",
              "9.1.1.3. Koşullu önermeyi (ise) ve iki yönlü koşullu önermeyi (ancak ve ancak) açıklar.",
              "9.1.1.4. Her ve bazı niceleyicilerini örneklerle açıklar."
            ]
          },
          {
            id: "mat_t1_2",
            name: "Kümelerde Temel Kavramlar",
            objectives: [
              "9.1.2.1. Kümeler ile ilgili temel kavramları açıklar.",
              "9.1.2.2. Alt küme kavramını ve özelliklerini açıklar.",
              "9.1.2.3. İki kümenin eşitliğini açıklar."
            ]
          },
          {
            id: "mat_t1_3",
            name: "Kümelerde İşlemler",
            objectives: [
              "9.1.3.1. Kümelerde birleşim, kesişim, fark, tümleme işlemlerini yapar.",
              "9.1.3.2. Kümelerde işlemleri kullanarak problem çözer."
            ]
          }
        ]
      },
      {
        id: "mat_u2",
        name: "Sayılar ve Cebir",
        topics: [
          {
            id: "mat_t2_1",
            name: "Sayı Kümeleri",
            objectives: [
              "9.2.1.1. Sayı kümelerini birbiriyle ilişkilendirir.",
              "9.2.1.2. Doğal sayılar, tam sayılar ve rasyonel sayılarda işlem yapar."
            ]
          },
          {
            id: "mat_t2_2",
            name: "Bölünebilme Kuralları",
            objectives: [
              "9.2.2.1. Tam sayılarda bölünebilme kurallarını açıklar ve uygular.",
              "9.2.2.2. EBOB ve EKOK kavramlarını açıklar, problemleri çözer."
            ]
          }
        ]
      },
      {
        id: "mat_u3",
        name: "Fonksiyonlar",
        topics: [
          {
            id: "mat_t3_1",
            name: "Fonksiyon Kavramı ve Gösterimi",
            objectives: [
              "10.2.1.1. Fonksiyon kavramını günlük hayattan örneklerle açıklar.",
              "10.2.1.2. Fonksiyonların tanım, değer ve görüntü kümelerini belirler.",
              "10.2.1.3. Fonksiyonların grafiklerini çizer ve yorumlar."
            ]
          }
        ]
      }
    ],
    "Fizik": [
      {
        id: "fiz_u1",
        name: "Fizik Bilimine Giriş",
        topics: [
          {
            id: "fiz_t1_1",
            name: "Fiziğin Uygulama Alanları ve Alt Dalları",
            objectives: [
              "9.1.1.1. Fizik biliminin önemini ve diğer disiplinlerle ilişkisini açıklar.",
              "9.1.1.2. Fiziğin alt dallarını (mekanik, optik, termodinamik, nükleer fizik vb.) sınıflandırır."
            ]
          },
          {
            id: "fiz_t1_2",
            name: "Fiziksel Niceliklerin Sınıflandırılması",
            objectives: [
              "9.1.2.1. Temel ve türetilmiş büyüklükleri ayırt eder.",
              "9.1.2.2. Skaler ve vektörel büyüklükleri örneklerle açıklar."
            ]
          }
        ]
      },
      {
        id: "fiz_u2",
        name: "Madde ve Özellikleri",
        topics: [
          {
            id: "fiz_t2_1",
            name: "Kütle, Hacim ve Özkütle",
            objectives: [
              "9.2.1.1. Maddelerin ayırt edici özelliklerini açıklar.",
              "9.2.1.2. Özkütleyi tanımlar ve kütle-hacim grafiğini yorumlar."
            ]
          }
        ]
      }
    ],
    "Kimya": [
      {
        id: "kim_u1",
        name: "Kimya Bilimi",
        topics: [
          {
            id: "kim_t1_1",
            name: "Simyadan Kimyaya",
            objectives: [
              "9.1.1.1. Simya ile kimya bilimi arasındaki temel farkları açıklar.",
              "9.1.1.2. Kimya bilimine katkı sağlayan önemli simyacıları ve kimyacıları tanır."
            ]
          }
        ]
      }
    ],
    "Biyoloji": [
      {
        id: "biy_u1",
        name: "Yaşam Bilimi Biyoloji",
        topics: [
          {
            id: "biy_t1_1",
            name: "Canlıların Ortak Özellikleri",
            objectives: [
              "9.1.1.1. Canlıların hücresel yapı, beslenme, solunum, büyüme ve üreme gibi ortak özelliklerini açıklar."
            ]
          }
        ]
      }
    ],
    "Türk Dili ve Edebiyatı": [
      {
        id: "edb_u1",
        name: "Edebiyata Giriş",
        topics: [
          {
            id: "edb_t1_1",
            name: "Edebiyatın Bilimlerle İlişkisi",
            objectives: [
              "9.1.1.1. Edebiyatın tarih, coğrafya, psikoloji ve sosyoloji ile ilişkisini yorumlar."
            ]
          }
        ]
      }
    ]
  } as Record<string, { id: string; name: string; topics: { id: string; name: string; objectives: string[] }[] }[]>
};

interface QuestionImage {
  id: string;
  dataUrl: string;
  name: string;
  page?: number;
  aspectRatio?: number;
}

function getPaginatedList(imagesList: QuestionImage[], colCount: number, spacing: number): QuestionImage[] {
  const margin = 6;
  const printableWidth = 210 - (2 * margin);
  const gap = colCount === 3 ? 1 : 8;
  const colWidth = (printableWidth - (colCount - 1) * gap) / colCount;

  let currentPage = 1;
  let colHeights = Array(colCount).fill(0);

  return imagesList.map((img) => {
    const ratio = img.aspectRatio || 0.75;
    const imgHeightMm = colWidth * ratio;
    // vertical extra height in mm: padding inside card + question index tag + questionSpacing
    const extraHeightMm = 12 + spacing;
    const totalItemHeight = imgHeightMm + extraHeightMm;

    const pageMaxColHeight = currentPage === 1 ? 257 : 272;

    let assignedColIndex = -1;
    for (let c = 0; c < colCount; c++) {
      if (colHeights[c] + totalItemHeight <= pageMaxColHeight) {
        assignedColIndex = c;
        break;
      }
    }

    if (assignedColIndex === -1) {
      currentPage += 1;
      colHeights = Array(colCount).fill(0);
      assignedColIndex = 0; // place in the first column of the new page
    }

    colHeights[assignedColIndex] += totalItemHeight;

    return {
      ...img,
      page: currentPage
    };
  });
}

export default function TestExamPreparer() {
  const [images, setImages] = useState<QuestionImage[]>([]);
  const [columnCount, setColumnCount] = useState<2 | 3>(2);
  const [questionSpacing, setQuestionSpacing] = useState<number>(5); // Default 5 mm, adjustable up to 10 mm
  const [pageLimit, setPageLimit] = useState<number>(1); // Manual page count addition
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Drag and Drop States
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverPageId, setDragOverPageId] = useState<number | null>(null);
  const [dragOverImgId, setDragOverImgId] = useState<string | null>(null);

  // Çalışma Sayfası Oluştur Modal states
  const [isCreateTestModalOpen, setIsCreateTestModalOpen] = useState(false);
  const [selectedGrade, setSelectedGrade] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedUnitId, setSelectedUnitId] = useState("");
  const [selectedTopicId, setSelectedTopicId] = useState("");
  const [selectedObjective, setSelectedObjective] = useState("");

  // Active study sheet details that will show up on the A4 page
  const [activeTestDetails, setActiveTestDetails] = useState<{
    grade: string;
    course: string;
    unitName: string;
    topicName: string;
    objective: string;
  } | null>(null);

  const paginatedImages = useMemo(() => {
    return getPaginatedList(images, columnCount, questionSpacing);
  }, [images, columnCount, questionSpacing]);

  // Layout parameters matching the exact user requests
  // "3 sütunlu bir testte Sütunlar arası mesafe 4 mm değil 1 mm olsun."
  // "2 sütun hazırlanacak testlerde iki sütun arasındaki mesafe 8 mm olsun."
  const columnGapStr = columnCount === 3 ? "1mm" : "8mm";
  const leftRightMarginStr = "6mm"; // Minimum margins to maximize width
  const firstPageTopSpaceStr = "30mm"; // 3 cm top space on first page
  const otherPageTopSpaceStr = "15mm"; // 1.5 cm top space on subsequent pages

  // Handle image import (multi-select supported)
  const handleImageImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const fileList: File[] = Array.from(files);
    const newImagesPromises = fileList.map((file: File) => {
      return new Promise<QuestionImage>((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          const dataUrl = (event.target?.result as string) || "";
          const imgObj = new Image();
          imgObj.onload = () => {
            const width = imgObj.width;
            const height = imgObj.height;
            const ratio = width > 0 ? height / width : 0.75;
            resolve({
              id: "img_" + Math.random().toString(36).substr(2, 9),
              dataUrl: dataUrl,
              name: file.name,
              aspectRatio: ratio,
              page: 1
            });
          };
          imgObj.onerror = () => {
            resolve({
              id: "img_" + Math.random().toString(36).substr(2, 9),
              dataUrl: dataUrl,
              name: file.name,
              aspectRatio: 0.75,
              page: 1
            });
          };
          imgObj.src = dataUrl;
        };
        reader.readAsDataURL(file);
      });
    });

    Promise.all(newImagesPromises).then((newImages) => {
      setImages((prev) => [...prev, ...newImages]);
      if (fileInputRef.current) fileInputRef.current.value = "";
    });
  };

  // Delete a single question image
  const handleDeleteImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  // Move image to another page
  const moveToPage = (id: string, newPageNum: number) => {
    setImages((prev) => {
      const draggedImg = prev.find((img) => img.id === id);
      if (!draggedImg) return prev;

      const withoutDragged = prev.filter((img) => img.id !== id);
      const paginatedRest = getPaginatedList(withoutDragged, columnCount, questionSpacing);
      const targetPageImages = paginatedRest.filter((img) => img.page === newPageNum);

      if (targetPageImages.length === 0) {
        const firstAfterIdx = paginatedRest.findIndex((img) => img.page > newPageNum);
        if (firstAfterIdx === -1) {
          return [...withoutDragged, draggedImg];
        } else {
          const copy = [...withoutDragged];
          copy.splice(firstAfterIdx, 0, draggedImg);
          return copy;
        }
      } else {
        const lastImgOnPage = targetPageImages[targetPageImages.length - 1];
        const lastIdxGlobal = withoutDragged.findIndex((img) => img.id === lastImgOnPage.id);
        const copy = [...withoutDragged];
        copy.splice(lastIdxGlobal + 1, 0, draggedImg);
        return copy;
      }
    });
  };

  // Delete page safely
  const handleDeletePage = (pageNum: number) => {
    setPageLimit((prev) => Math.max(1, prev - 1));
  };

  // Reorder: Move up
  const moveUp = (index: number) => {
    if (index === 0) return;
    setImages((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[index - 1];
      copy[index - 1] = temp;
      return copy;
    });
  };

  // Reorder: Move down
  const moveDown = (index: number) => {
    if (index === images.length - 1) return;
    setImages((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[index + 1];
      copy[index + 1] = temp;
      return copy;
    });
  };

  // Drag and Drop Logic
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", id);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverPageId(null);
    setDragOverImgId(null);
  };

  const handleDragOverPage = (e: React.DragEvent, pageNum: number) => {
    e.preventDefault();
    if (draggedId !== null) {
      setDragOverPageId(pageNum);
    }
  };

  const handleDragLeavePage = () => {
    setDragOverPageId(null);
  };

  const handleDropOnPage = (e: React.DragEvent, targetPageNum: number) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData("text/plain") || draggedId;
    if (!sourceId) return;

    setImages((prev) => {
      const draggedImg = prev.find((img) => img.id === sourceId);
      if (!draggedImg) return prev;

      // Filter out dragged
      const withoutDragged = prev.filter((img) => img.id !== sourceId);
      const paginatedRest = getPaginatedList(withoutDragged, columnCount, questionSpacing);
      const targetPageImages = paginatedRest.filter((img) => img.page === targetPageNum);

      if (targetPageImages.length === 0) {
        const firstAfterIdx = paginatedRest.findIndex((img) => img.page > targetPageNum);
        if (firstAfterIdx === -1) {
          return [...withoutDragged, draggedImg];
        } else {
          const copy = [...withoutDragged];
          copy.splice(firstAfterIdx, 0, draggedImg);
          return copy;
        }
      } else {
        const lastImgOnPage = targetPageImages[targetPageImages.length - 1];
        const lastIdxGlobal = withoutDragged.findIndex((img) => img.id === lastImgOnPage.id);
        const copy = [...withoutDragged];
        copy.splice(lastIdxGlobal + 1, 0, draggedImg);
        return copy;
      }
    });

    handleDragEnd();
  };

  const handleDragOverImg = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    if (draggedId !== null && draggedId !== id) {
      setDragOverImgId(id);
    }
  };

  const handleDragLeaveImg = () => {
    setDragOverImgId(null);
  };

  const handleDropOnImg = (e: React.DragEvent, targetImgId: string, targetPageNum: number) => {
    e.preventDefault();
    e.stopPropagation();
    const sourceId = e.dataTransfer.getData("text/plain") || draggedId;
    if (!sourceId || sourceId === targetImgId) return;

    setImages((prev) => {
      const draggedImg = prev.find((img) => img.id === sourceId);
      if (!draggedImg) return prev;

      const withoutDragged = prev.filter((img) => img.id !== sourceId);
      const targetIdx = withoutDragged.findIndex((img) => img.id === targetImgId);
      if (targetIdx === -1) return prev;

      const copy = [...withoutDragged];
      copy.splice(targetIdx, 0, draggedImg);
      return copy;
    });

    handleDragEnd();
  };

  // Cascading state change handlers for curriculum selection
  const handleCourseChange = (course: string) => {
    setSelectedCourse(course);
    setSelectedUnitId("");
    setSelectedTopicId("");
    setSelectedObjective("");
  };

  const handleUnitChange = (unitId: string) => {
    setSelectedUnitId(unitId);
    setSelectedTopicId("");
    setSelectedObjective("");
  };

  const handleTopicChange = (topicId: string) => {
    setSelectedTopicId(topicId);
    setSelectedObjective("");
  };

  // Submit new worksheet metadata
  const handleCreateTestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const courseUnits = CURRICULUM_DATA.units[selectedCourse] || [];
    const unitObj = courseUnits.find(u => u.id === selectedUnitId);
    const unitName = unitObj ? unitObj.name : "";
    
    const topicObj = unitObj ? unitObj.topics.find(t => t.id === selectedTopicId) : null;
    const topicName = topicObj ? topicObj.name : "";

    setActiveTestDetails({
      grade: selectedGrade,
      course: selectedCourse,
      unitName,
      topicName,
      objective: selectedObjective
    });

    setIsCreateTestModalOpen(false);
  };

  const handlePrint = () => {
    window.focus();
    window.print();
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* CSS stylesheet optimized for clean, precise A4 layout with dynamic page and column flow */}
      <style>{`
        /* Screen & Interactive Preview Styles */
        .test-multi-columns {
          display: block !important;
          column-fill: auto !important;
          column-rule: 0.5pt solid #000 !important;
          width: 100% !important;
        }

        .print-break-inside-avoid {
          break-inside: avoid-column !important;
          page-break-inside: avoid !important;
        }

        /* Screen only page border transitions */
        .a4-print-page {
          transition: transform 0.2s, box-shadow 0.2s;
        }

        @media print {
          html, body, #root, [class*="h-screen"], [class*="overflow-hidden"], main, .flex-1, [class*="flex-col"], [class*="h-full"] {
            height: auto !important;
            min-height: 0 !important;
            overflow: visible !important;
            max-height: none !important;
            position: relative !important;
          }

          body {
            background: white !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          body * {
            visibility: hidden;
          }
          #print-area-wrapper, #print-area-wrapper * {
            visibility: visible;
          }
          #print-area-wrapper {
            position: absolute;
            left: 0;
            top: 0;
            width: 210mm !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            box-shadow: none !important;
            border: none !important;
          }

          /* A4 physical print bounds */
          .a4-print-page {
            width: 210mm !important;
            height: 297mm !important;
            page-break-after: always !important;
            break-after: page !important;
            box-shadow: none !important;
            border: none !important;
            margin: 0 !important;
            box-sizing: border-box !important;
            background: white !important;
            position: relative !important;
            overflow: hidden !important;
          }

          /* Set A4 Dimensions & Left/Right Margins to be exactly 0 so custom padding rules apply with 100% accuracy */
          @page {
            size: A4 portrait;
            margin: 0mm !important;
          }

          /* Printable multi-column setup */
          .test-multi-columns {
            display: block !important;
            column-fill: auto !important;
            column-rule: 0.5pt solid #000 !important;
            width: 100% !important;
          }

          .print-break-inside-avoid {
            break-inside: avoid-column !important;
            page-break-inside: avoid !important;
          }

          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Main banner */}
      <div className="bg-gradient-to-r from-orange-500 to-amber-600 rounded-3xl p-6 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 no-print">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-white/20 px-2.5 py-1 rounded-full text-xs font-bold tracking-wider uppercase">Çalışma Sayfası Hazırlama</span>
            <span className="bg-amber-400 text-amber-950 px-2.5 py-1 rounded-full text-xs font-black">Resimli Soru Entegrasyonu</span>
          </div>
          <h1 className="text-3xl font-black tracking-tight">Görsel Çalışma Sayfası Tasarımcısı</h1>
          <p className="text-white/80 text-sm max-w-xl">
            Soru resimlerinizi (JPG/PNG) yükleyin. Sistem, bunları otomatik olarak numaralandırır ve A4 boyutunda en boy oranını koruyarak 2 veya 3 sütunlu yerleştirir.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 self-stretch md:self-auto">
          <button
            onClick={() => setIsCreateTestModalOpen(true)}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-amber-400 text-amber-950 hover:bg-amber-300 font-black px-5 py-3 rounded-xl transition-all cursor-pointer shadow-md hover:-translate-y-0.5 active:translate-y-0 text-sm"
          >
            <Sparkles className="w-4 h-4" /> Çalışma Sayfası Şablonu
          </button>
          <button
            onClick={handlePrint}
            disabled={images.length === 0}
            className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-white text-orange-600 hover:bg-orange-50 disabled:opacity-50 disabled:hover:bg-white font-black px-5 py-3 rounded-xl transition-all cursor-pointer shadow-md hover:-translate-y-0.5 active:translate-y-0 text-sm"
          >
            <Printer className="w-4 h-4" /> Yazdır / PDF Kaydet
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start no-print">
        {/* LEFT COLUMN: Controls & Upload Managers */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Settings & Layout Panel */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-5">
            <div className="flex items-center gap-2 font-bold text-slate-800 border-b border-slate-100 pb-3">
              <Settings className="w-4 h-4 text-orange-500" />
              <span>Sütun & Mesafe Ayarları</span>
            </div>

            <div className="space-y-4">
              {/* Column Count Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Sütun Düzeni</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setColumnCount(2)}
                    className={`flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-xs transition-all border cursor-pointer ${
                      columnCount === 2
                        ? "bg-orange-50 border-orange-200 text-orange-700 shadow-xs"
                        : "bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <Columns className="w-4 h-4" /> 2 Sütun (8 mm Boşluk)
                  </button>
                  <button
                    onClick={() => setColumnCount(3)}
                    className={`flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-xs transition-all border cursor-pointer ${
                      columnCount === 3
                        ? "bg-orange-50 border-orange-200 text-orange-700 shadow-xs"
                        : "bg-slate-50 border-slate-100 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4" /> 3 Sütun (1 mm Boşluk)
                  </button>
                </div>
              </div>

              {/* Question Spacing Slider */}
              <div className="pt-2 border-t border-slate-100">
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Soru Boşluğu (Mesafe)</label>
                  <span className="text-xs font-black text-orange-600 bg-orange-50 px-2 py-0.5 rounded">{questionSpacing} mm</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  step="1"
                  value={questionSpacing}
                  onChange={(e) => setQuestionSpacing(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-orange-500"
                />
                <span className="text-[10px] text-slate-400 block mt-1">İki soru arasındaki dikey boşluğu 1 mm ile 10 mm arasında ayarlar.</span>
              </div>

              {/* Layout info specifications */}
              <div className="p-4 rounded-xl bg-orange-50/50 border border-orange-100 space-y-2">
                <span className="text-[10px] bg-orange-100 text-orange-800 font-bold px-1.5 py-0.5 rounded uppercase">Mesafe Kuralları</span>
                <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li><strong>Sütun Aralığı:</strong> {columnCount === 3 ? "3 Sütun için 1 mm" : "2 Sütun için 8 mm"} uygulandı.</li>
                  <li><strong>Sütun Çizgisi:</strong> Sütunlar arasında ayırıcı dikey siyah çizgi gösterilir.</li>
                  <li><strong>Soru Geçişi:</strong> Sütunlar dengelenmek yerine, 1. sütun dolduktan sonra sırayla 2. ve 3. sütuna geçilir.</li>
                  <li><strong>Soru Boşluğu:</strong> İki soru arasındaki dikey mesafe <strong>{questionSpacing} mm</strong> olarak ayarlıdır.</li>
                  <li><strong>İlk Sayfa:</strong> Üstte tam <strong>3 cm (30 mm)</strong> boşluk bırakılır.</li>
                  <li><strong>Diğer Sayfalar:</strong> Üstte tam <strong>1.5 cm (15 mm)</strong> boşluk bırakılır.</li>
                  <li><strong>Kenar Boşlukları:</strong> Maksimum genişlik için sol ve sağ kenarlar <strong>6 mm</strong>'ye ayarlandı.</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Soru Resimlerini İçe Aktar (Import Image Area) */}
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs space-y-4">
            <div className="flex items-center gap-2 font-bold text-slate-800 border-b border-slate-100 pb-3">
              <ImageIcon className="w-4 h-4 text-orange-500" />
              <span>Soru Resimlerini İçe Aktar</span>
            </div>

            <div className="space-y-4">
              {/* File upload trigger */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-200 hover:border-orange-400 rounded-2xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors bg-slate-50/50 hover:bg-orange-50/10"
              >
                <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center text-orange-500">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-center">
                  <span className="text-xs font-bold text-slate-700 block">Soru Resimlerini Seçin</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Çoklu JPG veya PNG seçebilirsiniz</span>
                </div>
                <input
                  type="file"
                  multiple
                  accept="image/png, image/jpeg, image/jpg"
                  ref={fileInputRef}
                  onChange={handleImageImport}
                  className="hidden"
                />
              </div>

              {/* Uploaded image list manager / reorder */}
              {images.length > 0 && (
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Yüklenen Sorular ({images.length})</span>
                  <div className="space-y-1.5">
                    {paginatedImages.map((img, idx) => (
                      <div key={img.id} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                        <div className="flex items-center gap-2 truncate flex-1">
                          <span className="font-black text-orange-600 bg-orange-50 w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[10px]">
                            {idx + 1}
                          </span>
                          <span className="truncate font-semibold text-slate-700 max-w-[120px]">{img.name}</span>
                          <span className="shrink-0 bg-orange-100 text-orange-800 text-[9px] font-extrabold px-1.5 py-0.5 rounded-md">
                            Sayfa {img.page || 1}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveUp(idx)}
                            disabled={idx === 0}
                            className="p-1 hover:bg-slate-200 rounded text-slate-500 disabled:opacity-30 cursor-pointer"
                            title="Sırayı Yukarı Taşı"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveDown(idx)}
                            disabled={idx === images.length - 1}
                            className="p-1 hover:bg-slate-200 rounded text-slate-500 disabled:opacity-30 cursor-pointer"
                            title="Sırayı Aşağı Taşı"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteImage(img.id)}
                            className="p-1 hover:bg-red-50 hover:text-red-600 rounded text-slate-400 cursor-pointer ml-1"
                            title="Soruyu Sil"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Interactive live virtual A4 preview */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-4 rounded-2xl border border-slate-100 shadow-xs">
            <div className="flex items-center gap-2">
              <Eye className="w-5 h-5 text-orange-500 animate-pulse" />
              <div>
                <h2 className="font-extrabold text-slate-800 text-sm">A4 Canlı Baskı Ön İzlemesi</h2>
                <p className="text-[10px] text-slate-400 font-medium">Baskıda görünecek gerçek sayfa düzeni</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPageLimit((prev) => prev + 1)}
                className="flex items-center gap-1.5 bg-orange-100 hover:bg-orange-200 text-orange-700 font-black px-3.5 py-1.5 rounded-xl transition-all cursor-pointer text-[10px]"
              >
                <Sparkles className="w-3.5 h-3.5" /> Yeni Sayfa Ekle
              </button>
            </div>
          </div>

          {/* Virtual A4 Canvas Container */}
          <div className="bg-slate-800 rounded-3xl p-6 shadow-inner space-y-6 overflow-x-auto flex flex-col items-center">
            
            {/* Helpful draggable tip */}
            <div className="w-full max-w-[210mm] text-center bg-slate-900/60 text-orange-200 border border-orange-500/30 rounded-xl p-3 text-[10px] leading-relaxed no-print">
              💡 <strong>Hızlı İpucu:</strong> Soruları sayfalar arasında serbestçe <strong>sürükleyip bırakabilir</strong>, 
              dikey sırasını değiştirebilir veya kartlardaki <strong>ok tuşlarını (← / →)</strong> kullanarak sayfalar arası aktarabilirsiniz.
            </div>

            <div id="print-area-wrapper" className="flex flex-col gap-8 w-full items-center">
              {Array.from({ length: Math.max(pageLimit, ...paginatedImages.map(img => img.page || 1)) }).map((_, pageIdx) => {
                const pageNum = pageIdx + 1;
                const pageImages = paginatedImages.filter((img) => (img.page || 1) === pageNum);
                const isFirstPage = pageNum === 1;
                const topPadding = isFirstPage ? "30mm" : "15mm";
                const bottomPadding = "10mm";
                const colHeight = isFirstPage ? "257mm" : "272mm"; // 297mm - top padding - 10mm bottom margin

                return (
                  <div
                    key={pageNum}
                    className={`a4-print-page bg-white text-black shadow-2xl relative border ${
                      dragOverPageId === pageNum
                        ? "border-orange-500 ring-4 ring-orange-500/20 bg-orange-50/5"
                        : "border-slate-200/50"
                    } rounded-2xl print:rounded-none print:border-none print:shadow-none shrink-0`}
                    style={{
                      width: "210mm",
                      height: "297mm",
                      paddingLeft: leftRightMarginStr,
                      paddingRight: leftRightMarginStr,
                      paddingTop: topPadding,
                      paddingBottom: bottomPadding,
                      boxSizing: "border-box"
                    }}
                    onDragOver={(e) => handleDragOverPage(e, pageNum)}
                    onDragLeave={handleDragLeavePage}
                    onDrop={(e) => handleDropOnPage(e, pageNum)}
                  >
                    {/* Page tag / delete button (no-print) */}
                    <div className="absolute top-2 right-4 text-[9px] font-black text-slate-400 select-none no-print uppercase tracking-widest flex items-center gap-2 z-20">
                      <span className="bg-slate-100 px-2 py-0.5 rounded-full">Sayfa {pageNum}</span>
                      {pageNum > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeletePage(pageNum)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded transition-colors cursor-pointer"
                          title="Bu sayfayı sil"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {/* Top margin rule guide line (no-print) */}
                    <div 
                      className="absolute left-0 right-0 border-b border-dashed border-orange-200/60 flex items-center justify-center pointer-events-none no-print z-10"
                      style={{ height: topPadding, top: 0 }}
                    >
                      <span className="text-[8px] font-extrabold text-orange-500/80 bg-white/95 px-2 py-0.5 rounded shadow-2xs">
                        {isFirstPage ? "İlk Sayfa Üst Boşluğu (30 mm)" : "Üst Boşluk (15 mm)"}
                      </span>
                    </div>

                    {/* Bottom margin rule guide line (no-print) */}
                    <div 
                      className="absolute left-0 right-0 border-t border-dashed border-blue-200/60 flex items-center justify-center pointer-events-none no-print z-10"
                      style={{ height: bottomPadding, bottom: 0 }}
                    >
                      <span className="text-[8px] font-extrabold text-blue-500/80 bg-white/95 px-2 py-0.5 rounded shadow-2xs">
                        Alt Sınır (Sınırına Kadar 10 mm Soru Sığabilir)
                      </span>
                    </div>

                    <div className="h-full relative flex flex-col justify-between">
                      <div>
                        {/* Çalışma Sayfası Künyesi / Başlık Bilgisi - SCREEN ONLY (no-print as requested) */}
                        {isFirstPage && activeTestDetails && (
                          <div className="mb-4 p-3.5 border-2 border-slate-800 rounded-xl text-xs leading-tight font-sans relative bg-slate-50/10 no-print">
                            <span className="absolute -top-2 right-4 bg-orange-600 text-white font-black px-2.5 py-0.5 text-[8px] rounded-full uppercase shadow-xs">
                              Künye Bilgisi (PDF'te Basılmaz)
                            </span>
                            
                            <div className="flex justify-between items-center border-b border-slate-300 pb-2 mb-2 gap-4">
                              <div className="text-left font-black space-y-0.5">
                                <p className="text-[9px] tracking-widest text-orange-600 font-extrabold uppercase">{activeTestDetails.course} DERSİ</p>
                                <p className="text-xs font-black tracking-tight text-slate-800">ÇALIŞMA YAPRAĞI ({activeTestDetails.grade})</p>
                              </div>
                              <div className="text-right text-[9px] font-semibold text-slate-700">
                                <p><strong>Tarih:</strong> ..... / ..... / 2026</p>
                              </div>
                            </div>
                            
                            <div className="flex justify-between items-center gap-4 text-[9px] mb-2">
                              <div className="flex-1 flex items-center gap-2">
                                <span className="font-extrabold text-slate-800 shrink-0">AD SOYAD:</span>
                                <div className="border-b border-dotted border-slate-400 flex-1 h-3.5"></div>
                              </div>
                              <div className="w-32 flex items-center gap-2">
                                <span className="font-extrabold text-slate-800 shrink-0">SINIF / ŞUBE:</span>
                                <div className="border-b border-dotted border-slate-400 flex-1 h-3.5"></div>
                              </div>
                            </div>

                            <div className="mt-2 pt-1.5 border-t border-slate-200 flex flex-wrap gap-x-4 gap-y-1 text-[8px] text-slate-600">
                              {activeTestDetails.unitName && (
                                <span><strong>Ünite:</strong> {activeTestDetails.unitName}</span>
                              )}
                              {activeTestDetails.topicName && (
                                <span><strong>Konu:</strong> {activeTestDetails.topicName}</span>
                              )}
                              {activeTestDetails.objective && (
                                <span className="w-full block text-slate-500 italic mt-0.5 leading-tight"><strong>Kazanım:</strong> {activeTestDetails.objective}</span>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Questions layout */}
                        <div 
                          className="test-multi-columns"
                          style={{
                            columnCount: columnCount,
                            columnGap: columnGapStr,
                            height: colHeight
                          }}
                        >
                          {pageImages.length === 0 ? (
                            <div className="py-24 text-center text-slate-400 col-span-full no-print flex flex-col items-center justify-center h-full">
                              <FileText className="w-10 h-10 text-slate-200 mb-2" />
                              <p className="text-xs font-bold">Bu Sayfa Boş</p>
                              <p className="text-[10px] max-w-[180px] mt-1 text-slate-400">
                                Soruları sürükleyip buraya bırakarak veya soru üzerindeki ok simgeleriyle bu sayfaya taşıyabilirsiniz.
                              </p>
                            </div>
                          ) : (
                            pageImages.map((img) => {
                              const globalIdx = images.findIndex((item) => item.id === img.id);
                              return (
                                <div
                                  key={img.id}
                                  draggable
                                  onDragStart={(e) => handleDragStart(e, img.id)}
                                  onDragEnd={handleDragEnd}
                                  onDragOver={(e) => handleDragOverImg(e, img.id)}
                                  onDragLeave={handleDragLeaveImg}
                                  onDrop={(e) => handleDropOnImg(e, img.id, pageNum)}
                                  className={`print-break-inside-avoid relative group cursor-grab active:cursor-grabbing rounded-xl p-1 bg-white transition-all duration-200 border ${
                                    draggedId === img.id
                                      ? "opacity-35 border-dashed border-orange-400 scale-95"
                                      : dragOverImgId === img.id
                                      ? "border-2 border-dashed border-orange-500 bg-orange-50/15 scale-[1.02]"
                                      : "border-transparent hover:border-slate-200 hover:shadow-xs"
                                  }`}
                                  style={{ marginBottom: `${questionSpacing}mm` }}
                                >
                                  {/* Interactive Controls Overlay */}
                                  <div className="absolute top-1 right-1 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity no-print z-10 bg-white/95 backdrop-blur-xs p-1 rounded-lg border border-slate-200 shadow-sm">
                                    <button
                                      type="button"
                                      onClick={() => moveUp(globalIdx)}
                                      disabled={globalIdx === 0}
                                      className="p-1 hover:bg-slate-100 text-slate-600 disabled:opacity-30 rounded cursor-pointer"
                                      title="Yukarı Taşı"
                                    >
                                      <ArrowUp className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => moveDown(globalIdx)}
                                      disabled={globalIdx === images.length - 1}
                                      className="p-1 hover:bg-slate-100 text-slate-600 disabled:opacity-30 rounded cursor-pointer"
                                      title="Aşağı Taşı"
                                    >
                                      <ArrowDown className="w-3 h-3" />
                                    </button>
                                    <span className="w-px h-3 bg-slate-200 mx-0.5"></span>
                                    {/* Page Swap buttons */}
                                    <button
                                      type="button"
                                      onClick={() => moveToPage(img.id, Math.max(1, pageNum - 1))}
                                      disabled={pageNum === 1}
                                      className="p-1 hover:bg-slate-100 text-slate-600 disabled:opacity-30 rounded cursor-pointer text-[10px] font-black w-4 h-4 flex items-center justify-center"
                                      title="Önceki Sayfaya Aktar"
                                    >
                                      ←
                                    </button>
                                    <span className="text-[8px] font-bold text-orange-600 px-0.5">S{pageNum}</span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (pageNum === Math.max(pageLimit, ...paginatedImages.map(i => i.page || 1))) {
                                          setPageLimit(prev => prev + 1);
                                        }
                                        moveToPage(img.id, pageNum + 1);
                                      }}
                                      className="p-1 hover:bg-slate-100 text-slate-600 rounded cursor-pointer text-[10px] font-black w-4 h-4 flex items-center justify-center"
                                      title="Sonraki Sayfaya Aktar"
                                    >
                                      →
                                    </button>
                                    <span className="w-px h-3 bg-slate-200 mx-0.5"></span>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteImage(img.id)}
                                      className="p-1 hover:bg-red-50 text-red-500 rounded cursor-pointer"
                                      title="Sil"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>

                                  {/* Soru numarası */}
                                  <div className="mb-1 flex">
                                    <span className="bg-red-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded shadow-2xs select-none">
                                      {globalIdx + 1}
                                    </span>
                                  </div>

                                  <div className="rounded-lg border border-slate-100 p-1 bg-white">
                                    <img
                                      src={img.dataUrl}
                                      alt={`Soru ${globalIdx + 1}`}
                                      className="w-full h-auto object-contain block pointer-events-none"
                                    />
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer page info line on virtual screen layout */}
            <div className="w-full max-w-[210mm] text-center text-[10px] text-slate-400 font-medium border-t border-slate-700/30 pt-4 flex justify-between items-center no-print">
              <span>A4 Sütunlu Sayfa Tasarım Şablonu</span>
              <span>Sütun Boşluğu: {columnGapStr} | Kenar Sınırı: {leftRightMarginStr} | Alt Mesafe Sınırı: 10 mm</span>
            </div>
          </div>
        </div>
      </div>

      {/* Create Test Modal / Sınav Oluşturma Penceresi */}
      {isCreateTestModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[100] p-4 animate-fadeIn no-print">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh] transform scale-100 transition-transform">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-orange-500 to-amber-600 p-6 text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white/10 rounded-xl">
                  <Sparkles className="w-5 h-5 text-amber-200" />
                </div>
                <div>
                  <h3 className="font-black text-lg tracking-tight">Yeni Çalışma Sayfası Şablonu Oluştur</h3>
                  <p className="text-white/80 text-xs font-medium">Müfredat kazanım bilgilerini belirleyin</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateTestModalOpen(false)}
                className="p-1.5 hover:bg-white/10 rounded-lg text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body / Scrollable Form */}
            <form onSubmit={handleCreateTestSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Müfredat / Kazanım Seçimi (Açılır Butonlar / Dropdowns) */}
              <div className="bg-orange-50/20 border border-orange-100/50 p-4 rounded-2xl space-y-4">
                <span className="text-[10px] bg-orange-100/50 text-orange-700 font-bold px-2.5 py-1 rounded-full uppercase tracking-wider block w-fit">Müfredat & Kazanım Seçimi</span>
                
                <div className="space-y-4">
                  {/* Sınıf Düzeyi & Ders Seçimi */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Sınıf Düzeyi</label>
                      <select
                        required
                        value={selectedGrade}
                        onChange={(e) => setSelectedGrade(e.target.value)}
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-orange-500 bg-white cursor-pointer"
                      >
                        <option value="">Sınıf Seçiniz</option>
                        {CURRICULUM_DATA.gradeLevels.map((grade) => (
                          <option key={grade} value={grade}>{grade}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Dersin Adı</label>
                      <select
                        required
                        value={selectedCourse}
                        onChange={(e) => handleCourseChange(e.target.value)}
                        className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-orange-500 bg-white cursor-pointer"
                      >
                        <option value="">Ders Seçiniz</option>
                        {CURRICULUM_DATA.courses.map((course) => (
                          <option key={course} value={course}>{course}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Ünite Seçimi */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Ünite</label>
                    <select
                      required
                      disabled={!selectedCourse}
                      value={selectedUnitId}
                      onChange={(e) => handleUnitChange(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-orange-500 bg-white cursor-pointer disabled:bg-slate-100 disabled:cursor-not-allowed"
                    >
                      <option value="">{!selectedCourse ? "Önce Ders Seçiniz" : "Ünite Seçiniz"}</option>
                      {selectedCourse && (CURRICULUM_DATA.units[selectedCourse] || []).map((unit) => (
                        <option key={unit.id} value={unit.id}>{unit.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Konu Seçimi */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Konu</label>
                    <select
                      required
                      disabled={!selectedUnitId}
                      value={selectedTopicId}
                      onChange={(e) => handleTopicChange(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-orange-500 bg-white cursor-pointer disabled:bg-slate-100 disabled:cursor-not-allowed"
                    >
                      <option value="">{!selectedUnitId ? "Önce Ünite Seçiniz" : "Konu Seçiniz"}</option>
                      {selectedUnitId && (() => {
                        const courseUnits = CURRICULUM_DATA.units[selectedCourse] || [];
                        const unit = courseUnits.find(u => u.id === selectedUnitId);
                        return (unit?.topics || []).map((topic) => (
                          <option key={topic.id} value={topic.id}>{topic.name}</option>
                        ));
                      })()}
                    </select>
                  </div>

                  {/* Kazanım Seçimi */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Kazanım</label>
                    <select
                      required
                      disabled={!selectedTopicId}
                      value={selectedObjective}
                      onChange={(e) => setSelectedObjective(e.target.value)}
                      className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-orange-500 bg-white cursor-pointer disabled:bg-slate-100 disabled:cursor-not-allowed"
                    >
                      <option value="">{!selectedTopicId ? "Önce Konu Seçiniz" : "Kazanım Seçiniz"}</option>
                      {selectedTopicId && (() => {
                        const courseUnits = CURRICULUM_DATA.units[selectedCourse] || [];
                        const unit = courseUnits.find(u => u.id === selectedUnitId);
                        const topic = unit?.topics.find(t => t.id === selectedTopicId);
                        return (topic?.objectives || []).map((objective) => (
                          <option key={objective} value={objective}>{objective}</option>
                        ));
                      })()}
                    </select>
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsCreateTestModalOpen(false)}
                  className="px-4 py-2.5 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white font-bold rounded-xl text-xs cursor-pointer shadow-md hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" /> Şablonu Oluştur & Künyeyi Uygula
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
