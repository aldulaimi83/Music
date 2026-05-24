const crypto = require('crypto');
const { execFile } = require('child_process');
const express = require('express');
const session = require('express-session');
const path = require('path');

const app = express();
const PORT = 5055;
const MUSIC_PIN = process.env.MUSIC_PIN;

if (!MUSIC_PIN) {
  console.error('Missing MUSIC_PIN. Start with: MUSIC_PIN=1234 npm start');
  process.exit(1);
}

app.use(express.json());
app.use(
  session({
    name: 'youooo_music_sid',
    secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      maxAge: 1000 * 60 * 60 * 24 * 30
    }
  })
);

app.use(express.static(path.join(__dirname, 'public')));

function isAuthed(req) {
  return req.session && req.session.authed === true;
}

function requireAuth(req, res, next) {
  if (!isAuthed(req)) {
    return res.status(401).json({ error: 'PIN required' });
  }

  next();
}

function runOsaScript(args) {
  return new Promise((resolve, reject) => {
    execFile('osascript', args, { timeout: 5000 }, (error, stdout, stderr) => {
      if (error) {
        reject(new Error(stderr.trim() || error.message));
        return;
      }

      resolve(stdout.trim());
    });
  });
}

function runAppleScript(script) {
  return runOsaScript(['-e', script]);
}

function sendMediaKey(keyType) {
  const script = `
    ObjC.import('Cocoa');

    function postMediaKey(keyType, keyDown) {
      var flags = keyDown ? 0xA00 : 0xB00;
      var data1 = (keyType << 16) | (flags << 8);
      var event = $.NSEvent.otherEventWithTypeLocationModifierFlagsTimestampWindowNumberContextSubtypeData1Data2(
        $.NSSystemDefined,
        $.NSMakePoint(0, 0),
        0,
        0,
        0,
        null,
        8,
        data1,
        -1
      );
      $.CGEventPost($.kCGHIDEventTap, event.CGEvent);
    }

    postMediaKey(${keyType}, true);
    postMediaKey(${keyType}, false);
  `;

  return runOsaScript(['-l', 'JavaScript', '-e', script]);
}

const commands = {
  playpause: { mediaKey: 16 },
  next: { mediaKey: 17 },
  previous: { mediaKey: 18 },
  volumeup: {
    script:
      'set currentVolume to output volume of (get volume settings)\nset newVolume to currentVolume + 10\nif newVolume > 100 then set newVolume to 100\nset volume output volume newVolume'
  },
  volumedown: {
    script:
      'set currentVolume to output volume of (get volume settings)\nset newVolume to currentVolume - 10\nif newVolume < 0 then set newVolume to 0\nset volume output volume newVolume'
  },
  mute: { script: 'set volume with output muted' }
};

app.get('/api/status', (req, res) => {
  res.json({ authed: isAuthed(req) });
});

app.post('/api/login', (req, res) => {
  const pin = String(req.body.pin || '');

  if (pin !== MUSIC_PIN) {
    return res.status(401).json({ error: 'Invalid PIN' });
  }

  req.session.authed = true;
  res.json({ ok: true });
});

app.post('/api/logout', requireAuth, (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('youooo_music_sid');
    res.json({ ok: true });
  });
});

app.post('/api/control/:command', requireAuth, async (req, res) => {
  const command = commands[req.params.command];

  if (!command) {
    return res.status(400).json({ error: 'Unknown command' });
  }

  try {
    if (command.mediaKey) {
      await sendMediaKey(command.mediaKey);
    } else {
      await runAppleScript(command.script);
    }

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/search', requireAuth, async (req, res) => {
  const query = String(req.body.query || '').trim();

  if (!query) {
    return res.status(400).json({ error: 'Search query is required' });
  }

  const url = `https://music.youtube.com/search?q=${encodeURIComponent(query)}`;
  const script = `open location "${url.replace(/"/g, '%22')}"`;

  try {
    await runAppleScript(script);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Youooo Music Control is running on http://localhost:${PORT}`);
});
