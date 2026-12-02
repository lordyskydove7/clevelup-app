# 🚀 ClevelUp

**Social + Shop + Wallet — All in One App**

ClevelUp is a complete social media, marketplace, and wallet app for Nigeria, built for Port Harcourt.

It combines Facebook + WhatsApp + Jumia + Opay inside one app.

**Live App:** https://clevelup-app.netlify.app
**Backend:** https://clevelup-backend.onrender.com  
**Made in:** Nigeria 🇳🇬

---

## ✨ What ClevelUp Does

### 👤 Auth
- Create account with Name, Phone, Email, Password
- Login, Forgot Password, Change Password
- Banned users are blocked automatically

### 📰 Feed
- Post what's on your mind
- Like posts
- See all users posts in real-time

### 🛒 Shop
- Browse products, Search, Filter by category
- List your own product for sale
- Add to Cart
- Pay with Wallet (server verified)

### 💰 Wallet
- Balance is verified by server — no fake balance
- **Add Money** with Paystack
- **Send Money** to another user (Min ₦10, Max ₦500,000)
- **Pay Bills** (Airtime, Data, Cable, Meter)
- **Withdraw** — Fee ₦50, Min ₦500, Admin approves within 24h
- Transaction History

### 💬 Messenger
- 1-on-1 Chat
- Typing indicator — "is typing..."
- Read receipts — ✓ / ✓✓
- Unread message badge
- Push notifications via backend

### 🔴 Live / Calls
- Go Live (Video)
- Voice Call + Video Call (Real WebRTC)
- Group Live — many people can watch one broadcaster
- Live comments

### 📢 Channels / Groups / Pages
- Create Channel, Join Channel, Live Channels
- Create Group, Chat inside Group
- Create Page, Follow Page, Top Pages

### 👤 Profile
- Profile Picture + Cover Picture (max 800KB)
- Bio, Phone, Location, Work, School, Relation, Birthday, Gender
- Posts count, Friends count, Balance

### 👑 Admin Dashboard
Only Admins can see this.
- View all Users, Ban / Unban
- View Orders, Change Status: PENDING → CONFIRMED → SHIPPED → DELIVERED
- Approve Withdrawals / Reject + Auto Refund
- View Bills + Notifications
- Stats: Total Users, Orders, Bills, Topups

### 📜 Policy
- In-app Policy Modal — user must accept before using app
- Staff will NEVER ask for password / PIN / OTP

---

## 🛠️ Tech Stack

| Part | Technology |
| --- | --- |
| Frontend | Single `index.html` — HTML + CSS + JavaScript |
| Database (Realtime) | Firebase Realtime Database |
| Auth | Firebase Authentication |
| Backend | Node.js + Express on Render |
| Payments | Paystack (Inline + Verify API) |
| Calls / Live | WebRTC + Firebase Signaling |
| Hosting (Frontend) | GitHub Pages / Netlify / Vercel |

---

## 📁 Project Structure
