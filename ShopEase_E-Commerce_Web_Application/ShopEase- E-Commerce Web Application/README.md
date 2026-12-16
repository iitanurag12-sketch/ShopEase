# ShopEase- E-Commerce Web Application

ShopEase is a full-stack shopping demo built with HTML, CSS, JavaScript, Node.js, Express.js and MongoDB.

## Features
- Responsive storefront with product search and category filters
- MongoDB product catalogue (sample products seed automatically on first run)
- User registration/login with bcrypt password hashing
- JWT authentication
- Shopping cart stored in browser local storage
- Checkout with delivery address, stock validation and order creation
- Signed-in user's order history

## Technology
- Frontend: HTML5, CSS3, JavaScript
- Backend: Node.js, Express.js
- Database: MongoDB Atlas / MongoDB
- ODM: Mongoose
- Authentication: bcryptjs and JSON Web Token

## Setup (Windows + VS Code)

1. Install Node.js LTS.
2. Extract the ZIP and open the `ShopEase- E-Commerce Web Application` folder in VS Code.
3. Create a free MongoDB Atlas cluster at https://www.mongodb.com/atlas/database (or use a local MongoDB server).
4. In Atlas, create a database user, allow your current IP in Network Access, and copy the Node.js connection string.
5. Copy `.env.example` to a new file named `.env`.
6. Replace the `MONGODB_URI` value with your actual connection string. Replace `<username>`, `<password>` and `<cluster-url>`; URL-encode special characters in the password. Set a long random `JWT_SECRET`.

Example:
```env
PORT=5000
MONGODB_URI=mongodb+srv://myuser:mypassword@cluster0.xxxxx.mongodb.net/shopease?retryWrites=true&w=majority
JWT_SECRET=use_a_long_random_secret_here
```

7. Open VS Code terminal in this folder and run:
```bash
npm install
npm start
```
If PowerShell blocks npm, use `npm.cmd install` and `npm.cmd start`.
8. Open http://localhost:5000. Keep the terminal running.

The first successful connection automatically inserts six sample products if the products collection is empty. The old MySQL database is not needed; old browser cart contents may be cleared if they contain product IDs from the MySQL version.

## API
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | API/database status |
| GET | `/api/products` | List products; optional `search` and `category` |
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Login |
| POST | `/api/orders` | Place an order (JWT required) |
| GET | `/api/orders` | Current user's order history (JWT required) |

## MongoDB collections
- `users`: name, email, password_hash, created_at
- `products`: name, description, price, image_url, category, stock
- `orders`: user_id, total_amount, delivery_address, status, items, created_at

## GitHub
Do not upload `.env` or `node_modules`. `.gitignore` excludes them. Commit `.env.example`, source code and README.

```bash
git init
git add .
git commit -m "ShopEase- E-Commerce Web Application"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

## Notes
- This demo does not process real payments.
- MongoDB Atlas credentials must remain private.
- Order checkout uses a MongoDB transaction; use an Atlas replica-set cluster (Atlas clusters support transactions).
