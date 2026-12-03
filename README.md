# 🌷 Kindora — Good Things Find Their Way

Kindora is a full-stack community-sharing platform that connects people who have useful items to donate with individuals who need them. It promotes kindness, sustainability, resource sharing and community engagement.

## ✨ Features

- Secure user registration and login
- JWT-based authentication
- Personal user profiles
- Create, edit and delete donation listings
- Search and category-based filtering
- Donation request management
- Approve, reject and cancel requests
- Real-time data retrieval from MongoDB
- Personal donation dashboard
- Community Impact Dashboard
- Responsive pastel-themed user interface

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcryptjs |
| API | RESTful APIs |
| Version Control | Git, GitHub |

## 🔄 How It Works

1. Users register or log in.
2. Donors publish items they wish to share.
3. Recipients explore available listings.
4. Recipients send donation requests.
5. Donors approve or reject requests.
6. Approved listings are marked as claimed.
7. Community statistics reflect listing and request activity.

## 📂 Project Structure

- `src/` — React frontend
- `public/` — Static assets
- `server/` — Express backend
- `server/config/` — Database configuration
- `server/models/` — MongoDB schemas
- `server/routes/` — Authentication routes
- `server/middleware/` — Authentication middleware

## 🔐 Security

- Password hashing using bcryptjs
- JWT-based authentication
- Protected API endpoints
- Ownership-based authorization
- Environment variable protection
- Atomic updates to prevent duplicate active requests

## 🚀 Local Installation

Install frontend dependencies:

```bash
npm install
npm run dev
```

Install backend dependencies in a separate terminal:

```bash
cd server
npm install
node server.js
```

Configure the backend environment variables with a MongoDB connection string, JWT secret and server port before starting the server.

## 🌱 Social Impact

Kindora aims to reduce unnecessary waste, encourage responsible consumption and make useful resources more accessible through community-driven sharing.

## 🔮 Future Enhancements

- AI-powered donation recommendations
- Location-based item discovery
- Image uploads
- In-app messaging
- Email notifications
- Donation handover confirmation
- Community trust and reputation system

## 👩‍💻 Developer

Apurva Raju Yadlapalli

B.Tech — Computer Science and Business Systems

VIT-AP University

GitHub: https://github.com/apurva24-yy

---

Made with kindness. ♡