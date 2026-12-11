import Dealer from '../Models/Dealer.js';
import User from '../Models/User.js';
import Notification from '../Models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { logSecurityEvent } from '../utils/auditLogger.js';

export const notifyAdminsOfDealer = async (dealer) => {
  const admins = await User.find({ role: 'ADMIN', isActive: true }).select('_id');
  if (!admins.length) return;
  await Notification.insertMany(
    admins.map((admin) => ({
      userId: admin._id,
      type: 'SYSTEM',
      title: `New Dealer Application: ${dealer.businessName}`,
      message: `${dealer.ownerName} (${dealer.businessEmail}) submitted verification documents for review.`,
      link: '/admin/dealers',
    }))
  );
};

export const updateDealerVerificationStatus = async ({
  dealerId,
  status,
  adminId,
  reviewNotes = '',
}) => {
  const dealer = await Dealer.findById(dealerId);
  if (!dealer) throw new ApiError(404, 'Dealer application not found');

  dealer.verificationStatus = status;
  dealer.reviewNotes = reviewNotes;

  if (status === 'APPROVED') {
    dealer.approvedBy = adminId;
    dealer.approvedAt = new Date();
  }
  await dealer.save();

  if (dealer.userId) {
    const accountStatus = status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE';
    await User.findByIdAndUpdate(dealer.userId, {
      isActive: status !== 'SUSPENDED',
      accountStatus,
    });
    await Notification.create({
      userId: dealer.userId,
      type: 'SYSTEM',
      title: `Dealer Verification: ${status}`,
      message:
        status === 'APPROVED'
          ? 'Your business is approved. You now have full access to the GIFTORA AI Dealer Dashboard.'
          : reviewNotes || `Your dealer application status was updated to ${status}.`,
      link: status === 'APPROVED' ? '/dealer/dashboard' : '/dealer/verification-status',
    });
  }

  logSecurityEvent('DEALER_VERIFICATION_UPDATED', {
    dealerId: dealer._id.toString(),
    status,
    adminId: adminId.toString(),
  });

  return dealer;
};
