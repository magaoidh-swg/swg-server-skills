---
name: swg-client-drive
description: Drive a Star Wars Galaxies game client on Windows from a coding agent, without a computer-use model - bring the window to the front, send ordinary keyboard and mouse events, capture the window to an image and read it; start the client and wait for the SERVER's record that the test character is in the world, type chat and slash commands, move the camera, take cropped and blurred screenshots, and log out cleanly with evidence from a configured game-side record. Includes PowerShell scripts with a settings file, and what this method is and is not accurate enough for (combat, movement and timing are not). Use when an agent must check something in game on an SWG-Source (NGE) or SWGEmu Core3 (Pre-CU) server, take in-game evidence, or check what a logout record proves before a server restart.
---

# Driving a game client from an agent

An agent with a shell can play a test character well enough to check most server work: it does
not need a computer-use model. The scripts in [`scripts/`](scripts/) bring the game window to
the front, send the same keyboard and mouse events Windows sends for a person, and capture the
window to a PNG that the agent then opens and reads. The loop is **act, capture, look, decide**,
a few seconds per step. How and why it works: [references/how-it-works.md](references/how-it-works.md).

The proof that something happened is the **server's own record** (a login line, the game's
event log, the service's page or database). A screenshot is the evidence of what a player
would see. Read [references/what-it-cannot-prove.md](references/what-it-cannot-prove.md) before
you close anything on this method.

## Hard rules

- **A test account and a test character of their own.** Never a real player's account or
  character, and never the server owner's. Nothing a script does may act on someone else.
- **One agent drives the client at a time.** `swg-start.ps1` refuses when a client already
  runs; do not use `-Restart` to take it from another agent. Run `swg-status.ps1` first.
- **Always log out cleanly** with `swg-logout.ps1`, which waits for the configured record.
  For a restart check, use independent game-side evidence of current presence. The stock
  SWG-Source disconnect line can arrive during deferred logout.
  Never just kill a client that is in the world, and never leave it idle there: a dropped
  client can leave the character in the world on the server, which then blocks a restart that
  waits for nobody to be online, or counts a ghost as a player.
- **Place characters server-side; never steer with keys or mouse. Use simple in-game commands,
  and stub or mock whatever is only a means to the check (admin commands, the console,
  server-side grants). Exercise the minimum of the game system the change hooks into; say in
  the evidence what was stubbed.** A check is not a play-through: put the test character and
  the game into the state the check needs with the server's own means (an admin teleport or
  warp, a game master tool, the server console, a grant), then use chat commands, tells and
  screenshots; turning the camera for a picture is fine. No verification step may depend on
  walking; what can only be shown by moving through the world is reported as not verified.
  Seen on a live run: a
  client left auto-running into walls after a few movement keys, which a mouse or key tap did
  not stop, and the person watching could not use the machine meanwhile.
- **Nothing that changes the game unless the task asks for it.** Saying a line is harmless; GM
  and admin commands act on the real server.
- **Do not answer prompts that are not the game's** (a firewall prompt, UAC, a password
  manager). They belong to the machine's owner. Work around them with keyboard-only steps, or
  stop and report.
- Pictures that go anywhere public: the `swg-client-verify` skill (crop and blur first).

## Setting up

1. A Windows machine with the client installed and a **desktop session that has a display**:
   the console, or a remote-desktop session while its viewer stays connected. A disconnected
   remote-desktop session has no graphics adapter and the client cannot draw. Details and the
   fix: [references/preconditions.md](references/preconditions.md).
2. A test account, and a character on it. The client's auto-login settings can log in by
   themselves; read [references/character-creation.md](references/character-creation.md) first:
   one wrong combination makes the client create a character with a random name.
3. Copy [`scripts/swg-client.example.psd1`](scripts/swg-client.example.psd1) to
   `%APPDATA%\swg-client\swg-client.psd1` (or point `SWG_CLIENT_CONFIG` at your copy, outside
   any repository) and fill it in: the client's folder and executable, the test character, the
   chat box position, and **Record**: where the server records a login and a logout.
4. Choose that record for your engine:
   [references/swg-source-login-record.md](references/swg-source-login-record.md) or
   [references/core3-login-record.md](references/core3-login-record.md). Without one the scripts
   still drive the client, but say plainly that nothing confirms the character is in the world.

The scripts were used on Windows 11 Pro (build 26300) with Windows PowerShell 5.1 and
PowerShell 7.6, against a 64-bit SWG 2.0 (NGE) client on an SWG-Source server. They use only .NET and
`user32.dll`; nothing is installed. The Core3 settings are from the Core3 source, not from a run.
On 2026-12-17 the scripts as published here were run against a live SWG-Source server and its
client: status, start to the server's login record, camera, a chat line, a clean logout
observed through the configured game-side record, and `server-logs.ps1` and `web-shot.mjs` against that host.

## Commands

