
import handler from '../serverless.js';

// Let Express/Multer read the raw request stream.
export const config = {
  api: {
    bodyParser: false
  }
};

export default handler;
