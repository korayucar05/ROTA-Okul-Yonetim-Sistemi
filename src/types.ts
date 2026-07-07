export interface Student {
  id: string;
  name: string;
  classroom: string;
  group?: string;
  gpa?: number;
  absences?: number;
  email?: string;
  phone: string;
  parentName: string;
  parentPhone: string;
  status: 'Aktif' | 'Pasif';
  registerDate: string;
  avatar: string;
  dob?: string;
  pob?: string;
  address?: string;
  oob?: number;
}

export interface Teacher {
  id: string;
  name: string;
  branch: string;
  email: string;
  phone: string;
  weeklyHours: number;
  assignedClassrooms: string[];
  status: 'Aktif' | 'İzinli';
  avatar: string;
  adminRole?: string;
  commissions?: string[];
  leaveReason?: string;
  leaveDates?: string[];
}

export interface Course {
  id: string;
  name: string;
  code: string;
  classroom: string;
  teacherId: string;
  teacherName: string;
  teacherId2?: string;
  teacherName2?: string;
  schedule: string;
  studentCount: number;
  groupName?: string;
  splitGroupId?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  date: string;
  tag: 'Önemli' | 'Genel' | 'Etkinlik';
}

export interface Classroom {
  id: string;
  name: string;
  level: string;
  groups?: string[];
  group1Name?: string;
  group2Name?: string;
  capacity?: number;
  advisorTeacherId?: string;
  advisorTeacherName?: string;
  counselorTeacherId?: string;
  counselorTeacherName?: string;
  vicePrincipal?: string;
  assignedCourses?: { 
    courseName: string; 
    teacherId: string; 
    teacherName: string; 
    teacherId2?: string;
    teacherName2?: string;
    weeklyHours?: number; 
    groupName?: string; 
    splitGroupId?: string; 
    studentIds?: string[]; 
    type?: "compulsory" | "elective";
  }[];
}

export interface DashboardStats {
  totalStudents: number;
  activeStudents: number;
  totalTeachers: number;
  totalClasses: number;
  dailyAttendanceRate: number;
  gpaAverage: number;
}
