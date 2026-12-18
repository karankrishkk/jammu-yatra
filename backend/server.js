
const dns = require("node:dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const mongoose = require("mongoose");
const Booking = require("./models/Booking");
const PushSubscription = require("./models/PushSubscription");
const webPush = require("./config/push")
const bcrypt = require("bcryptjs");
const Admin = require("./models/Admin");
const jwt = require("jsonwebtoken");

const app = express();

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    throw new Error("MONGO_URI and JWT_SECRET are required in .env");
}

const PORT = process.env.PORT || 5000;

const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:5174",
    "https://jammu-yatra.vercel.app"
];

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: {
        success: false,
        message: "Too many login attempts. Please try again after 15 minutes."
    }
});

const bookingLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    message: {
        success: false,
        message: "Too many booking attempts. Please try again later."
    }
});

app.use(cors({
    origin: allowedOrigins
}));

app.use(helmet());

app.use(express.json({ limit: "10kb" }));

function protectAdmin(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Access denied! Please login first."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin access only!"
            });
        }

        req.user = decoded;

        next();

    } catch {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
}

app.get("/", (req, res) => {
    res.send("Welcome to Jammu Yatra Backend!");
});

app.get("/api/packages", (req, res) => {
    res.json({
        success: true,
        message: "Tour packages fetched successfully!",
        packages: [
            "Patnitop",
            "Shiv Khori",
            "Mansar Lake"
        ]
    });
});

app.get("/api/notifications/public-key", (req, res) => {
    return res.status(200).json({
        success: true,
        publicKey: process.env.VAPID_PUBLIC_KEY
    });
});

app.post("/api/admin/login", loginLimiter, async (req, res) => {
    try {
        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid login data!"
            });
        }

        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password ||
            email.length > 254 ||
            password.length > 128
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required!"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const admin = await Admin.findOne({
            email: normalizedEmail
        });

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: "Invalid email and password!"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            admin.passwordHash
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email and password!"
            });
        }

        const token = jwt.sign(
            {
                id: admin._id,
                role: "admin"
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h"
            }
        );

        return res.status(200).json({
            success: true,
            message: "Admin login successful!",
            token
        });

    } catch (error) {
        console.error("Admin login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Login failed!"
        });
    }
});

app.post("/api/notifications/subscribe", protectAdmin, async (req, res) => {
    try {
        const subscription = req.body;

        if (
            !subscription ||
            typeof subscription.endpoint !== "string" ||
            !subscription.keys ||
            typeof subscription.keys.p256dh !== "string" ||
            typeof subscription.keys.auth !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid push subscription!"
            });
        }

        await PushSubscription.findOneAndUpdate(
            { endpoint: subscription.endpoint },
            {
                endpoint: subscription.endpoint,
                keys: {
                    p256dh: subscription.keys.p256dh,
                    auth: subscription.keys.auth
                }
            },
            { upsert: true, new: true, runValidators: true }
        );

        return res.status(201).json({
            success: true,
            message: "Notifications enabled successfully!"
        });

    } catch (error) {
        console.error("Save push subscription error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not enable notifications!"
        });
    }
});

app.delete("/api/notifications/subscribe", protectAdmin, async (req, res) => {

    try {
        const { endpoint } = req.body;

        if (typeof endpoint !== "string" || !endpoint.trim()) {
            return res.status(400).json({
                success: false,
                message: "Invalid subscription endpoint!"
            });
        }

        await PushSubscription.findOneAndDelete({
            endpoint: endpoint
        });

        return res.status(200).json({
            success: true,
            message: "Notifications disabled successfully!"
        });

    } catch (error) {
        console.error("Delete push subscription error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not disable notifications!"
        });
    }

});

app.post("/api/bookings", bookingLimiter, async (req, res) => {
    if (
        !req.body ||
        typeof req.body !== "object" ||
        Array.isArray(req.body)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid booking data!"
        });
    }

    try {
        const bookingData = {
            customerName: req.body.customerName,
            mobile: req.body.mobile,
            package: req.body.package,
            vehicle: req.body.vehicle,
            passengers: req.body.passengers,
            tripDays: req.body.tripDays,
            travelDate: req.body.travelDate,
            pickup: req.body.pickup,
            estimatedBudget: req.body.estimatedBudget
        };

    const booking = await Booking.create(bookingData);
        
    try {
        const subscriptions = await PushSubscription.find();

        const notificationPayload = JSON.stringify({
            title: "Trikuta Travels - New Booking!",
            body: "A new customer booking has been received. Open your admin dashboard to view details.",
            url: "/admin/dashboard"
        });

        const results = await Promise.allSettled(
            subscriptions.map((subscription) =>
                webPush.sendNotification(
                    subscription,
                    notificationPayload
                )
            )
        );

        results.forEach((result, index) => {
            if (result.status === "fulfilled") {
                console.log(`Push notification sent to device ${index + 1}`);
            } else {
                console.error(
                    `Push notification failed for device ${index + 1}:`,
                    result.reason.statusCode,
                    result.reason.message
                );
            }
        });

    } catch (error) {
        console.error("Push notification error:", error.message);
    }

        return res.status(201).json({
            success: true,
            message: "Booking saved successfully!",
            booking
        });

    } catch (error) {
        if (
            error.name === "ValidationError" ||
            error.name === "StrictModeError" ||
            error.name === "CastError"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking details!",
                error: error.message
            });
        }

        console.error("Booking creation error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Booking could not be saved!"
        });
    }
});

app.get("/api/bookings", protectAdmin, async (req, res) => {
    try {
        const bookings = await Booking.find().sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            message: "Bookings fetched successfully!",
            totalBookings: bookings.length,
            bookings
        });

    } catch (error) {
        console.error("Fetch bookings error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not fetch bookings!"
        });
    }
});

app.patch("/api/bookings/:id/status", protectAdmin, async (req, res) => {
    try {
        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking data!"
            });
        }

        const { status } = req.body;

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID!"
            });
        }

        const allowedStatuses = ["Pending", "Confirmed", "Cancelled"];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking status!"
            });
        }

        const booking = await Booking.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        );

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found!"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Booking status updated successfully!",
            booking
        });

    } catch (error) {
        console.error("Update booking status error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not update booking status!"
        });
    }
});

app.delete("/api/bookings/:id", protectAdmin, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID!"
            });
        }

        const booking = await Booking.findByIdAndDelete(req.params.id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found!"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Booking deleted successfully!",
            booking
        });

    } catch (error) {
        console.error("Delete booking error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Could not delete booking!"
        });
    }
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON request body!"
        });
    }

    if (error.status === 413) {
        return res.status(413).json({
            success: false,
            message: "Request body is too large!"
        });
    }

    console.error("Server error:", error.message);

    return res.status(500).json({
        success: false,
        message: "Internal server error!"
    });
});

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB connected successfully!");

        app.listen(PORT, () => {
            console.log(`Jammu Yatra server is running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error("MongoDB connection failed:", error.message);
        process.exitCode = 1;
    });
