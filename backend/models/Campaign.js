
const mongoose = require("mongoose");

const officeHoursSchema = new mongoose.Schema(
  {
    days: {
      type: [String],
      enum: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ],
      default: [],
    },
    openTime: { type: String, default: "" },  // Example: 09:00
    closeTime: { type: String, default: "" }, // Example: 18:00
    timezone: { type: String, default: "Asia/Kolkata" },
  },
  { _id: false }
);

const campaignLocationSchema = new mongoose.Schema(
  {
    showroomName: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    state: { type: String, trim: true, default: "" },
    pincode: { type: String, trim: true, default: "" },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    contactNumber: { type: String, trim: true, default: "" },
    officeHours: {
      type: officeHoursSchema,
      default: () => ({}),
    },
  },
  { _id: true }
);

const campaignProductSchema = new mongoose.Schema(
  {
    modelName: {
      type: String,
      required: [true, "Car model name is required"],
      trim: true,
    },
    brand: { type: String, trim: true, default: "" },
    variant: { type: String, trim: true, default: "" },
    approximatePrice: { type: String, trim: true, default: "" },
    fuelType: { type: String, trim: true, default: "" },
    transmission: { type: String, trim: true, default: "" },
    mileage: { type: String, trim: true, default: "" },
    engine: { type: String, trim: true, default: "" },
    features: { type: [String], default: [] },
    description: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

const campaignSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Campaign name is required"],
      trim: true,
    },
    brand: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
    locations: {
      type: [campaignLocationSchema],
      default: [],
    },
    products: {
      type: [campaignProductSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Campaign", campaignSchema);
