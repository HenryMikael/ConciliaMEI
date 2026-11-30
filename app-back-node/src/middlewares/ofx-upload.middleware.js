import multer from "multer";
import { extname } from "node:path";

const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 5 * 1024 * 1024, // 5 MB
        files: 1,
    },

    fileFilter: (req, file, callback) => {
        const extension = extname(file.originalname).toLowerCase();

        if (extension !== ".ofx") {
            return callback(new Error("Apenas arquivos OFX são permitidos."));
        }

        callback(null, true);
    },
});

export const uploadOFX = upload.single("file");
