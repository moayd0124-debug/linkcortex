<div align="center">

<img src="app/icon.svg" width="88" alt="LinkCortex logo">

# LinkCortex

**To fix your internet, you need the internet. Not anymore.**

An offline telecom engineer on the customer's phone: it understands the complaint, measures the evidence,
lets checked rules pick the cause and one safe step, **proves the fix on the live network**, and, when it cannot fix it,
hands the case to any connected phone by QR, with no personal data.

Telethon 2026 · Track 2: Facilitating Customer Service

**[Try it on your phone](https://moayd0124-debug.github.io/linkcortex/app/)** · **[2-minute video](media/LinkCortex_explainer.mp4)** · **[Pitch deck](media/LinkCortex_Telethon.pptx)**

</div>

---

## The problem
When mobile data fails, the customer also loses the app, the chat and the help pages that could fix it.
Visitors with a new eSIM, pilgrims, and anyone with a wrong setting are stuck exactly when they need help.
The only path left is a call centre queue, a shop visit, or giving up.

## What LinkCortex does
| Step | What happens | Who decides |
|---|---|---|
| 1. Understand | The customer types in Arabic, Gulf dialect or English ("وصلت المطار وما فيه نت") | Understanding layer (intent matcher now; on-device small language model in the Android build) |
| 2. Measure | The phone tests: attached to a network? Wi-Fi or cellular? Reach the internet **by IP** (1.1.1.1)? Reach it **by name** (DNS)? Delay, speed | Real measurements, on the device |
| 3. Decide | Seven auditable rules turn evidence into one cause, a confidence and **one safe step** | Rule engine, never the model |
| 4. Verify | The fix counts only when a fresh measurement passes | The network itself |
| 5. Hand off | If it cannot be fixed (operator outage, eSIM not provisioned), a QR case file goes to any connected phone; the answer comes back as a QR | Helper (friend, agent, support) |

![diagnosis](docs/img/diagnosis.jpg) ![QR case](docs/img/qr_case.jpg)

### Fault cards in this prototype
`DNS_BROKEN` · `DATA_OFF` (data off or wrong SIM) · `WIFI_NO_INTERNET` · `SLOW_LINK` · `OPERATOR_OUTAGE` · `ESIM_NOT_READY` · `OK`

The key signal: **reach by IP but not by name = DNS fault**. A browser can measure this with two requests to the same server,
one by address and one by name, with no special permission.

## Run it
No build step. Any static server works:

```bash
cd app
python -m http.server 4179
# open http://localhost:4179 , or http://<laptop-ip>:4179 on a phone on the same Wi-Fi
```

Open it once while online; the service worker then keeps the whole app on the phone, so it opens in airplane mode.
On Android Chrome: menu → *Add to Home screen* installs it like an app.

### Live demo with a judge
1. Open **Judge's box** and pick a hidden fault (every fault there is a labelled simulation, shown by an orange badge).
2. On **Customer**, type the complaint in your own words and tap *Diagnose*. The app sees only the evidence.
3. Tap *Verify*: it fails until the step is applied ("Apply the step" in the Judge's box), then it shows *Verified*.
4. Pick *Operator outage*: *Create QR case file* → a second phone opens **Connected helper**, scans, answers → the first phone scans the reply.
5. Choose **Real mode** to measure the actual network of the phone in the hall.

### Tests
```bash
node tests/test_rules.js   # 7 fault patterns + intent checks + verification rule
```

## Architecture: one small language model, five agents, one orchestrator
| Part | One job | Cannot |
|---|---|---|
| Language model (on device) | understand the complaint into a closed intent list; phrase the chosen step | pick the cause |
| Sensing agent | measure the network (reach by IP vs by name, link type, delay) | decide |
| Diagnosis agent | apply the 7 auditable rules; return cause, confidence and decision trace | invent a cause outside the rules |
| Guide agent | one safe step in the customer's language | give a list of risky steps |
| Verify agent | re-measure; the only agent allowed to say "fixed" | trust a button press |
| Handoff agent | QR case with no personal data; read the QR reply | include number, SIM identity or location |

The orchestrator (`app/agents.js`) runs understand → sense → diagnose → guide; verify and handoff follow the customer's action.
In this prototype the language-model slot is an on-device phrase matcher; the Android build puts a small on-device model behind the same interface.

```
 customer words ──► understand.js ──► intent ─┐
                                               ├─► rules.js (decide) ──► cause + 1 safe step ──► verify (re-measure)
 phone probes  ──► app.js measure() ─► evidence┘                                   │
                                                                                    └─► QR case (no personal data) ──► helper phone ──► QR reply
```
| File | Role |
|---|---|
| `app/agents.js` | Orchestrator and the five agents; the language-model slot with its closed intent list. |
| `app/rules.js` | Fault cards, the 7 rules, the verification rule. The decision path is shown to the user. |
| `app/understand.js` | Arabic/English intent matcher with Arabic normalisation. Same interface as the planned on-device model. |
| `app/app.js` | Probes, UI, QR case file and reply, camera scanner, Judge's box. |
| `app/sw.js` | Offline cache. Network probes bypass it on purpose. |
| `tests/test_rules.js` | Rule and intent tests. |

## Privacy
The case QR holds the complaint text (first 140 characters), the evidence, the cause and the steps tried.
It holds no phone number, SIM identity (IMSI/ICCID) or location. Nothing leaves the phone except the network probes to 1.1.1.1.

## Honest limits
- The prototype is a web app. A browser cannot read SIM slots, APN or the Private DNS setting directly; it infers them from evidence.
  The Android build reads them through the platform network APIs.
- The understanding layer here is a keyword and phrase matcher, not yet the on-device language model.
- Judge's box faults are simulations and are labelled on screen. *Real mode* measures the real network.
- eSIM cannot be activated without internet: LinkCortex diagnoses, guides and escalates.

## Roadmap
1. Android app: read data SIM, Private DNS, APN and roaming state; on-device model (e.g. Gemma 3n class) for dialect understanding.
2. Operator integration: QR case lands in the operator's ticket system; outage map answers automatically.
3. Pilot with one Saudi operator on travellers and new eSIM users; measure calls avoided and time to fix.

## Built with
Plain HTML, CSS and JavaScript. Open-source libraries: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT),
[jsQR](https://github.com/cozmo/jsQR) (Apache-2.0). AI coding assistants were used during the hackathon and are disclosed here, as the rules require.

## Media
`media/` holds the pitch deck and the 2-minute explainer. The 3D scenes are labelled concept visualisations, not product screens.
The narration voice was generated with Google Gemini text-to-speech. Rebuild: `deck/build_deck.py`, `video/cards.py`, `video/narration.py`, `video/compose.py`.

## License
MIT. See [LICENSE](LICENSE).
