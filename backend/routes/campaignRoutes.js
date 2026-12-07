/*const express = require("express");
const mongoose = require("mongoose");
const Campaign = require("../models/Campaign");

const router = express.Router();

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const sendError = (res, error, fallbackMessage) => {
  console.error(fallbackMessage, error.message);

  if (error.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
};

// GET ALL CAMPAIGNS
router.get("/", async (req, res) => {
  try {
    const campaigns = await Campaign.find().sort({ createdAt: -1 });

    res.json({ success: true, campaigns });
  } catch (error) {
    sendError(res, error, "Could not fetch campaigns.");
  }
});

// GET ONE CAMPAIGN
router.get("/:campaignId", async (req, res) => {
  try {
    const { campaignId } = req.params;

    if (!isValidId(campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    res.json({ success: true, campaign });
  } catch (error) {
    sendError(res, error, "Could not fetch campaign.");
  }
});

// CREATE CAMPAIGN
router.post("/", async (req, res) => {
  try {
    const { name, brand, description, status, locations } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Campaign name is required.",
      });
    }

    const campaign = await Campaign.create({
      name: name.trim(),
      brand,
      description,
      status,
      locations: Array.isArray(locations) ? locations : [],
    });

    res.status(201).json({
      success: true,
      message: "Campaign created successfully.",
      campaign,
    });
  } catch (error) {
    sendError(res, error, "Could not create campaign.");
  }
});

// UPDATE CAMPAIGN DETAILS
router.patch("/:campaignId", async (req, res) => {
  try {
    const { campaignId } = req.params;

    if (!isValidId(campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const allowedFields = ["name", "brand", "description", "status"];
    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const campaign = await Campaign.findByIdAndUpdate(
      campaignId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    res.json({
      success: true,
      message: "Campaign updated successfully.",
      campaign,
    });
  } catch (error) {
    sendError(res, error, "Could not update campaign.");
  }
});

// DELETE CAMPAIGN
router.delete("/:campaignId", async (req, res) => {
  try {
    const { campaignId } = req.params;

    if (!isValidId(campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const campaign = await Campaign.findByIdAndDelete(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    res.json({
      success: true,
      message: "Campaign deleted successfully.",
    });
  } catch (error) {
    sendError(res, error, "Could not delete campaign.");
  }
});

// ADD PRODUCT TO CAMPAIGN
router.post("/:campaignId/products", async (req, res) => {
  try {
    const { campaignId } = req.params;

    if (!isValidId(campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const { modelName } = req.body;

    if (typeof modelName !== "string" || !modelName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Car model name is required.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    campaign.products.push(req.body);
    await campaign.save();

    res.status(201).json({
      success: true,
      message: "Product added to campaign.",
      campaign,
    });
  } catch (error) {
    sendError(res, error, "Could not add product.");
  }
});

// UPDATE PRODUCT IN CAMPAIGN
router.patch("/:campaignId/products/:productId", async (req, res) => {
  try {
    const { campaignId, productId } = req.params;

    if (!isValidId(campaignId) || !isValidId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign or product ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    const product = campaign.products.id(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found in this campaign.",
      });
    }

    const allowedFields = [
      "modelName",
      "brand",
      "variant",
      "approximatePrice",
      "fuelType",
      "transmission",
      "mileage",
      "engine",
      "features",
      "description",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    });

    await campaign.save();

    res.json({
      success: true,
      message: "Product updated successfully.",
      campaign,
    });
  } catch (error) {
    sendError(res, error, "Could not update product.");
  }
});

// DELETE PRODUCT FROM CAMPAIGN
router.delete("/:campaignId/products/:productId", async (req, res) => {
  try {
    const { campaignId, productId } = req.params;

    if (!isValidId(campaignId) || !isValidId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign or product ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    const product = campaign.products.id(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found in this campaign.",
      });
    }

    product.deleteOne();
    await campaign.save();

    res.json({
      success: true,
      message: "Product removed from campaign.",
      campaign,
    });
  } catch (error) {
    sendError(res, error, "Could not delete product.");
  }
});

// ADD LOCATION TO CAMPAIGN
router.post("/:campaignId/locations", async (req, res) => {
  try {
    const { campaignId } = req.params;

    if (!isValidId(campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    campaign.locations.push(req.body);
    await campaign.save();

    res.status(201).json({
      success: true,
      message: "Location added to campaign.",
      campaign,
    });
  } catch (error) {
    sendError(res, error, "Could not add campaign location.");
  }
});

// UPDATE LOCATION
router.patch("/:campaignId/locations/:locationId", async (req, res) => {
  try {
    const { campaignId, locationId } = req.params;

    if (!isValidId(campaignId) || !isValidId(locationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign or location ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    const location = campaign.locations.id(locationId);

    if (!location) {
      return res.status(404).json({
        success: false,
        message: "Location not found in this campaign.",
      });
    }

    const allowedFields = [
      "showroomName",
      "address",
      "city",
      "state",
      "pincode",
      "latitude",
      "longitude",
      "contactNumber",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        location[field] = req.body[field];
      }
    });

    await campaign.save();

    res.json({
      success: true,
      message: "Location updated successfully.",
      campaign,
    });
  } catch (error) {
    sendError(res, error, "Could not update location.");
  }
});

// DELETE LOCATION
router.delete("/:campaignId/locations/:locationId", async (req, res) => {
  try {
    const { campaignId, locationId } = req.params;

    if (!isValidId(campaignId) || !isValidId(locationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign or location ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    const location = campaign.locations.id(locationId);

    if (!location) {
      return res.status(404).json({
        success: false,
        message: "Location not found in this campaign.",
      });
    }

    location.deleteOne();
    await campaign.save();

    res.json({
      success: true,
      message: "Location removed from campaign.",
      campaign,
    });
  } catch (error) {
    sendError(res, error, "Could not delete location.");
  }
});

module.exports = router; */


