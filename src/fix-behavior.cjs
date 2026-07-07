const fs = require('fs');

const getHeaderLinesCode = `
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
      return lines;
    } catch (e) {
      return ["T.C.", "ORDU VALİLİĞİ", "ORDU LİSESİ MÜDÜRLÜĞÜ"];
    }
  };
`;

let content = fs.readFileSync('src/components/BehaviorModule.tsx', 'utf8');

// Insert getHeaderLines function inside the component
content = content.replace('export function BehaviorModule({ embedded = false }) {', 'export function BehaviorModule({ embedded = false }) {' + getHeaderLinesCode);

content = content.replace(/const headerLines = \["T\.C\.", "ORDU VALİLİĞİ", "ORDU LİSESİ MÜDÜRLÜĞÜ"\];/g, 'const headerLines = getHeaderLines();');
content = content.replace(/const headerLines = \["T\.C\.", "ORDU VALİLİĞİ", "ORDU LİSESİ MÜDÜRLÜĞÜNE"\];/g, 'const headerLines = getHeaderLines();');

// Remove border from style tags
content = content.replace(/th \{ border: 1px solid #000000;/g, 'th { border: none;');
content = content.replace(/td \{ border: 1px solid #000000;/g, 'td { border: none;');

fs.writeFileSync('src/components/BehaviorModule.tsx', content);
