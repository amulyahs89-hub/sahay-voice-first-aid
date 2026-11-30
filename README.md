

# Sahay

Sahay is a voice-first emergency helper. In an emergency you say "Help" and the app starts talking you through what to do, one step at a time, while it gets your location ready to send to the people you trust.

## Why I made this
When something goes wrong, like an accident, a sudden labour, or feeling unsafe, people panic. Shaking hands, a locked phone and a typing screen cost minutes you don't have. I wanted something you can use by just speaking.

## What it does
- Starts when you say "Help", "Emergency" or "Bachao"
- Asks what happened and gives spoken first-aid steps for bleeding, CPR, choking, fainting, burns and labour
- Says one step at a time and waits for you to say "next" or "done"
- Gets your live location and prepares SMS/WhatsApp alerts for your saved contacts
- Quick calling for 112 and 108
- Demo mode, so you can try it without sending real alerts

## How to try it
1. Open the app in Chrome
2. Tap the mic once and allow microphone and location access
3. Say "Help"

To run it locally:
npm install
npm run dev

## Tech
React and TypeScript, using the browser's built-in speech recognition, speech synthesis and geolocation. No backend, no API keys.

## Limits
Speech recognition can struggle in loud places, so there are backup buttons. Sahay supports emergency services and does not replace them.

## Built with
Lovable, for the first version of the app.
