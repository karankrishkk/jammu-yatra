
const mongoose = require("mongoose");

const vehicleCapacity = {
    "innova": 7,
    "innova-crysta": 7,
    "dzire": 4,
    "amaze": 4,
    "winger": 12
};

function isValidDate(dateString) {
    if (typeof dateString !== "string") {
        return false;
    }

    const [year, month, day] = dateString.split("-").map(Number);

    const date = new Date(Date.UTC(year, month - 1, day));

    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
}

function isFutureOrToday(dateString) {
    const today = new Date();

    const todayString =
        `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    return dateString >= todayString;
}

// Tour package prices
const packagePrices = {
    "patnitop": 2500,
    "shiv-khori": 2000,
    "mansar-lake": 1800
};

// Vehicle prices
const vehiclePrices = {
    "innova": 3500,
    "innova-crysta": 4500,
    "dzire": 2200,
    "amaze": 2000,
    "winger": 5000
};

// Additional charges
const EXTRA_PASSENGER_CHARGE = 300;
const EXTRA_DAY_CHARGE = 1500;

const bookingSchema = new mongoose.Schema({

    customerName: {
        type: String,
        required: [true, "Customer name is required!"],
        trim: true,
        minLength: [2, "Name must be at least 2 characters!"]
    },

    mobile: {
        type: String,
        required: [true, "Mobile number is required!"],
        trim: true,
        match: [/^[6-9]\d{9}$/, "Please enter a valid 10-digit mobile number"]
    },

    package: {
        type: String,
        required: [true, "Tour package is required!"],
        trim: true,
        enum: {
            values: ["patnitop", "shiv-khori", "mansar-lake"],
            message: "Invalid tour package selected!"
        }
    },

    vehicle: {
        type: String,
        required: [true, "Vehicle selection is required!"],
        trim: true,
        enum: {
            values: [
                "innova",
                "innova-crysta",
                "dzire",
                "amaze",
                "winger"
            ],
            message: "Invalid vehicle selected!"
        }
    },

    passengers: {
        type: Number,
        required: [true, "Number of passengers is required!"],
        min: [1, "At least 1 passenger is required!"],
        max: [12, "Maximum 12 passengers are allowed!"],
        validate: [
            {
                validator: Number.isInteger,
                message: "Passengers must be a whole number!"
            },
            {
                validator: function (passengers) {
                    const capacity = vehicleCapacity[this.vehicle];
                    return passengers <= capacity;
                },
                message: "Passenger count exceeds vehicle capacity!"
            }
        ]
    },

    tripDays: {
        type: Number,
        required: [true, "Trip duration is required!"],
        min: [1, "Trip must be at least 1 day!"],
        max: [30, "Trip cannot exceed 30 days!"],
        validate: {
            validator: Number.isInteger,
            message: "Trip days must be a whole number!"
        }
    },

    travelDate: {
        type: String,
        required: [true, "Travel date is required!"],
        trim: true,
        match: [
            /^\d{4}-\d{2}-\d{2}$/,
            "Please enter date in YYYY-MM-DD format!"
        ],
        validate: [
            {
                validator: isValidDate,
                message: "Please enter a valid calendar date!"
            },
            {
                validator: isFutureOrToday,
                message: "Travel date cannot be in the past!"
            }
        ]
    },

    pickup: {
        type: String,
        required: [true, "Pickup location is required!"],
        trim: true,
        minLength: [3, "Pickup location must be at least 3 characters!"]
    },

    estimatedBudget: {
        type: Number,
        required: [true, "Estimated budget is required!"],
        min: [1, "Budget must be greater than zero!"],
        validate: {
            validator: Number.isFinite,
            message: "Please enter a valid budget!"
        }
    },

    status: {
        type: String,
        enum: {
            values: ["Pending", "Confirmed", "Cancelled"],
            message: "Invalid booking status!"
        },
        default: "Pending"
    }

}, {
    strict: "throw"
});

bookingSchema.pre("validate", function () {

    const packagePrice = packagePrices[this.package];
    const vehiclePrice = vehiclePrices[this.vehicle];

    if (
        !packagePrice ||
        !vehiclePrice ||
        !Number.isFinite(this.passengers) ||
        !Number.isFinite(this.tripDays)
    ) {
        return;
    }

    this.estimatedBudget =
        packagePrice +
        vehiclePrice +
        (this.passengers * EXTRA_PASSENGER_CHARGE) +
        ((this.tripDays - 1) * EXTRA_DAY_CHARGE);
});

module.exports = mongoose.model("Booking", bookingSchema);
