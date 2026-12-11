import Notification from '../Models/Notification.js';

export const createNotification = async ({
  userId,
  companyId = null,
  type = 'SYSTEM',
  title,
  message,
  link = '',
}) => {
  if (!userId) return null;
  return Notification.create({
    userId,
    companyId,
    type,
    title,
    message,
    link,
  });
};
