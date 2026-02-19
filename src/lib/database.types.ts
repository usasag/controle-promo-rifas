export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          name: string
          phone: string | null
          team_id: string | null
          role: 'admin' | 'treasurer' | 'leader' | 'seller'
          grau: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          name: string
          phone?: string | null
          team_id?: string | null
          role?: 'admin' | 'treasurer' | 'leader' | 'seller'
          grau?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          phone?: string | null
          team_id?: string | null
          role?: 'admin' | 'treasurer' | 'leader' | 'seller'
          grau?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      teams: {
        Row: {
          id: string
          name: string
          leader_id: string | null
          color: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          leader_id?: string | null
          color?: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          leader_id?: string | null
          color?: string
          created_at?: string
        }
      }
      promotions: {
        Row: {
          id: string
          name: string
          ticket_price: number
          total_tickets: number
          draw_date: string | null
          draw_url: string | null
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          ticket_price?: number
          total_tickets?: number
          draw_date?: string | null
          draw_url?: string | null
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          ticket_price?: number
          total_tickets?: number
          draw_date?: string | null
          draw_url?: string | null
          is_active?: boolean
          created_at?: string
        }
      }
      sales: {
        Row: {
          id: string
          promotion_id: string
          seller_id: string
          buyer_name: string
          buyer_phone: string
          quantity: number
          ticket_start: number
          ticket_end: number
          origin: 'UDV' | 'Externo'
          total_value: number
          status: 'pending' | 'confirmed' | 'cancelled'
          pix_receipt_url: string | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          promotion_id: string
          seller_id: string
          buyer_name: string
          buyer_phone: string
          quantity: number
          ticket_start?: number
          ticket_end?: number
          origin?: 'UDV' | 'Externo'
          total_value?: number
          status?: 'pending' | 'confirmed' | 'cancelled'
          pix_receipt_url?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          promotion_id?: string
          seller_id?: string
          buyer_name?: string
          buyer_phone?: string
          quantity?: number
          ticket_start?: number
          ticket_end?: number
          origin?: 'UDV' | 'Externo'
          total_value?: number
          status?: 'pending' | 'confirmed' | 'cancelled'
          pix_receipt_url?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      payments: {
        Row: {
          id: string
          sale_id: string
          confirmed_by: string
          confirmed_at: string
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          sale_id: string
          confirmed_by: string
          confirmed_at?: string
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          sale_id?: string
          confirmed_by?: string
          confirmed_at?: string
          notes?: string | null
          created_at?: string
        }
      }
      installment_plans: {
        Row: {
          id: string
          sale_id: string
          total_amount: number
          entry_amount: number
          installments_count: number
          start_month: string
          created_at: string
        }
        Insert: {
          id?: string
          sale_id: string
          total_amount: number
          entry_amount?: number
          installments_count?: number
          start_month?: string
          created_at?: string
        }
        Update: {
          id?: string
          sale_id?: string
          total_amount?: number
          entry_amount?: number
          installments_count?: number
          start_month?: string
          created_at?: string
        }
      }
      installment_payments: {
        Row: {
          id: string
          plan_id: string
          month: string
          amount: number
          paid: boolean
          paid_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          plan_id: string
          month: string
          amount: number
          paid?: boolean
          paid_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          plan_id?: string
          month?: string
          amount?: number
          paid?: boolean
          paid_at?: string | null
          created_at?: string
        }
      }
      prizes: {
        Row: {
          id: string
          promotion_id: string
          position: number
          description: string
          winning_ticket: number | null
          winner_name: string | null
          winner_phone: string | null
          created_at: string
        }
        Insert: {
          id?: string
          promotion_id: string
          position: number
          description: string
          winning_ticket?: number | null
          winner_name?: string | null
          winner_phone?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          promotion_id?: string
          position?: number
          description?: string
          winning_ticket?: number | null
          winner_name?: string | null
          winner_phone?: string | null
          created_at?: string
        }
      }
    }
    Views: {
      v_seller_rankings: {
        Row: {
          seller_id: string
          seller_name: string
          team_name: string | null
          team_color: string | null
          total_sales: number
          total_tickets: number
          total_value: number
          confirmed_value: number
          pending_value: number
        }
      }
      v_team_rankings: {
        Row: {
          team_id: string
          team_name: string
          team_color: string
          active_sellers: number
          total_tickets: number
          total_value: number
          confirmed_value: number
          pending_value: number
        }
      }
      v_daily_sales: {
        Row: {
          sale_date: string
          promotion_id: string
          total_sales: number
          total_tickets: number
          total_value: number
        }
      }
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      user_role: 'admin' | 'treasurer' | 'leader' | 'seller'
      sale_status: 'pending' | 'confirmed' | 'cancelled'
      sale_origin: 'UDV' | 'Externo'
    }
  }
}

export type Profile = Database['public']['Tables']['profiles']['Row']
export type Team = Database['public']['Tables']['teams']['Row']
export type Promotion = Database['public']['Tables']['promotions']['Row']
export type Sale = Database['public']['Tables']['sales']['Row']
export type Payment = Database['public']['Tables']['payments']['Row']
export type InstallmentPlan = Database['public']['Tables']['installment_plans']['Row']
export type InstallmentPayment = Database['public']['Tables']['installment_payments']['Row']
export type Prize = Database['public']['Tables']['prizes']['Row']

export type SellerRanking = Database['public']['Views']['v_seller_rankings']['Row']
export type TeamRanking = Database['public']['Views']['v_team_rankings']['Row']
export type DailySale = Database['public']['Views']['v_daily_sales']['Row']

export type UserRole = Database['public']['Enums']['user_role']
export type SaleStatus = Database['public']['Enums']['sale_status']
export type SaleOrigin = Database['public']['Enums']['sale_origin']
