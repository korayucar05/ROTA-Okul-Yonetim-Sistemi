const fs = require('fs');
let code = fs.readFileSync('src/components/SchedulePlannerModule.tsx', 'utf8');

const target = `  const [isOptimizerOpen, setIsOptimizerOpen] = useState(false);
  const [isTeacherSettingsOpen, setIsTeacherSettingsOpen] = useState(false);`;

const replacement = `  const [isOptimizerOpen, setIsOptimizerOpen] = useState(false);
  const [isTeacherSettingsOpen, setIsTeacherSettingsOpen] = useState(false);
  const [isSolverPaused, setIsSolverPaused] = useState(false);
  const solverPausedRef = React.useRef(false);
  const solverCancelledRef = React.useRef(false);
  const [unplacedInfo, setUnplacedInfo] = useState<{count: number, details: any[]}>({count: 0, details: []});`;

code = code.replace(target, replacement);

fs.writeFileSync('src/components/SchedulePlannerModule.tsx', code);