/*
const express = require("express");
const mongoose = require("mongoose");
const Campaign = require("../models/Campaign");

const router = express.Router();

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const sendError = (res, error, fallbackMessage) => {
  console.error(fallbackMessage, error.message);

  if (error.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
};

// GET ALL CAMPAIGNS
router.get("/", async (req, res) => {
  try {
    const campaigns = await Campaign.find().sort({ createdAt: -1 });

    return res.json({
      success: true,
      campaigns,
    });
  } catch (error) {
    return sendError(res, error, "Could not fetch campaigns.");
  }
});

// GET ONE CAMPAIGN
router.get("/:campaignId", async (req, res) => {
  try {
    const { campaignId } = req.params;

    if (!isValidId(campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    return res.json({ success: true, campaign });
  } catch (error) {
    return sendError(res, error, "Could not fetch campaign.");
  }
});

// CREATE CAMPAIGN
router.post("/", async (req, res) => {
  try {
    const { name, brand, description, status, locations } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Campaign name is required.",
      });
    }

    const campaign = await Campaign.create({
      name: name.trim(),
      brand,
      description,
      status,
      locations: Array.isArray(locations) ? locations : [],
    });

    return res.status(201).json({
      success: true,
      message: "Campaign created successfully.",
      campaign,
    });
  } catch (error) {
    return sendError(res, error, "Could not create campaign.");
  }
});

// UPDATE CAMPAIGN
router.patch("/:campaignId", async (req, res) => {
  try {
    const { campaignId } = req.params;

    if (!isValidId(campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const allowedFields = ["name", "brand", "description", "status"];
    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const campaign = await Campaign.findByIdAndUpdate(
      campaignId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    return res.json({
      success: true,
      message: "Campaign updated successfully.",
      campaign,
    });
  } catch (error) {
    return sendError(res, error, "Could not update campaign.");
  }
});

// DELETE CAMPAIGN
router.delete("/:campaignId", async (req, res) => {
  try {
    const { campaignId } = req.params;

    if (!isValidId(campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const campaign = await Campaign.findByIdAndDelete(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    return res.json({
      success: true,
      message: "Campaign deleted successfully.",
    });
  } catch (error) {
    return sendError(res, error, "Could not delete campaign.");
  }
});

// ADD PRODUCT
router.post("/:campaignId/products", async (req, res) => {
  try {
    const { campaignId } = req.params;

    if (!isValidId(campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    if (
      typeof req.body.modelName !== "string" ||
      !req.body.modelName.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Car model name is required.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    campaign.products.push(req.body);
    await campaign.save();

    return res.status(201).json({
      success: true,
      message: "Product added to campaign.",
      campaign,
    });
  } catch (error) {
    return sendError(res, error, "Could not add product.");
  }
});

// UPDATE PRODUCT
router.patch("/:campaignId/products/:productId", async (req, res) => {
  try {
    const { campaignId, productId } = req.params;

    if (!isValidId(campaignId) || !isValidId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign or product ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    const product = campaign.products.id(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found in this campaign.",
      });
    }

    const allowedFields = [
      "modelName",
      "brand",
      "variant",
      "approximatePrice",
      "fuelType",
      "transmission",
      "mileage",
      "engine",
      "features",
      "description",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    });

    await campaign.save();

    return res.json({
      success: true,
      message: "Product updated successfully.",
      campaign,
    });
  } catch (error) {
    return sendError(res, error, "Could not update product.");
  }
});

// DELETE PRODUCT
router.delete("/:campaignId/products/:productId", async (req, res) => {
  try {
    const { campaignId, productId } = req.params;

    if (!isValidId(campaignId) || !isValidId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign or product ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    const product = campaign.products.id(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found in this campaign.",
      });
    }

    product.deleteOne();
    await campaign.save();

    return res.json({
      success: true,
      message: "Product removed from campaign.",
      campaign,
    });
  } catch (error) {
    return sendError(res, error, "Could not delete product.");
  }
});

// ADD LOCATION
router.post("/:campaignId/locations", async (req, res) => {
  try {
    const { campaignId } = req.params;

    if (!isValidId(campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    campaign.locations.push(req.body);
    await campaign.save();

    return res.status(201).json({
      success: true,
      message: "Location added to campaign.",
      campaign,
    });
  } catch (error) {
    return sendError(res, error, "Could not add campaign location.");
  }
});

// UPDATE LOCATION
router.patch("/:campaignId/locations/:locationId", async (req, res) => {
  try {
    const { campaignId, locationId } = req.params;

    if (!isValidId(campaignId) || !isValidId(locationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign or location ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    const location = campaign.locations.id(locationId);

    if (!location) {
      return res.status(404).json({
        success: false,
        message: "Location not found in this campaign.",
      });
    }

    const allowedFields = [
      "showroomName",
      "address",
      "city",
      "state",
      "pincode",
      "latitude",
      "longitude",
      "contactNumber",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        location[field] = req.body[field];
      }
    });

    await campaign.save();

    return res.json({
      success: true,
      message: "Location updated successfully.",
      campaign,
    });
  } catch (error) {
    return sendError(res, error, "Could not update location.");
  }
});

// DELETE LOCATION
router.delete("/:campaignId/locations/:locationId", async (req, res) => {
  try {
    const { campaignId, locationId } = req.params;

    if (!isValidId(campaignId) || !isValidId(locationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign or location ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    const location = campaign.locations.id(locationId);

    if (!location) {
      return res.status(404).json({
        success: false,
        message: "Location not found in this campaign.",
      });
    }

    location.deleteOne();
    await campaign.save();

    return res.json({
      success: true,
      message: "Location removed from campaign.",
      campaign,
    });
  } catch (error) {
    return sendError(res, error, "Could not delete location.");
  }
});

module.exports = router;
*/



