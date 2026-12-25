/**
 * Secure initial setup + demo data.
 *   npm run seed
 * - Creates (or resets the password of) the Admin account from ADMIN_EMAIL / ADMIN_PASSWORD.
 *   This is the ONLY way an admin account is created: public registration always creates customers.
 * - With SEED_DEMO=true also creates categories, areas, recycling centers, a demo operator/customer
 *   and sample collection history so the dashboards have real records to aggregate.
 */
import mongoose from 'mongoose';
import { hashPassword } from 'better-auth/crypto';
import { connectDB } from '../src/config/db.js';
import { Category, Area, RecyclingCenter, CollectionRequest, Payment, User, Notification } from '../src/models/index.js';
import { slugify, round2 } from '../src/utils/helpers.js';
import { TIME_SLOTS } from '../src/utils/constants.js';

const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = 'Platform Admin', SEED_DEMO } = process.env;

async function upsertCredentialUser({ name, email, password, role, phone }) {
  const db = mongoose.connection;
  email = email.toLowerCase();
  const now = new Date();
  let user = await User.collection.findOne({ email });
  if (!user) {
    const _id = new mongoose.Types.ObjectId();
    await User.collection.insertOne({ _id, name, email, emailVerified: true, image: null, role, phone, isActive: true, createdAt: now, updatedAt: now });
    user = { _id };
    console.log(`  created ${role}: ${email}`);
  } else {
    await User.collection.updateOne({ _id: user._id }, { $set: { role, isActive: true, updatedAt: now } });
    console.log(`  updated ${role}: ${email}`);
  }
  await db.collection('account').updateOne(
    { userId: user._id, providerId: 'credential' },
    { $set: { password: await hashPassword(password), updatedAt: now }, $setOnInsert: { accountId: user._id.toHexString(), userId: user._id, providerId: 'credential', createdAt: now } },
    { upsert: true }
  );
  return User.findById(user._id).lean();
}

const CATEGORIES = [
  ['Plastic', 'PET bottles, containers, packaging films and hard plastics that can be shredded, washed and turned into pellets for new products.', 25, ['PET bottles', 'Food containers', 'Plastic bags', 'Shampoo bottles', 'Buckets'], '/categories/plastic.svg'],
  ['Paper & Cardboard', 'Clean paper, newspapers, books and corrugated cardboard that are pulped and remade into recycled paper products.', 15, ['Newspapers', 'Cardboard boxes', 'Office paper', 'Magazines', 'Paper bags'], '/categories/paper.svg'],
  ['Glass', 'Bottles and jars of any colour that are crushed into cullet and melted to make new glass endlessly.', 10, ['Beverage bottles', 'Food jars', 'Cosmetic jars', 'Broken glassware'], '/categories/glass.svg'],
  ['Metal', 'Aluminium cans, tin, steel and copper scrap that can be melted and reused with huge energy savings.', 40, ['Aluminium cans', 'Tin cans', 'Steel scrap', 'Copper wire', 'Utensils'], '/categories/metal.svg'],
  ['E-Waste', 'Old electronics containing valuable metals and hazardous parts that need safe dismantling by certified recyclers.', 60, ['Mobile phones', 'Chargers & cables', 'Laptops', 'Circuit boards', 'Small appliances'], '/categories/ewaste.svg'],
  ['Organic Waste', 'Kitchen and garden waste that is composted into nutrient-rich soil conditioner for urban farms.', 8, ['Food scraps', 'Vegetable peels', 'Garden leaves', 'Tea & coffee grounds'], '/categories/organic.svg'],
  ['Textile', 'Old clothes, fabric scraps and linens that are reused, upcycled or turned into fibre and insulation.', 12, ['Old clothes', 'Bed sheets', 'Fabric scraps', 'Curtains'], '/categories/textile.svg'],
];

const AREAS = [
  ['Dhanmondi', 'Dhaka', 'Residential and commercial area around Dhanmondi Lake.'],
  ['Gulshan', 'Dhaka', 'Gulshan 1 & 2, Banani diplomatic and business zones.'],
  ['Mirpur', 'Dhaka', 'Mirpur sections 1 to 14 including Pallabi.'],
  ['Uttara', 'Dhaka', 'Uttara sectors 1 to 18.'],
  ['Mohammadpur', 'Dhaka', 'Mohammadpur, Shyamoli and Adabor.'],
  ['Agrabad', 'Chattogram', 'Agrabad commercial area and nearby residential blocks.'],
  ['Zindabazar', 'Sylhet', 'Central Sylhet city.'],
];

