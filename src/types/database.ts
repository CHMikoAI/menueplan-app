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
      ingredients: {
        Row: {
          blv_id: number | null
          blv_name: string | null
          carbs_per_100g: number
          category: Database["public"]["Enums"]["ingredient_category"]
          created_at: string
          default_unit: Database["public"]["Enums"]["unit"]
          fat_per_100g: number
          fiber_per_100g: number
          grams_per_piece: number | null
          id: string
          is_pantry_default: boolean
          kcal_per_100g: number
          kj_per_100g: number
          name: string
          nutrition_source: Database["public"]["Enums"]["nutrition_source"]
          protein_per_100g: number
          salt_per_100g: number
          saturated_fat_per_100g: number
          sugar_per_100g: number
        }
        ComputedFields: never
        Insert: {
          blv_id?: number | null
          blv_name?: string | null
          carbs_per_100g?: number
          category?: Database["public"]["Enums"]["ingredient_category"]
          created_at?: string
          default_unit?: Database["public"]["Enums"]["unit"]
          fat_per_100g?: number
          fiber_per_100g?: number
          grams_per_piece?: number | null
          id?: string
          is_pantry_default?: boolean
          kcal_per_100g?: number
          kj_per_100g?: number
          name: string
          nutrition_source?: Database["public"]["Enums"]["nutrition_source"]
          protein_per_100g?: number
          salt_per_100g?: number
          saturated_fat_per_100g?: number
          sugar_per_100g?: number
        }
        Update: {
          blv_id?: number | null
          blv_name?: string | null
          carbs_per_100g?: number
          category?: Database["public"]["Enums"]["ingredient_category"]
          created_at?: string
          default_unit?: Database["public"]["Enums"]["unit"]
          fat_per_100g?: number
          fiber_per_100g?: number
          grams_per_piece?: number | null
          id?: string
          is_pantry_default?: boolean
          kcal_per_100g?: number
          kj_per_100g?: number
          name?: string
          nutrition_source?: Database["public"]["Enums"]["nutrition_source"]
          protein_per_100g?: number
          salt_per_100g?: number
          saturated_fat_per_100g?: number
          sugar_per_100g?: number
        }
        Relationships: []
      }
      manual_items: {
        Row: {
          category: Database["public"]["Enums"]["ingredient_category"]
          checked: boolean
          created_at: string
          id: string
          label: string
          plan_id: string
        }
        ComputedFields: never
        Insert: {
          category?: Database["public"]["Enums"]["ingredient_category"]
          checked?: boolean
          created_at?: string
          id?: string
          label: string
          plan_id: string
        }
        Update: {
          category?: Database["public"]["Enums"]["ingredient_category"]
          checked?: boolean
          created_at?: string
          id?: string
          label?: string
          plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "manual_items_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "meal_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_plan_items: {
        Row: {
          created_at: string
          day: number
          id: string
          plan_id: string
          portions: number
          recipe_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: number
          id?: string
          plan_id: string
          portions: number
          recipe_id: string
        }
        Update: {
          created_at?: string
          day?: number
          id?: string
          plan_id?: string
          portions?: number
          recipe_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_plan_items_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "meal_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_plan_items_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_plans: {
        Row: {
          created_at: string
          id: string
          updated_at: string
          user_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
          week_start: string
        }
        Update: {
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
          week_start?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          is_admin: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          is_admin?: boolean
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          is_admin?: boolean
        }
        Relationships: []
      }
      ratings: {
        Row: {
          cooked_at: string
          rating: Database["public"]["Enums"]["rating_value"]
          recipe_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cooked_at?: string
          rating: Database["public"]["Enums"]["rating_value"]
          recipe_id: string
          user_id?: string
        }
        Update: {
          cooked_at?: string
          rating?: Database["public"]["Enums"]["rating_value"]
          recipe_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ratings_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_ingredients: {
        Row: {
          amount: number
          id: string
          ingredient_id: string
          note: string | null
          position: number
          recipe_id: string
          reference_type: Database["public"]["Enums"]["reference_type"] | null
          side_type: Database["public"]["Enums"]["side_type"] | null
          unit: Database["public"]["Enums"]["unit"]
        }
        ComputedFields: never
        Insert: {
          amount: number
          id?: string
          ingredient_id: string
          note?: string | null
          position?: number
          recipe_id: string
          reference_type?: Database["public"]["Enums"]["reference_type"] | null
          side_type?: Database["public"]["Enums"]["side_type"] | null
          unit: Database["public"]["Enums"]["unit"]
        }
        Update: {
          amount?: number
          id?: string
          ingredient_id?: string
          note?: string | null
          position?: number
          recipe_id?: string
          reference_type?: Database["public"]["Enums"]["reference_type"] | null
          side_type?: Database["public"]["Enums"]["side_type"] | null
          unit?: Database["public"]["Enums"]["unit"]
        }
        Relationships: [
          {
            foreignKeyName: "recipe_ingredients_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_ingredients_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_notes: {
        Row: {
          note: string
          recipe_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          note: string
          recipe_id: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          note?: string
          recipe_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_notes_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_step_ingredients: {
        Row: {
          recipe_ingredient_id: string
          share: number
          step_id: string
        }
        ComputedFields: never
        Insert: {
          recipe_ingredient_id: string
          share?: number
          step_id: string
        }
        Update: {
          recipe_ingredient_id?: string
          share?: number
          step_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_step_ingredients_recipe_ingredient_id_fkey"
            columns: ["recipe_ingredient_id"]
            isOneToOne: false
            referencedRelation: "recipe_ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_step_ingredients_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "recipe_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_steps: {
        Row: {
          action: Database["public"]["Enums"]["step_action"] | null
          content: string
          id: string
          position: number
          recipe_id: string
          timer_seconds: number | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          action?: Database["public"]["Enums"]["step_action"] | null
          content: string
          id?: string
          position: number
          recipe_id: string
          timer_seconds?: number | null
          title?: string | null
        }
        Update: {
          action?: Database["public"]["Enums"]["step_action"] | null
          content?: string
          id?: string
          position?: number
          recipe_id?: string
          timer_seconds?: number | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recipe_steps_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
      recipes: {
        Row: {
          active_minutes: number
          base_portions: number
          created_at: string
          cuisine: string | null
          description: string | null
          freshness: Database["public"]["Enums"]["freshness"]
          id: string
          image_url: string | null
          protein_source: Database["public"]["Enums"]["protein_source"]
          tags: string[]
          title: string
          total_minutes: number
        }
        ComputedFields: never
        Insert: {
          active_minutes: number
          base_portions?: number
          created_at?: string
          cuisine?: string | null
          description?: string | null
          freshness: Database["public"]["Enums"]["freshness"]
          id?: string
          image_url?: string | null
          protein_source: Database["public"]["Enums"]["protein_source"]
          tags?: string[]
          title: string
          total_minutes: number
        }
        Update: {
          active_minutes?: number
          base_portions?: number
          created_at?: string
          cuisine?: string | null
          description?: string | null
          freshness?: Database["public"]["Enums"]["freshness"]
          id?: string
          image_url?: string | null
          protein_source?: Database["public"]["Enums"]["protein_source"]
          tags?: string[]
          title?: string
          total_minutes?: number
        }
        Relationships: []
      }
      shopping_checks: {
        Row: {
          checked_at: string
          item_key: string
          plan_id: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          item_key: string
          plan_id: string
        }
        Update: {
          checked_at?: string
          item_key?: string
          plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopping_checks_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "meal_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      user_pantry: {
        Row: {
          ingredient_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ingredient_id: string
          user_id?: string
        }
        Update: {
          ingredient_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_pantry_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "ingredients"
            referencedColumns: ["id"]
          },
        ]
      }
      user_reference_amounts: {
        Row: {
          grams_per_portion: number
          reference_type: Database["public"]["Enums"]["reference_type"]
          side_type: Database["public"]["Enums"]["side_type"] | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          grams_per_portion: number
          reference_type: Database["public"]["Enums"]["reference_type"]
          side_type?: Database["public"]["Enums"]["side_type"] | null
          user_id?: string
        }
        Update: {
          grams_per_portion?: number
          reference_type?: Database["public"]["Enums"]["reference_type"]
          side_type?: Database["public"]["Enums"]["side_type"] | null
          user_id?: string
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          activity_level: Database["public"]["Enums"]["activity_level"]
          body_weight_kg: number | null
          cooking_days: number[]
          default_portions: number
          excluded_tags: string[]
          protein_target_g: number | null
          shopping_day: number
          short_days: number[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_level?: Database["public"]["Enums"]["activity_level"]
          body_weight_kg?: number | null
          cooking_days?: number[]
          default_portions?: number
          excluded_tags?: string[]
          protein_target_g?: number | null
          shopping_day?: number
          short_days?: number[]
          updated_at?: string
          user_id?: string
        }
        Update: {
          activity_level?: Database["public"]["Enums"]["activity_level"]
          body_weight_kg?: number | null
          cooking_days?: number[]
          default_portions?: number
          excluded_tags?: string[]
          protein_target_g?: number | null
          shopping_day?: number
          short_days?: number[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      weekly_suggestions: {
        Row: {
          position: number
          recipe_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          position: number
          recipe_id: string
          week_start: string
        }
        Update: {
          position?: number
          recipe_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_suggestions_recipe_id_fkey"
            columns: ["recipe_id"]
            isOneToOne: false
            referencedRelation: "recipes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      save_meal_plan: {
        Args: { p_items: Json; p_week_start: string }
        Returns: string
      }
    }
    Enums: {
      activity_level: "normal" | "sport"
      freshness: "frisch" | "robust"
      ingredient_category:
        | "gemuese_fruechte"
        | "fleisch_fisch"
        | "milch_eier"
        | "brot_backwaren"
        | "vorrat_trocken"
        | "tiefkuehl"
        | "sonstiges"
      nutrition_source: "schaetzung" | "blv"
      protein_source:
        | "fisch"
        | "gefluegel"
        | "rind"
        | "schwein"
        | "huelsenfruechte"
        | "eier_milch"
      rating_value: "nie_wieder" | "gut" | "favorit"
      reference_type:
        | "pasta_hauptgang"
        | "pasta_beilage"
        | "reis"
        | "kartoffeln"
        | "couscous_quinoa"
        | "hackfleisch"
        | "fleisch"
        | "fisch"
      side_type: "reis" | "pasta" | "quinoa" | "kartoffeln" | "couscous"
      step_action:
        | "ofen"
        | "schneiden"
        | "braten"
        | "kochen"
        | "mischen"
        | "wuerzen"
        | "auftauen"
        | "anrichten"
      unit: "g" | "kg" | "ml" | "l" | "stk" | "el" | "tl" | "prise"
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
      activity_level: ["normal", "sport"],
      freshness: ["frisch", "robust"],
      ingredient_category: [
        "gemuese_fruechte",
        "fleisch_fisch",
        "milch_eier",
        "brot_backwaren",
        "vorrat_trocken",
        "tiefkuehl",
        "sonstiges",
      ],
      nutrition_source: ["schaetzung", "blv"],
      protein_source: [
        "fisch",
        "gefluegel",
        "rind",
        "schwein",
        "huelsenfruechte",
        "eier_milch",
      ],
      rating_value: ["nie_wieder", "gut", "favorit"],
      reference_type: [
        "pasta_hauptgang",
        "pasta_beilage",
        "reis",
        "kartoffeln",
        "couscous_quinoa",
        "hackfleisch",
        "fleisch",
        "fisch",
      ],
      side_type: ["reis", "pasta", "quinoa", "kartoffeln", "couscous"],
      step_action: [
        "ofen",
        "schneiden",
        "braten",
        "kochen",
        "mischen",
        "wuerzen",
        "auftauen",
        "anrichten",
      ],
      unit: ["g", "kg", "ml", "l", "stk", "el", "tl", "prise"],
    },
  },
} as const
