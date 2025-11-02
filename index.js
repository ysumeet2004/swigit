const express = require('express');
const path = require('path');
const jwt = require('jsonwebtoken'); // For reading the token
const dotenv = require('dotenv'); // For loading .env variables
const connectionHandler = require('./connection');
const app = express();
const projectRouter = require('./routes/project');
const userRouter = require('./routes/user');
const cookieParser = require('cookie-parser');
const User = require('./models/user'); // Need User model for middleware
const verifyToken = require('./middlewares/auth');

const PORT = 8000;

// --- Step 4 ---
// Load environment variables from .env file
dotenv.config();

app.set('view engine', 'ejs');
app.set('views', path.resolve('./views'));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser()); // Make sure this is above the middleware

// --- Step 5 (The "Magic" Middleware) ---
// This middleware runs on EVERY request.
// It checks for a 'token' cookie, verifies it, and attaches
// the user's data to 'res.locals.user' so EJS files can access it.
app.use(async (req, res, next) => {
    console.log(`\n--- [${req.method}] Request for ${req.url} ---`); // DEBUG
    const token = req.cookies.token;
    res.locals.user = null; // Default to no user

    // DEBUG: Check if JWT_SECRET is loaded
    if (!process.env.JWT_SECRET) {
        console.error("🔴 FATAL: JWT_SECRET is not loaded. Check your .env file.");
    }

    if (token) {
        console.log("✅ Token found in cookie."); // DEBUG
        try {
            // Verify the token using the secret from .env
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            
            res.locals.user = decoded; // Pass user data to all EJS files
            console.log("✅ Token verified. User set:", res.locals.user.email); // DEBUG

        } catch (err) {
            // Invalid token (expired, etc.)
            console.error("🔴 Token verification FAILED:", err.message); // DEBUG
            res.clearCookie('token');
        }
    } else {
        console.log("... No token found in cookie."); // DEBUG
    }
    next(); // Move on to the next route
});


app.listen(PORT, () => { console.log(`[✅] server success`) });
connectionHandler();

// --- UPDATED 'HOME' ROUTE ---
// This is now your main router.
app.get('/',verifyToken ,(req, res) => {
    // res.locals.user comes from your "magic" middleware
    console.log("... Checking user for / route:", res.locals.user ? res.locals.user.email : "null"); // DEBUG
    if (res.locals.user) {
        // If user is logged in, show the new dashboard
        console.log("... Rendering dashboard"); // DEBUG
        res.render('dashboard', { user: res.locals.user }); // Pass user just in case
    } else {
        // If user is logged out, show the public home page
        console.log("... Rendering home"); // DEBUG
        res.render('home');
    }
});

// --- REMOVED REDUNDANT LOGOUT ---
// Logout logic is now correctly handled in routes/user.js

// --- Routes ---
// Note: We removed verifyToken from here.
// The 'verifyToken' middleware should be inside routes/project.js
// on a per-route basis (e.g., on 'create', 'apply', 'show')
// but NOT on 'find' or 'home'.
app.use('/project', projectRouter);
app.use('/user', userRouter);

