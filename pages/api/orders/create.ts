import { NextApiRequest, NextApiResponse } from 'next';
import { sendWhatsAppText } from '../../../lib/whatsapp';
import { formatKES } from '../../../lib/format';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { orderSummary } = req.body;
    
    if (!orderSummary) {
      return res.status(400).json({ error: 'Order summary is required' });
    }

    // Send order details to owner
    const ownerNumber = '254741922588';
    if (ownerNumber) {
      await sendWhatsAppText(ownerNumber, orderSummary);
    }

    const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    res.status(201).json({
      id: orderId,
      status: 'confirmed',
      message: 'Order sent to owner successfully',
    });
  } catch (error) {
    console.error('Order creation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}