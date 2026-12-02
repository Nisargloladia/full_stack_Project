# ParkWise - Vehicle Parking Management System

MCA 1st-year mini project. A full-stack web app that replaces the manual parking register: slots, vehicles, entry/exit, automatic fee calculation, payments, history and reports.

**Stack:** React (Vite) + Bootstrap + Recharts | Node.js + Express | MongoDB + Mongoose | JWT login | REST API | Postman for testing

---

## 1. Project structure

```
parking-system/
├── backend/
│   ├── models/        User, Vehicle, ParkingSlot, ParkingRecord, Payment, Setting
│   ├── controllers/   business logic (entry, exit, fees, reports ...)
│   ├── routes/        REST endpoints
│   ├── middleware/    auth (JWT + roles), error handler
│   ├── utils/         fee/duration helpers
│   ├── seed.js        sample data
│   ├── server.js
│   └── .env           database + secrets (not committed to Git)
└── frontend/
    └── src/
        ├── components/  Layout (sidebar), StatusBadge, ConfirmModal, Loader, Notify (toasts)
        ├── pages/       12 pages (11 required + Users)
        ├── services/    api.js (axios + helpers)
        ├── App.jsx
        └── main.jsx
```

## 2. Prerequisites

- Node.js 18 or newer: https://nodejs.org
- MongoDB (choose ONE):
  - **Local:** install MongoDB Community Server and MongoDB Compass, then make sure the service is running (`mongodb://127.0.0.1:27017`).
  - **Cloud (free):** create a cluster on MongoDB Atlas, add a database user, allow your IP, copy the connection string and paste it as `MONGO_URI` in `backend/.env`.
- Git and Postman

## 3. Installation

```bash
# backend
cd backend
npm install
# check backend/.env (MONGO_URI, JWT_SECRET)
npm run seed        # loads sample data (clears existing data!)
npm run dev         # API on http://localhost:5000

# frontend (new terminal)
cd frontend
npm install
npm run dev         # app on http://localhost:5173
```

Use `npm start` instead of `npm run dev` if you don't want auto-reload.

**Demo logins** (created by the seed script)

| Role | Email | Password |
|---|---|---|
| Admin | admin@parking.com | admin123 |
| Parking staff | staff@parking.com | staff123 |

### `.env` (backend)

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/parking_db
JWT_SECRET=change_this_to_a_long_random_secret
JWT_EXPIRES=1d
CLIENT_URL=http://localhost:5173
```

Frontend `.env`: `VITE_API_URL=http://localhost:5000/api`

## 4. Roles

| Feature | Admin | Staff |
|---|---|---|
| Dashboard, view slots, register vehicles, entry, currently parked, exit, profile | Yes | Yes |
| Add / edit / delete slots, reserve/release slots | Yes | No |
| Delete vehicles | Yes | No |
| Payments, hourly rates, parking history, reports, users | Yes | No |

## 5. Business rules (how the code enforces them)

1. **One vehicle per slot:** entry uses an atomic `findOneAndUpdate({_id, status:'Available'})`, so two staff members cannot take the same slot.
2. **Slot status is automatic:** Available -> Occupied on entry, Occupied -> Available on exit.
3. **No duplicate active parking:** checked in code and by a MongoDB partial unique index on `vehicleNumber` where `status = 'Active'`.
4. **Exit cannot be before entry**, **payment cannot be negative**, **mobile must be a valid 10-digit Indian number** (starts with 6-9), vehicle number cannot be empty.
5. **Fee = billed hours x hourly rate.** Time is rounded **up** to the next full hour, minimum 1 hour (3h 10m = 4 hours). Example: Car, 3 hours -> 3 x 40 = ₹120. Rates are editable by the admin on the Payments page (stored in the `settings` collection).
6. A slot only accepts its own vehicle type (a Car cannot be put in a Bike slot).
7. Every entry/exit is saved as a `ParkingRecord`; every exit creates a `Payment`.

## 6. MongoDB collections

| Collection | Main fields |
|---|---|
| users | name, email, password (hashed), mobile, role (admin/staff), active |
| vehicles | vehicleNumber, vehicleType, ownerName, mobile |
| parkingslots | slotNumber, vehicleType, status, floor |
| parkingrecords | vehicle, vehicleNumber, ownerName, mobile, slot, slotNumber, entryTime, exitTime, durationMinutes, billedHours, amount, status (Active/Completed), payment |
| payments | record, vehicleNumber, amount, method (Cash/UPI/Card), paidAt, receivedBy |
| settings | key = "rates", rates { Bike, Car, Auto, Other } |

> The brief lists entry time, exit time and assigned slot under "vehicle". They are stored in `parkingrecords` instead, because one vehicle parks many times.

## 7. REST API

