import type { Database } from './database.types';

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Subject = Database['public']['Tables']['subjects']['Row'];
export type Quiz = Database['public']['Tables']['quizzes']['Row'];
export type Question = Database['public']['Tables']['questions']['Row'];
export type QuizAttempt = Database['public']['Tables']['quiz_attempts']['Row'];
export type Assignment = Database['public']['Tables']['assignments']['Row'];
export type Submission = Database['public']['Tables']['submissions']['Row'];
export type Notification = Database['public']['Tables']['notifications']['Row'];
export type SystemSetting = Database['public']['Tables']['system_settings']['Row'];

export type UserRole = 'admin' | 'teacher' | 'student';

export interface QuizWithDetails extends Quiz {
  subjects?: Subject;
  questions?: Question[];
}

export interface AssignmentWithDetails extends Assignment {
  subjects?: Subject;
  submissions?: Submission[];
}

export interface SubjectWithTeacher extends Subject {
  teacher?: Profile;
  student_count?: number;
}

export interface StudentGrade {
  subject_id: string;
  subject_name: string;
  quiz_score: number;
  assignment_score: number;
  gpa: number;
}

export interface QuizQuestion {
  id: string;
  question_text: string;
  question_type: 'multiple_choice' | 'true_false' | 'short_answer';
  options: string[] | null;
  correct_answer: string;
  points: number;
  has_math: boolean;
  order_index: number;
}

export interface GeneratedQuiz {
  title: string;
  description: string;
  questions: Omit<QuizQuestion, 'id'>[];
}
