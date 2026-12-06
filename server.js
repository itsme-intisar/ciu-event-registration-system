const path = require("path");

// Load environment variables
require("dotenv").config({
    path: path.join(__dirname, ".env")
});

const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const csrf = require("csurf");

// Routes
const authRoutes = require("./backend/routes/auth");
const eventRoutes = require("./backend/routes/events");

// Middleware
const localsMiddleware = require("./middleware/locals");

const app = express();


// ==========================================
// ENVIRONMENT VALIDATION
// ==========================================

if (!process.env.MONGODB_URI || !process.env.SESSION_SECRET) {
    console.error("Missing required environment variables.");
    process.exit(1);
}


// ==========================================
// BASIC SECURITY CONFIGURATION
// ==========================================

app.disable("x-powered-by");


// ==========================================
// FRONTEND CONFIGURATION
// ==========================================

app.set(
    "views",
    path.join(__dirname, "frontend", "views")
);

app.set("view engine", "ejs");

app.use(
    express.static(
        path.join(__dirname, "frontend", "public")
    )
);


// ==========================================
// BODY PARSER
// ==========================================

app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: "10kb" }));


// ==========================================
// SESSION CONFIGURATION
// ==========================================

// Enable this only when deployed behind an HTTPS proxy.
// Configure according to your hosting provider.
if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

app.use(
    session({

        name: "event.sid",

        secret: process.env.SESSION_SECRET,

        resave: false,

        saveUninitialized: false,

        store: MongoStore.create({
            mongoUrl: process.env.MONGODB_URI,
            collectionName: "sessions"
        }),

        cookie: {
            httpOnly: true,
            sameSite: "lax",

            secure: process.env.NODE_ENV === "production",

            maxAge: 1000 * 60 * 60 * 24
        }

    })
);


// ==========================================
// CSRF PROTECTION
// ==========================================

app.use(csrf());


// ==========================================
// GLOBAL LOCALS MIDDLEWARE
// ==========================================

app.use(localsMiddleware);


// ==========================================
// ROUTES
// ==========================================

app.use("/", authRoutes);

app.use("/events", eventRoutes);


// ==========================================
// HOME PAGE
// ==========================================

app.get("/", (req, res) => {
    res.redirect("/events");
});


// ==========================================
// 404 ERROR HANDLER
// ==========================================

app.use((req, res) => {

    res.status(404).render("error", {

        title: "Page Not Found",

        message: "The requested page was not found."

    });

});


// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((err, req, res, next) => {

    console.error(err);

    if (err.code === "EBADCSRFTOKEN") {

        return res.status(403).render("error", {

            title: "Security Error",

            message: "Invalid security token. Please refresh the page and try again."

        });

    }

    res.status(500).render("error", {

        title: "Server Error",

        message: "Something went wrong. Please try again."

    });

});


// ==========================================
// DATABASE CONNECTION & SERVER START
// ==========================================

mongoose.connect(process.env.MONGODB_URI)

    .then(() => {

        console.log("MongoDB Connected Successfully!");

        const PORT = process.env.PORT || 3000;

        app.listen(PORT, () => {

            console.log(`Server running on port ${PORT}`);

        });

    })

    .catch((error) => {

        console.error(
            "MongoDB Connection Failed:",
            error.message
        );

        process.exit(1);

    });