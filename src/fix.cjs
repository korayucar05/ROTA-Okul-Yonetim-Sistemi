const fs = require('fs');

let disc = fs.readFileSync('src/components/DisciplineModule.tsx', 'utf8');

// Remove 1px solid borders
disc = disc.replace(/border:\s*1px solid #[a-zA-Z0-9]+;/g, 'border: none;');

const getHeaderLinesRegex = /const getHeaderLines = \(\): string\[\] => \{[\s\S]*?^  \};/m;
const getHeaderLinesCode = `  const getHeaderLines = (): string[] => {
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
  };`;

disc = disc.replace(getHeaderLinesRegex, getHeaderLinesCode);

const getPrincipalNameRegex = /const getPrincipalName = \(\): string => \{[\s\S]*?^  \};/m;
const getPrincipalNameCode = `  const getPrincipalName = (): string => {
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
  };`;

disc = disc.replace(getPrincipalNameRegex, getPrincipalNameCode);

fs.writeFileSync('src/components/DisciplineModule.tsx', disc);

let student = fs.readFileSync('src/components/StudentRegisterForm.tsx', 'utf8');
const studentHeaderLinesCode = `      const savedA = localStorage.getItem("school_info_a_profile");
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
      const savedHeader = localStorage.getItem("school_inst_lines");`;

student = student.replace(/const savedHeader = localStorage\.getItem\("school_inst_lines"\);/, studentHeaderLinesCode);
fs.writeFileSync('src/components/StudentRegisterForm.tsx', student);
