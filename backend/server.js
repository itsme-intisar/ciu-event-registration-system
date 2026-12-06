const express = require("express");
const mongoose = require("mongoose");

const app = express();

app.use(express.json());

// Connect to MongoDB
mongoose.connect("mongodb://127.0.0.1:27017/ciu_events")
    .then(() => {
        console.log("MongoDB Connected Successfully!");
    })
    .catch((error) => {
        console.log("MongoDB Error:", error.message);
    });

// Home route
app.get("/", (req, res) => {
    res.send("CIU Event Registration System Backend is Running!");
});

// Start server
app.listen(3000, () => {
    console.log("Server running on port 3000");
});