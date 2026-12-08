// LinkCortex agent layer: one orchestrator, one language model slot, five single-purpose agents.
// Each agent has one job and cannot do another agent's job:
//   Language model  : understands and phrases. It never picks the cause.
//   SensingAgent    : measures the network (real probes, or the labelled judge simulation).
//   DiagnosisAgent  : the only agent that decides the cause, through the rules in rules.js.
//   GuideAgent      : turns the chosen fault into one safe step in the customer's language.
//   VerifyAgent     : the only agent allowed to say "fixed", after a fresh measurement.
//   HandoffAgent    : packs a case into a QR with no personal data, and reads replies.
"use strict";

const LanguageModel = {
  // Prototype: on-device phrase matcher (understand.js). Android build: small on-device model behind the same call,
  // constrained to the closed intent list below.
  INTENTS: ["esim", "travel", "no_internet", "slow", "wifi", "apps_only"],
  understand(text) {
    const r = understand(text);
    r.all = r.all.filter((i) => this.INTENTS.includes(i)); // closed list: anything else is dropped
    return r;
  },
  phrase(fault, lang) { return fault.step[lang]; }
};

const SensingAgent = { run: () => measure() };
const DiagnosisAgent = { run: (evidence) => decide(evidence) };
const GuideAgent = { run: (decision, lang) => LanguageModel.phrase(decision.fault, lang) };
const VerifyAgent = { async run() { const e = await SensingAgent.run(); return { evidence: e, fixed: verified(e) }; } };
const HandoffAgent = {
  pack(state) {
    const e = state.lastEvidence, d = state.lastDecision;
    return {
      k: "LC1", id: Math.random().toString(36).slice(2, 8).toUpperCase(), lang: state.lang,
      said: state.userText.slice(0, 140), intent: state.understood && state.understood.all,
      ev: { on: e.online, ty: e.type, ip: e.ipReach, dn: e.nameReach, rtt: e.rttMs, sim: e.simulated },
      cause: d.fault.id, conf: d.confidence, tried: state.tried
    };
  }
};

// The orchestrator runs the loop: understand -> sense -> diagnose -> guide. Verify and handoff are called by the user's next action.
const Orchestrator = {
  async diagnose(text, lang) {
    const understood = LanguageModel.understand(text);
    const evidence = await SensingAgent.run();
    evidence.intent = understood.intent;
    const decision = DiagnosisAgent.run(evidence);
    const step = GuideAgent.run(decision, understood.lang || lang);
    return { understood, evidence, decision, step };
  },
  verify: () => VerifyAgent.run(),
  handoff: (state) => HandoffAgent.pack(state)
};