const CENTERS = [
  ['GreenLoop Recycling Hub', 'Tejgaon I/A, Dhaka', '+880 1711-200300', ['Plastic', 'Paper & Cardboard', 'Metal']],
  ['Bengal E-Waste Solutions', 'Savar EPZ, Dhaka', '+880 1811-450450', ['E-Waste', 'Metal']],
  ['Urban Compost Works', 'Keraniganj, Dhaka', '+880 1911-700800', ['Organic Waste']],
  ['ClearGlass Reprocessors', 'Narayanganj', '+880 1611-990011', ['Glass']],
  ['ReThread Textiles', 'Gazipur', '+880 1511-121212', ['Textile']],
];

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

async function seedDemoRequests({ customers, operator, categories, areas, centers }) {
  if (await CollectionRequest.exists({})) {
    console.log('  collection requests already exist, skipping demo history');
    return;
  }
  const flow = ['REQUESTED', 'APPROVED', 'SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'];
  const plan = [
    ...Array(14).fill('COMPLETED'), 'PAID', 'PAID', 'AWAITING_PAYMENT', 'AWAITING_PAYMENT', 'COLLECTED', 'SCHEDULED', 'SCHEDULED', 'APPROVED', 'APPROVED',
    'REQUESTED', 'REQUESTED', 'REQUESTED', 'REJECTED', 'CANCELLED',
  ];
  let n = 0;
  for (const target of plan) {
    n++;
    const customer = n % 3 === 0 ? customers[1] : customers[0];
    const daysAgo = target === 'COMPLETED' ? Math.floor(rand(10, 170)) : Math.floor(rand(0, 9));
    const created = new Date(Date.now() - daysAgo * 86400000);
    const area = pick(areas);
    const chosen = [...categories].sort(() => Math.random() - 0.5).slice(0, Math.ceil(rand(1, 3.9)));
    const items = chosen.map((c) => ({
      category: c._id, categoryName: c.name, categoryImage: c.image, unitPrice: c.pricePerKg,
      estimatedWeight: round2(rand(3, 30)), description: '',
    }));
    const doc = {
      requestNumber: `WC-${created.toISOString().slice(2, 10).replace(/-/g, '')}-${String(1000 + n)}`,
      customer: customer._id,
      customerInfo: { name: customer.name, email: customer.email, phone: customer.phone },
      items,
      pickup: {
        address: `House ${Math.ceil(rand(1, 99))}, Road ${Math.ceil(rand(1, 30))}`, area: area._id, areaName: area.name, city: area.city,
        preferredDate: new Date(created.getTime() + 2 * 86400000), preferredTimeSlot: pick(TIME_SLOTS), instructions: '',
      },
      estimatedFee: round2(items.reduce((s, i) => s + i.estimatedWeight * i.unitPrice, 0)),
      status: target,
      paymentStatus: 'UNPAID',
      statusHistory: [{ status: 'REQUESTED', note: 'Request submitted', byRole: 'customer', at: created }],
      createdAt: created,
      updatedAt: created,
    };
    const at = (d) => new Date(created.getTime() + d * 86400000);
    if (target === 'REJECTED') {
      doc.rejectionReason = 'Pickup address is outside the serviceable zone.';
      doc.statusHistory.push({ status: 'REJECTED', note: doc.rejectionReason, byRole: 'admin', at: at(0.3) });
    } else if (target === 'CANCELLED') {
      doc.cancellationReason = 'No longer needed';
      doc.statusHistory.push({ status: 'CANCELLED', note: 'No longer needed', byRole: 'customer', at: at(0.2) });
    } else {
      const idx = flow.indexOf(target);
      if (idx >= 1) {
        doc.operator = operator._id;
        doc.operatorInfo = { name: operator.name, email: operator.email, phone: operator.phone };
        doc.approvedAt = at(0.3);
        doc.statusHistory.push({ status: 'APPROVED', note: `Approved and assigned to ${operator.name}`, byRole: 'admin', at: at(0.3) });
      }
      if (idx >= 2) {
        doc.schedule = { date: at(2), timeSlot: pick(TIME_SLOTS), confirmedAt: at(0.6) };
        doc.statusHistory.push({ status: 'SCHEDULED', note: 'Pickup scheduled', byRole: 'operator', at: at(0.6) });
      }
      if (idx >= 3) {
        items.forEach((i) => (i.actualWeight = round2(i.estimatedWeight * rand(0.8, 1.2))));
        doc.finalFee = round2(items.reduce((s, i) => s + i.actualWeight * i.unitPrice, 0));
        doc.collectionDetails = { collectedAt: at(2), notes: 'Collected on time.' };
        doc.statusHistory.push({ status: 'COLLECTED', note: 'Waste collected', byRole: 'operator', at: at(2) });
      }
      if (idx >= 4) doc.statusHistory.push({ status: 'AWAITING_PAYMENT', note: `Final fee ${doc.finalFee} confirmed`, byRole: 'operator', at: at(2.1) });
      if (idx >= 5) {
        doc.paymentStatus = 'PAID';
        doc.paidAt = at(2.5);
        doc.statusHistory.push({ status: 'PAID', note: 'Payment verified', byRole: 'system', at: at(2.5) });
      }
      if (idx >= 6) {
        items.forEach((i) => {
          const rate = i.categoryName === 'Organic Waste' ? rand(0.85, 0.97) : rand(0.6, 0.92);
          i.recyclableWeight = round2(i.actualWeight * rate);
          i.nonRecyclableWeight = round2(i.actualWeight - i.recyclableWeight);
          const center = centers.find((c) => c.acceptedCategories.includes(i.categoryName)) || centers[0];
          i.recyclingCenter = center._id;
          i.recyclingCenterName = center.name;
          i.processingStatus = 'PROCESSED';
          i.processedAt = at(4);
          i.processingNotes = 'Sorted at facility.';
        });
        doc.completedAt = at(4);
        doc.statusHistory.push({ status: 'COMPLETED', note: 'Waste sorted and recycled', byRole: 'operator', at: at(4) });
      }
    }
    const [saved] = await CollectionRequest.insertMany([doc], { timestamps: false });
    if (doc.paymentStatus === 'PAID') {
      await Payment.create({
        request: saved._id, requestNumber: saved.requestNumber, customer: customer._id, amount: doc.finalFee, currency: 'bdt',
        sessionId: `cs_demo_${saved._id}`, transactionId: `pi_demo_${saved._id}`, method: 'Card (visa •••• 4242)',
        status: 'PAID', paidAt: doc.paidAt, verifiedVia: 'seed',
      });
    }
  }
  console.log(`  created ${plan.length} demo collection requests`);
}

