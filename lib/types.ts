export type DealerStatus = "Booked" | "Payment Pending" | "Received" | "Cancelled";

export type InventoryCarStatus = "In Stock" | "Booked by Client";
export type PaymentType = "Cash" | "Bank Finance";

export type BankCarStatus = "In Process" | "Approved" | "Canceled";

export interface DealerPurchaseRecord {
  id: string;
  dealer_name: string;
  car_make: string;
  model: string;
  chassis_no: string;
  color: string;
  booking_date: string;
  promised_delivery_date: string;
  status: DealerStatus;
  payment_given: number;
  total_price: number;
  payment_left: number;
  created_at: string;
}

export interface InventoryRecord {
  id: string;
  car_make: string;
  model: string;
  color: string;
  chassis_no: string;
  car_status: InventoryCarStatus;
  client_name: string | null;
  broker_name: string | null;
  payment_type: PaymentType;
  bank_name: string | null;
  banker_name: string | null;
  client_booking_date: string | null;
  total_sale_price: number;
  amount_received_from_client: number;
  balance_due: number;
  delivery_deadline: string | null;
  comments: string | null;
  receipt_path: string | null;
  created_at: string;
}

export interface BankFinanceRecord {
  id: string;
  car_make: string;
  model: string;
  color: string;
  chassis_no: string;
  car_status: BankCarStatus;
  client_name: string;
  bank_name: string;
  banker_name: string | null;
  client_booking_date: string | null;
  total_sale_price: number;
  amount_received_from_client: number;
  balance_due: number;
  delivery_deadline: string | null;
  comments: string | null;
  bank_document_path: string | null;
  created_at: string;
}
