const fs = require('fs');
let code = fs.readFileSync('src/components/KelebekSystemAModule.tsx', 'utf8');

const targetMemo = `  const formatTurkishDate = (dateStr: string): string => {`;
const replacementMemo = `  const studentsByClass = useMemo(() => {
    if (!generatedSeating) return {};
    const groups: Record<string, any[]> = {};
    generatedSeating.rooms.forEach((room: any) => {
      room.desks.forEach((desk: any) => {
        if (desk.left) {
          const c = desk.left.classroom || 'Bilinmiyor';
          if (!groups[c]) groups[c] = [];
          groups[c].push({ ...desk.left, roomName: room.name, deskSeq: desk.seq, seatNum: desk.seatNumLeft });
        }
        if (desk.right) {
          const c = desk.right.classroom || 'Bilinmiyor';
          if (!groups[c]) groups[c] = [];
          groups[c].push({ ...desk.right, roomName: room.name, deskSeq: desk.seq, seatNum: desk.seatNumRight });
        }
      });
    });
    // Sort within each class
    Object.keys(groups).forEach(c => {
      groups[c].sort((a, b) => {
        if (a.number && b.number) return parseInt(a.number) - parseInt(b.number);
        return a.name.localeCompare(b.name);
      });
    });
    return groups;
  }, [generatedSeating]);

  const formatTurkishDate = (dateStr: string): string => {`;

if (code.includes(targetMemo)) {
  code = code.replace(targetMemo, replacementMemo);
  fs.writeFileSync('src/components/KelebekSystemAModule.tsx', code);
  console.log("Success memo");
} else {
  console.log("Target memo not found!");
}
