# J.A.R.V.I.S. M0 — Command Center V0.1

Cyan holographic HUD theme · layered Three.js core · Hindi + English interaction · local demo brain.

## Requirements
- Android phone with Termux and Chrome (or another modern browser)
- Internet for the Three.js and Google Fonts CDN on first load
- WebGL enabled for the 3D core
- Microphone permission only if you choose voice input; speech recognition support varies by browser

## Run in Termux
```bash
pkg update -y
pkg install python -y
termux-setup-storage
cd ~/storage/shared
mkdir -p JARVIS
```
Extract the ZIP into `JARVIS`, then:
```bash
cd ~/storage/shared/JARVIS/JARVIS_M0
python -m http.server 8080 --bind 127.0.0.1
```
Open Chrome:
`http://127.0.0.1:8080`

If you extracted the contents directly into `JARVIS`, run the server from that folder instead.

## Test checklist
1. Confirm the page loads and the cyan 3D core appears.
2. Tap each sidebar item; verify the panel title changes.
3. Try `Hello`, `What time is it?`, `System status`, `What can you do?`.
4. Open Memory Vault and confirm messages appear.
5. Test Clear Local Memory; confirm after the prompt.
6. Tap microphone and grant permission only if you want to test voice. If unavailable, use text.
7. Check that Vision and Robotics clearly say not connected.
8. Rotate the phone and check responsive layout.

## Troubleshooting
- Blank page / import error: check internet, exact folder structure, and use the local server URL (not `file://`).
- 3D not appearing: update Chrome, enable WebGL, disable battery saver if it blocks rendering; CSS fallback orb should remain visible.
- Voice unavailable: browser speech recognition is not universally supported. Text input remains available.
- Port busy: use `python -m http.server 8081 --bind 127.0.0.1` and open port 8081.

## Honest scope
This is M0: a working interface and small local command demo, not a full AI assistant. It does not connect to cloud AI, access the camera, control Android apps, or control a robot. Browser localStorage stores demo conversation on this device/browser only.

## M0.2 visual upgrade\n- Layered 3D core with orbit rings, particles, glow and rotating wireframe.\n- Holographic HUD grid, floating telemetry labels and scan lighting.\n- Immersive view toggle in the top bar.\n- The effect is a screen-based holographic-style UI, not a physical floating hologram.\n
## V0.2
Boot sequence, upgraded 3D core, AI Core, Engineering Lab and Settings panels. Fixed app.js syntax error and memory reappearing after clear.
