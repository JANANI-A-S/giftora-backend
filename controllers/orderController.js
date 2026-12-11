import Order, { ORDER_STATUSES } from '../Models/Order.js';
import Quotation from '../Models/Quotation.js';
import { ApiError } from '../utils/ApiError.js';
import { createBulkOrder } from '../services/orderService.js';
import { createNotification } from '../services/notificationService.js';

export const createOrder = async (req, res, next) => {
  try {
    const companyId = req.validatedBody.companyId || req.user.companyId;
    if (!companyId) return next(new ApiError(400, 'Company ID is required to place a bulk order'));

    const order = await createBulkOrder({
      companyId,
      placedBy: req.user._id,
      quotationId: req.validatedBody.quotationId || null,
      items: req.validatedBody.items,
      deliveryAddresses: req.validatedBody.deliveryAddresses,
    });

    if (req.validatedBody.quotationId) {
      await Quotation.findByIdAndUpdate(req.validatedBody.quotationId, { status: 'Converted' });
    }

    await createNotification({
      userId: req.user._id,
      companyId,
      type: 'ORDER',
      title: `Bulk Order ${order.orderNumber} Placed`,
      message: `Total INR ${order.totalAmount.toLocaleString('en-IN')} across ${order.deliveryAddresses.length} destination(s).`,
      link: `/dashboard/orders/${order._id}`,
    });

    res.status(201).json({ success: true, order });
  } catch (err) {
    next(err);
  }
};

export const getOrders = async (req, res, next) => {
  try {
    const filter = req.user.role === 'ADMIN' || req.user.accountType === 'GIFTING_BUSINESS_DEALER'
      ? {}
      : { companyId: req.user.companyId };
    const orders = await Order.find(filter)
      .populate('companyId', 'companyName email')
      .populate('placedBy', 'name email')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, orders });
  } catch (err) {
    next(err);
  }
};

export const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('companyId')
      .populate('quotationId', 'quotationNumber status')
      .populate('placedBy', 'name email');
    if (!order) return next(new ApiError(404, 'Order not found'));

    if (
      req.user.role !== 'ADMIN' &&
      req.user.accountType !== 'GIFTING_BUSINESS_DEALER' &&
      order.companyId?._id?.toString() !== req.user.companyId?.toString()
    ) {
      return next(new ApiError(403, 'Unauthorized to view this order'));
    }

    res.status(200).json({ success: true, order });
  } catch (err) {
    next(err);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const { orderStatus, note } = req.body;
    if (!ORDER_STATUSES.includes(orderStatus)) {
      return next(new ApiError(400, 'Invalid order status'));
    }
    const order = await Order.findById(req.params.id);
    if (!order) return next(new ApiError(404, 'Order not found'));

    order.orderStatus = orderStatus;
    order.timeline.push({
      status: orderStatus,
      note: note || `Status updated to ${orderStatus}`,
      updatedBy: req.user._id,
    });
    await order.save();

    await createNotification({
      userId: order.placedBy,
      companyId: order.companyId,
      type: 'DELIVERY',
      title: `Order ${order.orderNumber} is ${orderStatus}`,
      message: note || `Shipment status transitioned to ${orderStatus}.`,
      link: `/dashboard/orders/${order._id}`,
    });

    res.status(200).json({ success: true, order });
  } catch (err) {
    next(err);
  }
};

export const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return next(new ApiError(404, 'Order not found'));
    if (['Shipped', 'Out for Delivery', 'Delivered'].includes(order.orderStatus)) {
      return next(new ApiError(400, 'Dispatched or delivered orders cannot be cancelled.'));
    }
    order.orderStatus = 'Cancelled';
    order.timeline.push({
      status: 'Cancelled',
      note: req.body.reason || 'Cancelled by authorized corporate user',
      updatedBy: req.user._id,
    });
    await order.save();
    res.status(200).json({ success: true, order });
  } catch (err) {
    next(err);
  }
};
