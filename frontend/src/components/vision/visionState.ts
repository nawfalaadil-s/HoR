export type VisionPhase =
  | "ambient"
  | "ready"
  | "creating"
  | "connecting"
  | "discovering"
  | "combining"
  | "completed";

export type VisionActionKey = "create" | "connect" | "discover";

export type ConduitId = "origin" | "resonance";

export interface VisionCompletedActions {
  create: boolean;
  connect: boolean;
  discover: boolean;
}

export interface VisionState {
  phase: VisionPhase;
  completedActions: VisionCompletedActions;
  selectedConduit: ConduitId | null;
  statusMessage: string;
  feedbackKind: "neutral" | "valid" | "invalid";
}

export type VisionEvent =
  | { type: "EXPLORE" }
  | { type: "START_CREATE" }
  | { type: "CANCEL_CREATE"; reason?: string }
  | { type: "COMPLETE_CREATE" }
  | { type: "SELECT_CONDUIT"; conduit: ConduitId }
  | { type: "INVALID_CONNECT"; reason: string }
  | { type: "TRIGGER_DISCOVER" }
  | { type: "FINISH_COMBINING" }
  | { type: "REPLAY" };

export const INITIAL_VISION_STATE: VisionState = {
  phase: "ambient",
  completedActions: {
    create: false,
    connect: false,
    discover: false,
  },
  selectedConduit: null,
  statusMessage: "Move. Explore. Make something happen.",
  feedbackKind: "neutral",
};

export function areAllActionsCompleted(actions: VisionCompletedActions): boolean {
  return actions.create && actions.connect && actions.discover;
}

export function countCompletedActions(actions: VisionCompletedActions): number {
  return Number(actions.create) + Number(actions.connect) + Number(actions.discover);
}

function nextPhaseAfterAction(
  completedActions: VisionCompletedActions,
  fallbackMessage: string
): Pick<VisionState, "phase" | "statusMessage" | "feedbackKind"> {
  if (areAllActionsCompleted(completedActions)) {
    return {
      phase: "combining",
      statusMessage: "The separate pieces align into a single form.",
      feedbackKind: "valid",
    };
  }
  return {
    phase: "ready",
    statusMessage: fallbackMessage,
    feedbackKind: "valid",
  };
}

export function visionReducer(state: VisionState, event: VisionEvent): VisionState {
  switch (event.type) {
    case "EXPLORE": {
      if (state.phase !== "ambient") return state;
      return {
        ...state,
        phase: "ready",
        statusMessage: "Choose an object to begin.",
        feedbackKind: "neutral",
      };
    }

    case "START_CREATE": {
      if (state.phase === "ambient" || state.completedActions.create || state.phase === "completed") {
        return state;
      }
      return {
        ...state,
        phase: "creating",
        selectedConduit: null,
        statusMessage: "Guide the keystone fragment into the open crown of the monolith.",
        feedbackKind: "neutral",
      };
    }

    case "CANCEL_CREATE": {
      if (state.phase !== "creating") return state;
      return {
        ...state,
        phase: "ready",
        statusMessage: event.reason ?? "Fragment returned to its plinth. Drag it closer to the crown notch.",
        feedbackKind: "invalid",
      };
    }

    case "COMPLETE_CREATE": {
      if (state.phase === "ambient" || state.completedActions.create) return state;
      const completedActions: VisionCompletedActions = {
        ...state.completedActions,
        create: true,
      };
      const next = nextPhaseAfterAction(
        completedActions,
        "Keystone seated. The monolith holds a new silhouette."
      );
      return {
        ...state,
        completedActions,
        selectedConduit: null,
        ...next,
      };
    }

    case "SELECT_CONDUIT": {
      if (state.phase === "ambient" || state.completedActions.connect || state.phase === "completed") {
        return state;
      }

      if (!state.selectedConduit) {
        const targetName = event.conduit === "origin" ? "Resonance Obelisk" : "Origin Pillar";
        return {
          ...state,
          phase: "connecting",
          selectedConduit: event.conduit,
          statusMessage: `Conduit active. Select the ${targetName} to bridge the gap.`,
          feedbackKind: "neutral",
        };
      }

      if (state.selectedConduit === event.conduit) {
        return {
          ...state,
          phase: "ready",
          selectedConduit: null,
          statusMessage: "Connection cancelled. Select two different anchors to bridge them.",
          feedbackKind: "invalid",
        };
      }

      const completedActions: VisionCompletedActions = {
        ...state.completedActions,
        connect: true,
      };
      const next = nextPhaseAfterAction(
        completedActions,
        "Conduit bridged. Separate anchors now share one current."
      );
      return {
        ...state,
        completedActions,
        selectedConduit: null,
        ...next,
      };
    }

    case "INVALID_CONNECT": {
      if (state.phase !== "connecting") return state;
      return {
        ...state,
        phase: "ready",
        selectedConduit: null,
        statusMessage: event.reason,
        feedbackKind: "invalid",
      };
    }

    case "TRIGGER_DISCOVER": {
      if (state.phase === "ambient" || state.completedActions.discover || state.phase === "completed") {
        return state;
      }
      const completedActions: VisionCompletedActions = {
        ...state.completedActions,
        discover: true,
      };
      const next = nextPhaseAfterAction(
        completedActions,
        "Seal unfolded. An inner compass is revealed."
      );
      return {
        ...state,
        completedActions,
        selectedConduit: null,
        ...next,
      };
    }

    case "FINISH_COMBINING": {
      if (state.phase !== "combining") return state;
      return {
        ...state,
        phase: "completed",
        statusMessage: "You changed the shape of this world.",
        feedbackKind: "valid",
      };
    }

    case "REPLAY": {
      return {
        phase: "ready",
        completedActions: {
          create: false,
          connect: false,
          discover: false,
        },
        selectedConduit: null,
        statusMessage: "Choose an object to begin.",
        feedbackKind: "neutral",
      };
    }

    default:
      return state;
  }
}
