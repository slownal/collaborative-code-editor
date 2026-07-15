# Collaborative Code Editor

A real-time collaborative code editor built with React, Node.js, Express, ShareDB, and Monaco Editor. 

## How to Run the Project

You can run this project in two different ways depending on your needs. Since the public code execution API (Piston) is restricted, it's highly recommended to run the project using Docker to ensure you have a local code runner available.

### Option 1: Run Everything via Docker Compose (Recommended)

This is the easiest method. It will automatically build and start the PostgreSQL database, the Piston code execution engine, the Node.js backend server, and the React frontend.

1. Open a terminal at the root of the project (`code collaborative editor`).
2. Run the following command:
   ```bash
   docker-compose up --build
   ```
3. Wait for the containers to start. You can then access the app at:
   - **Frontend:** http://localhost:3000
   - **Backend API:** http://localhost:3001

---

### Option 2: Run Client and Server Locally (For Development)

If you are actively developing and want hot-reloading for the frontend and backend, you should run the database and code runner in Docker, and start your Node.js apps manually.

**1. Start the Database and Code Runner (Piston)**
Open a terminal at the root of the project and run:
```bash
docker-compose up postgres piston -d
```

**2. Start the Backend Server**
Open a new terminal, navigate to the `server` folder, install dependencies, and run it:
```bash
cd server
npm install
npx ts-node src/index.ts
```
*(The server will start on port 3001)*

**3. Start the Frontend Client**
Open another new terminal, navigate to the `client` folder, install dependencies, and start the Vite dev server:
```bash
cd client
npm install
npm run dev
```
*(The client will be available at http://localhost:5173)*

---

### Note on Code Execution
If you do not run the local Piston container (`docker-compose up piston`), the "Run Code" button will attempt to use the public Piston API which is currently whitelist-only. **You must have the local Piston container running for code execution to work.**
