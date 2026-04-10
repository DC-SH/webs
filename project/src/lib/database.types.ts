export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          role: 'admin' | 'teacher' | 'student';
          is_approved: boolean;
          avatar_url: string | null;
          phone: string | null;
          bio: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          email: string;
          role?: 'admin' | 'teacher' | 'student';
          is_approved?: boolean;
          avatar_url?: string | null;
          phone?: string | null;
          bio?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          email?: string;
          role?: 'admin' | 'teacher' | 'student';
          is_approved?: boolean;
          avatar_url?: string | null;
          phone?: string | null;
          bio?: string | null;
          updated_at?: string;
        };
      };
      system_settings: {
        Row: {
          id: string;
          key: string;
          value: string;
          description: string | null;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          key: string;
          value: string;
          description?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: {
          key?: string;
          value?: string;
          description?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
      };
      subjects: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          code: string;
          color: string;
          teacher_id: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          code: string;
          color?: string;
          teacher_id?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string | null;
          code?: string;
          color?: string;
          teacher_id?: string | null;
          is_active?: boolean;
          updated_at?: string;
        };
      };
      student_subjects: {
        Row: {
          id: string;
          student_id: string;
          subject_id: string;
          enrolled_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          subject_id: string;
          enrolled_at?: string;
        };
        Update: {
          student_id?: string;
          subject_id?: string;
        };
      };
      quizzes: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          subject_id: string;
          teacher_id: string;
          time_limit_minutes: number | null;
          max_attempts: number;
          is_published: boolean;
          ai_generated: boolean;
          due_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          subject_id: string;
          teacher_id: string;
          time_limit_minutes?: number | null;
          max_attempts?: number;
          is_published?: boolean;
          ai_generated?: boolean;
          due_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          description?: string | null;
          subject_id?: string;
          time_limit_minutes?: number | null;
          max_attempts?: number;
          is_published?: boolean;
          ai_generated?: boolean;
          due_date?: string | null;
          updated_at?: string;
        };
      };
      questions: {
        Row: {
          id: string;
          quiz_id: string;
          question_text: string;
          question_type: 'multiple_choice' | 'true_false' | 'short_answer';
          options: Json | null;
          correct_answer: string;
          points: number;
          has_math: boolean;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          quiz_id: string;
          question_text: string;
          question_type?: 'multiple_choice' | 'true_false' | 'short_answer';
          options?: Json | null;
          correct_answer: string;
          points?: number;
          has_math?: boolean;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          question_text?: string;
          question_type?: 'multiple_choice' | 'true_false' | 'short_answer';
          options?: Json | null;
          correct_answer?: string;
          points?: number;
          has_math?: boolean;
          order_index?: number;
        };
      };
      quiz_attempts: {
        Row: {
          id: string;
          student_id: string;
          quiz_id: string;
          answers: Json;
          score: number | null;
          max_score: number | null;
          started_at: string;
          submitted_at: string | null;
          is_completed: boolean;
        };
        Insert: {
          id?: string;
          student_id: string;
          quiz_id: string;
          answers?: Json;
          score?: number | null;
          max_score?: number | null;
          started_at?: string;
          submitted_at?: string | null;
          is_completed?: boolean;
        };
        Update: {
          answers?: Json;
          score?: number | null;
          max_score?: number | null;
          submitted_at?: string | null;
          is_completed?: boolean;
        };
      };
      assignments: {
        Row: {
          id: string;
          title: string;
          description: string;
          subject_id: string;
          teacher_id: string;
          due_date: string;
          max_points: number;
          is_published: boolean;
          attachment_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description: string;
          subject_id: string;
          teacher_id: string;
          due_date: string;
          max_points?: number;
          is_published?: boolean;
          attachment_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          description?: string;
          subject_id?: string;
          due_date?: string;
          max_points?: number;
          is_published?: boolean;
          attachment_url?: string | null;
          updated_at?: string;
        };
      };
      submissions: {
        Row: {
          id: string;
          assignment_id: string;
          student_id: string;
          content: string | null;
          attachment_url: string | null;
          grade: number | null;
          feedback: string | null;
          graded_at: string | null;
          graded_by: string | null;
          submitted_at: string;
        };
        Insert: {
          id?: string;
          assignment_id: string;
          student_id: string;
          content?: string | null;
          attachment_url?: string | null;
          grade?: number | null;
          feedback?: string | null;
          graded_at?: string | null;
          graded_by?: string | null;
          submitted_at?: string;
        };
        Update: {
          content?: string | null;
          attachment_url?: string | null;
          grade?: number | null;
          feedback?: string | null;
          graded_at?: string | null;
          graded_by?: string | null;
        };
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          message: string;
          type: 'info' | 'success' | 'warning' | 'error';
          is_read: boolean;
          link: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          message: string;
          type?: 'info' | 'success' | 'warning' | 'error';
          is_read?: boolean;
          link?: string | null;
          created_at?: string;
        };
        Update: {
          is_read?: boolean;
        };
      };
    };
  };
}
