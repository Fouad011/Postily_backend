import multer from 'multer';
export declare const PRIVATE_UPLOADS_DIR: string;
export declare const privateReceiptUpload: multer.Multer;
export declare const privateCvPdfUpload: multer.Multer;
export declare function processAndSavePrivateFile(file: Express.Multer.File, subdir: string): Promise<{
    name: string;
    url: string;
    storagePath: string;
    mimeType: string;
    size: number;
}>;
export declare function resolvePrivateStoragePath(subdir: string, filename: string): string | null;
