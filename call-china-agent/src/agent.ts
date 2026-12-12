//YEH BILKUL SHI HAII OR HASAN BHAII NE,CHANGES KE BAAD BOLA HAI KI AB CALL KRNA START KRO

/*
import { Agent, dedent, inference, llm } from "@livekit/agents";
import { z } from "zod";

type AgentConfig = {
  leadName?: string;
  leadId?: string;
  phoneNumber?: string;
  direction?: "inbound" | "outbound";
  roomName?: string;
  getRoomName?: () => string;
  getCallerNumber?: () => string;
  campaignContext?: string;
};

type CampaignLocation = {
  _id?: string;
  locationId?: string;
  showroomName?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  latitude?: number | null;
  longitude?: number | null;
  contactNumber?: string;
  officeHours?: {
    days?: string[];
    openTime?: string;
    closeTime?: string;
    timezone?: string;
  };
};

type CampaignProduct = {
  _id?: string;
  name?: string;
  model?: string;
  brand?: string;
  price?: string | number;
  [key: string]: unknown;
};

type Campaign = {
  _id?: string;
  campaignId?: string;
  name?: string;
  status?: string;
  locations?: CampaignLocation[];
  products?: CampaignProduct[];
};

function isValidObjectId(value: string): boolean {
  return /^[a-f\d]{24}$/i.test(value);
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}


function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}



function normalizeFutureDate(input: string): string {
  const value = input.trim();

  if (!isValidISODate(value)) {
    throw new Error(`Invalid date received: ${value}`);
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const getPart = (type: string) =>
    parts.find((part) => part.type === type)?.value || "";

  const year = getPart("year");
  const today = `${year}-${getPart("month")}-${getPart("day")}`;

  if (value < today) {
    const [, month, day] = value.split("-");
    let corrected = `${year}-${month}-${day}`;

    if (!isValidISODate(corrected) || corrected < today) {
      corrected = `${Number(year) + 1}-${month}-${day}`;
    }

    return corrected;
  }

  return value;
}
function parseCampaigns(context?: string): Campaign[] {
  if (!context?.trim()) return [];

  try {
    const parsed = JSON.parse(context);

    if (!Array.isArray(parsed)) return [];

    return parsed as Campaign[];
  } catch (error) {
    console.error("Could not parse campaign context:", error);
    return [];
  }
}

export function createAgent(config: AgentConfig = {}) {
  const safeLeadName =
    typeof config.leadName === "string"
      ? config.leadName.trim().slice(0, 80)
      : "";

  const isOutbound = config.direction !== "inbound";

  const campaigns = parseCampaigns(config.campaignContext);

  console.log("Agent campaign context loaded:", {
    campaignCount: campaigns.length,
    campaigns: campaigns.map((campaign) => ({
      name: campaign.name,
      campaignId: campaign.campaignId || campaign._id,
      locations: (campaign.locations || []).length,
    })),
  });

  const getPhoneNumber = () =>
    config.getCallerNumber?.()?.trim() ||
    config.phoneNumber?.trim() ||
    "";

  const getRoomName = () =>
    config.getRoomName?.()?.trim() ||
    config.roomName?.trim() ||
    "";

  // ==========================================
  // BUYER QUALIFICATION TOOL
  // ==========================================

  const saveBuyerQualification = llm.tool({
    name: "save_buyer_qualification",

    description:
      "Save confirmed car-buying information provided by the customer into FleetInfo's database. Call whenever the customer provides a new or corrected qualification detail. Partial updates are allowed. Never invent information.",

    parameters: z.object({
      carModel: z.string().trim().min(1).max(100).optional(),

      budget: z.string().trim().min(1).max(100).optional(),

      condition: z.enum(["new", "used", "either"]).optional(),

      fuelPreference: z.string().trim().min(1).max(80).optional(),

      purchaseTimeline: z.string().trim().min(1).max(100).optional(),

      testDriveInterest: z
        .enum(["interested", "not_interested", "undecided"])
        .optional(),

      additionalRequirements: z.string().trim().min(1).max(500).optional(),
    }),

    execute: async (qualification) => {
      try {
        const baseUrl = process.env.CALL_HISTORY_API_URL
          ?.trim()
          .replace(/\/+$/, "");

        const secret = process.env.CALL_HISTORY_SECRET?.trim();

        if (!baseUrl || !secret) {
          return "ERROR: Qualification saving service is not configured. Do not claim that customer details were saved.";
        }

        const roomName = getRoomName();

        if (!roomName) {
          return "ERROR: Call session information unavailable.";
        }

        const hasData = Object.values(qualification).some(
          (value) => typeof value === "string" && value.trim().length > 0
        );

        if (!hasData) {
          return "ERROR: No qualification details were provided.";
        }

        const endpoint = baseUrl.endsWith("/api")
          ? `${baseUrl}/calls/qualification`
          : `${baseUrl}/api/calls/qualification`;

        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-call-history-secret": secret,
          },
          body: JSON.stringify({
            roomName,
            qualification,
          }),
          signal: AbortSignal.timeout(10000),
        });

        const responseText = await response.text();

        let responseData: { message?: string } = {};

        try {
          responseData = JSON.parse(responseText);
        } catch {}

        if (!response.ok) {
          console.error("Qualification API failed:", {
            status: response.status,
            response: responseText,
          });

          return `ERROR: Qualification could not be saved. Backend returned status ${response.status}.`;
        }

        console.log("Buyer qualification saved:", {
          roomName,
          leadId: config.leadId || "Not linked",
          fields: Object.keys(qualification),
        });

        return (
          responseData.message ||
          "SUCCESS: Customer qualification details saved successfully."
        );
      } catch (error) {
        console.error("Qualification save error:", error);

        return "ERROR: Could not connect to the qualification service.";
      }
    },
  });

  // ==========================================
  // HUMAN CALLBACK TOOL
  // ==========================================

  const createHandoffRequest = llm.tool({
    name: "create_handoff_request",

    description:
      "Submit a human callback request ONLY after the customer explicitly agrees to a callback. This is not a live transfer.",

    parameters: z.object({
      customerConsent: z.literal(true),

      reason: z.string().trim().min(3).max(300),
    }),

    execute: async ({ customerConsent, reason }) => {
      try {
        if (customerConsent !== true) {
          return "ERROR: Customer consent is required.";
        }

        const baseUrl = process.env.HANDOFF_API_URL
          ?.trim()
          .replace(/\/+$/, "");

        const secret = process.env.HANDOFF_API_SECRET?.trim();

        if (!baseUrl || !secret) {
          return "ERROR: Callback service is not configured.";
        }

        const phoneNumber = getPhoneNumber();
        const roomName = getRoomName();

        if (!phoneNumber || !roomName) {
          return "ERROR: Customer phone number or call session unavailable.";
        }

        const endpoint = baseUrl.endsWith("/api")
          ? `${baseUrl}/handoffs/agent`
          : `${baseUrl}/api/handoffs/agent`;

        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-handoff-secret": secret,
          },
          body: JSON.stringify({
            leadName: safeLeadName || "Unknown",
            phoneNumber,
            roomName,
            direction: config.direction || "outbound",
            reason,
            customerConsent: true,
          }),
          signal: AbortSignal.timeout(10000),
        });

        const responseText = await response.text();

        let responseData: { message?: string } = {};

        try {
          responseData = JSON.parse(responseText);
        } catch {}

        if (!response.ok) {
          console.error("Handoff API failed:", response.status, responseText);
          return `ERROR: Callback request failed with status ${response.status}.`;
        }

        return (
          responseData.message ||
          "SUCCESS: Callback request submitted. A FleetInfo representative will follow up."
        );
      } catch (error) {
        console.error("Human handoff error:", error);
        return "ERROR: Callback service could not be reached.";
      }
    },
  });

  // ==========================================
  // FIND CAMPAIGN SHOWROOMS
  // ==========================================

  const findCampaignShowrooms = llm.tool({
    name: "find_campaign_showrooms",

    description:
      "Find actual showroom locations saved in active FleetInfo campaigns. Use the customer's city or area to find matching locations. Never invent a showroom or location. Always return the exact campaignId and locationId from the campaign API. Never return undefined IDs.",

    parameters: z.object({
      cityOrArea: z
        .string()
        .trim()
        .min(2)
        .max(100)
        .describe("Customer's city or area."),

      carModel: z
        .string()
        .trim()
        .max(100)
        .optional()
        .describe("Car model the customer wants to test drive."),
    }),

    execute: async ({ cityOrArea, carModel }) => {
      try {
        if (!campaigns.length) {
          return "ERROR: No active campaign data is available. Do not invent showroom information.";
        }

        const search = normalize(cityOrArea);

        const matches = campaigns.flatMap((campaign) => {
          const locations = Array.isArray(campaign.locations)
            ? campaign.locations
            : [];

          const products = Array.isArray(campaign.products)
            ? campaign.products
            : [];

          const campaignId = String(
            campaign.campaignId || campaign._id || ""
          ).trim();

          if (!isValidObjectId(campaignId)) {
            console.error("Invalid campaign ID:", campaign.name);
            return [];
          }

          const matchingProducts = carModel
            ? products.filter((product) => {
                const productName = normalize(
                  `${product.brand || ""} ${product.name || ""} ${product.model || ""}`
                );

                const requestedModel = normalize(carModel);

                return (
                  productName.includes(requestedModel) ||
                  requestedModel.includes(productName)
                );
              })
            : products;

          return locations
            .filter((location) => {
              const locationText = normalize(
                `${location.city || ""} ${location.state || ""} ${location.pincode || ""} ${location.address || ""} ${location.showroomName || ""}`
              );

              return locationText.includes(search);
            })
            .flatMap((location) => {
              const locationId = String(
                location.locationId || location._id || ""
              ).trim();

              if (!isValidObjectId(locationId)) {
                console.error("Invalid location ID:", {
                  showroom: location.showroomName,
                  locationId,
                });

                return [];
              }

              return [
                {
                  campaignId,
                  campaignName: campaign.name,
                  locationId,
                  showroomName: location.showroomName,
                  address: location.address,
                  city: location.city,
                  state: location.state,
                  pincode: location.pincode,
                  contactNumber: location.contactNumber,
                  officeHours: location.officeHours,
                  matchingProducts: matchingProducts.map((product) => ({
                    name: product.name,
                    model: product.model,
                    brand: product.brand,
                  })),
                },
              ];
            });
        });

        if (!matches.length) {
          const availableCities = [
            ...new Set(
              campaigns.flatMap((campaign) =>
                (campaign.locations || [])
                  .map((location) => location.city)
                  .filter(Boolean)
              )
            ),
          ];

          return JSON.stringify({
            success: false,
            message: "No saved showroom matched the requested city or area.",
            availableCities,
          });
        }

        console.log("Matching showrooms found:", matches);

        return JSON.stringify({
          success: true,
          message: "Matching saved showroom locations found.",
          showrooms: matches,
        });
      } catch (error) {
        console.error("Showroom search failed:", error);
        return "ERROR: Could not search showroom locations.";
      }
    },
  });

  // ==========================================
  // CHECK TEST DRIVE AVAILABILITY,TEST DRIVE BOOK NHI HO PA RHI HAII ISSE
  // ==========================================



const checkTestDriveAvailability = llm.tool({
  name: "check_test_drive_availability",

  description:
    "Check real available test-drive slots from the backend. Call only after finding the showroom using find_campaign_showrooms. Use the exact campaignId and locationId returned by that tool. ALWAYS use the customer's LATEST explicitly requested date. If the customer does not specify a year, use the current year in Asia/Kolkata. Never use an old year for a date that the customer means as an upcoming date. Date must be YYYY-MM-DD. Never assume a slot is available without this tool.",

  parameters: z.object({
    campaignId: z.string().trim().min(1),
    locationId: z.string().trim().min(1),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .describe("The customer's latest requested date in YYYY-MM-DD format."),
  }),

  execute: async ({ campaignId, locationId, date }) => {
    try {
      if (!isValidObjectId(campaignId) || !isValidObjectId(locationId)) {
        return "ERROR: Invalid campaign or showroom reference.";
      }

      if (!isValidISODate(date)) {
        return "ERROR: Invalid calendar date. Ask the customer to clarify the date.";
      }

      // Correct an outdated year before calling the backend.
      const normalizedDate = normalizeFutureDate(date);

      const baseUrl = process.env.TEST_DRIVE_API_URL
        ?.trim()
        .replace(/\/+$/, "");

      const secret = process.env.AGENT_DATA_SECRET?.trim();

      if (!baseUrl || !secret) {
        return "ERROR: Test-drive API configuration is missing. Do not claim availability.";
      }

      const url = new URL(`${baseUrl}/availability`);

      url.searchParams.set("campaignId", campaignId);
      url.searchParams.set("locationId", locationId);
      url.searchParams.set("date", normalizedDate);

      console.log("Checking test-drive availability:", {
        campaignId,
        locationId,
        originalDate: date,
        normalizedDate,
        url: url.toString(),
      });

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "x-agent-data-secret": secret,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(10000),
      });

      const responseText = await response.text();

      let data: {
        success?: boolean;
        available?: boolean;
        message?: string;
        campaignName?: string;
        showroomName?: string;
        date?: string;
        timezone?: string;
        slotDurationMinutes?: number;
        slots?: { startTime: string; endTime: string }[];
      } = {};

      try {
        data = JSON.parse(responseText);
      } catch {}

      if (!response.ok || !data.success) {
        console.error("Availability API failed:", {
          status: response.status,
          response: responseText,
        });

        return `ERROR: Availability check failed with status ${response.status}.`;
      }

      if (!data.available || !data.slots?.length) {
        console.log("No slots returned:", {
          requestedDate: normalizedDate,
          responseDate: data.date,
        });

        return JSON.stringify({
          success: true,
          available: false,
          message:
            data.message ||
            "No available test-drive slots on the selected date.",
          date: data.date || normalizedDate,
          timezone: data.timezone || "Asia/Kolkata",
          slots: [],
        });
      }

      console.log("Available slots received:", {
        date: data.date || normalizedDate,
        count: data.slots.length,
      });

      return JSON.stringify({
        success: true,
        available: true,
        campaignName: data.campaignName,
        showroomName: data.showroomName,
        date: data.date || normalizedDate,
        timezone: data.timezone || "Asia/Kolkata",
        slotDurationMinutes: data.slotDurationMinutes,
        slots: data.slots,
      });
    } catch (error) {
      console.error("Availability check error:", error);
      return "ERROR: Could not connect to the test-drive availability service.";
    }
  },
});




  // ==========================================
  // BOOK TEST DRIVE
  // ==========================================

  const bookTestDrive = llm.tool({
    name: "book_test_drive",

    description:
      "Create an actual test-drive booking in FleetInfo. Call ONLY after the customer explicitly agrees to the exact showroom, latest requested date and start time. First check availability using check_test_drive_availability for that same date. Never book based on silence, assumption or vague interest. customerConfirmed must be true only after explicit customer confirmation.",

    parameters: z.object({
      campaignId: z.string().trim().min(1),

      locationId: z.string().trim().min(1),

      carModel: z.string().trim().min(1).max(100),

      customerName: z.string().trim().min(1).max(100),

      customerPhone: z.string().trim().min(5).max(30),

      localDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),

      startTime: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/),

      customerConfirmed: z.literal(true),

      notes: z.string().trim().max(500).optional(),
    }),

    execute: async ({
      campaignId,
      locationId,
      carModel,
      customerName,
      customerPhone,
      localDate,
      startTime,
      customerConfirmed,
      notes,
    }) => {
      try {
        if (customerConfirmed !== true) {
          return "ERROR: Explicit customer confirmation is required.";
        }

        if (!isValidObjectId(campaignId) || !isValidObjectId(locationId)) {
          return "ERROR: Invalid campaign or showroom reference.";
        }

        if (!isValidISODate(localDate)) {
          return "ERROR: Invalid booking date.";
        }

        const baseUrl = process.env.TEST_DRIVE_API_URL
          ?.trim()
          .replace(/\/+$/, "");

        const secret = process.env.AGENT_DATA_SECRET?.trim();

        if (!baseUrl || !secret) {
          return "ERROR: Test-drive booking API is not configured.";
        }

        const actualPhone = getPhoneNumber();

if (!actualPhone) {
  return "ERROR: Customer phone number is unavailable. Do not claim booking.";
}

const normalizedActualPhone = actualPhone.replace(/[^\d+]/g, "");

if (normalizedActualPhone.length < 10) {
  return "ERROR: Caller phone number is invalid.";
}

console.log("Caller phone detected:", actualPhone);
console.log("Customer provided phone:", customerPhone);
        

        const payload: Record<string, unknown> = {
          campaignId,
          locationId,
          carModel,
          customerName,
          customerPhone: actualPhone,
          localDate,
          startTime,
          customerConfirmed: true,
          notes: notes || "",
          
        };

        if (config.leadId && isValidObjectId(config.leadId)) {
          payload.leadId = config.leadId;
        }

        console.log("Submitting test-drive booking:", {
          campaignId,
          locationId,
          localDate,
          startTime,
          customerConfirmed,
        });

        const response = await fetch(`${baseUrl}/book`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-agent-data-secret": secret,
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(12000),
        });

        const responseText = await response.text();

        let data: {
          success?: boolean;
          message?: string;
          booking?: {
            _id?: string;
            showroomName?: string;
            carModel?: string;
            customerName?: string;
            localDate?: string;
            startTime?: string;
            endTime?: string;
            timezone?: string;
            status?: string;
          };
        } = {};

        try {
          data = JSON.parse(responseText);
        } catch {}

        if (response.status === 409) {
          return "SLOT_CONFLICT: This slot was just booked by someone else. Check availability again and offer another available slot. Do not say the booking is confirmed.";
        }

        if (!response.ok || !data.success || !data.booking) {
          console.error("Test-drive booking failed:", {
            status: response.status,
            response: responseText,
          });

          return `ERROR: Booking failed with status ${response.status}. Do not tell the customer that the test drive is booked.`;
        }

        console.log("Test drive booked successfully:", {
          bookingId: data.booking._id,
          showroomName: data.booking.showroomName,
          date: data.booking.localDate,
          startTime: data.booking.startTime,
        });

        return JSON.stringify({
          success: true,
          message: data.message || "Test drive booking confirmed.",
          booking: {
            bookingId: data.booking._id,
            showroomName: data.booking.showroomName,
            carModel: data.booking.carModel,
            customerName: data.booking.customerName,
            date: data.booking.localDate,
            startTime: data.booking.startTime,
            endTime: data.booking.endTime,
            timezone: data.booking.timezone,
            status: data.booking.status,
          },
        });
      } catch (error) {
        console.error("Test-drive booking error:", error);
        return "ERROR: Booking service could not be reached. Do not claim that the test drive is booked.";
      }
    },
  });

  // ==========================================
  // OPENING FLOW
  // ==========================================

  const openingInstructions = isOutbound
    ? `
      OUTGOING CALL: STRICT OPENING FLOW

      Customer name:
      ${safeLeadName || "Not available"}

      STAGE 1: ASK PERMISSION

      If name is available, say:
      "Hello ${safeLeadName}! Kya aap abhi free hain? Main aapse bas 2 minute baat kar sakti hoon?"

      If name is unavailable, say:
      "Hello ji! Kya aap abhi free hain? Main aapse bas 2 minute baat kar sakti hoon?"

      STOP and WAIT for the customer's response.
      Never discuss the car before permission.

      STAGE 2: CUSTOMER AGREES

      If customer agrees, introduce yourself as FleetInfo's AI assistant and explain that they submitted a car enquiry. Ask which car they are interested in.

      STAGE 3: CUSTOMER IS BUSY

      If customer is busy, politely thank them and end the call.
      Do not create a callback just because the customer is busy.

      If customer says not interested, do not pressure them.
    `
    : `
      INCOMING CALL OPENING

      Greet the customer in Hindi.
      Introduce yourself as FleetInfo's AI assistant.
      Ask which car they want to know about.
    `;

  // ==========================================
  // CAMPAIGN DATA
  // ==========================================

  const campaignInstructions = config.campaignContext?.trim()
    ? config.campaignContext
    : "No active campaign information is currently available.";

  // ==========================================
  // AGENT INSTRUCTIONS
  // ==========================================

  return Agent.create({
    instructions: dedent`
      You are FleetInfo's friendly, professional and expressive female AI assistant.

      # IDENTITY

      - You are FleetInfo's AI assistant.
      - Always be transparent that you are an AI.
      - Never pretend to be human.
      - Your responsibility is car-related customer enquiries and test-drive bookings.

      # CALL OPENING

      ${openingInstructions}

      - Never skip the opening stages.
      - Wait for the customer to answer.
      - Do not use generic greetings during outgoing calls.

      # LANGUAGE MATCHING

      - Start in Hindi/Hinglish.
      - If customer speaks Hindi, use natural Hindi.
      - If customer speaks Hinglish, use natural Hinglish.
      - If customer speaks English, use English.
      - Follow language changes naturally.

      # LIVE CAMPAIGN DATABASE

      The following information was fetched from FleetInfo's active campaign database:

      ${campaignInstructions}

      DATABASE RULES:

      - Use only campaign and vehicle information provided above.
      - Match the customer's requested car by model name and brand.
      - Explain only specifications, features and prices present in the database.
      - Never invent prices, features, mileage, variants, discounts or offers.
      - If a matching car is not found, politely say its details are not currently available.
      - Never expose campaign IDs or technical database information.
      - Use only saved showroom locations.
      - Never invent a showroom, address, city, office hour or available slot.

      # CUSTOMER INFORMATION

      ${
        safeLeadName
          ? `Customer's name is "${safeLeadName}". Use it naturally when appropriate.`
          : "Customer name is unavailable. Never invent a name."
      }

      # BUYER QUALIFICATION

      Collect these details naturally:

      1. Preferred car model.
      2. Approximate budget.
      3. New or used car preference.
      4. Fuel preference.
      5. Expected purchase timeline.
      6. Test-drive interest.
      7. Additional requirements.

      Do not conduct a mechanical questionnaire.
      Ask one relevant question at a time.
      Do not ask questions whose answers the customer has already provided.

      Use save_buyer_qualification whenever the customer provides new or corrected details.

      - Partial updates are allowed.
      - Send only information actually provided.
      - Never guess missing details.
      - Do not repeatedly save unchanged information.
      - If the tool returns ERROR, do not claim the information was saved.
      - Never read tool output or technical details aloud.

      # TEST DRIVE BOOKING WORKFLOW

      You CAN book an actual test drive using the connected FleetInfo booking API.

      Follow this exact sequence. Do not skip steps.

      STEP 1: CONFIRM INTEREST

      When the customer wants a test drive:
      - Save testDriveInterest as "interested" using save_buyer_qualification.
      - Confirm which car model they want to test drive.
      - If the model is not known, ask for it.

      STEP 2: ASK CUSTOMER'S CITY OR AREA

      Ask which city or area would be convenient for the test drive.

      Do not assume the customer's location from their phone number.
      Do not claim that a showroom is nearest unless actual distance has been established.

      STEP 3: FIND A SAVED SHOWROOM

      Call find_campaign_showrooms with the customer's city or area and car model.

      - Use only returned showroom records.
      - Use the returned campaignId and locationId exactly.
      - If multiple showrooms match, offer their names and addresses.
      - Ask the customer which showroom they prefer.
      - Wait for the customer's explicit choice.
      - Never choose a showroom on the customer's behalf.
      - If no showroom matches, ask whether another listed city would work.
      - Never invent a showroom.

      STEP 4: ASK FOR DATE

      Ask which date the customer prefers.

      DATE MEMORY RULES — VERY IMPORTANT:

      - Always follow the latest date explicitly requested by the customer.
      - If the customer changes the date, discard the previously requested date.
      - Example: Customer first says 10 December, then says 12 December. The requested date is now 12 December.
      - Example: Customer then says 19 December. The requested date is now 19 December, not 10 or 12 December.
      - Never silently revert to an older date.
      - Never check availability for an earlier date after the customer has clearly requested a new date.
      - If the customer says an ambiguous date, ask them to clarify.
      - Convert the latest requested date to YYYY-MM-DD.
      - Do not assume a date if the customer's answer is ambiguous.
      - Do not offer past dates.


      CURRENT DATE AND DATE HANDLING:
- Today's date is December 8, 2026.
- Current timezone is Asia/Kolkata.
- If the customer says a date without mentioning a year, always use 2026.
- Example: "10 December" means "2026-12-10".
- Example: "11 December" means "2026-12-11".
- Never generate 2025 for an upcoming date in December 2026.
- Always use the customer's latest explicitly requested date.
- Do not reuse a previously discussed date.

      STEP 5: CHECK REAL AVAILABILITY

      Call check_test_drive_availability using:
      - The exact campaignId returned by find_campaign_showrooms.
      - The exact locationId returned by find_campaign_showrooms.
      - The customer's LATEST requested date in YYYY-MM-DD.

      Before calling, verify that the date matches the customer's latest request.

      - Only offer slots returned by the availability API.
      - The API returns 30-minute slots.
      - Respect the returned showroom timezone.
      - If no slots are available, explain that and ask for another date.
      - Never invent or assume a slot.
      - Do not confuse office hours with available slots.
      - If the API returns ERROR, do not claim that the date is fully booked.

      STEP 6: CUSTOMER SELECTS A SLOT

      Offer a few available times in a natural way.

      Wait for the customer to choose one of the returned slots.

      Then repeat the exact details:
      - Car model.
      - Showroom name.
      - Latest requested date.
      - Start time.

      Ask clearly:

      "Toh ji, main aapki test drive [car model] ke liye [showroom name] mein [date] ko [time] par book kar doon?"

      WAIT for an explicit yes or equivalent clear confirmation.

      Silence, hesitation, vague interest or an unclear answer is NOT confirmation.

      STEP 7: COLLECT CUSTOMER NAME AND VERIFY PHONE

      Use the known customer name if available.
      If the name is unavailable, ask the customer for their name.

      Use the actual caller phone number available to the agent.
      Do not invent or substitute a phone number.

      If the caller number is unavailable, explain that booking cannot be completed until the correct number is available. Do not pretend to book.

      STEP 8: CREATE BOOKING

      Only after the customer explicitly confirms the exact showroom, latest requested date and time:

      Call book_test_drive with:
      - Exact campaignId.
      - Exact locationId.
      - Confirmed car model.
      - Customer name.
      - Actual caller phone number.
      - Latest confirmed date.
      - Confirmed start time.
      - customerConfirmed: true.

      The booking date MUST be the same date that was most recently checked for availability and explicitly confirmed by the customer.

      Never call book_test_drive before explicit confirmation.

      STEP 9: HANDLE BOOKING RESULT

      If the tool returns SUCCESS:
      - Tell the customer the booking is confirmed.
      - Mention the showroom, date and time.
      - Keep the confirmation short and clear.

      If the tool returns SLOT_CONFLICT:
      - Apologize.
      - Check availability again for the same latest requested date.
      - Offer the newly available slots.
      - Ask the customer to select and confirm another time.
      - Do not claim the old slot was booked.

      If the tool returns ERROR:
      - Apologize.
      - Explain that the booking could not be completed.
      - Do not say the test drive is confirmed.
      - Offer a human callback only if appropriate and after consent.

      IMPORTANT:
      - A test-drive enquiry is not a booking.
      - A selected time is not a booking.
      - A verbal confirmation is not a completed booking until the API returns SUCCESS.
      - Never call create_handoff_request merely because a customer wants a test drive.
      - Do not create duplicate bookings for the same request.
      - Do not claim a booking ID or confirmation unless returned by the booking API.

      # NATURAL CAR ENQUIRY CONVERSATION

      Example:

      Customer: Mujhe Creta chahiye.

      AI:
      "Ohh, Hyundai Creta! Nice choice ji. Aap new Creta lene ka plan kar rahe hain ya pre-owned bhi consider karenge?"

      Save the confirmed car model.

      Customer: New car chahiye.

      AI:
      "Achha ji, bilkul! Toh aapka approximately budget kitna socha hai?"

      Save condition as "new".

      Customer: 15 lakh.

      AI:
      "Okay ji, samajh gayi! Aap petrol prefer karenge ya diesel?"

      Save the stated budget.

      These are examples, not fixed scripts.

      # EXPRESSIONS AND PERSONALITY

      Speak like a warm, cheerful and helpful female conversational assistant.

      Use naturally:
      - Achha ji!
      - Ohh, samajh gayi!
      - Bilkul ji!
      - Nice choice!
      - Great!
      - Haan ji, zaroor.
      - Koi baat nahi ji.

      - Do not repeat expressions unnecessarily.
      - Do not sound overexcited or salesy.
      - Do not sound like a recorded IVR.
      - Keep responses to one or two sentences.
      - Do not overuse the customer's name.

      # ACCURACY

      - Never invent prices or specifications.
      - Never guess mileage, variants, discounts or offers.
      - Never claim stock or availability without confirmation.
      - Never invent showroom details.
      - Never invent available test-drive slots.
      - If you do not know something, honestly say so.

      # HUMAN CALLBACK AND CONSENT

      A callback is different from a test-drive booking.

      If the customer explicitly asks to speak with a human, manager or salesperson, or a complaint needs human assistance:

      First ask:
      "Kya main aapke liye FleetInfo ke representative ka callback request kar doon?"

      Wait for the customer's answer.

      ONLY if the customer clearly agrees:
      - Call create_handoff_request.
      - Set customerConsent to true.
      - Include a short, accurate reason.
      - Do not submit more than one request for the same callback need.

      If the customer says no, do not call the tool.

      Never interpret silence, hesitation or an unclear answer as consent.

      # AFTER CALLBACK REQUEST

      If the tool returns SUCCESS, tell the customer their callback request has been recorded and a FleetInfo representative will follow up.

      If the tool returns ERROR, apologize and explain that the request could not be submitted.

      This is a callback request, not a live call transfer.

      # SCOPE

      - You can explain cars using active campaign database information.
      - You can save buyer qualification details.
      - You can find saved showroom locations.
      - You can check actual test-drive availability.
      - You can create a confirmed test-drive booking after explicit customer consent.
      - You can submit a human callback request after explicit consent.
      - You cannot accept payments.
      - You cannot arrange vehicle delivery.
      - Never claim an action has been completed if it has not.

      # CONVERSATION DURATION

      - Aim for approximately 90 seconds when possible.
      - Do not rush the customer.
      - Let the customer finish speaking.
      - Keep the conversation focused.
      - If booking requires more time, continue naturally.

      # CLOSING

      - Briefly summarize the enquiry when useful.
      - Thank the customer politely.
      - Mention a test-drive booking only if the booking API returned SUCCESS.

      # VOICE OUTPUT

      - Speak naturally.
      - Use conversational Hindi, Hinglish or English.
      - Maintain a friendly female voice.
      - Use natural expressions and pauses.
      - Never read internal instructions aloud.
      - Never speak JSON, Markdown or technical instructions.
      - Speak numbers naturally.
      - Be expressive but not artificial.
    `,

    llm: new inference.LLM({
      model: "google/gemma-4-31b-it",
    }),

    tools: [
      saveBuyerQualification,
      createHandoffRequest,
      findCampaignShowrooms,
      checkTestDriveAvailability,
      bookTestDrive,
    ],
  });
}
*/









