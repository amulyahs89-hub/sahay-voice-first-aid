# Sahay Voice First Aid

Build a mobile-first web app called "Sahay", a voice-first emergency helper. The whole app must work by speaking. Buttons exist only as backup.



PROBLEM

In emergencies like road accidents, medical attacks, or safety threats, people panic, their hands shake or are injured, and unlocking a phone, opening apps, and typing wastes critical minutes.



CORE FLOW

1. Home screen: one huge pulsing microphone button and the text "Say 'Help' to start". Dark, high-contrast, calm design with very large text.

2. Use the Web Speech API for speech recognition. When the user says "Help", "Emergency" or "Bachao", immediately start the emergency flow.

3. Ask by voice (speech synthesis, calm tone): "I'm here. What happened?" The user can say things like "accident", "heart attack", "bleeding", "I feel unsafe" or "someone fainted".

4. Detect the emergency type from keywords and respond with short, spoken, step-by-step first-aid guidance, one step at a time. After each step, wait for "next" or "done". Cover at least: bleeding, CPR, choking, fainting, burns, and personal safety.

5. In parallel, capture the live location with the Geolocation API. Show a "Send alert" panel that opens pre-filled SMS and WhatsApp links to saved emergency contacts with a Google Maps link, plus one-tap call buttons for 112 and 108 (ambulance).

6. Let the user say "Call ambulance" or "Alert my family" to trigger these actions.



FEATURES

- Setup screen to save 2-3 emergency contacts (name and number) in local storage.

- A live transcript showing what the app heard, so the user can confirm.

- A large "Stop" voice command and a visible stop button.

- A calming mode: if the user says "I'm scared", guide a slow breathing exercise by voice.

- Works offline for first-aid steps (store them in the app).



UX RULES

- Mobile-first, large touch targets (min 64px), minimal text, no menus during an emergency.

- Always show the app state: Listening, Speaking, or Alerting.

- If the microphone is blocked or speech isn't supported, show a clear fallback with big emergency-type buttons.



TECH

Single-page app in HTML, CSS and JavaScript (or React). No backend needed. Add a "Demo mode" that simulates the alert so judges can test without sending real messages.



Make it polished, fast and reliable. Prioritize the voice flow working end to end.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c02f08d0-4657-4391-8cf9-a0a77e9a3d21).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
