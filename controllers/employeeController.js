import Employee from '../Models/Employee.js';
import Company from '../Models/Company.js';
import User from '../Models/User.js';
import { ApiError } from '../utils/ApiError.js';

export const getEmployees = async (req, res, next) => {
  try {
    const companyId = req.user.role === 'ADMIN'
      ? req.query.companyId || req.user.companyId
      : req.user.companyId;
    const filter = companyId ? { companyId } : {};
    const employees = await Employee.find(filter)
      .populate('giftRequests.productId', 'name price images')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, employees });
  } catch (err) {
    next(err);
  }
};

export const addEmployee = async (req, res, next) => {
  try {
    const companyId = req.body.companyId || req.user.companyId;
    if (!companyId) return next(new ApiError(400, 'Company ID is required'));

    const { name, email, department, designation, birthday, workAnniversary, deliveryCity, createAccount, tempPassword } =
      req.body;

    let linkedUserId = null;
    if (createAccount) {
      const exists = await User.findOne({ email: email.toLowerCase() });
      if (!exists) {
        const user = await User.create({
          name,
          email: email.toLowerCase(),
          password: tempPassword || 'GiftoraEmp@2026',
          role: 'USER',
          accountType: 'CORPORATE_COMPANY',
          companyId,
          isEmailVerified: true,
          accountStatus: 'ACTIVE',
        });
        linkedUserId = user._id;
      }
    }

    const employee = await Employee.create({
      userId: linkedUserId,
      companyId,
      name,
      email: email.toLowerCase(),
      department,
      designation,
      birthday: birthday || null,
      workAnniversary: workAnniversary || null,
      deliveryCity: deliveryCity || 'Bengaluru',
    });

    await Company.findByIdAndUpdate(companyId, { $addToSet: { employees: employee._id } });
    res.status(201).json({ success: true, employee });
  } catch (err) {
    next(err);
  }
};

export const submitGiftRequest = async (req, res, next) => {
  try {
    const { productId, occasion, notes } = req.body;
    let employee = await Employee.findOne({
      $or: [{ userId: req.user._id }, { email: req.user.email }],
    });
    if (!employee) {
      employee = await Employee.create({
        userId: req.user._id,
        companyId: req.user.companyId,
        name: req.user.name,
        email: req.user.email,
      });
    }
    employee.giftRequests.push({ productId, occasion, notes, status: 'Pending' });
    await employee.save();
    res.status(201).json({ success: true, employee });
  } catch (err) {
    next(err);
  }
};

export const getMyEmployeeProfile = async (req, res, next) => {
  try {
    const employee = await Employee.findOne({
      $or: [{ userId: req.user._id }, { email: req.user.email }],
    }).populate('giftRequests.productId', 'name price images ecoScore');
    res.status(200).json({ success: true, employee });
  } catch (err) {
    next(err);
  }
};
