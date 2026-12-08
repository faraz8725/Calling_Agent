/*
const express = require("express");
const mongoose = require("mongoose");

const Campaign = require("../models/Campaign");
const TestDriveBooking = require("../models/TestDriveBooking");

const adminRouter = express.Router();
const agentRouter = express.Router();

const SLOT_DURATION_MINUTES = 30;

// ---------- Common helpers ----------

const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;

  const date = new Date(`${value}T12:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

const isValidTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "");

const toMinutes = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const toTimeString = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
};

const getDayName = (dateString) => {
  const date = new Date(`${dateString}T12:00:00.000Z`);

  return [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ][date.getUTCDay()];
};

const getLocalDateTime = (timezone) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const values = {};

  parts.forEach((part) => {
    if (part.type !== "literal") values[part.type] = part.value;
  });

  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  };
};

const getCampaignLocation = async (campaignId, locationId) => {
  if (
    !mongoose.Types.ObjectId.isValid(campaignId) ||
    !mongoose.Types.ObjectId.isValid(locationId)
  ) {
    return null;
  }

  const campaign = await Campaign.findOne({
    _id: campaignId,
    status: "active",
  });

  if (!campaign) return null;

  const location = campaign.locations.id(locationId);

  if (!location) return null;

  return { campaign, location };
};

const getOfficeHours = (location, date) => {
  const officeHours = location.officeHours || {};
  const dayName = getDayName(date);

  if (!Array.isArray(officeHours.days) || !officeHours.days.includes(dayName)) {
    return null;
  }

  if (
    !isValidTime(officeHours.openTime) ||
    !isValidTime(officeHours.closeTime)
  ) {
    return null;
  }

  const openMinutes = toMinutes(officeHours.openTime);
  const closeMinutes = toMinutes(officeHours.closeTime);

  if (closeMinutes <= openMinutes) return null;

  return {
    openMinutes,
    closeMinutes,
    timezone: officeHours.timezone || "Asia/Kolkata",
  };
};

const getAvailableSlots = async (locationId, date, officeHours) => {
  const existingBookings = await TestDriveBooking.find({
    locationId,
    localDate: date,
    status: "confirmed",
  }).select("startTime");

  const bookedTimes = new Set(
    existingBookings.map((booking) => booking.startTime)
  );

  const now = getLocalDateTime(officeHours.timezone);
  const slots = [];

  for (
    let start = officeHours.openMinutes;
    start + SLOT_DURATION_MINUTES <= officeHours.closeMinutes;
    start += SLOT_DURATION_MINUTES
  ) {
    const startTime = toTimeString(start);
    const endTime = toTimeString(start + SLOT_DURATION_MINUTES);

    // Do not offer slots that have already passed in the showroom timezone.
    if (
      date < now.date ||
      (date === now.date && startTime <= now.time)
    ) {
      continue;
    }

    if (!bookedTimes.has(startTime)) {
      slots.push({ startTime, endTime });
    }
  }

  return slots;
};

// ---------- Agent authentication ----------

const verifyAgentSecret = (req, res, next) => {
  const expectedSecret = process.env.AGENT_DATA_SECRET;
  const receivedSecret = req.headers["x-agent-data-secret"];

  if (!expectedSecret || !receivedSecret || receivedSecret !== expectedSecret) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized agent request.",
    });
  }

  next();
};

agentRouter.use(verifyAgentSecret);

// ---------- Agent: check available slots ----------

agentRouter.get("/availability", async (req, res) => {
  try {
    const { campaignId, locationId, date } = req.query;

    if (!campaignId || !locationId || !date || !isValidDate(date)) {
      return res.status(400).json({
        success: false,
        message: "Valid campaignId, locationId and date are required.",
      });
    }

    const result = await getCampaignLocation(campaignId, locationId);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Active campaign or showroom location not found.",
      });
    }

    const { campaign, location } = result;
    const officeHours = getOfficeHours(location, date);

    if (!officeHours) {
      return res.json({
        success: true,
        available: false,
        message: "The showroom is closed on this day or office hours are not configured.",
        slots: [],
      });
    }

    const slots = await getAvailableSlots(
      location._id,
      date,
      officeHours
    );

    return res.json({
      success: true,
      available: slots.length > 0,
      campaignName: campaign.name,
      showroomName: location.showroomName,
      date,
      timezone: officeHours.timezone,
      slotDurationMinutes: SLOT_DURATION_MINUTES,
      slots,
    });
  } catch (error) {
    console.error("Test drive availability error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to check test drive availability.",
    });
  }
});

// ---------- Agent: create confirmed booking ----------

agentRouter.post("/book", async (req, res) => {
  try {
    const {
      campaignId,
      locationId,
      callId,
      leadId,
      carModel,
      customerName,
      customerPhone,
      localDate,
      startTime,
      customerConfirmed,
      notes,
    } = req.body;

    if (
      !campaignId ||
      !locationId ||
      !carModel ||
      !customerName ||
      !customerPhone ||
      !localDate ||
      !startTime
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing required booking details.",
      });
    }

    if (customerConfirmed !== true) {
      return res.status(400).json({
        success: false,
        message: "Customer confirmation is required before booking.",
      });
    }

    if (!isValidDate(localDate) || !isValidTime(startTime)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking date or time.",
      });
    }

    if (
      callId &&
      !mongoose.Types.ObjectId.isValid(callId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid call reference.",
      });
    }

    if (
      leadId &&
      !mongoose.Types.ObjectId.isValid(leadId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid lead reference.",
      });
    }

    const result = await getCampaignLocation(campaignId, locationId);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Active campaign or showroom location not found.",
      });
    }

    const { campaign, location } = result;
    const officeHours = getOfficeHours(location, localDate);

    if (!officeHours) {
      return res.status(400).json({
        success: false,
        message: "The showroom is closed on the selected date or office hours are not configured.",
      });
    }

    const startMinutes = toMinutes(startTime);
    const endMinutes = startMinutes + SLOT_DURATION_MINUTES;

    if (
      startMinutes < officeHours.openMinutes ||
      endMinutes > officeHours.closeMinutes
    ) {
      return res.status(400).json({
        success: false,
        message: "The selected time is outside showroom working hours.",
      });
    }

    const now = getLocalDateTime(officeHours.timezone);

    if (
      localDate < now.date ||
      (localDate === now.date && startTime <= now.time)
    ) {
      return res.status(400).json({
        success: false,
        message: "The selected time has already passed.",
      });
    }

    const endTime = toTimeString(endMinutes);

    const booking = await TestDriveBooking.create({
      campaignId: campaign._id,
      locationId: location._id,
      callId: callId || null,
      leadId: leadId || null,
      carModel: String(carModel).trim(),
      customerName: String(customerName).trim(),
      customerPhone: String(customerPhone).trim(),
      showroomName: location.showroomName,
      localDate,
      startTime,
      endTime,
      timezone: officeHours.timezone,
      slotDurationMinutes: SLOT_DURATION_MINUTES,
      status: "confirmed",
      customerConfirmed: true,
      notes: notes || "",
    });

    return res.status(201).json({
      success: true,
      message: "Test drive booking confirmed.",
      booking,
    });
  } catch (error) {
    // The unique partial index handles two simultaneous requests for one slot.
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This slot has just been booked. Please check availability again.",
      });
    }

    console.error("Test drive booking error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create test drive booking.",
    });
  }
});

// ---------- Admin: list bookings ----------

adminRouter.get("/", async (req, res) => {
  try {
    const { status, date } = req.query;
    const filter = {};

    if (["confirmed", "cancelled", "completed"].includes(status)) {
      filter.status = status;
    }

    if (date && isValidDate(date)) {
      filter.localDate = date;
    }

    const bookings = await TestDriveBooking.find(filter)
      .populate("campaignId", "name brand")
      .populate("leadId", "name mobile")
      .populate("callId", "callerNumber direction startedAt")
      .sort({ localDate: -1, startTime: -1 });

    return res.json({
      success: true,
      bookings,
    });
  } catch (error) {
    console.error("Fetch bookings error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch test drive bookings.",
    });
  }
});

// ---------- Admin: update booking status ----------

adminRouter.patch("/:id/status", async (req, res) => {
  try {
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    if (!["confirmed", "cancelled", "completed"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking status.",
      });
    }

    const booking = await TestDriveBooking.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { returnDocument: "after", runValidators: true }
    );

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    return res.json({
      success: true,
      message: "Booking status updated.",
      booking,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "That slot is already occupied by another confirmed booking.",
      });
    }

    console.error("Update booking status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update booking status.",
    });
  }
});

module.exports = {
  adminRouter,
  agentRouter,
}; */










