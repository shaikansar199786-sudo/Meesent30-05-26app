const express = require('express');
const cors = require('cors');
const Razorpay = require('razorpay');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: '*', // Allow all origins for development
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(bodyParser.json());

// Razorpay configuration
const razorpay = new Razorpay({
  key_id: 'rzp_test_SsPRQGZNiawZGR',
  key_secret: 'k2G9mzv7L1Zru2CKLXSUf4q1',
});

// Health check endpoint
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Meesent backend server is running' });
});

// Create Razorpay order endpoint
app.post('/api/create-order', async (req, res) => {
  try {
    const { amount, currency = 'INR', receipt } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    const options = {
      amount: amount * 100, // Razorpay expects amount in paise
      currency,
      receipt: receipt || `receipt_${Date.now()}`,
      payment_capture: 1, // Auto-capture payment
    };

    const order = await razorpay.orders.create(options);

    res.json({
      success: true,
      order: {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
        receipt: order.receipt,
      },
      key_id: 'rzp_test_SsPRQGZNiawZGR',
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Create payment link endpoint (alternative approach)
app.post('/api/create-payment-link', async (req, res) => {
  try {
    const { amount, currency = 'INR', description = 'Payment for services' } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    const paymentLink = await razorpay.paymentLink.create({
      amount: amount * 100,
      currency,
      accept_partial: false,
      description,
      reference_id: `ref_${Date.now()}`,
      customer: {
        name: 'Meesent User',
        contact: '9000000000',
        email: 'user@meesent.com',
      },
      notify: {
        sms: false,
        email: false,
      },
      reminder_enable: false,
      notes: {
        app: 'Meesent',
      },
    });

    res.json({
      success: true,
      payment_link: {
        id: paymentLink.id,
        url: paymentLink.short_url,
        amount: paymentLink.amount,
        currency: paymentLink.currency,
      },
    });
  } catch (error) {
    console.error('Error creating payment link:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Verify payment endpoint (for callback verification)
app.post('/api/verify-payment', async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    const crypto = require('crypto');
    const key_secret = 'k2G9mzv7L1Zru2CKLXSUf4q1';

    const generated_signature = crypto
      .createHmac('sha256', key_secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (generated_signature === razorpay_signature) {
      res.json({
        success: true,
        message: 'Payment verified successfully',
        payment_id: razorpay_payment_id,
      });
    } else {
      res.status(400).json({
        success: false,
        error: 'Invalid signature',
      });
    }
  } catch (error) {
    console.error('Error verifying payment:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Start server
const HOST = '0.0.0.0'; // Bind to all network interfaces
app.listen(PORT, HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`);
  console.log(`Server accessible at http://192.168.0.118:${PORT}`);
  console.log(`Razorpay Test Mode enabled`);
});
