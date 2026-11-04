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
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          gender_preference: "menswear" | "womenswear" | "unisex" | null;
          country: string | null;
          measurement_unit: "cm" | "in";
          shopping_preferences: string[];
          fit_preferences: string[];
          onboarding_completed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          gender_preference?: "menswear" | "womenswear" | "unisex" | null;
          country?: string | null;
          measurement_unit?: "cm" | "in";
          shopping_preferences?: string[];
          fit_preferences?: string[];
          onboarding_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          gender_preference?: "menswear" | "womenswear" | "unisex" | null;
          country?: string | null;
          measurement_unit?: "cm" | "in";
          shopping_preferences?: string[];
          fit_preferences?: string[];
          onboarding_completed?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      body_measurements: {
        Row: {
          id: string;
          user_id: string;
          height_cm: number | null;
          chest_cm: number | null;
          waist_cm: number | null;
          hips_cm: number | null;
          shoulder_width_cm: number | null;
          neck_cm: number | null;
          upper_arm_cm: number | null;
          sleeve_length_cm: number | null;
          inseam_cm: number | null;
          thigh_cm: number | null;
          outseam_cm: number | null;
          weight_kg: number | null;
          measurement_unit: "cm" | "in";
          measurement_method: "manual" | "garment_ref" | "assisted";
          measurement_confidence: "unrated" | "verified" | "provisional";
          measurement_metadata?: Json | null;
          scanner_version?: string | null;
          last_scan_at?: string | null;
          measured_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          height_cm?: number | null;
          chest_cm?: number | null;
          waist_cm?: number | null;
          hips_cm?: number | null;
          shoulder_width_cm?: number | null;
          neck_cm?: number | null;
          upper_arm_cm?: number | null;
          sleeve_length_cm?: number | null;
          inseam_cm?: number | null;
          thigh_cm?: number | null;
          outseam_cm?: number | null;
          weight_kg?: number | null;
          measurement_unit?: "cm" | "in";
          measurement_method?: "manual" | "garment_ref" | "assisted";
          measurement_confidence?: "unrated" | "verified" | "provisional";
          measurement_metadata?: Json | null;
          scanner_version?: string | null;
          last_scan_at?: string | null;
          measured_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          height_cm?: number | null;
          chest_cm?: number | null;
          waist_cm?: number | null;
          hips_cm?: number | null;
          shoulder_width_cm?: number | null;
          neck_cm?: number | null;
          upper_arm_cm?: number | null;
          sleeve_length_cm?: number | null;
          inseam_cm?: number | null;
          thigh_cm?: number | null;
          outseam_cm?: number | null;
          weight_kg?: number | null;
          measurement_unit?: "cm" | "in";
          measurement_method?: "manual" | "garment_ref" | "assisted";
          measurement_confidence?: "unrated" | "verified" | "provisional";
          measurement_metadata?: Json | null;
          scanner_version?: string | null;
          last_scan_at?: string | null;
          measured_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      body_measurement_history: {
        Row: {
          id: string;
          user_id: string;
          snapshot: Json;
          changed_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          snapshot: Json;
          changed_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          snapshot?: Json;
          changed_at?: string;
        };
        Relationships: [];
      };
      fit_recommendations: {
        Row: {
          id: string;
          user_id: string;
          product_id: string;
          garment_size_id: string | null;
          recommended_size: string;
          alternative_size: string | null;
          compatibility_score: number | null;
          confidence_level: "high" | "moderate" | "low" | "no_recommendation";
          fit_preference: "Slim" | "Regular" | "Relaxed" | "Oversized";
          recommendation_details: Json;
          algorithm_version: string;
          body_measurement_snapshot_id: string | null;
          body_measurement_updated_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          product_id: string;
          garment_size_id?: string | null;
          recommended_size: string;
          alternative_size?: string | null;
          compatibility_score?: number | null;
          confidence_level: "high" | "moderate" | "low" | "no_recommendation";
          fit_preference: "Slim" | "Regular" | "Relaxed" | "Oversized";
          recommendation_details?: Json;
          algorithm_version?: string;
          body_measurement_snapshot_id?: string | null;
          body_measurement_updated_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          product_id?: string;
          garment_size_id?: string | null;
          recommended_size?: string;
          alternative_size?: string | null;
          compatibility_score?: number | null;
          confidence_level?: "high" | "moderate" | "low" | "no_recommendation";
          fit_preference?: "Slim" | "Regular" | "Relaxed" | "Oversized";
          recommendation_details?: Json;
          algorithm_version?: string;
          body_measurement_snapshot_id?: string | null;
          body_measurement_updated_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fit_recommendations_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fit_recommendations_garment_size_id_fkey";
            columns: ["garment_size_id"];
            isOneToOne: false;
            referencedRelation: "garment_sizes";
            referencedColumns: ["id"];
          }
        ];
      };
      product_link_analyses: {
        Row: {
          id: string;
          user_id: string;
          submitted_url: string;
          normalized_url: string;
          retailer_domain: string;
          product_id: string | null;
          recommendation_id: string | null;
          identification_status: "identified" | "partial" | "not_found" | "blocked" | "invalid_url" | "unsupported_retailer";
          matching_status: "exact_match" | "strong_match" | "possible_match" | "no_match" | "manual_entry";
          matching_score: number | null;
          extracted_metadata: Json;
          error_code: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          submitted_url: string;
          normalized_url: string;
          retailer_domain: string;
          product_id?: string | null;
          recommendation_id?: string | null;
          identification_status: "identified" | "partial" | "not_found" | "blocked" | "invalid_url" | "unsupported_retailer";
          matching_status: "exact_match" | "strong_match" | "possible_match" | "no_match" | "manual_entry";
          matching_score?: number | null;
          extracted_metadata?: Json;
          error_code?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          submitted_url?: string;
          normalized_url?: string;
          retailer_domain?: string;
          product_id?: string | null;
          recommendation_id?: string | null;
          identification_status?: "identified" | "partial" | "not_found" | "blocked" | "invalid_url" | "unsupported_retailer";
          matching_status?: "exact_match" | "strong_match" | "possible_match" | "no_match" | "manual_entry";
          matching_score?: number | null;
          extracted_metadata?: Json;
          error_code?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_link_analyses_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "product_link_analyses_recommendation_id_fkey";
            columns: ["recommendation_id"];
            isOneToOne: false;
            referencedRelation: "fit_recommendations";
            referencedColumns: ["id"];
          }
        ];
      };
      fit_feedback: {
        Row: {
          id: string;
          user_id: string | null;
          recommendation_id: string | null;
          product_id: string | null;
          purchased_size: string;
          purchase_confirmed: boolean;
          returned: boolean;
          exchanged: boolean;
          overall_fit: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Unsure";
          chest_fit: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          waist_fit: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          hip_fit: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          shoulder_fit: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          sleeve_fit: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          length_fit: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          inseam_fit: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          fabric_comfort: string | null;
          feedback_notes: string | null;
          feedback_source: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          recommendation_id?: string | null;
          product_id?: string | null;
          purchased_size: string;
          purchase_confirmed?: boolean;
          returned?: boolean;
          exchanged?: boolean;
          overall_fit: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Unsure";
          chest_fit?: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          waist_fit?: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          hip_fit?: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          shoulder_fit?: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          sleeve_fit?: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          length_fit?: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          inseam_fit?: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          fabric_comfort?: string | null;
          feedback_notes?: string | null;
          feedback_source?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          recommendation_id?: string | null;
          product_id?: string | null;
          purchased_size?: string;
          purchase_confirmed?: boolean;
          returned?: boolean;
          exchanged?: boolean;
          overall_fit?: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Unsure";
          chest_fit?: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          waist_fit?: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          hip_fit?: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          shoulder_fit?: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          sleeve_fit?: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          length_fit?: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          inseam_fit?: "Perfect" | "Slightly tight" | "Too tight" | "Slightly loose" | "Too loose" | "Not applicable" | "Unsure" | null;
          fabric_comfort?: string | null;
          feedback_notes?: string | null;
          feedback_source?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fit_feedback_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fit_feedback_recommendation_id_fkey";
            columns: ["recommendation_id"];
            isOneToOne: false;
            referencedRelation: "fit_recommendations";
            referencedColumns: ["id"];
          }
        ];
      };
      user_fit_preferences: {
        Row: {
          id: string;
          user_id: string;
          category_id: string | null;
          preferred_fit: "Slim" | "Regular" | "Relaxed" | "Oversized";
          preferred_ease_adjustment: number;
          preference_confidence: "insufficient" | "low" | "moderate" | "high";
          feedback_count: number;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          category_id?: string | null;
          preferred_fit: "Slim" | "Regular" | "Relaxed" | "Oversized";
          preferred_ease_adjustment?: number;
          preference_confidence: "insufficient" | "low" | "moderate" | "high";
          feedback_count?: number;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          category_id?: string | null;
          preferred_fit?: "Slim" | "Regular" | "Relaxed" | "Oversized";
          preferred_ease_adjustment?: number;
          preference_confidence?: "insufficient" | "low" | "moderate" | "high";
          feedback_count?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_fit_preferences_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "clothing_categories";
            referencedColumns: ["id"];
          }
        ];
      };
      fit_prediction_adjustments: {
        Row: {
          id: string;
          user_id: string;
          category_id: string | null;
          dimension: string;
          adjustment_cm: number;
          supporting_feedback_count: number;
          confidence_level: "insufficient" | "low" | "moderate" | "high";
          algorithm_version: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          category_id?: string | null;
          dimension: string;
          adjustment_cm: number;
          supporting_feedback_count?: number;
          confidence_level: "insufficient" | "low" | "moderate" | "high";
          algorithm_version?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          category_id?: string | null;
          dimension?: string;
          adjustment_cm?: number;
          supporting_feedback_count?: number;
          confidence_level?: "insufficient" | "low" | "moderate" | "high";
          algorithm_version?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fit_prediction_adjustments_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "clothing_categories";
            referencedColumns: ["id"];
          }
        ];
      };
      user_roles: {
        Row: {
          id: string;
          user_id: string;
          role: "admin" | "editor" | "user";
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          role: "admin" | "editor" | "user";
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          role?: "admin" | "editor" | "user";
          created_at?: string;
        };
        Relationships: [];
      };
      brands: {
        Row: {
          id: string;
          name: string;
          slug: string;
          website_url: string | null;
          logo_url: string | null;
          country_of_origin: string | null;
          description: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          website_url?: string | null;
          logo_url?: string | null;
          country_of_origin?: string | null;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          website_url?: string | null;
          logo_url?: string | null;
          country_of_origin?: string | null;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      clothing_categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          parent_category_id: string | null;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          parent_category_id?: string | null;
          description?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          parent_category_id?: string | null;
          description?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "clothing_categories_parent_category_id_fkey";
            columns: ["parent_category_id"];
            isOneToOne: false;
            referencedRelation: "clothing_categories";
            referencedColumns: ["id"];
          }
        ];
      };
      products: {
        Row: {
          id: string;
          brand_id: string;
          category_id: string;
          product_name: string;
          product_slug: string | null;
          product_url: string | null;
          product_image_url: string | null;
          product_code: string | null;
          gender_category: "menswear" | "womenswear" | "unisex" | null;
          fit_type: "Slim" | "Regular" | "Relaxed" | "Oversized" | "Athletic" | "Tailored" | null;
          fabric_composition: Json;
          stretch_level: "None" | "Low" | "Medium" | "High" | null;
          product_description: string | null;
          data_source: string | null;
          verification_status: "verified" | "unverified" | "pending_review" | "rejected";
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          brand_id: string;
          category_id: string;
          product_name: string;
          product_slug?: string | null;
          product_url?: string | null;
          product_image_url?: string | null;
          product_code?: string | null;
          gender_category?: "menswear" | "womenswear" | "unisex" | null;
          fit_type?: "Slim" | "Regular" | "Relaxed" | "Oversized" | "Athletic" | "Tailored" | null;
          fabric_composition?: Json;
          stretch_level?: "None" | "Low" | "Medium" | "High" | null;
          product_description?: string | null;
          data_source?: string | null;
          verification_status?: "verified" | "unverified" | "pending_review" | "rejected";
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          brand_id?: string;
          category_id?: string;
          product_name?: string;
          product_slug?: string | null;
          product_url?: string | null;
          product_image_url?: string | null;
          product_code?: string | null;
          gender_category?: "menswear" | "womenswear" | "unisex" | null;
          fit_type?: "Slim" | "Regular" | "Relaxed" | "Oversized" | "Athletic" | "Tailored" | null;
          fabric_composition?: Json;
          stretch_level?: "None" | "Low" | "Medium" | "High" | null;
          product_description?: string | null;
          data_source?: string | null;
          verification_status?: "verified" | "unverified" | "pending_review" | "rejected";
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey";
            columns: ["brand_id"];
            isOneToOne: false;
            referencedRelation: "brands";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "clothing_categories";
            referencedColumns: ["id"];
          }
        ];
      };
      garment_sizes: {
        Row: {
          id: string;
          product_id: string;
          size_label: string;
          size_system: string | null;
          sort_order: number;
          is_available: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          size_label: string;
          size_system?: string | null;
          sort_order?: number;
          is_available?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          size_label?: string;
          size_system?: string | null;
          sort_order?: number;
          is_available?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "garment_sizes_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          }
        ];
      };
      garment_measurements: {
        Row: {
          id: string;
          garment_size_id: string;
          chest_cm: number | null;
          waist_cm: number | null;
          hip_cm: number | null;
          shoulder_width_cm: number | null;
          garment_length_cm: number | null;
          sleeve_length_cm: number | null;
          inseam_cm: number | null;
          thigh_cm: number | null;
          rise_cm: number | null;
          neck_cm: number | null;
          measurement_type: "garment_circumference" | "garment_flat_width" | "body_measurements" | "recommended_body_measurements";
          measurement_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          garment_size_id: string;
          chest_cm?: number | null;
          waist_cm?: number | null;
          hip_cm?: number | null;
          shoulder_width_cm?: number | null;
          garment_length_cm?: number | null;
          sleeve_length_cm?: number | null;
          inseam_cm?: number | null;
          thigh_cm?: number | null;
          rise_cm?: number | null;
          neck_cm?: number | null;
          measurement_type?: "garment_circumference" | "garment_flat_width" | "body_measurements" | "recommended_body_measurements";
          measurement_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          garment_size_id?: string;
          chest_cm?: number | null;
          waist_cm?: number | null;
          hip_cm?: number | null;
          shoulder_width_cm?: number | null;
          garment_length_cm?: number | null;
          sleeve_length_cm?: number | null;
          inseam_cm?: number | null;
          thigh_cm?: number | null;
          rise_cm?: number | null;
          neck_cm?: number | null;
          measurement_type?: "garment_circumference" | "garment_flat_width" | "body_measurements" | "recommended_body_measurements";
          measurement_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "garment_measurements_garment_size_id_fkey";
            columns: ["garment_size_id"];
            isOneToOne: false;
            referencedRelation: "garment_sizes";
            referencedColumns: ["id"];
          }
        ];
      };
      sizing_data_sources: {
        Row: {
          id: string;
          product_id: string | null;
          source_name: string;
          source_url: string | null;
          source_type: "Official brand size chart" | "Official product specification" | "Manufacturer data" | "Manually measured garment" | "User submitted" | "Imported catalog";
          verification_status: "verified" | "unverified" | "pending_review" | "rejected";
          collected_at: string;
          last_verified_at: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id?: string | null;
          source_name: string;
          source_url?: string | null;
          source_type: "Official brand size chart" | "Official product specification" | "Manufacturer data" | "Manually measured garment" | "User submitted" | "Imported catalog";
          verification_status?: "verified" | "unverified" | "pending_review" | "rejected";
          collected_at?: string;
          last_verified_at?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string | null;
          source_name?: string;
          source_url?: string | null;
          source_type?: "Official brand size chart" | "Official product specification" | "Manufacturer data" | "Manually measured garment" | "User submitted" | "Imported catalog";
          verification_status?: "verified" | "unverified" | "pending_review" | "rejected";
          collected_at?: string;
          last_verified_at?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sizing_data_sources_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          }
        ];
      };
      brand_accounts: {
        Row: {
          id: string;
          brand_id: string;
          account_name: string;
          account_status: "active" | "pending" | "suspended" | "archived";
          subscription_tier: "starter" | "growth" | "enterprise";
          settings: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          brand_id: string;
          account_name: string;
          account_status?: "active" | "pending" | "suspended" | "archived";
          subscription_tier?: "starter" | "growth" | "enterprise";
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          brand_id?: string;
          account_name?: string;
          account_status?: "active" | "pending" | "suspended" | "archived";
          subscription_tier?: "starter" | "growth" | "enterprise";
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "brand_accounts_brand_id_fkey";
            columns: ["brand_id"];
            isOneToOne: true;
            referencedRelation: "brands";
            referencedColumns: ["id"];
          }
        ];
      };
      brand_members: {
        Row: {
          id: string;
          brand_account_id: string;
          user_id: string;
          member_role: "owner" | "admin" | "analyst" | "viewer";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          brand_account_id: string;
          user_id: string;
          member_role: "owner" | "admin" | "analyst" | "viewer";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          brand_account_id?: string;
          user_id?: string;
          member_role?: "owner" | "admin" | "analyst" | "viewer";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "brand_members_brand_account_id_fkey";
            columns: ["brand_account_id"];
            isOneToOne: false;
            referencedRelation: "brand_accounts";
            referencedColumns: ["id"];
          }
        ];
      };
      brand_analytics_snapshots: {
        Row: {
          id: string;
          brand_id: string;
          period_start: string;
          period_end: string;
          total_recommendations: number;
          total_feedback_submissions: number;
          confirmed_purchases: number;
          reported_returns: number;
          reported_exchanges: number;
          overall_satisfaction_rate: number | null;
          observed_return_rate: number | null;
          observed_exchange_rate: number | null;
          distinct_shopper_cohort_size: number;
          is_statistically_significant: boolean;
          privacy_suppressed: boolean;
          dimensions_breakdown: Json;
          return_reasons_breakdown: Json;
          size_breakdown: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          brand_id: string;
          period_start: string;
          period_end: string;
          total_recommendations?: number;
          total_feedback_submissions?: number;
          confirmed_purchases?: number;
          reported_returns?: number;
          reported_exchanges?: number;
          overall_satisfaction_rate?: number | null;
          observed_return_rate?: number | null;
          observed_exchange_rate?: number | null;
          distinct_shopper_cohort_size?: number;
          is_statistically_significant?: boolean;
          privacy_suppressed?: boolean;
          dimensions_breakdown?: Json;
          return_reasons_breakdown?: Json;
          size_breakdown?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          brand_id?: string;
          period_start?: string;
          period_end?: string;
          total_recommendations?: number;
          total_feedback_submissions?: number;
          confirmed_purchases?: number;
          reported_returns?: number;
          reported_exchanges?: number;
          overall_satisfaction_rate?: number | null;
          observed_return_rate?: number | null;
          observed_exchange_rate?: number | null;
          distinct_shopper_cohort_size?: number;
          is_statistically_significant?: boolean;
          privacy_suppressed?: boolean;
          dimensions_breakdown?: Json;
          return_reasons_breakdown?: Json;
          size_breakdown?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "brand_analytics_snapshots_brand_id_fkey";
            columns: ["brand_id"];
            isOneToOne: false;
            referencedRelation: "brands";
            referencedColumns: ["id"];
          }
        ];
      };
      brand_product_fit_metrics: {
        Row: {
          id: string;
          brand_id: string;
          product_id: string;
          period_start: string;
          period_end: string;
          recommendations_count: number;
          feedback_count: number;
          confirmed_purchases_count: number;
          returns_count: number;
          exchanges_count: number;
          satisfaction_rate: number | null;
          return_rate: number | null;
          top_tight_dimension: string | null;
          top_loose_dimension: string | null;
          distinct_shopper_cohort_size: number;
          privacy_suppressed: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          brand_id: string;
          product_id: string;
          period_start: string;
          period_end: string;
          recommendations_count?: number;
          feedback_count?: number;
          confirmed_purchases_count?: number;
          returns_count?: number;
          exchanges_count?: number;
          satisfaction_rate?: number | null;
          return_rate?: number | null;
          top_tight_dimension?: string | null;
          top_loose_dimension?: string | null;
          distinct_shopper_cohort_size?: number;
          privacy_suppressed?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          brand_id?: string;
          product_id?: string;
          period_start?: string;
          period_end?: string;
          recommendations_count?: number;
          feedback_count?: number;
          confirmed_purchases_count?: number;
          returns_count?: number;
          exchanges_count?: number;
          satisfaction_rate?: number | null;
          return_rate?: number | null;
          top_tight_dimension?: string | null;
          top_loose_dimension?: string | null;
          distinct_shopper_cohort_size?: number;
          privacy_suppressed?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "brand_product_fit_metrics_brand_id_fkey";
            columns: ["brand_id"];
            isOneToOne: false;
            referencedRelation: "brands";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "brand_product_fit_metrics_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          }
        ];
      };
      brand_category_fit_metrics: {
        Row: {
          id: string;
          brand_id: string;
          category_id: string;
          period_start: string;
          period_end: string;
          recommendations_count: number;
          feedback_count: number;
          confirmed_purchases_count: number;
          returns_count: number;
          exchanges_count: number;
          satisfaction_rate: number | null;
          return_rate: number | null;
          distinct_shopper_cohort_size: number;
          privacy_suppressed: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          brand_id: string;
          category_id: string;
          period_start: string;
          period_end: string;
          recommendations_count?: number;
          feedback_count?: number;
          confirmed_purchases_count?: number;
          returns_count?: number;
          exchanges_count?: number;
          satisfaction_rate?: number | null;
          return_rate?: number | null;
          distinct_shopper_cohort_size?: number;
          privacy_suppressed?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          brand_id?: string;
          category_id?: string;
          period_start?: string;
          period_end?: string;
          recommendations_count?: number;
          feedback_count?: number;
          confirmed_purchases_count?: number;
          returns_count?: number;
          exchanges_count?: number;
          satisfaction_rate?: number | null;
          return_rate?: number | null;
          distinct_shopper_cohort_size?: number;
          privacy_suppressed?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "brand_category_fit_metrics_brand_id_fkey";
            columns: ["brand_id"];
            isOneToOne: false;
            referencedRelation: "brands";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "brand_category_fit_metrics_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "clothing_categories";
            referencedColumns: ["id"];
          }
        ];
      };
      partner_api_keys: {
        Row: {
          id: string;
          brand_account_id: string;
          name: string;
          key_prefix: string;
          key_hash: string;
          environment: "production" | "sandbox" | "test";
          scopes: string[];
          is_active: boolean;
          rate_limit_rpm: number;
          last_used_at: string | null;
          expires_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          revoked_at: string | null;
        };
        Insert: {
          id?: string;
          brand_account_id: string;
          name: string;
          key_prefix: string;
          key_hash: string;
          environment?: "production" | "sandbox" | "test";
          scopes?: string[];
          is_active?: boolean;
          rate_limit_rpm?: number;
          last_used_at?: string | null;
          expires_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          revoked_at?: string | null;
        };
        Update: {
          id?: string;
          brand_account_id?: string;
          name?: string;
          key_prefix?: string;
          key_hash?: string;
          environment?: "production" | "sandbox" | "test";
          scopes?: string[];
          is_active?: boolean;
          rate_limit_rpm?: number;
          last_used_at?: string | null;
          expires_at?: string | null;
          created_by?: string | null;
          updated_at?: string;
          revoked_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "partner_api_keys_brand_account_id_fkey";
            columns: ["brand_account_id"];
            isOneToOne: false;
            referencedRelation: "brand_accounts";
            referencedColumns: ["id"];
          }
        ];
      };
      integration_connections: {
        Row: {
          id: string;
          brand_account_id: string;
          provider: "shopify" | "magento" | "custom" | "salesforce" | "bigcommerce";
          connection_status: "connected" | "disconnected" | "degraded" | "error";
          shop_domain: string | null;
          api_endpoint: string | null;
          credentials_encrypted: Json;
          webhook_secret: string | null;
          settings: Json;
          last_synced_at: string | null;
          last_health_check_at: string | null;
          error_message: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          brand_account_id: string;
          provider: "shopify" | "magento" | "custom" | "salesforce" | "bigcommerce";
          connection_status?: "connected" | "disconnected" | "degraded" | "error";
          shop_domain?: string | null;
          api_endpoint?: string | null;
          credentials_encrypted?: Json;
          webhook_secret?: string | null;
          settings?: Json;
          last_synced_at?: string | null;
          last_health_check_at?: string | null;
          error_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          brand_account_id?: string;
          provider?: "shopify" | "magento" | "custom" | "salesforce" | "bigcommerce";
          connection_status?: "connected" | "disconnected" | "degraded" | "error";
          shop_domain?: string | null;
          api_endpoint?: string | null;
          credentials_encrypted?: Json;
          webhook_secret?: string | null;
          settings?: Json;
          last_synced_at?: string | null;
          last_health_check_at?: string | null;
          error_message?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "integration_connections_brand_account_id_fkey";
            columns: ["brand_account_id"];
            isOneToOne: false;
            referencedRelation: "brand_accounts";
            referencedColumns: ["id"];
          }
        ];
      };
      integration_events: {
        Row: {
          id: string;
          connection_id: string | null;
          brand_account_id: string;
          provider: string;
          event_type: "purchase" | "fulfillment" | "return" | "exchange" | "product_created" | "product_updated" | "inventory_updated";
          external_event_id: string;
          idempotency_key: string;
          payload: Json;
          processed_status: "pending" | "processed" | "failed" | "ignored";
          error_reason: string | null;
          retry_count: number;
          processed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          connection_id?: string | null;
          brand_account_id: string;
          provider: string;
          event_type: "purchase" | "fulfillment" | "return" | "exchange" | "product_created" | "product_updated" | "inventory_updated";
          external_event_id: string;
          idempotency_key: string;
          payload?: Json;
          processed_status?: "pending" | "processed" | "failed" | "ignored";
          error_reason?: string | null;
          retry_count?: number;
          processed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          connection_id?: string | null;
          brand_account_id?: string;
          provider?: string;
          event_type?: "purchase" | "fulfillment" | "return" | "exchange" | "product_created" | "product_updated" | "inventory_updated";
          external_event_id?: string;
          idempotency_key?: string;
          payload?: Json;
          processed_status?: "pending" | "processed" | "failed" | "ignored";
          error_reason?: string | null;
          retry_count?: number;
          processed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "integration_events_brand_account_id_fkey";
            columns: ["brand_account_id"];
            isOneToOne: false;
            referencedRelation: "brand_accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "integration_events_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "integration_connections";
            referencedColumns: ["id"];
          }
        ];
      };
      integration_sync_logs: {
        Row: {
          id: string;
          connection_id: string;
          sync_type: "catalog_import" | "webhook_batch" | "historical_orders" | "health_check";
          status: "in_progress" | "completed" | "partial" | "failed";
          records_processed: number;
          records_failed: number;
          details: Json;
          started_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          connection_id: string;
          sync_type: "catalog_import" | "webhook_batch" | "historical_orders" | "health_check";
          status?: "in_progress" | "completed" | "partial" | "failed";
          records_processed?: number;
          records_failed?: number;
          details?: Json;
          started_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          connection_id?: string;
          sync_type?: "catalog_import" | "webhook_batch" | "historical_orders" | "health_check";
          status?: "in_progress" | "completed" | "partial" | "failed";
          records_processed?: number;
          records_failed?: number;
          details?: Json;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "integration_sync_logs_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "integration_connections";
            referencedColumns: ["id"];
          }
        ];
      };
      integration_event_failures: {
        Row: {
          id: string;
          event_id: string;
          brand_account_id: string;
          attempt_number: number;
          error_code: string | null;
          error_message: string;
          stack_trace: string | null;
          next_retry_at: string | null;
          dead_lettered: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          event_id: string;
          brand_account_id: string;
          attempt_number: number;
          error_code?: string | null;
          error_message: string;
          stack_trace?: string | null;
          next_retry_at?: string | null;
          dead_lettered?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          event_id?: string;
          brand_account_id?: string;
          attempt_number?: number;
          error_code?: string | null;
          error_message?: string;
          stack_trace?: string | null;
          next_retry_at?: string | null;
          dead_lettered?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "integration_event_failures_brand_account_id_fkey";
            columns: ["brand_account_id"];
            isOneToOne: false;
            referencedRelation: "brand_accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "integration_event_failures_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "integration_events";
            referencedColumns: ["id"];
          }
        ];
      };
      privacy_audit_logs: {
        Row: {
          id: string;
          user_id: string | null;
          action_type: "data_export" | "account_deletion" | "consent_revoked" | "admin_role_change" | "security_event";
          ip_address: string | null;
          user_agent: string | null;
          details: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          action_type: "data_export" | "account_deletion" | "consent_revoked" | "admin_role_change" | "security_event";
          ip_address?: string | null;
          user_agent?: string | null;
          details?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          action_type?: "data_export" | "account_deletion" | "consent_revoked" | "admin_role_change" | "security_event";
          ip_address?: string | null;
          user_agent?: string | null;
          details?: Json;
        };
        Relationships: [];
      };
      customer_deletion_requests: {
        Row: {
          id: string;
          user_id: string;
          request_status: "pending" | "completed" | "failed";
          requested_at: string;
          completed_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          request_status?: "pending" | "completed" | "failed";
          requested_at?: string;
          completed_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          request_status?: "pending" | "completed" | "failed";
          requested_at?: string;
          completed_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      anonymize_and_delete_user_data: {
        Args: {
          target_user_id: string;
        };
        Returns: boolean;
      };
      is_admin: {
        Args: { user_id_param?: string };
        Returns: boolean;
      };
      is_brand_member: {
        Args: {
          brand_uuid: string;
          required_roles?: string[];
          user_uuid?: string;
        };
        Returns: boolean;
      };
      is_brand_account_member: {
        Args: {
          account_uuid: string;
          required_roles?: string[];
          user_uuid?: string;
        };
        Returns: boolean;
      };
      verify_partner_api_key: {
        Args: {
          p_key_hash: string;
        };
        Returns: {
          key_id: string;
          brand_account_id: string;
          brand_id: string;
          account_name: string;
          environment: string;
          scopes: string[];
          rate_limit_rpm: number;
        }[];
      };
      log_integration_event: {
        Args: {
          p_brand_account_id: string;
          p_connection_id: string | null;
          p_provider: string;
          p_event_type: string;
          p_external_event_id: string;
          p_idempotency_key: string;
          p_payload?: Json;
        };
        Returns: {
          event_id: string;
          is_duplicate: boolean;
        }[];
      };
      create_fit_recommendation: {
        Args: {
          p_user_id: string;
          p_product_id: string;
          p_garment_size_id: string | null;
          p_recommended_size: string;
          p_alternative_size: string | null;
          p_compatibility_score: number | null;
          p_confidence_level: string;
          p_fit_preference: string;
          p_recommendation_details: Json;
          p_algorithm_version: string;
          p_body_measurement_snapshot_id: string | null;
          p_body_measurement_updated_at: string | null;
        };
        Returns: string;
      };
      create_product_link_analysis: {
        Args: {
          p_user_id: string;
          p_submitted_url: string;
          p_normalized_url: string;
          p_retailer_domain: string;
          p_product_id: string | null;
          p_recommendation_id: string | null;
          p_identification_status: string;
          p_matching_status: string;
          p_matching_score: number | null;
          p_extracted_metadata: Json;
          p_error_code: string | null;
        };
        Returns: string;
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

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T];
