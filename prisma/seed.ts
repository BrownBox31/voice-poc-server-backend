// import { PrismaClient } from '@prisma/client';
import { PrismaClient } from '../src/generated/client'
import * as bcrypt from 'bcryptjs';
// const prisma = new PrismaClient();
import { PrismaPg} from '@prisma/adapter-pg';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL
})
const prisma = new PrismaClient({adapter})

async function main() {
  const adminRole = await prisma.role.upsert({
    where: { identifier: 'admin' },
    update: {},
    create: {
      identifier: 'admin',
      label: 'administrator',
    },
  });

  const rootCompany = await prisma.company.create({
    data: {
      name: 'supportcompany',
      address: 'support address',
      description: 'support company',
      display_name: 'support company',
      created_at: new Date(),
    },
  });
  const roles = await prisma.role.createMany({
    data: [
      // { identifier: 'admin', label: 'administrator' },
      { identifier: 'supervisor', label: 'supervisor' },
      {
        identifier: 'line_worker',
        label: 'line-worker',
      },
      {
        identifier: 'resolution_worker',
        label: 'resolution_worker',
      },
    ],
  });

  // const actions = await prisma.action.createMany({
  //   data: [
  //     { name: 'create' },
  //     { name: 'read' },
  //     { name: 'read_all' },
  //     { name: 'update' },
  //     { name: 'delete' },
  //   ],
  // });
  const actions = 'actions';
  const permissions = await prisma.permission.createMany({
    data: [
      ///////////////////////////////////////////////
      //   checklist admin
      { subject: 'checklist', role: 1, action: 'create' },
      { subject: 'checklist', role: 1, action: 'read' },
      { subject: 'checklist', role: 1, action: 'read_all' },
      { subject: 'checklist', role: 1, action: 'update' },
      { subject: 'checklist', role: 1, action: 'delete' },
      //   actionId admin
      { subject: 'action', role: 1, action: 'create' },
      { subject: 'action', role: 1, action: 'read' },
      { subject: 'action', role: 1, action: 'read_all' },
      { subject: 'action', role: 1, action: 'update' },
      { subject: 'action', role: 1, action: 'delete' },
      //   inspection admin
      { subject: 'inspection', role: 1, action: 'create' },
      { subject: 'inspection', role: 1, action: 'read' },
      { subject: 'inspection', role: 1, action: 'read_all' },
      { subject: 'inspection', role: 1, action: 'update' },
      { subject: 'inspection', role: 1, action: 'delete' },
      // model admin
      { subject: 'model', role: 1, action: 'create' },
      { subject: 'model', role: 1, action: 'read' },
      { subject: 'model', role: 1, action: 'read_all' },
      { subject: 'model', role: 1, action: 'update' },
      { subject: 'model', role: 1, action: 'delete' },
      //     model_vin_map admin
      { subject: 'modelVinMap', role: 1, action: 'create' },
      { subject: 'modelVinMap', role: 1, action: 'read' },
      { subject: 'modelVinMap', role: 1, action: 'read_all' },
      { subject: 'modelVinMap', role: 1, action: 'update' },
      { subject: 'modelVinMap', role: 1, action: 'delete' },
      //    permission
      { subject: 'permission', role: 1, action: 'create' },
      { subject: 'permission', role: 1, action: 'read' },
      { subject: 'permission', role: 1, action: 'read_all' },
      { subject: 'permission', role: 1, action: 'update' },
      { subject: 'permission', role: 1, action: 'delete' },
      //     role admin
      { subject: 'role', role: 1, action: 'create' },
      { subject: 'role', role: 1, action: 'read' },
      { subject: 'role', role: 1, action: 'read_all' },
      { subject: 'role', role: 1, action: 'update' },
      { subject: 'role', role: 1, action: 'delete' },
      //     role_action_map admin
      { subject: 'roleActionMap', role: 1, action: 'create' },
      { subject: 'roleActionMap', role: 1, action: 'read' },
      { subject: 'roleActionMap', role: 1, action: 'read_all' },
      { subject: 'roleActionMap', role: 1, action: 'update' },
      { subject: 'roleActionMap', role: 1, action: 'delete' },
      // user admin
      { subject: 'user', role: 1, action: 'create' },
      { subject: 'user', role: 1, action: 'read' },
      { subject: 'user', role: 1, action: 'read_all' },
      { subject: 'user', role: 1, action: 'update' },
      { subject: 'user', role: 1, action: 'delete' },
      //     workline admin
      { subject: 'workline', role: 1, action: 'create' },
      { subject: 'workline', role: 1, action: 'read' },
      { subject: 'workline', role: 1, action: 'read_all' },
      { subject: 'workline', role: 1, action: 'update' },
      { subject: 'workline', role: 1, action: 'delete' },
      //     workstation admin
      { subject: 'workstation', role: 1, action: 'create' },
      { subject: 'workstation', role: 1, action: 'read' },
      { subject: 'workstation', role: 1, action: 'read_all' },
      { subject: 'workstation', role: 1, action: 'update' },
      { subject: 'workstation', role: 1, action: 'delete' },
      //     workline_model_map admin
      { subject: 'worklineModelMap', role: 1, action: 'create' },
      { subject: 'worklineModelMap', role: 1, action: 'read' },
      { subject: 'worklineModelMap', role: 1, action: 'read_all' },
      { subject: 'worklineModelMap', role: 1, action: 'update' },
      { subject: 'worklineModelMap', role: 1, action: 'delete' },
      //     workstation admin
      { subject: 'workstation', role: 1, action: 'create' },
      { subject: 'workstation', role: 1, action: 'read' },
      { subject: 'workstation', role: 1, action: 'read_all' },
      { subject: 'workstation', role: 1, action: 'update' },
      { subject: 'workstation', role: 1, action: 'delete' },
      //     workstation_checklist_item admin
      { subject: 'workstationChecklistItem', role: 1, action: 'create' },
      { subject: 'workstationChecklistItem', role: 1, action: 'read' },
      { subject: 'workstationChecklistItem', role: 1, action: 'read_all' },
      { subject: 'workstationChecklistItem', role: 1, action: 'update' },
      { subject: 'workstationChecklistItem', role: 1, action: 'delete' },
      ////////////////////////////////////////////////////////////

      /////////////////////////////////////////////////////////
      //   checklist supervisor
      // { subject: 'checklist',  role: 2 },
      { subject: 'checklist', role: 2, action: 'read' },
      { subject: 'checklist', role: 2, action: 'read_all' },
      { subject: 'checklist', role: 2, action: 'update' },
      // { subject: 'checklist',  role: 1 },
      //   actionId supervisor
      // { subject: 'action',  role: 2 },
      { subject: 'action', role: 2, action: 'read' },
      { subject: 'action', role: 2, action: 'read_all' },
      { subject: 'action', role: 2, action: 'update' },
      // { subject: 'action',  role: 2 },
      //   inspection supervisor
      { subject: 'inspection', role: 2, action: 'create' },
      { subject: 'inspection', role: 2, action: 'read' },
      { subject: 'inspection', role: 2, action: 'read_all' },
      { subject: 'inspection', role: 2, action: 'update' },
      // { subject: 'inspection',  role: 2 },
      // model supervisor
      { subject: 'model', role: 2, action: 'create' },
      { subject: 'model', role: 2, action: 'read' },
      { subject: 'model', role: 2, action: 'read_all' },
      { subject: 'model', role: 2, action: 'update' },
      // { subject: 'model',  role: 2 },
      //     model_vin_map supervisor
      { subject: 'modelVinMap', role: 2, action: 'create' },
      { subject: 'modelVinMap', role: 2, action: 'read' },
      { subject: 'modelVinMap', role: 2, action: 'read_all' },
      { subject: 'modelVinMap', role: 2, action: 'update' },
      { subject: 'modelVinMap', role: 2, action: 'delete' },
      //    permission
      { subject: 'permission', role: 2, action: 'create' },
      { subject: 'permission', role: 2, action: 'read' },
      { subject: 'permission', role: 2, action: 'read_all' },
      { subject: 'permission', role: 2, action: 'update' },
      { subject: 'permission', role: 2, action: 'delete' },
      //     role supervisor
      // { subject: 'role',  role: 2 },
      { subject: 'role', role: 2, action: 'read' },
      { subject: 'role', role: 2, action: 'read_all' },
      { subject: 'role', role: 2, action: 'update' },
      // { subject: 'role',  role: 2 },
      //     role_action_map supervisor
      // { subject: 'roleActionMap',  role: 2 },
      { subject: 'roleActionMap', role: 2, action: 'read' },
      { subject: 'roleActionMap', role: 2, action: 'read_all' },
      { subject: 'roleActionMap', role: 2, action: 'update' },
      // { subject: 'roleActionMap',  role: 2 },
      // user supervisor
      // { subject: 'user',  role: 2 },
      { subject: 'user', role: 2, action: 'read' },
      { subject: 'user', role: 2, action: 'read_all' },
      // { subject: 'user',  role: 2 },
      // { subject: 'user',  role: 2 },
      //     workline supervisor
      // { subject: 'workline',  role: 2 },
      { subject: 'workline', role: 2, action: 'read' },
      { subject: 'workline', role: 2, action: 'read_all' },
      { subject: 'workline', role: 2, action: 'update' },
      // { subject: 'workline',  role: 2 },
      //     workstation supervisor
      { subject: 'workstation', role: 2, action: 'create' },
      { subject: 'workstation', role: 2, action: 'read' },
      { subject: 'workstation', role: 2, action: 'read_all' },
      { subject: 'workstation', role: 2, action: 'update' },
      { subject: 'workstation', role: 2, action: 'delete' },
      //     workline_model_map supervisor
      { subject: 'worklineModelMap', role: 2, action: 'create' },
      { subject: 'worklineModelMap', role: 2, action: 'read' },
      { subject: 'worklineModelMap', role: 2, action: 'read_all' },
      { subject: 'worklineModelMap', role: 2, action: 'update' },
      { subject: 'worklineModelMap', role: 2, action: 'delete' },
      //     workstation supervisor
      { subject: 'workstation', role: 2, action: 'create' },
      { subject: 'workstation', role: 2, action: 'read' },
      { subject: 'workstation', role: 2, action: 'read_all' },
      { subject: 'workstation', role: 2, action: 'update' },
      { subject: 'workstation', role: 2, action: 'delete' },
      //     workstation_checklist_item supervisor
      { subject: 'workstationChecklistItem', role: 2, action: 'create' },
      { subject: 'workstationChecklistItem', role: 2, action: 'read' },
      { subject: 'workstationChecklistItem', role: 2, action: 'read_all' },
      { subject: 'workstationChecklistItem', role: 2, action: 'update' },
      { subject: 'workstationChecklistItem', role: 2, action: 'delete' },
    ],
  });

  const password = 'Admin@support';
  const saltRounds = 10;
  const hashedPassword = await bcrypt.hash(password, saltRounds);
  const supportUser = await prisma.user.create({
    data: {
      email: 'admin@support.com',
      firstName: 'support',
      lastName: 'admin',
      roleId: 1,
      password: hashedPassword,
      createdAt: new Date(),
      company: 1,
    },
  });
  console.log('inserted', { adminRole, roles, actions, permissions });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