All routes except login need the header `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | /api/auth/login | public | Login, returns token |
| GET | /api/auth/me | any | Current user |
| PUT | /api/auth/profile | any | Update own profile / password |
| GET/POST | /api/users | admin | List / create users |
| GET/PUT/DELETE | /api/users/:id | admin | One user |
| GET | /api/slots?status=&vehicleType=&q= | any | List/filter slots |
| POST | /api/slots | admin | Add slot |
| GET | /api/slots/:id | any | One slot |
| PUT/DELETE | /api/slots/:id | admin | Update / delete slot |
| GET/POST | /api/vehicles | any | List (search `q`) / register |
| GET/PUT | /api/vehicles/:id | any | One vehicle / update |
| DELETE | /api/vehicles/:id | admin | Delete vehicle |
| POST | /api/records/entry (or POST /api/records) | any | Parking entry |
| GET | /api/records/active?q=&vehicleType= | any | Currently parked (with live fee) |
| GET | /api/records/active/lookup?vehicleNumber= | any | Find active vehicle for exit |
| POST | /api/records/:id/exit | any | Exit + payment |
| GET | /api/records?q=&vehicleType=&status=&date= | admin | Parking history |
| GET/PUT/DELETE | /api/records/:id | admin | One record |
| GET/POST | /api/payments | admin | List / create payment |
| GET/PUT/DELETE | /api/payments/:id | admin | One payment |
| GET | /api/dashboard | any | Dashboard numbers + 7-day revenue |
| GET | /api/reports?type=daily&month=2026-11 | admin | Daily report for a month |
| GET | /api/reports?type=monthly&year=2026 | admin | Monthly report for a year |
| GET / PUT | /api/settings/rates | any / admin | View / change hourly rates |

## 8. Postman testing

1. Create a Postman **Environment** with `baseUrl = http://localhost:5000/api` and `token` (empty).
2. **Login** - `POST {{baseUrl}}/auth/login`, Body -> raw -> JSON:
   ```json
   { "email": "admin@parking.com", "password": "admin123" }
   ```
   Copy `token` from the response into the `token` variable. (Tip: in the Tests tab add `pm.environment.set("token", pm.response.json().token);`)
3. For every other request: Authorization tab -> Type **Bearer Token** -> `{{token}}`.

**Add a slot** - `POST {{baseUrl}}/slots`
```json
{ "slotNumber": "C-09", "vehicleType": "Car", "floor": "First Floor", "status": "Available" }
```
**Register a vehicle** - `POST {{baseUrl}}/vehicles`
```json
{ "vehicleNumber": "GJ05KL7777", "vehicleType": "Car", "ownerName": "Anita Joshi", "mobile": "9876501234" }
```
**Parking entry** - first `GET {{baseUrl}}/slots?status=Available&vehicleType=Car` and copy a slot `_id`:
```json
{ "vehicleNumber": "GJ05KL7777", "vehicleType": "Car", "ownerName": "Anita Joshi", "mobile": "9876501234", "slotId": "<slot _id>" }
```
**Currently parked** - `GET {{baseUrl}}/records/active`
**Exit** - `POST {{baseUrl}}/records/<record _id>/exit`
```json
{ "paymentMethod": "UPI" }
```
(`amount` is optional; if omitted it is calculated automatically.)
**Update payment** - `PUT {{baseUrl}}/payments/<id>` with `{ "amount": 150, "method": "Cash" }`
**Change rates** - `PUT {{baseUrl}}/settings/rates` with `{ "Car": 50 }`

**Error cases worth testing** (each returns `400` with a message): empty vehicle number, mobile `12345`, parking the same vehicle twice, assigning an occupied slot, negative payment `{ "amount": -5 }`, a Car in a Bike slot.

## 9. Sample database data

`npm run seed` inserts: 2 users, 20 slots (6 Bike, 8 Car, 3 Auto, 3 Other; one Car slot Reserved), 6 vehicles, about 19 completed parking records with payments over the last 6 days, and 2 vehicles currently parked. Example documents:

```json
// parkingslots
{ "slotNumber": "C-01", "vehicleType": "Car", "status": "Occupied", "floor": "Ground Floor" }
// vehicles
{ "vehicleNumber": "GJ18AB1234", "vehicleType": "Car", "ownerName": "Ravi Patel", "mobile": "9876543210" }
// payments
{ "vehicleNumber": "GJ18AB1234", "amount": 120, "method": "Cash" }
```

## 10. GitHub setup

```bash
cd parking-system
git init
git add .
git commit -m "Initial commit: parking management system"
git branch -M main
# create an empty repo on github.com first, then:
git remote add origin https://github.com/<your-username>/parking-management-system.git
git push -u origin main
```
`.gitignore` already excludes `node_modules` and `.env`. Commit `.env.example` files so others know which variables to set. Suggested commits as you work: `feat: slot CRUD`, `feat: entry and exit`, `feat: reports`.

## 11. Troubleshooting

- **MongoDB connection failed** - start the MongoDB service, or fix `MONGO_URI` (for Atlas: allow your IP, URL-encode the password).
- **Network error / CORS in browser** - backend must run on port 5000, and `CLIENT_URL` must match the frontend URL.
- **"Invalid email or password"** - run `npm run seed` first.
- **Duplicate index error after changing models** - drop the database in Compass and re-run the seed.

## 12. Ideas to extend

Pagination, PDF receipts, vehicle reservations, monthly passes, email/SMS alerts, deployment (Render + Vercel + Atlas).
