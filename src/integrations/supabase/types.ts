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
      ai_matches: {
        Row: {
          action: string | null
          created_at: string
          day: string
          id: string
          match_user_id: string
          reason: string | null
          score: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          created_at?: string
          day?: string
          id?: string
          match_user_id: string
          reason?: string | null
          score?: number
          user_id: string
        }
        Update: {
          action?: string | null
          created_at?: string
          day?: string
          id?: string
          match_user_id?: string
          reason?: string | null
          score?: number
          user_id?: string
        }
        Relationships: []
      }
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_members: {
        Row: {
          conversation_id: string
          joined_at: string
          last_read_at: string
          typing_until: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          joined_at?: string
          last_read_at?: string
          typing_until?: string | null
          user_id: string
        }
        Update: {
          conversation_id?: string
          joined_at?: string
          last_read_at?: string
          typing_until?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_members_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          created_by: string
          id: string
          kind: string
          last_message_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          kind?: string
          last_message_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          kind?: string
          last_message_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_background_entitlements: {
        Row: {
          paypal_capture_id: string
          purchased_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          paypal_capture_id: string
          purchased_at?: string
          user_id: string
        }
        Update: {
          paypal_capture_id?: string
          purchased_at?: string
          user_id?: string
        }
        Relationships: []
      }
      custom_background_preferences: {
        Row: {
          background_key: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          background_key: string
          updated_at?: string
          user_id: string
        }
        Update: {
          background_key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_matches: {
        Row: {
          action: string | null
          created_at: string
          day: string
          id: string
          match_user_id: string
          opened_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          created_at?: string
          day?: string
          id?: string
          match_user_id: string
          opened_at?: string | null
          user_id: string
        }
        Update: {
          action?: string | null
          created_at?: string
          day?: string
          id?: string
          match_user_id?: string
          opened_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_matches_match_user_id_fkey"
            columns: ["match_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_matches_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          duration_s: number | null
          expires_at: string | null
          id: string
          kind: string
          media_url: string | null
          opened_at: string | null
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          conversation_id: string
          created_at?: string
          duration_s?: number | null
          expires_at?: string | null
          id?: string
          kind?: string
          media_url?: string | null
          opened_at?: string | null
          read_at?: string | null
          sender_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          duration_s?: number | null
          expires_at?: string | null
          id?: string
          kind?: string
          media_url?: string | null
          opened_at?: string | null
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      parlour_members: {
        Row: {
          joined_at: string
          parlour_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string
          parlour_id: string
          role?: string
          user_id: string
        }
        Update: {
          joined_at?: string
          parlour_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "parlour_members_parlour_id_fkey"
            columns: ["parlour_id"]
            isOneToOne: false
            referencedRelation: "parlours"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parlour_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      parlour_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          parlour_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          parlour_id: string
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          parlour_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "parlour_messages_parlour_id_fkey"
            columns: ["parlour_id"]
            isOneToOne: false
            referencedRelation: "parlours"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parlour_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      parlours: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          id: string
          image_url: string | null
          name: string
          pinned_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          image_url?: string | null
          name: string
          pinned_message_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          image_url?: string | null
          name?: string
          pinned_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "parlours_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          author_id: string
          caption: string
          created_at: string
          expires_at: string | null
          id: string
          image_url: string | null
          kind: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          caption?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          image_url?: string | null
          kind?: string
        }
        Update: {
          author_id?: string
          caption?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          image_url?: string | null
          kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          age: number | null
          avatar_url: string | null
          bio: string | null
          body_type: string | null
          cc_enabled: boolean
          cc_end: string | null
          cc_radius_m: number
          cc_start: string | null
          created_at: string
          ethnicity: string | null
          handle: string | null
          height_cm: number | null
          hue: number
          id: string
          incognito: boolean
          interests: string[]
          kinks: string[]
          last_seen: string
          lat: number | null
          live_until: string | null
          lng: number | null
          looking_for: string[]
          name: string
          online: boolean
          position: string | null
          updated_at: string
          vibe: string | null
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          avatar_url?: string | null
          bio?: string | null
          body_type?: string | null
          cc_enabled?: boolean
          cc_end?: string | null
          cc_radius_m?: number
          cc_start?: string | null
          created_at?: string
          ethnicity?: string | null
          handle?: string | null
          height_cm?: number | null
          hue?: number
          id: string
          incognito?: boolean
          interests?: string[]
          kinks?: string[]
          last_seen?: string
          lat?: number | null
          live_until?: string | null
          lng?: number | null
          looking_for?: string[]
          name?: string
          online?: boolean
          position?: string | null
          updated_at?: string
          vibe?: string | null
        }
        Update: {
          age?: number | null
          avatar_url?: string | null
          bio?: string | null
          body_type?: string | null
          cc_enabled?: boolean
          cc_end?: string | null
          cc_radius_m?: number
          cc_start?: string | null
          created_at?: string
          ethnicity?: string | null
          handle?: string | null
          height_cm?: number | null
          hue?: number
          id?: string
          incognito?: boolean
          interests?: string[]
          kinks?: string[]
          last_seen?: string
          lat?: number | null
          live_until?: string | null
          lng?: number | null
          looking_for?: string[]
          name?: string
          online?: boolean
          position?: string | null
          updated_at?: string
          vibe?: string | null
        }
        Relationships: []
      }
      qr_sessions: {
        Row: {
          claimed: boolean
          created_at: string
          expires_at: string
          token: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          claimed?: boolean
          created_at?: string
          expires_at?: string
          token: string
          user_id?: string | null
        }
        Update: {
          claimed?: boolean
          created_at?: string
          expires_at?: string
          token?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "qr_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      visits: {
        Row: {
          created_at: string
          id: string
          profile_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          profile_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          profile_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "visits_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_visitor_id_fkey"
            columns: ["visitor_id"]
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
      get_followers_count: { Args: { _profile: string }; Returns: number }
      get_or_create_dm: { Args: { _other: string }; Returns: string }
      get_posts_engagement: {
        Args: { _post_ids: string[] }
        Returns: {
          comments_count: number
          liked_by_me: boolean
          likes_count: number
          post_id: string
        }[]
      }
      is_blocked: { Args: { _a: string; _b: string }; Returns: boolean }
      is_conversation_member: {
        Args: { _conv: string; _user: string }
        Returns: boolean
      }
      is_following: {
        Args: { _follower: string; _following: string }
        Returns: boolean
      }
      is_parlour_member: { Args: { _p: string; _u: string }; Returns: boolean }
      mutual_follow: { Args: { _a: string; _b: string }; Returns: boolean }
      open_ephemeral_message: { Args: { _id: string }; Returns: string }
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