const express = require("express");
const mongoose = require("mongoose");
const Campaign = require("../models/Campaign");

const router = express.Router();

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const sendError = (res, error, fallbackMessage) => {
  console.error(fallbackMessage, error.message);

  if (error.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
};

// GET ALL CAMPAIGNS
router.get("/", async (req, res) => {
  try {
    const campaigns = await Campaign.find().sort({ createdAt: -1 });

    return res.json({ success: true, campaigns });
  } catch (error) {
    return sendError(res, error, "Could not fetch campaigns.");
  }
});

// GET ONE CAMPAIGN
router.get("/:campaignId", async (req, res) => {
  try {
    const { campaignId } = req.params;

    if (!isValidId(campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    return res.json({ success: true, campaign });
  } catch (error) {
    return sendError(res, error, "Could not fetch campaign.");
  }
});

// CREATE CAMPAIGN
router.post("/", async (req, res) => {
  try {
    const { name, brand, description, status, locations, products } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Campaign name is required.",
      });
    }

    const campaign = await Campaign.create({
      name: name.trim(),
      brand,
      description,
      status,
      locations: Array.isArray(locations) ? locations : [],
      products: Array.isArray(products) ? products : [],
    });

    return res.status(201).json({
      success: true,
      message: "Campaign created successfully.",
      campaign,
    });
  } catch (error) {
    return sendError(res, error, "Could not create campaign.");
  }
});

