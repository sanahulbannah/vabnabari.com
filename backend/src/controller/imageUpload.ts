import multer from "multer";
import cloudinary from "../lib/cloudinary.ts";
import type { Request, Response } from "express";
import type { UploadApiResponse } from "cloudinary";





const storage = multer.memoryStorage();
export const upload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB max
    },
    fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith("image/")) {
            return cb(new Error("Only image files are allowed"));
        }
        cb(null, true);
    },
});

const uploadToCloudinary = (fileBuffer: Buffer): Promise<UploadApiResponse> => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { folder: "vabnabari" },
            (error, result) => {
                if (error) {
                    reject(error);
                } else if (result) {
                    resolve(result);
                } else {
                    reject(new Error("Cloudinary returned no upload result"));
                }
            },
        );

        stream.end(fileBuffer);
    });

};



export async function uploadImage(req: Request, res: Response) {
    try {
        const file = req.file;
        if (!file?.buffer) {
            return res.status(400).json({
                success: false,
                message: 'Image file is required',
            });
        }

        const result = await uploadToCloudinary(file.buffer);

        if (!result?.secure_url) {
            return res.status(502).json({
                success: false,
                message: 'Failed to upload image to Cloudinary',
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Upload successful',
            url: result.secure_url,
            public_id: result.public_id,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return res.status(500).json({
            success: false,
            message: 'Upload failed',
            error: message,
        });
    }
}


export async function DeleteImage(req: Request, res: Response) {
    try {
        const { public_id } = req.body
        if (!public_id) {
            return res.status(400).json({ message: 'public_id is required' });
        }
        const result = await cloudinary.uploader.destroy(public_id);

        if (result.result !== 'ok') {
            return res.status(400).json({ message: 'Image not found or already deleted', result });
        }
        res.status(200).json({ message: 'Image deleted successfully', result });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        res.status(500).json({ message: 'Delete failed', error: message });
    }
}
