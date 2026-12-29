/**
 * When a handed-over call (or any next step set from Log call) is not made, who hears about it and when.
 * Change the hours here to change the alerts.
 */
export const HANDOFF_RULES = {
  // Level 1: this many hours after the call was due, the person who must call and the person who asked are told.
  remindAfterHours: 2,
  // Level 2: this many hours after it was due, their managers are told that the customer may be lost.
  escalateAfterHours: 24,
  // Team check: people with calls waiting who have not used the CRM for this many days are flagged.
  inactiveDays: 3,
};
