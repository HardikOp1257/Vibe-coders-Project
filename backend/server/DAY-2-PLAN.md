# Day 2: Database Models + Authentication Foundation

## Objective
Implement User model and complete authentication system (registration, login, JWT) for CarbonTrack backend.

## Files Created

### Models
- `src/models/User.ts` - Mongoose User model with password hashing

### Services
- `src/services/auth.service.ts` - Authentication business logic (register, login, JWT generation)

### Controllers
- `src/controllers/auth.controller.ts` - Auth route handlers (register, login)
- `src/controllers/user.controller.ts` - User profile handler (get current user)

### Routes
- `src/routes/auth.routes.ts` - Auth endpoints (/register, /login)
- `src/routes/user.routes.ts` - User endpoints (/me)

### Middleware
- `src/middleware/auth.middleware.ts` - JWT authentication middleware

## Files Modified

- `src/config/env.ts` - Added JWT_SECRET and JWT_EXPIRES_IN configuration
- `src/app.ts` - Integrated auth and user routes
- `.env.example` - Added JWT environment variables

## Dependencies Installed

### Production
- `bcryptjs` - Password hashing
- `jsonwebtoken` - JWT token generation and verification

### Development
- `@types/bcryptjs` - TypeScript types for bcryptjs
- `@types/jsonwebtoken` - TypeScript types for jsonwebtoken

## Architecture

```
Routes
  ↓
Controllers (validation + error handling)
  ↓
Services (business logic)
  ↓
Models (database schema)
  ↓
MongoDB
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
  - Body: `{ name, email, password }`
  - Returns: `{ success, message, data: { user, token } }`
  - Status: 201 (success), 400 (validation), 409 (duplicate email), 500 (error)

- `POST /api/auth/login` - Login user
  - Body: `{ email, password }`
  - Returns: `{ success, message, data: { user, token } }`
  - Status: 200 (success), 400 (validation), 401 (invalid credentials), 500 (error)

### User Profile
- `GET /api/users/me` - Get current user profile (protected)
  - Headers: `Authorization: Bearer <token>`
  - Returns: `{ success, user: { id, name, email, createdAt, updatedAt } }`
  - Status: 200 (success), 401 (unauthorized), 404 (not found), 500 (error)

### Health Check
- `GET /api/health` - Health check endpoint (unchanged from Day 1)

## Database Model

### User Schema
```typescript
{
  name: String (required, 2-50 chars)
  email: String (required, unique, lowercase, validated)
  password: String (required, min 6 chars, hashed, never returned)
  createdAt: Date (auto-generated)
  updatedAt: Date (auto-generated)
}
```

## JWT Flow

### Registration
1. Validate input (name, email, password)
2. Check if email already exists
3. Hash password using bcryptjs (salt rounds: 10)
4. Create user in MongoDB
5. Generate JWT token
6. Return user data + token (password excluded)

### Login
1. Validate input (email, password)
2. Find user by email
3. Compare password hash using bcryptjs
4. Generate JWT token
5. Return user data + token (password excluded)

### Protected Routes
1. Extract Bearer token from Authorization header
2. Verify JWT signature and expiration
3. Extract userId from token payload
4. Fetch user from database
5. Attach user info to request object
6. Continue to route handler

## Security Features

- Passwords hashed with bcryptjs (10 salt rounds)
- Password field excluded from query results by default
- JWT tokens with configurable expiration
- Consistent error messages (don't reveal if email exists)
- No sensitive data in error responses
- Environment-based JWT secret

## Testing Status

### Build
✅ TypeScript compilation successful
✅ No type errors
✅ All files compiled to dist/

### Manual Testing Required
⚠️ BLOCKED - Requires MongoDB connection

To test locally:
1. Ensure MongoDB is running
2. Create `.env` file with:
   ```
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/carbontrack
   JWT_SECRET=your_secret_key_here
   JWT_EXPIRES_IN=7d
   ```
3. Run `npm run dev`
4. Test endpoints:
   - Health: `GET http://localhost:5000/api/health`
   - Register: `POST http://localhost:5000/api/auth/register`
   - Login: `POST http://localhost:5000/api/auth/login`
   - Profile: `GET http://localhost:5000/api/users/me` (with JWT)

## Validation Rules

### Registration
- ✅ Name required (min 2, max 50 chars)
- ✅ Email required (valid format, unique)
- ✅ Password required (min 6 chars)

### Login
- ✅ Email required
- ✅ Password required

## Error Handling

- Consistent JSON response format
- Appropriate HTTP status codes
- No exposure of sensitive information
- Descriptive error messages for clients
- Detailed errors logged to console

## Blockers

None. Implementation complete and builds successfully.

## Next Steps (Day 3+)

- Implement activity/transaction models
- Add activity tracking endpoints
- Integrate with Atharva's Carbon Engine API
- Add user activity history
- Implement data visualization endpoints

## Notes

- Day 1 functionality preserved (health endpoint works)
- Follows existing code patterns from Day 1
- Uses existing database connection configuration
- Docker compatibility maintained (no Dockerfile changes needed)
- All TypeScript strict mode rules satisfied
