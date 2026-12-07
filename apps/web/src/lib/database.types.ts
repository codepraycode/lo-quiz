export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      activation_code: {
        Row: {
          code_hash: string
          created_by: string | null
          device_id: string | null
          expires_at: string
          id: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_by?: string | null
          device_id?: string | null
          expires_at: string
          id?: string
          used_at?: string | null
        }
        Update: {
          code_hash?: string
          created_by?: string | null
          device_id?: string | null
          expires_at?: string
          id?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activation_code_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "admin_profile"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "activation_code_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "device"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_profile: {
        Row: {
          created_at: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      answer: {
        Row: {
          is_correct: boolean | null
          option: number
          participant_id: string
          question_index: number
          received_at: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          is_correct?: boolean | null
          option: number
          participant_id: string
          question_index: number
          received_at: string
          session_id: string
        }
        Update: {
          is_correct?: boolean | null
          option?: number
          participant_id?: string
          question_index?: number
          received_at?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "answer_session_id_participant_id_fkey"
            columns: ["session_id", "participant_id"]
            isOneToOne: false
            referencedRelation: "participant"
            referencedColumns: ["session_id", "id"]
          },
          {
            foreignKeyName: "answer_session_id_question_index_fkey"
            columns: ["session_id", "question_index"]
            isOneToOne: false
            referencedRelation: "question_result"
            referencedColumns: ["session_id", "question_index"]
          },
        ]
      }
      branding: {
        Row: {
          church_name: string
          id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          church_name: string
          id?: number
          updated_at?: string
        }
        Update: {
          church_name?: string
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      device: {
        Row: {
          console_version: string | null
          created_at: string
          credential_hash: string
          fingerprint_hash: string
          id: string
          last_seen_at: string | null
          name: string
          profile: NonNullable<Json>
          status: string
        }
        ComputedFields: never
        Insert: {
          console_version?: string | null
          created_at?: string
          credential_hash: string
          fingerprint_hash: string
          id?: string
          last_seen_at?: string | null
          name: string
          profile: NonNullable<Json>
          status?: string
        }
        Update: {
          console_version?: string | null
          created_at?: string
          credential_hash?: string
          fingerprint_hash?: string
          id?: string
          last_seen_at?: string | null
          name?: string
          profile?: NonNullable<Json>
          status?: string
        }
        Relationships: []
      }
      exercise: {
        Row: {
          bible_passage: string | null
          created_at: string
          created_by: string | null
          exercise_date: string
          group_max: number
          group_min: number
          id: string
          lesson_no: number | null
          lesson_topic: string | null
          memory_verse: string | null
          package_version: number
          status: string
          submission_cutoff: string | null
          submission_token: string
          title: string
        }
        ComputedFields: never
        Insert: {
          bible_passage?: string | null
          created_at?: string
          created_by?: string | null
          exercise_date: string
          group_max?: number
          group_min?: number
          id?: string
          lesson_no?: number | null
          lesson_topic?: string | null
          memory_verse?: string | null
          package_version?: number
          status?: string
          submission_cutoff?: string | null
          submission_token?: string
          title: string
        }
        Update: {
          bible_passage?: string | null
          created_at?: string
          created_by?: string | null
          exercise_date?: string
          group_max?: number
          group_min?: number
          id?: string
          lesson_no?: number | null
          lesson_topic?: string | null
          memory_verse?: string | null
          package_version?: number
          status?: string
          submission_cutoff?: string | null
          submission_token?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "exercise_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "admin_profile"
            referencedColumns: ["user_id"]
          },
        ]
      }
      group_result: {
        Row: {
          group_name: string
          per_question: NonNullable<Json>
          position: number
          session_id: string
          total: number
        }
        ComputedFields: never
        Insert: {
          group_name: string
          per_question: NonNullable<Json>
          position: number
          session_id: string
          total: number
        }
        Update: {
          group_name?: string
          per_question?: NonNullable<Json>
          position?: number
          session_id?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "group_result_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "session"
            referencedColumns: ["id"]
          },
        ]
      }
      participant: {
        Row: {
          full_name: string
          group_name: string | null
          id: string
          phone: string
          removed: boolean
          session_id: string
        }
        ComputedFields: never
        Insert: {
          full_name: string
          group_name?: string | null
          id?: string
          phone: string
          removed?: boolean
          session_id: string
        }
        Update: {
          full_name?: string
          group_name?: string | null
          id?: string
          phone?: string
          removed?: boolean
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "participant_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "session"
            referencedColumns: ["id"]
          },
        ]
      }
      question: {
        Row: {
          bible_ref: string | null
          category: string
          correct_index: number | null
          created_at: string
          edit_key_hash: string | null
          exercise_id: string
          id: string
          image_path: string | null
          options: NonNullable<Json>
          position: number | null
          prompt: string
          status: string
          submitter_name: string | null
          submitter_phone: string | null
          time_limit_s: number | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bible_ref?: string | null
          category: string
          correct_index?: number | null
          created_at?: string
          edit_key_hash?: string | null
          exercise_id: string
          id?: string
          image_path?: string | null
          options: NonNullable<Json>
          position?: number | null
          prompt: string
          status?: string
          submitter_name?: string | null
          submitter_phone?: string | null
          time_limit_s?: number | null
          type: string
          updated_at?: string
        }
        Update: {
          bible_ref?: string | null
          category?: string
          correct_index?: number | null
          created_at?: string
          edit_key_hash?: string | null
          exercise_id?: string
          id?: string
          image_path?: string | null
          options?: NonNullable<Json>
          position?: number | null
          prompt?: string
          status?: string
          submitter_name?: string | null
          submitter_phone?: string | null
          time_limit_s?: number | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercise"
            referencedColumns: ["id"]
          },
        ]
      }
      question_result: {
        Row: {
          eligible: NonNullable<Json>
          question_id: string
          question_index: number
          session_id: string
          skipped: boolean
        }
        ComputedFields: never
        Insert: {
          eligible: NonNullable<Json>
          question_id: string
          question_index: number
          session_id: string
          skipped?: boolean
        }
        Update: {
          eligible?: NonNullable<Json>
          question_id?: string
          question_index?: number
          session_id?: string
          skipped?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "question_result_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "question"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_result_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "session"
            referencedColumns: ["id"]
          },
        ]
      }
      results_upload: {
        Row: {
          payload: NonNullable<Json>
          received_at: string
          session_id: string
          source: string
        }
        ComputedFields: never
        Insert: {
          payload: NonNullable<Json>
          received_at?: string
          session_id: string
          source: string
        }
        Update: {
          payload?: NonNullable<Json>
          received_at?: string
          session_id?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "results_upload_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "session"
            referencedColumns: ["id"]
          },
        ]
      }
      session: {
        Row: {
          device_id: string
          ended_at: string | null
          exercise_id: string
          id: string
          last_heartbeat_at: string | null
          live_state: Json | null
          settings: NonNullable<Json>
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          device_id: string
          ended_at?: string | null
          exercise_id: string
          id?: string
          last_heartbeat_at?: string | null
          live_state?: Json | null
          settings: NonNullable<Json>
          started_at?: string
          status?: string
        }
        Update: {
          device_id?: string
          ended_at?: string | null
          exercise_id?: string
          id?: string
          last_heartbeat_at?: string | null
          live_state?: Json | null
          settings?: NonNullable<Json>
          started_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "device"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercise"
            referencedColumns: ["id"]
          },
        ]
      }
      submission_attempt: {
        Row: {
          at: string
          kind: string
          link: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          kind: string
          link: string
        }
        Update: {
          at?: string
          kind?: string
          link?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_device: {
        Args: {
          p_code_hash: string
          p_console_version: string
          p_credential_hash: string
          p_fingerprint_hash: string
          p_name: string
          p_profile: Json
        }
        Returns: string
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      receive_results: {
        Args: {
          p_answers: Json
          p_groups: Json
          p_participants: Json
          p_payload: Json
          p_questions: Json
          p_session: Json
          p_source: string
        }
        Returns: string
      }
      reorder_questions: {
        Args: { exercise: string; question_ids: string[] }
        Returns: undefined
      }
      take_submission_slot: {
        Args: {
          p_kind: string
          p_link: string
          p_per_day: number
          p_per_minute: number
        }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
