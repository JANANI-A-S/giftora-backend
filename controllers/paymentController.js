import Payment from '../Models/Payment.js';
import Order from '../Models/Order.js';
import Company from '../Models/Company.js';
import { ApiError } from '../utils/ApiError.js';
import { streamInvoicePDF } from '../services/pdfService.js';
import { createNotification } from '../services/notificationService.js';

export const initiatePayment = async (req, res, next) => {
  try {
    const { orderId, method = 'Test Card Gateway' } = req.body;
    const order = await Order.findById(orderId);
    if (!order) return next(new ApiError(404, 'Order not found'));

    if (
      req.user.role !== 'ADMIN' &&
      order.companyId.toString() !== req.user.companyId?.toString()
    ) {
      return next(new ApiError(403, 'Unauthorized to pay for this order'));
    }

    const payment = await Payment.create({
      paymentReference: `PAY-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`,
      orderId: order._id,
      companyId: order.companyId,
      amount: order.totalAmount,
      method,
      status: 'Completed', // Test Sandbox Mode demonstration
      mode: 'TEST_SANDBOX',
      paidAt: new Date(),
    });

    order.paymentStatus = 'Paid';
    if (order.orderStatus === 'Pending' || order.orderStatus === 'Quotation Approved') {
      order.orderStatus = 'Confirmed';
      order.timeline.push({
        status: 'Confirmed',
        note: `Sandbox payment (${payment.paymentReference}) confirmed.`,
        updatedBy: req.user._id,
      });
    }
    await order.save();

    await createNotification({
      userId: req.user._id,
      companyId: order.companyId,
      type: 'PAYMENT',
      title: `Payment Confirmed (${payment.invoiceNumber})`,
      message: `INR ${payment.amount.toLocaleString('en-IN')} settled in test sandbox mode.`,
      link: '/dashboard/payments',
    });

    res.status(201).json({ success: true, payment });
  } catch (err) {
    next(err);
  }
};

export const getPayments = async (req, res, next) => {
  try {
    const filter = req.user.role === 'ADMIN'
      ? {}
      : { companyId: req.user.companyId };
    const payments = await Payment.find(filter)
      .populate('orderId', 'orderNumber orderStatus')
      .populate('companyId', 'companyName')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, payments });
  } catch (err) {
    next(err);
  }
};

export const downloadInvoicePDF = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) return next(new ApiError(404, 'Payment/Invoice not found'));
    const [order, company] = await Promise.all([
      Order.findById(payment.orderId),
      Company.findById(payment.companyId),
    ]);
    return streamInvoicePDF(res, payment, order, company);
  } catch (err) {
    next(err);
  }
};
