import multer from "multer";
import { extname } from "node:path";

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
    },
    fileFilter: (req, file, callback) => {
        if (extname(file.originalname).toLowerCase() !== ".csv") {
            return callback(new Error("Apenas arquivos CSV são permitidos."));
        }
        callback(null, true);
    },
});

export const uploadCSV = upload.single("file");
