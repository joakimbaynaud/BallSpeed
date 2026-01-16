# 🎾 BallSpeed

BallSpeed is a modern web application designed for tennis players to track, analyze, and share their ball speeds. Whether you're practicing your serve or working on your baseline game, BallSpeed provides the tools to monitor your progress and compete with friends.

## 🚀 Features

- **📊 Session Tracking**: Record ball speeds for various shot types (Serve, Forehand, Backhand, etc.) in structured sessions.
- **🤝 Social Connectivity**:
    - **Clubs**: Create or join tennis clubs to build a community.
    - **Friends**: Connect with other players and track each other's progress.
- **🏆 Leaderboards**: See how you stack up against other players globally or within your clubs.
- **⚡ Real-time Sharing**: Use WebSockets to broadcast your speeds to a "room" in real-time, perfect for live coaching or group practice.
- **🛡️ Admin Dashboard**: Comprehensive management tools for administrators to oversee users and clubs.
- **📈 Data Visualization**: Interactive charts powered by Recharts to visualize performance trends over time.

## 🛠️ Tech Stack

### Frontend
- **Framework**: [React](https://reactjs.org/) with [TypeScript](https://www.typescriptlang.org/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Styling**: Vanilla CSS with [Framer Motion](https://www.framer.com/motion/) for animations.
- **Icons**: [Lucide React](https://lucide.dev/)
- **Charts**: [Recharts](https://recharts.org/)
- **Routing**: [React Router](https://reactrouter.com/)

### Backend
- **Runtime**: [Node.js](https://nodejs.org/) with [TypeScript](https://www.typescriptlang.org/)
- **Framework**: [Express](https://expressjs.com/)
- **Database**: [SQLite](https://sqlite.org/) with [Prisma ORM](https://www.prisma.io/)
- **Real-time**: [WebSockets (ws)](https://github.com/websockets/ws)
- **Authentication**: JWT (JSON Web Tokens) and Bcrypt for password hashing.

## 📦 Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)
- npm

### Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd BallSpeed
   ```

2. **Setup Backend**:
   ```bash
   cd backend
   npm install
   # Create a .env file based on .env.example if available, or set DATABASE_URL
   npx prisma db push
   npm start
   ```

3. **Setup Frontend**:
   ```bash
   cd ../frontend
   npm install
   npm run dev
   ```

## 📂 Project Structure

- `/frontend`: React application (Vite).
- `/backend`: Express API and WebSocket server.
- `/backend/prisma`: Database schema and migrations.

## 📄 License

This project is licensed under the ISC License.