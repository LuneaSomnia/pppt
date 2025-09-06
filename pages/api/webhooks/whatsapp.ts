import { NextApiRequest, NextApiResponse } from 'next';
import { getAllOrders, updateOrder } from '../../../lib/orderStore';
import { sendWhatsAppText } from '../../../lib/whatsapp';
import { formatKES } from '../../../lib/format';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    // Webhook verification
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode === 'subscribe' && token === process.env.WABA_VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    } else {
      return res.status(403).send('Forbidden');
    }
  }

  if (req.method === 'POST') {
    try {
      const body = req.body;
      
      // Check if it's a message from the owner
      const ownerNumber = process.env.WABA_OWNER_NUMBER || '254741922588';
      if (!ownerNumber) {
        return res.status(200).send('OK');
      }

      const entry = body.entry?.[0];
      const change = entry?.changes?.[0];
      const message = change?.value?.messages?.[0];
      
      if (!message || message.from !== ownerNumber) {
        return res.status(200).send('OK');
      }

      const messageText = message.text?.body;
      if (!messageText) {
        return res.status(200).send('OK');
      }

      // Parse delivery time from owner reply
      const deliveryTimeMatch = messageText.match(/(\d+(?:\.\d+)?)\s*(minutes?|mins?|hours?|hrs?)/i);
      if (!deliveryTimeMatch) {
        await sendWhatsAppText(ownerNumber, 'Please reply with delivery time (e.g., "30 minutes" or "1 hour")');
        return res.status(200).send('OK');
      }

      const timeValue = deliveryTimeMatch[1];
      const timeUnit = deliveryTimeMatch[2].toLowerCase();
      const normalizedUnit = timeUnit.includes('hour') ? 'hours' : 'minutes';
      const deliveryTime = `${timeValue} ${normalizedUnit}`;
      
      // Find the most recent order waiting for delivery time
      const orders = getAllOrders();
      const pendingOrder = orders
        .filter((o: any) => o.status === 'PENDING_DELIVERY_TIME' || o.status === 'CONFIRMED' || o.status === 'PAYMENT_COMPLETED')
        .sort((a: any, b: any) => b.createdAt.getTime() - a.createdAt.getTime())[0];

      if (!pendingOrder) {
        await sendWhatsAppText(ownerNumber, 'No recent orders found waiting for delivery time.');
        return res.status(200).send('OK');
      }

      // Update order with delivery time
      const updatedOrder = updateOrder(pendingOrder.id, {
        estimatedDeliveryTime: deliveryTime,
      });

      if (updatedOrder) {
        // Notify customer with delivery time
        const customerMessage = `🐟 DELIVERY UPDATE 🐟\n\nYour ${updatedOrder.itemName} order will be delivered in ${deliveryTime}!\n\nOrder Details:\n- Quantity: ${updatedOrder.quantity}\n- Total: ${formatKES(updatedOrder.totalPrice)}\n- Payment: ${updatedOrder.paymentMethod === 'cash' ? 'Cash on Delivery' : 'Prepaid via M-Pesa'}\n\nWe're preparing your fresh seafood now! 🐟`;

        await sendWhatsAppText(updatedOrder.customerPhone, customerMessage);

        // Confirm to owner
        await sendWhatsAppText(ownerNumber, `✅ Delivery time confirmed: ${deliveryTime} for order ${updatedOrder.id}`);
      }

      res.status(200).send('OK');
    } catch (error) {
      console.error('WhatsApp webhook error:', error);
      res.status(500).send('Error');
    }
  } else {
    res.status(405).send('Method not allowed');
  }
}