const fs = require('fs');
let code = fs.readFileSync('src/components/Sidebar.tsx', 'utf8');

const target = `subItems: [
        { id: "schedule-planner", label: "Ders Dağıtım Planı", icon: CalendarDays },
      ],`;

const replacement = `subItems: [
        { id: "a", label: "A", icon: CalendarDays },
        { id: "schedule-planner", label: "Ders Dağıtım Planı", icon: CalendarDays },
      ],`;

if (code.includes(target)) {
  code = code.replace(target, replacement);
  fs.writeFileSync('src/components/Sidebar.tsx', code);
  console.log('Sidebar updated');
} else {
  console.log('Target not found in Sidebar');
}
