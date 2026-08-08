# CarbonTrack Backend - Verification & Testing Guide

## Current Status: Day 1 Complete ✅

All code is written and compiled. Node.js and Docker are required to run the backend.

---

## Prerequisites Check

### 1. Node.js Installation

Check if Node.js is installed:
```bash
node --version
```

**Required**: Node.js 20 or higher

If not installed, download from: https://nodejs.org/

After installation, verify:
```bash
node --version  # Should show v20.x.x or higher
npm --version   # Should show 10.x.x or higher
```

### 2. MongoDB Installation (Optional for Local Development)

**Option A**: Install MongoDB locally
- Windows: https://www.mongodb.com/try/download/community
- Or use Docker (recommended)

**Option B**: Use MongoDB Atlas (cloud)
- Sign up at: https://www.mongodb.com/cloud/atlas
- Get connection string and update `.env`

**Option C**: Use Docker (easiest - included in docker-compose.yml)

### 3. Docker Desktop (Optional but Recommended)

Check if Docker is installed:
```bash
docker --version
```

If not installed or not running:
1. Download Docker Desktop: https://www.docker.com/products/docker-desktop
2. Install and start Docker Desktop
3. Wait for Docker to be fully running (whale icon in system tray)

Verify Docker is running:
```bash
docker ps
```

---

## Verification Steps

### Step 1: Install Dependencies (If Needed)

Dependencies are already installed, but if you need to reinstall:

```bash
cd server
npm install
```

**Expected Output**:
```
added 150 packages in 5s
```

---

### Step 2: Verify TypeScript Compilation

```bash
cd server
npm run build
```

**Expected Output**:
```
(No errors - silent success)
```

Check that `dist/` folder contains compiled files:
```bash
ls dist/
```

**Expected Files**:
- `server.js`
- `app.js`
- `config/database.js`
- `config/env.js`

---

### Step 3: Start MongoDB (Choose One Method)

#### Method A: Using Docker Compose (Easiest)
```bash
cd server
docker-compose up mongodb -d
```

Wait 5 seconds for MongoDB to initialize.

#### Method B: Local MongoDB
Ensure MongoDB service is running:
```bash
# Windows (PowerShell as Administrator)
net start MongoDB

# Or check if it's already running
mongosh --eval "db.version()"
```

#### Method C: MongoDB Atlas
Update `.env` with your Atlas connection string:
```
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/carbontrack
```

---

### Step 4: Start the Backend API

#### Method A: Development Mode (Recommended)
```bash
cd server
npm run dev
```

**Expected Output**:
```
MongoDB connected successfully
CarbonTrack API running on port 5000
```

#### Method B: Production Mode
```bash
cd server
npm start
```

#### Method C: Docker (Full Stack)
```bash
cd server
docker-compose up --build
```

**Expected Output**:
```
carbontrack-mongodb-1  | waiting for connections on port 27017
carbontrack-api-1      | MongoDB connected successfully
carbontrack-api-1      | CarbonTrack API running on port 5000
```

---

### Step 5: Test the Health Endpoint

**Test 1: Health Check**

Open a new terminal and run:
```bash
curl http://localhost:5000/api/health
```

**Expected Response**:
```json
{
  "success": true,
  "message": "CarbonTrack API is running"
}
```

**Alternative (PowerShell)**:
```powershell
Invoke-WebRequest -Uri http://localhost:5000/api/health | Select-Object -Expand Content
```

**Alternative (Browser)**:
Open: http://localhost:5000/api/health

---

**Test 2: 404 Handler**

```bash
curl http://localhost:5000/api/unknown
```

**Expected Response** (404):
```json
{
  "success": false,
  "message": "Route not found"
}
```

---

### Step 6: Run Automated Tests

```bash
cd server
node test-server.mjs
```

**Expected Output**:
```
🔧 Starting MongoDB Memory Server...
✅ MongoDB in-memory running at: mongodb://127.0.0.1:27017/

🚀 Starting CarbonTrack API server...
MongoDB connected successfully
CarbonTrack API running on port 5000

🧪 Testing GET /api/health ...
   Status: 200
   Response: {
     "success": true,
     "message": "CarbonTrack API is running"
   }

✅ HEALTH CHECK PASSED ✅

🧪 Testing 404 handler (GET /api/unknown) ...
   Status: 404
   Response: {
     "success": false,
     "message": "Route not found"
   }
✅ 404 HANDLER PASSED ✅

🛑 Test complete. Server and MongoDB stopped.
```

