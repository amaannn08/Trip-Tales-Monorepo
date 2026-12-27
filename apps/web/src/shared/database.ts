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
      agent_packages: {
        Row: {
          active: boolean;
          agent_id: string;
          best_months: number[];
          created_at: string;
          customizable: boolean;
          destination: string;
          duration_days: number;
          duration_nights: number;
          exclusions: string[];
          highlights: string[];
          id: string;
          inclusions: string[];
          itinerary_summary: NonNullable<Json>;
          max_pax: number;
          min_pax: number;
          price_inr_minor: number;
          price_scope: string;
          slug: string;
          states: string[];
          title: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          agent_id: string;
          best_months?: number[];
          created_at?: string;
          customizable?: boolean;
          destination: string;
          duration_days: number;
          duration_nights: number;
          exclusions?: string[];
          highlights?: string[];
          id?: string;
          inclusions?: string[];
          itinerary_summary?: NonNullable<Json>;
          max_pax?: number;
          min_pax?: number;
          price_inr_minor: number;
          price_scope?: string;
          slug: string;
          states?: string[];
          title: string;
        };
        Update: {
          active?: boolean;
          agent_id?: string;
          best_months?: number[];
          created_at?: string;
          customizable?: boolean;
          destination?: string;
          duration_days?: number;
          duration_nights?: number;
          exclusions?: string[];
          highlights?: string[];
          id?: string;
          inclusions?: string[];
          itinerary_summary?: NonNullable<Json>;
          max_pax?: number;
          min_pax?: number;
          price_inr_minor?: number;
          price_scope?: string;
          slug?: string;
          states?: string[];
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "agent_packages_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "travel_agents";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_events: {
        Row: {
          action: string | null;
          actor: string | null;
          created_at: string | null;
          id: string;
          target: string | null;
        };
        ComputedFields: never;
        Insert: {
          action?: string | null;
          actor?: string | null;
          created_at?: string | null;
          id?: string;
          target?: string | null;
        };
        Update: {
          action?: string | null;
          actor?: string | null;
          created_at?: string | null;
          id?: string;
          target?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "audit_events_actor_fkey";
            columns: ["actor"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      bookmarks: {
        Row: {
          collection: string | null;
          created_at: string | null;
          post_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          collection?: string | null;
          created_at?: string | null;
          post_id: string;
          user_id: string;
        };
        Update: {
          collection?: string | null;
          created_at?: string | null;
          post_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bookmarks_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookmarks_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      comment_votes: {
        Row: {
          comment_id: string;
          user_id: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          comment_id: string;
          user_id: string;
          value: number;
        };
        Update: {
          comment_id?: string;
          user_id?: string;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "comment_votes_comment_id_fkey";
            columns: ["comment_id"];
            isOneToOne: false;
            referencedRelation: "comments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comment_votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      comments: {
        Row: {
          author_id: string;
          body: string;
          created_at: string | null;
          deleted: boolean | null;
          depth: number;
          id: string;
          parent_id: string | null;
          post_id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          body: string;
          created_at?: string | null;
          deleted?: boolean | null;
          depth?: number;
          id?: string;
          parent_id?: string | null;
          post_id: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          created_at?: string | null;
          deleted?: boolean | null;
          depth?: number;
          id?: string;
          parent_id?: string | null;
          post_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "comments_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comments_parent_id_post_id_fkey";
            columns: ["parent_id", "post_id"];
            isOneToOne: false;
            referencedRelation: "comments";
            referencedColumns: ["id", "post_id"];
          },
          {
            foreignKeyName: "comments_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      communities: {
        Row: {
          created_at: string | null;
          description: string;
          name: string;
          owner_id: string | null;
          restricted: boolean | null;
          rules: string;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          description?: string;
          name: string;
          owner_id?: string | null;
          restricted?: boolean | null;
          rules?: string;
          slug: string;
        };
        Update: {
          created_at?: string | null;
          description?: string;
          name?: string;
          owner_id?: string | null;
          restricted?: boolean | null;
          rules?: string;
          slug?: string;
        };
        Relationships: [
          {
            foreignKeyName: "communities_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      conversations: {
        Row: {
          created_at: string | null;
          id: string;
          title: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          id?: string;
          title?: string | null;
          user_id?: string | null;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          title?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "conversations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      destination_hubs: {
        Row: {
          aliases: string[];
          avg_daily_budget_inr: number;
          avoid_months: number[];
          best_months: number[];
          created_at: string;
          name: string;
          nearest_airports: NonNullable<Json>;
          nearest_stations: NonNullable<Json>;
          permits_required: string | null;
          slug: string;
          state: string;
          summary: string;
        };
        ComputedFields: never;
        Insert: {
          aliases?: string[];
          avg_daily_budget_inr: number;
          avoid_months?: number[];
          best_months?: number[];
          created_at?: string;
          name: string;
          nearest_airports?: NonNullable<Json>;
          nearest_stations?: NonNullable<Json>;
          permits_required?: string | null;
          slug: string;
          state: string;
          summary: string;
        };
        Update: {
          aliases?: string[];
          avg_daily_budget_inr?: number;
          avoid_months?: number[];
          best_months?: number[];
          created_at?: string;
          name?: string;
          nearest_airports?: NonNullable<Json>;
          nearest_stations?: NonNullable<Json>;
          permits_required?: string | null;
          slug?: string;
          state?: string;
          summary?: string;
        };
        Relationships: [];
      };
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
      itineraries: {
        Row: {
          id: string;
          owner_id: string | null;
          plan: NonNullable<Json>;
          share_id: string | null;
          updated_at: string | null;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          owner_id?: string | null;
          plan: NonNullable<Json>;
          share_id?: string | null;
          updated_at?: string | null;
          version?: number;
        };
        Update: {
          id?: string;
          owner_id?: string | null;
          plan?: NonNullable<Json>;
          share_id?: string | null;
          updated_at?: string | null;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "itineraries_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      itinerary_members: {
        Row: {
          itinerary_id: string;
          role: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          itinerary_id: string;
          role?: string | null;
          user_id: string;
        };
        Update: {
          itinerary_id?: string;
          role?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "itinerary_members_itinerary_id_fkey";
            columns: ["itinerary_id"];
            isOneToOne: false;
            referencedRelation: "itineraries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "itinerary_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      itinerary_versions: {
        Row: {
          itinerary_id: string;
          plan: Json | null;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          itinerary_id: string;
          plan?: Json | null;
          version: number;
        };
        Update: {
          itinerary_id?: string;
          plan?: Json | null;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "itinerary_versions_itinerary_id_fkey";
            columns: ["itinerary_id"];
            isOneToOne: false;
            referencedRelation: "itineraries";
            referencedColumns: ["id"];
          },
        ];
      };
      knowledge_notes: {
        Row: {
          category: string;
          embedding: string | null;
          id: string;
          place: string;
          related_place: string | null;
          relation: string | null;
          search_terms: string;
          source_id: string;
          summary: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          category?: string;
          embedding?: string | null;
          id: string;
          place: string;
          related_place?: string | null;
          relation?: string | null;
          search_terms: string;
          source_id: string;
          summary: string;
          title: string;
        };
        Update: {
          category?: string;
          embedding?: string | null;
          id?: string;
          place?: string;
          related_place?: string | null;
          relation?: string | null;
          search_terms?: string;
          source_id?: string;
          summary?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "knowledge_notes_place_fkey";
            columns: ["place"];
            isOneToOne: false;
            referencedRelation: "knowledge_places";
            referencedColumns: ["slug"];
          },
          {
            foreignKeyName: "knowledge_notes_related_place_fkey";
            columns: ["related_place"];
            isOneToOne: false;
            referencedRelation: "knowledge_places";
            referencedColumns: ["slug"];
          },
          {
            foreignKeyName: "knowledge_notes_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "knowledge_sources";
            referencedColumns: ["id"];
          },
        ];
      };
      knowledge_places: {
        Row: {
          aliases: string[];
          name: string;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          aliases: string[];
          name: string;
          slug: string;
        };
        Update: {
          aliases?: string[];
          name?: string;
          slug?: string;
        };
        Relationships: [];
      };
      knowledge_sources: {
        Row: {
          checked_on: string;
          id: string;
          kind: string;
          published_on: string | null;
          publisher: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          checked_on: string;
          id: string;
          kind: string;
          published_on?: string | null;
          publisher: string;
          url: string;
        };
        Update: {
          checked_on?: string;
          id?: string;
          kind?: string;
          published_on?: string | null;
          publisher?: string;
          url?: string;
        };
        Relationships: [];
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
      members: {
        Row: {
          community: string;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          community: string;
          role?: string;
          user_id: string;
        };
        Update: {
          community?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "members_community_fkey";
            columns: ["community"];
            isOneToOne: false;
            referencedRelation: "communities";
            referencedColumns: ["slug"];
          },
          {
            foreignKeyName: "members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          body: string;
          cards: NonNullable<Json>;
          conversation_id: string | null;
          created_at: string | null;
          feedback: number | null;
          id: string;
          role: string;
          sources: Json | null;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          cards?: NonNullable<Json>;
          conversation_id?: string | null;
          created_at?: string | null;
          feedback?: number | null;
          id?: string;
          role: string;
          sources?: Json | null;
        };
        Update: {
          body?: string;
          cards?: NonNullable<Json>;
          conversation_id?: string | null;
          created_at?: string | null;
          feedback?: number | null;
          id?: string;
          role?: string;
          sources?: Json | null;
        };
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          created_at: string | null;
          href: string;
          id: string;
          message: string;
          seen: boolean | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          href: string;
          id?: string;
          message: string;
          seen?: boolean | null;
          user_id?: string | null;
        };
        Update: {
          created_at?: string | null;
          href?: string;
          id?: string;
          message?: string;
          seen?: boolean | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      package_inquiries: {
        Row: {
          agent_id: string;
          budget_inr_minor: number | null;
          conversation_id: string | null;
          created_at: string;
          id: string;
          notes: string;
          origin_city: string;
          package_id: string;
          pax: number;
          status: string;
          travel_start: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          agent_id: string;
          budget_inr_minor?: number | null;
          conversation_id?: string | null;
          created_at?: string;
          id?: string;
          notes?: string;
          origin_city: string;
          package_id: string;
          pax?: number;
          status?: string;
          travel_start?: string | null;
          user_id: string;
        };
        Update: {
          agent_id?: string;
          budget_inr_minor?: number | null;
          conversation_id?: string | null;
          created_at?: string;
          id?: string;
          notes?: string;
          origin_city?: string;
          package_id?: string;
          pax?: number;
          status?: string;
          travel_start?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "package_inquiries_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "travel_agents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "package_inquiries_package_id_fkey";
            columns: ["package_id"];
            isOneToOne: false;
            referencedRelation: "agent_packages";
            referencedColumns: ["id"];
          },
        ];
      };
      poll_votes: {
        Row: {
          choice: number;
          post_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          choice: number;
          post_id: string;
          user_id: string;
        };
        Update: {
          choice?: number;
          post_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "poll_votes_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "poll_votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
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
      post_votes: {
        Row: {
          post_id: string;
          user_id: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          post_id: string;
          user_id: string;
          value: number;
        };
        Update: {
          post_id?: string;
          user_id?: string;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "post_votes_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      posts: {
        Row: {
          author_id: string;
          budget_per_person: number | null;
          community: string | null;
          content_version: number;
          created_at: string;
          currency: string;
          description: string;
          destination: string;
          duration_days: number | null;
          end_date: string | null;
          extras: NonNullable<Json>;
          flair: string | null;
          id: string;
          locked: boolean | null;
          origin: string | null;
          pinned: boolean | null;
          post_type: string;
          published_at: string | null;
          rating: number | null;
          recommendations: string | null;
          removed: boolean;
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
          community?: string | null;
          content_version?: number;
          created_at?: string;
          currency?: string;
          description?: string;
          destination?: string;
          duration_days?: number | null;
          end_date?: string | null;
          extras?: NonNullable<Json>;
          flair?: string | null;
          id?: string;
          locked?: boolean | null;
          origin?: string | null;
          pinned?: boolean | null;
          post_type?: string;
          published_at?: string | null;
          rating?: number | null;
          recommendations?: string | null;
          removed?: boolean;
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
          community?: string | null;
          content_version?: number;
          created_at?: string;
          currency?: string;
          description?: string;
          destination?: string;
          duration_days?: number | null;
          end_date?: string | null;
          extras?: NonNullable<Json>;
          flair?: string | null;
          id?: string;
          locked?: boolean | null;
          origin?: string | null;
          pinned?: boolean | null;
          post_type?: string;
          published_at?: string | null;
          rating?: number | null;
          recommendations?: string | null;
          removed?: boolean;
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
          {
            foreignKeyName: "posts_community_fkey";
            columns: ["community"];
            isOneToOne: false;
            referencedRelation: "communities";
            referencedColumns: ["slug"];
          },
        ];
      };
      preferences: {
        Row: {
          settings: NonNullable<Json>;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          settings?: NonNullable<Json>;
          user_id: string;
        };
        Update: {
          settings?: NonNullable<Json>;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "preferences_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          bio: string | null;
          display_name: string;
          id: string;
          joined_at: string | null;
          username: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          bio?: string | null;
          display_name?: string;
          id: string;
          joined_at?: string | null;
          username?: string | null;
        };
        Update: {
          avatar_url?: string | null;
          bio?: string | null;
          display_name?: string;
          id?: string;
          joined_at?: string | null;
          username?: string | null;
        };
        Relationships: [];
      };
      reddit_story_sources: {
        Row: {
          checked_on: string;
          post_id: string;
          posted_on: string | null;
          replies: NonNullable<Json>;
          subreddit: string;
          thread_id: string;
          url: string;
          withdrawn: boolean;
        };
        ComputedFields: never;
        Insert: {
          checked_on: string;
          post_id: string;
          posted_on?: string | null;
          replies?: NonNullable<Json>;
          subreddit: string;
          thread_id: string;
          url: string;
          withdrawn?: boolean;
        };
        Update: {
          checked_on?: string;
          post_id?: string;
          posted_on?: string | null;
          replies?: NonNullable<Json>;
          subreddit?: string;
          thread_id?: string;
          url?: string;
          withdrawn?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "reddit_story_sources_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: true;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      relationships: {
        Row: {
          kind: string;
          target: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          kind: string;
          target: string;
          user_id: string;
        };
        Update: {
          kind?: string;
          target?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "relationships_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      reports: {
        Row: {
          comment_id: string | null;
          created_at: string | null;
          decision: string | null;
          id: string;
          post_id: string | null;
          reason: string;
          reporter: string | null;
          reviewer: string | null;
        };
        ComputedFields: never;
        Insert: {
          comment_id?: string | null;
          created_at?: string | null;
          decision?: string | null;
          id?: string;
          post_id?: string | null;
          reason: string;
          reporter?: string | null;
          reviewer?: string | null;
        };
        Update: {
          comment_id?: string | null;
          created_at?: string | null;
          decision?: string | null;
          id?: string;
          post_id?: string | null;
          reason?: string;
          reporter?: string | null;
          reviewer?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "reports_comment_id_post_id_fkey";
            columns: ["comment_id", "post_id"];
            isOneToOne: false;
            referencedRelation: "comments";
            referencedColumns: ["id", "post_id"];
          },
          {
            foreignKeyName: "reports_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_reporter_fkey";
            columns: ["reporter"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_reviewer_fkey";
            columns: ["reviewer"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      travel_agents: {
        Row: {
          active: boolean;
          bio: string;
          city: string;
          created_at: string;
          email: string | null;
          id: string;
          name: string;
          owner_user_id: string | null;
          rating_avg: number;
          slug: string;
          states_covered: string[];
          verified: boolean;
          website: string | null;
          whatsapp: string | null;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          bio?: string;
          city: string;
          created_at?: string;
          email?: string | null;
          id?: string;
          name: string;
          owner_user_id?: string | null;
          rating_avg?: number;
          slug: string;
          states_covered?: string[];
          verified?: boolean;
          website?: string | null;
          whatsapp?: string | null;
        };
        Update: {
          active?: boolean;
          bio?: string;
          city?: string;
          created_at?: string;
          email?: string | null;
          id?: string;
          name?: string;
          owner_user_id?: string | null;
          rating_avg?: number;
          slug?: string;
          states_covered?: string[];
          verified?: boolean;
          website?: string | null;
          whatsapp?: string | null;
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
          community: string | null;
          content_version: number;
          created_at: string;
          currency: string;
          description: string;
          destination: string;
          duration_days: number | null;
          end_date: string | null;
          extras: NonNullable<Json>;
          flair: string | null;
          id: string;
          locked: boolean | null;
          origin: string | null;
          pinned: boolean | null;
          post_type: string;
          published_at: string | null;
          rating: number | null;
          recommendations: string | null;
          removed: boolean;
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
      community_feed: {
        Args: {
          feed_mode: string;
          folder: string;
          group_slug: string;
          profile_name: string;
          start_at: number;
          viewer_id: string;
        };
        Returns: {
          story_id: string;
        }[];
      };
      find_destination_notes: {
        Args: {
          category_filter?: string;
          destination_filter?: string;
          query_vector?: string;
          question: string;
        };
        Returns: {
          category: string;
          checked_on: string;
          excerpt: string;
          id: string;
          kind: string;
          place: string;
          published_on: string;
          publisher: string;
          related_place: string;
          relation: string;
          title: string;
          url: string;
        }[];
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
      import_reddit_story: {
        Args: { editor: string; source: Json; story: Json };
        Returns: string;
      };
      new_community: {
        Args: { creator: string; details: Json };
        Returns: undefined;
      };
      order_photos: {
        Args: { ids: string[]; owner_id: string; story: string };
        Returns: undefined;
      };
      restore_reddit_story: {
        Args: { editor: string; source: Json; story: Json };
        Returns: string;
      };
      withdraw_reddit_story: { Args: { thread: string }; Returns: boolean };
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
