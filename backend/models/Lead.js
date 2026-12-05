/*
const mongoose = require("mongoose");

const leadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Lead name is required"],
      trim: true,
    },

    mobile: {
      type: String,
      required: [true, "Mobile number is required"],
      match: [/^\+91[6-9]\d{9}$/, "Enter a valid Indian mobile number with +91"],
      trim: true,
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },

    address: {
      type: String,
      trim: true,
      default: "",
    },

    notes: {
      type: String,
      trim: true,
      default: "",
    },

    status: {
      type: String,
      enum: ["new", "called"],
      default: "new",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Lead", leadSchema); */





//UPDATED ACCORDING TO HASAN BHAIII INSTA POST


const mongoose = require("mongoose");

const qualificationSchema = new mongoose.Schema(
  {
    carModel: { type: String, default: "" },
    budget: { type: String, default: "" },
    condition: {
      type: String,
      enum: ["new", "used", "either", ""],
      default: "",
    },
    fuelPreference: { type: String, default: "" },
    purchaseTimeline: { type: String, default: "" },
    testDriveInterest: {
      type: String,
      enum: ["interested", "not_interested", "undecided", ""],
      default: "",
    },
    additionalRequirements: { type: String, default: "" },
    qualificationStatus: {
      type: String,
      enum: ["not_started", "in_progress", "qualified"],
      default: "not_started",
    },
    lastUpdatedAt: { type: Date, default: null },
  },
  { _id: false }
);

const leadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Lead name is required"],
      trim: true,
    },
    mobile: {
      type: String,
      required: [true, "Mobile number is required"],
      match: [/^\+91[6-9]\d{9}$/, "Enter a valid Indian mobile number with +91"],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    address: {
      type: String,
      trim: true,
      default: "",
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["new", "called"],
      default: "new",
    },
    qualification: {
      type: qualificationSchema,
      default: () => ({}),
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Lead", leadSchema);

