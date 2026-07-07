const fs = require('fs');

let content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');

// Update editingCustomCourse type
content = content.replace(
`    courseName: string;
    courseGroup?: string;
    weeklyHours: number;
    selectedClassrooms: string[];
  } | null>(null);`,
`    courseName: string;
    courseGroup?: string;
    weeklyHours: number;
    selectedClassrooms: string[];
    classGroups?: Record<string, string[]>;
  } | null>(null);`);

// Update customCreatedCourses type
content = content.replace(
`    courseName: string;
    courseGroup?: string;
    weeklyHours: number;
    selectedClassrooms: string[];
  }[]>(() => {`,
`    courseName: string;
    courseGroup?: string;
    weeklyHours: number;
    selectedClassrooms: string[];
    classGroups?: Record<string, string[]>;
  }[]>(() => {`);

fs.writeFileSync('src/components/CourseModule.tsx', content);
