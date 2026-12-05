
const express = require("express");
const crypto = require("crypto");
const Call = require("../models/Call");
const Lead = require("../models/Lead");

const router = express.Router();

const allowedFields = [
  "carModel",
  "budget",
  "condition",
  "fuelPreference",
  "purchaseTimeline",
  "testDriveInterest",
  "additionalRequirements",
];

function verifyCallSecret(req, res, next) {
  const provided = req.headers["x-call-history-secret"];
  const expected = process.env.CALL_HISTORY_SECRET;

  if (
    !expected ||
    typeof provided !== "string" ||
    provided.length !== expected.length ||
    !crypto.timingSafeEqual(
      Buffer.from(provided),
      Buffer.from(expected)
    )
  ) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  next();
}

function normalizeMobile(value) {
  if (!value) return "";

  const digits = String(value).replace(/\D/g, "");

  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `+91${digits}`;
  }

  if (digits.length === 12 && digits.startsWith("91")) {
    return `+${digits}`;
  }

  return "";
}

router.post("/qualification", verifyCallSecret, async (req, res) => {
  try {
    const {
      roomName,
      leadId,
      leadName,
      phoneNumber,
      callerNumber,
      qualification,
    } = req.body;

    if (!roomName) {
      return res.status(400).json({
        success: false,
        message: "Room name is required.",
      });
    }

    const call = await Call.findOne({ roomName });

    if (!call) {
      return res.status(404).json({
        success: false,
        message: "Call record not found.",
      });
    }

    const incoming =
      qualification && typeof qualification === "object"
        ? qualification
        : req.body;

    const updates = {};

    for (const field of allowedFields) {
      if (
        Object.prototype.hasOwnProperty.call(incoming, field) &&
        typeof incoming[field] === "string"
      ) {
        const value = incoming[field].trim();

        if (field === "condition") {
          if (["new", "used", "either", ""].includes(value)) {
            updates[field] = value;
          }
        } else if (field === "testDriveInterest") {
          if (
            ["interested", "not_interested", "undecided", ""].includes(value)
          ) {
            updates[field] = value;
          }
        } else {
          updates[field] = value;
        }
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid qualification fields received.",
      });
    }

    const currentQualification = call.qualification
      ? call.qualification.toObject()
      : {};

    const mergedQualification = {
      ...currentQualification,
      ...updates,
      qualificationStatus: "in_progress",
      lastUpdatedAt: new Date(),
    };

    const requiredFields = [
      "carModel",
      "budget",
      "condition",
      "fuelPreference",
      "purchaseTimeline",
      "testDriveInterest",
    ];

    const allAnswered = requiredFields.every(
      (field) => Boolean(mergedQualification[field])
    );

    if (allAnswered) {
      mergedQualification.qualificationStatus = "qualified";
    }

    call.qualification = mergedQualification;
    await call.save();

    // Find the linked Lead.
    let lead = null;

    if (call.leadId) {
      lead = await Lead.findById(call.leadId);
    }

    if (!lead && leadId && /^[a-f\d]{24}$/i.test(leadId)) {
      lead = await Lead.findById(leadId);
    }

    const mobile = normalizeMobile(
      phoneNumber || callerNumber || call.callerNumber
    );

    if (!lead && mobile) {
      lead = await Lead.findOne({ mobile });
    }

    // Create a Lead only if no matching Lead exists.
    if (!lead && mobile) {
      lead = await Lead.create({
        name:
          typeof leadName === "string" && leadName.trim()
            ? leadName.trim()
            : `Customer ${mobile.slice(-4)}`,
        mobile,
      });
    }

    if (lead) {
      lead.qualification = {
        ...(lead.qualification
          ? lead.qualification.toObject()
          : {}),
        ...mergedQualification,
      };

      await lead.save();

      if (!call.leadId) {
        call.leadId = lead._id;
        await call.save();
      }
    }

    return res.json({
      success: true,
      message: "Qualification saved successfully.",
      callId: call._id,
      leadId: lead ? lead._id : null,
      qualification: mergedQualification,
    });
  } catch (error) {
    console.error("Save Qualification Error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not save qualification.",
      error: error.message,
    });
  }
});

module.exports = router;
