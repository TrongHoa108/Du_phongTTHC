import fs from "fs";
import path from "path";
import PizZip from "pizzip";
import Docxtemplater from "docxtemplater";
import ImageModule from "docxtemplater-image-module-free";
import GeneratedFile from "./GeneratedFile.model.js";
import axios from "axios";
import cloudinary from "../../config/cloudinary.js";
import { promisify } from "util";
import { execFile } from "child_process";

const execFileAsync = promisify(execFile);

class ConvertFileAndSubmitController {

    previewFile = async (req, res, next) => {
        let tempFilePath = null;

        try {
            const { url, ...fields } = req.body;

            if (!url) {
                return res.status(400).json({
                    message: "Missing template URL",
                });
            }

            // Download template DOCX
            const response = await axios.get(url, {
                responseType: "arraybuffer",
            });

            const zip = new PizZip(Buffer.from(response.data));

            const imageModule = new ImageModule({
                centered: false,
                getImage(tagValue) {
                    return fs.readFileSync(tagValue);
                },
                getSize() {
                    return [120, 80];
                },
            });

            const doc = new Docxtemplater(zip, {
                paragraphLoop: true,
                linebreaks: true,
                modules: [imageModule],
            });

            // Nếu có upload ảnh ANH_THE
            if (req.file) {
                tempFilePath = req.file.path;
                fields.ANH_THE = req.file.path;
            }

            // Render dữ liệu
            doc.render(fields);

            // Sinh file DOCX
            const buffer = doc.getZip().generate({
                type: "nodebuffer",
                compression: "DEFLATE",
            });

            // Xóa file upload tạm
            if (tempFilePath) {
                await fs.promises.unlink(tempFilePath).catch(() => { });
            }

            res.setHeader(
                "Content-Type",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            );

            res.setHeader(
                "Content-Disposition",
                'inline; filename="output.docx"'
            );

            res.send(buffer);
        } catch (err) {
            // Nếu lỗi vẫn xóa file tạm
            if (tempFilePath) {
                await fs.promises.unlink(tempFilePath).catch(() => { });
            }

            console.error(err);

            if (!res.headersSent) {
                res.status(500).json({
                    message: err.message,
                });
            }
        }
    };

    generateFile = async (req, res) => {
        let tempImage = null;

        try {
            const { url, ...fields } = req.body;

            const response = await axios.get(url, {
                responseType: "arraybuffer",
            });

            const zip = new PizZip(Buffer.from(response.data));

            const imageModule = new ImageModule({
                centered: false,
                getImage(tagValue) {
                    return fs.readFileSync(tagValue);
                },
                getSize() {
                    return [120, 80];
                },
            });

            const doc = new Docxtemplater(zip, {
                paragraphLoop: true,
                linebreaks: true,
                modules: [imageModule],
            });

            if (req.file) {
                tempImage = req.file.path;
                fields.ANH_THE = req.file.path;
            }

            doc.render(fields);

            const docxBuffer = doc.getZip().generate({
                type: "nodebuffer",
                compression: "DEFLATE",
            });

            const tempDir = path.join(process.cwd(), "temp");
            await fs.promises.mkdir(tempDir, { recursive: true });

            const id = Date.now();

            const docxPath = path.join(tempDir, `${id}.docx`);
            const pdfPath = path.join(tempDir, `${id}.pdf`);

            await fs.promises.writeFile(docxPath, docxBuffer);

            await execFileAsync("soffice", [
                "--headless",
                "--convert-to",
                "pdf",
                "--outdir",
                tempDir,
                docxPath,
            ]);

            // Lưu vào Cloudinary
            const uploadResult = await cloudinary.uploader.upload(pdfPath, {
                resource_type: "image",
                folder: "generated-files",
                public_id: `generated-${id}`
            });

            // Lưu vào DB
            const newFile = await GeneratedFile.create({
                tenDon: fields.tenDon || "Đơn yêu cầu",
                tenNguoiGui: fields.HO_TEN || "Người gửi không tên",
                duongDanFile: uploadResult.secure_url,
                trangThai: "cho_duyet"
            });

            // Xoá file tạm
            await Promise.allSettled([
                fs.promises.unlink(docxPath),
                fs.promises.unlink(pdfPath),
                tempImage ? fs.promises.unlink(tempImage) : Promise.resolve(),
            ]);

            res.status(200).json({
                success: true,
                message: "Tạo và lưu file thành công",
                data: newFile
            });
        } catch (err) {
            console.error(err);

            if (!res.headersSent) {
                res.status(500).json({
                    message: err.message,
                });
            }
        }
    };

    getAll = async (req, res, next) => {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 10;

            const skip = (page - 1) * limit;

            const [data, total] = await Promise.all([
                GeneratedFile.find()
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(limit),
                GeneratedFile.countDocuments()
            ]);

            res.json({
                success: true,
                data,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit)
                }
            });
        } catch (error) {
            next(error);
        }
    }

    viewPdf = async (req, res) => {
        try {
            const { url } = req.query;

            if (!url) {
                return res.status(400).json({
                    message: "Missing url",
                });
            }

            let fetchUrl = url;
            
            // Nếu là link Cloudinary, tạo signed URL để bypass chặn tải PDF
            if (url.includes("res.cloudinary.com")) {
                const parts = url.split("/upload/");
                if (parts.length === 2) {
                    const resource_type = parts[0].split("/").pop();
                    const afterUpload = parts[1].split("/");
                    
                    if (afterUpload[0].startsWith("v")) {
                        afterUpload.shift();
                    }
                    
                    const publicIdWithExt = afterUpload.join("/");
                    const format = publicIdWithExt.split(".").pop();
                    const publicId = resource_type === "raw" 
                        ? publicIdWithExt 
                        : publicIdWithExt.replace(/\.[^/.]+$/, "");

                    fetchUrl = cloudinary.utils.private_download_url(publicId, format, {
                        resource_type: resource_type,
                        type: "upload"
                    });
                }
            }

            const response = await axios.get(fetchUrl, {
                responseType: "arraybuffer",
            });

            const buffer = Buffer.from(response.data);

            res.setHeader("Content-Type", "application/pdf");
            res.setHeader("Content-Disposition", "inline; filename=document.pdf");
            res.send(buffer);
        } catch (err) {
            console.error(err);

            res.status(500).json({
                message: err.message,
            });
        }
    };
}

export default new ConvertFileAndSubmitController();
