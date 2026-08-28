# 🤖 THANXIE AI v2.0

> **Smart • Social • AI • Community — a professional, modular WhatsApp assistant built for the official Meta WhatsApp Business Platform.**

![THANXIE AI](assets/branding/thanxie-default.png)

**Developed by THANXIE DEV** • **+26371293759**

[![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Meta](https://img.shields.io/badge/WhatsApp-Cloud%20API-25D366?logo=whatsapp&logoColor=white)](https://developers.facebook.com/docs/whatsapp/cloud-api/)
[![Commands](https://img.shields.io/badge/commands-185-7c3aed)](docs/COMMANDS.md)
[![Tests](https://img.shields.io/badge/tests-10%2F10-16a34a)](tests/)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## ✨ What is THANXIE AI?

THANXIE AI is a multi-user WhatsApp platform with **185 registered command handlers**, dynamic menus, self-service registration, community features, moderation, AI, media processing, premium controls and centralized branding.

It is designed as a platform rather than a one-off bot. Commands are discovered from the registry, grouped into category menus and permission-checked at runtime.

## 🔐 Official Meta architecture

THANXIE AI uses the official Meta WhatsApp Business Platform / Cloud API.

**No Baileys. No WhatsApp Web. No QR pairing. No fake pairing codes. No WhatsApp OTP collection.**

User identity is the WhatsApp identity supplied by Meta.

The project can use the current official Groups API when the deployed Meta account is eligible and the required capability is enabled. Join requests, participant webhooks and group metadata are capability-gated rather than simulated.

## ❤️ Brand identity

The supplied sunset Tom & Jerry heart artwork is the default THANXIE AI visual identity:

`assets/branding/thanxie-default.png`

Every command response is routed through the branded-card sender. The active brand media is uploaded to Meta when necessary and reused for future cards. Owner-only branding commands can change the active image without editing source code.

### Owner branding

```text
.setbotimage
.branding
.brandingstatus
.previewbranding
.resetbranding
```

## 📚 185-command platform

Current registry:

| Category | Count |
|---|---:|
| System | 10 |
| Registration | 6 |
| AI | 15 |
| Content | 12 |
| Fun | 15 |
| Utilities | 15 |
| Media | 11 |
| Moderation | 29 |
| Community | 13 |
| Pino Pino | 6 |
| Economy | 11 |
| Giveaways | 5 |
| Automation | 8 |
| Premium | 6 |
| Admin | 6 |
| Owner | 17 |
| **Total** | **185** |

Every registry entry has a live handler path and is covered by the command-coverage test.

## 📋 Dynamic menu

```text
.menu
.menu ai
.menu moderation
.menu media
.menu pinoPino
.menu premium
.help <command>
.searchcommand <term>
.commands
```

The main menu shows every category and its command count. Category menus show every command in pages of 20 so the bot stays readable inside WhatsApp.

## 🛡️ Moderation

Core protection:

```text
.antisticker
.antiimage
.antivoicenote
.antimention
.antilink
.antivideo
.antiaudio
.antispam
.antiviewonce
.antidelete
.antibad
```

Additional moderation:

```text
.warn
.warnings
.unwarn
.mute
.unmute
.ban
.unban
.rules
.setrules
.badword
.moderation
.autoapprove
```

### Link policy

When anti-link protection is enabled, THANXIE detects the link, records a warning, tags the user, and sends the current group rules.

The bot **never claims a message was deleted unless Meta exposes that operation for the deployed capability**.

### Bad-word / harmful-content protection

THANXIE combines an obfuscation-resistant local lexicon with optional OpenAI `omni-moderation-latest` text/image moderation when `OPENAI_MODERATION_ENABLED=true`. This gives the group a broader safety layer than a fixed list of swear words alone.

## 👋 New-member onboarding

Supported participant events trigger **two separate branded messages**:

1. **Welcome + rules** — tags the new member, shows the group description when available and displays the rules.
2. **Introduction + admin show-off** — tags the member, lists admins when the API exposes admin information, and asks the new member to introduce themselves.

After onboarding, THANXIE posts updated group statistics including the current member count, joins and leaves.

When a supported member-leave event is received, THANXIE sends a branded farewell, tags the departing member when supported, and highlights the updated membership statistics.

## 🤝 Auto-approve join requests

`.autoapprove on/off` is connected to the official Meta Groups API join-request workflow. It is enabled only when the account/API capability is configured.

No unofficial group-management fallback is used.

## ❤️ Pino Pino

```text
.pinopino
.pinopino-add
.pinopino-remove
.pinopino-list
.pinopino-info
.pinopino-suggest
```

Initial owner entries:

- **Lil gangstar** — friend
- **Lil modecai** — **brother**

The owner can add other Pino Pino people manually. Suggestions use only interaction data THANXIE legitimately receives; the bot does not inspect private chats or personal contacts.

## 🌍 Language & slang

Supported onboarding languages include English, Shona, Ndebele, French, Portuguese, Spanish, Swahili and Zulu.

The owner's preferred style is:

**Ghana + Naija + Nigerian Pidgin**

Users can independently choose their own language and slang style.

## 🎨 Media pipeline

Inbound and outbound WhatsApp media uses Meta's official media endpoints.

Supported media types include:

- image
- video
- audio
- document
- sticker

Image transformations use server-side processing and are then uploaded to Meta for delivery. No WhatsApp Web media automation is used.

Media generation quotas:

- Free: **10 generations/day/command**
- Premium: **50 generations/day/command**
- Owner: **Unlimited**

```text
.mediaquota
```

## 🧠 AI and utility APIs

Optional AI responses use the official OpenAI Responses API when configured:

```env
AI_PROVIDER=openai
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-5.6-luna
```

Utility integrations include Open-Meteo for weather/geocoding, Frankfurter for currency conversion and DictionaryAPI for definitions.

## 📝 Self-service registration

Registration is restricted to the configured official registration group:

```text
.register
   ↓
Terms
   ↓
Language
   ↓
Profile
   ↓
REGISTERED
   ↓
.menu
```

`REGISTRATION_GROUP_ID` is mandatory for production registration. The invite URL is only an onboarding link; enforcement uses the actual Meta group ID.

## 🎨 Branded response cards

Command responses, moderation warnings, registration responses, status, premium locks, shutdown notices, welcome/farewell messages and group statistics are routed through the same THANXIE AI visual identity.

Examples include:

```text
╭─── ACCESS DENIED ───╮
║ MEDIA TOOLS: LOCKED ║
╰━━━━━━━━━━╯
```

```text
╭─── THANXIE AI STATUS ───╮
║ STATUS: ONLINE 🟢       ║
║ PROTECT MODE: ACTIVE 🛡️ ║
║ LIBRARY: Meta Muse Spark║
║ UPTIME: 24/7            ║
║ DEV: THANXIE DEV🙃      ║
╰━━━━━━━━━━━━━━━━╯
```

## 🚀 Quick start

```bash
cp .env.example .env
npm install
npm run check
npm test
npm start
```

Expose `/webhook` over HTTPS and configure the Meta webhook verification/signature settings.

## 📁 Project structure

```text
THANXIE-AI/
├── src/
│   ├── commands/
│   ├── handlers/
│   ├── middleware/
│   ├── services/
│   │   ├── commands/
│   │   ├── meta/
│   │   ├── ai/
│   │   ├── translation/
│   │   ├── moderation/
│   │   ├── registration/
│   │   ├── premium/
│   │   ├── community/
│   │   ├── branding/
│   │   ├── welcome/
│   │   ├── scheduler/
│   │   ├── rateLimiter/
│   │   └── pinoPino/
│   ├── database/
│   └── locales/
├── assets/
├── config/
├── docs/
├── tests/
├── .github/
├── Dockerfile
├── docker-compose.yml
├── package.json
└── README.md
```

## 📖 Documentation

- [Installation](docs/INSTALLATION.md)
- [Meta setup](docs/META-SETUP.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Commands](docs/COMMANDS.md)
- [GitHub release checklist](GITHUB-RELEASE.md)

## 🔒 Security

Never commit `.env`, access tokens, database files or private credentials. See [SECURITY.md](SECURITY.md).

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## 📜 License

MIT — see [LICENSE](LICENSE).