const express = require("express");
const mongoose = require("mongoose");

const Campaign = require("../models/Campaign");
const TestDriveBooking = require("../models/TestDriveBooking");

const adminRouter = express.Router();
const agentRouter = express.Router();

const SLOT_DURATION_MINUTES = 30;

// Set true while debugging. Disable after testing.
const DEBUG_TEST_DRIVE = true;

// ---------- Common helpers ----------

const debugLog = (...args) => {
  if (DEBUG_TEST_DRIVE) {
    console.log("[TEST DRIVE DEBUG]", ...args);
  }
};

const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;

  const date = new Date(`${value}T12:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

const isValidTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "");

const toMinutes = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const toTimeString = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
};

const getDayName = (dateString) => {
  const date = new Date(`${dateString}T12:00:00.000Z`);

  return [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ][date.getUTCDay()];
};

const getLocalDateTime = (timezone) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const values = {};

  parts.forEach((part) => {
    if (part.type !== "literal") {
      values[part.type] = part.value;
    }
  });

  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  };
};

// ---------- Campaign and showroom ----------

const getCampaignLocation = async (campaignId, locationId) => {
  if (
    !mongoose.Types.ObjectId.isValid(campaignId) ||
    !mongoose.Types.ObjectId.isValid(locationId)
  ) {
    return null;
  }

  const campaign = await Campaign.findOne({
    _id: campaignId,
    status: "active",
  });

  if (!campaign) return null;

  const location = campaign.locations.id(locationId);

  if (!location) return null;

  return { campaign, location };
};

// ---------- Office hours ----------

const getOfficeHours = (location, date) => {
  const officeHours = location.officeHours || {};
  const dayName = getDayName(date);

  debugLog("Requested day:", dayName);
  debugLog("Configured office hours:", officeHours);

  if (
    !Array.isArray(officeHours.days) ||
    !officeHours.days.includes(dayName)
  ) {
    debugLog("Showroom is closed on:", dayName);
    return null;
  }

  if (
    !isValidTime(officeHours.openTime) ||
    !isValidTime(officeHours.closeTime)
  ) {
    debugLog("Invalid showroom opening or closing time");
    return null;
  }

  const openMinutes = toMinutes(officeHours.openTime);
  const closeMinutes = toMinutes(officeHours.closeTime);

  if (closeMinutes <= openMinutes) {
    debugLog("Closing time must be after opening time");
    return null;
  }

  const timezone = officeHours.timezone || "Asia/Kolkata";

  // Validate timezone instead of silently accepting invalid values.
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
  } catch {
    debugLog("Invalid timezone:", timezone);
    return null;
  }

  return {
    openMinutes,
    closeMinutes,
    timezone,
  };
};

// ---------- Available slots ----------

const getAvailableSlots = async (
  campaignId,
  locationId,
  date,
  officeHours
) => {
  const existingBookings = await TestDriveBooking.find({
    campaignId,
    locationId,
    localDate: date,
    status: "confirmed",
  }).select("startTime endTime status");

  const bookedTimes = new Set(
    existingBookings.map((booking) => booking.startTime)
  );

  debugLog("========== EXISTING BOOKINGS ==========");
  debugLog("Campaign ID:", String(campaignId));
  debugLog("Location ID:", String(locationId));
  debugLog("Requested date:", date);
  debugLog("Bookings found:", existingBookings.length);
  debugLog(
    "Booked times:",
    existingBookings.map((booking) => booking.startTime)
  );
  debugLog("========================================");

  const now = getLocalDateTime(officeHours.timezone);
  const slots = [];

  for (
    let start = officeHours.openMinutes;
    start + SLOT_DURATION_MINUTES <= officeHours.closeMinutes;
    start += SLOT_DURATION_MINUTES
  ) {
    const startTime = toTimeString(start);
    const endTime = toTimeString(start + SLOT_DURATION_MINUTES);

    // Skip past dates and times.
    if (
      date < now.date ||
      (date === now.date && startTime <= now.time)
    ) {
      continue;
    }

    // Skip slots already booked.
    if (!bookedTimes.has(startTime)) {
      slots.push({
        startTime,
        endTime,
      });
    }
  }

  debugLog("Current showroom date/time:", now);
  debugLog("Available slots:", slots);

  return slots;
};

// ---------- Agent authentication ----------

const verifyAgentSecret = (req, res, next) => {
  const expectedSecret = process.env.AGENT_DATA_SECRET;
  const receivedSecret = req.headers["x-agent-data-secret"];

  if (
    !expectedSecret ||
    !receivedSecret ||
    receivedSecret !== expectedSecret
  ) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized agent request.",
    });
  }

  next();
};

agentRouter.use(verifyAgentSecret);

// ---------- Agent: availability ----------

agentRouter.get("/availability", async (req, res) => {
  try {
    const { campaignId, locationId, date } = req.query;

    debugLog("========== AVAILABILITY REQUEST ==========");
    debugLog("Campaign ID:", campaignId);
    debugLog("Location ID:", locationId);
    debugLog("Requested date:", date);

    if (
      !campaignId ||
      !locationId ||
      !date ||
      !isValidDate(date)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid campaignId, locationId and date are required.",
      });
    }

    const result = await getCampaignLocation(campaignId, locationId);

    if (!result) {
      debugLog("Campaign or showroom not found");

      return res.status(404).json({
        success: false,
        message: "Active campaign or showroom location not found.",
      });
    }

    const { campaign, location } = result;

    debugLog("Campaign:", campaign.name);
    debugLog("Showroom:", location.showroomName);
    debugLog("Actual campaign ID:", String(campaign._id));
    debugLog("Actual location ID:", String(location._id));

    const officeHours = getOfficeHours(location, date);

    if (!officeHours) {
      debugLog("No valid office hours for requested date");

      return res.json({
        success: true,
        available: false,
        message:
          "The showroom is closed on this day or office hours are not configured.",
        campaignName: campaign.name,
        showroomName: location.showroomName,
        date,
        slots: [],
      });
    }

    const slots = await getAvailableSlots(
      campaign._id,
      location._id,
      date,
      officeHours
    );

    const responseData = {
      success: true,
      available: slots.length > 0,
      campaignName: campaign.name,
      showroomName: location.showroomName,
      date,
      timezone: officeHours.timezone,
      slotDurationMinutes: SLOT_DURATION_MINUTES,
      slots,
      message:
        slots.length > 0
          ? "Available test drive slots found."
          : "All test drive slots are booked or no future slots are available.",
    };

    debugLog("Final availability response:", responseData);
    debugLog("==========================================");

    return res.json(responseData);
  } catch (error) {
    console.error("Test drive availability error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to check test drive availability.",
    });
  }
});

// ---------- Agent: create booking ----------

agentRouter.post("/book", async (req, res) => {
  try {
    const {
      campaignId,
      locationId,
      callId,
      leadId,
      carModel,
      customerName,
      customerPhone,
      localDate,
      startTime,
      customerConfirmed,
      notes,
    } = req.body;

    if (
      !campaignId ||
      !locationId ||
      !carModel ||
      !customerName ||
      !customerPhone ||
      !localDate ||
      !startTime
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing required booking details.",
      });
    }

    if (customerConfirmed !== true) {
      return res.status(400).json({
        success: false,
        message: "Customer confirmation is required before booking.",
      });
    }

    if (!isValidDate(localDate) || !isValidTime(startTime)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking date or time.",
      });
    }

    if (callId && !mongoose.Types.ObjectId.isValid(callId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid call reference.",
      });
    }

    if (leadId && !mongoose.Types.ObjectId.isValid(leadId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid lead reference.",
      });
    }

    const result = await getCampaignLocation(campaignId, locationId);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Active campaign or showroom location not found.",
      });
    }

    const { campaign, location } = result;

    const officeHours = getOfficeHours(location, localDate);

    if (!officeHours) {
      return res.status(400).json({
        success: false,
        message:
          "The showroom is closed on the selected date or office hours are not configured.",
      });
    }

    const startMinutes = toMinutes(startTime);
    const endMinutes = startMinutes + SLOT_DURATION_MINUTES;

    if (
      startMinutes < officeHours.openMinutes ||
      endMinutes > officeHours.closeMinutes
    ) {
      return res.status(400).json({
        success: false,
        message: "The selected time is outside showroom working hours.",
      });
    }

    // Only allow slots aligned to the 30-minute schedule.
    if (
      (startMinutes - officeHours.openMinutes) %
        SLOT_DURATION_MINUTES !==
      0
    ) {
      return res.status(400).json({
        success: false,
        message: "The selected time is not a valid test drive slot.",
      });
    }

    const now = getLocalDateTime(officeHours.timezone);

    if (
      localDate < now.date ||
      (localDate === now.date && startTime <= now.time)
    ) {
      return res.status(400).json({
        success: false,
        message: "The selected time has already passed.",
      });
    }

    // Recheck availability immediately before inserting.
    const existingBooking = await TestDriveBooking.findOne({
      campaignId: campaign._id,
      locationId: location._id,
      localDate,
      startTime,
      status: "confirmed",
    });

    if (existingBooking) {
      return res.status(409).json({
        success: false,
        message:
          "This slot has already been booked. Please check availability again.",
      });
    }

    const endTime = toTimeString(endMinutes);

    const booking = await TestDriveBooking.create({
      campaignId: campaign._id,
      locationId: location._id,
      callId: callId || null,
      leadId: leadId || null,
      carModel: String(carModel).trim(),
      customerName: String(customerName).trim(),
      customerPhone: String(customerPhone).trim(),
      showroomName: location.showroomName,
      localDate,
      startTime,
      endTime,
      timezone: officeHours.timezone,
      slotDurationMinutes: SLOT_DURATION_MINUTES,
      status: "confirmed",
      customerConfirmed: true,
      notes: notes || "",
    });

    debugLog("BOOKING CREATED:", {
      bookingId: String(booking._id),
      campaignId: String(campaign._id),
      locationId: String(location._id),
      localDate,
      startTime,
      endTime,
    });

    return res.status(201).json({
      success: true,
      message: "Test drive booking confirmed.",
      booking,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "This slot has just been booked. Please check availability again.",
      });
    }

    console.error("Test drive booking error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create test drive booking.",
    });
  }
});

// ---------- Admin: list bookings ----------

adminRouter.get("/", async (req, res) => {
  try {
    const { status, date } = req.query;
    const filter = {};

    if (["confirmed", "cancelled", "completed"].includes(status)) {
      filter.status = status;
    }

    if (date) {
      if (!isValidDate(date)) {
        return res.status(400).json({
          success: false,
          message: "Invalid date filter.",
        });
      }

      filter.localDate = date;
    }

    const bookings = await TestDriveBooking.find(filter)
      .populate("campaignId", "name brand")
      .populate("leadId", "name mobile")
      .populate("callId", "callerNumber direction startedAt")
      .sort({ localDate: -1, startTime: -1 });

    return res.json({
      success: true,
      bookings,
    });
  } catch (error) {
    console.error("Fetch bookings error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch test drive bookings.",
    });
  }
});

// ---------- Admin: update booking status ----------

adminRouter.patch("/:id/status", async (req, res) => {
  try {
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }

    if (!["confirmed", "cancelled", "completed"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking status.",
      });
    }

    const booking = await TestDriveBooking.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { returnDocument: "after", runValidators: true }
    );

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    return res.json({
      success: true,
      message: "Booking status updated.",
      booking,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "That slot is already occupied by another confirmed booking.",
      });
    }

    console.error("Update booking status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update booking status.",
    });
  }
});

module.exports = {
  adminRouter,
  agentRouter,
};
