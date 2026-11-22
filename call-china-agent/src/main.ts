/*import {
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

    // Read room name dynamically because it may not be available yet.
    const getRoomName = () => ctx.room.name ?? "";

    // This value is updated after the phone participant connects.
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
            "Transcribe the exact spoken words. Do not translate.",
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
        voice: "ab88a5526b274cb39f3bc7771a95987f",
      }),

      turnHandling: {
        turnDetection: "stt",
        endpointing: {
          minDelay: 0,
        },
        interruption: {
          mode: "adaptive",
          minDuration: 800,
          minWords: 1,
          falseInterruptionTimeout: 2000,
          resumeFalseInterruption: true,
        },
      },

      vad: new inference.VAD({
        model: "silero",
        activationThreshold: 0.3,
      }),

      expressive: true,
    });

    await session.start({
      agent: createAgent({
        leadName,
        phoneNumber: outboundPhoneNumber,
        direction,

        // Both values are read when the tool actually executes.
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

    console.log("LiveKit room name:", getRoomName() || "Not available");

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

    session.generateReply({
      instructions:
        "Greet the customer briefly in Hindi. " +
        "Introduce yourself as FleetInfo ki AI assistant. " +
        "Then ask which car they want to buy. " +
        "Speak naturally and clearly. Keep the greeting short.",
      allowInterruptions: false,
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

// ELEVEN LABS AUDIO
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

    // ElevenLabs TTS configuration
    const elevenLabsTTS = new elevenlabs.TTS({
      apiKey: process.env.ELEVEN_API_KEY!,
      voiceId: "hRclHnAGI1PGQgXUYKsd",
      model: "eleven_flash_v2_5",
      voiceSettings: {
        stability: 0.5,
        similarity_boost: 0.75,
        speed: 1.0,
      },
    });

    const session = new voice.AgentSession({
      stt: new inference.STT({
        model: "assemblyai/universal-3-6-pro",

        modelOptions: {
          mode: "balanced",
          prompt:
            "This is an Indian car sales phone conversation. " +
            "The caller may speak Hindi, Hinglish, or Indian English. " +
            "Transcribe the exact spoken words. Do not translate.",
          min_turn_silence: 200,
          max_turn_silence: 1000,
          vad_threshold: 0.3,
        },
      }),

      keytermsOptions: {
        keyterms: ["LiveKit", "FleetInfo"],
        keytermDetection: {
          enabled: true,
        },
      },

      // ElevenLabs replaces Fish Audio
      tts: elevenLabsTTS,

      turnHandling: {
        turnDetection: "stt",
        endpointing: {
          minDelay: 0,
        },
        interruption: {
          mode: "adaptive",
          minDuration: 800,
          minWords: 1,
          falseInterruptionTimeout: 2000,
          resumeFalseInterruption: true,
        },
      },

      vad: new inference.VAD({
        model: "silero",
        activationThreshold: 0.3,
      }),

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

    session.generateReply({
      instructions:
        "Greet the customer briefly in Hindi. " +
        "Introduce yourself as FleetInfo ki AI assistant. " +
        "Then ask which car they want to buy. " +
        "Speak naturally and clearly. Keep the greeting short.",
      allowInterruptions: false,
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
        voice: "ab88a5526b274cb39f3bc7771a95987f",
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
