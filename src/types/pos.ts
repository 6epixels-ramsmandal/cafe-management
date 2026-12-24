export type Category = { id: number; name: string };
export type MenuItem = { id: number; category_id: number; category_name: string; name: string; description: string; price: number; image?: string; is_available: boolean; allow_discount: boolean; scheme_percentage: number };
export type CartLine = { item: MenuItem; quantity: number };
export type PaymentMethod = 'cash' | 'card' | 'upi' | 'credit';
export type CreateOrderPayload = { cart: { id: number; price: number; quantity: number }[]; customer_name: string; customer_phone: string; payment_method: PaymentMethod; discount_type: 'fixed' | 'percent'; discount_value: number; table_no: string; status: 'paid' };
export type OrderResult = { success: boolean; message: string; invoice_no?: string; order_id?: number };
