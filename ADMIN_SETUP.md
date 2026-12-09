# Medas Medical — MongoDB Atlas + GridFS Admin Panel

The existing public website design is retained. Admin panel: `/admin`.

## Included
- MongoDB Atlas stores products and the one-time administrator account.
- Existing products from `data/products.json` are imported on first start if the Products collection is empty.
- Product Management supports product name, SKU, PKR price, stock, descriptions, multiple images and multiple videos.
- Uploaded image/video files are stored in MongoDB Atlas using GridFS. Cloudinary is not used.
- Storefront media is served through `/api/media/:id`.
- Product videos are eligible for the Home page Watch Our Products carousel.
- Admin login uses JWT and protected product/upload/inquiry/export/report routes.
- There is intentionally no password-change or password-reset feature.

## MongoDB Atlas setup
1. Sign in at https://www.mongodb.com/atlas and select your cluster.
2. Create a database user and allow your current IP in Network Access.
3. Select Connect → Drivers → Node.js and copy the connection string.
4. Use database name `medas_medical` in the URI path. URL-encode reserved characters in the password.

## Environment file
Create `.env` in the project root (same folder as `package.json` and `server.ts`):

```env
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@YOUR-CLUSTER.mongodb.net/medas_medical?retryWrites=true&w=majority
DB_NAME=medas_medical
ADMIN_USERNAME=your-fixed-admin-username
ADMIN_PASSWORD=your-strong-admin-password
JWT_SECRET=your-random-secret-at-least-32-characters
PORT=3000
NODE_ENV=development
```

Never share or commit `.env`. The first successful server start hashes and saves the admin credentials in MongoDB. Later `.env` changes do not overwrite the saved account. There is no password-change/reset screen; keep credentials safe.

## Install and run
```bash
npm install
npm run dev
```
Open `http://localhost:3000`, admin `http://localhost:3000/admin`, health check `http://localhost:3000/api/health`.

The first successful database connection imports `data/products.json` if the Products collection is empty. Keep the JSON file until you verify the migration.

## Product media
Sign in at `/admin`, open Product Management, add/edit a product, select multiple image and video files, then save. Images up to 15 MB each and videos up to 100 MB each are accepted. GridFS stores files in chunks, avoiding MongoDB's 16 MB document limit. Atlas storage and transfer limits depend on your plan.

## Render deployment
Build: `npm install && npm run build`
Start: `npm start`
Set the same environment variables in Render (do not upload `.env`) and set `NODE_ENV=production`. Ensure Render can connect to Atlas. Test health, admin login, product uploads and playback after deploy.

Customer inquiries remain in the existing JSON data file in this version. Keep regular MongoDB backups.
