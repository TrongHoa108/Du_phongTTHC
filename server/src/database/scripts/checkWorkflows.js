import 'dotenv/config';
import { connectDatabase } from '../../config/database.js';
import { Workflow, WorkflowInstance } from '../../modules/workflows/workflow.model.js';
import LoaiDon from '../../modules/importForms/LoaiDon.model.js';

const run = async () => {
  await connectDatabase();

  const workflows = await Workflow.find().lean();
  const forms = await LoaiDon.find().select('tenDon templateFile').lean();
  const instances = await WorkflowInstance.countDocuments();

  console.log('\n=== LOAIDON (biểu mẫu) ===');
  console.log(`Số lượng: ${forms.length}`);
  forms.forEach((f) => console.log(`  - ${f.tenDon} (${f._id})`));

  console.log('\n=== WORKFLOW (quy trình) ===');
  console.log(`Số lượng: ${workflows.length}`);
  workflows.forEach((w) => {
    console.log(`\n  ID: ${w._id}`);
    console.log(`  Tên: ${w.name}`);
    console.log(`  Mặc định: ${w.isDefault ? 'Có' : 'Không'}`);
    console.log(`  Biểu mẫu (loaiDonId): ${w.loaiDonId || '—'}`);
    console.log(`  Số bước: ${w.steps?.length || 0}`);
    w.steps?.forEach((s) => {
      console.log(`    #${s.stepOrder} ${s.stepName} [${s.role}]`);
    });
  });

  console.log(`\n=== WORKFLOW INSTANCE (đơn đang/đã chạy quy trình) ===`);
  console.log(`Số lượng: ${instances}`);

  process.exit(0);
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
