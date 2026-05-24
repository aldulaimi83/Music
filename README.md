# Youooo Music Control

Private personal web app for controlling YouTube Music on your Mac from an iPhone.

This does not mirror, scrape, download, proxy, re-stream, or bypass YouTube content. It only sends macOS media commands and opens YouTube Music search URLs in your Mac browser.

## Requirements

- macOS
- Node.js 18 or newer
- YouTube Music already open in your Mac browser
- Your iPhone and Mac on the same network, unless you put this behind your own private domain or tunnel

## Install

```bash
cd /Users/ahmed/workspace/Music
npm install
```

## Run

Set your private PIN with `MUSIC_PIN`, then start the server:

```bash
cd /Users/ahmed/workspace/Music
MUSIC_PIN=1234 npm start
```

The app listens on port `5055`.

Open this on your Mac:

```text
http://localhost:5055
```

Open this on your iPhone, replacing `YOUR_MAC_IP` with your Mac's local network IP address:

```text
http://YOUR_MAC_IP:5055
```

For `music.youooo.com`, point that hostname to your Mac or reverse proxy and forward it to:

```text
http://YOUR_MAC_IP:5055
```

## macOS Permission

The first time you press a control button, macOS may ask for Automation or Accessibility permission for Terminal, iTerm, or whichever app is running Node.js.

Allow it in:

```text
System Settings -> Privacy & Security -> Accessibility
```

## Controls

- Play/Pause
- Next
- Previous
- Volume Up
- Volume Down
- Mute
- Search: opens `https://music.youtube.com/search?q=QUERY` on your Mac browser

## Security Notes

- Keep `MUSIC_PIN` private.
- This is meant for your private network or your own authenticated reverse proxy.
- Do not expose this directly to the public internet without HTTPS and additional protection.
