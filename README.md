# FoodRush: Food Ordering with Live Order Status

MERN capstone (project #6). Customers order from restaurants and watch the status update live. Owners get new orders instantly and move them through the flow. Admin can hide or remove restaurants.

## Setup
Needs Node 18+ and MongoDB running locally (or an Atlas URI).

```bash
# backend
cd backend && cp .env.example .env     
npm install
npm run seed                            
npm run dev                             

# frontend (new terminal)
cd frontend && cp .env.example .env
npm install && npm run dev              
```

Seeding creates 6 restaurants. Demo logins (password `password123`): `admin@foodrush.dev`, `customer@foodrush.dev`, owners `owner@foodrush.dev` and `owner2@` to `owner6@foodrush.dev`. The starting ratings on seeded restaurants are sample data; real ratings come from customers after delivery.

## Environment variables (backend/.env)
| Name | Purpose |
|---|---|
| PORT | API port (5000) |
| MONGO_URI | MongoDB connection string |
| JWT_ACCESS_SECRET / JWT_REFRESH_SECRET | Signing secrets, use long random strings |
| ACCESS_EXPIRES / REFRESH_EXPIRES | Token lifetimes (1h / 7d) |
| CLIENT_URL | Frontend origin allowed by CORS and Socket.IO |

Frontend: `VITE_API_URL`, `VITE_SOCKET_URL`.

## Postman
Import `postman/FoodRush.postman_collection.json`. The run order is written in the collection description; login requests save the tokens automatically.

## Roles
customer, owner, admin. Admin cannot self-register (use the seed script or create one in the DB).

## API
| Method | Route | Access | What it does |
|---|---|---|---|
| POST | /api/auth/register | public | Sign up as customer or owner |
| POST | /api/auth/login | public | Returns access + refresh token |
| POST | /api/auth/refresh | public | New access token from refresh token |
| POST | /api/auth/logout | logged in | Invalidates refresh token |
| GET | /api/auth/me | logged in | Current user |
| GET | /api/restaurants?q=&cuisine=&veg=1&rating=1&fast=1&budget=1&page= | public | Search, filters, pagination |
| GET | /api/restaurants/cuisines | public | Cuisine list for the home page |
| GET | /api/restaurants/:id | public | Restaurant with available menu |
| POST | /api/restaurants | owner | Create own restaurant (one per owner) |
| GET | /api/restaurants/me | owner | Own restaurant + full menu |
| POST / PUT / DELETE | /api/restaurants/me/menu(/:itemId) | owner | Menu CRUD |
| GET | /api/restaurants/admin/all | admin | All restaurants |
| PATCH | /api/restaurants/:id/active | admin | Hide or show |
| DELETE | /api/restaurants/:id | admin | Remove restaurant + menu |
| POST | /api/orders | customer | Place order (total computed on server) |
| GET | /api/orders/mine | customer | Order history |
| GET | /api/orders/restaurant | owner | Incoming orders |
| PATCH | /api/orders/:id/status | owner | Next status only |
| PATCH | /api/orders/:id/rating | customer | Rate a delivered order (1-5), updates restaurant average |
| GET | /api/orders/analytics | owner | Aggregation: sales per day, top dishes |

## Socket.IO
- JWT is verified in the handshake (`auth.token`).
- `restaurant:join` (owner): joins `restaurant:<id>`, receives `order:new`.
- `order:join` (customer or owning restaurant): joins `order:<id>`, receives `order:status`. Server checks ownership before joining.
- Status is saved to MongoDB first, then broadcast.

## Data model (ER)
```
User (name, email, password[bcrypt], role, refreshToken)
  1 ── 1  Restaurant (owner → User, name, cuisine, address, isActive)   unique index on owner
Restaurant 1 ── * MenuItem (restaurant → Restaurant, price, category, isAvailable)
User 1 ── * Order (customer → User)      index (customer, createdAt)
Restaurant 1 ── * Order (restaurant → Restaurant)   index (restaurant, createdAt)
Order.items[]: menuItem ref + name/price snapshot + qty
```
Status flow: placed → preparing → out_for_delivery → delivered.
