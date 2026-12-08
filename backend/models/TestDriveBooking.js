/*const mongoose = require("mongoose");

const testDriveBookingSchema = new mongoose.Schema(
  {
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Campaign",
      required: true,
      index: true,
    },
    locationId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    callId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Call",
      default: null,
    },
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      default: null,
    },

    carModel: {
      type: String,
      required: true,
      trim: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    customerPhone: {
      type: String,
      required: true,
      trim: true,
    },

    showroomName: {
      type: String,
      required: true,
      trim: true,
    },
    localDate: {
      type: String,
      required: true,
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: {
      type: String,
      required: true,
    },
    timezone: {
      type: String,
      default: "Asia/Kolkata",
    },

    slotDurationMinutes: {
      type: Number,
      default: 30,
    },
    status: {
      type: String,
      enum: ["confirmed", "cancelled", "completed"],
      default: "confirmed",
      index: true,
    },
    customerConfirmed: {
      type: Boolean,
      required: true,
      default: false,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true }
);

// A showroom cannot have two confirmed bookings for the same slot.
// Cancelled bookings release the slot.
testDriveBookingSchema.index(
  {
    locationId: 1,
    localDate: 1,
    startTime: 1,
  },
  {
    unique: true,
    partialFilterExpression: { status: "confirmed" },
    name: "unique_confirmed_showroom_slot",
  }
);

module.exports = mongoose.model(
  "TestDriveBooking",
  testDriveBookingSchema
);*/




const mongoose = require("mongoose");

const testDriveBookingSchema = new mongoose.Schema(
  {
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Campaign",
      required: true,
      index: true,
    },

    locationId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    callId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Call",
      default: null,
    },

    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      default: null,
    },

    carModel: {
      type: String,
      required: true,
      trim: true,
    },

    customerName: {
      type: String,
      required: true,
      trim: true,
    },

    customerPhone: {
      type: String,
      required: true,
      trim: true,
    },

    showroomName: {
      type: String,
      required: true,
      trim: true,
    },

    localDate: {
      type: String,
      required: true,
    },

    startTime: {
      type: String,
      required: true,
    },

    endTime: {
      type: String,
      required: true,
    },

    timezone: {
      type: String,
      default: "Asia/Kolkata",
    },

    slotDurationMinutes: {
      type: Number,
      default: 30,
    },

    status: {
      type: String,
      enum: ["confirmed", "cancelled", "completed"],
      default: "confirmed",
      index: true,
    },

    customerConfirmed: {
      type: Boolean,
      required: true,
      default: false,
    },

    notes: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// One confirmed booking per showroom, date and start time.
// Cancelled/completed bookings do not occupy the slot.
testDriveBookingSchema.index(
  {
    locationId: 1,
    localDate: 1,
    startTime: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      status: "confirmed",
    },
    name: "unique_confirmed_showroom_slot",
  }
);

module.exports = mongoose.model(
  "TestDriveBooking",
  testDriveBookingSchema
);
