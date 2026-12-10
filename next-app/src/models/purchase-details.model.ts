export interface PurchaseCard {
  brand: string;
  last4: string;
  installments: string;
}

export interface PurchaseDetails {
  purchaseCode: string;
  invoiceUrl: string;
  paymentMethod: string;
  amount: string;
  card?: PurchaseCard;
  status: string;
}
