# API Configuration Guide - Where Base URL is Set Up

## Overview
The API base URL (`http://localhost:9009`) is **not** hardcoded in your frontend code. Instead, it's configured through **proxy settings** in the webpack development server and during production build.

---

## Development Environment (npm run dev)

### How it Works:
When you run `npm run dev`, two servers start:
- **Frontend Dev Server**: `http://localhost:3003` (webpack-dev-server on port 3003)
- **Backend Server**: `http://localhost:9009` (Express server on port 9009)

### Proxy Configuration
**File**: `webpack.config.js` (lines 59-66)

```javascript
devServer: {
  ...
  proxy: [
    {
      context: ['/api'],           // Intercepts all requests starting with /api
      target: 'http://localhost:9009',  // Routes them to backend
      changeOrigin: true,
      secure: false,
    },
  ],
},
```

### Why You Don't See the Base URL in Frontend Code:

In `frontend/components/AuthForm.js` (line 23):
```javascript
const response = await axios.post('/api/auth/login', { username, password })
```

**What happens:**
1. Frontend makes request to `/api/auth/login`
2. Webpack dev server intercepts it (because of proxy config)
3. Dev server routes it to `http://localhost:9009/api/auth/login`
4. Browser never shows the full URL because webpack handles it invisibly

---

## Production Environment (npm run build)

**File**: `webpack.config.js` (lines 68-78)

```javascript
if (!IS_DEV) {
  config.module.rules.push({
    test: /\.m?js$/,
    exclude: /node_modules/,
    use: {
      loader: STRING_REPLACE_LOADER,
      options: {
        search: SERVER_URL,           // /http:\/\/localhost:9009/g
        replace: '',                  // Replace with empty string
      },
    },
  })
}
```

**What this does:**
- Removes any hardcoded `http://localhost:9009` URLs from your code
- In production, the backend serves both frontend and API from the same origin (same host/port)
- No base URL needed because requests go to the same server

---

## Backend Configuration

**File**: `backend/server.js`

```javascript
const PORT = process.env.PORT || 9009

server.use('/api/auth', authTokenRouter)
server.use('/api/cereals', cerealsRouter)

server.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../dist/index.html'))
})

server.listen(PORT, () => {
  console.log(`listening on ${PORT}`)
})
```

**Key points:**
- Backend listens on port 9009
- API routes are under `/api/auth` and `/api/cereals`
- Backend also serves the frontend build from `/dist` folder
- This allows the backend to serve both frontend HTML and API endpoints

---

## Full URLs Reference

| Environment | Frontend | Backend | API Endpoint Example |
|---|---|---|---|
| **Development** | `http://localhost:3003` | `http://localhost:9009` | POST `/api/auth/login` → proxied to `http://localhost:9009/api/auth/login` |
| **Production** | Same as backend | `http://localhost:9009` (or deployed URL) | POST `/api/auth/login` → same origin |

---

## How to Change the Base URL

### For Development:
Edit `webpack.config.js` line 61:
```javascript
target: 'http://localhost:3000',  // Change from 9009 to your backend port
```

### For Backend Port:
Edit `backend/server.js` or set environment variable:
```bash
PORT=5000 npm run start
```

### For Production:
If deploying to a different domain, the backend should be served from the same domain/port as the frontend (no proxy needed).

---

## Summary

✅ **Frontend makes requests to**: `/api/auth/login`, `/api/cereals`, etc.  
✅ **In development**: Webpack proxy routes them to `http://localhost:9009`  
✅ **In production**: Backend serves both frontend and API from same origin  
✅ **No hardcoded base URL** = easier deployment and configuration
