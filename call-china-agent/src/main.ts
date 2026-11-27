
//ELEVEN LAB
/*
import {
  ServerOptions,
  cli,
  defineAgent,
  inference,
  voice,
} from "@livekit/agents";

import * as elevenlabs from "@livekit/agents-plugin-elevenlabs";

import {
  EnhancerModel,
  audioEnhancement,
} from "@livekit/plugins-ai-coustics";

import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { createAgent } from "./agent.ts";

dotenv.config({ path: ".env.local" });

export default defineAgent({
  entry: async (ctx) => {
    const callStartedAt = new Date();

    let jobMetadata: {
      direction?: string;
      phone_number?: string;
      lead_name?: string;
    } = {};

    try {
      const metadataText = ctx.job.metadata;

      if (metadataText) {
        jobMetadata = JSON.parse(metadataText);
      }
    } catch (error) {
      console.error("Invalid job metadata:", error);
    }

    const direction: "inbound" | "outbound" =
      jobMetadata.direction === "outbound"
        ? "outbound"
        : "inbound";

    const outboundPhoneNumber =
      typeof jobMetadata.phone_number === "string"
        ? jobMetadata.phone_number
        : "";

    const leadName =
      typeof jobMetadata.lead_name === "string"
        ? jobMetadata.lead_name.trim().slice(0, 80)
        : "";

    const getRoomName = () => ctx.room.name ?? "";

    let callerNumber = outboundPhoneNumber;

    console.log("Call direction:", direction);
    console.log("Lead name available:", Boolean(leadName));

    // ==========================================
    // ELEVENLABS TTS
    // ==========================================

    const elevenApiKey = process.env.ELEVEN_API_KEY;

    if (!elevenApiKey) {
      throw new Error("ELEVEN_API_KEY is missing.");
    }

    const elevenLabsTTS = new elevenlabs.TTS({
      apiKey: elevenApiKey,
      voiceId: "hRclHnAGI1PGQgXUYKsd",
      model: "eleven_flash_v2_5",

      voiceSettings: {
        stability: 0.5,
        similarity_boost: 0.75,
        speed: 1.0,
      },
    });

    // ==========================================
    // AGENT SESSION
    // ==========================================

    const session = new voice.AgentSession({
      stt: new inference.STT({
        model: "assemblyai/universal-3-6-pro",

        modelOptions: {
          mode: "balanced",

          prompt:
            "This is an Indian car sales phone conversation. " +
            "The caller may speak Hindi, Hinglish, or Indian English. " +
            "Transcribe exact spoken words. Do not translate.",

          min_turn_silence: 200,
          max_turn_silence: 500,
          vad_threshold: 0.3,
        },
      }),

      keytermsOptions: {
        keyterms: ["LiveKit", "FleetInfo"],

        keytermDetection: {
          enabled: true,
        },
      },

      // ElevenLabs TTS
      tts: elevenLabsTTS,

      // Voice activity detection
      vad: new inference.VAD({
        model: "silero",
        activationThreshold: 0.3,
      }),

      // Advanced interruption handling
      turnHandling: {
        turnDetection: "stt",

        interruption: {
          enabled: true,
          mode: "adaptive",
          minDuration: 350,
          minWords: 0,
          falseInterruptionTimeout: 1200,
          resumeFalseInterruption: true,
        },

        // Faster speech preparation
        preemptiveGeneration: {
          preemptiveTts: true,
        },
      },

      expressive: true,
    });

    // ==========================================
    // START SESSION
    // ==========================================

    await session.start({
      agent: createAgent({
        leadName,
        phoneNumber: outboundPhoneNumber,
        direction,

        getRoomName,
        getCallerNumber: () => callerNumber,
      }),

      room: ctx.room,

      inputOptions: {
        noiseCancellation: audioEnhancement({
          model: EnhancerModel.QuailVfS,
        }),
      },
    });

    await ctx.connect();

    const participant = await ctx.waitForParticipant();

    callerNumber =
      participant.attributes?.["sip.phoneNumber"] ||
      outboundPhoneNumber ||
      "";

    console.log(
      "Phone participant connected:",
      callerNumber ? "Number available" : "Number unavailable"
    );

    console.log(
      "LiveKit room name:",
      getRoomName() || "Not available"
    );

    // ==========================================
    // CALL HISTORY & TRANSCRIPT
    // ==========================================

    ctx.addShutdownCallback(async () => {
      try {
        const history = session.history;

        const transcript = history.items.flatMap((item) => {
          if (!("role" in item) || !("textContent" in item)) {
            return [];
          }

          if (
            item.role !== "user" &&
            item.role !== "assistant"
          ) {
            return [];
          }

          const content =
            typeof item.textContent === "string"
              ? item.textContent
              : "";

          if (!content.trim()) {
            return [];
          }

          return [
            {
              role: item.role,
              content,
            },
          ];
        });

        const endedAt = new Date();

        const apiUrl = process.env.CALL_HISTORY_API_URL;
        const secret = process.env.CALL_HISTORY_SECRET;

        if (!apiUrl || !secret) {
          console.error(
            "Call history environment variables missing"
          );
          return;
        }

        const response = await fetch(
          `${apiUrl.replace(/\/+$/, "")}/api/calls/sync`,
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json",
              "x-call-history-secret": secret,
            },

            body: JSON.stringify({
              roomName: getRoomName(),
              callerNumber,
              direction,
              status: "completed",
              startedAt: callStartedAt.toISOString(),
              endedAt: endedAt.toISOString(),
              transcript,
            }),

            signal: AbortSignal.timeout(10000),
          }
        );

        if (!response.ok) {
          const errorText = await response.text();

          throw new Error(
            `Backend returned ${response.status}: ${errorText}`
          );
        }

        console.log("Call history saved successfully!");
        console.log("Call direction:", direction);
        console.log("Transcript messages:", transcript.length);

      } catch (error) {
        console.error("Call history save failed:", error);
      }
    });

    // ==========================================
    // CALL OPENING
    // ==========================================

    const openingInstructions =
      direction === "outbound"
        ? `
          Ask this permission question first:

          "${
            leadName
              ? `Hello ${leadName}!`
              : "Hello ji!"
          } Kya aap abhi free hain? Main aapse bas 2 minute baat kar sakti hoon?"

          Do not introduce yourself or ask about cars yet.

          Wait for the customer's response.
        `
        : `
          Greet the customer in Hindi.

          ${
            leadName
              ? `Start with Hello ${leadName}, namaste!`
              : "Start with a polite Hindi greeting."
          }

          Introduce yourself as FleetInfo ki AI assistant.

          Ask which car they want to know about.
        `;

    session.generateReply({
      instructions: openingInstructions,
      allowInterruptions: true,
    });
  },
});

cli.runApp(
  new ServerOptions({
    agent: fileURLToPath(import.meta.url),
    agentName: "my-agent",
    initializeProcessTimeout: 60_000,
  })
);
*/