async function main() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) in .env');
  await connectDB();
  await Promise.all([Category.syncIndexes(), Area.syncIndexes(), RecyclingCenter.syncIndexes(), CollectionRequest.syncIndexes(), Payment.syncIndexes(), Notification.syncIndexes()]);
  await mongoose.connection.collection('user').createIndex({ email: 1 }, { unique: true });

  console.log('Admin account');
  await upsertCredentialUser({ name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin', phone: '+880 1700-000000' });

  if (SEED_DEMO !== 'true') return;

  console.log('Demo users');
  const operator = await upsertCredentialUser({ name: 'Rahim Uddin', email: 'operator@ecocycle.com', password: 'Operator#2026', role: 'operator', phone: '+880 1711-111111' });
  await upsertCredentialUser({ name: 'Karim Hasan', email: 'operator2@ecocycle.com', password: 'Operator#2026', role: 'operator', phone: '+880 1711-222222' });
  const customer = await upsertCredentialUser({ name: 'Nusrat Jahan', email: 'customer@ecocycle.com', password: 'Customer#2026', role: 'customer', phone: '+880 1811-333333' });
  const customer2 = await upsertCredentialUser({ name: 'Tanvir Ahmed', email: 'customer2@ecocycle.com', password: 'Customer#2026', role: 'customer', phone: '+880 1811-444444' });

  console.log('Categories, areas, centers');
  for (const [name, description, pricePerKg, examples, image] of CATEGORIES) {
    await Category.updateOne({ slug: slugify(name) }, { $setOnInsert: { name, slug: slugify(name), description, pricePerKg, examples, image, isActive: true } }, { upsert: true });
  }
  for (const [name, city, description] of AREAS) {
    await Area.updateOne({ name, city }, { $setOnInsert: { name, city, description, isActive: true } }, { upsert: true });
  }
  for (const [name, address, phone, acceptedCategories] of CENTERS) {
    await RecyclingCenter.updateOne({ name }, { $setOnInsert: { name, address, phone, acceptedCategories, isActive: true } }, { upsert: true });
  }

  console.log('Demo collection history');
  await seedDemoRequests({
    customers: [customer, customer2],
    operator,
    categories: await Category.find({ isActive: true }).lean(),
    areas: await Area.find({ isActive: true, city: 'Dhaka' }).lean(),
    centers: await RecyclingCenter.find().lean(),
  });
}

main()
  .then(() => console.log('Seed complete'))
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
