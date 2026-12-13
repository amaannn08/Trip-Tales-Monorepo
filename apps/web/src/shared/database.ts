export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      embedding_jobs: {
        Row: {
          attempts: number;
          available_at: string;
          post_id: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          available_at?: string;
          post_id: string;
          version: number;
        };
        Update: {
          attempts?: number;
          available_at?: string;
          post_id?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "embedding_jobs_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: true;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      media_cleanup: {
        Row: {
          available_at: string;
          path: string;
        };
        ComputedFields: never;
        Insert: {
          available_at?: string;
          path: string;
        };
        Update: {
          available_at?: string;
          path?: string;
        };
        Relationships: [];
      };
      post_embeddings: {
        Row: {
          chunk: number;
          embedding: string;
          model: string;
          post_id: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          chunk: number;
          embedding: string;
          model: string;
          post_id: string;
          version: number;
        };
        Update: {
          chunk?: number;
          embedding?: string;
          model?: string;
          post_id?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "post_embeddings_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      post_media: {
        Row: {
          id: string;
          path: string;
          position: number;
          post_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          path: string;
          position: number;
          post_id: string;
        };
        Update: {
          id?: string;
          path?: string;
          position?: number;
          post_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_media_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      posts: {
        Row: {
          author_id: string;
          budget_per_person: number | null;
          content_version: number;
          created_at: string;
          currency: string;
          description: string;
          destination: string;
          duration_days: number | null;
          end_date: string | null;
          id: string;
          origin: string | null;
          published_at: string | null;
          rating: number | null;
          recommendations: string | null;
          search_text: string | null;
          search_vector: unknown;
          start_date: string | null;
          status: string;
          tags: string[];
          things_to_avoid: string | null;
          title: string;
          transport_modes: string[];
          travel_group: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          budget_per_person?: number | null;
          content_version?: number;
          created_at?: string;
          currency?: string;
          description?: string;
          destination?: string;
          duration_days?: number | null;
          end_date?: string | null;
          id?: string;
          origin?: string | null;
          published_at?: string | null;
          rating?: number | null;
          recommendations?: string | null;
          search_text?: string | null;
          search_vector?: unknown;
          start_date?: string | null;
          status?: string;
          tags?: string[];
          things_to_avoid?: string | null;
          title?: string;
          transport_modes?: string[];
          travel_group?: string | null;
          updated_at?: string;
        };
        Update: {
          author_id?: string;
          budget_per_person?: number | null;
          content_version?: number;
          created_at?: string;
          currency?: string;
          description?: string;
          destination?: string;
          duration_days?: number | null;
          end_date?: string | null;
          id?: string;
          origin?: string | null;
          published_at?: string | null;
          rating?: number | null;
          recommendations?: string | null;
          search_text?: string | null;
          search_vector?: unknown;
          start_date?: string | null;
          status?: string;
          tags?: string[];
          things_to_avoid?: string | null;
          title?: string;
          transport_modes?: string[];
          travel_group?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          display_name: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          display_name?: string;
          id: string;
        };
        Update: {
          display_name?: string;
          id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      add_photo: {
        Args: { object_path: string; owner_id: string; story: string };
        Returns: {
          id: string;
          path: string;
          position: number;
          post_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "post_media";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      claim_story: {
        Args: Record<PropertyKey, never>;
        Returns: {
          author_id: string;
          budget_per_person: number | null;
          content_version: number;
          created_at: string;
          currency: string;
          description: string;
          destination: string;
          duration_days: number | null;
          end_date: string | null;
          id: string;
          origin: string | null;
          published_at: string | null;
          rating: number | null;
          recommendations: string | null;
          search_text: string | null;
          search_vector: unknown;
          start_date: string | null;
          status: string;
          tags: string[];
          things_to_avoid: string | null;
          title: string;
          transport_modes: string[];
          travel_group: string | null;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "posts";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      find_stories: {
        Args: { filters: Json; query_vector?: string };
        Returns: {
          score: number;
          story_id: string;
        }[];
      };
      finish_story: {
        Args: {
          encoder: string;
          revision: number;
          story: string;
          vectors: Json;
        };
        Returns: boolean;
      };
      order_photos: {
        Args: { ids: string[]; owner_id: string; story: string };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
