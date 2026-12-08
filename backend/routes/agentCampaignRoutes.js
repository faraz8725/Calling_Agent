/*
const express = require("express");
const crypto = require("crypto");
const Campaign = require("../models/Campaign");

const router = express.Router();

function verifyAgentSecret(req, res, next) {
  const provided = req.headers["x-agent-data-secret"];
  const expected = process.env.AGENT_DATA_SECRET;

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

router.get("/campaigns", verifyAgentSecret, async (req, res) => {
  try {
    const campaigns = await Campaign.find({
      status: "active",
    })
      .select(
        "name brand description locations products status"
      )
      .lean();

    const safeCampaigns = campaigns.map((campaign) => ({
      campaignId: campaign._id.toString(),
      name: campaign.name,
      brand: campaign.brand,
      description: campaign.description,

      products: (campaign.products || []).map((product) => ({
        modelName: product.modelName,
        brand: product.brand,
        variant: product.variant,
        approximatePrice: product.approximatePrice,
        fuelType: product.fuelType,
        transmission: product.transmission,
        mileage: product.mileage,
        engine: product.engine,
        features: product.features || [],
        description: product.description,
      })),

      locations: (campaign.locations || []).map((location) => ({
        locationId: location._id.toString(),
        showroomName: location.showroomName,
        address: location.address,
        city: location.city,
        state: location.state,
        pincode: location.pincode,
        latitude: location.latitude,
        longitude: location.longitude,
        contactNumber: location.contactNumber,
        officeHours: location.officeHours || {},
      })),
    }));

    return res.json({
      success: true,
      count: safeCampaigns.length,
      campaigns: safeCampaigns,
    });
  } catch (error) {
    console.error("Agent campaign fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not fetch campaign data.",
    });
  }
});

module.exports = router;
*/






const express = require("express");
const crypto = require("crypto");
const Campaign = require("../models/Campaign");

const router = express.Router();

// ---------- Agent Authentication ----------

function verifyAgentSecret(req, res, next) {
  const provided = req.headers["x-agent-data-secret"];
  const expected = process.env.AGENT_DATA_SECRET;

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

// ---------- Agent Campaign Data ----------

router.get("/campaigns", verifyAgentSecret, async (req, res) => {
  try {
    const campaigns = await Campaign.find({
      status: "active",
    })
      .select(
        "name brand description locations products status"
      )
      .lean();

    const safeCampaigns = campaigns.map((campaign) => ({
      campaignId: String(campaign._id),

      name: campaign.name,
      brand: campaign.brand,
      description: campaign.description,

      products: (campaign.products || []).map((product) => ({
        modelName: product.modelName,
        brand: product.brand,
        variant: product.variant,
        approximatePrice: product.approximatePrice,
        fuelType: product.fuelType,
        transmission: product.transmission,
        mileage: product.mileage,
        engine: product.engine,
        features: product.features || [],
        description: product.description,
      })),

      locations: (campaign.locations || []).map((location) => ({
        locationId: String(location._id),

        showroomName: location.showroomName,
        address: location.address,
        city: location.city,
        state: location.state,
        pincode: location.pincode,
        contactNumber: location.contactNumber,

        officeHours: location.officeHours || {},
      })),
    }));

    return res.json({
      success: true,
      count: safeCampaigns.length,
      campaigns: safeCampaigns,
    });

  } catch (error) {
    console.error("Agent campaign fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not fetch campaign data.",
    });
  }
});

module.exports = router;
