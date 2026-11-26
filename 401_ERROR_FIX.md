# 401 Unauthorized Error - Root Cause & Fix

## 🔍 What Was Happening

Your network request showed:
```
GET http://localhost:3003/api/cereals
Status: 401 Unauthorized
Authorization header: "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

The frontend was sending the token correctly, but the backend couldn't read it properly.

---

## ❌ The Bug in tokenMiddleware.js

**Original code (WRONG):**
```javascript
const token = req.headers.authorization
jwt.verify(token, thisShouldBeSecret, (err, decoded) => {
  // token = "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  // ↑ This includes the "Bearer " prefix!
  // jwt.verify() expects just the token, not the prefix
})
```

**What was happening:**
```
Frontend sends:  Authorization: "Bearer token123"
Backend receives: "Bearer token123"
jwt.verify tries to decode: "Bearer token123"
JWT library says: "Invalid token format" → 401 error
```

---

## ✅ The Fix

**New code (CORRECT):**
```javascript
const authHeader = req.headers.authorization
if (!authHeader) return next({ status: 401, message: 'Token Required!' })

const token = authHeader.split(' ')[1]  // Extract just the token part
if (!token) return next({ status: 401, message: 'Token Required!' })

jwt.verify(token, thisShouldBeSecret, (err, decoded) => {
  // token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  // ↑ This is just the token, without the "Bearer " prefix
  // jwt.verify() can now decode it properly
})
```

**What happens now:**
```
Frontend sends:  Authorization: "Bearer token123"
Backend receives: "Bearer token123"
Backend splits by space: ["Bearer", "token123"]
Backend takes [1]: "token123"
jwt.verify decodes: "token123" ✅
Request succeeds → 200 OK
```

---

## 🔄 How Authorization Headers Work

### Standard Format:
```
Authorization: <scheme> <credentials>
```

### Examples:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
                ↑      ↑
                |      └─ Token (what jwt.verify needs)
                └─ Scheme (Bearer, Basic, etc.)

Authorization: Basic dXNlcm5hbWU6cGFzc3dvcmQ=
                ↑     ↑
                |     └─ Base64 encoded credentials
                └─ Scheme
```

---

## 📡 Request Flow (Before and After)

### BEFORE (401 Error):
```
Frontend: axios.get('/api/cereals', {
  headers: {
    Authorization: `Bearer ${token}`  // "Bearer abc123def"
  }
})
  ↓
Backend middleware receives:
  req.headers.authorization = "Bearer abc123def"
  ↓
OLD CODE: 
  const token = "Bearer abc123def"  // Wrong! includes "Bearer "
  jwt.verify("Bearer abc123def", secret) → ERROR ❌
  ↓
Response: 401 Unauthorized
```

### AFTER (Works!):
```
Frontend: axios.get('/api/cereals', {
  headers: {
    Authorization: `Bearer ${token}`  // "Bearer abc123def"
  }
})
  ↓
Backend middleware receives:
  req.headers.authorization = "Bearer abc123def"
  ↓
NEW CODE:
  const token = "Bearer abc123def".split(' ')[1] = "abc123def"
  jwt.verify("abc123def", secret) → SUCCESS ✅
  ↓
Response: 200 OK + cereals data
```

---

## 🧪 Testing the Fix

### Step 1: Restart your backend
```bash
npm run backend
# or
node backend/server.js
```

### Step 2: Login in browser
```
1. Go to http://localhost:3003
2. Enter username and password
3. Click Login
4. Token is saved to localStorage
```

### Step 3: Check Network tab
```
1. Open DevTools → Network tab
2. Click on cereals request
3. Should see: Status 200 ✅ (not 401)
4. Response tab should show cereal data
```

### Step 4: Verify cereals display
```
Cereals page should now show:
- Rice Krispies
- Cheerios
- Corn Flakes
- etc.
```

---

## 🔐 Security Note

Your secret key is hardcoded:
```javascript
const thisShouldBeSecret = 'shh'
```

**For production**, this should be:
```javascript
const SECRET = process.env.JWT_SECRET || 'shh'
```

And stored in a `.env` file (never committed to git).

---

## 📝 Summary of Changes

| File | Change | Reason |
|---|---|---|
| `tokenMiddleware.js` | Extract token from Authorization header | JWT needs just the token, not "Bearer " prefix |
| Frontend | No changes needed | Cereals.js already sends token correctly |
| Backend routes | No changes needed | Routes already protected properly |

---

## 🎯 Key Takeaway

The **Authorization header format** is `"Bearer <token>"`, but only the `<token>` part needs to be verified with JWT. Always split the header and extract just the token part!
