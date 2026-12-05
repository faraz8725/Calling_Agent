 
/*
const mongoose = require("mongoose");

const transcriptSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true
    },
    content: {
      type: String,
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const callSchema = new mongoose.Schema(
  {
    callerNumber: {
      type: String,
      default: ""
    },
    roomName: {
      type: String,
      required: true,
      unique: true
    },
    direction: {
      type: String,
      enum: ["inbound", "outbound"],
      default: "inbound"
    },
    status: {
      type: String,
      enum: ["ringing", "in-progress", "completed", "missed", "failed"],
      default: "ringing"
    },
    startedAt: Date,
    endedAt: Date,
    duration: {
      type: Number,
      default: 0
    },
    transcript: [transcriptSchema]
  },
  { timestamps: true }
);

module.exports = mongoose.model("Call", callSchema);
*/





//UPDATED ASS PER HASAN BHAII INSTA POST


const mongoose = require("mongoose");

const transcriptSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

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
  },
  { _id: false }
);

const callSchema = new mongoose.Schema(
  {
    callerNumber: { type: String, default: "" },

    roomName: {
      type: String,
      required: true,
      unique: true,
    },

    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      default: null,
      index: true,
    },

    direction: {
      type: String,
      enum: ["inbound", "outbound"],
      default: "inbound",
    },

    status: {
      type: String,
      enum: ["ringing", "in-progress", "completed", "missed", "failed"],
      default: "ringing",
    },

    startedAt: Date,
    endedAt: Date,

    duration: {
      type: Number,
      default: 0,
    },

    qualification: {
      type: qualificationSchema,
      default: () => ({}),
    },

    transcript: [transcriptSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Call", callSchema);
