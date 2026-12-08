// Run: node tests/test_rules.js  (checks every fault card against its evidence pattern)
const { decide, verified } = require("../app/rules.js");
const { understand } = require("../app/understand.js");
const cases = [
  ["DNS_BROKEN", { online: true, type: "cellular", ipReach: true, nameReach: false }],
  ["DATA_OFF", { online: false, type: "none", ipReach: false, nameReach: false }],
  ["WIFI_NO_INTERNET", { online: true, type: "wifi", ipReach: false, nameReach: false }],
  ["OPERATOR_OUTAGE", { online: true, type: "cellular", ipReach: false, nameReach: false }],
  ["SLOW_LINK", { online: true, type: "cellular", ipReach: true, nameReach: true, rttMs: 1400, downMbps: 0.2 }],
  ["ESIM_NOT_READY", { online: false, type: "none", ipReach: false, nameReach: false, intent: "esim" }],
  ["OK", { online: true, type: "cellular", ipReach: true, nameReach: true, rttMs: 60, downMbps: 20 }],
];
let fail = 0;
for (const [want, e] of cases) { const got = decide(e).fault.id; if (got !== want) { fail++; console.log("FAIL", want, "got", got); } else console.log("ok  ", want); }
const u = [["وصلت المطار وركبت شريحة إلكترونية وما فيه نت", "esim"], ["النت بطيء جدا", "slow"], ["no internet since I landed", "no_internet"]];
for (const [s, want] of u) { const got = understand(s).intent; if (got !== want) { fail++; console.log("FAIL intent", s, got); } else console.log("ok   intent", want); }
if (verified({ online: true, ipReach: true, nameReach: false })) { fail++; console.log("FAIL verify"); }
console.log(fail ? fail + " failed" : "all passed"); process.exit(fail ? 1 : 0);
