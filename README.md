# 🌳 Family Heritage Tree

A modern web application for creating, managing, and preserving your family heritage. Users can securely build their family tree, store member information, and visualize family relationships in an interactive interface.

---

## ✨ Features

- 🔐 Secure User Authentication
- 👨‍👩‍👧‍👦 Personal Family Tree for Each User
- ➕ Add, Edit and Delete Family Members
- 🌳 Interactive Heritage Tree Visualization
- 🔍 Search Family Members
- 📱 Responsive Design
- ⚡ Fast React Frontend
- 🗄️ PostgreSQL Database
- 🔒 User-specific Data Isolation
- 🎨 Modern UI with Tailwind CSS

---

## 🛠 Tech Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- TanStack Query (React Query)
- Wouter

### Backend
- Node.js
- Express.js
- TypeScript

### Database
- PostgreSQL
- Drizzle ORM

### Authentication
- Session-based Authentication

---

## 📁 Project Structure

```
heritage_tree1/
│
├── client/                 # React frontend
│   ├── src/
│   └── ...
│
├── server/                 # Express backend
│
├── shared/                 # Shared schemas and routes
│
├── attached_assets/        # Images and assets
│
├── script/                 # Build scripts
│
├── .env                    # Environment variables (Not committed)
├── .env.example            # Example environment file
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 🚀 Installation

### 1. Clone the repository

```bash
git clone https://github.com/aayushpndy/Family_heritage.git
```

### 2. Navigate to the project

```bash
cd Family_heritage
```

### 3. Install dependencies

```bash
npm install
```

### 4. Create your environment file

Copy

```text
.env.example
```

to

```text
.env
```

Fill in your database URL and other required environment variables.

### 5. Run database migrations

```bash
npm run db:push
```

### 6. Start the development server

```bash
npm run dev
```

The application should now be running locally.

---

## 📦 Build for Production

```bash
npm run build
```

---

## 🔑 Environment Variables

Create a `.env` file in the project root.

Example:

```env
DATABASE_URL=your_database_url
SESSION_SECRET=your_session_secret
```

Never commit your `.env` file.

---



## 🔒 Security

- User authentication
- Session management
- Protected API routes
- User-specific database queries
- Secure environment variables

---

## 🤝 Contributing

Contributions are welcome!

1. Fork the repository
2. Create a feature branch

```bash
git checkout -b feature-name
```

3. Commit your changes

```bash
git commit -m "Add feature"
```

4. Push the branch

```bash
git push origin feature-name
```

5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License.

---

## 👨‍💻 Developer

**Aayush Pandey**

GitHub: https://github.com/aayushpndy


Email: *aayushpandey606@gmail.com

---

⭐ If you found this project useful, consider giving it a star on GitHub!
