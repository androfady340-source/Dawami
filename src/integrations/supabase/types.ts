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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      attendance_records: {
        Row: {
          check_in_accuracy_m: number | null
          check_in_at: string
          check_in_distance_m: number
          check_in_latitude: number
          check_in_location_id: string | null
          check_in_location_name: string | null
          check_in_longitude: number
          check_out_accuracy_m: number | null
          check_out_at: string | null
          check_out_distance_m: number | null
          check_out_latitude: number | null
          check_out_location_id: string | null
          check_out_location_name: string | null
          check_out_longitude: number | null
          company_id: string
          created_at: string
          id: string
          member_id: string
          updated_at: string
          user_id: string
          work_date: string
        }
        ComputedFields: never
        Insert: {
          check_in_accuracy_m?: number | null
          check_in_at?: string
          check_in_distance_m: number
          check_in_latitude: number
          check_in_location_id?: string | null
          check_in_location_name?: string | null
          check_in_longitude: number
          check_out_accuracy_m?: number | null
          check_out_at?: string | null
          check_out_distance_m?: number | null
          check_out_latitude?: number | null
          check_out_location_id?: string | null
          check_out_location_name?: string | null
          check_out_longitude?: number | null
          company_id: string
          created_at?: string
          id?: string
          member_id: string
          updated_at?: string
          user_id: string
          work_date: string
        }
        Update: {
          check_in_accuracy_m?: number | null
          check_in_at?: string
          check_in_distance_m?: number
          check_in_latitude?: number
          check_in_location_id?: string | null
          check_in_location_name?: string | null
          check_in_longitude?: number
          check_out_accuracy_m?: number | null
          check_out_at?: string | null
          check_out_distance_m?: number | null
          check_out_latitude?: number | null
          check_out_location_id?: string | null
          check_out_location_name?: string | null
          check_out_longitude?: number | null
          company_id?: string
          created_at?: string
          id?: string
          member_id?: string
          updated_at?: string
          user_id?: string
          work_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_check_in_location_id_fkey"
            columns: ["check_in_location_id"]
            isOneToOne: false
            referencedRelation: "company_work_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_check_out_location_id_fkey"
            columns: ["check_out_location_id"]
            isOneToOne: false
            referencedRelation: "company_work_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "company_members"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      company_invite_codes: {
        Row: {
          code: string
          company_id: string
          created_at: string
          created_by: string | null
          is_active: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          company_id: string
          created_at?: string
          created_by?: string | null
          is_active?: boolean
          updated_at?: string
        }
        Update: {
          code?: string
          company_id?: string
          created_at?: string
          created_by?: string | null
          is_active?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_invite_codes_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_member_events: {
        Row: {
          actor_id: string | null
          company_id: string
          created_at: string
          details: NonNullable<Json>
          event: Database["public"]["Enums"]["member_event"]
          id: string
          member_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          company_id: string
          created_at?: string
          details?: NonNullable<Json>
          event: Database["public"]["Enums"]["member_event"]
          id?: string
          member_id: string
        }
        Update: {
          actor_id?: string | null
          company_id?: string
          created_at?: string
          details?: NonNullable<Json>
          event?: Database["public"]["Enums"]["member_event"]
          id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_member_events_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_member_events_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "company_members"
            referencedColumns: ["id"]
          },
        ]
      }
      company_members: {
        Row: {
          company_id: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          employee_number: string | null
          hire_date: string | null
          id: string
          job_title_id: string | null
          phone: string | null
          requested_at: string | null
          role: Database["public"]["Enums"]["company_role"]
          status: Database["public"]["Enums"]["member_status"]
          status_changed_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          employee_number?: string | null
          hire_date?: string | null
          id?: string
          job_title_id?: string | null
          phone?: string | null
          requested_at?: string | null
          role?: Database["public"]["Enums"]["company_role"]
          status?: Database["public"]["Enums"]["member_status"]
          status_changed_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          employee_number?: string | null
          hire_date?: string | null
          id?: string
          job_title_id?: string | null
          phone?: string | null
          requested_at?: string | null
          role?: Database["public"]["Enums"]["company_role"]
          status?: Database["public"]["Enums"]["member_status"]
          status_changed_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_members_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_members_job_title_fkey"
            columns: ["company_id", "job_title_id"]
            isOneToOne: false
            referencedRelation: "job_titles"
            referencedColumns: ["company_id", "id"]
          },
          {
            foreignKeyName: "company_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      company_settings: {
        Row: {
          company_id: string
          created_at: string
          default_language: Database["public"]["Enums"]["app_language"]
          timezone: string
          updated_at: string
          week_start_day: number
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          default_language?: Database["public"]["Enums"]["app_language"]
          timezone?: string
          updated_at?: string
          week_start_day?: number
        }
        Update: {
          company_id?: string
          created_at?: string
          default_language?: Database["public"]["Enums"]["app_language"]
          timezone?: string
          updated_at?: string
          week_start_day?: number
        }
        Relationships: [
          {
            foreignKeyName: "company_settings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_shifts: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          end_time: string
          grace_minutes: number
          id: string
          is_active: boolean
          name: string
          start_time: string
          updated_at: string
          work_days: number[]
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          end_time: string
          grace_minutes?: number
          id?: string
          is_active?: boolean
          name: string
          start_time: string
          updated_at?: string
          work_days?: number[]
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          end_time?: string
          grace_minutes?: number
          id?: string
          is_active?: boolean
          name?: string
          start_time?: string
          updated_at?: string
          work_days?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "company_shifts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      company_subscriptions: {
        Row: {
          company_id: string
          created_at: string
          current_period_end: string
          current_period_start: string
          plan_id: string | null
          status: Database["public"]["Enums"]["subscription_status"]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          current_period_end: string
          current_period_start?: string
          plan_id?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          current_period_end?: string
          current_period_start?: string
          plan_id?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "company_subscriptions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "company_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      company_work_locations: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          latitude: number
          longitude: number
          name: string
          radius_m: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          latitude: number
          longitude: number
          name: string
          radius_m?: number
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          latitude?: number
          longitude?: number
          name?: string
          radius_m?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "company_work_locations_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      job_title_permissions: {
        Row: {
          company_id: string
          created_at: string
          job_title_id: string
          permission: Database["public"]["Enums"]["company_permission"]
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          job_title_id: string
          permission: Database["public"]["Enums"]["company_permission"]
        }
        Update: {
          company_id?: string
          created_at?: string
          job_title_id?: string
          permission?: Database["public"]["Enums"]["company_permission"]
        }
        Relationships: [
          {
            foreignKeyName: "job_title_permissions_company_id_job_title_id_fkey"
            columns: ["company_id", "job_title_id"]
            isOneToOne: false
            referencedRelation: "job_titles"
            referencedColumns: ["company_id", "id"]
          },
        ]
      }
      job_titles: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_titles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_balances: {
        Row: {
          allowance_days: number
          company_id: string
          leave_type_id: string
          member_id: string
          updated_at: string
          updated_by: string | null
          user_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          allowance_days: number
          company_id: string
          leave_type_id: string
          member_id: string
          updated_at?: string
          updated_by?: string | null
          user_id: string
          year: number
        }
        Update: {
          allowance_days?: number
          company_id?: string
          leave_type_id?: string
          member_id?: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "leave_balances_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_balances_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_balances_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "company_members"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          company_id: string
          created_at: string
          days: number
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          end_date: string
          id: string
          leave_type_id: string
          member_id: string
          reason: string | null
          start_date: string
          status: Database["public"]["Enums"]["leave_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          days: number
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          end_date: string
          id?: string
          leave_type_id: string
          member_id: string
          reason?: string | null
          start_date: string
          status?: Database["public"]["Enums"]["leave_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          days?: number
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          end_date?: string
          id?: string
          leave_type_id?: string
          member_id?: string
          reason?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["leave_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "company_members"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_types: {
        Row: {
          annual_days: number | null
          company_id: string
          created_at: string
          id: string
          is_active: boolean
          is_paid: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          annual_days?: number | null
          company_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_paid?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          annual_days?: number | null
          company_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_paid?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_types_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      member_shift_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          company_id: string
          member_id: string
          shift_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          company_id: string
          member_id: string
          shift_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          company_id?: string
          member_id?: string
          shift_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_shift_assignments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_shift_assignments_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "company_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_shift_assignments_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "company_shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          company_id: string | null
          created_at: string
          id: string
          kind: string
          link: string | null
          params: NonNullable<Json>
          read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          id?: string
          kind: string
          link?: string | null
          params?: NonNullable<Json>
          read_at?: string | null
          user_id: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          link?: string | null
          params?: NonNullable<Json>
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_settings: {
        Row: {
          id: number
          instapay_address: string
          payment_instructions_ar: string
          payment_instructions_en: string
          trial_days: number
          trial_max_employees: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          instapay_address?: string
          payment_instructions_ar?: string
          payment_instructions_en?: string
          trial_days?: number
          trial_max_employees?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: number
          instapay_address?: string
          payment_instructions_ar?: string
          payment_instructions_en?: string
          trial_days?: number
          trial_max_employees?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          preferred_language: Database["public"]["Enums"]["app_language"]
          preferred_theme: Database["public"]["Enums"]["app_theme"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          preferred_language?: Database["public"]["Enums"]["app_language"]
          preferred_theme?: Database["public"]["Enums"]["app_theme"]
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          preferred_language?: Database["public"]["Enums"]["app_language"]
          preferred_theme?: Database["public"]["Enums"]["app_theme"]
          updated_at?: string
        }
        Relationships: []
      }
      subscription_payments: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          currency: string
          id: string
          method: string
          note: string | null
          paid_on: string
          periods: number
          plan_id: string | null
          plan_name_ar: string
          plan_name_en: string
          reference: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["payment_status"]
          submitted_by: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          company_id: string
          created_at?: string
          currency: string
          id?: string
          method: string
          note?: string | null
          paid_on: string
          periods?: number
          plan_id?: string | null
          plan_name_ar: string
          plan_name_en: string
          reference: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          submitted_by: string
          updated_at?: string
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          currency?: string
          id?: string
          method?: string
          note?: string | null
          paid_on?: string
          periods?: number
          plan_id?: string | null
          plan_name_ar?: string
          plan_name_en?: string
          reference?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          submitted_by?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_payments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_payments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          created_at: string
          currency: string
          description_ar: string
          description_en: string
          duration_days: number
          id: string
          is_active: boolean
          max_employees: number | null
          name_ar: string
          name_en: string
          price: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          description_ar?: string
          description_en?: string
          duration_days?: number
          id?: string
          is_active?: boolean
          max_employees?: number | null
          name_ar: string
          name_en: string
          price: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          description_ar?: string
          description_en?: string
          duration_days?: number
          id?: string
          is_active?: boolean
          max_employees?: number | null
          name_ar?: string
          name_en?: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["platform_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["platform_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["platform_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_signup_invitation: {
        Args: { _meta: Json; _user_id: string }
        Returns: undefined
      }
      assert_assignable_job_title: {
        Args: { _company_id: string; _job_title_id: string }
        Returns: undefined
      }
      assert_company_operational: {
        Args: { _company_id: string }
        Returns: undefined
      }
      assign_shift: {
        Args: { _company_id: string; _member_ids: string[]; _shift_id: string }
        Returns: number
      }
      authorize_member_action: {
        Args: {
          _member_id: string
          _permission: Database["public"]["Enums"]["company_permission"]
        }
        Returns: {
          company_id: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          employee_number: string | null
          hire_date: string | null
          id: string
          job_title_id: string | null
          phone: string | null
          requested_at: string | null
          role: Database["public"]["Enums"]["company_role"]
          status: Database["public"]["Enums"]["member_status"]
          status_changed_at: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "company_members"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cancel_leave_request: {
        Args: { _request_id: string }
        Returns: undefined
      }
      check_invitation_code: {
        Args: { _code: string }
        Returns: {
          company_name: string
        }[]
      }
      company_active_member_count: {
        Args: { _company_id: string }
        Returns: number
      }
      company_employee_limit: { Args: { _company_id: string }; Returns: number }
      company_permissions_of: {
        Args: { _company_id: string; _user_id: string }
        Returns: Database["public"]["Enums"]["company_permission"][]
      }
      company_subscription_state: {
        Args: { _company_id: string }
        Returns: Database["public"]["Enums"]["subscription_status"]
      }
      count_leave_days: {
        Args: { _end: string; _start: string; _work_days: number[] }
        Returns: number
      }
      create_company: {
        Args: {
          _default_language?: Database["public"]["Enums"]["app_language"]
          _name: string
          _timezone?: string
        }
        Returns: string
      }
      create_job_title: {
        Args: { _company_id: string; _description: string; _name: string }
        Returns: string
      }
      decide_join_request: {
        Args: { _approve: boolean; _job_title_id?: string; _member_id: string }
        Returns: undefined
      }
      decide_leave_request: {
        Args: { _approve: boolean; _note: string; _request_id: string }
        Returns: undefined
      }
      delete_job_title: { Args: { _job_title_id: string }; Returns: undefined }
      delete_leave_type: {
        Args: { _leave_type_id: string }
        Returns: undefined
      }
      delete_shift: { Args: { _shift_id: string }; Returns: undefined }
      delete_subscription_plan: {
        Args: { _plan_id: string }
        Returns: undefined
      }
      delete_work_location: {
        Args: { _location_id: string }
        Returns: undefined
      }
      distance_meters: {
        Args: { _lat1: number; _lat2: number; _lng1: number; _lng2: number }
        Returns: number
      }
      generate_invite_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_payment_settings: {
        Args: { _company_id: string }
        Returns: {
          instapay_address: string
          payment_instructions_ar: string
          payment_instructions_en: string
        }[]
      }
      has_company_permission: {
        Args: {
          _company_id: string
          _permission: Database["public"]["Enums"]["company_permission"]
          _user_id: string
        }
        Returns: boolean
      }
      has_company_role: {
        Args: {
          _company_id: string
          _role: Database["public"]["Enums"]["company_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_company_member: {
        Args: { _company_id: string; _user_id: string }
        Returns: boolean
      }
      is_platform_owner: { Args: { _user_id: string }; Returns: boolean }
      job_title_within_permissions: {
        Args: { _actor: string; _company_id: string; _job_title_id: string }
        Returns: boolean
      }
      join_company_by_code: {
        Args: { _code: string; _user_id: string }
        Returns: string
      }
      list_company_people: {
        Args: { _company_id: string }
        Returns: {
          avatar_url: string
          created_at: string
          decided_at: string
          email: string
          employee_number: string
          full_name: string
          hire_date: string
          job_title_id: string
          job_title_name: string
          member_id: string
          phone: string
          requested_at: string
          role: Database["public"]["Enums"]["company_role"]
          status: Database["public"]["Enums"]["member_status"]
          status_changed_at: string
          user_id: string
        }[]
      }
      list_daily_attendance: {
        Args: { _company_id: string; _date: string }
        Returns: {
          avatar_url: string
          check_in_accuracy_m: number
          check_in_at: string
          check_in_distance_m: number
          check_in_latitude: number
          check_in_location_name: string
          check_in_longitude: number
          check_out_accuracy_m: number
          check_out_at: string
          check_out_distance_m: number
          check_out_latitude: number
          check_out_location_name: string
          check_out_longitude: number
          full_name: string
          job_title_name: string
          member_id: string
          member_role: Database["public"]["Enums"]["company_role"]
          member_status: Database["public"]["Enums"]["member_status"]
          record_id: string
          user_id: string
        }[]
      }
      list_leave_balances: {
        Args: { _company_id: string; _year: number }
        Returns: {
          allowance_days: number
          full_name: string
          is_custom: boolean
          leave_type_id: string
          leave_type_name: string
          member_id: string
          pending_days: number
          used_days: number
          user_id: string
        }[]
      }
      list_leave_requests: {
        Args: {
          _company_id: string
          _mine: boolean
          _status: Database["public"]["Enums"]["leave_status"]
        }
        Returns: {
          avatar_url: string
          created_at: string
          days: number
          decided_at: string
          decided_by_name: string
          decision_note: string
          end_date: string
          full_name: string
          id: string
          is_paid: boolean
          leave_type_id: string
          leave_type_name: string
          member_id: string
          reason: string
          start_date: string
          status: Database["public"]["Enums"]["leave_status"]
          user_id: string
        }[]
      }
      list_shift_roster: {
        Args: { _company_id: string }
        Returns: {
          avatar_url: string
          full_name: string
          job_title_name: string
          member_id: string
          member_role: Database["public"]["Enums"]["company_role"]
          shift_id: string
          shift_name: string
          user_id: string
        }[]
      }
      mark_notifications_read: { Args: { _ids: string[] }; Returns: undefined }
      member_leave_allowance: {
        Args: { _leave_type_id: string; _member_id: string; _year: number }
        Returns: number
      }
      member_leave_used: {
        Args: {
          _except: string
          _leave_type_id: string
          _member_id: string
          _statuses: Database["public"]["Enums"]["leave_status"][]
          _year: number
        }
        Returns: number
      }
      my_memberships: {
        Args: Record<PropertyKey, never>
        Returns: {
          company_id: string
          company_name: string
          created_at: string
          job_title_name: string
          member_id: string
          permissions: Database["public"]["Enums"]["company_permission"][]
          role: Database["public"]["Enums"]["company_role"]
          status: Database["public"]["Enums"]["member_status"]
        }[]
      }
      normalize_invite_code: { Args: { _code: string }; Returns: string }
      notify_company_owners: {
        Args: {
          _company_id: string
          _kind: string
          _link: string
          _params: Json
        }
        Returns: undefined
      }
      notify_permission_holders: {
        Args: {
          _company_id: string
          _except: string
          _kind: string
          _link: string
          _params: Json
          _permission: Database["public"]["Enums"]["company_permission"]
        }
        Returns: undefined
      }
      notify_user: {
        Args: {
          _company_id: string
          _kind: string
          _link: string
          _params: Json
          _user_id: string
        }
        Returns: undefined
      }
      platform_list_companies: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_members: number
          company_id: string
          created_at: string
          employee_limit: number
          name: string
          owner_email: string
          owner_name: string
          pending_payments: number
          period_end: string
          plan_id: string
          plan_name_ar: string
          plan_name_en: string
          state: Database["public"]["Enums"]["subscription_status"]
          status: Database["public"]["Enums"]["subscription_status"]
        }[]
      }
      platform_list_payments: {
        Args: Record<PropertyKey, never>
        Returns: {
          amount: number
          company_id: string
          company_name: string
          created_at: string
          currency: string
          id: string
          method: string
          note: string
          paid_on: string
          periods: number
          plan_name_ar: string
          plan_name_en: string
          reference: string
          review_note: string
          reviewed_at: string
          status: Database["public"]["Enums"]["payment_status"]
          submitted_by_email: string
          submitted_by_name: string
        }[]
      }
      platform_update_subscription: {
        Args: {
          _company_id: string
          _period_end: string
          _plan_id: string
          _status: Database["public"]["Enums"]["subscription_status"]
        }
        Returns: undefined
      }
      record_attendance: {
        Args: {
          _accuracy_m: number
          _action: string
          _company_id: string
          _latitude: number
          _longitude: number
        }
        Returns: {
          check_in_accuracy_m: number | null
          check_in_at: string
          check_in_distance_m: number
          check_in_latitude: number
          check_in_location_id: string | null
          check_in_location_name: string | null
          check_in_longitude: number
          check_out_accuracy_m: number | null
          check_out_at: string | null
          check_out_distance_m: number | null
          check_out_latitude: number | null
          check_out_location_id: string | null
          check_out_location_name: string | null
          check_out_longitude: number | null
          company_id: string
          created_at: string
          id: string
          member_id: string
          updated_at: string
          user_id: string
          work_date: string
        }
        SetofOptions: {
          from: "*"
          to: "attendance_records"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      regenerate_invite_code: { Args: { _company_id: string }; Returns: string }
      request_leave: {
        Args: {
          _company_id: string
          _end: string
          _leave_type_id: string
          _reason: string
          _start: string
        }
        Returns: string
      }
      request_to_join_company: { Args: { _code: string }; Returns: string }
      review_subscription_payment: {
        Args: { _approve: boolean; _note: string; _payment_id: string }
        Returns: undefined
      }
      save_leave_type: {
        Args: {
          _annual_days: number
          _company_id: string
          _is_active: boolean
          _is_paid: boolean
          _leave_type_id: string
          _name: string
        }
        Returns: string
      }
      save_shift: {
        Args: {
          _company_id: string
          _end_time: string
          _grace_minutes: number
          _is_active: boolean
          _name: string
          _shift_id: string
          _start_time: string
          _work_days: number[]
        }
        Returns: string
      }
      save_subscription_plan: {
        Args: {
          _currency: string
          _description_ar: string
          _description_en: string
          _duration_days: number
          _is_active: boolean
          _max_employees: number
          _name_ar: string
          _name_en: string
          _plan_id: string
          _price: number
          _sort_order: number
        }
        Returns: string
      }
      save_work_location: {
        Args: {
          _company_id: string
          _is_active: boolean
          _latitude: number
          _location_id: string
          _longitude: number
          _name: string
          _radius_m: number
        }
        Returns: string
      }
      set_employee_status: {
        Args: {
          _member_id: string
          _status: Database["public"]["Enums"]["member_status"]
        }
        Returns: undefined
      }
      set_instapay_address: { Args: { _address: string }; Returns: undefined }
      set_invite_code_active: {
        Args: { _active: boolean; _company_id: string }
        Returns: undefined
      }
      set_job_title_permissions: {
        Args: {
          _job_title_id: string
          _permissions: Database["public"]["Enums"]["company_permission"][]
        }
        Returns: undefined
      }
      set_leave_balance: {
        Args: {
          _allowance_days: number
          _leave_type_id: string
          _member_id: string
          _year: number
        }
        Returns: undefined
      }
      shares_company: {
        Args: { _user_a: string; _user_b: string }
        Returns: boolean
      }
      submit_subscription_payment: {
        Args: {
          _company_id: string
          _method: string
          _note: string
          _paid_on: string
          _periods: number
          _plan_id: string
          _reference: string
        }
        Returns: string
      }
      update_employee: {
        Args: {
          _employee_number: string
          _hire_date: string
          _job_title_id: string
          _member_id: string
          _phone: string
        }
        Returns: undefined
      }
      update_job_title: {
        Args: { _description: string; _job_title_id: string; _name: string }
        Returns: undefined
      }
      update_platform_settings: {
        Args: {
          _instructions_ar: string
          _instructions_en: string
          _trial_days: number
          _trial_max_employees: number
        }
        Returns: undefined
      }
    }
    Enums: {
      app_language: "ar" | "en"
      app_theme: "light" | "dark" | "system"
      company_permission:
        | "employees.view"
        | "employees.edit"
        | "employees.archive"
        | "requests.view"
        | "requests.approve"
        | "job_titles.view"
        | "job_titles.create"
        | "job_titles.edit"
        | "job_titles.delete"
        | "invite_code.view"
        | "invite_code.manage"
        | "attendance.view"
        | "attendance.manage"
        | "shifts.view"
        | "shifts.manage"
        | "leave.view"
        | "leave.approve"
        | "leave.manage"
        | "payroll.view"
        | "payroll.manage"
        | "reports.view"
      company_role: "owner" | "manager" | "employee"
      leave_status: "pending" | "approved" | "rejected" | "cancelled"
      member_event:
        | "requested"
        | "approved"
        | "rejected"
        | "updated"
        | "job_title_changed"
        | "deactivated"
        | "reactivated"
        | "archived"
        | "restored"
      member_status: "pending" | "active" | "rejected" | "inactive" | "archived"
      payment_status: "pending" | "approved" | "rejected"
      platform_role: "platform_owner"
      subscription_status: "trial" | "active" | "expired" | "suspended"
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
    Enums: {
      app_language: ["ar", "en"],
      app_theme: ["light", "dark", "system"],
      company_permission: [
        "employees.view",
        "employees.edit",
        "employees.archive",
        "requests.view",
        "requests.approve",
        "job_titles.view",
        "job_titles.create",
        "job_titles.edit",
        "job_titles.delete",
        "invite_code.view",
        "invite_code.manage",
        "attendance.view",
        "attendance.manage",
        "shifts.view",
        "shifts.manage",
        "leave.view",
        "leave.approve",
        "leave.manage",
        "payroll.view",
        "payroll.manage",
        "reports.view",
      ],
      company_role: ["owner", "manager", "employee"],
      leave_status: ["pending", "approved", "rejected", "cancelled"],
      member_event: [
        "requested",
        "approved",
        "rejected",
        "updated",
        "job_title_changed",
        "deactivated",
        "reactivated",
        "archived",
        "restored",
      ],
      member_status: ["pending", "active", "rejected", "inactive", "archived"],
      payment_status: ["pending", "approved", "rejected"],
      platform_role: ["platform_owner"],
      subscription_status: ["trial", "active", "expired", "suspended"],
    },
  },
} as const