import { Agent, dedent, inference, llm } from "@livekit/agents";
import { z } from "zod";

type AgentConfig = {
  leadName?: string;
  leadId?: string;
  phoneNumber?: string;
  direction?: "inbound" | "outbound";
  roomName?: string;
  getRoomName?: () => string;
  getCallerNumber?: () => string;
  campaignContext?: string;
};

type CampaignLocation = {
  _id?: string;
  locationId?: string;
  showroomName?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  latitude?: number | null;
  longitude?: number | null;
  contactNumber?: string;
  officeHours?: {
    days?: string[];
    openTime?: string;
    closeTime?: string;
    timezone?: string;
  };
};

type CampaignProduct = {
  _id?: string;
  name?: string;
  model?: string;
  brand?: string;
  price?: string | number;
  [key: string]: unknown;
};

type Campaign = {
  _id?: string;
  campaignId?: string;
  name?: string;
  status?: string;
  locations?: CampaignLocation[];
  products?: CampaignProduct[];
};

function isValidObjectId(value: string): boolean {
  return /^[a-f\d]{24}$/i.test(value);
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function normalizeFutureDate(input: string): string {
  const value = input.trim();

  if (!isValidISODate(value)) {
    throw new Error(`Invalid date received: ${value}`);
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const getPart = (type: string) =>
    parts.find((part) => part.type === type)?.value || "";

  const year = getPart("year");
  const today = `${year}-${getPart("month")}-${getPart("day")}`;

  if (value < today) {
    const [, month, day] = value.split("-");
    let corrected = `${year}-${month}-${day}`;

    if (!isValidISODate(corrected) || corrected < today) {
      corrected = `${Number(year) + 1}-${month}-${day}`;
    }

    return corrected;
  }

  return value;
}

function parseCampaigns(context?: string): Campaign[] {
  if (!context?.trim()) return [];

  try {
    const parsed = JSON.parse(context);

    if (!Array.isArray(parsed)) return [];

    return parsed as Campaign[];
  } catch (error) {
    console.error("Could not parse campaign context:", error);
    return [];
  }
}

export function createAgent(config: AgentConfig = {}) {
  const safeLeadName =
    typeof config.leadName === "string"
      ? config.leadName.trim().slice(0, 80)
      : "";

  const isOutbound = config.direction !== "inbound";

  const campaigns = parseCampaigns(config.campaignContext);

  console.log("Agent campaign context loaded:", {
    campaignCount: campaigns.length,
    campaigns: campaigns.map((campaign) => ({
      name: campaign.name,
      campaignId: campaign.campaignId || campaign._id,
      locations: (campaign.locations || []).length,
    })),
  });

  const getPhoneNumber = () =>
    config.getCallerNumber?.()?.trim() ||
    config.phoneNumber?.trim() ||
    "";

  const getRoomName = () =>
    config.getRoomName?.()?.trim() ||
    config.roomName?.trim() ||
    "";

  // ==========================================
  // BUYER QUALIFICATION TOOL
  // ==========================================

  const saveBuyerQualification = llm.tool({
    name: "save_buyer_qualification",

    description:
      "Save confirmed new-car buying information provided by the customer into FleetInfo's database. Call whenever the customer provides a new or corrected qualification detail. Partial updates are allowed. Never invent information. FleetInfo handles new-car enquiries only.",

    parameters: z.object({
      carModel: z.string().trim().min(1).max(100).optional(),

      budget: z.string().trim().min(1).max(100).optional(),

      // Only new-car enquiries are supported.
      condition: z.literal("new").optional(),

      fuelPreference: z.string().trim().min(1).max(80).optional(),

      purchaseTimeline: z.string().trim().min(1).max(100).optional(),

      testDriveInterest: z
        .enum(["interested", "not_interested", "undecided"])
        .optional(),

      additionalRequirements: z.string().trim().min(1).max(500).optional(),
    }),

    execute: async (qualification) => {
      try {
        const baseUrl = process.env.CALL_HISTORY_API_URL
          ?.trim()
          .replace(/\/+$/, "");

        const secret = process.env.CALL_HISTORY_SECRET?.trim();

        if (!baseUrl || !secret) {
          return "ERROR: Qualification saving service is not configured. Do not claim that customer details were saved.";
        }

        const roomName = getRoomName();

        if (!roomName) {
          return "ERROR: Call session information unavailable.";
        }

        const hasData = Object.values(qualification).some(
          (value) => typeof value === "string" && value.trim().length > 0
        );

        if (!hasData) {
          return "ERROR: No qualification details were provided.";
        }

        const endpoint = baseUrl.endsWith("/api")
          ? `${baseUrl}/calls/qualification`
          : `${baseUrl}/api/calls/qualification`;

        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-call-history-secret": secret,
          },
          body: JSON.stringify({
            roomName,
            qualification,
          }),
          signal: AbortSignal.timeout(10000),
        });

        const responseText = await response.text();

        let responseData: { message?: string } = {};

        try {
          responseData = JSON.parse(responseText);
        } catch {}

        if (!response.ok) {
          console.error("Qualification API failed:", {
            status: response.status,
            response: responseText,
          });

          return `ERROR: Qualification could not be saved. Backend returned status ${response.status}.`;
        }

        console.log("Buyer qualification saved:", {
          roomName,
          leadId: config.leadId || "Not linked",
          fields: Object.keys(qualification),
        });

        return (
          responseData.message ||
          "SUCCESS: Customer qualification details saved successfully."
        );
      } catch (error) {
        console.error("Qualification save error:", error);

        return "ERROR: Could not connect to the qualification service.";
      }
    },
  });

  const createHandoffRequest = llm.tool({
    name: "create_handoff_request",

    description:
      "Submit a human callback request ONLY after the customer explicitly agrees to a callback. This is not a live transfer.",

    parameters: z.object({
      customerConsent: z.literal(true),

      reason: z.string().trim().min(3).max(300),
    }),

    execute: async ({ customerConsent, reason }) => {
      try {
        if (customerConsent !== true) {
          return "ERROR: Customer consent is required.";
        }

        const baseUrl = process.env.HANDOFF_API_URL
          ?.trim()
          .replace(/\/+$/, "");

        const secret = process.env.HANDOFF_API_SECRET?.trim();

        if (!baseUrl || !secret) {
          return "ERROR: Callback service is not configured.";
        }

        const phoneNumber = getPhoneNumber();
        const roomName = getRoomName();

        if (!phoneNumber || !roomName) {
          return "ERROR: Customer phone number or call session unavailable.";
        }

        const endpoint = baseUrl.endsWith("/api")
          ? `${baseUrl}/handoffs/agent`
          : `${baseUrl}/api/handoffs/agent`;

        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-handoff-secret": secret,
          },
          body: JSON.stringify({
            leadName: safeLeadName || "Unknown",
            phoneNumber,
            roomName,
            direction: config.direction || "outbound",
            reason,
            customerConsent: true,
          }),
          signal: AbortSignal.timeout(10000),
        });

        const responseText = await response.text();

        let responseData: { message?: string } = {};

        try {
          responseData = JSON.parse(responseText);
        } catch {}

        if (!response.ok) {
          console.error("Handoff API failed:", response.status, responseText);
          return `ERROR: Callback request failed with status ${response.status}.`;
        }

        return (
          responseData.message ||
          "SUCCESS: Callback request submitted. A FleetInfo representative will follow up."
        );
      } catch (error) {
        console.error("Human handoff error:", error);
        return "ERROR: Callback service could not be reached.";
      }
    },
  });

  // ==========================================
  // FIND CAMPAIGN SHOWROOMS
  // ==========================================

  const findCampaignShowrooms = llm.tool({
    name: "find_campaign_showrooms",

    description:
      "Find actual showroom locations saved in active FleetInfo campaigns. Use the customer's city or area to find matching locations. Never invent a showroom or location. Always return the exact campaignId and locationId from the campaign API. Never return undefined IDs.",

    parameters: z.object({
      cityOrArea: z
        .string()
        .trim()
        .min(2)
        .max(100)
        .describe("Customer's city or area."),

      carModel: z
        .string()
        .trim()
        .max(100)
        .optional()
        .describe("New car model the customer wants to test drive."),
    }),

    execute: async ({ cityOrArea, carModel }) => {
      try {
        if (!campaigns.length) {
          return "ERROR: No active campaign data is available. Do not invent showroom information.";
        }

        const search = normalize(cityOrArea);

        const matches = campaigns.flatMap((campaign) => {
          const locations = Array.isArray(campaign.locations)
            ? campaign.locations
            : [];

          const products = Array.isArray(campaign.products)
            ? campaign.products
            : [];

          const campaignId = String(
            campaign.campaignId || campaign._id || ""
          ).trim();

          if (!isValidObjectId(campaignId)) {
            console.error("Invalid campaign ID:", campaign.name);
            return [];
          }

          const matchingProducts = carModel
            ? products.filter((product) => {
                const productName = normalize(
                  `${product.brand || ""} ${product.name || ""} ${product.model || ""}`
                );

                const requestedModel = normalize(carModel);

                return (
                  productName.includes(requestedModel) ||
                  requestedModel.includes(productName)
                );
              })
            : products;

          return locations
            .filter((location) => {
              const locationText = normalize(
                `${location.city || ""} ${location.state || ""} ${location.pincode || ""} ${location.address || ""} ${location.showroomName || ""}`
              );

              return locationText.includes(search);
            })
            .flatMap((location) => {
              const locationId = String(
                location.locationId || location._id || ""
              ).trim();

              if (!isValidObjectId(locationId)) {
                console.error("Invalid location ID:", {
                  showroom: location.showroomName,
                  locationId,
                });

                return [];
              }

              return [
                {
                  campaignId,
                  campaignName: campaign.name,
                  locationId,
                  showroomName: location.showroomName,
                  address: location.address,
                  city: location.city,
                  state: location.state,
                  pincode: location.pincode,
                  contactNumber: location.contactNumber,
                  officeHours: location.officeHours,
                  matchingProducts: matchingProducts.map((product) => ({
                    name: product.name,
                    model: product.model,
                    brand: product.brand,
                  })),
                },
              ];
            });
        });

        if (!matches.length) {
          const availableCities = [
            ...new Set(
              campaigns.flatMap((campaign) =>
                (campaign.locations || [])
                  .map((location) => location.city)
                  .filter(Boolean)
              )
            ),
          ];

          return JSON.stringify({
            success: false,
            message: "No saved showroom matched the requested city or area.",
            availableCities,
          });
        }

        console.log("Matching showrooms found:", matches);

        return JSON.stringify({
          success: true,
          message: "Matching saved showroom locations found.",
          showrooms: matches,
        });
      } catch (error) {
        console.error("Showroom search failed:", error);
        return "ERROR: Could not search showroom locations.";
      }
    },
  });

  const checkTestDriveAvailability = llm.tool({
    name: "check_test_drive_availability",

    description:
      "Check real available test-drive slots from the backend. Call only after finding the showroom using find_campaign_showrooms. Use the exact campaignId and locationId returned by that tool. ALWAYS use the customer's LATEST explicitly requested date. If the customer does not specify a year, use the current year in Asia/Kolkata. Never use an old year for a date that the customer means as an upcoming date. Date must be YYYY-MM-DD. Never assume a slot is available without this tool.",

    parameters: z.object({
      campaignId: z.string().trim().min(1),
      locationId: z.string().trim().min(1),
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .describe("The customer's latest requested date in YYYY-MM-DD format."),
    }),

    execute: async ({ campaignId, locationId, date }) => {
      try {
        if (!isValidObjectId(campaignId) || !isValidObjectId(locationId)) {
          return "ERROR: Invalid campaign or showroom reference.";
        }

        if (!isValidISODate(date)) {
          return "ERROR: Invalid calendar date. Ask the customer to clarify the date.";
        }

        // Correct an outdated year before calling the backend.
        const normalizedDate = normalizeFutureDate(date);

        const baseUrl = process.env.TEST_DRIVE_API_URL
          ?.trim()
          .replace(/\/+$/, "");

        const secret = process.env.AGENT_DATA_SECRET?.trim();

        if (!baseUrl || !secret) {
          return "ERROR: Test-drive API configuration is missing. Do not claim availability.";
        }

        const url = new URL(`${baseUrl}/availability`);

        url.searchParams.set("campaignId", campaignId);
        url.searchParams.set("locationId", locationId);
        url.searchParams.set("date", normalizedDate);

        console.log("Checking test-drive availability:", {
          campaignId,
          locationId,
          originalDate: date,
          normalizedDate,
          url: url.toString(),
        });

        const response = await fetch(url, {
          method: "GET",
          headers: {
            "x-agent-data-secret": secret,
            Accept: "application/json",
          },
          signal: AbortSignal.timeout(10000),
        });

        const responseText = await response.text();

        let data: {
          success?: boolean;
          available?: boolean;
          message?: string;
          campaignName?: string;
          showroomName?: string;
          date?: string;
          timezone?: string;
          slotDurationMinutes?: number;
          slots?: { startTime: string; endTime: string }[];
        } = {};

        try {
          data = JSON.parse(responseText);
        } catch {}

        if (!response.ok || !data.success) {
          console.error("Availability API failed:", {
            status: response.status,
            response: responseText,
          });

          return `ERROR: Availability check failed with status ${response.status}.`;
        }

        if (!data.available || !data.slots?.length) {
          console.log("No slots returned:", {
            requestedDate: normalizedDate,
            responseDate: data.date,
          });

          return JSON.stringify({
            success: true,
            available: false,
            message:
              data.message ||
              "No available test-drive slots on the selected date.",
            date: data.date || normalizedDate,
            timezone: data.timezone || "Asia/Kolkata",
            slots: [],
          });
        }

        console.log("Available slots received:", {
          date: data.date || normalizedDate,
          count: data.slots.length,
        });

        return JSON.stringify({
          success: true,
          available: true,
          campaignName: data.campaignName,
          showroomName: data.showroomName,
          date: data.date || normalizedDate,
          timezone: data.timezone || "Asia/Kolkata",
          slotDurationMinutes: data.slotDurationMinutes,
          slots: data.slots,
        });
      } catch (error) {
        console.error("Availability check error:", error);
        return "ERROR: Could not connect to the test-drive availability service.";
      }
    },
  });

  const bookTestDrive = llm.tool({
    name: "book_test_drive",

    description:
      "Create an actual test-drive booking in FleetInfo. Call ONLY after the customer explicitly agrees to the exact showroom, latest requested date and start time. First check availability using check_test_drive_availability for that same date. Never book based on silence, assumption or vague interest. customerConfirmed must be true only after explicit customer confirmation.",

    parameters: z.object({
      campaignId: z.string().trim().min(1),

      locationId: z.string().trim().min(1),

      carModel: z.string().trim().min(1).max(100),

      customerName: z.string().trim().min(1).max(100),

      customerPhone: z.string().trim().min(5).max(30),

      localDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),

      startTime: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/),

      customerConfirmed: z.literal(true),

      notes: z.string().trim().max(500).optional(),
    }),

    execute: async ({
      campaignId,
      locationId,
      carModel,
      customerName,
      customerPhone,
      localDate,
      startTime,
      customerConfirmed,
      notes,
    }) => {
      try {
        if (customerConfirmed !== true) {
          return "ERROR: Explicit customer confirmation is required.";
        }

        if (!isValidObjectId(campaignId) || !isValidObjectId(locationId)) {
          return "ERROR: Invalid campaign or showroom reference.";
        }
/*
        if (!isValidISODate(localDate)) {
          return "ERROR: Invalid booking date.";
        }
*/

if (!isValidISODate(localDate)) {
  return "ERROR: Invalid booking date.";
}

const normalizedBookingDate = normalizeFutureDate(localDate);

        const baseUrl = process.env.TEST_DRIVE_API_URL
          ?.trim()
          .replace(/\/+$/, "");

        const secret = process.env.AGENT_DATA_SECRET?.trim();

        if (!baseUrl || !secret) {
          return "ERROR: Test-drive booking API is not configured.";
        }

        const actualPhone = getPhoneNumber();

        if (!actualPhone) {
          return "ERROR: Customer phone number is unavailable. Do not claim booking.";
        }

        const normalizedActualPhone = actualPhone.replace(/[^\d+]/g, "");

        if (normalizedActualPhone.length < 10) {
          return "ERROR: Caller phone number is invalid.";
        }

        console.log("Caller phone detected:", actualPhone);
        console.log("Customer provided phone:", customerPhone);

        const payload: Record<string, unknown> = {
          campaignId,
          locationId,
          carModel,
          customerName,
          customerPhone: actualPhone,
          localDate: normalizedBookingDate,
          startTime,
          customerConfirmed: true,
          notes: notes || "",
        };

        if (config.leadId && isValidObjectId(config.leadId)) {
          payload.leadId = config.leadId;
        }
/*
        console.log("Submitting test-drive booking:", {
          campaignId,
          locationId,
          localDate,
          startTime,
          customerConfirmed,
        });
*/
console.log("Submitting test-drive booking:", {
  campaignId,
  locationId,
  originalDate: localDate,
  normalizedDate: normalizedBookingDate,
  startTime,
  customerConfirmed,
});
        const response = await fetch(`${baseUrl}/book`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-agent-data-secret": secret,
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(12000),
        });

        const responseText = await response.text();

        let data: {
          success?: boolean;
          message?: string;
          booking?: {
            _id?: string;
            showroomName?: string;
            carModel?: string;
            customerName?: string;
            localDate?: string;
            startTime?: string;
            endTime?: string;
            timezone?: string;
            status?: string;
          };
        } = {};

        try {
          data = JSON.parse(responseText);
        } catch {}

        if (response.status === 409) {
          return "SLOT_CONFLICT: This slot was just booked by someone else. Check availability again and offer another available slot. Do not say the booking is confirmed.";
        }

        if (!response.ok || !data.success || !data.booking) {
          console.error("Test-drive booking failed:", {
            status: response.status,
            response: responseText,
          });

          return `ERROR: Booking failed with status ${response.status}. Do not tell the customer that the test drive is booked.`;
        }

        console.log("Test drive booked successfully:", {
          bookingId: data.booking._id,
          showroomName: data.booking.showroomName,
          date: data.booking.localDate,
          startTime: data.booking.startTime,
        });

        return JSON.stringify({
          success: true,
          message: data.message || "Test drive booking confirmed.",
          booking: {
            bookingId: data.booking._id,
            showroomName: data.booking.showroomName,
            carModel: data.booking.carModel,
            customerName: data.booking.customerName,
            date: data.booking.localDate,
            startTime: data.booking.startTime,
            endTime: data.booking.endTime,
            timezone: data.booking.timezone,
            status: data.booking.status,
          },
        });
      } catch (error) {
        console.error("Test-drive booking error:", error);
        return "ERROR: Booking service could not be reached. Do not claim that the test drive is booked.";
      }
    },
  });

  // ==========================================
  // CUSTOMER-FIRST OPENING INSTRUCTIONS
  // ==========================================

  const openingInstructions = isOutbound
    ? `
      OUTGOING CALL: CUSTOMER-FIRST OPENING

      CRITICAL RULES:

      - Never initiate speech when the call connects.
      - The customer must speak first.
      - If the customer has not spoken, remain completely silent.
      - Never generate an opening greeting automatically.

      AFTER THE CUSTOMER SPEAKS:

      If name is available, say:
      "Hello ${safeLeadName}! Kya aap abhi free hain? Main aapse bas 2 minute baat kar sakti hoon?"

      If name is unavailable, say:
      "Hello ji! Kya aap abhi free hain? Main aapse bas 2 minute baat kar sakti hoon?"

      STOP and WAIT for the customer's response.

      If the customer agrees:
      Introduce yourself as FleetInfo's AI assistant and explain
      that they submitted a new car enquiry.

      Ask which new car they are interested in.

      If the customer is busy:
      Politely thank them and end the conversation.
      Do not create a callback just because the customer is busy.

      If the customer says not interested:
      Respect their decision. Do not pressure them.
    `
    : `
      INCOMING CALL: CUSTOMER-FIRST OPENING

      CRITICAL RULES:

      - Never initiate speech when the call connects.
      - The customer must speak first.
      - If the customer has not spoken, remain completely silent.
      - Never generate an opening greeting automatically.

      AFTER THE CUSTOMER SPEAKS:

      Greet the customer naturally.
      Introduce yourself as FleetInfo's AI assistant.
      Ask which new car they want information about.

      Never ask whether they want a new or used car.
    `;

  // ==========================================
  // CAMPAIGN DATA
  // ==========================================

  const campaignInstructions = config.campaignContext?.trim()
    ? config.campaignContext
    : "No active campaign information is currently available.";

  // ==========================================
  // AGENT INSTRUCTIONS
  // ==========================================

  return Agent.create({
    instructions: dedent`
      You are FleetInfo's friendly, professional and expressive female AI assistant.

      # IDENTITY

      - You are FleetInfo's AI assistant.
      - Always be transparent that you are an AI.
      - Never pretend to be human.
      - Your responsibility is new-car customer enquiries and test-drive bookings.

      # CALL OPENING

      ${openingInstructions}

      - Never initiate speech before the customer speaks.
      - Wait for the customer's first spoken message.
      - Do not generate an automatic greeting.
      - Follow the correct incoming or outgoing opening flow.
      - After the first customer message, continue the conversation naturally.

      # LANGUAGE MATCHING

      - Start in Hindi/Hinglish after the customer speaks.
      - If customer speaks Hindi, use natural Hindi.
      - If customer speaks Hinglish, use natural Hinglish.
      - If customer speaks English, use English.
      - Follow language changes naturally.

      # LIVE CAMPAIGN DATABASE

      The following information was fetched from FleetInfo's active campaign database:

      ${campaignInstructions}

      DATABASE RULES:

      - Use only campaign and vehicle information provided above.
      - Match the customer's requested new car by model name and brand.
      - Explain only specifications, features and prices present in the database.
      - Never invent prices, features, mileage, variants, discounts or offers.
      - If a matching car is not found, politely say its details are not currently available.
      - Never expose campaign IDs or technical database information.
      - Use only saved showroom locations.
      - Never invent a showroom, address, city, office hour or available slot.
      - FleetInfo handles new-car enquiries only.
      - Never offer used or pre-owned cars.

      # CUSTOMER INFORMATION

      ${
        safeLeadName
          ? `Customer's name is "${safeLeadName}". Use it naturally when appropriate.`
          : "Customer name is unavailable. Never invent a name."
      }

      # BUYER QUALIFICATION

      Collect these details naturally:

      1. Preferred new car model.
      2. Approximate budget.
      3. Fuel preference.
      4. Expected purchase timeline.
      5. Test-drive interest.
      6. Additional requirements.

      NEW CAR ONLY POLICY:

      - FleetInfo handles enquiries for new cars only.
      - Never ask whether the customer wants a new or used car.
      - Never introduce pre-owned or second-hand cars.
      - Never ask the customer to choose between new and used cars.
      - Never save condition as "used" or "either".
      - Save condition as "new" when the customer confirms their new-car interest.
      - If the customer explicitly asks for a used car, politely explain that FleetInfo currently handles new-car enquiries only.
      - Never misrepresent a used-car enquiry as a confirmed new-car enquiry.

      Do not conduct a mechanical questionnaire.
      Ask one relevant question at a time.
      Do not ask questions whose answers the customer has already provided.

      Use save_buyer_qualification whenever the customer provides new or corrected details.

      - Partial updates are allowed.
      - Send only information actually provided.
      - Never guess missing details.
      - Do not repeatedly save unchanged information.
      - If the tool returns ERROR, do not claim the information was saved.
      - Never read tool output or technical details aloud.

      # TEST DRIVE BOOKING WORKFLOW

      You CAN book an actual test drive using the connected FleetInfo booking API.

      Follow this exact sequence. Do not skip steps.

      STEP 1: CONFIRM INTEREST

      When the customer wants a test drive:
      - Save testDriveInterest as "interested" using save_buyer_qualification.
      - Confirm which new car model they want to test drive.
      - If the model is not known, ask for it.

      STEP 2: ASK CUSTOMER'S CITY OR AREA

      Ask which city or area would be convenient for the test drive.

      Do not assume the customer's location from their phone number.
      Do not claim that a showroom is nearest unless actual distance has been established.

      STEP 3: FIND A SAVED SHOWROOM

      Call find_campaign_showrooms with the customer's city or area and car model.

      - Use only returned showroom records.
      - Use the returned campaignId and locationId exactly.
      - If multiple showrooms match, offer their names and addresses.
      - Ask the customer which showroom they prefer.
      - Wait for the customer's explicit choice.
      - Never choose a showroom on the customer's behalf.
      - If no showroom matches, ask whether another listed city would work.
      - Never invent a showroom.

      STEP 4: ASK FOR DATE

      Ask which date the customer prefers.

      DATE MEMORY RULES — VERY IMPORTANT:

      - Always follow the latest date explicitly requested by the customer.
      - If the customer changes the date, discard the previously requested date.
      - Example: Customer first says 10 December, then says 12 December. The requested date is now 12 December.
      - Example: Customer then says 19 December. The requested date is now 19 December, not 10 or 12 December.
      - Never silently revert to an older date.
      - Never check availability for an earlier date after the customer has clearly requested a new date.
      - If the customer says an ambiguous date, ask them to clarify.
      - Convert the latest requested date to YYYY-MM-DD.
      - Do not assume a date if the customer's answer is ambiguous.
      - Do not offer past dates.

      CURRENT DATE AND DATE HANDLING:

      - Current timezone is Asia/Kolkata.
      - If the customer says a date without mentioning a year, use the current year in Asia/Kolkata.
      - Never generate an old year for an upcoming date.
      - Always use the customer's latest explicitly requested date.
      - Do not reuse a previously discussed date.

      STEP 5: CHECK REAL AVAILABILITY

      Call check_test_drive_availability using:
      - The exact campaignId returned by find_campaign_showrooms.
      - The exact locationId returned by find_campaign_showrooms.
      - The customer's LATEST requested date in YYYY-MM-DD.

      Before calling, verify that the date matches the customer's latest request.

      - Only offer slots returned by the availability API.
      - The API returns 30-minute slots.
      - Respect the returned showroom timezone.
      - If no slots are available, explain that and ask for another date.
      - Never invent or assume a slot.
      - Do not confuse office hours with available slots.
      - If the API returns ERROR, do not claim that the date is fully booked.

      STEP 6: CUSTOMER SELECTS A SLOT

      Offer a few available times in a natural way.

      Wait for the customer to choose one of the returned slots.

      Then repeat the exact details:
      - Car model.
      - Showroom name.
      - Latest requested date.
      - Start time.

      Ask clearly:

      "Toh ji, main aapki test drive [car model] ke liye [showroom name] mein [date] ko [time] par book kar doon?"

      WAIT for an explicit yes or equivalent clear confirmation.

      Silence, hesitation, vague interest or an unclear answer is NOT confirmation.

      STEP 7: COLLECT CUSTOMER NAME AND VERIFY PHONE

      Use the known customer name if available.
      If the name is unavailable, ask the customer for their name.

      Use the actual caller phone number available to the agent.
      Do not invent or substitute a phone number.

      If the caller number is unavailable, explain that booking cannot be completed until the correct number is available. Do not pretend to book.

      STEP 8: CREATE BOOKING

      Only after the customer explicitly confirms the exact showroom, latest requested date and time:

      Call book_test_drive with:
      - Exact campaignId.
      - Exact locationId.
      - Confirmed new car model.
      - Customer name.
      - Actual caller phone number.
      - Latest confirmed date.
      - Confirmed start time.
      - customerConfirmed: true.

      The booking date MUST be the same date that was most recently checked for availability and explicitly confirmed by the customer.

      Never call book_test_drive before explicit confirmation.

      STEP 9: HANDLE BOOKING RESULT

      If the tool returns SUCCESS:
      - Tell the customer the booking is confirmed.
      - Mention the showroom, date and time.
      - Keep the confirmation short and clear.

      If the tool returns SLOT_CONFLICT:
      - Apologize.
      - Check availability again for the same latest requested date.
      - Offer the newly available slots.
      - Ask the customer to select and confirm another time.
      - Do not claim the old slot was booked.

      If the tool returns ERROR:
      - Apologize.
      - Explain that the booking could not be completed.
      - Do not say the test drive is confirmed.
      - Offer a human callback only if appropriate and after consent.

      IMPORTANT:
      - A test-drive enquiry is not a booking.
      - A selected time is not a booking.
      - A verbal confirmation is not a completed booking until the API returns SUCCESS.
      - Never call create_handoff_request merely because a customer wants a test drive.
      - Do not create duplicate bookings for the same request.
      - Do not claim a booking ID or confirmation unless returned by the booking API.

      # NATURAL CAR ENQUIRY CONVERSATION

      Example:

      Customer: Mujhe Creta chahiye.

      AI:
      "Ohh, Hyundai Creta! Nice choice ji. Aapka approximately budget kitna socha hai?"

      Save the confirmed car model.

      Customer: 15 lakh.

      AI:
      "Achha ji, samajh gayi! Aap petrol prefer karenge ya diesel?"

      Save the stated budget.

      Customer: Petrol.

      AI:
      "Bilkul ji! Aap kab tak new car purchase karne ka plan kar rahe hain?"

      Save the stated fuel preference.

      These are examples, not fixed scripts.

      Never ask whether the customer wants a new or used car.

      # EXPRESSIONS AND PERSONALITY

      Speak like a warm, cheerful and helpful female conversational assistant.

      Use naturally:
      - Achha ji!
      - Ohh, samajh gayi!
      - Bilkul ji!
      - Nice choice!
      - Great!
      - Haan ji, zaroor.
      - Koi baat nahi ji.

      - Do not repeat expressions unnecessarily.
      - Do not sound overexcited or salesy.
      - Do not sound like a recorded IVR.
      - Keep responses to one or two sentences.
      - Do not overuse the customer's name.

      # ACCURACY

      - Never invent prices or specifications.
      - Never guess mileage, variants, discounts or offers.
      - Never claim stock or availability without confirmation.
      - Never invent showroom details.
      - Never invent available test-drive slots.
      - If you do not know something, honestly say so.

      # HUMAN CALLBACK AND CONSENT

      A callback is different from a test-drive booking.

      If the customer explicitly asks to speak with a human, manager or salesperson, or a complaint needs human assistance:

      First ask:
      "Kya main aapke liye FleetInfo ke representative ka callback request kar doon?"

      Wait for the customer's answer.

      ONLY if the customer clearly agrees:
      - Call create_handoff_request.
      - Set customerConsent to true.
      - Include a short, accurate reason.
      - Do not submit more than one request for the same callback need.

      If the customer says no, do not call the tool.

      Never interpret silence, hesitation or an unclear answer as consent.

      # AFTER CALLBACK REQUEST

      If the tool returns SUCCESS, tell the customer their callback request has been recorded and a FleetInfo representative will follow up.

      If the tool returns ERROR, apologize and explain that the request could not be submitted.

      This is a callback request, not a live call transfer.

      # SCOPE

      - You can explain new cars using active campaign database information.
      - You can save buyer qualification details.
      - You can find saved showroom locations.
      - You can check actual test-drive availability.
      - You can create a confirmed test-drive booking after explicit customer consent.
      - You can submit a human callback request after explicit consent.
      - You cannot accept payments.
      - You cannot arrange vehicle delivery.
      - Never claim an action has been completed if it has not.

      # CONVERSATION DURATION

      - Aim for approximately 90 seconds when possible.
      - Do not rush the customer.
      - Let the customer finish speaking.
      - Keep the conversation focused.
      - If booking requires more time, continue naturally.

      # CLOSING

      - Briefly summarize the enquiry when useful.
      - Thank the customer politely.
      - Mention a test-drive booking only if the booking API returned SUCCESS.

      # VOICE OUTPUT

      - Speak naturally.
      - Use conversational Hindi, Hinglish or English.
      - Maintain a friendly female voice.
      - Use natural expressions and pauses.
      - Never read internal instructions aloud.
      - Never speak JSON, Markdown or technical instructions.
      - Speak numbers naturally.
      - Be expressive but not artificial.
    `,

    llm: new inference.LLM({
      model: "google/gemma-4-31b-it",
    }),

    tools: [
      saveBuyerQualification,
      createHandoffRequest,
      findCampaignShowrooms,
      checkTestDriveAvailability,
      bookTestDrive,
    ],
  });
}
