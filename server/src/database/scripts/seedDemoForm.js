/**
 * OPTIONAL LOCAL DEMO ONLY.
 * Production flow: Admin imports real Word templates at /forms (Cloudinary).
 * Do not rely on this script for real procedures.
 */
import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDatabase } from '../../config/database.js';
import LoaiDon from '../../modules/importForms/LoaiDon.model.js';
import { Workflow } from '../../modules/workflows/workflow.model.js';
import { ROLES } from '../../config/roles.js';
import {
  createDemoDocxFromConfig,
  DEMO_FORMS,
  DEMO_FORM_NAME,
  GIA_HAN_HP_FORM_NAME,
} from './demoDocxBuilder.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE_DIR = path.resolve(__dirname, '../../modules/templates');

const WORKFLOW_BY_FORM = {
  [DEMO_FORM_NAME]: [
    { stepOrder: 1, stepName: 'Cố vấn học tập', role: ROLES.ACADEMIC_ADVISOR, action: 'review', isRequired: true },
    { stepOrder: 2, stepName: 'Trưởng bộ môn', role: ROLES.DEPARTMENT_CHAIR, action: 'approve', isRequired: true },
    { stepOrder: 3, stepName: 'Trưởng khoa', role: ROLES.FACULTY_MANAGER, action: 'sign', isRequired: true },
  ],
  [GIA_HAN_HP_FORM_NAME]: [
    { stepOrder: 1, stepName: 'Cố vấn học tập', role: ROLES.ACADEMIC_ADVISOR, action: 'review', isRequired: true },
    { stepOrder: 2, stepName: 'Trưởng phòng Đào tạo', role: ROLES.DEPARTMENT_HEAD, action: 'approve', isRequired: true },
    { stepOrder: 3, stepName: 'Trưởng khoa', role: ROLES.FACULTY_MANAGER, action: 'sign', isRequired: true },
  ],
};

async function seedForm(config) {
  const templatePath = path.join(TEMPLATE_DIR, config.fileName);
  const workflowSteps = WORKFLOW_BY_FORM[config.name];

  createDemoDocxFromConfig(config, templatePath);
  console.log(`[Demo] Created template: ${templatePath}`);

  let loaiDon = await LoaiDon.findOne({ tenDon: config.name });
  if (!loaiDon) {
    loaiDon = await LoaiDon.create({
      tenDon: config.name,
      templateFile: templatePath,
      chiTiet: config.fields.map((field) => ({
        moTa: config.fieldLabels[field] || field,
        placeHolder: field,
      })),
    });
    console.log(`[Demo] Created LoaiDon: ${loaiDon._id} — ${config.name}`);
  } else {
    loaiDon.templateFile = templatePath;
    loaiDon.chiTiet = config.fields.map((field) => ({
      moTa: config.fieldLabels[field] || field,
      placeHolder: field,
    }));
    await loaiDon.save();
    console.log(`[Demo] Updated LoaiDon: ${loaiDon._id} — ${config.name}`);
  }

  let workflow = await Workflow.findOne({ loaiDonId: loaiDon._id });
  if (!workflow) {
    workflow = await Workflow.create({
      name: `Quy trình — ${config.name}`,
      loaiDonId: loaiDon._id,
      isDefault: false,
      isActive: true,
      steps: workflowSteps,
    });
    console.log(`[Demo] Created workflow: ${workflow._id}`);
  } else {
    workflow.steps = workflowSteps;
    await workflow.save();
    console.log(`[Demo] Updated workflow: ${workflow._id}`);
  }

  return { loaiDon, workflowSteps };
}

async function run() {
  await connectDatabase();

  const results = [];
  for (const config of DEMO_FORMS) {
    results.push(await seedForm(config));
  }

  console.log('\n=== DEMO SẴN SÀNG ===');
  for (const { loaiDon, workflowSteps } of results) {
    console.log(`\nBiểu mẫu: ${loaiDon.tenDon}`);
    console.log(`ID: ${loaiDon._id}`);
    console.log(`Quy trình: ${workflowSteps.map((s) => s.stepName).join(' → ')}`);
    console.log(`Sinh viên: http://localhost:5173/forms/fill/${loaiDon._id}`);
  }

  console.log('\nTài khoản demo:');
  console.log('  Sinh viên:     sinhvien@student.ctuet.edu.vn / Student@123');
  console.log('  Cố vấn:        nthoahttt2211016@student.ctuet.edu.vn / Advisor@123');
  console.log('  Trưởng BM:     truongbomon@student.ctuet.edu.vn / Pmtthc@123');
  console.log('  Trưởng phòng:  truongphong@student.ctuet.edu.vn / Pmtthc@123');
  console.log('  Trưởng khoa:   truongkhoa@student.ctuet.edu.vn / Pmtthc@123');

  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
