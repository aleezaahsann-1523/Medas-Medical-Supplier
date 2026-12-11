import handler from '../serverless';

// Let Express/Multer read the raw request stream for multipart file uploads.
export const config = { api: { bodyParser: false } };
export default handler;
