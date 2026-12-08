import multer from 'multer';
export declare const UPLOADS_DIR: string;
export declare const uploadMiddleware: multer.Multer;
export declare const csvUploadMiddleware: multer.Multer;
export interface ProcessedFile {
    name: string;
    url: string;
    mimeType: string;
    size: number;
}
export declare function processAndSaveUpload(file: Express.Multer.File): Promise<ProcessedFile>;