//FISH AUDIO
/*
import {
  ServerOptions,
  cli,
  defineAgent,
  inference,
  voice,
} from "@livekit/agents";

import {
  EnhancerModel,
  audioEnhancement,
} from "@livekit/plugins-ai-coustics";

import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { createAgent } from "./agent.ts";

dotenv.config({ path: ".env.local" });

export default defineAgent({
  entry: async (ctx) => {
    const callStartedAt = new Date();

    let jobMetadata: {
      direction?: string;
      phone_number?: string;
      lead_name?: string;
    } = {};

    try {
      const metadataText = ctx.job.metadata;

      if (metadataText) {
        jobMetadata = JSON.parse(metadataText);
      }
    } catch (error) {
      console.error("Invalid job metadata:", error);
    }

    const direction: "inbound" | "outbound" =
      jobMetadata.direction === "outbound"
        ? "outbound"
        : "inbound";

    const outboundPhoneNumber =
      typeof jobMetadata.phone_number === "string"
        ? jobMetadata.phone_number
        : "";

    const leadName =
      typeof jobMetadata.lead_name === "string"
        ? jobMetadata.lead_name.trim().slice(0, 80)
        : "";

    const getRoomName = () => ctx.room.name ?? "";

    let callerNumber = outboundPhoneNumber;

    console.log("Call direction:", direction);
    console.log("Lead name available:", Boolean(leadName));

    const session = new voice.AgentSession({
      stt: new inference.STT({
        model: "assemblyai/universal-3-6-pro",

        modelOptions: {
          mode: "balanced",

          prompt:
            "This is an Indian car sales phone conversation. " +
            "The caller may speak Hindi, Hinglish, or Indian English. " +
            "Transcribe exact spoken words. Do not translate.",

          min_turn_silence: 200,
          max_turn_silence: 500,
          vad_threshold: 0.3,
        },
      }),

      keytermsOptions: {
        keyterms: ["LiveKit", "FleetInfo"],

        keytermDetection: {
          enabled: true,
        },
      },

      tts: new inference.TTS({
        model: "fishaudio/s2.1-pro",
        voice: "7a4c9d3233a5477b828a7f56d4c4a66a",
    modelOptions: {
    speed: 0.85,
  },
      }),

      vad: new inference.VAD({
        model: "silero",
        activationThreshold: 0.3,
      }),

      turnHandling: {
        turnDetection: "stt",

        interruption: {
          enabled: true,
          mode: "adaptive",
          minDuration: 350,
          minWords: 0,
          falseInterruptionTimeout: 1200,
          resumeFalseInterruption: true,
        },

        preemptiveGeneration: {
          preemptiveTts: true,
        },
      },

      expressive: true,
    });

    await session.start({
      agent: createAgent({
        leadName,
        phoneNumber: outboundPhoneNumber,
        direction,
        getRoomName,
        getCallerNumber: () => callerNumber,
      }),

      room: ctx.room,

      inputOptions: {
        noiseCancellation: audioEnhancement({
          model: EnhancerModel.QuailVfS,
        }),
      },
    });

    await ctx.connect();

    const participant = await ctx.waitForParticipant();

    callerNumber =
      participant.attributes?.["sip.phoneNumber"] ||
      outboundPhoneNumber ||
      "";

    console.log(
      "Phone participant connected:",
      callerNumber ? "Number available" : "Number unavailable"
    );

    console.log(
      "LiveKit room name:",
      getRoomName() || "Not available"
    );

    ctx.addShutdownCallback(async () => {
      try {
        const history = session.history;

        const transcript = history.items.flatMap((item) => {
          if (!("role" in item) || !("textContent" in item)) {
            return [];
          }

          if (
            item.role !== "user" &&
            item.role !== "assistant"
          ) {
            return [];
          }

          const content =
            typeof item.textContent === "string"
              ? item.textContent
              : "";

          if (!content.trim()) {
            return [];
          }

          return [
            {
              role: item.role,
              content,
            },
          ];
        });

        const endedAt = new Date();

        const apiUrl = process.env.CALL_HISTORY_API_URL;
        const secret = process.env.CALL_HISTORY_SECRET;

        if (!apiUrl || !secret) {
          console.error(
            "Call history environment variables missing"
          );
          return;
        }

        const response = await fetch(
          `${apiUrl.replace(/\/+$/, "")}/api/calls/sync`,
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json",
              "x-call-history-secret": secret,
            },

            body: JSON.stringify({
              roomName: getRoomName(),
              callerNumber,
              direction,
              status: "completed",
              startedAt: callStartedAt.toISOString(),
              endedAt: endedAt.toISOString(),
              transcript,
            }),

            signal: AbortSignal.timeout(10000),
          }
        );

        if (!response.ok) {
          const errorText = await response.text();

          throw new Error(
            `Backend returned ${response.status}: ${errorText}`
          );
        }

        console.log("Call history saved successfully!");
        console.log("Call direction:", direction);
        console.log("Transcript messages:", transcript.length);
      } catch (error) {
        console.error("Call history save failed:", error);
      }
    });

    const openingInstructions =
      direction === "outbound"
        ? `
          Ask this permission question first:

          "${
            leadName
              ? `Hello ${leadName}!`
              : "Hello ji!"
          } Kya aap abhi free hain? Main aapse bas 2 minute baat kar sakti hoon?"

          Do not introduce yourself or ask about cars yet.
          Wait for the customer response.
        `
        : `
          Greet the customer in Hindi.
          Introduce yourself as FleetInfo ki AI assistant.
          Ask which car they want to know about.
        `;

    session.generateReply({
      instructions: openingInstructions,
      allowInterruptions: true,
    });
  },
});

cli.runApp(
  new ServerOptions({
    agent: fileURLToPath(import.meta.url),
    agentName: "my-agent",
    initializeProcessTimeout: 60_000,
  })
);
*/

