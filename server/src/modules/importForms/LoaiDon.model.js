import mongoose from 'mongoose';

const LoaiDonSchema = new mongoose.Schema(
  {
    tenDon: { type: String, required: true },
    templateFile: { type: String, required: true },
    sourceType: { type: String, default: 'imported_word' },
    originalFileName: String,
    description: String,
    workflowId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workflow' },
    chiTiet: [
      {
        moTa: String,
        placeHolder: String,
      },
    ],
  },
  { timestamps: true },
);

export default mongoose.model('LoaiDon', LoaiDonSchema);