// UPDATE CAMPAIGN
router.patch("/:campaignId", async (req, res) => {
  try {
    const { campaignId } = req.params;

    if (!isValidId(campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const allowedFields = ["name", "brand", "description", "status"];
    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const campaign = await Campaign.findByIdAndUpdate(
      campaignId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    return res.json({
      success: true,
      message: "Campaign updated successfully.",
      campaign,
    });
  } catch (error) {
    return sendError(res, error, "Could not update campaign.");
  }
});

// DELETE CAMPAIGN
router.delete("/:campaignId", async (req, res) => {
  try {
    const { campaignId } = req.params;

    if (!isValidId(campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const campaign = await Campaign.findByIdAndDelete(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    return res.json({
      success: true,
      message: "Campaign deleted successfully.",
    });
  } catch (error) {
    return sendError(res, error, "Could not delete campaign.");
  }
});

// ADD PRODUCT
router.post("/:campaignId/products", async (req, res) => {
  try {
    const { campaignId } = req.params;

    if (!isValidId(campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    if (
      typeof req.body.modelName !== "string" ||
      !req.body.modelName.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Car model name is required.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    campaign.products.push(req.body);
    await campaign.save();

    return res.status(201).json({
      success: true,
      message: "Product added to campaign.",
      campaign,
    });
  } catch (error) {
    return sendError(res, error, "Could not add product.");
  }
});

// UPDATE PRODUCT
router.patch("/:campaignId/products/:productId", async (req, res) => {
  try {
    const { campaignId, productId } = req.params;

    if (!isValidId(campaignId) || !isValidId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign or product ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    const product = campaign.products.id(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found in this campaign.",
      });
    }

    const allowedFields = [
      "modelName",
      "brand",
      "variant",
      "approximatePrice",
      "fuelType",
      "transmission",
      "mileage",
      "engine",
      "features",
      "description",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    });

    await campaign.save();

    return res.json({
      success: true,
      message: "Product updated successfully.",
      campaign,
    });
  } catch (error) {
    return sendError(res, error, "Could not update product.");
  }
});

// DELETE PRODUCT
router.delete("/:campaignId/products/:productId", async (req, res) => {
  try {
    const { campaignId, productId } = req.params;

    if (!isValidId(campaignId) || !isValidId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign or product ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    const product = campaign.products.id(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found in this campaign.",
      });
    }

    product.deleteOne();
    await campaign.save();

    return res.json({
      success: true,
      message: "Product removed from campaign.",
      campaign,
    });
  } catch (error) {
    return sendError(res, error, "Could not delete product.");
  }
});

// ADD LOCATION
router.post("/:campaignId/locations", async (req, res) => {
  try {
    const { campaignId } = req.params;

    if (!isValidId(campaignId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    // officeHours is saved along with the showroom location.
    campaign.locations.push({
      showroomName: req.body.showroomName,
      address: req.body.address,
      city: req.body.city,
      state: req.body.state,
      pincode: req.body.pincode,
      latitude: req.body.latitude,
      longitude: req.body.longitude,
      contactNumber: req.body.contactNumber,
      officeHours: req.body.officeHours || {},
    });

    await campaign.save();

    return res.status(201).json({
      success: true,
      message: "Location added to campaign.",
      campaign,
    });
  } catch (error) {
    return sendError(res, error, "Could not add campaign location.");
  }
});

// UPDATE LOCATION
router.patch("/:campaignId/locations/:locationId", async (req, res) => {
  try {
    const { campaignId, locationId } = req.params;

    if (!isValidId(campaignId) || !isValidId(locationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign or location ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    const location = campaign.locations.id(locationId);

    if (!location) {
      return res.status(404).json({
        success: false,
        message: "Location not found in this campaign.",
      });
    }

    const allowedFields = [
      "showroomName",
      "address",
      "city",
      "state",
      "pincode",
      "latitude",
      "longitude",
      "contactNumber",
      "officeHours",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        location[field] = req.body[field];
      }
    });

    await campaign.save();

    return res.json({
      success: true,
      message: "Location updated successfully.",
      campaign,
    });
  } catch (error) {
    return sendError(res, error, "Could not update location.");
  }
});

// DELETE LOCATION
router.delete("/:campaignId/locations/:locationId", async (req, res) => {
  try {
    const { campaignId, locationId } = req.params;

    if (!isValidId(campaignId) || !isValidId(locationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid campaign or location ID.",
      });
    }

    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: "Campaign not found.",
      });
    }

    const location = campaign.locations.id(locationId);

    if (!location) {
      return res.status(404).json({
        success: false,
        message: "Location not found in this campaign.",
      });
    }

    location.deleteOne();
    await campaign.save();

    return res.json({
      success: true,
      message: "Location removed from campaign.",
      campaign,
    });
  } catch (error) {
    return sendError(res, error, "Could not delete campaign location.");
  }
});

module.exports = router;