//CALLING_TIME CHANGE


import {
  ServerOptions,
  cli,
  defineAgent,
  inference,
  voice,
} from "@livekit/agents";

import {
  EnhancerModel,
  audioEnhancement,
} from "@livekit/plugins-ai-coustics";

import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { createAgent } from "./agent.ts";

dotenv.config({ path: ".env.local" });

export default defineAgent({
  entry: async (ctx) => {
    const callStartedAt = new Date();

    let jobMetadata: {
      direction?: string;
      phone_number?: string;
      lead_name?: string;
    } = {};

    try {
      const metadataText = ctx.job.metadata;

      if (metadataText) {
        jobMetadata = JSON.parse(metadataText);
      }
    } catch (error) {
      console.error("Invalid job metadata:", error);
    }

    const direction: "inbound" | "outbound" =
      jobMetadata.direction === "outbound"
        ? "outbound"
        : "inbound";

    const outboundPhoneNumber =
      typeof jobMetadata.phone_number === "string"
        ? jobMetadata.phone_number
        : "";

    const leadName =
      typeof jobMetadata.lead_name === "string"
        ? jobMetadata.lead_name.trim().slice(0, 80)
        : "";

    const getRoomName = () => ctx.room.name ?? "";

    let callerNumber = outboundPhoneNumber;

    console.log("Call direction:", direction);
    console.log("Lead name available:", Boolean(leadName));

    // ==========================================
    // STT CONFIGURATION - LOW LATENCY
    // ==========================================

    const stt = new inference.STT({
      model: "assemblyai/universal-3-6-pro",

      modelOptions: {
        mode: "min_latency",

        prompt:
          "Indian car sales phone conversation. " +
          "Hindi, Hinglish and Indian English. " +
          "Transcribe exact spoken words. Do not translate.",

        min_turn_silence: 200,
        max_turn_silence: 500,
        vad_threshold: 0.3,
      },
    });

    // ==========================================
    // TTS CONFIGURATION - FISH AUDIO
    // ==========================================

    const tts = new inference.TTS({
      model: "fishaudio/s2.1-pro",

      voice: "7a4c9d3233a5477b828a7f56d4c4a66a",

      modelOptions: {
        latency: "low",
        speed: 1.0,
      },
    });

    // ==========================================
    // AGENT SESSION
    // ==========================================

    const session = new voice.AgentSession({
      stt,

      keytermsOptions: {
        keyterms: ["LiveKit", "FleetInfo"],

        keytermDetection: {
          enabled: true,
        },
      },

      tts,

      vad: new inference.VAD({
        model: "silero",
        activationThreshold: 0.3,
      }),

      turnHandling: {
        turnDetection: "stt",

        endpointing: {
          minDelay: 0,
        },

        interruption: {
          enabled: true,
          mode: "adaptive",
          minDuration: 350,
          minWords: 0,
          falseInterruptionTimeout: 1200,
          resumeFalseInterruption: true,
        },

        preemptiveGeneration: {
          preemptiveTts: true,
        },
      },

      expressive: true,
    });

    // ==========================================
    // START SESSION
    // ==========================================

    await session.start({
      agent: createAgent({
        leadName,
        phoneNumber: outboundPhoneNumber,
        direction,
        getRoomName,
        getCallerNumber: () => callerNumber,
      }),

      room: ctx.room,

      inputOptions: {
        noiseCancellation: audioEnhancement({
          model: EnhancerModel.QuailVfS,
        }),
      },
    });

    await ctx.connect();

    const participant = await ctx.waitForParticipant();

    callerNumber =
      participant.attributes?.["sip.phoneNumber"] ||
      outboundPhoneNumber ||
      "";

    console.log(
      "Phone participant connected:",
      callerNumber ? "Number available" : "Number unavailable"
    );

    console.log(
      "LiveKit room name:",
      getRoomName() || "Not available"
    );

    // ==========================================
    // CALL HISTORY SYNC
    // ==========================================

    ctx.addShutdownCallback(async () => {
      try {
        const history = session.history;

        const transcript = history.items.flatMap((item) => {
          if (!("role" in item) || !("textContent" in item)) {
            return [];
          }

          if (
            item.role !== "user" &&
            item.role !== "assistant"
          ) {
            return [];
          }

          const content =
            typeof item.textContent === "string"
              ? item.textContent
              : "";

          if (!content.trim()) {
            return [];
          }

          return [
            {
              role: item.role,
              content,
            },
          ];
        });

        const endedAt = new Date();

        const apiUrl = process.env.CALL_HISTORY_API_URL;
        const secret = process.env.CALL_HISTORY_SECRET;

        if (!apiUrl || !secret) {
          console.error(
            "Call history environment variables missing"
          );
          return;
        }

        const response = await fetch(
          `${apiUrl.replace(/\/+$/, "")}/api/calls/sync`,
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json",
              "x-call-history-secret": secret,
            },

            body: JSON.stringify({
              roomName: getRoomName(),
              callerNumber,
              direction,
              status: "completed",
              startedAt: callStartedAt.toISOString(),
              endedAt: endedAt.toISOString(),
              transcript,
            }),

            signal: AbortSignal.timeout(10000),
          }
        );

        if (!response.ok) {
          const errorText = await response.text();

          throw new Error(
            `Backend returned ${response.status}: ${errorText}`
          );
        }

        console.log("Call history saved successfully!");
        console.log("Call direction:", direction);
        console.log("Transcript messages:", transcript.length);
      } catch (error) {
        console.error("Call history save failed:", error);
      }
    });

    // ==========================================
    // INITIAL GREETING
    // ==========================================

    const openingInstructions =
      direction === "outbound"
        ? `
          Ask this permission question first:

          "${
            leadName
              ? `Hello ${leadName}!`
              : "Hello ji!"
          } Kya aap abhi free hain? Main aapse bas 2 minute baat kar sakti hoon?"

          Do not introduce yourself or ask about cars yet.
          Wait for the customer response.
        `
        : `
          Greet the customer in Hindi.
          Introduce yourself as FleetInfo ki AI assistant.
          Ask which car they want to know about.
        `;

    session.generateReply({
      instructions: openingInstructions,
      allowInterruptions: true,
    });
  },
});

cli.runApp(
  new ServerOptions({
    agent: fileURLToPath(import.meta.url),
    agentName: "my-agent",
    initializeProcessTimeout: 60_000,
  })
);
