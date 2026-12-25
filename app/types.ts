export type MenuItem = {
  id: string; name: string; price: number; category: string; is_sold_out?: boolean | null;
  /** Foto menu (Supabase Storage, bucket menu-photos). */
  image_url?: string | null;
  description?: string | null;
  /** false = disembunyikan dari menu publik (tetap ada di kasir). */
  is_visible?: boolean | null;
  sort_order?: number | null; category_order?: number | null;
};
export type VariantGroup = { id: string; name: string; is_required: boolean; is_multi?: boolean };
export type VariantOption = { id: string; group_id: string; option_name: string; price_add: number; is_sold_out?: boolean | null };
export type MenuVariantGroup = { id: string; menu_id: string; group_id: string };
export type SelectedVariant = { group_id: string; group_name: string; option_name: string; price_add: number };
export type OrderType = 'Dine In' | 'Take Away';

export type CartItem = {
  cartKey: string; id: string; name: string; price: number; category: string;
  qty: number | ''; note: string; isDone: boolean; isCustom?: boolean; isEdited?: boolean;
  orderType: OrderType; selectedVariants: SelectedVariant[]; finalPrice: number;
};

export type PaidMethod = 'Cash' | 'QRIS Mandiri' | 'QRIS Gopay';
export type PaymentMethod = 'Belum Bayar' | 'DP' | PaidMethod;
export const PAID_METHODS: PaidMethod[] = ['Cash', 'QRIS Mandiri', 'QRIS Gopay'];

export type Order = {
  id: string; customer_name: string; order_note: string; items: CartItem[]; total: number;
  status: 'To Do' | 'In Progress' | 'Done';
  payment_method: PaymentMethod;
  /** Uang muka yang sudah dibayar (kolom baru di tabel orders). */
  dp_amount?: number | null;
  /** DP dibayar pakai apa. */
  dp_method?: PaidMethod | null;
  created_at: string;
  /** Kapan pesanan diambil / dibutuhkan. null = pesanan langsung (sekarang). */
  pickup_at?: string | null;
  /** Diantar ke pelanggan (bukan diambil). */
  is_delivery?: boolean | null;
  delivery_address?: string | null;
  /** Ongkir (sudah termasuk di `total`). 0 / kosong = gratis. */
  delivery_fee?: number | null;
  /** Makan di tempat. */
  is_dine_in?: boolean | null;
  /** Nomor antrean per hari (hari ambil, atau hari dibuat). */
  queue_no?: number | null;
  /** Terisi = pesanan dibatalkan (tetap tersimpan, tidak dihitung ke laporan). */
  cancelled_at?: string | null;
};

export type ServiceMode = 'DINE' | 'DELIVERY' | 'PICKUP';

export type Expense = { id: string; spent_at: string; name: string; amount: number; paid_with: 'Cash' | 'Lainnya'; note?: string | null };
export type CashClosing = {
  id: string; closed_at: string; opening_cash: number; cash_in: number; cash_out: number;
  expected_cash: number; counted_cash: number; difference: number; note?: string | null;
};

export type Tab = 'KASIR' | 'MASUK' | 'TRACKER' | 'REKAP' | 'MASTER';
export type MasterSubTab = 'MENU' | 'VARIAN';
