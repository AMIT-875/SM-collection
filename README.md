# SM Collections Production Guide

SM Collections is a MERN ecommerce app for clothes, shoes, and jewelry.

## Stack

- Frontend: React Vite, Tailwind CSS
- Backend: Node.js, Express.js
- Database: MongoDB Atlas with Mongoose
- Images: Cloudinary
- Payments: COD and Razorpay

## Local Setup

```bash
npm run install-all
cp .env.example .env
npm run seed
npm run dev
```

Frontend: `http://localhost:5173`
Backend: `http://localhost:5000/api`

## Environment Variables

Use `.env.example` as the source of truth. Required for production:

- `MONGO_URI`: MongoDB Atlas connection string
- `JWT_SECRET`: long random secret, minimum 32 characters
- `CLIENT_URL`: production frontend URL
- `SERVER_URL`: production backend URL
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`
- `WHATSAPP_NUMBER`
- `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`
- `GST_NUMBER`, `BUSINESS_NAME`, `BUSINESS_ADDRESS`
- `VITE_API_URL`, `VITE_GA_ID`, `VITE_META_PIXEL_ID`

Never commit `.env`.

## MongoDB Atlas

1. Create an Atlas cluster.
2. Add your server IP or deployment provider IP to Network Access.
3. Create a database user.
4. Put the Atlas URI in `MONGO_URI`.
5. Run `npm run seed` once if you need sample admin/products.

## Cloudinary

1. Create a Cloudinary account.
2. Copy cloud name, API key, and API secret into `.env`.
3. Product, banner, and homepage card images upload to Cloudinary secure URLs.

## Razorpay

1. Add test keys locally.
2. Use Razorpay test card/UPI details.
3. Switch to live keys only after KYC and domain verification.
4. Payments are verified server-side with Razorpay signature verification.

## Deployment

### Vercel Frontend

```bash
cd client
npm run build
```

Set `VITE_API_URL=https://your-api-domain.com/api`.

### Render / Railway Backend

```bash
cd server
npm install
npm start
```

Set all backend env variables in the provider dashboard.

### Hostinger VPS

1. Install Node.js LTS and PM2.
2. Clone repo and run `npm run install-all`.
3. Build client with `cd client && npm run build`.
4. Run backend with `pm2 start server/server.js --name smcollection-api`.
5. Use Nginx reverse proxy with SSL from Certbot.

## Backup

- Enable Atlas automated backups.
- Export orders/customers weekly from MongoDB.
- Keep Cloudinary account backups enabled for media.

## Admin Security Checklist

- Change default admin password after first login.
- Use a strong `JWT_SECRET`.
- Restrict MongoDB Atlas network access.
- Keep Razorpay and Cloudinary keys private.
- Use HTTPS on both frontend and backend domains.

## Production Features

- Wishlist
- Dynamic homepage banners/cards
- Cloudinary image upload
- COD and Razorpay
- Stock-safe order creation
- Invoice PDF download
- Coupon application
- Shipping/tracking fields
- Return/refund management
- Email notification service
- SEO meta tags, policy pages, robots, sitemap