Run them from PowerShell (`powershell -NoProfile -File <skill>\scripts\<script>.ps1 ...`), not
from Git Bash: it rewrites arguments that start with `/` into Windows paths (if you must, set
`MSYS_NO_PATHCONV=1`). Each prints what it did and what it saw.

```powershell
swg-status.ps1                       # client running? session can draw? in the world per the server?
swg-start.ps1                        # start, wait for the server's login record, zoom out, screenshot
swg-shot.ps1 -Out now.png            # the game window only; -Region "x,y,w,h", -Blur "x,y,w,h", -Scale
swg-camera.ps1 -Zoom -12             # wheel notches; negative zooms out
swg-camera.ps1 -Dx 325               # turn (measure how many pixels make 90 degrees on your client)
swg-say.ps1 "Hello there"            # say a line, or a slash command: swg-say.ps1 "/tell SomeNpc hi"
swg-input.ps1 -Keys "{ESC}"          # named keys; -Click "x,y" [-Double|-Right]; -Vk 0x12 (Alt)
swg-logout.ps1                       # /logout, hands off, wait for the configured record, close
```

Look at every screenshot you take (open the PNG): the scripts report what the server recorded,
but only the picture shows what the player sees. Coordinates for `-Click`, `-Region`, `-Blur`
and `ChatAt` are in the game window's own pixels, as in an unscaled shot.

Long checks: run `swg-keepalive.ps1` in the background between steps (a mouse nudge every 45 s,
stops when the client exits or after 60 minutes). `swg-logout.ps1` stops it first, because any
mouse move cancels `/logout`.

Exit codes: `swg-start.ps1` 0 in the world, 1 precondition, 2 the client exited (the crash
report's first lines are printed), 3 timed out with no login record, 4 no record configured.
For `swg-logout.ps1`, 0 can mean that the configured record matched, that an earlier record
already indicated logout, or that no client was running and the record gave no `in-world`
state. That last branch also accepts `unknown`. Code 1 covers a failed precondition, 3 means
the expected record was not confirmed, and 4 means no record was configured. If a running
client times out waiting for the record, the script leaves it running. See the
[SWG-Source evidence rules](references/swg-source-login-record.md#choosing-logout-evidence)
before drawing a conclusion from any exit code.

## The first time with your client

- **Measure the chat box.** Take a shot, find the chat input, put its `x,y` in `ChatAt`.
  Clicking it is safer than pressing Enter (see the failures below).
- **Zoom out.** The default camera sits too close to see anything; `swg-start.ps1` zooms out by
  `ZoomOut` notches.
- **Learn the pointer.** The NGE client starts in mouse-look: the reticle, not the pointer,
  picks objects, and a click at a point does nothing. Tap Alt (`swg-input.ps1 -Vk 0x12`) for a
  pointer; then a right-click targets what is under it and a double-click uses it. While the
  pointer is on, a mouse move moves the pointer and does not turn the view. `swg-say.ps1` and
  `swg-logout.ps1` check for this themselves: when no pointer shows they tap `PointerKey` (Alt)
  before clicking the chat box. Seen on a live run: without that, the click did nothing and the
  typed line opened the character sheet and the datapad.
- **Never tap the pointer key with a game window open.** A window (a message box, a question)
  already gives a pointer; a tap toggles the client's interface mode and hides the window
  without answering it, and the client shows it again later. Seen on a live run. Answer or close
  the window first: click its button, or `swg-input.ps1 -Keys "{ENTER}"` for its default button
  (`{ESC}` closes it). The scripts check for a pointer before tapping (nudging the mouse so the
  game sets it), and `swg-input.ps1 -Vk` refuses the pointer key while one shows (`-Force` to
  leave pointer mode with no window open).
- **Logout rules differ by server.** SWG-Source counts down 30 seconds; Core3 also cancels the
  countdown unless the character sits (`swg-logout.ps1 -Before "/sit"`). See the record notes.
- **Do not leave the client idle.** An idle client drops to character selection while the
  server keeps the character in the world. Log out as soon as the check is done, or run the
  keepalive between steps.

## What goes wrong

Every failure seen, with its sign, cause and fix, is in
[references/troubleshooting.md](references/troubleshooting.md): read it before a first run. The
costliest: a Windows security prompt that swallows every click, Enter landing on an open
window's button, and a character that creates itself when the auto-login character setting is
removed ([references/character-creation.md](references/character-creation.md)). The scripts
refuse mouse input when the point is not the game's, and keys when the game does not have focus.

## Related skills

- `swg-client-verify`: verifying deployed work where it runs and attaching the evidence to an
  issue (headless browser, read-only server logs, image redaction, the closing comment).
- `swg-source-server`: the **From character selection to a ready game object** reference traces
  SWG-Source account validation, avatar selection, game process assignment and the login trigger.
- `core3-server`: the server side of Core3 verification.
