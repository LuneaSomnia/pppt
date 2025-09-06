export interface OrderPayload {
  customerName: string;
  customerPhone: string;
  customerLocation: string;
  itemId: string;
  itemName: string;
  itemPrice: number;
  selectedQuantity: number;
  deliveryType: 'asis' | 'cleaned';
  paymentMethod: 'mpesa' | 'cash';
  quantity: string;
  cleaningFee?: number;
  category: string;
}

export interface OrderRecord extends OrderPayload {
  id: string;
  status: 'PENDING_DELIVERY_TIME' | 'PAYMENT_PENDING' | 'PAYMENT_COMPLETED' | 'CONFIRMED' | 'DELIVERED';
  totalPrice: number;
  createdAt: Date;
  updatedAt: Date;
  estimatedDeliveryTime?: string;
  mpesaCheckoutRequestId?: string;
}