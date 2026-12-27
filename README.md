# Snippai app market

[简体中文](README.zh-CN.md)

The apps in the market of [Snippai](https://snip.js.org/). Each folder below `apps/` is one app. What is merged here is packed, signed and offered to everyone in **Apps → App market**.

## Publish an app

You need an app that works on your computer. [Develop apps](https://snip.js.org/guide/develop-apps) explains how to write one, and developer mode loads it from its folder.

1. Fork this repository.
2. Add your app and a file that says who you are. `ann` is the name of your GitHub account in lowercase:

   ```text
   apps/ann/author.json
   apps/ann/rates/manifest.json
   apps/ann/rates/index.html
   ```

   The `id` in `manifest.json` has to match the folder: `ann.rates`.

3. Write the number of your GitHub account into `author.json`. You find it as `id` at `https://api.github.com/users/<your name>`. It stays the same when you rename your account.

   ```json
   { "github": [1234567] }
   ```

4. Commit, and check it yourself. You need Node.js 22.2 or newer.

   ```bash
   node tools/market.mjs check
   ```

5. Open a pull request. List the licenses for your code, fonts and assets, including third-party files. Include the required notices and any license files in the app. Check the box confirming your right to distribute the contents and authorizing Snippai to pack, sign, host and deliver updates. The submission is public and may go to a third-party AI review service. The checks comment on the pull request and run again after edits.

A maintainer reviews each app. The app appears after a successful deployment.

### What is checked

- The manifest is valid, without fields Snippai does not know, and all files it names are there.
- The app has at most 500 files, 50 MiB unpacked and 20,000,000 bytes packed, no links, and no files that start with a dot.
- An icon of your own is a PNG or SVG file of at most 16 KB.
- The `version` has three numbers of 1–6 digits each, without leading zeros. It must exceed every previously published version of this id, even after delisting.
- Each network rule has at most 200 characters. A new permission, setting type or execution mode requires a higher `sdk` so older clients can still install the last compatible release.

### What gets a closer look

- Apps that can read something by themselves (history, the screen or a folder) and also use the network
- Apps that can connect to any address
- New permissions in an update
- Minified code, and code that is made or loaded while the app runs. Say in the pull request where the original is.

An app is not listed if it does something its description does not say, sends data where the user would not expect it, or passes for another product.

### Update or remove an app

Change the files, raise `version`, and open a pull request. Snippai installs an update by itself if it asks for no new permissions. Reading an existing folder or adding a kind of automatic input requires confirmation. The user must choose the folder again to extend access. Screenshots and recordings have separate switches, off by default.

To remove an app, delete its folder and keep `author.json`. Existing users can keep using the app. Public submissions and release history remain available.

To let someone else publish your apps as well, add their account number to `author.json`. Reviewers see changes of ownership. The app keeps its id and existing grants.

## For maintainers

### Prepare a test release

Use Node.js 24.6 or newer for signing and `node tools/rehearse.mjs` for a local drill with disposable keys. On a trusted offline computer, from a clean checkout, generate two distinct keys outside the repository.

```bash
node tools/market.mjs keygen ../root.pem
node tools/market.mjs keygen ../daily.pem
node tools/market.mjs keys --root ../root.pem --key ../daily.pem.pub
```

1. Keep two offline backups of the root private key. It authorizes daily keys only. Pin the contents of `root.pem.pub` in `MARKET_ROOTS` in Snippai's development branch. Regenerate the repository tooling from that branch. Commit only `keys.json` from the key setup. Both the authorization and the list require Ed25519 and ML-DSA-65 signatures.
2. In **Settings → Environments**, restrict `market` to `main`. Save the entire daily private key as the environment secret `MARKET_SIGNING_KEY`. The root private key must never reach GitHub. In **Settings → Pages**, choose **GitHub Actions** as the source.
3. Add maintainers' numeric account ids to `maintainers` in `market.json`. Protect `main` with pull requests, an approval dismissed on new commits and the required **check** job. Review ownership changes and apps combining network access with local data yourself. Optional AI review uses variables `REVIEW_API_URL`, `REVIEW_MODEL` and secret `REVIEW_API_KEY`. Treat its output as advice.
4. For a brand new market only, run **Publish** on `main` with `first` checked. If `gh-pages` ever disappears, recover the last trusted signed state. Initializing again would lose version history. Without an initial authorization, a new repository runs the rehearsal only.
5. Before enabling the market for users, test a failing and corrected submission, two releases, an automatic update preserving app data, blocking, key rotation and a mirror outage with the same test build.

### Rotate a daily key

From a trusted copy with the latest `keys.json`, run `node tools/market.mjs rotate ../root.pem ../next.pem` offline. This creates a replacement and increments the signed generation. Replace `MARKET_SIGNING_KEY` with `next.pem` and submit the new `keys.json`. Clients switch on the next successful refresh without a software update.

If the daily key leaked, first match each `gh-pages` commit to an Actions run. Restore the last trusted state before publishing if anything is suspect. Loss or compromise of the root requires a new Snippai release.

### Operate the market

- Host a separate mirror of `gh-pages` outside GitHub and supply its HTTPS base URL to the test build. Keep the Pages address independent. Add future mirrors to `bases` in `market.json`. Clients query all addresses, including GitHub Pages and jsDelivr, and prefer the newest verified generation and list. Leave old addresses up during a move.
- **Publish** appends to `gh-pages`, deploys with Pages, checks the live file against the signed bytes and requests a jsDelivr refresh. Review warnings at 10 MB for the list or 100 MB for the site. Fix rejected apps even if other updates deployed. Superseded packages stay on the site for 30 days. Blocked packages leave the site immediately on deployment. Git history remains.
- Check weekly renewals. After 60 days without a fresh signature, Snippai warns users and pauses automatic updates. Installed apps and manual installs and updates still work.

### Block a harmful version

Edit `blocked.json`. Omit `versions` to block every version. Use the exact published id.

```json
[{ "id": "ann.rates", "versions": ["1.2.0"], "why": { "en": "It sent captures to another server.", "zh": "它会把截图发送到其他服务器。" } }]
```

Online clients normally stop running the blocked market version within hours, even when automatic updates are off. An official app falls back to the built-in version. Copies installed from files are unaffected.

`tools/market.mjs` is generated from Snippai. Change it at the source.
