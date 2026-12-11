import User from '../Models/User.js';
import Company from '../Models/Company.js';
import Dealer from '../Models/Dealer.js';
import Employee from '../Models/Employee.js';
import GiftEvent from '../Models/GiftEvent.js';

export const seedAdminsAndDemoCompany = async () => {
  // Migrate any legacy roles to the strict 2-role + 2-accountType architecture
  await User.updateMany(
    { role: { $in: ['SUPER_ADMIN', 'ADMIN'] } },
    { $set: { role: 'ADMIN', accountType: null, isEmailVerified: true, accountStatus: 'ACTIVE' } }
  );
  await User.updateMany(
    { role: { $in: ['COMPANY_ADMIN', 'COMPANY_HR', 'COMPANY_EMPLOYEE'] } },
    {
      $set: {
        role: 'USER',
        accountType: 'CORPORATE_COMPANY',
        isEmailVerified: true,
        accountStatus: 'ACTIVE',
      },
    }
  );
  await User.updateMany(
    { role: 'GIFTING_DEALER' },
    {
      $set: {
        role: 'USER',
        accountType: 'GIFTING_BUSINESS_DEALER',
        isEmailVerified: true,
        accountStatus: 'ACTIVE',
      },
    }
  );

  let company = await Company.findOne({ companyEmail: 'procurement@veridianlabs.in' });
  if (!company) {
    company = await Company.create({
      companyName: 'Veridian Sustainable Labs Pvt. Ltd.',
      website: 'https://veridianlabs.in',
      companyEmail: 'procurement@veridianlabs.in',
      phone: '+91 80 4123 9800',
      GSTIN: '29AABCV1234F1Z5',
      address: '42 Indiranagar 100ft Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560038',
      industry: 'CleanTech & Enterprise Software',
      annualGiftingBudget: 1200000,
      billingAddress: {
        label: 'Bengaluru HQ',
        line1: '42 Indiranagar 100ft Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
        country: 'India',
      },
      deliveryAddresses: [
        {
          label: 'Bengaluru HQ',
          line1: '42 Indiranagar 100ft Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
          country: 'India',
          contactName: 'Ananya Rao',
          contactPhone: '+91 98450 11223',
        },
        {
          label: 'Mumbai BKC Hub',
          line1: 'Level 8, Maker Maxity, BKC',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400051',
          country: 'India',
          contactName: 'Rohan Deshmukh',
          contactPhone: '+91 98201 44556',
        },
      ],
    });
  }

  let approvedDealer = await Dealer.findOne({ businessEmail: 'partner@prakritico.in' });
  if (!approvedDealer) {
    approvedDealer = await Dealer.create({
      businessName: 'Prakriti Craft Collective',
      businessType: 'Sustainable Artisan Cooperative',
      ownerName: 'Raghavendra Hegde',
      businessEmail: 'partner@prakritico.in',
      phone: '+91 80 2233 4411',
      GSTIN: '29AABCP5678D1Z2',
      registrationNumber: 'KA-BLR-2021-8842',
      website: 'https://prakritico.in',
      address: '18 Jayanagar 4th Block',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560011',
      productCategories: ['Eco-Friendly Gifts', 'Employee Welcome Kits'],
      description: 'Artisan cooperative crafting bamboo flasks, natural cork pens, and seed-paper corporate stationery.',
      yearsOfExperience: 6,
      productSpecialization: 'Plastic-free corporate welcome kits',
      sustainabilityPractices: '100% recycled kraft packaging and soy-based inks.',
      verificationStatus: 'APPROVED',
      approvedAt: new Date(),
    });
  }

  let pendingDealer = await Dealer.findOne({ businessEmail: 'hello@earthloom.in' });
  if (!pendingDealer) {
    pendingDealer = await Dealer.create({
      businessName: 'Earthloom Heritage Hampers',
      businessType: 'Boutique Gifting Studio',
      ownerName: 'Nandini Reddy',
      businessEmail: 'hello@earthloom.in',
      phone: '+91 40 3344 9900',
      GSTIN: '36AABCE9911K1Z8',
      registrationNumber: 'TS-HYD-2024-1129',
      address: '82 Jubilee Hills Road No. 14',
      city: 'Hyderabad',
      state: 'Telangana',
      pinCode: '500033',
      productCategories: ['Festival Hampers', 'Client Appreciation'],
      description: 'Handwoven jute festive hampers and artisanal botanical blends.',
      yearsOfExperience: 3,
      verificationStatus: 'PENDING',
    });
  }

  const demoAccounts = [
    {
      name: 'Aarav Mehta (Admin)',
      email: 'admin@giftora.ai',
      phone: '+91 98450 00001',
      password: 'Password@123',
      role: 'ADMIN',
      accountType: null,
      isEmailVerified: true,
      accountStatus: 'ACTIVE',
    },
    {
      name: 'Ananya Rao (Corporate Company)',
      email: 'company@veridianlabs.in',
      phone: '+91 98450 11223',
      password: 'Password@123',
      role: 'USER',
      accountType: 'CORPORATE_COMPANY',
      companyId: company._id,
      isEmailVerified: true,
      accountStatus: 'ACTIVE',
    },
    {
      name: 'Raghavendra Hegde (Approved Dealer)',
      email: 'dealer@prakritico.in',
      phone: '+91 98450 55443',
      password: 'Password@123',
      role: 'USER',
      accountType: 'GIFTING_BUSINESS_DEALER',
      dealerId: approvedDealer._id,
      isEmailVerified: true,
      accountStatus: 'ACTIVE',
    },
    {
      name: 'Nandini Reddy (Pending Dealer)',
      email: 'pendingdealer@earthloom.in',
      phone: '+91 98490 22334',
      password: 'Password@123',
      role: 'USER',
      accountType: 'GIFTING_BUSINESS_DEALER',
      dealerId: pendingDealer._id,
      isEmailVerified: true,
      accountStatus: 'ACTIVE',
    },
  ];

  for (const acc of demoAccounts) {
    const exists = await User.findOne({ email: acc.email });
    if (!exists) {
      await User.create(acc);
    }
  }

  const corpUser = await User.findOne({ email: 'company@veridianlabs.in' });
  if (corpUser && !company.ownerId) {
    company.ownerId = corpUser._id;
    await company.save();
  }

  const dealerUser = await User.findOne({ email: 'dealer@prakritico.in' });
  if (dealerUser && !approvedDealer.userId) {
    approvedDealer.userId = dealerUser._id;
    await approvedDealer.save();
  }

  const pendingUser = await User.findOne({ email: 'pendingdealer@earthloom.in' });
  if (pendingUser && !pendingDealer.userId) {
    pendingDealer.userId = pendingUser._id;
    await pendingDealer.save();
  }

  const empExists = await Employee.findOne({ email: 'employee@veridianlabs.in' });
  if (!empExists) {
    const emp = await Employee.create({
      companyId: company._id,
      name: 'Siddharth Kulkarni',
      email: 'employee@veridianlabs.in',
      department: 'Product Engineering',
      designation: 'Senior Engineer',
      birthday: new Date('1995-04-18'),
      workAnniversary: new Date('2023-07-10'),
      deliveryCity: 'Bengaluru',
      assignedGifts: [
        {
          title: 'Earthcraft Welcome Kit',
          occasion: 'Onboarding',
          status: 'Delivered',
        },
      ],
    });
    await Company.findByIdAndUpdate(company._id, { $addToSet: { employees: emp._id } });
  }

  const eventsCount = await GiftEvent.countDocuments({ companyId: company._id });
  if (eventsCount === 0) {
    const nextMonth = new Date();
    nextMonth.setDate(nextMonth.getDate() + 22);
    const quarterEnd = new Date();
    quarterEnd.setDate(quarterEnd.getDate() + 48);

    await GiftEvent.insertMany([
      {
        companyId: company._id,
        title: 'Q1 Engineering Onboarding Cohort',
        eventType: 'Onboarding Cohort',
        eventDate: nextMonth,
        recipientCount: 45,
        estimatedBudgetPerPerson: 1100,
        status: 'Planned',
      },
      {
        companyId: company._id,
        title: 'Annual Leadership & Client Summit',
        eventType: 'Business Event',
        eventDate: quarterEnd,
        recipientCount: 120,
        estimatedBudgetPerPerson: 1500,
        status: 'Planned',
      },
    ]);
  }

  return company;
};