---

## Troubleshooting

### Issue: "npm: command not found" or "node: command not found"

**Solution**: Node.js is not installed or not in PATH.

1. Install Node.js from https://nodejs.org/
2. Restart your terminal
3. Verify: `node --version`

---

### Issue: "MongoDB connection failed: MongooseServerSelectionError"

**Possible Causes**:
1. MongoDB is not running
2. Wrong connection string
3. Firewall blocking port 27017

**Solutions**:

**Check if MongoDB is running**:
```bash
# Windows
net start | findstr MongoDB

# Or try connecting directly
mongosh
```

**Start MongoDB**:
```bash
# Windows (as Administrator)
net start MongoDB

# Docker
docker-compose up mongodb -d

# Check MongoDB logs
docker-compose logs mongodb
```

**Verify connection string in `.env`**:
```
# For local MongoDB
MONGO_URI=mongodb://localhost:27017/carbontrack

# For Docker MongoDB (if running backend outside Docker)
MONGO_URI=mongodb://localhost:27017/carbontrack

# For MongoDB Atlas
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/carbontrack
```

---

### Issue: "Error: listen EADDRINUSE: address already in use :::5000"

**Solution**: Port 5000 is already in use.

**Option A**: Kill the process using port 5000:
```powershell
# Find the process
netstat -ano | findstr :5000

# Kill it (replace PID with actual process ID)
taskkill /PID <PID> /F
```

**Option B**: Change the port in `.env`:
```
PORT=5001
```

---

### Issue: Docker Compose fails to start

**Check Docker Desktop is running**:
- Look for Docker whale icon in system tray
- Should show "Docker Desktop is running"

**View detailed logs**:
```bash
docker-compose logs -f
```

**Rebuild containers**:
```bash
docker-compose down
docker-compose up --build
```

**Remove all containers and volumes** (nuclear option):
```bash
docker-compose down -v
docker-compose up --build
```

---

### Issue: TypeScript compilation errors

**Solution**: Dependencies might be corrupted.

```bash
# Remove node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Try building again
npm run build
```

---

## Day 1 Success Criteria Checklist

Run through this checklist to verify Day 1 is complete:

- [ ] Node.js 20+ installed and working (`node --version`)
- [ ] Dependencies installed (`ls node_modules`)
- [ ] TypeScript compiles without errors (`npm run build`)
- [ ] MongoDB is running (local, Docker, or Atlas)
- [ ] Environment variables configured (`.env` exists)
- [ ] Backend starts successfully (`npm run dev`)
- [ ] Health endpoint returns 200 (`curl http://localhost:5000/api/health`)
- [ ] Health response shows `{"success": true, "message": "CarbonTrack API is running"}`
- [ ] 404 handler works (`curl http://localhost:5000/api/unknown` returns 404)
- [ ] No TypeScript errors (`getDiagnostics` shows 0 errors)
- [ ] Docker Compose works (optional: `docker-compose up`)
- [ ] Automated tests pass (optional: `node test-server.mjs`)

---

## Quick Start Commands (Summary)

### Fastest Way to Test (Using Docker):
```bash
cd server
docker-compose up --build
# Wait 10 seconds
curl http://localhost:5000/api/health
```

### Development Mode (Using Local MongoDB):
```bash
cd server
npm run dev
# In another terminal:
curl http://localhost:5000/api/health
```

### Run All Tests:
```bash
cd server
node test-server.mjs
```

---

## Next Steps (Day 2)

Once Day 1 verification is complete, you can proceed with:

1. **User Authentication**
   - Register endpoint (`POST /api/auth/register`)
   - Login endpoint (`POST /api/auth/login`)
   - JWT token generation

2. **User Model**
   - Create `src/models/User.ts`
   - Mongoose schema with email, password, name

3. **Authentication Middleware**
   - Create `src/middleware/auth.ts`
   - JWT verification middleware

4. **Receipt Model**
   - Create `src/models/Receipt.ts`
   - Fields: merchant, amount, category, date, image

5. **Receipt Upload API**
   - POST endpoint for receipt upload
   - Image storage configuration

---

## Contact

If you encounter issues not covered in this guide:

1. Check the main `README.md` for architecture details
2. Review error logs carefully
3. Ensure all prerequisites are properly installed
4. Verify environment variables in `.env`

**Backend Developer**: Amit Chauhan

---

**Status**: Day 1 Core Backend Foundation Complete ✅
**Ready For**: Day 2 Development
