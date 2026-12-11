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
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: number
          target_id: string | null
          target_table: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          target_id?: string | null
          target_table: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          target_id?: string | null
          target_table?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_rules: {
        Row: {
          id: string
          municipality_id: string | null
          situation: Database["public"]["Enums"]["situation_kind"] | null
          stage: Database["public"]["Enums"]["arrival_stage"] | null
          task_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          municipality_id?: string | null
          situation?: Database["public"]["Enums"]["situation_kind"] | null
          stage?: Database["public"]["Enums"]["arrival_stage"] | null
          task_id: string
        }
        Update: {
          id?: string
          municipality_id?: string | null
          situation?: Database["public"]["Enums"]["situation_kind"] | null
          stage?: Database["public"]["Enums"]["arrival_stage"] | null
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_rules_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_rules_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "checklist_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_tasks: {
        Row: {
          area_id: string
          created_at: string
          id: string
          info_item_id: string | null
          slug: string
          sort: number
          source_id: string | null
          summary: NonNullable<Json>
          title: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_id: string
          created_at?: string
          id?: string
          info_item_id?: string | null
          slug: string
          sort?: number
          source_id?: string | null
          summary: NonNullable<Json>
          title: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          area_id?: string
          created_at?: string
          id?: string
          info_item_id?: string | null
          slug?: string
          sort?: number
          source_id?: string | null
          summary?: NonNullable<Json>
          title?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_tasks_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "info_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_tasks_info_item_id_fkey"
            columns: ["info_item_id"]
            isOneToOne: false
            referencedRelation: "info_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_tasks_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "info_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      communities: {
        Row: {
          created_at: string
          description: string
          hidden: boolean
          id: string
          kind: Database["public"]["Enums"]["source_kind"]
          municipality_id: string | null
          name: string
          situations: Database["public"]["Enums"]["situation_kind"][]
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          hidden?: boolean
          id?: string
          kind?: Database["public"]["Enums"]["source_kind"]
          municipality_id?: string | null
          name: string
          situations?: Database["public"]["Enums"]["situation_kind"][]
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          hidden?: boolean
          id?: string
          kind?: Database["public"]["Enums"]["source_kind"]
          municipality_id?: string | null
          name?: string
          situations?: Database["public"]["Enums"]["situation_kind"][]
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "communities_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
        ]
      }
      community_memberships: {
        Row: {
          community_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          community_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_memberships_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_posts: {
        Row: {
          author_id: string
          author_name: string | null
          body: string
          community_id: string
          created_at: string
          hidden: boolean
          id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_name?: string | null
          body: string
          community_id: string
          created_at?: string
          hidden?: boolean
          id?: string
        }
        Update: {
          author_id?: string
          author_name?: string | null
          body?: string
          community_id?: string
          created_at?: string
          hidden?: boolean
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_posts_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
        ]
      }
      event_checkin_codes: {
        Row: {
          code: string
          event_id: string
        }
        ComputedFields: never
        Insert: {
          code?: string
          event_id: string
        }
        Update: {
          code?: string
          event_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_checkin_codes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_feedback: {
        Row: {
          comment: string | null
          consent_anonymous_use: boolean
          created_at: string
          event_id: string
          rating: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          consent_anonymous_use?: boolean
          created_at?: string
          event_id: string
          rating: number
          user_id: string
        }
        Update: {
          comment?: string | null
          consent_anonymous_use?: boolean
          created_at?: string
          event_id?: string
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_feedback_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_feedback_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_poll_options: {
        Row: {
          id: string
          label: string
          poll_id: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          label: string
          poll_id: string
          sort?: number
        }
        Update: {
          id?: string
          label?: string
          poll_id?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "event_poll_options_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "event_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      event_poll_votes: {
        Row: {
          created_at: string
          option_id: string
          poll_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          option_id: string
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          option_id?: string
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_poll_votes_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "event_poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "event_polls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_poll_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_polls: {
        Row: {
          created_at: string
          event_id: string
          id: string
          open: boolean
          question: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          open?: boolean
          question: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          open?: boolean
          question?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_polls_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_questions: {
        Row: {
          answer: string | null
          author_id: string
          author_name: string | null
          body: string
          created_at: string
          event_id: string
          hidden: boolean
          id: string
        }
        ComputedFields: never
        Insert: {
          answer?: string | null
          author_id: string
          author_name?: string | null
          body: string
          created_at?: string
          event_id: string
          hidden?: boolean
          id?: string
        }
        Update: {
          answer?: string | null
          author_id?: string
          author_name?: string | null
          body?: string
          created_at?: string
          event_id?: string
          hidden?: boolean
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_questions_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_questions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_registrations: {
        Row: {
          checked_in_at: string | null
          created_at: string
          event_id: string
          networking_opt_in: boolean
          status: Database["public"]["Enums"]["registration_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checked_in_at?: string | null
          created_at?: string
          event_id: string
          networking_opt_in?: boolean
          status?: Database["public"]["Enums"]["registration_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          checked_in_at?: string | null
          created_at?: string
          event_id?: string
          networking_opt_in?: boolean
          status?: Database["public"]["Enums"]["registration_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_registrations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_resources: {
        Row: {
          consent_confirmed: boolean
          created_at: string
          event_id: string
          id: string
          kind: Database["public"]["Enums"]["resource_kind"]
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          consent_confirmed?: boolean
          created_at?: string
          event_id: string
          id?: string
          kind?: Database["public"]["Enums"]["resource_kind"]
          title: string
          url: string
        }
        Update: {
          consent_confirmed?: boolean
          created_at?: string
          event_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["resource_kind"]
          title?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_resources_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_updates: {
        Row: {
          body: string
          created_at: string
          event_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          event_id: string
          id?: string
        }
        Update: {
          body?: string
          created_at?: string
          event_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_updates_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          accessibility_notes: string | null
          address: string | null
          agenda: NonNullable<Json>
          audience: Database["public"]["Enums"]["situation_kind"][]
          capacity: number
          category: Database["public"]["Enums"]["event_category"]
          created_at: string
          created_by: string | null
          description: string
          ends_at: string
          external_ticket_url: string | null
          format: Database["public"]["Enums"]["event_format"]
          id: string
          languages: string[]
          municipality_id: string | null
          networking_enabled: boolean
          online_url: string | null
          organiser_id: string
          preparation: string | null
          price_note: string | null
          registered_count: number
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          starts_at: string
          status: Database["public"]["Enums"]["event_status"]
          step_free: boolean
          summary: string
          title: string
          updated_at: string
          venue: string | null
        }
        ComputedFields: never
        Insert: {
          accessibility_notes?: string | null
          address?: string | null
          agenda?: NonNullable<Json>
          audience?: Database["public"]["Enums"]["situation_kind"][]
          capacity: number
          category: Database["public"]["Enums"]["event_category"]
          created_at?: string
          created_by?: string | null
          description?: string
          ends_at: string
          external_ticket_url?: string | null
          format: Database["public"]["Enums"]["event_format"]
          id?: string
          languages?: string[]
          municipality_id?: string | null
          networking_enabled?: boolean
          online_url?: string | null
          organiser_id: string
          preparation?: string | null
          price_note?: string | null
          registered_count?: number
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          starts_at: string
          status?: Database["public"]["Enums"]["event_status"]
          step_free?: boolean
          summary: string
          title: string
          updated_at?: string
          venue?: string | null
        }
        Update: {
          accessibility_notes?: string | null
          address?: string | null
          agenda?: NonNullable<Json>
          audience?: Database["public"]["Enums"]["situation_kind"][]
          capacity?: number
          category?: Database["public"]["Enums"]["event_category"]
          created_at?: string
          created_by?: string | null
          description?: string
          ends_at?: string
          external_ticket_url?: string | null
          format?: Database["public"]["Enums"]["event_format"]
          id?: string
          languages?: string[]
          municipality_id?: string | null
          networking_enabled?: boolean
          online_url?: string | null
          organiser_id?: string
          preparation?: string | null
          price_note?: string | null
          registered_count?: number
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["event_status"]
          step_free?: boolean
          summary?: string
          title?: string
          updated_at?: string
          venue?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_organiser_id_fkey"
            columns: ["organiser_id"]
            isOneToOne: false
            referencedRelation: "organisers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      info_areas: {
        Row: {
          id: string
          sort: number
          summary: NonNullable<Json>
          title: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id: string
          sort: number
          summary: NonNullable<Json>
          title: NonNullable<Json>
        }
        Update: {
          id?: string
          sort?: number
          summary?: NonNullable<Json>
          title?: NonNullable<Json>
        }
        Relationships: []
      }
      info_item_sources: {
        Row: {
          info_item_id: string
          sort: number
          source_id: string
        }
        ComputedFields: never
        Insert: {
          info_item_id: string
          sort?: number
          source_id: string
        }
        Update: {
          info_item_id?: string
          sort?: number
          source_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "info_item_sources_info_item_id_fkey"
            columns: ["info_item_id"]
            isOneToOne: false
            referencedRelation: "info_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "info_item_sources_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "info_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      info_items: {
        Row: {
          area_id: string
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["source_kind"]
          municipality_id: string | null
          published: boolean
          slug: string
          sort: number
          steps: NonNullable<Json>
          summary: NonNullable<Json>
          title: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_id: string
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["source_kind"]
          municipality_id?: string | null
          published?: boolean
          slug: string
          sort?: number
          steps?: NonNullable<Json>
          summary: NonNullable<Json>
          title: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          area_id?: string
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["source_kind"]
          municipality_id?: string | null
          published?: boolean
          slug?: string
          sort?: number
          steps?: NonNullable<Json>
          summary?: NonNullable<Json>
          title?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "info_items_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "info_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "info_items_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
        ]
      }
      info_sources: {
        Row: {
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["source_kind"]
          last_checked: string
          publisher: string
          title: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["source_kind"]
          last_checked: string
          publisher: string
          title: string
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["source_kind"]
          last_checked?: string
          publisher?: string
          title?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      municipalities: {
        Row: {
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          id: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          due_at: string
          event_id: string | null
          id: string
          kind: Database["public"]["Enums"]["notification_kind"]
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          due_at?: string
          event_id?: string | null
          id?: string
          kind: Database["public"]["Enums"]["notification_kind"]
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          due_at?: string
          event_id?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["notification_kind"]
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organisers: {
        Row: {
          created_at: string
          description: string | null
          id: string
          kind: Database["public"]["Enums"]["organiser_kind"]
          name: string
          owner_id: string | null
          review_note: string | null
          reviewed_at: string | null
          status: Database["public"]["Enums"]["approval_status"]
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          kind: Database["public"]["Enums"]["organiser_kind"]
          name: string
          owner_id?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
          website?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["organiser_kind"]
          name?: string
          owner_id?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organisers_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          language: string
          municipality_id: string | null
          networking_opt_in: boolean
          role: Database["public"]["Enums"]["app_role"]
          situation: Database["public"]["Enums"]["situation_kind"] | null
          stage: Database["public"]["Enums"]["arrival_stage"] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          language?: string
          municipality_id?: string | null
          networking_opt_in?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          situation?: Database["public"]["Enums"]["situation_kind"] | null
          stage?: Database["public"]["Enums"]["arrival_stage"] | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          language?: string
          municipality_id?: string | null
          networking_opt_in?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          situation?: Database["public"]["Enums"]["situation_kind"] | null
          stage?: Database["public"]["Enums"]["arrival_stage"] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_municipality_id_fkey"
            columns: ["municipality_id"]
            isOneToOne: false
            referencedRelation: "municipalities"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          created_at: string
          id: string
          reason: string
          reporter_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: Database["public"]["Enums"]["report_status"]
          target_id: string
          target_type: Database["public"]["Enums"]["report_target"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason: string
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          target_id: string
          target_type: Database["public"]["Enums"]["report_target"]
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          reporter_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          target_id?: string
          target_type?: Database["public"]["Enums"]["report_target"]
        }
        Relationships: [
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      role_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          note: string | null
          revoked_at: string | null
          role: Database["public"]["Enums"]["app_role"]
          token: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          note?: string | null
          revoked_at?: string | null
          role: Database["public"]["Enums"]["app_role"]
          token?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          note?: string | null
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_invitations_accepted_by_fkey"
            columns: ["accepted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_items: {
        Row: {
          created_at: string
          info_item_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          info_item_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          info_item_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_items_info_item_id_fkey"
            columns: ["info_item_id"]
            isOneToOne: false
            referencedRelation: "info_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_checklist_tasks: {
        Row: {
          done_at: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          done_at?: string
          task_id: string
          user_id: string
        }
        Update: {
          done_at?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_checklist_tasks_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "checklist_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_checklist_tasks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: {
        Args: { p_token: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      admin_analytics: { Args: { p_weeks?: number }; Returns: Json }
      answer_question: {
        Args: { p_answer: string; p_question: string }
        Returns: undefined
      }
      can_give_feedback: { Args: { p_event: string }; Returns: boolean }
      cancel_event: { Args: { p_event: string }; Returns: undefined }
      cancel_registration: { Args: { p_event: string }; Returns: undefined }
      check_in: { Args: { p_code: string; p_event: string }; Returns: string }
      checklist_for: {
        Args: {
          p_municipality: string
          p_situation: Database["public"]["Enums"]["situation_kind"]
          p_stage: Database["public"]["Enums"]["arrival_stage"]
        }
        Returns: {
          area_id: string
          created_at: string
          id: string
          info_item_id: string | null
          slug: string
          sort: number
          source_id: string | null
          summary: NonNullable<Json>
          title: NonNullable<Json>
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "checklist_tasks"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      community_member_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          community_id: string
          members: number
        }[]
      }
      content_metrics: { Args: Record<PropertyKey, never>; Returns: Json }
      delete_my_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      event_attendees: {
        Args: { p_event: string }
        Returns: {
          display_name: string
          situation: Database["public"]["Enums"]["situation_kind"]
        }[]
      }
      event_feedback_summary: {
        Args: { p_event: string }
        Returns: {
          avg_rating: number
          comments: string[]
          responses: number
        }[]
      }
      event_registrants: {
        Args: { p_event: string }
        Returns: {
          checked_in_at: string
          display_name: string
          registered_at: string
          status: Database["public"]["Enums"]["registration_status"]
          user_id: string
        }[]
      }
      export_my_data: { Args: Record<PropertyKey, never>; Returns: Json }
      invitation_preview: {
        Args: { p_token: string }
        Returns: {
          email_hint: string
          expires_at: string
          open: boolean
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
      invite_role: {
        Args: {
          p_email: string
          p_note?: string
          p_role: Database["public"]["Enums"]["app_role"]
        }
        Returns: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          note: string | null
          revoked_at: string | null
          role: Database["public"]["Enums"]["app_role"]
          token: string
        }
        SetofOptions: {
          from: "*"
          to: "role_invitations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_content_editor: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_event_organiser: { Args: { p_event: string }; Returns: boolean }
      is_member: { Args: { p_community: string }; Returns: boolean }
      is_registered: { Args: { p_event: string }; Returns: boolean }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      list_users: {
        Args: { p_search?: string }
        Returns: {
          created_at: string
          display_name: string
          email: string
          id: string
          last_sign_in_at: string
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
      my_organiser_id: { Args: Record<PropertyKey, never>; Returns: string }
      my_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
      organiser_mark_checked_in: {
        Args: { p_event: string; p_user: string }
        Returns: undefined
      }
      organiser_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          avg_rating: number
          capacity: number
          checked_in: number
          event_id: string
          feedback_count: number
          registered: number
          starts_at: string
          status: Database["public"]["Enums"]["event_status"]
          title: string
        }[]
      }
      platform_metrics: { Args: Record<PropertyKey, never>; Returns: Json }
      poll_event: { Args: { p_poll: string }; Returns: string }
      poll_results: {
        Args: { p_poll: string }
        Returns: {
          label: string
          option_id: string
          votes: number
        }[]
      }
      recommended_events: {
        Args: {
          p_limit?: number
          p_municipality: string
          p_situation: Database["public"]["Enums"]["situation_kind"]
        }
        Returns: {
          accessibility_notes: string | null
          address: string | null
          agenda: NonNullable<Json>
          audience: Database["public"]["Enums"]["situation_kind"][]
          capacity: number
          category: Database["public"]["Enums"]["event_category"]
          created_at: string
          created_by: string | null
          description: string
          ends_at: string
          external_ticket_url: string | null
          format: Database["public"]["Enums"]["event_format"]
          id: string
          languages: string[]
          municipality_id: string | null
          networking_enabled: boolean
          online_url: string | null
          organiser_id: string
          preparation: string | null
          price_note: string | null
          registered_count: number
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          starts_at: string
          status: Database["public"]["Enums"]["event_status"]
          step_free: boolean
          summary: string
          title: string
          updated_at: string
          venue: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "events"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      register_for_event: {
        Args: { p_event: string }
        Returns: {
          checked_in_at: string | null
          created_at: string
          event_id: string
          networking_opt_in: boolean
          status: Database["public"]["Enums"]["registration_status"]
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "event_registrations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      resolve_report: {
        Args: { p_action: string; p_report: string }
        Returns: undefined
      }
      review_event: {
        Args: { p_approve: boolean; p_event: string; p_note?: string }
        Returns: undefined
      }
      review_organiser: {
        Args: { p_approve: boolean; p_note?: string; p_organiser: string }
        Returns: undefined
      }
      revoke_invitation: { Args: { p_invitation: string }; Returns: undefined }
      set_event_networking: {
        Args: { p_event: string; p_opt_in: boolean }
        Returns: undefined
      }
      set_user_role: {
        Args: {
          p_role: Database["public"]["Enums"]["app_role"]
          p_user: string
        }
        Returns: undefined
      }
      setting_int: { Args: { p_key: string }; Returns: number }
      system_overview: { Args: { p_days?: number }; Returns: Json }
    }
    Enums: {
      app_role: "user" | "organiser" | "content_admin" | "admin" | "super_admin"
      approval_status: "pending" | "approved" | "rejected"
      arrival_stage: "pre_arrival" | "recently_arrived" | "settled"
      event_category:
        | "welcome"
        | "culture"
        | "embassy_community"
        | "university"
        | "career"
        | "innovation"
        | "family_sports"
        | "volunteering"
        | "language_cafe"
      event_format: "on_site" | "online" | "hybrid"
      event_status: "draft" | "pending" | "approved" | "rejected" | "cancelled"
      notification_kind:
        | "reminder"
        | "event_update"
        | "event_cancelled"
        | "review_result"
      organiser_kind:
        | "university"
        | "employer"
        | "community"
        | "embassy"
        | "municipality"
        | "other"
      registration_status: "registered" | "cancelled"
      report_status: "open" | "actioned" | "dismissed"
      report_target: "event" | "event_question" | "community_post" | "info_item"
      resource_kind: "resource" | "presentation" | "recording" | "certificate"
      situation_kind:
        | "student"
        | "researcher"
        | "professional"
        | "job_seeker"
        | "partner"
        | "family"
        | "other"
      source_kind: "official" | "community"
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
      app_role: ["user", "organiser", "content_admin", "admin", "super_admin"],
      approval_status: ["pending", "approved", "rejected"],
      arrival_stage: ["pre_arrival", "recently_arrived", "settled"],
      event_category: [
        "welcome",
        "culture",
        "embassy_community",
        "university",
        "career",
        "innovation",
        "family_sports",
        "volunteering",
        "language_cafe",
      ],
      event_format: ["on_site", "online", "hybrid"],
      event_status: ["draft", "pending", "approved", "rejected", "cancelled"],
      notification_kind: [
        "reminder",
        "event_update",
        "event_cancelled",
        "review_result",
      ],
      organiser_kind: [
        "university",
        "employer",
        "community",
        "embassy",
        "municipality",
        "other",
      ],
      registration_status: ["registered", "cancelled"],
      report_status: ["open", "actioned", "dismissed"],
      report_target: ["event", "event_question", "community_post", "info_item"],
      resource_kind: ["resource", "presentation", "recording", "certificate"],
      situation_kind: [
        "student",
        "researcher",
        "professional",
        "job_seeker",
        "partner",
        "family",
        "other",
      ],
      source_kind: ["official", "community"],
    },
  },
} as const
