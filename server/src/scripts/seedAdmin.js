// Creates (or resets the password of) the admin account.
//   ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run seed:admin
import env from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Session from '../models/Session.js';
import { ROLES } from '../config/constants.js';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const name = process.env.ADMIN_NAME?.trim() || 'Admin';

if (!email || !password) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (in .env or inline) before running this.');
  process.exit(1);
}
if (password.length < 12 || Buffer.byteLength(password) > 72 || !/[a-z]/i.test(password) || !/\d/.test(password)) {
  console.error('Admin password needs 12 to 72 bytes with at least one letter and one number.');
  process.exit(1);
}

await connectDB(env.MONGO_URI);

let admin = await User.findOne({ email }).select('+password');
if (admin) {
  admin.password = password;
  admin.role = ROLES.ADMIN;
  admin.emailVerifiedAt ??= new Date();
  // Re-running the seed is the break-glass path for a lost authenticator.
  admin.twoFactor = { enabled: false, secret: undefined, pendingSecret: undefined, lastStep: -1 };
  await admin.save();
  await Session.updateMany(
    { user: admin._id, revokedAt: null },
    { revokedAt: new Date(), revokedReason: 'admin_reseeded' },
  );
  console.log(`Updated ${email}: password reset, two-step verification cleared, old sessions revoked`);
} else {
  admin = await User.create({ name, email, password, role: ROLES.ADMIN, emailVerifiedAt: new Date() });
  console.log(`Created admin ${email}`);
}

await disconnectDB();
