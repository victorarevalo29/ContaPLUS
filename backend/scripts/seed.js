import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { Company } from '../src/models/company.model.js';
import { User } from '../src/models/user.model.js';
import { bootstrapCompany } from '../src/services/bootstrap.service.js';
import { hashPassword } from '../src/utils/password.js';

const run = async () => {
  await connectDatabase();

  const company = await Company.create({ name: 'Demo Company', vatPercentage: 13 });
  const password = await hashPassword('Admin123');

  await User.create({
    name: 'Admin Demo',
    email: 'admin@demo.com',
    passwordHash: password,
    role: 'Administrador',
    companyId: company._id,
    isActive: true
  });

  await bootstrapCompany(company._id);

  console.log('Seed completado');
  await disconnectDatabase();
};

run().catch(async (error) => {
  console.error(error);
  await disconnectDatabase();
  process.exit(1);
});
