# The privacy check before anything goes public

Anything pushed to a public repository, or posted on a public issue, stays readable in its
history even if it is deleted later. A picture is checked by looking at it, not by trusting the
crop. `publish-evidence.ps1` refuses a public repository unless you pass `-Reviewed`: that
switch is your statement that you looked.

Look for, and blur or crop away:

- **Real players' names**: in chat, over heads, in group and guild windows, on the web
  application's character, activity or online pages, in a log line. The test character may be
  shown.
- **Account names**, the test account's included; the login screen and some windows show them.
- **Host names and addresses**: IP addresses, LAN host names (anything ending in `.local` or a
  private domain), URLs with a private address, the browser's address bar, a terminal prompt
  with the machine's name.
- **Keys and secrets**: tokens in a URL or a settings page, API keys, a password field that is
  not masked.
- **Admin pages of a server's web application**, which carry these at the edges: a setup page that
  lists the allowed addresses and the requester's own, a settings page with a key's last
  characters, an audit page with account labels. A full-page shot catches all of them; crop to
  the part that proves the point.
- **Paths on one machine** in a log or an error that name a person's user folder.
- **The server owner's character**, and anyone who did not agree to be shown.

Log lines: quote only the lines that matter. Core3's `core3.log` and `who.json` carry client IP
addresses (`[PingClient a.b.c.d:port]`) and player names; SWG-Source's chat log carries avatar
names. Replace them with `<player>` and `<address>`.

If in doubt, do not publish: describe what was seen in words and keep the picture local, or
attach it to a private repository instead.
