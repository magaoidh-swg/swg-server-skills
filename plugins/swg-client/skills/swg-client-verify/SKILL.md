---
name: swg-client-verify
description: Verify deployed work on a Star Wars Galaxies private server where it runs - in game with a test client, in a web page with a headless browser, or in the server's logs read only - and attach the evidence to the issue before closing it. Images go to an orphan `evidence` branch of the same GitHub repository (GitHub has no API to upload an image into a comment), with a privacy check before anything reaches a public repository (no real player's name, account, host name, address or key; crop or blur), a closing-comment template, and the rule that what could not be verified is said and the issue stays open. Includes PowerShell and Node scripts. Use before closing an issue about server work, and whenever asked to prove that something works on the live server.
---

# Verifying deployed work, with evidence on the issue

An issue about server work closes only after its change is merged, **deployed**, and seen
working **where it runs**, with the evidence on the issue. Tests and a local test server are
not enough once the change is deployed. What could not be verified is said plainly, and the
issue stays open.

The scripts are in [`scripts/`](scripts/): `publish-evidence.ps1` (images to the issue),
`redact-image.ps1` (blur, crop, scale), `web-shot.mjs` (a page with a headless browser) and
`server-logs.ps1` (read-only log sources from a settings file). Run PowerShell scripts with
`powershell -NoProfile -File ...` from PowerShell. Keep working pictures in a temporary folder,
never in a repository's working tree.

## 1. Know what is deployed

Name the exact version before you look: the image tag, the commit, or the release the server
runs, read from the server (`docker ps`, the service's version page), not from what was merged.
If the change is merged but not deployed, stop: the issue stays open.

## 2. See it working where it runs

**The cheapest proof that shows the change.** First with no client: drive it through the
server's own tools and read the result back from the server (a log line, a database row, the
service's page). Then a client that only stands there, placed server-side, when the server needs
someone online or a player must see it. Never a play-through: what needs one is not verified.

**Batch the client work.** Several changes that each need a client go into one written checklist,
run in one session: lettered checks, each with the call and the reply or sight it expects. Report
each as PASS (the reply line quoted, the picture's name), FAIL (what came instead) or NOT RUN
(why), never rounded up.

- **In game.** The `swg-client-drive` skill: start the test client and wait for the server's
  login record, do the thing, take a shot after each step and look at it, log out cleanly.
  Never a real player's character; one agent at a time; nothing that changes the game beyond
  what the issue is about. Know its limits first: combat, movement and timing are not proved by
  screenshots (that skill's `what-it-cannot-prove` note).
- **In a web page.** `node scripts/web-shot.mjs <url-or-path> out.png [--full] [--wait-for SEL]`
  through `playwright-core` and its headless shell (once, in `scripts/`: `npm install`, then
  `npx playwright-core install chromium-headless-shell`). It prints the title, the URL, the HTTP
  status and console errors, and exits 2 on a failed page. Put the address in `WEB_SHOT_BASE`, not in a command
  you paste into an issue: it is often private. **Do not start an installed Edge or
  Chrome from an agent unless the check needs that browser.** Seen on Windows 11: each launch
  does a logon check that counts as a failed logon (two for Edge, one for Chrome, also with a
  reused profile), and a few launches locked the account the agent ran as; Playwright's
  headless shell does none. So the script starts no installed browser by itself: without the
  headless shell it stops and says how to install it, and `--channel msedge` or `chrome` is a
  choice you make, with one browser for the whole run. Seen too: `msedge --headless --screenshot`
  wrote nothing on Windows.
- **In the server's logs, read only.** `server-logs.ps1 -Source <name> -Lines 500 -Match 'ERROR'`
  reads a source named in its settings file
  ([`scripts/server-logs.example.psd1`](scripts/server-logs.example.psd1)); the filter runs on
  your machine. Use an account that can only read where you can. If it is an administrator,
  run only commands that print (`tail`, `cat`, `docker logs`); the script refuses sources whose
  words change things, as a guard against mistakes, not as a sandbox.

The proof that something happened is a server-side record (an event log line, a database row
read back, the service's page); a screenshot shows that a player would see it. Attach both.

## 3. Prepare the pictures

Look at every picture before it goes anywhere. Then crop to what proves the point and blur what
must not be seen:

```powershell
redact-image.ps1 -In a.png -Out a.jpg -Width 1280 -Blur "40,10,300,24" -Region "0,0,1280,600"
```

Boxes are `x,y,w,h` in the input picture's pixels; blur pixelates so text cannot be read back.
Open the result again and check it. The privacy check, item by item:
[references/privacy-check.md](references/privacy-check.md).

## 4. Attach them to the issue

```powershell
publish-evidence.ps1 -Repo your-org/your-repo -Issue 12 -Path a.jpg            # private repository
publish-evidence.ps1 -Repo your-org/your-server -Issue 140 -Path a.jpg -Reviewed # public: you checked
```

It commits the images to an orphan branch `evidence` of the same repository under
`<issue number>/` and prints the Markdown to paste. Why a branch, how the links differ for public
and private repositories, and other forges: [references/evidence-branch.md](references/evidence-branch.md).
Always pass `-Repo owner/name` (in a fork, `gh`'s default can be the upstream).

Post the comment from a file, so Markdown survives the shell:

```powershell
gh issue comment 140 -R your-org/your-server --body-file close-140.md
gh issue close 140 -R your-org/your-server      # only when everything was verified
```

## 5. The closing comment

The template and its rules: [references/closing-comment.md](references/closing-comment.md). It
says what is deployed, what was done, what was seen, the pictures with one line each, the log
lines that prove it (redacted), what was forced for the test, and **Not verified:** with what
could not be checked, which keeps the issue open.

The scripts were used on Windows 11 Pro (build 26300) with Windows PowerShell 5.1 and
PowerShell 7.6, `gh` signed in, Node 24 and playwright-core 1.65.

## Related skills

- `swg-client-drive`: driving the test client (start, camera, chat, screenshots, clean logout).
