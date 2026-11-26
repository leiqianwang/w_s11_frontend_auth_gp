# Cereals.js - useEffect Logic Issues & Fixes

## 🔴 Problems Found

### Problem 1: Infinite Loop Risk
```javascript
// WRONG - navigate in dependency array
useEffect(() => {
  fetchCereals()
}, [navigate])  // ❌ navigate reference changes → useEffect runs again
```

**What happens:**
1. Component mounts → useEffect runs → fetchCereals() called
2. `logout()` calls `navigate('/')` 
3. Navigate function reference changes
4. Dependency array detects change → useEffect runs AGAIN
5. Infinite loop! 🔄

### Problem 2: Missing logout in Dependency Array
```javascript
useEffect(() => {
  const fetchCereals = async () => {
    if (error?.response?.status === 401) {
      logout()  // ❌ logout is used but not in dependency array
    }
  }
}, [navigate])  // logout is missing!
```

This violates React's ESLint rule: "React Hook useEffect has a missing dependency"

### Problem 3: Calling localStorage.getItem() Inside JSX
```javascript
// INEFFICIENT - calls localStorage every time component renders
Authorization: `Bearer ${localStorage.getItem('token')}`
```

---

## ✅ The Fix

```javascript
useEffect(() => {
  const fetchCereals = async () => {
    // 1. Get token ONCE at the start
    const token = localStorage.getItem('token')
    
    // 2. If no token, go back to login
    if (!token) {
      navigate('/')
      return
    }

    try {
      const response = await axios.get('/api/cereals', {
        headers: {
          Authorization: `Bearer ${token}`  // Use the saved token
        }
      })
      setCereals(response.data)
    } catch (error) {
      if (error?.response?.status === 401) {
        logout()
      } else {
        console.error('Error fetching cereals:', error)
      }
    }
  }
  fetchCereals()
}, [])  // ✅ EMPTY dependency array - runs ONCE on mount
```

---

## 🔄 Execution Flow (Now Correct)

```
Component mounts
  ↓
useEffect runs (empty dependency array = run once)
  ↓
fetchCereals() is called
  ↓
Get token from localStorage
  ↓
If no token → navigate to login and return
  ↓
Fetch cereals from API with token
  ↓
If 401 → logout() (removes token & redirects)
  ↓
If other error → log to console
  ↓
SUCCESS → display cereals
  ↓
Component unmounts or user manually logs out
  ↓
useEffect never runs again (dependency = [])
```

---

## Why Empty Dependency Array is Correct

| Dependency Array | Runs When | Use Case |
|---|---|---|
| `[]` | Only on component mount | Fetch data once, like this |
| `[navigate]` | On mount + when navigate changes | ❌ Causes infinite loop |
| `[userId]` | On mount + when userId changes | Fetch new user data |
| No array | Every render | ❌ Very expensive |

**For this component:** We want to fetch cereals **once** when the page loads, not repeatedly.

---

## 🧪 Before vs After Behavior

### BEFORE (Buggy):
```
1. User logs in
2. Navigates to /cereals
3. Component mounts
4. useEffect runs → fetchCereals()
5. API returns 200 OK → cereals display ✓
6. User clicks Logout button
7. logout() calls navigate('/')
8. navigate reference changes
9. useEffect dependency detects change
10. useEffect runs AGAIN → fetchCereals()
11. No token in localStorage (we removed it)
12. 401 error → logout() again
13. Potential infinite loop! 🔄
```

### AFTER (Fixed):
```
1. User logs in
2. Navigates to /cereals
3. Component mounts
4. useEffect runs (once) → fetchCereals()
5. API returns 200 OK → cereals display ✓
6. User clicks Logout button
7. logout() calls navigate('/')
8. useEffect doesn't run (dependency = [])
9. User redirects to login
10. No infinite loop! ✅
```

---

## 📋 Checklist: Proper useEffect Pattern

```javascript
useEffect(() => {
  ✅ Fetch data
  ✅ Set state
  ✅ No infinite loops
}, [])  // ✅ Empty if fetching on mount only
```

**Rules:**
- ✅ Use empty `[]` when fetching on component mount
- ✅ Fetch token ONCE outside the loop
- ✅ Check if token exists before API call
- ✅ Handle 401 errors (token expired)
- ✅ Log other errors to console
- ✅ All dependencies must be in dependency array OR not used

---

## 🚀 Test the Fix

```bash
1. npm run dev
2. Login
3. Navigate to Cereals
4. Cereals should load
5. Click Logout
6. Should redirect to login (no infinite loop)
7. Check browser console - no warnings about missing dependencies
```

If everything works, you're good to go! 🎉
