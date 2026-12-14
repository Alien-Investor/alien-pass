"use strict";
/* Theme-Init vor dem ersten Render (app.js lädt synchron im <head>) */
(function(){var t=localStorage.getItem('alien-theme');if(t==='soft')document.documentElement.setAttribute('data-theme','soft');})();

/* ============================================================
   Alien Pass — Offline-Passwort-Manager. Alles client-side,
   kein Netz, kein Tracking. Schwester des Sachwert-Tresors.
   ============================================================ */
const LS_KEY = 'ai-pass-vault';
const LANG_KEY = 'ai-pass-lang';
const APP_VERSION = '1.25';   // Anzeige in den Einstellungen; muss VERSION_NAME entsprechen (build-www.sh setzt es aus VERSION, roundtrip-test.mjs prüft es)

/* ============================ i18n ============================
   Deutsch = Original im HTML (data-i18n / -html / -ph). Englisch aus I18N.
   Dynamische JS-Strings aus T (beide Sprachen) via tr(). */
const I18N = {
  "tagline":"Passwords · local & encrypted · offline",
  "setup.title":"Set up vault",
  "setup.intro":"Choose a strong passphrase. It encrypts all passwords right on this device (Argon2id + AES-256-GCM). <strong>There is no backdoor and no reset</strong> — forget the passphrase and the data is gone.",
  "lbl.passphrase":"Passphrase",
  "setup.ph1":"min. 12 characters, better a word sequence",
  "setup.repeat":"Repeat passphrase",
  
  "setup.suggest":"Suggest passphrase (6 dice words)",
  "setup.kdf":"Key derivation (Argon2id)",
  "setup.kdfLight":"Light — 32 MiB (older devices)",
  "setup.kdfStd":"Standard — 64 MiB",
  "setup.kdfStrong":"Strong — 128 MiB",
  "setup.create":"Create vault",
  "lock.title":"Unlock vault",
  
  "lock.unlock":"Unlock",
  "tab.list":"Entries","tab.add":"New","tab.gen":"Generator","tab.backup":"Backup","tab.settings":"Settings",
  "list.selTitle":"Select several entries","aria.help":"Help / manual","list.newTitle":"New entry","aria.cats":"Categories","sel.all":"All","sel.none":"None","sel.trash":"Trash","sel.cat":"Category…","sel.cancel":"Cancel","dlg.cancel":"Cancel",
  "help.pSel":"<strong>Several entries at once:</strong> the <span class='sym-sel' aria-hidden='true'></span> icon next to the <strong>+</strong> turns on multi-select — every row gets a checkbox, a tap on the row selects it. The bar at the bottom moves the selected entries to the trash (with one shared “Undo”), gives them a category (existing ones are right there to pick, or just type a new one) or marks them as favourites. “All” only takes what is currently visible — search and category chips keep working. At most 200 entries to the trash at once, it holds no more. Locking, switching tabs or “Cancel” ends the selection.",
  "help.hTrash":"Trash",
  "help.pTrash":"Deleted entries go to the trash for <strong>30 days</strong> \u2014 the icon right of the <strong>+</strong> in the search row; the number next to it says how much is in there. It shows only <strong>title, type and date of deletion</strong>: no reveal, no copy. If you need the content, restore the entry first \u2014 it comes back complete, with password, extra fields and category. <strong>The trash holds 200 entries</strong>; once it is full the next deletion destroys the oldest one immediately and for good, and the confirmation tells you which one. <strong>Honestly:</strong> while an entry sits in the trash it is also part of every backup of this device. To get rid of something right away use \u201CDelete permanently\u201D or \u201CEmpty trash\u201D \u2014 that cannot be undone. After 30 days the app clears it out on the next unlock; after that only the deletion marker remains, until a year after the deletion. <strong>The trash is device-local</strong> (since the September 2026 audit): a deletion travels to your other devices when merging, the <em>content</em> does not. So you can only restore on the device where you deleted. That is deliberate \u2014 otherwise a planted backup file could displace your entire trash. <strong>A device running version 1.4 or older</strong> empties the trash when merging: the entries stay deleted, they never come back.",
  "trash.title":"Trash",
  "trash.intro":"Deleted entries stay here for <strong>30 days</strong> and can be brought back, at most <strong>200</strong> at a time — once the trash is full, every further deletion destroys the oldest one straight away. After that the content is erased for good on the next unlock; the deletion marker for syncing remains until a year after the deletion. <strong>While an entry sits here it is also part of every backup of this device.</strong> \u201CDelete permanently\u201D destroys it right away. <strong>The trash is device-local:</strong> the deletion travels to your other devices when merging, the content does not — you can only restore where you deleted.",
  "trash.back":"Back to entries",
  "trash.emptyBtn":"Empty trash",
  "list.search":"Search (title, user, URL)…",
  "add.titleNew":"New entry",
  "f.title":"Title *","f.titlePh":"e.g. Proton Mail","f.user":"Username / e-mail","f.email":"E-mail (optional, in addition to the username)","f.pass":"Password","f.gen":"Generate",
  "f.url":"URL / app","f.totp":"TOTP secret (optional)","f.totpPh":"Base32 secret or otpauth:// link",
  "f.notes":"Notes","f.fav":"Favourite (top of the list)","add.save":"Save","btn.cancel":"Cancel",
  "type.login":"Login","type.note":"Note","type.card":"Card","type.bank":"Account",
  "f.cat":"Category (folder)","f.catPh":"e.g. Private, Work, Finance — empty = none",
  "f.nowarn":"Service does not allow a longer password (no “short” warning)",
  "f.holder":"Cardholder","f.number":"Card number","f.expiry":"Valid until","f.cvv":"Security code (CVV)","f.pin":"PIN (optional)",
  "f.bholder":"Account holder","f.iban":"IBAN / account number","f.bic":"BIC / SWIFT","f.bank":"Bank","f.bpin":"PIN (optional)",
  "f.extra":"Extra fields (secret, e.g. app PIN)","f.extraAdd":"+ Extra field",
  "totp.title":"Second factor","totp.intro":"Enter the current 6-digit code from your <strong>Aegis 2FA manager</strong>.","totp.confirm":"Confirm",
  "pt.title":"Migrate from Proton Pass (PGP / ZIP / JSON)",
  "pt.intro":"Reads the Proton export directly — preferably the <strong>PGP-encrypted</strong> variant (Proton's recommendation): the file can travel to the phone safely and is only decrypted here with its passphrase. Logins, notes, credit cards, aliases, Wi-Fi and identities come over; Proton vaults become categories. The trash is left out.",
  "pt.pick":"Choose Proton export","pt.filePass":"Passphrase of the export","pt.doImport":"Decrypt & import",
  "set.totpTitle":"Aegis hurdle (TOTP on unlock)",
  "set.totpOffIntro":"Extra hurdle on unlock: after the passphrase a 6-digit code from <strong>Aegis</strong> is required. <strong>Honestly:</strong> the key lives inside the vault itself — whoever has the vault file <em>and</em> the passphrase does not need the code. The hurdle helps against someone who peeked at your passphrase and holds your unlocked phone.",
  "set.totpEnable":"Enable hurdle",
  "set.totpSetup1":"Add in <strong>Aegis</strong> — works without a camera: “Copy key”, then in Aegis “Add entry manually”, choose type <em>TOTP</em> and paste. Or “Save QR as image”, then in Aegis “+” › QR scan › import from image.",
  "set.copyKey":"Copy key","set.saveQR":"Save QR as image","set.otpauth":"Copy otpauth link",
  "set.totpSetup3":"Aegis now shows a 6-digit code. Enter it to confirm:","set.activate":"Activate",
  "set.totpOnText":"Hurdle active. Unlocking additionally asks for an Aegis code. It applies only to this app on this device — backups do not carry it.","set.totpDisable":"Disable hurdle",
  "gen.title":"Password generator","gen.modeChars":"Characters","gen.modeWords":"Dice words",
  "gen.new":"Generate new","gen.done":"Done","gen.copy":"Copy","gen.use":"Use in form","gen.len":"Length","gen.noamb":"no l/1/I/O/0",
  "gen.words":"Words","gen.sep":"Separator","gen.sepSpace":"space","gen.sepNone":"none","gen.cap":"Capitalise","gen.num":"+ digit",
  "gen.effNote":"Word list: EFF Large Wordlist (7,776 words, ~12.9 bits per word). Six words ≈ 77 bits. The same settings apply to “Generate” in the entry form — a panel with mode, length and character sets opens there.",
  "bk.title":"Encrypted backup",
  "bk.intro":"The <code>.vault</code> file holds the whole vault <strong>encrypted</strong> (Argon2id + AES-256-GCM) — it only opens with the passphrase. Sync it between devices e.g. via Syncthing; nothing is ever exported in plaintext.",
  "bk.export":"Create backup (.vault)",
  "bk.importTitle":"Import backup (merge)",
  "bk.importIntro":"Merges a <code>.vault</code> file into this vault: per entry the <strong>newer change</strong> wins, deletions are applied. The file may use a different passphrase — your local one stays unchanged.",
  "bk.pick":"Choose .vault file","bk.filePass":"Passphrase of the file","bk.doImport":"Merge",
  "csv.title":"Migrate via CSV (Google, Apple, Firefox, KeePassXC, Bitwarden, others)",
  "csv.intro":"Detects CSV exports from <strong>Google Password Manager / Chrome</strong>, <strong>Apple Passwords</strong>, <strong>Firefox</strong>, <strong>KeePassXC</strong>, <strong>Bitwarden</strong>, <strong>Proton Pass</strong>, <strong>LastPass</strong>, <strong>1Password</strong> and <strong>NordPass</strong> automatically (other formats via matching column names). Folders, groups and tags become categories, favourites stay favourites. Entries with identical title, user and password are skipped.",
  "csv.pick":"Choose CSV file",
  "csv.warn":"The export file sits <strong>unencrypted</strong> on the device. Delete it right after importing (Downloads folder) — and don't leave the export lying around in the source manager either.",
  "set.secTitle":"Security","set.autolock":"Lock after inactivity","set.off":"Off",
  "set.al1":"1 minute","set.al2":"2 minutes","set.al5":"5 minutes","set.al15":"15 minutes",
  "set.bgLock":"Lock in background after","set.bg0":"immediately","set.bg30":"30 seconds","set.bg60":"1 minute","set.bg300":"5 minutes",
  "set.clip":"Clear clipboard after","set.c15":"15 seconds","set.c30":"30 seconds","set.c60":"1 minute","set.cOff":"only on lock (not recommended)",
  "set.clipNote":"Note: in the Android app copied content is flagged as “sensitive” — the system preview then hides it (Android 13+). The app clears the clipboard after the chosen time — also in the background, as long as Android has not frozen the app (usually after the second app switch); at the latest when you return to the app and when it locks. Exception: if “Lock in background” is set to “immediately”, the app locks the moment you switch away, but leaves the copied item in place until the chosen time runs out — otherwise you could never paste it into another app. From Android 13 the system additionally clears the clipboard after about an hour, older versions do not.",
  "set.lockNow":"Lock now",
  "lock.bio":"Unlock with fingerprint",
  "set.bioTitle":"Fingerprint unlock (Android)",
  "set.bioOffIntro":"Unlocks the vault with the device fingerprint instead of the passphrase. <strong>Honestly:</strong> a fingerprint is convenient, but it can be forced — at a border, or by someone holding your hand. Android binds the key to every strong biometric of the device: where a strong face unlock is enrolled (some stock Pixels; not on GrapheneOS), that opens the vault too, after a confirmation tap. The passphrase stays the real protection: it is required after every restart of the phone (as long as the box below is unticked), after a passphrase change and as soon as a new fingerprint is enrolled in the system. Technically a random key wrapped by the Android keystore unlocks the data key; nothing of it enters backups.",
  "set.bioPass":"Passphrase to confirm",
  "set.bioEnable":"Enable fingerprint",
  "set.bioKeep":"Also unlock with the fingerprint after a restart of the phone (off by default)",
  "set.bioKeepNote":"By default the app asks for the passphrase once after every restart. That protects in exactly one case: someone knows or forces your device PIN and can force your finger — a restart then helps, because the app asks for the passphrase afterwards. GrapheneOS reboots by default once the phone stays locked for 18 hours in a row (adjustable from 10 minutes to 72 hours); whoever sets that counter short or often leaves the phone lying around types the passphrase accordingly often. With this box ticked the fingerprint keeps working across a restart. Unchanged: passphrase after a passphrase change, a warning when a new fingerprint is enrolled in the system, 'Lock now' as the bolt. Changeable only by disabling and enabling again.",
  "set.bioOnText":"Active. The fingerprint is enough to unlock — until the next restart, passphrase change or new fingerprint in the system. 'Lock now' is the deliberate bolt: the next start then requires the passphrase, afterwards the fingerprint works again. Applies to this device only.",
  "set.bioOnTextKeep":"Active, across a restart of the phone as well — chosen that way when enabling. The fingerprint is enough to unlock until the passphrase is changed or a new fingerprint is enrolled in the system. 'Lock now' is the deliberate bolt: the next start then requires the passphrase, afterwards the fingerprint works again. Changing this is only possible by disabling and enabling again. Applies to this device only.",
  "set.bioDisable":"Disable fingerprint",
  "lock.pinLabel":"PIN",
  "lock.pinUnlock":"Unlock with PIN",
  "lock.orPass":"… or unlock with the passphrase:",
  "set.pinTitle":"Quick unlock with a PIN (until you quit)",
  "set.pinOffIntro":"After a lock through inactivity or the background a PIN is enough instead of the passphrase — until the app is quit, at most 24 hours. <strong>Honestly:</strong> the PIN never protects the vault file: six digits are a tiny search space; with the vault's Argon2 parameters an ordinary CPU tries them all in a few hours, a single graphics card in roughly ten minutes — never enough to protect the file, each extra digit only multiplies the effort by ten. It only protects a copy of the data key that stays in memory when locking, wrapped under the PIN; none of it is ever stored. With a PIN, “locked” therefore no longer means “key wiped from memory”: whoever can read the memory of the running program holds the wrapped key and can guess the PIN offline — the three attempts are a rule in the code, not a cryptographic limit. Three wrong attempts discard the PIN, so do a passphrase change, the end of the 24 hours and quitting the app. “Lock now” (Ctrl+L) is the bolt: the passphrase once, afterwards the PIN applies again. If you share the computer with others or have unencrypted swap, leave the PIN off.",
  "set.pinNew":"PIN (6–12 digits)",
  "set.pinRep":"Repeat PIN",
  "set.pinPass":"Passphrase to confirm",
  "set.pinEnable":"Set up PIN",
  "set.pinOnText":"Active. After a lock the PIN is enough — until the app is quit, at most 24 hours. “Lock now” (Ctrl+L) asks for the passphrase once, afterwards the PIN applies again. Three wrong attempts, a passphrase change, the end of the 24 hours or quitting the app discard it. Nothing of it is stored; the vault file stays unchanged.",
  "set.pinDisable":"Discard PIN",
  "help.h5c":"Fingerprint unlock",
  "help.p5c":"Optionally the device fingerprint unlocks the vault (Settings › Fingerprint, Android app only). <strong>How it works:</strong> the data key is additionally wrapped under a random key; the Android keystore holds that key and releases it only after a strong fingerprint, freshly each time. The vault file itself stays unchanged and backups carry none of it. <strong>What it costs:</strong> a fingerprint is not a secret. It can be forced — by someone guiding your hand, or at a border; the passphrase in your head cannot. That is why the app demands the passphrase after every restart of the phone (at the next start the fingerprint slot is discarded and, after the passphrase, re-created with fresh randomness), after a passphrase change and as soon as a new fingerprint is enrolled in the system. If a fingerprint was newly enrolled, the app does not set access up again by itself, not even after a restart, but shows a warning until you read it or deliberately re-enable it (since v1.6.1). The restart rule is a rule in the code, not a cryptographic guarantee. <strong>The 'across a restart' switch (off by default):</strong> when enabling, you can tick that the fingerprint keeps working across a restart. The restart rule protects in one case only: someone knows or forces your device PIN and can force your finger — a restart then helps, because the app asks for the passphrase afterwards. GrapheneOS reboots by default once the phone stays locked for 18 hours in a row (adjustable from 10 minutes to 72 hours); whoever sets that counter short or often leaves the phone lying around types the passphrase accordingly often. With the box ticked, only the system's device-PIN requirement remains after a restart; the app then asks for the passphrase only after a passphrase change, on a new fingerprint and after 'Lock now'. Changing this is only possible by disabling and enabling again. <strong>Which biometrics count:</strong> Android binds the key to every biometric of the 'strong' class on the device. Where a strong face unlock is enrolled (some stock Pixels; GrapheneOS has none), it opens the vault too, after a confirmation tap. <strong>The deliberate bolt:</strong> 'Lock now' in Settings means the next start requires the passphrase — no fingerprint button, no prompt; afterwards the fingerprint works again without re-enabling. Use it before a border, before handing the phone over, whenever a finger could be forced. When in doubt: restart the phone, then only the passphrase counts (if the box is unticked).",
  "set.cpTitle":"Change passphrase","set.cpCur":"Current passphrase","set.cpNew":"New passphrase","set.cpRepeat":"Repeat","set.cpBtn":"Change",
  "set.cpNote":"Changing the passphrase also rotates the internal data key. Backups exported earlier keep their old passphrase.",
  "set.themeTitle":"Appearance","set.themeDark":"Black (Neon)","set.themeSoft":"Soft (Navy)",
  "set.dangerTitle":"Danger zone","set.wipe":"Delete vault on this device",
  "set.wipeNote":"Removes the encrypted vault on <em>this</em> device only. Exported <code>.vault</code> files remain. No secure wiping of storage — the encryption takes care of that.",
  "foot.line1":"Alien Investor · Alien Pass · 100 % local · no cloud · no telemetry",
  "foot.line2":"Encryption: Argon2id · AES-256-GCM · WebCrypto · TOTP RFC 6238",
  "foot.donate":"Recharge energy · Donate",
  "help.closeX":"Close","help.close":"Close","d.pick":"Select an entry on the left","d.edit":"Edit","d.delete":"Delete",
  "help.title":"Manual",
  "help.h1":"What is Alien Pass?",
  "help.p1":"A <strong>local, encrypted password manager</strong>. Runs fully <strong>offline</strong> — no cloud, no server, no telemetry, no account. The Android app does not even have an internet permission. Your passwords never leave the device in plaintext.",
  "help.warn":"There is no reset and no backdoor. Forget your passphrase and the data is gone for good. Make regular backups and keep the passphrase safe.",
  "help.h2":"First steps",
  "help.l2":"<li><strong>Choose a passphrase</strong> — at least 12 characters, better six dice words (the suggest button builds them from the EFF list). Write it down and store it safely.</li><li>The <strong>key derivation</strong> (Argon2id) benchmarks itself during setup; “Standard” suits current phones.</li><li>Create entries — four types: <strong>Login</strong> (user, optional e-mail, password, URL, TOTP), <strong>Note</strong> (encrypted text only), <strong>Card</strong> (holder, number, expiry, CVV, PIN) and <strong>Account</strong> (holder, IBAN, BIC, bank, PIN). Every entry can carry up to eight <strong>extra fields</strong> — freely named (app PIN, phone password, security question …) and always secret: shown in the detail view only on request, each with its own copy button. Nothing of that has to sit in the notes in plain text.</li><li><strong>Categories</strong> work like folders: type one freely in the form (suggestions from existing ones). The list filters via the chips at the top; a category disappears once no entry carries it.</li><li><strong>Changing the type</strong> later is possible, but the old type's fields (e.g. a login's password and TOTP) are deleted — the app asks first. A backup does not bring them back, because the newer change wins when merging.</li><li>Tapping an entry opens the detail view with copy buttons. Passwords, card number, CVV and PINs are only revealed on request; IBAN and BIC are shown in plain (needed for transfers, printed on every invoice).</li><li><strong>Changing a password without risk:</strong> first save the new password as an extra field (e.g. “new”), then change it on the website and sign in once more. If that works, move the new one into the password field and delete the extra field. That way neither gets lost if the website does not accept the change.</li>",
  "help.h3":"Clipboard",
  "help.l3":"<li>Copied passwords are cleared by the app after the chosen time (default 30 s), when you return to the app and when it locks. With “Lock in background: immediately” the app locks as soon as you switch away, but the copied item stays until the chosen time runs out, so you can still paste it into another app.</li><li>In the background the Android app keeps trying to clear until Android freezes it (usually after the second app switch); afterwards it catches up when you return. From Android 13 the system additionally clears the clipboard after about an hour — older Android versions do not.</li><li class=\"no-desk\">The Android app always empties the whole clipboard when it clears: anything you copy in another app before then is gone as well. If you want to copy and paste something else right away, wait until the chosen time has run out or set it shorter.</li><li>The Android app flags copied content as <strong>sensitive</strong>: the system preview shown when copying hides the content (Android 13+). In a browser this protection does not exist.</li><li class=\"no-desk\">In the Android app, both also apply to text you select and copy or cut via Android's selection bar. Entries such as “Share”, “Web search” or “Translate” in that bar hand the text straight to another app, without the clipboard. The app can neither flag it as sensitive nor take it back.</li>",
  "help.h4":"Generator",
  "help.l4":"<li><strong>Characters:</strong> 8–64 characters from selectable sets; “no l/1/I/O/0” avoids mix-ups when typing.</li><li><strong>Dice words</strong> (Diceware): words from the EFF Large Wordlist, ~12.9 bits per word. Six words ≈ 77 bits — memorable and strong.</li><li>All randomness comes from the system generator without modulo bias; entropy is shown in bits — in character mode the requirement “every chosen set appears at least once” is subtracted honestly (about 1 bit at 8 characters, negligible from 16).</li>",
  "help.h5":"TOTP (2FA codes)",
  "help.l5":"<li>Each entry can hold a TOTP secret (Base32 or <code>otpauth://</code> link). The detail view shows the current code with remaining time.</li><li>Supports SHA-1/SHA-256/SHA-512, 6–8 digits, any period.</li><li><strong>Keep in mind:</strong> password and 2FA in the same vault weaken factor separation. For critical accounts (e-mail, exchange) keep the second factor in Aegis.</li>",
  "help.h5b":"Aegis hurdle on unlock",
  "help.p5b":"Optionally the app asks for an Aegis code after the passphrase (Settings › Aegis hurdle). <strong>What it does:</strong> someone who peeked at your passphrase and holds your unlocked phone cannot get in without your Aegis app. <strong>What it does not do:</strong> the TOTP key lives inside the vault itself. Whoever owns the vault file <em>and</em> the passphrase decrypts it outside the app — the format is openly documented. A real second factor needs a party that enforces it (for cloud services, the server). For a local file the passphrase remains the only cryptographic protection; make it long.",
  "help.hPin":"Quick unlock with a PIN (desktop)",
  "help.pPin":"Optionally a PIN replaces the passphrase after a lock (Settings › Quick unlock with a PIN). <strong>How it works:</strong> when you set it up, the app wraps a copy of the data key under a key derived from your PIN (Argon2id, same parameters as the vault) and keeps that copy <em>in memory only</em>. A lock through inactivity or the background clears the session as before, but that wrapped copy stays; the PIN opens it again. Nothing of it is written to disk, the vault file stays unchanged and backups carry none of it. Quitting the app removes the copy, and after 24 hours at the latest the app discards it itself: the next start asks for the passphrase. <strong>What it costs:</strong> six digits are a tiny search space. With the vault's Argon2 parameters an ordinary CPU tries them all in a few hours, a single graphics card in roughly ten minutes — never enough to protect the vault file, each extra digit only multiplies the effort by ten. The PIN only protects that copy in memory. With a PIN, “locked” therefore no longer means “key wiped from memory”: whoever can read the memory of the running program holds the wrapped key and can try PINs offline — the three attempts are a rule in the code, not a cryptographic limit. <strong>What discards the PIN:</strong> three wrong attempts, a passphrase change, deleting the vault, a swapped vault file or an altered key section (if the file is only damaged or cannot be read, the app says so and keeps the PIN), the end of the 24 hours, and quitting the app. After that only the passphrase opens the vault; you can set up a new PIN in Settings. <strong>The deliberate bolt:</strong> “Lock now” (Ctrl+L) keeps the PIN but demands the passphrase once — afterwards the PIN applies again. If you share the computer with others or have unencrypted swap, leave the PIN off.",
  "help.h6":"Password health",
  "help.p6":"The list flags <strong>reused</strong> passwords, <strong>short</strong> ones (under 12 characters) and <strong>predictable</strong> ones: repetitions, character and keyboard sequences, years, common words (also as <code>P4ssw0rd</code>), digits only. The same check appears next to the bar while you type. It is an <strong>estimate</strong>, not a cracking test: it spots typical patterns, but not whether a password relates to you (name, birthday, pet). A truly strong password comes from the generator. For the vault passphrase the app asks before accepting a predictable pattern. Age is deliberately not flagged: a strong random password does not weaken with time, and forced rotation is an anti-pattern (NIST SP 800-63B) — change a password when it may have leaked, not on a schedule. If a service does not allow a longer password, the checkbox “Service does not allow a longer password” in the entry switches off the “short” flag — “predictable” only for a digits-only PIN; a sequence like <code>123456</code> stays flagged. Everything is computed locally — there is no lookup in breach databases, because the app has no network.",
  "help.h7":"Backup & sync",
  "help.l7":"<li><strong>Create backup</strong> writes a <code>.vault</code> file (encrypted with your passphrase). It can safely go into Syncthing, onto a stick or into a backup.</li><li><strong>Import</strong> merges: per entry the newer change wins, deletions are carried over (for one year). The file may use a different passphrase — your local one stays.</li><li><strong>Our recommendation for several devices: Syncthing.</strong> It syncs folders directly between your devices, end-to-end encrypted, with no account and no cloud storage. Helper servers for finding devices and relaying only see IP address and device ID, never content; if you like, turn them off and stay on your home network. Not required: a USB cable, a stick or any other way to move a file works just as well.</li><li><strong>Two devices with Syncthing:</strong> on both, “Create backup” and put the file into a shared Syncthing folder (on the phone the app saves it to <em>Documents</em> and then opens the share menu — from there straight to Syncthing-Fork (F-Droid, the maintained Android app) and pick the folder, or with the file manager) and on the other device pick the new file under “Import”. Both sides end up at the same state. The app never reads the folder on its own: you decide what is imported and when.</li><li>Phone and desktop suggest the same file name on the same day. So on the desktop choose a name of its own when saving (e.g. <code>alien-pass-desktop.vault</code>), otherwise Syncthing replaces one file with the other or creates a conflict copy.</li><li>Do not change the same entry on both devices before syncing — when merging, the newer change wins and the other is lost.</li><li>After a <strong>passphrase change</strong> older backups still open with their old passphrase.</li><li><strong>Clean up old backups:</strong> on the phone every backup also stays in <em>Documents</em>, even after you shared it (on the desktop only the file you pick in the save dialog is created). The files are encrypted, but each one opens with the passphrase that was valid when it was created. So after a passphrase change delete the old files — in <em>Documents</em>, in the Syncthing folder in its versioning (<code>.stversions</code>, if switched on — on each device separately, that folder is not synced) and any conflict copies (<code>.sync-conflict-…</code>).</li>",
  "help.h8":"Migrating from Google, Apple, Firefox, Proton Pass, KeePassXC, Bitwarden and others",
  "help.l8":"<li><strong>Proton Pass (recommended: PGP):</strong> in the web client or browser extension (the mobile apps cannot export) gear › Export › format <strong>PGP-encrypted</strong>, choose a passphrase. Move the ZIP unchanged to the phone (Syncthing, USB) and pick it in Alien Pass under Backup › Proton export. The passphrase is only used for decryption and is not stored.</li><li>Logins (incl. TOTP, further URLs and extra fields in the notes), notes, credit cards, aliases, Wi-Fi entries, identities and SSH keys (as notes) come over. Proton vaults become categories, pinned items become favourites. File attachments and the trash are not imported.</li><li><strong>Google Password Manager / Chrome:</strong> in Chrome: menu › Passwords and autofill › Google Password Manager › Settings › Export passwords (or on passwords.google.com under Settings). The CSV file ends up in the browser's Downloads folder.</li><li><strong>Apple Passwords:</strong> Mac only: Passwords app › File › Export All Passwords to File. One-time codes (TOTP) come along.</li><li><strong>Firefox:</strong> address about:logins › three-dot menu › Export Passwords…. Firefox stores no titles — the hostname of the address becomes the title.</li><li><strong>KeePassXC:</strong> Database › Export › CSV file. Groups become categories.</li><li><strong>Bitwarden:</strong> web vault: Tools › Export › format .csv (extension: Settings › Vault › Export vault). Folders become categories.</li><li><strong>LastPass:</strong> web vault › Advanced Options › Export. Folders become categories, secure notes become notes.</li><li><strong>1Password:</strong> desktop app › File › Export (Windows: three-dot menu in the sidebar › Export) › format CSV; contains logins only. The first tag becomes the category, favourites stay favourites.</li><li><strong>NordPass:</strong> Settings (gear) › Import and Export › Export items. Folders become categories; cards and identities are not imported.</li><li><strong>Other managers:</strong> any CSV with columns for title or name (or URL) and password is read; user, URL, notes, TOTP, folder and favourite are recognised by column name.</li><li><strong>If “Lock in background” is set to “immediately”</strong>, the Android app locks when the file picker opens (not on the desktop: the file dialog does not count as background). The chosen file is not lost: after unlocking, the import continues with exactly this file — for a .vault backup and the PGP export with the passphrase prompt.</li><li><strong>Delete the CSV afterwards</strong> — it contains all passwords in plaintext. The PGP export stays encrypted and may remain.</li>",
  "help.hDesk":"Desktop version (Linux)",
  "help.lDesk":"<li><strong>No network — enforced by the system:</strong> the desktop app runs as a Flatpak without network permission; inside the sandbox there is no connection to the outside. On top of that the app itself blocks every connection. Check: <code>flatpak info --show-permissions org.alieninvestor.pass</code> — there is no <code>network</code>.</li><li><strong>Vault file:</strong> <code>~/.var/app/org.alieninvestor.pass/data/alien-pass/vault.aipv</code> — encrypted, readable only by you, rewritten completely on every change (never half-written). The app sees no other files: backup and import go through the system file dialog, which only grants the chosen file.</li><li><strong>Clipboard:</strong> copied items are marked as a password for KDE — Klipper keeps them out of its history. Other clipboard managers may ignore the mark. The app clears the clipboard after the set time, also in the background, on lock and on quit, but only if its own copy is still there. The same applies to text you select in the app, with mouse or keyboard, including Tab into a filled password field (on Linux instantly pasteable with a middle click). Klipper can mirror every copy into this middle-click selection as well (setting “Keep the selection and clipboard the same”) — the app clears it there too. Selected text does not carry the KDE mark: if Klipper is set to keep the selection in its history, turn that off. Ctrl+C and Ctrl+X in the app copy like the copy button.</li><li><strong>Syncing with the phone:</strong> on the phone “Create backup” into a Syncthing folder, on the desktop import it under Backup — and the other way round. See “Backup &amp; Sync”.</li><li><strong>Locking:</strong> after inactivity and when the window is minimised or hidden (setting “Lock in background” — “background” here means minimised or hidden; switching to another window does not count, but it clears typed passphrases and PINs). On <strong>screen lock and suspend the desktop app does not lock by itself</strong> — inside the Flatpak it is not told. So use the system lock and set a short inactivity lock; Ctrl+L locks immediately.</li><li><strong>Keyboard:</strong> Ctrl+F search, Ctrl+N new entry, Ctrl+L lock, Ctrl+A selects only the content of a filled-in field, Esc closes. From about 1000 pixels window width, list and entry sit side by side.</li><li><strong>Honest limits:</strong> the desktop app ships its own browser engine (Electron) — security updates for it only arrive with a new app version, not through the system. No protection against screenshots (Linux has no way to block them). Under X11 every running program can read keyboard and clipboard; this applies to every password manager, Wayland separates programs better. No fingerprint.</li>",
  "help.h9":"Security in detail",
  "help.l9":"<li><strong>Key derivation:</strong> Argon2id (default 64 MiB, 3 passes) from your passphrase — memory-hard, so expensive for GPU attacks on a stolen file.</li><li><strong>Encryption:</strong> AES-256-GCM (WebCrypto). A random data key encrypts the vault; the passphrase only wraps that key. The file header is authenticated too — tampering is detected.</li><li><strong>Device:</strong> the Android app requests exactly two normal permissions, both for the fingerprint sensor: USE_BIOMETRIC and USE_FINGERPRINT (the latter only up to Android 8.1, brought in by the AndroidX biometric library). No internet, no storage, no contacts. Besides these the APK only carries the AndroidX-generated signature permission DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION, which grants nothing. It forbids screenshots and recents preview (FLAG_SECURE), excludes itself from cloud, adb and device-to-device backups (backup rules) and keeps its fields out of the Android autofill framework (since v1.13): another password manager set up as the autofill service no longer sees the passphrase fields and cannot offer to save them.</li><li><strong>Locking:</strong> after inactivity, in the background after a chosen time (or immediately), and manually. Locking removes keys and all rendered data from memory. With “immediately” the Android app also locks while the file picker is open — the chosen file (CSV, Proton, .vault) is not lost, the import continues after unlocking (for .vault and PGP with the passphrase prompt).</li><li><strong>Third-party code:</strong> only the Argon2 library hash-wasm (MIT) and the EFF word list, both bundled and hash-checked in the build. No CDN, no tracker. The OpenPGP reader for Proton exports is our own, deliberately small code (symmetric only, own AES block cipher checked against FIPS-197 vectors and WebCrypto in the test suite, integrity check); its keys are import-only and zeroed afterwards, the vault key never touches it.</li><li><strong>Limits:</strong> no autofill, no breach check. Fingerprint unlock is optional and honestly limited (see above). A passphrase cannot be recovered.</li><li class=\"no-desk\"><strong>Keyboard:</strong> The keyboard app on your phone sees everything you type. The Android app asks it not to learn from what you type (Gboard then shows its incognito icon). This is only a request: not every keyboard honours it, and the keyboard still sees what you type. To be sure, use a keyboard without personalised learning or turn it off there.</li>"
};
const T = {
  "err.setupShort":{de:"Mindestens 12 Zeichen.",en:"At least 12 characters."},
  "err.setupMismatch":{de:"Die Passphrasen stimmen nicht überein.",en:"Passphrases do not match."},
  "err.setupFailed":{de:"Einrichten fehlgeschlagen (WebCrypto/WASM nicht verfügbar?).",en:"Setup failed (WebCrypto/WASM unavailable?)."},
  "err.wrongPass":{de:"Falsche Passphrase oder beschädigter Tresor.",en:"Wrong passphrase or damaged vault."},
  "err.passEmpty":{de:"Bitte die Passphrase eingeben.",en:"Please enter the passphrase."},
  "err.fileBody":{de:"Der Schlüssel stimmt, aber die Datei wurde verändert oder ist beschädigt. Nichts wurde geändert, kein Fehlversuch gezählt.",en:"The key is correct, but the file was changed or is damaged. Nothing was changed, no failed attempt counted."},
  "err.fileContent":{de:"Die Datei ließ sich öffnen, ihr Inhalt ist aber beschädigt oder ungültig. Nichts wurde geändert.",en:"The file opened, but its content is damaged or invalid. Nothing was changed."},
  "err.wait":{de:"Zu viele Fehlversuche — bitte {s} s warten.",en:"Too many failed attempts — wait {s} s."},
  "err.fileFormat":{de:"Keine gültige Alien-Pass-.vault-Datei.",en:"Not a valid Alien Pass .vault file."},
  "err.fileNewer":{de:"Die Datei stammt aus einer neueren App-Version. Bitte App aktualisieren.",en:"The file comes from a newer app version. Please update the app."},
  "err.fileBounds":{de:"Die Datei verlangt unzulässige Argon2-Parameter — Import abgelehnt.",en:"The file demands out-of-bounds Argon2 parameters — import refused."},
  "err.vaultBounds":{de:"Die Tresordatei verlangt unzulässige Argon2-Parameter — nicht geöffnet, nichts wurde geändert.",en:"The vault file demands out-of-bounds Argon2 parameters — not opened, nothing was changed."},
  "err.fileLarge":{de:"Datei zu groß.",en:"File too large."},
  "err.tooMany":{de:"Zu viele Einträge (max. 10.000).",en:"Too many entries (max. 10,000)."},
  "err.saveFailed":{de:"Speichern fehlgeschlagen — Änderung verworfen (Speicher voll?).",en:"Save failed — change discarded (storage full?)."},
  "err.titleReq":{de:"Bitte einen Titel angeben.",en:"Please enter a title."},
  "err.extraHalf":{de:"Zusatzfeld {n}: Bezeichnung und Wert gehören zusammen — bitte beides ausfüllen oder die Zeile entfernen.",en:"Extra field {n}: label and value belong together — fill in both or remove the row."},
  "err.extraMax":{de:"Höchstens {n} Zusatzfelder je Eintrag.",en:"At most {n} extra fields per entry."},
  "f.extraName":{de:"Bezeichnung, z.B. App-PIN",en:"Label, e.g. app PIN"},"f.extraVal":{de:"Wert (geheim)",en:"Value (secret)"},"f.extraDel":{de:"Zusatzfeld entfernen",en:"Remove extra field"},"pw.toggle":{de:"Anzeigen / verbergen",en:"Show / hide"},
  "err.totpBad":{de:"TOTP-Schlüssel ungültig (Base32 oder otpauth://-Link erwartet).",en:"Invalid TOTP secret (expected Base32 or otpauth:// link)."},
  "err.cpShort":{de:"Neue Passphrase: mindestens 12 Zeichen.",en:"New passphrase: at least 12 characters."},
  "err.cpMismatch":{de:"Die neuen Passphrasen stimmen nicht überein.",en:"New passphrases do not match."},
  "err.cpWrong":{de:"Aktuelle Passphrase falsch.",en:"Current passphrase is wrong."},
  "busy.decrypting":{de:"Entschlüssele…",en:"Decrypting…"},
  "busy.creating":{de:"Erzeuge Schlüssel…",en:"Deriving key…"},
  "busy.changing":{de:"Ändere…",en:"Changing…"},
  "bench.run":{de:"Messe Argon2-Dauer auf diesem Gerät…",en:"Benchmarking Argon2 on this device…"},
  "bench.done":{de:"Standard (64 MiB) braucht hier ~{ms} ms je Entsperren.",en:"Standard (64 MiB) takes ~{ms} ms per unlock here."},
  "bench.light":{de:"Standard (64 MiB) braucht hier ~{ms} ms — „Leicht“ vorgewählt.",en:"Standard (64 MiB) takes ~{ms} ms here — “Light” preselected."},
  "bench.strong":{de:"Standard (64 MiB) braucht hier nur ~{ms} ms — „Stark“ vorgewählt.",en:"Standard (64 MiB) takes only ~{ms} ms here — “Strong” preselected."},
  "toast.vaultCreated":{de:"Tresor erstellt — Passphrase sicher aufbewahren!",en:"Vault created — keep the passphrase safe!"},
  "toast.autolocked":{de:"Automatisch gesperrt",en:"Locked automatically"},
  "toast.saved":{de:"Gespeichert",en:"Saved"},
  "toast.trashed":{de:"In den Papierkorb gelegt — {d} Tage wiederherstellbar",en:"Moved to the trash — restorable for {d} days"},
  "toast.restored":{de:"Eintrag wiederhergestellt",en:"Entry restored"},
  "toast.purged":{de:"Eintrag endgültig gelöscht",en:"Entry permanently deleted"},
  "toast.trashEmptied":{de:"Papierkorb geleert",en:"Trash emptied"},
  "trash.btn":{de:"Papierkorb",en:"Trash"},
  "trash.count":{de:"{n} im Papierkorb — jeweils {d} Tage ab dem Löschen wiederherstellbar (höchstens {m}).",en:"{n} in the trash — each restorable for {d} days after deletion (at most {m})."},
  "trash.countFull":{de:"{n} im Papierkorb — das ist die Höchstzahl. Jede weitere Löschung vernichtet die älteste sofort und endgültig.",en:"{n} in the trash — that is the maximum. Every further deletion destroys the oldest one immediately and for good."},
  "trash.empty":{de:"Der Papierkorb ist leer.",en:"The trash is empty."},
  "trash.untitled":{de:"(ohne Titel)",en:"(untitled)"},
  "trash.deletedOn":{de:"gelöscht am {d}",en:"deleted on {d}"},
  "trash.restore":{de:"Wiederherstellen",en:"Restore"},
  "trash.purge":{de:"Endgültig löschen",en:"Delete permanently"},
  "toast.passChanged":{de:"Passphrase geändert, Datenschlüssel erneuert",en:"Passphrase changed, data key rotated"},
  "toast.passChangedBio":{de:"Passphrase geändert, Datenschlüssel erneuert — Fingerabdruck deaktiviert, in den Einstellungen neu aktivieren",en:"Passphrase changed, data key rotated — fingerprint disabled, re-enable it in Settings"},
  "busy.checking":{de:"Prüfe…",en:"Checking…"},
  "bio.promptTitle":{de:"Alien Pass",en:"Alien Pass"},
  "bio.promptUnlock":{de:"Tresor entsperren",en:"Unlock vault"},
  "bio.promptEnroll":{de:"Fingerabdruck-Entsperren aktivieren",en:"Enable fingerprint unlock"},
  "bio.promptRearm":{de:"Nach dem Neustart: Fingerabdruck neu bestätigen",en:"After restart: confirm fingerprint again"},
  "bio.usePass":{de:"Passphrase",en:"Passphrase"},
  "bio.afterReboot":{de:"Nach dem Neustart einmal die Passphrase eingeben — danach gilt der Fingerabdruck wieder.",en:"After the restart, enter the passphrase once — the fingerprint works again afterwards."},
  "bio.reset":{de:"Fingerabdruck-Entsperren wurde zurückgesetzt (neuer Fingerabdruck im System oder Schlüssel ungültig). In den Einstellungen neu aktivieren.",en:"Fingerprint unlock was reset (new fingerprint enrolled or key invalid). Re-enable it in Settings."},
  "bio.lockout":{de:"Zu viele Fehlversuche — der Sensor ist vorübergehend gesperrt. Bitte Passphrase.",en:"Too many attempts — the sensor is temporarily locked. Use the passphrase."},
  "bio.cancelled":{de:"Fingerabdruck abgebrochen — Entsperren bleibt bei der Passphrase",en:"Fingerprint cancelled — unlocking stays with the passphrase"},
  "bio.failed":{de:"Fingerabdruck nicht eingerichtet (Fehler im Keystore)",en:"Fingerprint not set up (keystore error)"},
  "bio.rearmRefused":{de:"Fingerabdruck NICHT wieder aktiviert: Seit dem Einrichten wurde im System ein Fingerabdruck registriert. Warst du das nicht selbst, prüfe die Fingerabdrücke in den Android-Einstellungen. Neu aktivieren geht in den Einstellungen.",en:"Fingerprint NOT re-enabled: a fingerprint was enrolled in the system since setup. If that was not you, check the fingerprints in Android settings. You can re-enable it in Settings."},
  "bio.enableRefused":{de:"Fingerabdruck NICHT aktiviert: Seit dem letzten Aktivieren wurde in Android ein Fingerabdruck neu registriert. Warst du das nicht selbst, prüfe die Fingerabdrücke in den Android-Einstellungen. Danach erneut aktivieren.",en:"Fingerprint NOT enabled: a fingerprint was newly enrolled in Android since it was last enabled. If that was not you, check the fingerprints in Android settings. Then enable it again."},
  "bio.alert":{de:"Fingerabdruck-Entsperren wurde abgeschaltet: Seit dem Einrichten wurde in Android ein Fingerabdruck neu registriert. Warst du das nicht selbst, prüfe sofort die Fingerabdrücke in den Android-Einstellungen (Sicherheit) und entferne fremde. Danach kannst du den Fingerabdruck in den Einstellungen bewusst neu aktivieren.",en:"Fingerprint unlock was switched off: a fingerprint was newly enrolled in Android since setup. If that was not you, check the fingerprints in Android settings (Security) right away and remove unknown ones. Afterwards you can deliberately re-enable fingerprint unlock in Settings."},
  "bio.alertOk":{de:"Gelesen",en:"Got it"},
  "bio.rearmNeeded":{de:"Fingerabdruck nach dem Update bitte einmal in den Einstellungen neu aktivieren — ab jetzt erkennt die App auch über einen Neustart hinweg, ob ein fremder Finger registriert wurde.",en:"After the update, please re-enable fingerprint unlock once in Settings — from now on the app notices a newly enrolled finger even across a reboot."},
  "bio.on":{de:"Fingerabdruck-Entsperren aktiv",en:"Fingerprint unlock active"},"bio.off":{de:"Fingerabdruck-Entsperren deaktiviert",en:"Fingerprint unlock disabled"},
  "bio.rearmed":{de:"Fingerabdruck wieder aktiv",en:"Fingerprint active again"},
  "bio.naEnrolled":{de:"Im System ist kein Fingerabdruck eingerichtet (Android-Einstellungen › Sicherheit).",en:"No fingerprint enrolled in the system (Android settings › Security)."},
  "bio.naHardware":{de:"Dieses Gerät hat keinen Fingerabdrucksensor der Klasse „stark“ (Android-Einstufung).",en:"This device has no fingerprint sensor of Android's 'strong' class."},
  "bio.naNow":{de:"Fingerabdrucksensor derzeit nicht verfügbar.",en:"Fingerprint sensor currently unavailable."},
  "confirm.bioDisable":{de:"Fingerabdruck-Entsperren wirklich deaktivieren?",en:"Really disable fingerprint unlock?"},
  "toast.suggest":{de:"Vorschlag eingetragen — jetzt aufschreiben!",en:"Suggestion filled in — write it down now!"},
  "toast.wordsMissing":{de:"Wortliste fehlt — Würfelwörter nicht verfügbar",en:"Word list missing — dice words unavailable"},
  "toast.noEntry":{de:"Kein Eintrag gewählt",en:"No entry selected"},
  "copy.done":{de:"{what} kopiert · wird in {s} s geleert",en:"{what} copied · cleared in {s} s"},
  "copy.doneNoClear":{de:"{what} kopiert",en:"{what} copied"},
  "copy.manual":{de:"Kopieren nicht möglich — bitte manuell markieren",en:"Copy not possible — please select manually"},
  "copy.empty":{de:"Nichts zu kopieren",en:"Nothing to copy"},
  "what.user":{de:"Nutzername",en:"Username"},"what.email":{de:"E-Mail",en:"E-mail"},"what.pass":{de:"Passwort",en:"Password"},"what.sel":{de:"Markierung",en:"Selection"},"what.url":{de:"URL",en:"URL"},
  "what.totp":{de:"Code",en:"Code"},"what.gen":{de:"Passwort",en:"Password"},"what.notes":{de:"Notizen",en:"Notes"},
  "what.holder":{de:"Inhaber",en:"Holder"},"what.number":{de:"Kartennummer",en:"Card number"},"what.expiry":{de:"Ablauf",en:"Expiry"},"what.cvv":{de:"CVV",en:"CVV"},"what.pin":{de:"PIN",en:"PIN"},"what.iban":{de:"IBAN",en:"IBAN"},"what.bic":{de:"BIC",en:"BIC"},"what.bank":{de:"Bank",en:"Bank"},
  "what.extra":{de:"Zusatzfeld",en:"Extra field"},"what.secret":{de:"Schlüssel",en:"Key"},"what.otpauth":{de:"otpauth-Link",en:"otpauth link"},
  "d.holder":{de:"Karteninhaber",en:"Cardholder"},"d.number":{de:"Kartennummer",en:"Card number"},"d.expiry":{de:"Gültig bis",en:"Valid until"},"d.cvv":{de:"Prüfnummer (CVV)",en:"Security code (CVV)"},"d.pin":{de:"PIN",en:"PIN"},"d.cat":{de:"Kategorie",en:"Category"},
  "d.bholder":{de:"Kontoinhaber",en:"Account holder"},"d.iban":{de:"IBAN / Kontonummer",en:"IBAN / account number"},"d.bic":{de:"BIC / SWIFT",en:"BIC / SWIFT"},"d.bank":{de:"Bank",en:"Bank"},
  "confirm.typeChange":{de:"Typ wechseln? Dabei werden gelöscht: {f}. Das lässt sich nicht rückgängig machen — auch nicht über ein Backup.",en:"Change the type? This deletes: {f}. It cannot be undone — not even from a backup."},
  "lostf.f-user":{de:"Nutzername",en:"username"},"lostf.f-email":{de:"E-Mail",en:"e-mail"},"lostf.f-pass":{de:"Passwort",en:"password"},"lostf.f-url":{de:"URL",en:"URL"},"lostf.f-totp":{de:"TOTP-Schlüssel",en:"TOTP secret"},
  "lostf.f-holder":{de:"Inhaber",en:"holder"},"lostf.f-number":{de:"Kartennummer",en:"card number"},"lostf.f-expiry":{de:"Ablauf",en:"expiry"},"lostf.f-cvv":{de:"CVV",en:"CVV"},"lostf.f-pin":{de:"PIN",en:"PIN"},
  "lostf.f-bholder":{de:"Kontoinhaber",en:"account holder"},"lostf.f-iban":{de:"IBAN",en:"IBAN"},"lostf.f-bic":{de:"BIC",en:"BIC"},"lostf.f-bank":{de:"Bank",en:"bank"},"lostf.f-bpin":{de:"PIN",en:"PIN"},
  "imp.truncated":{de:"{t} Eintrag/Einträge auf 10.000 Zeichen Notizen gekürzt.",en:"{t} entry/entries had notes cut at 10,000 characters."},
  "imp.hiddenOver":{de:"{n} versteckte(s) Feld(er) über dem Deckel von {m} je Eintrag stehen im KLARTEXT in den Notizen — bitte prüfen.",en:"{n} hidden field(s) beyond the cap of {m} per entry are in the notes in PLAIN TEXT — please review."},
  "pill.fav":{de:"Favorit",en:"Favourite"},"pill.note":{de:"Notiz",en:"Note"},"pill.card":{de:"Karte",en:"Card"},"pill.bank":{de:"Konto",en:"Account"},"chip.all":{de:"Alle",en:"All"},"chip.none":{de:"Ohne Kategorie",en:"No category"},
  "err.totp6":{de:"Bitte den 6-stelligen Code eingeben.",en:"Please enter the 6-digit code."},
  "err.totpSetupBad":{de:"Code stimmt nicht. In Aegis prüfen.",en:"Code doesn't match. Check in Aegis."},
  "confirm.totpDisable":{de:"Aegis-Hürde wirklich deaktivieren?",en:"Really disable the Aegis hurdle?"},
  "toast.totpOn":{de:"Aegis-Hürde aktiv",en:"Aegis hurdle active"},"toast.totpOff":{de:"Aegis-Hürde deaktiviert",en:"Aegis hurdle disabled"},
  "toast.qrSaved":{de:"QR als Bild gespeichert",en:"QR saved as image"},"toast.qrSaveFail":{de:"QR-Speichern fehlgeschlagen",en:"Saving QR failed"},"toast.noQr":{de:"Kein QR vorhanden",en:"No QR available"},
  "busy.importing":{de:"Importiere…",en:"Importing…"},
  "pt.done":{de:"{n} Einträge aus {v} Proton-Tresor(en) importiert, {s} Dubletten übersprungen, {k} nicht übernommen (Papierkorb/leer).",en:"{n} entries imported from {v} Proton vault(s), {s} duplicates skipped, {k} not imported (trash/empty)."},
  "pt.needPass":{de:"PGP-verschlüsselter Export erkannt — Passphrase eingeben.",en:"PGP-encrypted export detected — enter the passphrase."},
  "pt.wrongPass":{de:"Falsche Passphrase oder beschädigte Datei.",en:"Wrong passphrase or damaged file."},
  "pt.algo":{de:"Diese Export-Variante wird nicht unterstützt (z.B. neues OpenPGP-Format mit AEAD/Argon2 oder Public-Key). Bitte den Export unverschlüsselt als ZIP/JSON oder als CSV verwenden.",en:"This export variant is not supported (e.g. new OpenPGP format with AEAD/Argon2 or public-key). Please use the unencrypted ZIP/JSON export or CSV."},
  "pt.bad":{de:"Kein Proton-Pass-Export (erwartet: ZIP mit data.pgp/data.json, .pgp oder .json).",en:"Not a Proton Pass export (expected: ZIP with data.pgp/data.json, .pgp or .json)."},
  "pt.mdc":{de:"Integritätsprüfung fehlgeschlagen: Die Datei wurde verändert oder ist beschädigt (selten: falsche Passphrase). Nichts importiert.",en:"Integrity check failed: the file was modified or is damaged (rarely: wrong passphrase). Nothing imported."},
  "bio.wrapMismatch":{de:"Der Passphrase-Schlüssel der Tresordatei wurde verändert — Fingerabdruck verweigert. Bitte Passphrase; falls sie nicht mehr passt, das letzte Backup zurückspielen.",en:"The vault file's passphrase key was altered — fingerprint refused. Use the passphrase; if it no longer works, restore the last backup."},
  "bio.aborted":{de:"Fingerabdruck nicht aktiviert — Vorgang durch Sperre oder Passphrase-Wechsel abgebrochen",en:"Fingerprint not enabled — interrupted by lock or passphrase change"},
  "bio.busy":{de:"Bitte erst den laufenden Fingerabdruck-Vorgang abschließen.",en:"Finish the pending fingerprint step first."},
  "bio.held":{de:"Bewusst gesperrt: Diesmal ist die Passphrase nötig — danach gilt der Fingerabdruck wieder.",en:"Locked deliberately: the passphrase is required this time — the fingerprint works again afterwards."},
  "pin.format":{de:"Die PIN muss aus {a} bis {b} Ziffern bestehen.",en:"The PIN must be {a} to {b} digits."},
  "pin.mismatch":{de:"Die beiden PINs stimmen nicht überein.",en:"The two PINs do not match."},
  "pin.wrong":{de:"Falsche PIN — noch {n} Versuch(e), danach ist die PIN verworfen.",en:"Wrong PIN — {n} attempt(s) left, then the PIN is discarded."},
  "pin.dropped":{de:"Drei Fehlversuche: Das Schnell-Entsperren per PIN wurde verworfen. Bitte die Passphrase eingeben; danach lässt sich in den Einstellungen eine neue PIN einrichten.",en:"Three wrong attempts: quick unlock with a PIN was discarded. Enter the passphrase; afterwards you can set up a new PIN in Settings."},
  "pin.fileChanged":{de:"Die Tresordatei hat sich geändert — die PIN gilt nicht mehr. Bitte die Passphrase eingeben.",en:"The vault file has changed — the PIN no longer applies. Please enter the passphrase."},
  "pin.on":{de:"Schnell-Entsperren per PIN aktiv — bis die App beendet wird, höchstens 24 Stunden",en:"Quick unlock with a PIN active — until the app is quit, at most 24 hours"},
  "pin.off":{de:"PIN verworfen — beim nächsten Entsperren gilt die Passphrase",en:"PIN discarded — the next unlock needs the passphrase"},
  "pin.busy":{de:"Bitte erst den laufenden PIN-Vorgang abschließen.",en:"Finish the pending PIN step first."},
  "pin.expired":{de:"Die PIN ist abgelaufen (24 Stunden) — bitte die Passphrase eingeben; danach lässt sich eine neue PIN einrichten.",en:"The PIN has expired (24 hours) — please enter the passphrase; afterwards you can set up a new PIN."},
  "pin.failed":{de:"PIN konnte nicht eingerichtet werden.",en:"The PIN could not be set up."},
  "pin.aborted":{de:"PIN nicht eingerichtet — Vorgang durch Sperre oder Passphrase-Wechsel abgebrochen",en:"PIN not set up — interrupted by lock or passphrase change"},
  "bio.tampered":{de:"Der Fingerabdruck-Slot wurde verändert — Fingerabdruck verworfen. Bitte die Passphrase eingeben und den Fingerabdruck in den Einstellungen bewusst neu aktivieren.",en:"The fingerprint slot was altered — fingerprint discarded. Enter the passphrase and deliberately re-enable the fingerprint in Settings."},
  "confirm.pinDisable":{de:"Schnell-Entsperren per PIN wirklich verwerfen? Beim nächsten Entsperren wird die Passphrase verlangt.",en:"Really discard quick unlock with a PIN? The next unlock will require the passphrase."},
  "pt.zip64":{de:"ZIP zu groß/ZIP64 — bitte ohne Dateianhänge exportieren.",en:"ZIP too large/ZIP64 — please export without file attachments."},
  "add.titleNew":{de:"Neuer Eintrag",en:"New entry"},
  "add.titleEdit":{de:"Eintrag bearbeiten",en:"Edit entry"},
  "list.empty":{de:"Noch keine Einträge.\nTippe auf + oder importiere unter „Sicherung“ aus Proton Pass, KeePassXC oder Bitwarden.",en:"No entries yet.\nTap + or import under “Backup” from Proton Pass, KeePassXC or Bitwarden."},
  "list.noMatch":{de:"Keine Treffer.",en:"No matches."},
  "list.count1":{de:"1 Eintrag",en:"1 entry"},
  "list.count":{de:"{n} Einträge",en:"{n} entries"},
  "list.countOf":{de:"{n} von {t} Einträgen",en:"{n} of {t} entries"},
  "health.ok":{de:"Passwort-Gesundheit: keine Auffälligkeiten",en:"Password health: nothing to report"},
  "health.bad":{de:"{r} wiederverwendet · {w} kurz · {v} vorhersagbar",en:"{r} reused · {w} short · {v} predictable"},
  "badge.reused":{de:"doppelt",en:"reused"},"badge.weak":{de:"kurz",en:"short"},"badge.predictable":{de:"vorhersagbar",en:"predictable"},
  "d.user":{de:"Nutzername / E-Mail",en:"Username / e-mail"},"d.email":{de:"E-Mail",en:"E-mail"},"d.pass":{de:"Passwort",en:"Password"},"d.url":{de:"URL / App",en:"URL / app"},
  "d.totp":{de:"TOTP-Code",en:"TOTP code"},"d.notes":{de:"Notizen",en:"Notes"},
  "d.show":{de:"Anzeigen",en:"Show"},"d.hide":{de:"Verbergen",en:"Hide"},"d.copy":{de:"Kopieren",en:"Copy"},
  "d.meta":{de:"Angelegt {c} · Geändert {u}",en:"Created {c} · Updated {u}"},
  "d.fav":{de:"Favorit",en:"Favourite"},"d.unfav":{de:"Favorit entfernen",en:"Remove favourite"},
  "confirm.delete":{de:"Eintrag „{t}“ in den Papierkorb legen? {d} Tage wiederherstellbar, danach endgültig. (Wird beim Sync auf andere Geräte übernommen.)",en:"Move “{t}” to the trash? Restorable for {d} days, then gone for good. (Deletion syncs to other devices.)"},
  "confirm.deleteFull":{de:"Eintrag „{t}“ in den Papierkorb legen? Der Papierkorb ist voll ({m}) — dabei wird „{o}“ (gelöscht am {od}) sofort und endgültig vernichtet. (Die Löschung wird beim Sync übernommen, der Papierkorb-Inhalt bleibt auf diesem Gerät.)",en:"Move “{t}” to the trash? The trash is full ({m}) — doing so destroys “{o}” (deleted on {od}) immediately and for good. (The deletion syncs to other devices, the trash content stays on this one.)"},
  "confirm.purge":{de:"„{t}“ endgültig löschen? Das lässt sich nicht rückgängig machen.",en:"Delete “{t}” permanently? This cannot be undone."},
  // Rückfrage-Dialog (v1.9): je Frage der passende Knopf, nie nur „OK“
  "dlg.ok":{de:"OK",en:"OK"},"dlg.cancel":{de:"Abbrechen",en:"Cancel"},"dlg.useAnyway":{de:"Trotzdem verwenden",en:"Use anyway"},"dlg.tryAnyway":{de:"Trotzdem versuchen",en:"Try anyway"},
  "dlg.convert":{de:"Typ wechseln",en:"Change type"},"dlg.toTrash":{de:"In den Papierkorb",en:"Move to trash"},"dlg.deleteForever":{de:"Endgültig löschen",en:"Delete permanently"},
  "dlg.disable":{de:"Deaktivieren",en:"Disable"},"dlg.discard":{de:"Verwerfen",en:"Discard"},"dlg.wipe":{de:"Tresor löschen",en:"Delete vault"},"dlg.catPh":{de:"Kategorie (leer = ohne)",en:"Category (empty = none)"},
  "toast.undo":{de:"Rückgängig",en:"Undo"},"toast.undoGone":{de:"Der Eintrag ist nicht mehr im Papierkorb.",en:"The entry is no longer in the trash."},
  // Mehrfachauswahl (v1.9)
  "sel.count":{de:"{n} ausgewählt",en:"{n} selected"},"sel.count1":{de:"1 ausgewählt",en:"1 selected"},"sel.fav":{de:"Favorit",en:"Favourite"},"sel.unfav":{de:"Favorit entfernen",en:"Remove favourite"},
  "confirm.selDelete":{de:"{n} Einträge in den Papierkorb legen? {d} Tage wiederherstellbar, danach endgültig. (Wird beim Sync auf andere Geräte übernommen.)",en:"Move {n} entries to the trash? Restorable for {d} days, then gone for good. (Deletion syncs to other devices.)"},
  "confirm.selDeleteFull":{de:"{n} Einträge in den Papierkorb legen? Der Papierkorb fasst {m} — dabei werden die {o} ältesten darin sofort und endgültig vernichtet.",en:"Move {n} entries to the trash? The trash holds {m} — the {o} oldest in it will be destroyed immediately and for good."},
  "confirm.selCat":{de:"Kategorie für {n} Einträge:",en:"Category for {n} entries:"},
  "toast.selTrashed":{de:"{n} Einträge im Papierkorb",en:"{n} entries in the trash"},"toast.selRestored":{de:"{n} Einträge wiederhergestellt",en:"{n} entries restored"},
  "toast.selTooMany":{de:"Höchstens {m} Einträge auf einmal in den Papierkorb — bitte die Auswahl verkleinern.",en:"At most {m} entries to the trash at once — please reduce the selection."},
  "toast.selRestoredPart":{de:"{n} von {t} Einträgen wiederhergestellt — mehr passen nicht (max. 10.000), der Rest bleibt im Papierkorb.",en:"{n} of {t} entries restored — no room for more (max. 10,000), the rest stays in the trash."},
  "toast.catSet":{de:"{n} Einträge jetzt in „{c}“",en:"{n} entries now in “{c}”"},"toast.catSet1":{de:"1 Eintrag jetzt in „{c}“",en:"1 entry now in “{c}”"},
  "toast.catCleared":{de:"{n} Einträge ohne Kategorie",en:"{n} entries without category"},"toast.catCleared1":{de:"1 Eintrag ohne Kategorie",en:"1 entry without category"},
  "toast.selFav":{de:"{n} Einträge als Favorit markiert",en:"{n} entries marked as favourite"},"toast.selUnfav":{de:"{n} Einträge nicht mehr Favorit",en:"{n} entries no longer favourite"},
  "confirm.emptyTrash":{de:"Alle {n} Einträge im Papierkorb endgültig löschen? Das lässt sich nicht rückgängig machen.",en:"Permanently delete all {n} entries in the trash? This cannot be undone."},
  "confirm.wipe":{de:"Den Tresor auf diesem Gerät wirklich löschen? Ohne Backup sind alle Passwörter weg.",en:"Really delete the vault on this device? Without a backup all passwords are gone."},
  "confirm.bigKdf":{de:"Die Datei verlangt {m} MiB Arbeitsspeicher für Argon2 — das kann auf dem Handy abstürzen. Trotzdem versuchen?",en:"The file demands {m} MiB of memory for Argon2 — this may crash on a phone. Try anyway?"},
  "gen.bits":{de:"≈ {b} Bit Entropie",en:"≈ {b} bits of entropy"},
  "gen.noset":{de:"Mindestens einen Zeichensatz wählen.",en:"Select at least one character set."},
  "gen.done":{de:"Fertig",en:"Done"},
  "bk.done":{de:"Backup gespeichert: {n}",en:"Backup saved: {n}"},
  "bk.doneNative":{de:"Backup geschrieben nach Dokumente: {n}",en:"Backup written to Documents: {n}"},
  "bk.doneShare":{de:"Backup über den Teilen-Dialog bereitgestellt: {n} — dort ein Ziel wählen (Dateien, Syncthing …).",en:"Backup offered via the share sheet: {n} — pick a destination there (Files, Syncthing …)."},
  "bk.failed":{de:"Backup fehlgeschlagen: {e}",en:"Backup failed: {e}"},
  "err.storeRead":{de:"Tresor-Datei nicht lesbar — es wurde nichts überschrieben. Rechte und Datenträger prüfen, dann neu starten.",en:"Vault file not readable — nothing was overwritten. Check permissions and disk, then restart."},
  "bk.none":{de:"Noch kein Backup. Sicherung › Backup erstellen.",en:"No backup yet. Backup › Create backup."},
  "bk.stale":{de:"Letztes Backup vor {d} Tagen — seitdem {n} Änderung(en).",en:"Last backup {d} days ago — {n} change(s) since."},
  "bk.readErr":{de:"Datei konnte nicht gelesen werden.",en:"Could not read the file."},
  "bk.merged":{de:"Zusammengeführt: {a} neu, {u} aktualisiert, {d} gelöscht ({t} Löschmarken in der Datei).",en:"Merged: {a} new, {u} updated, {d} deleted ({t} deletion markers in the file)."},
  "bk.wiped":{de:"{n} eigene Papierkorb-Einträge wurden dabei geleert.",en:"{n} of your own trash entries were emptied in the process."},
  "bk.mergeFail":{de:"Falsche Passphrase oder beschädigte Datei.",en:"Wrong passphrase or damaged file."},
  "csv.unknown":{de:"Format nicht erkannt — Kopfzeile braucht mindestens Titel/Name und Passwort.",en:"Format not recognised — header needs at least title/name and password."},
  "csv.done":{de:"{n} Einträge importiert ({f}), {s} Dubletten übersprungen, {b} Zeilen unbrauchbar. Jetzt die CSV-Datei löschen!",en:"{n} entries imported ({f}), {s} duplicates skipped, {b} rows unusable. Delete the CSV file now!"},
  "csv.empty":{de:"Keine Datenzeilen gefunden.",en:"No data rows found."},
  "imp.deferred":{de:"Datei gewählt — zum Importieren entsperren.",en:"File chosen — unlock to import."},
  "fmt.proton":{de:"Proton Pass",en:"Proton Pass"},"fmt.keepassxc":{de:"KeePassXC",en:"KeePassXC"},"fmt.bitwarden":{de:"Bitwarden",en:"Bitwarden"},"fmt.generic":{de:"generisches CSV",en:"generic CSV"},
  "fmt.google":{de:"Google Passwortmanager / Chrome",en:"Google Password Manager / Chrome"},"fmt.apple":{de:"Apple Passwörter",en:"Apple Passwords"},"fmt.firefox":{de:"Firefox",en:"Firefox"},
  "fmt.lastpass":{de:"LastPass",en:"LastPass"},"fmt.1password":{de:"1Password",en:"1Password"},"fmt.nordpass":{de:"NordPass",en:"NordPass"},
  "about":{de:"Alien Pass v{v} · Argon2id m={m} MiB t={t} p={p} · AES-256-GCM",en:"Alien Pass v{v} · Argon2id m={m} MiB t={t} p={p} · AES-256-GCM"},
  "pass.s0":{de:"zu kurz (mind. 12 Zeichen)",en:"too short (min. 12 characters)"},
  "pass.s1":{de:"okay — länger ist besser",en:"okay — longer is better"},
  "pass.s2":{de:"stark",en:"strong"},
  "pass.s3":{de:"sehr stark",en:"very strong"},
  "pass.est":{de:"Schätzung: {s}",en:"estimate: {s}"},"pass.has":{de:"enthält {why}",en:"contains {why}"},
  "pass.weak":{de:"vorhersagbar: {why}",en:"predictable: {why}"},
  "why.repeat":{de:"Wiederholung",en:"repetition"},"why.seq":{de:"Zeichenfolge",en:"sequence"},"why.keyboard":{de:"Tastaturfolge",en:"keyboard pattern"},
  "why.year":{de:"Jahreszahl",en:"year"},"why.common":{de:"häufiges Wort",en:"common word"},"why.digits":{de:"nur Ziffern",en:"digits only"},
  "why.variety":{de:"wenige verschiedene Zeichen",en:"few distinct characters"},
  "confirm.weakPass":{de:"Diese Passphrase ist vorhersagbar ({why}).\n\nSie schützt auch jedes Backup — eine gestohlene Backup-Datei lässt sich offline beliebig oft durchprobieren. Besser: der Vorschlag-Button (sechs Würfelwörter).\n\nTrotzdem verwenden?",en:"This passphrase is predictable ({why}).\n\nIt also protects every backup — a stolen backup file can be guessed offline as often as an attacker likes. Better: the suggest button (six dice words).\n\nUse it anyway?"},
  "confirm.weakPassCp":{de:"Diese Passphrase ist vorhersagbar ({why}).\n\nSie schützt auch jedes künftige Backup — eine gestohlene Backup-Datei lässt sich offline beliebig oft durchprobieren. Besser: sechs Würfelwörter aus dem Generator-Tab (Modus „Würfelwörter“).\n\nTrotzdem verwenden?",en:"This passphrase is predictable ({why}).\n\nIt also protects every future backup — a stolen backup file can be guessed offline as often as an attacker likes. Better: six dice words from the generator tab (mode “Dice words”).\n\nUse it anyway?"},
  "nocrypto":{de:"Dieser Browser unterstützt kein WebCrypto/WebAssembly oder läuft nicht im sicheren Kontext. Bitte die App verwenden oder die Seite über https:// bzw. localhost öffnen.",en:"This browser lacks WebCrypto/WebAssembly or is not a secure context. Please use the app or open the page via https:// or localhost."}
};
const _qsLang = new URLSearchParams(window.location.search).get('lang');
let LANG = (_qsLang==='de'||_qsLang==='en') ? _qsLang
  : (['de','en'].includes(localStorage.getItem(LANG_KEY)) ? localStorage.getItem(LANG_KEY) : ((navigator.language||'de').toLowerCase().indexOf('de')===0?'de':'en'));
const _i18nCache = new WeakMap();
function tr(key, params){ const e=T[key]; const s=e?(e[LANG]!==undefined?e[LANG]:e.de):key; return params?s.replace(/\{(\w+)\}/g,(m,k)=>Object.prototype.hasOwnProperty.call(params,k)?String(params[k]):m):s; }
function applyI18n(){
  document.querySelectorAll('[data-i18n],[data-i18n-html],[data-i18n-ph],[data-i18n-title],[data-i18n-aria]').forEach(el=>{
    let c=_i18nCache.get(el); if(!c){ c={}; _i18nCache.set(el,c); }
    [['data-i18n','textContent'],['data-i18n-html','innerHTML'],['data-i18n-ph','placeholder'],['data-i18n-title','title'],['data-i18n-aria','ariaLabel']].forEach(([attr,prop])=>{   // ariaLabel = aria-label (v1.22, Review v1.20 H-6)
      const key=el.getAttribute(attr); if(!key) return;
      if(c[prop]===undefined) c[prop]=el[prop];
      const en=I18N[key];
      el[prop]=(LANG==='en'&&en!==undefined)?en:c[prop];
    });
  });
  document.documentElement.setAttribute('lang',LANG);
  const lb=document.getElementById('lang-btn'); if(lb) lb.textContent=(LANG==='de'?'DE':'EN');
  const dl=document.getElementById('donate-link'); if(dl) dl.href='https://alien-investor.org/'+(LANG==='en'?'en/':'')+'spenden.html';   // Desktop-Hülle: genau diese zwei in LINKS
  document.querySelectorAll('.pw-eye').forEach(b=>{ b.title=tr('pw.toggle'); });
  if(typeof App!=='undefined'&&App.syncCombos) App.syncCombos();   // Optionen tragen data-i18n → Knopfbeschriftung nachziehen
}
function setLang(l){ LANG=l; try{localStorage.setItem(LANG_KEY,l);}catch(_){ } applyI18n(); if(typeof App!=='undefined'&&App.relabel) App.relabel(); }

/* === VAULT-FORMAT BEGIN ===
   Reine Funktionen ohne DOM: Bytes/Base64/Base32, Zufall, Argon2id-Schlüsselhierarchie,
   Dateiformat AIPV1, Sanitizer, Merge, TOTP, Generator, CSV-Parser + Import-Mapping.
   roundtrip-test.mjs evaluiert GENAU diesen Textabschnitt in Node (keine Nachbildung). */
const enc = new TextEncoder(), dec = new TextDecoder();
function bufToB64(buf){let b='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i++)b+=String.fromCharCode(u[i]);return btoa(b);}
function b64ToBuf(b64){const s=atob(b64);const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer;}
function b64Bytes(s){ if(typeof s!=='string'||!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) return null; try{ return new Uint8Array(b64ToBuf(s)); }catch(_){ return null; } }
const B32A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32Encode(bytes){let bits=0,val=0,out='';for(const b of bytes){val=(val<<8)|b;bits+=8;while(bits>=5){out+=B32A[(val>>>(bits-5))&31];bits-=5;}}if(bits>0)out+=B32A[(val<<(5-bits))&31];return out;}
function base32Decode(str){str=str.toUpperCase().replace(/=+$/,'').replace(/\s/g,'');let bits=0,val=0;const out=[];for(const c of str){const idx=B32A.indexOf(c);if(idx<0)continue;val=(val<<5)|idx;bits+=5;if(bits>=8){out.push((val>>>(bits-8))&0xff);bits-=8;}}return new Uint8Array(out);}
function rand(n){ return crypto.getRandomValues(new Uint8Array(n)); }
// Gleichverteilt in [0,n) ohne Modulo-Bias (Rejection-Sampling über 32-Bit-Werte)
function randInt(n){ if(!Number.isInteger(n)||n<=0||n>0x100000000) throw new Error('range'); const limit=Math.floor(0x100000000/n)*n; const buf=new Uint32Array(1); for(;;){ crypto.getRandomValues(buf); if(buf[0]<limit) return buf[0]%n; } }
function cryptoId(){ return Array.from(rand(8),b=>b.toString(16).padStart(2,'0')).join(''); }
function passBytes(p){ return enc.encode(String(p).normalize('NFKC')); }

/* ---------- Dateiformat AIPV1 + Schlüsselhierarchie ----------
   KEK = Argon2id(Passphrase) verpackt den zufälligen DEK (AES-KW-frei: AES-GCM wrapKey mit AAD).
   AAD bindet magic/ver/KDF-Parameter/Salt + Rolle (wrap|body) — aus DEKODIERTEN Werten kanonisch
   erzeugt, auf Lese- UND Schreibpfad identisch. */
const MAGIC='AIPV1', FILE_VER=1;
const KDF_DEFAULT={m:65536,t:3,p:1};
const KDF_BOUNDS={mMin:8192,mMax:262144,tMin:1,tMax:16,pMin:1,pMax:4,budget:786432};
const KDF_CONFIRM_M=131072;
const MAX_FILE_BYTES=20*1024*1024, MAX_ENTRIES=10000, MAX_CSV_ROWS=4*MAX_ENTRIES;   // CSV: Dubletten/unbrauchbare Zeilen dürfen mitzählen, darum das Vierfache
function kdfOk(k){ const B=KDF_BOUNDS; return !!k && Number.isInteger(k.m)&&Number.isInteger(k.t)&&Number.isInteger(k.p)
  && k.m>=B.mMin&&k.m<=B.mMax && k.t>=B.tMin&&k.t<=B.tMax && k.p>=B.pMin&&k.p<=B.pMax && k.m*k.t<=B.budget; }
function aad(kdf, role){ return enc.encode(`${MAGIC}|${FILE_VER}|argon2id|${kdf.m}|${kdf.t}|${kdf.p}|${bufToB64(kdf.salt)}|${role}`); }
async function argon2Raw(pass, kdf){
  if(!kdfOk(kdf)) throw new Error('kdfbounds');
  const raw=await globalThis.hashwasm.argon2id({password:pass, salt:kdf.salt, parallelism:kdf.p, iterations:kdf.t, memorySize:kdf.m, hashLength:32, outputType:'binary'});
  if(pass instanceof Uint8Array) pass.fill(0);
  return raw;
}
async function deriveKek(pass, kdf){
  const raw=await argon2Raw(pass, kdf);
  const key=await crypto.subtle.importKey('raw', raw, {name:'AES-GCM'}, false, ['wrapKey','unwrapKey']);
  raw.fill(0); return key;
}
function newDek(){ return crypto.subtle.generateKey({name:'AES-GCM',length:256}, true, ['encrypt','decrypt']); }
// Rolle 'wrap' = Passphrase-Slot in der Datei; 'bio' = Fingerabdruck-Slot (außerhalb der Datei, an denselben Header gebunden)
async function wrapDek(dek, kek, kdf, role){ const iv=rand(12); const ct=new Uint8Array(await crypto.subtle.wrapKey('raw', dek, kek, {name:'AES-GCM', iv, additionalData:aad(kdf,role||'wrap')})); return {iv, ct}; }
function unwrapDek(wrap, kek, kdf, extractable, role){ return crypto.subtle.unwrapKey('raw', wrap.ct, kek, {name:'AES-GCM', iv:wrap.iv, additionalData:aad(kdf,role||'wrap')}, {name:'AES-GCM',length:256}, !!extractable, ['encrypt','decrypt']); }
/* Fingerabdruck-Slot: 32 Byte Zufall (nur der Android-Keystore gibt sie nach Fingerabdruck heraus) werden als nicht
   extrahierbarer Wrap-Schlüssel importiert; der Blob {iv,ct} liegt unter 'ai-pass-bio' und wird NIE exportiert. */
function bioKey(raw){ if(!(raw instanceof Uint8Array)||raw.length!==32) throw new Error('biokey'); return crypto.subtle.importKey('raw', raw, {name:'AES-GCM'}, false, ['wrapKey','unwrapKey']); }
// `w` = b64 des Passphrase-Wrap-Ciphertexts, für den der Slot erzeugt wurde: doBio übernimmt f.wrap nur, wenn es dazu passt —
// sonst könnte ein manipulierter wrap in der Datei per Fingerabdruck-Sitzung stillschweigend weitergeschrieben und in jedes Backup kopiert werden (Audit run-3 #3)
// `wi` (v1.8, Audit run-8 #1) = b64 der Wrap-IV, OPTIONAL: Slots von ≤ v1.7 tragen nur `w` und laufen unverändert weiter; neue Slots binden
// IV + Ciphertext, damit eine gekippte IV nicht ungeprüft in die Sitzung und mit dem nächsten persist() in Datei und Backups wandert.
function parseBioBlob(raw){ if(typeof raw!=='string'||raw.length>512) return null; let o; try{ o=JSON.parse(raw); }catch(_){ return null; } if(!o||typeof o!=='object') return null; const iv=b64Bytes(o.iv), ct=b64Bytes(o.ct), w=b64Bytes(o.w); if(!(iv&&iv.length===12&&ct&&ct.length===48&&w&&w.length===48)) return null;
  // `k` (v1.23, Querfund Alien Notes v1.14 run-12 a2-1) = AAD-Zeichenkette der Rolle wrap (m/t/p/Salz), OPTIONAL: Slots bis v1.22 tragen sie nicht und bekommen sie
  // per bioAddK nachgetragen, sobald ein Auspacken den Kopf bestätigt hat (a3-1)
  let k=null; if(o.k!==undefined&&o.k!==null){ if(typeof o.k!=='string'||!o.k||o.k.length>200) return null; k=o.k; }
  if(o.wi===undefined||o.wi===null) return {iv,ct,w:o.w,wi:null,k}; const wi=b64Bytes(o.wi); return (wi&&wi.length===12)?{iv,ct,w:o.w,wi:o.wi,k}:null; }
function serializeBioBlob(blob, wrapCt, wrapIv, kdf){ if(!(wrapCt instanceof Uint8Array)||wrapCt.length!==48) throw new Error('bioblob'); if(wrapIv!==undefined&&!(wrapIv instanceof Uint8Array&&wrapIv.length===12)) throw new Error('bioblob');
  const o={iv:bufToB64(blob.iv), ct:bufToB64(blob.ct), w:bufToB64(wrapCt)}; if(wrapIv) o.wi=bufToB64(wrapIv); if(kdf) o.k=dec.decode(aad(kdf,'wrap')); return JSON.stringify(o); }
// Passt der Passphrase-Slot der Datei zum Fingerabdruck-Blob? Ciphertext immer, IV und KDF-Kopf nur wenn der Blob sie kennt (Übergang ≤ v1.7 bzw. ≤ v1.22).
// Ohne den Kopf scheiterte das Auspacken bei verändertem m/t/p/Salz an der AAD der Rolle bio — und der Slot wurde samt Keystore gelöscht (v1.23, in Pass gemessen)
function bioWrapOk(blob, wrap, kdf){ return !!blob&&!!wrap&&blob.w===bufToB64(wrap.ct)&&(!blob.wi||blob.wi===bufToB64(wrap.iv))&&(!blob.k||(!!kdf&&blob.k===dec.decode(aad(kdf,'wrap')))); }
// Bindung des PIN-Slots (nur RAM) an die Datei: KDF-Header (m/t/p/Salz über die AAD-Zeichenkette) + Wrap-IV + Wrap-Ciphertext — jede Abweichung
// heißt „Datei geändert“, nie „falsche PIN“ (Audit run-8 #1/#10)
function wrapTag(kdf, wrap){ return dec.decode(aad(kdf,'wrap'))+'|'+bufToB64(wrap.iv)+'|'+bufToB64(wrap.ct); }
async function encryptBody(obj, dek, kdf){ const iv=rand(12); const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(kdf,'body')}, dek, enc.encode(JSON.stringify(obj)))); return {iv,ct}; }
// GCM-Fehler am Body heißt 'body', ein JSON-Fehler danach 'format' (v1.23, Querfund Alien Notes v1.14 run-12 a-1, in Pass gemessen): alle Aufrufer erreichen
// decryptBody erst nach gelungenem unwrapDek, der Schlüssel stimmte also — die Datei wurde verändert oder ist beschädigt. Die Pforten zählen dann keinen
// Fehlversuch und behalten Fingerabdruck- und PIN-Slot (vorher: Fehlversuch, Fingerabdruck samt Keystore gelöscht, PIN nach drei Versuchen verworfen).
async function decryptBody(body, dek, kdf){ let pt; try{ pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:body.iv,additionalData:aad(kdf,'body')}, dek, body.ct); }catch(_){ throw new Error('body'); }
  try{ return JSON.parse(dec.decode(pt)); }catch(_){ throw new Error('format'); } }
function serializeFile(kdf, wrap, body){
  return JSON.stringify({magic:MAGIC, ver:FILE_VER,
    kdf:{name:'argon2id', m:kdf.m, t:kdf.t, p:kdf.p, salt:bufToB64(kdf.salt)},
    wrap:{iv:bufToB64(wrap.iv), ct:bufToB64(wrap.ct)},
    body:{iv:bufToB64(body.iv), ct:bufToB64(body.ct)}});
}
// Prüft Struktur + Grenzen VOR jeder KDF-Arbeit. Wirft Error('format'|'newer'|'kdfbounds'|'toolarge').
function parseFile(raw){
  if(typeof raw!=='string') throw new Error('format');
  if(raw.length>MAX_FILE_BYTES) throw new Error('toolarge');
  let f; try{ f=JSON.parse(raw); }catch(_){ throw new Error('format'); }
  if(!f||typeof f!=='object'||f.magic!==MAGIC) throw new Error('format');
  if(f.ver!==FILE_VER) throw new Error((Number.isInteger(f.ver)&&f.ver>FILE_VER)?'newer':'format');
  const k=f.kdf; if(!k||typeof k!=='object'||k.name!=='argon2id') throw new Error('format');
  const kdf={m:k.m, t:k.t, p:k.p, salt:b64Bytes(k.salt)};
  if(!kdf.salt||kdf.salt.length!==16) throw new Error('format');
  if(!kdfOk(kdf)) throw new Error('kdfbounds');
  const wrap={iv:b64Bytes(f.wrap&&f.wrap.iv), ct:b64Bytes(f.wrap&&f.wrap.ct)};
  const body={iv:b64Bytes(f.body&&f.body.iv), ct:b64Bytes(f.body&&f.body.ct)};
  if(!wrap.iv||wrap.iv.length!==12||!wrap.ct||wrap.ct.length!==48) throw new Error('format');
  if(!body.iv||body.iv.length!==12||!body.ct||body.ct.length<16) throw new Error('format');
  return {kdf, wrap, body};
}

/* ---------- Vault-Objekt, Sanitizer, Merge ---------- */
const VAULT_VERSION=1;
const SETTINGS_ALLOWED={autolock:[0,1,2,5,15], bgLock:[0,30,60,300], clipClear:[0,15,30,60]};
const SETTINGS_DEFAULT={autolock:2, bgLock:30, clipClear:30};
const TOMBSTONE_DAYS=365, MAX_TOMBSTONES=2000;   // Löschmarken zählen NICHT zum Eintrags-Cap, sind aber separat begrenzt
// Papierkorb (v1.5): Inhalt gelöschter Einträge bleibt TRASH_DAYS erhalten, höchstens MAX_TRASH Stück.
// TRASH_DAYS MUSS < TOMBSTONE_DAYS sein — sonst könnte der ALTERS-Zweig von purgeTombstones einen
// Papierkorb-Eintrag MIT Inhalt droppen, statt ihn vorher auf die Löschmarke zurückzuschneiden.
// Der ANZAHL-Zweig ist damit NICHT abgedeckt; er zählt seit Audit run-5 nur noch gewipte Marken.
// MAX_TRASH ist die tragende Grenze, nicht Kosmetik: ein Eintrag kann ~22 KB tragen (notes 10k + pass 1k +
// url 2k + 8 Zusatzfelder), 2000 davon sprengten die localStorage-Quota.
const TRASH_DAYS=30, MAX_TRASH=200;
function emptyVault(){ return {version:VAULT_VERSION, entries:[], settings:Object.assign({},SETTINGS_DEFAULT), totp:null, meta:{lastBackup:null, lastBackupCount:0}}; }
const ID_RE=/^[0-9a-f]{16}$/;
const CAPS={title:200,user:200,pass:1000,url:2000,notes:10000,issuer:100,label:200,email:200,cat:40,holder:100,number:32,expiry:10,cvv:8,pin:12,iban:42,bic:11,bank:100,xname:40,xvalue:1000};
const EXTRA_MAX=8;   // Zusatzfelder je Eintrag (v1.4)
const ENTRY_TYPES=['login','note','card','bank'];
function str(v,cap){ return typeof v==='string' ? v.slice(0,cap) : ''; }
// Einzeilige Anzeigetexte (Titel, Kategorie): Steuer-, Nullbreiten- und Bidi-Zeichen raus, Whitespace auf ein Leerzeichen, getrimmt
const CTRL_RE=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g;   // Tab/LF/CR bleiben für den Whitespace-Kollaps
function line(v,cap){ return str(v,cap).replace(CTRL_RE,'').replace(/\s+/g,' ').trim(); }
function entryType(t){ return ENTRY_TYPES.includes(t)?t:'login'; }
// Kartendaten: frisches Objekt mit festen Feldern; komplett leer → null
function sanitizeCard(c){ if(!c||typeof c!=='object'||Array.isArray(c)) return null;
  const o={holder:str(c.holder,CAPS.holder).trim(), number:str(c.number,CAPS.number).replace(/[^0-9 ]/g,'').trim(), expiry:str(c.expiry,CAPS.expiry).trim(), cvv:str(c.cvv,CAPS.cvv).trim(), pin:str(c.pin,CAPS.pin).trim()};
  return (o.holder||o.number||o.expiry||o.cvv||o.pin)?o:null; }
// Bankkonto (v1.3): Inhaber, IBAN/Kontonummer (nur Buchstaben/Ziffern/Leerzeichen, Großschreibung), BIC, Bank, PIN; komplett leer → null
function sanitizeBank(b){ if(!b||typeof b!=='object'||Array.isArray(b)) return null;
  const o={holder:line(b.holder,CAPS.holder), iban:str(b.iban,CAPS.iban).replace(/[^0-9A-Za-z ]/g,'').toUpperCase().replace(/\s+/g,' ').trim(), bic:str(b.bic,CAPS.bic).replace(/[^0-9A-Za-z]/g,'').toUpperCase(), bank:line(b.bank,CAPS.bank), pin:str(b.pin,CAPS.pin).trim()};
  return (o.holder||o.iban||o.bic||o.bank||o.pin)?o:null; }
// Zusatzfelder (v1.4): frei benannte, IMMER geheime Werte („App-PIN“, „Telefon-Kennwort“ …) — für alle Typen; Name über line(), Wert roh.
// Nur Paare mit Name UND Wert überleben, höchstens EXTRA_MAX, Reihenfolge bleibt; sonst leeres Array (nie null — Tombstone/Whitelist stabil).
function sanitizeExtra(list){ if(!Array.isArray(list)) return []; const out=[];
  for(const x of list){ if(!x||typeof x!=='object'||Array.isArray(x)) continue; const name=line(x.name,CAPS.xname), value=str(x.value,CAPS.xvalue); if(name&&value) out.push({name,value}); if(out.length>=EXTRA_MAX) break; }
  return out; }
// Dubletten-Schlüssel für Importe (Typ + identischer Inhalt der tragenden Felder)
// Kanonisch über alle tragenden Felder (nicht: id/Zeitstempel/fav/nowarn/cat — sonst würde ein umbenannter Proton-Tresor
// beim Re-Import jeden Eintrag verdoppeln); zwei Einträge, die sich nur in TOTP/URL/Notizen/Kartendaten unterscheiden, sind KEINE Dubletten.
function dupKey(e){ return canon({type:e.type, title:e.title, user:e.user, email:e.email||'', pass:e.pass, url:e.url, notes:e.notes, totp:e.totp, card:e.card, bank:e.bank, extra:e.extra||[]}); }
function isoOrNull(v){ if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(v)) return null; const t=Date.parse(v); return Number.isFinite(t)?new Date(t).toISOString():null; }
function parseOtpauth(uri){
  let u; try{ u=new URL(uri); }catch(_){ return null; }
  if(u.protocol!=='otpauth:'||u.host.toLowerCase()!=='totp') return null;
  let label=''; try{ label=decodeURIComponent(u.pathname.replace(/^\/+/,'')); }catch(_){ label=u.pathname.replace(/^\/+/,''); }
  const q=u.searchParams; let issuer=q.get('issuer')||''; if(!issuer&&label.includes(':')) issuer=label.split(':')[0];
  return {secret:q.get('secret')||'', algorithm:q.get('algorithm')||'SHA1', digits:q.get('digits')||6, period:q.get('period')||30, issuer, label};
}
// Normalisiert String (Base32 oder otpauth://) oder Objekt → {secret,algorithm,digits,period,issuer,label} | null
function normalizeTotp(v){
  let o=null;
  if(typeof v==='string'){ const s=v.trim(); if(!s) return null; o=/^otpauth:\/\//i.test(s)?parseOtpauth(s):{secret:s}; }
  else if(v&&typeof v==='object'&&!Array.isArray(v)) o={secret:v.secret, algorithm:v.algorithm, digits:v.digits, period:v.period, issuer:v.issuer, label:v.label};
  if(!o||typeof o.secret!=='string') return null;
  const secret=o.secret.toUpperCase().replace(/[\s=-]/g,'');
  if(!/^[A-Z2-7]{8,256}$/.test(secret)) return null;
  const alg=String(o.algorithm==null?'SHA1':o.algorithm).toUpperCase().replace('-','');
  if(!['SHA1','SHA256','SHA512'].includes(alg)) return null;
  const digits=o.digits==null||o.digits===''?6:Number(o.digits); if(![6,7,8].includes(digits)) return null;
  const period=o.period==null||o.period===''?30:Number(o.period); if(!Number.isInteger(period)||period<15||period>300) return null;
  return {secret, algorithm:alg, digits, period, issuer:str(o.issuer,CAPS.issuer), label:str(o.label,CAPS.label)};
}
function otpauthUri(t){ const lbl=encodeURIComponent(t.label||t.issuer||'Alien Pass'); let s=`otpauth://totp/${lbl}?secret=${t.secret}`; if(t.issuer) s+=`&issuer=${encodeURIComponent(t.issuer)}`; if(t.algorithm!=='SHA1') s+=`&algorithm=${t.algorithm}`; if(t.digits!==6) s+=`&digits=${t.digits}`; if(t.period!==30) s+=`&period=${t.period}`; return s; }
// Whitelist: baut ein frisches Objekt; ungültige ID → null (Aufrufer verwirft).
// Seit v1.5 laufen GELÖSCHTE Einträge durch dieselbe Whitelist wie lebende (Papierkorb) — sie behalten ihren Inhalt und
// verlieren ihn erst durch wipeTrash()/tombstone(). Ein Gerät mit v1.4 oder älter räumt sie beim Laden ab: gewollte,
// dokumentierte Degradation (Datenverlust nur bei bereits Gelöschtem — nie ein Wiederauferstehen).
function sanitizeEntry(e, now){
  if(!e||typeof e!=='object'||Array.isArray(e)) return null;
  const id=typeof e.id==='string'?e.id.toLowerCase():''; if(!ID_RE.test(id)) return null;
  now=now||Date.now(); const maxT=now+120000, EPOCH='1970-01-01T00:00:00.000Z';
  let created=isoOrNull(e.created), updated=isoOrNull(e.updated), deleted=e.deleted==null||e.deleted===false?null:isoOrNull(e.deleted);
  if(!updated) updated=EPOCH;
  if(!created) created=updated;
  const tc=Math.min(Date.parse(created),maxT); let tu=Math.min(Date.parse(updated),maxT); if(tu<tc) tu=tc;
  created=new Date(tc).toISOString(); updated=new Date(tu).toISOString();
  if(e.deleted&&!deleted) deleted=updated;                       // "gelöscht" ohne brauchbares Datum → Änderungsdatum
  // Löschdatum klemmen (stand bis v1.4 im Wipe-Zweig): eine fremde Datei darf die Papierkorb-Frist nicht in die Zukunft schieben.
  if(deleted) deleted=new Date(Math.min(Date.parse(deleted),maxT)).toISOString();
  // Typ bestimmt, welche Felder überhaupt tragen: login (user/pass/url/totp/nowarn), note (nur Notizen), card (Kartenobjekt), bank (Kontoobjekt)
  const type=entryType(e.type);
  const o={id, type, cat:line(e.cat,CAPS.cat), title:line(e.title,CAPS.title), user:'', email:'', pass:'', url:'', notes:str(e.notes,CAPS.notes),
           totp:null, card:null, bank:null, extra:sanitizeExtra(e.extra), nowarn:false, fav:e.fav===true, created, updated, deleted};   // extra gilt für jeden Typ
  if(type==='login'){ o.user=str(e.user,CAPS.user); o.email=line(e.email,CAPS.email); o.pass=str(e.pass,CAPS.pass); o.url=str(e.url,CAPS.url); o.totp=normalizeTotp(e.totp); o.nowarn=e.nowarn===true; }
  else if(type==='card'){ o.card=sanitizeCard(e.card); }
  else if(type==='bank'){ o.bank=sanitizeBank(e.bank); }
  return o;
}
// Kanonische Serialisierung ALLER Ebenen (Array-Replacer von JSON.stringify wäre nur eine Allowlist → totp:{})
function canon(v){ if(v===undefined||v===null||typeof v!=='object') return JSON.stringify(v===undefined?null:v); if(Array.isArray(v)) return '['+v.map(canon).join(',')+']'; return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}'; }
const liveCount=list=>list.reduce((n,e)=>n+(e.deleted?0:1),0);
function ts(v){ const t=Date.parse(v); return Number.isFinite(t)?t:0; }
// Deterministischer Gewinner: neueres updated; Gleichstand → Tombstone; sonst größerer kanonischer JSON-String.
// Unter ZWEI Löschmarken gewinnt die gewipte. Nötig, weil canon() den inhaltsvollen Stand fast immer voranstellt
// ("pass":"pw" > "pass":"", "totp":{…} > "totp":null) — ohne die Regel machte ein Gerät, dessen Uhr abweicht, jeden
// Wipe wieder rückgängig, und der Re-Import derselben Datei wäre nicht mehr idempotent.
// NICHT über "kleinerer canon()" abkürzen: bei einem INHALTSLOSEN card-/bank-Eintrag ist die gewipte Gestalt die
// größere ("type":"card" < "type":"login"). Es braucht das explizite isWiped-Prädikat.
function winner(a,b){ const ta=ts(a.updated), tb=ts(b.updated); if(ta!==tb) return ta>tb?a:b;
  if(!!a.deleted!==!!b.deleted) return a.deleted?a:b;
  if(a.deleted&&b.deleted){ const wa=isWiped(a), wb=isWiped(b); if(wa!==wb) return wa?a:b; }
  return canon(a)>=canon(b)?a:b; }
function dedupeEntries(list){ const m=new Map(); for(const e of list){ const cur=m.get(e.id); m.set(e.id, cur?winner(cur,e):e); } return [...m.values()]; }
// Cap gilt nur für LIVE-Einträge; Tombstones werden gepurgt/gekappt statt gezählt (sonst könnte eine
// fremde Datei den Tresor mit unsichtbaren Löschmarken bis an den Cap füllen und der nächste eigene Eintrag brickt ihn).
// Vorwärts-Abwehr (v1.23, Querfund Alien Notes v1.14 run-12 „Format“, Entscheidung Nutzer 17.10.2026): ein Eintrag mit gültiger ID und unbekanntem Typ oder
// unbekanntem Feld (auch in totp/card/bank/extra) stammt aus einer neueren App-Version — vorher kürzte die Whitelist ihn still, und das erste persist schrieb die
// gekürzte Fassung zurück (bei gleichem updated gewinnt sie sogar beim Rückweg aufs neuere Gerät). Jetzt Abbruch mit 'newer' („neuere App-Version“), ohne
// Fehlversuch. Die Listen sind genau die Felder, die Pass je geschrieben hat (v1.0–v1.23 per Tag geprüft: nur hinzugekommen, nie entfallen) — alte Backups
// bleiben lesbar. Gilt für Tresor und .vault-Import; CSV/Proton bauen ihre Einträge selbst (sanitizeEntry direkt). Ein NEUES Feld braucht künftig diese Liste
// UND die Regel in DATEN-INVARIANTEN (neues Feld → ältere Versionen weisen ab statt zu kürzen).
const ENTRY_KEYS=Object.freeze(['id','type','cat','title','user','email','pass','url','notes','totp','card','bank','extra','nowarn','fav','created','updated','deleted']);
const SUB_KEYS=Object.freeze({totp:Object.freeze(['secret','algorithm','digits','period','issuer','label']), card:Object.freeze(['holder','number','expiry','cvv','pin']), bank:Object.freeze(['holder','iban','bic','bank','pin'])});
const EXTRA_KEYS=Object.freeze(['name','value']);
const plainObj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const idOk=e=>typeof e.id==='string'&&ID_RE.test(e.id.toLowerCase());
const newerType=e=>plainObj(e)&&idOk(e)&&typeof e.type==='string'&&!ENTRY_TYPES.includes(e.type);
const newerKeys=e=>plainObj(e)&&idOk(e)&&(Object.keys(e).some(k=>!ENTRY_KEYS.includes(k))
  ||Object.keys(SUB_KEYS).some(f=>plainObj(e[f])&&Object.keys(e[f]).some(k=>!SUB_KEYS[f].includes(k)))
  ||(Array.isArray(e.extra)&&e.extra.some(x=>plainObj(x)&&Object.keys(x).some(k=>!EXTRA_KEYS.includes(k)))));
function sanitizeEntries(list, now){ if(!Array.isArray(list)) return []; if(list.length>MAX_ENTRIES*4) throw new Error('toomany'); const out=[]; for(const e of list){ if(newerType(e)||newerKeys(e)) throw new Error('newer'); const s=sanitizeEntry(e,now); if(s) out.push(s); } const d=purgeTombstones(wipeTrash(dedupeEntries(out), now), now); if(liveCount(d)>MAX_ENTRIES) throw new Error('toomany'); return d; }
function sanitizeSettings(s){ const o={}; for(const k in SETTINGS_DEFAULT){ const v=s&&typeof s==='object'?Number(s[k]):NaN; o[k]=SETTINGS_ALLOWED[k].includes(v)?v:SETTINGS_DEFAULT[k]; } return o; }
function sanitizeVault(v, now){
  // Form NACH dem Entschlüsseln (v1.25, run-14 E-6, Querfund Tresor v3.12 run-12 B Punkt 13): ein Inhalt ohne entries-LISTE ({entries:{…}}, Array, ohne entries,
  // Text, null) öffnete mit richtigem Schlüssel einen LEEREN Tresor, dessen nächstes Speichern die Datei mit entries:[] überschrieb. Jetzt Inhaltsfehler
  // 'format' an allen Pforten (kein Fehlversuch, Slots bleiben) und im Import. sanitizeEntries klemmt weiter auf [] (andere Aufrufer).
  if(!v||typeof v!=='object'||Array.isArray(v)||!Array.isArray(v.entries)) throw new Error('format');
  const meta=v.meta&&typeof v.meta==='object'?v.meta:{};
  return {version:VAULT_VERSION, entries:sanitizeEntries(v.entries, now), settings:sanitizeSettings(v.settings),
          totp:normalizeTotp(v.totp),                                   // Aegis-Hürde beim Entsperren (optional; nie aus Fremddateien übernommen)
          meta:{lastBackup:isoOrNull(meta.lastBackup), lastBackupCount:Number.isInteger(meta.lastBackupCount)?meta.lastBackupCount:0}};
}
// Merge (kommutativ, assoziativ, idempotent) — Ergebnis + Zähler. incoming ist bereits sanitisiert.
function mergeEntries(local, incoming){
  const map=new Map(); for(const e of local){ const c=map.get(e.id); map.set(e.id, c?winner(c,e):e); }   // local defensiv deduplizieren (Kommutativität)
  let added=0, updated=0, deleted=0, wiped=0;
  for(const inc of dedupeEntries(incoming)){
    const loc=map.get(inc.id);
    if(!loc){ map.set(inc.id,inc); if(!inc.deleted) added++; continue; }
    const w=winner(loc,inc); if(w===loc) continue;
    // Jede Ersetzung wird gezählt (Audit run-5 #4): gelöscht→gelöscht fiel bisher durch beide Zweige, und eine
    // Wiederauferstehung galt als „aktualisiert“, obwohl der Eintrag für den Nutzer NEU in der Liste steht.
    map.set(inc.id,inc);
    if(inc.deleted&&!loc.deleted) deleted++;
    else if(!inc.deleted) (loc.deleted?added++:updated++);
    else wiped++;
  }
  return {entries:[...map.values()], added, updated, deleted, wiped, tombstonesIn:incoming.reduce((n,e)=>n+(e.deleted?1:0),0)};
}
// Nur GEWIPTE Löschmarken zählen gegen MAX_TOMBSTONES — ein Papierkorb-Eintrag mit Inhalt wird hier nie
// entfernt (Audit run-5 #2: der Anzahl-Zweig verwarf ihn samt Inhalt, die Invariante oben deckte nur den Alters-Zweig).
// wipeTrash hat inhaltsvolle Einträge bereits auf MAX_TRASH gekappt, sie brauchen die Marken-Quote nicht.
function purgeTombstones(entries, now){ now=now||Date.now(); const kept=entries.filter(e=>!e.deleted || now-ts(e.deleted) < TOMBSTONE_DAYS*86400000);
  const tombs=kept.filter(e=>e.deleted&&isWiped(e)); if(tombs.length<=MAX_TOMBSTONES) return kept;
  tombs.sort((a,b)=>ts(b.deleted)-ts(a.deleted)); const keep=new Set(tombs.slice(0,MAX_TOMBSTONES).map(e=>e.id)); return kept.filter(e=>!e.deleted||!isWiped(e)||keep.has(e.id)); }
// Eingehende Einträge einer FREMDEN Datei zurechtschneiden, bevor sie in den Merge gehen (Audit run-5 #1/#2).
// Drei Regeln, jede gegen einen belegten Angriff:
//   1. Papierkorb-INHALT ist gerätelokal — eine Löschung reist als Marke, der Inhalt nie. Sonst belegen 200
//      fremde Einträge (deren `deleted` die Klemmung auf now+2min zu den jüngsten macht) alle MAX_TRASH-Plätze
//      und verdrängen den gesamten eigenen Papierkorb.
//   2. Eine eingehende Marke verdrängt keinen eigenen Papierkorb-Eintrag, der dieselbe Löschung mit Inhalt
//      festhält — sonst zerstörte schon der Rückweg vom eigenen Zweitgerät den eigenen Papierkorb.
//   3. Marken zu IDs, die der Tresor nie gesehen hat, füllen nur den Rest des Marken-Deckels — sonst verdrängen
//      2000 fremde Marken die eigenen, und ohne Marke holt das nächste eigene Backup Gelöschtes wieder lebend zurück.
function shapeIncoming(local, incoming){
  const mineTrash=new Map(), known=new Set(); let ownTombs=0;
  for(const e of local){ known.add(e.id); if(e.deleted){ if(isWiped(e)) ownTombs++; else mineTrash.set(e.id,e); } }
  let budget=Math.max(0, MAX_TOMBSTONES-ownTombs);
  const out=[];
  for(const e of incoming){
    if(!e.deleted){ out.push(e); continue; }                   // lebende Einträge unverändert
    const loc=mineTrash.get(e.id);
    if(loc&&ts(e.updated)<=ts(loc.updated)) continue;          // Regel 2
    if(!known.has(e.id)){ if(budget<=0) continue; budget--; }  // Regel 3
    out.push(isWiped(e)?e:tombFrom(e));                        // Regel 1
  }
  return out;
}
// Löschmarken-Gestalt zu einem Eintrag: inhaltsleer, Zeitstempel unverändert. Basis von tombstone(), isWiped() und wipeTrash().
function tombFrom(e){ return {id:e.id, type:'login', cat:'', title:'', user:'', email:'', pass:'', url:'', notes:'', totp:null, card:null, bank:null, extra:[], nowarn:false, fav:false, created:e.created, updated:e.updated, deleted:e.deleted}; }
// Sofortige, endgültige Löschmarke: Inhalt weg UND updated=jetzt — schlägt damit jeden älteren Stand auf anderen Geräten.
function tombstone(e, nowIso){ return tombFrom({id:e.id, created:e.created, updated:nowIso, deleted:nowIso}); }
// Gelöscht UND inhaltsleer. Stützt sich darauf, dass tombFrom() sanitizer-stabil ist (Test [22]).
function isWiped(e){ return !!e.deleted && canon(e)===canon(tombFrom(e)); }
// Papierkorb räumen: abgelaufene und überzählige Einträge auf die Löschmarke zurückschneiden — OHNE updated anzuheben.
// Sonst gälte der Wipe als Änderung (gewänne überall, und renderBackupHint() mahnte ohne Nutzeraktion).
// Der Merge braucht das nicht: winner() bevorzugt bei Gleichstand ohnehin die gewipte Gestalt.
// Rein und nicht-mutierend — die Aufrufer rollen über eine flache Array-Kopie zurück.
function wipeTrash(entries, now){ now=now||Date.now();
  const trash=entries.filter(e=>e.deleted&&!isWiped(e)); if(!trash.length) return entries;
  trash.sort((a,b)=>ts(b.deleted)-ts(a.deleted));                                     // jüngste Löschung zuerst — die ältesten weichen
  const wipe=new Set(trash.filter((e,i)=>i>=MAX_TRASH||now-ts(e.deleted)>=TRASH_DAYS*86400000).map(e=>e.id));
  return wipe.size?entries.map(e=>wipe.has(e.id)?tombFrom(e):e):entries; }
// Mehrfachauswahl (v1.9, rein — aus Alien Notes v1.1): patch = {deleted:true} (lebende → Papierkorb), {deleted:null} (Papierkorb mit Inhalt → lebend, Rückgängig),
// {cat:'…'} oder {fav:bool} (nur lebende). Nie gewipte Marken, updated=nowIso, NEUES Array (Persist-Regel), unbeteiligte Objekte identisch. Liefert {entries, n}.
function bulkEdit(entries, ids, patch, nowIso){ const set=ids instanceof Set?ids:new Set(ids); let n=0;
  const out=entries.map(e=>{ if(!set.has(e.id)||isWiped(e)) return e;
    if(patch.deleted===true){ if(e.deleted) return e; n++; return Object.assign({}, e, {deleted:nowIso, updated:nowIso}); }
    if(patch.deleted===null){ if(!e.deleted) return e; n++; return Object.assign({}, e, {deleted:null, updated:nowIso}); }
    if(e.deleted) return e; const o=Object.assign({}, e, {updated:nowIso});
    if(Object.prototype.hasOwnProperty.call(patch,'cat')) o.cat=line(patch.cat,CAPS.cat); if(Object.prototype.hasOwnProperty.call(patch,'fav')) o.fav=patch.fav===true; n++; return o; });
  return {entries:n?out:entries, n}; }

/* ---------- TOTP (RFC 6238; SHA1/256/512, 6–8 Stellen, Periode) ---------- */
async function totpCode(t, forTime){
  const counter=Math.floor((forTime==null?Date.now():forTime)/1000/t.period);
  const hash={SHA1:'SHA-1',SHA256:'SHA-256',SHA512:'SHA-512'}[t.algorithm];
  const k=await crypto.subtle.importKey('raw', base32Decode(t.secret), {name:'HMAC',hash}, false, ['sign']);
  const msg=new Uint8Array(8), dv=new DataView(msg.buffer); dv.setUint32(0,Math.floor(counter/4294967296)); dv.setUint32(4,counter>>>0);
  const sig=new Uint8Array(await crypto.subtle.sign('HMAC',k,msg));
  const off=sig[sig.length-1]&0xf;
  const bin=((sig[off]&0x7f)<<24)|(sig[off+1]<<16)|(sig[off+2]<<8)|sig[off+3];
  return String(bin%Math.pow(10,t.digits)).padStart(t.digits,'0');
}
function totpRemaining(t, forTime){ const s=Math.floor((forTime==null?Date.now():forTime)/1000); return t.period-(s%t.period); }

/* ---------- Generator ---------- */
const SETS={upper:'ABCDEFGHIJKLMNOPQRSTUVWXYZ', lower:'abcdefghijklmnopqrstuvwxyz', digits:'0123456789', symbols:'!@#$%&*()-_=+[]{}:,.?'};
const AMBIG=/[l1IO0]/g;
function genChars(len, opts){
  len=Math.min(64,Math.max(8,len|0)); const groups=[]; let pool='';
  for(const k of ['upper','lower','digits','symbols']) if(opts[k]){ let s=SETS[k]; if(opts.noamb) s=s.replace(AMBIG,''); pool+=s; groups.push(s); }
  if(!pool) return {pw:'', bits:0};
  for(let tries=0;tries<100;tries++){ let out=''; for(let i=0;i<len;i++) out+=pool[randInt(pool.length)];
    if(groups.every(g=>Array.from(out).some(c=>g.includes(c)))) return {pw:out, bits:genCharsBits(len,groups.map(g=>g.length))}; }
  return {pw:'', bits:0};
}
// Entropie des Zeichen-Modus: len·log2(pool) abzüglich der Verwerfungen (jede gewählte Gruppe muss vorkommen) —
// P(akzeptiert) per Inklusion-Exklusion über die Gruppen; bei 8 Zeichen/4 Gruppen ≈ 1 Bit, ab 16 Zeichen < 0,25 Bit.
function genCharsBits(len, sizes){ const pool=sizes.reduce((a,b)=>a+b,0); let pAcc=0;
  for(let mask=0;mask<(1<<sizes.length);mask++){ let excl=0, bits=0; for(let i=0;i<sizes.length;i++) if(mask&(1<<i)){ excl+=sizes[i]; bits++; } pAcc+=(bits%2?-1:1)*Math.pow((pool-excl)/pool,len); }
  return pAcc>0?Math.max(0,Math.round(len*Math.log2(pool)+Math.log2(pAcc))):0; }
function genWords(n, sep, cap, num){
  const W=globalThis.EFF_WORDS; if(!Array.isArray(W)||W.length!==7776) return {pw:'', bits:0};
  n=Math.min(10,Math.max(4,n|0)); const words=[];
  for(let i=0;i<n;i++){ let w=W[randInt(7776)]; if(cap) w=w[0].toUpperCase()+w.slice(1); words.push(w); }
  let bits=n*Math.log2(7776);
  if(num){ const pos=randInt(n); words[pos]+=String(randInt(10)); bits+=Math.log2(10*n); }
  return {pw:words.join(sep==null?'-':sep), bits:Math.round(bits)};
}
/* Stärke-Schätzung (v1.6): Länge allein lügt — „Sommer2024Sommer“ hieß vorher „stark“. Muster werden als Spannen gefunden und auf
   wenige effektive Zeichen verbilligt (Wiederholung/Folge/Tastatur/Jahr → 1, häufiges Wort → 2), gierig nach Ersparnis, ohne Überlappung.
   Bewusst klein, ohne Wörterbuch-Bibliothek (zxcvbn ~800 KB): eine Schätzung, kein Knack-Test. weak = Muster gefunden UND effektiv < 12.
   Analysiert werden die ersten 64 Zeichen (Rest zählt voll) — health() ruft das für jeden Eintrag. */
const PASS_ROWS=['1234567890','qwertzuiop','qwertyuiop','asdfghjkl','yxcvbnm','zxcvbnm'];
const PASS_COMMON=['passwort','password','kennwort','geheim','secret','hallo','hello','welcome','willkommen','login','admin','benutzer',
  'schatz','liebe','ichliebedich','iloveyou','love','baby','mausi','hasi','engel','angel','sonne','sommer','winter','herbst','fruehling','frühling',
  'summer','monkey','dragon','master','shadow','sunshine','princess','football','fussball','fußball','baseball','soccer','letmein','trustno',
  'deutschland','germany','berlin','hamburg','muenchen','münchen','bayern','schalke','borussia','bitcoin','satoshi','freiheit','freedom',
  'google','facebook','amazon','apple','samsung','computer','internet','starwars','pokemon','superman','batman','killer','hunter',
  'michael','thomas','andreas','stefan','daniel','martin','sabine','nicole','katze','hund','gott','jesus','test'];
const PASS_LEET={'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','@':'a','$':'s'};
function passCheck(p){
  p=String(p||''); const len=p.length, full=p.toLowerCase(), s=full.slice(0,64), n=s.replace(/[013457@$]/g,c=>PASS_LEET[c]), spans=[];
  const o=full.length===len?p.slice(0,64):s;   // Wiederholung/Folge mit Groß-/Kleinschreibung: „qQq“, „hGFe“ sind im Zufallspasswort kein Muster
  const add=(a,b,cost,why)=>{ if(b-a>cost) spans.push({a,b,save:b-a-cost,why}); };
  for(let i=0;i<o.length;){ let j=i+1; while(j<o.length&&o[j]===o[i]) j++; if(j-i>=3) add(i,j,1,'repeat'); i=j; }          // aaaa
  for(let L=3;L<=o.length>>1;L++) for(let i=0;i+2*L<=o.length;i++){ const b=o.substr(i,L); let k=i+L;              // SommerSommer: erste Kopie bleibt
    while(o.substr(k,L)===b) k+=L; if(k>i+L){ add(i+L,k,1,'repeat'); i=k-1; } }
  for(let i=0;i<o.length-1;){ const d=o.charCodeAt(i+1)-o.charCodeAt(i); let j=i+1;                                     // abcd, 4321
    if((d===1||d===-1)&&/[a-zA-Z0-9]/.test(o[i])){ while(j<o.length&&/[a-zA-Z0-9]/.test(o[j])&&o.charCodeAt(j)-o.charCodeAt(j-1)===d) j++; if(j-i>=4) add(i,j,1,'seq'); }
    i=Math.max(i+1,j-1); }
  for(const row of PASS_ROWS) for(const r of [row,row.split('').reverse().join('')])                                 // qwertz, lkjhgfdsa
    for(let i=0;i<s.length;){ const at=r.indexOf(s[i]); let j=i; if(at>=0) while(j<s.length&&r[at+j-i]===s[j]) j++; if(j-i>=4){ add(i,j,1,'keyboard'); i=j; } else i++; }
  for(const m of s.matchAll(/(?:19|20)\d\d/g)) add(m.index,m.index+4,1,'year');
  for(const w of PASS_COMMON) for(let i=n.indexOf(w);i>=0;i=n.indexOf(w,i+1)) add(i,i+w.length,2,'common');           // auch p4ssw0rt
  spans.sort((x,y)=>y.save-x.save); const used=new Uint8Array(s.length), why=[]; let eff=full.length;
  for(const sp of spans){ let free=true; for(let i=sp.a;i<sp.b;i++) if(used[i]){ free=false; break; } if(!free) continue;
    used.fill(1,sp.a,sp.b); eff-=sp.save; if(!why.includes(sp.why)) why.push(sp.why); }
  if(/^\d+$/.test(p)){ eff=Math.min(eff,Math.floor(len*0.56)); why.push('digits'); }                                  // log2(10)/log2(62)
  const uniq=new Set(full).size; if(len>=8&&uniq<5){ eff=Math.min(eff,uniq*2); if(!why.includes('variety')) why.push('variety'); }
  const words=p.trim().split(/[\s\-_.,;]+/).filter(w=>w.length>=3).length;
  // weak braucht echte Ersparnis (≥ 4): ein einzelnes „qqq“/„1927“/„sdfg“ in einem 12-Zeichen-Zufallspasswort ist kein Muster (Review v1.6)
  const weak=why.length>0&&eff<12&&len-eff>=4, e=weak?eff:Math.max(eff,12);
  const level=(len<12||weak)?0:(e>=24||(e>=18&&words>=4))?3:(e>=16||(words>=3&&e>=14))?2:1;   // Wörter-Bonus nur, wenn die Wörter selbst nicht billig waren
  return {level, weak, why, eff};
}
function passStrength(p){ return passCheck(p).level; }

/* ---------- CSV (RFC 4180) + Import-Mapping ---------- */
// maxRows (v1.10, Diff-Review): Zeilen-Deckel — bricht ab, sobald mehr Zeilen da sind, statt 5 Mio. Zeilen aus 20 MB `a,p\n` erst zu
// parsen (1,4 GB Heap, 36 s blockierend) und dann an MAX_ENTRIES zu scheitern. Rückgabe hat dann maxRows+1 Zeilen (Aufrufer prüft).
function parseCsv(text, delim, maxRows){
  if(text.charCodeAt(0)===0xFEFF) text=text.slice(1);
  delim=delim||','; const rows=[]; let row=[], field='', q=false;
  for(let i=0;i<text.length;i++){ const c=text[i];
    if(maxRows&&rows.length>maxRows) return rows;
    if(q){ if(c==='"'){ if(text[i+1]==='"'){ field+='"'; i++; } else q=false; } else field+=c; }
    else if(c==='"'&&field===''){ q=true; }               // Anführungszeichen nur am Feldanfang öffnen, mitten im Feld literal
    else if(c===delim){ row.push(field); field=''; }
    else if(c==='\n'||c==='\r'){ if(c==='\r'&&text[i+1]==='\n') i++; row.push(field); field=''; rows.push(row); row=[]; }
    else field+=c; }
  if(field!==''||row.length){ row.push(field); rows.push(row); }
  return rows.filter(r=>!(r.length===1&&r[0].trim()===''));
}
// Kopfzeile → Spalten-Abbildung. Die Reihenfolge der Erkennung ist Teil der Invariante (v1.10): die spezifischen Kopfzeilen
// (Bitwarden, NordPass, Proton, LastPass, 1Password, KeePassXC, Apple, Firefox, Google/Chrome) vor dem generischen Zweig,
// weil sich die Spaltennamen überlappen — Apple und 1Password teilen Title/Username/Password mit KeePassXC (der deshalb `group`
// verlangt, sonst fiele Dashlane hinein; und VOR Apple steht, damit eine KeePassXC-Datei mit OTPAuth-Spalte Gruppe und Datum behält),
// NordPass und Google teilen name/url/username/password, und NordPass steht vor Proton, weil sein `type` sonst den Proton-Typ-Filter
// träfe und alle Logins verwürfe.
function csvMap(header){
  const h=header.map(x=>String(x).trim().toLowerCase()); const idx=n=>h.indexOf(n), has=n=>idx(n)>=0;
  const find=(...names)=>{ for(const n of names){ const i=idx(n); if(i>=0) return i; } return -1; };
  if(has('login_username')&&has('login_password')) return {fmt:'bitwarden', title:idx('name'), user:idx('login_username'), pass:idx('login_password'), url:idx('login_uri'), notes:idx('notes'), totp:idx('login_totp'), type:idx('type'), fav:idx('favorite'), cat:idx('folder')};
  if(has('cardholdername')&&has('name')&&has('password')) return {fmt:'nordpass', title:idx('name'), user:idx('username'), pass:idx('password'), url:idx('url'), notes:idx('note'), type:idx('type'), cat:idx('folder'), card:idx('cardnumber'), ident:idx('full_name')};
  if(has('type')&&has('name')&&has('password')&&(has('email')||has('username'))) return {fmt:'proton', title:idx('name'), user:idx('username'), email:idx('email'), pass:idx('password'), url:idx('url'), notes:idx('note'), totp:idx('totp'), type:idx('type'), created:idx('createtime'), updated:idx('modifytime'), cat:idx('vault')};
  if(has('grouping')&&has('extra')&&has('password')) return {fmt:'lastpass', title:idx('name'), user:idx('username'), pass:idx('password'), url:idx('url'), notes:idx('extra'), totp:idx('totp'), cat:idx('grouping'), fav:idx('fav')};
  if(has('archived')&&has('title')&&has('password')) return {fmt:'1password', title:idx('title'), user:idx('username'), pass:idx('password'), url:idx('url'), notes:idx('notes'), totp:idx('otpauth'), fav:idx('favorite'), cat:idx('tags')};
  if(has('group')&&has('title')&&has('password')&&has('username')) return {fmt:'keepassxc', title:idx('title'), user:idx('username'), pass:idx('password'), url:idx('url'), notes:idx('notes'), totp:find('totp','otpauth'), cat:idx('group'), created:idx('created'), updated:idx('last modified')};
  if(has('otpauth')&&has('title')&&has('password')) return {fmt:'apple', title:idx('title'), user:idx('username'), pass:idx('password'), url:idx('url'), notes:idx('notes'), totp:idx('otpauth')};
  if(has('httprealm')&&has('url')&&has('password')) return {fmt:'firefox', title:-1, user:idx('username'), pass:idx('password'), url:idx('url'), created:idx('timecreated'), updated:idx('timepasswordchanged')};
  if(has('name')&&has('url')&&has('username')&&has('password')&&!has('type')) return {fmt:'google', title:idx('name'), user:idx('username'), pass:idx('password'), url:idx('url'), notes:find('note','notes')};
  const m={fmt:'generic', title:find('title','name','account','site','titel','bezeichnung','konto'), user:find('username','user','login','email','login_name','login name','benutzername','benutzer','anmeldename','e-mail'), pass:find('password','pass','login_password','passwort','kennwort'), url:find('url','website','uri','web site','login_uri','webseite','adresse'), notes:find('notes','note','comment','comments','extra','notizen','notiz','kommentar'), totp:find('totp','otp','otpauth','otpurl','login_totp','2fa'),
    cat:find('folder','group','grouping','category','tags','ordner','gruppe','kategorie'), fav:find('favorite','favourite','fav','favorit')};
  return ((m.title>=0||m.url>=0)&&m.pass>=0)?m:null;       // ohne Titelspalte dient der Hostname der URL als Titel (csvHost)
}
// Fehlender Titel → Hostname der URL (Firefox exportiert keinen Titel): Schema, Zugangsdaten (`user:pw@`, Diff-Review v1.10 — der Titel
// steht offen in der Liste) und Pfad weg, „www.“ bleibt. Beide Ausdrücke sind linear (gemessen: 20 MB in 20 ms).
function csvHost(u){ u=String(u||'').trim().replace(/^[a-z][a-z0-9+.-]*:\/\//i,''); const i=u.search(/[/?#]/); u=(i>=0?u.slice(0,i):u); const at=u.lastIndexOf('@'); return (at>=0?u.slice(at+1):u).trim(); }
function csvFlag(s){ return ['1','true','yes','y','ja'].includes(String(s||'').trim().toLowerCase()); }
function csvDate(s, now){ s=String(s||'').trim(); if(!s) return new Date(now).toISOString(); if(/^\d{9,11}$/.test(s)) return new Date(Number(s)*1000).toISOString(); if(/^\d{12,14}$/.test(s)) return new Date(Number(s)).toISOString(); const t=Date.parse(s); return Number.isFinite(t)?new Date(t).toISOString():new Date(now).toISOString(); }
// Zeile → sanitisierter Eintrag (neue ID) oder null (Typ nicht übernommen / unbrauchbar)
function csvRowToEntry(m, row, now, stats){
  const g=i=>(i>=0&&i<row.length)?String(row[i]):'';
  let type='login', url=g(m.url);
  if(m.type>=0){ const t=g(m.type).trim().toLowerCase();
    if(m.fmt==='bitwarden'&&t!=='login'&&t!=='note') return null;
    if(m.fmt==='proton'&&!['login','note','alias'].includes(t)) return null;
    if(m.fmt==='nordpass'&&t&&t!=='password'&&t!=='note') return null;              // credit_card, identity, folder …
    if(t==='note') type='note'; }
  if(m.fmt==='nordpass'&&(g(m.card).trim()||g(m.ident).trim())) return null;         // ältere Exporte ohne `type`: Karte/Identität an den Spalten erkennen
  let user=g(m.user), notes=g(m.notes), email='';
  if(m.fmt==='lastpass'){ const u=url.trim().toLowerCase().replace(/\/$/,''); if(u==='http://group') return null;             // Ordner-Zeile
    if(u==='http://sn'){ url=''; if(!user.trim()&&!g(m.pass)) type='note'; } }                                            // Sichere Notiz — mit Nutzer/Passwort bleibt es ein Login ohne URL (sonst würfe sanitizeEntry beide still weg)
  if(m.fmt==='proton'){ const em=g(m.email); if(!user) user=em; else if(em&&em!==user) email=em; }   // zweite Adresse → eigenes E-Mail-Feld (v1.4), nicht mehr in die Notizen
  // Ordner/Gruppe/Tresor der Quelle → Kategorie (KeePassXC: Pfad „Root/Sub“ → letztes Segment; „Root“ allein = keine;
  // LastPass „Ordner\Unter“ → letztes Segment; 1Password: erstes Tag)
  let cat=m.cat>=0?g(m.cat).trim():'';
  if(m.fmt==='keepassxc'){ const seg=cat.split('/').filter(Boolean); cat=seg.length&&seg[seg.length-1]!=='Root'?seg[seg.length-1]:''; }
  else if(m.fmt==='lastpass'){ const seg=cat.split('\\').filter(Boolean); cat=seg.length?seg[seg.length-1].trim():''; }
  else if(m.fmt==='1password'){ cat=cat.split(',').map(x=>x.trim()).find(Boolean)||''; }
  const title=g(m.title).trim()||csvHost(url)||user.trim();
  if(!title) return null;
  if(stats&&notes.length>CAPS.notes) stats.truncated++;                 // Kürzung wird gemeldet, nie still
  const created=csvDate(m.created>=0?g(m.created):'', now), updated=csvDate(m.updated>=0?g(m.updated):'', now);
  const o=sanitizeEntry({id:cryptoId(), type, cat, title, user, email, pass:g(m.pass), url, notes, totp:g(m.totp)||null,
    fav:m.fav>=0&&csvFlag(g(m.fav)), created, updated, deleted:null}, now);
  return o&&o.title?o:null;                                            // Titel nur aus Steuerzeichen (CSV-Fuzz [26]) → nach line() leer → unbrauchbar, nie ein Eintrag ohne Titel
}
/* ---------- Proton-Pass-Export (JSON aus ZIP / PGP) → Einträge ----------
   Struktur (Proton WebClients, packages/pass/lib/export): {version, userId?, vaults:{shareId:{name, items:[...]}}}.
   Item: {data:{type, metadata:{name,note}, content:{...}, extraFields:[{fieldName,type,data}]}, state (2 = Papierkorb),
   aliasEmail, createTime/modifyTime (Unix-Sekunden), pinned}. Nur Strings werden übernommen, alles läuft durch sanitizeEntry. */
function concatBytes(list){ let n=0; for(const b of list) n+=b.length; const out=new Uint8Array(n); let p=0; for(const b of list){ out.set(b,p); p+=b.length; } return out; }
function pStr(v){ return typeof v==='string'?v:''; }
function protonTime(v, now){ return (typeof v==='number'&&Number.isFinite(v)&&v>0&&v<4102444800)?new Date(v*1000).toISOString():new Date(now).toISOString(); }
function protonFieldLines(list){ // extraFields / sectionFields → "Name: Wert"-Zeilen (Text, Hidden, TOTP-URI, Zeitstempel)
  if(!Array.isArray(list)) return []; const out=[];
  for(const f of list){ if(!f||typeof f!=='object') continue; const name=pStr(f.fieldName).trim(); const d=f.data&&typeof f.data==='object'?f.data:f;
    let val=''; if(f.type==='totp') val=pStr(d.totpUri); else if(f.type==='timestamp') val=d.timestamp!=null&&typeof d.timestamp!=='object'?String(d.timestamp):''; else val=pStr(d.content);
    if(name||val) out.push((name?name+': ':'')+val); }
  return out;
}
function protonSectionLines(sections){ if(!Array.isArray(sections)) return []; const out=[]; for(const s of sections){ if(!s||typeof s!=='object') continue; const name=pStr(s.sectionName).trim(); if(name) out.push('['+name+']'); out.push(...protonFieldLines(s.sectionFields)); } return out; }
function protonItemToEntry(item, vaultName, now, stats){
  if(!item||typeof item!=='object'||item.state===2) return null;                     // Papierkorb nicht übernehmen
  const d=item.data&&typeof item.data==='object'?item.data:null; if(!d) return null;
  const md=d.metadata&&typeof d.metadata==='object'?d.metadata:{}, c=d.content&&typeof d.content==='object'?d.content:{};
  const t=pStr(d.type)||'login'; const title=pStr(md.name).trim(); if(!title) return null;
  const lines=[]; const note=pStr(md.note);                            // Freitext kommt ZULETZT — bei Kürzung bleiben die Geheimnisse
  const ent={id:cryptoId(), type:'login', cat:pStr(vaultName).trim(), title, user:'', email:'', pass:'', url:'', notes:'', totp:null, card:null, bank:null, extra:[], nowarn:false,
             fav:item.pinned===true, created:protonTime(item.createTime,now), updated:protonTime(item.modifyTime,now), deleted:null};
  const extra=Array.isArray(d.extraFields)?d.extraFields:[];
  if(t==='login'){
    const email=pStr(c.itemEmail).trim(), user=pStr(c.itemUsername).trim(); ent.user=user||email; if(user&&email&&email!==user) ent.email=email;   // beide vorhanden → eigenes Feld (v1.4)
    ent.pass=pStr(c.password); const urls=(Array.isArray(c.urls)?c.urls:[]).filter(u=>typeof u==='string'&&u.trim()); ent.url=urls.length?urls[0].trim():'';
    for(const u of urls.slice(1)) lines.push('URL: '+u.trim());
    ent.totp=pStr(c.totpUri).trim()||null;
    if(!ent.totp){ const tf=extra.find(f=>f&&f.type==='totp'&&f.data&&pStr(f.data.totpUri)); if(tf) ent.totp=tf.data.totpUri; }
  }
  else if(t==='alias'){ ent.user=pStr(item.aliasEmail).trim(); lines.push('Alias (Proton)'); }
  else if(t==='note'){ ent.type='note'; }
  else if(t==='creditCard'){ ent.type='card'; ent.card={holder:pStr(c.cardholderName), number:pStr(c.number), expiry:pStr(c.expirationDate), cvv:pStr(c.verificationNumber), pin:pStr(c.pin)}; }
  else if(t==='wifi'){ ent.user=pStr(c.ssid); ent.pass=pStr(c.password); lines.push('WLAN'); lines.push(...protonSectionLines(c.sections)); }
  else if(t==='sshKey'){ ent.type='note'; if(pStr(c.publicKey)) lines.push('Public key: '+c.publicKey); if(pStr(c.privateKey)) lines.push('Private key:\n'+c.privateKey); lines.push(...protonSectionLines(c.sections)); }
  else if(t==='identity'){ ent.type='note'; for(const k of Object.keys(c)){ const v=c[k]; if(typeof v==='string'&&v.trim()) lines.push(k+': '+v.trim()); else if(Array.isArray(v)&&k!=='extraSections') lines.push(...protonFieldLines(v)); } lines.push(...protonSectionLines(c.extraSections)); }
  else { ent.type='note'; lines.push(...protonSectionLines(c.sections)); }   // custom + unbekannte Typen → Notiz
  // Versteckte Zusatzfelder (Proton „Hidden“) werden zu geheimen Zusatzfeldern (max. EXTRA_MAX, Rest wie bisher in die Notizen); Text/TOTP/Datum bleiben Notizzeilen
  const rest=[]; for(const f of extra){ const fd=f&&typeof f==='object'&&f.data&&typeof f.data==='object'?f.data:f; const hid=f&&f.type==='hidden'&&line(pStr(f.fieldName),CAPS.xname)&&pStr(fd&&fd.content);
    if(hid&&ent.extra.length<EXTRA_MAX) ent.extra.push({name:f.fieldName, value:fd.content}); else { if(hid&&stats) stats.hiddenOver++; rest.push(f); } }   // über dem Deckel → Notizen, gezählt und gemeldet (Audit run-4 #1)
  lines.push(...protonFieldLines(rest)); if(note) lines.push(note);
  ent.notes=lines.join('\n');
  if(stats&&ent.notes.length>CAPS.notes) stats.truncated++;             // Kürzung wird gemeldet, nie still
  const o=sanitizeEntry(ent, now); return o&&o.title?o:null;         // Name nur aus Steuerzeichen → nach line() leer → unbrauchbar (CSV-Fuzz [26])
}
// Gesamter Export → {entries, skipped, vaults}; wirft 'format' (keine Proton-Struktur) oder 'toomany'
function protonExportToEntries(obj, now){
  if(!obj||typeof obj!=='object'||!obj.vaults||typeof obj.vaults!=='object'||Array.isArray(obj.vaults)) throw new Error('format');
  now=now||Date.now(); const entries=[]; let skipped=0, vaults=0, total=0; const stats={truncated:0, hiddenOver:0};
  for(const key of Object.keys(obj.vaults)){ const v=obj.vaults[key]; if(!v||typeof v!=='object'||!Array.isArray(v.items)) continue; vaults++;
    total+=v.items.length; if(total>MAX_ENTRIES) throw new Error('toomany');
    for(const it of v.items){ const e=protonItemToEntry(it, v.name, now, stats); if(e) entries.push(e); else skipped++; } }
  if(!vaults) throw new Error('format');
  return {entries, skipped, vaults, truncated:stats.truncated, hiddenOver:stats.hiddenOver};
}

/* ---------- ZIP-Leser (nur Stored + Deflate, kein ZIP64) ---------- */
// Streamend mit Abbruch: die Ausgabegröße wird WÄHREND des Entpackens begrenzt (Deflate-Bombe → 'toolarge' bei ~0 zusätzlichem Speicher)
async function inflate(bytes, format){
  const ds=new DecompressionStream(format); const w=ds.writable.getWriter(); w.write(bytes).catch(()=>{}); w.close().catch(()=>{});
  const r=ds.readable.getReader(); const parts=[]; let n=0;
  for(;;){ const {value,done}=await r.read(); if(done) break; n+=value.length; if(n>MAX_FILE_BYTES){ await r.cancel().catch(()=>{}); throw new Error('toolarge'); } parts.push(value); }
  return concatBytes(parts);
}
function zipEntries(u8){
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength), n=u8.length; let eocd=-1;
  for(let i=n-22;i>=0&&i>=n-22-65535;i--){ if(dv.getUint32(i,true)===0x06054b50){ eocd=i; break; } }
  if(eocd<0) throw new Error('zip');
  const count=dv.getUint16(eocd+10,true), cdOff=dv.getUint32(eocd+16,true); if(count===0xffff||cdOff===0xffffffff) throw new Error('zip64');
  const out=[]; let p=cdOff;
  for(let i=0;i<count;i++){ if(p+46>n||dv.getUint32(p,true)!==0x02014b50) throw new Error('zip');
    const method=dv.getUint16(p+10,true), csize=dv.getUint32(p+20,true), usize=dv.getUint32(p+24,true), nl=dv.getUint16(p+28,true), el=dv.getUint16(p+30,true), cl=dv.getUint16(p+32,true), off=dv.getUint32(p+42,true);
    if(csize===0xffffffff||usize===0xffffffff||off===0xffffffff) throw new Error('zip64');
    out.push({name:dec.decode(u8.subarray(p+46,p+46+nl)), method, csize, usize, off}); p+=46+nl+el+cl; }
  return out;
}
async function zipRead(u8, ent){
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength); const p=ent.off; if(p+30>u8.length||dv.getUint32(p,true)!==0x04034b50) throw new Error('zip');
  const start=p+30+dv.getUint16(p+26,true)+dv.getUint16(p+28,true); if(start+ent.csize>u8.length) throw new Error('zip');
  const data=u8.subarray(start,start+ent.csize);
  if(ent.method===0) return data;
  if(ent.method===8){ const out=await inflate(data,'deflate-raw'); if(out.length!==ent.usize) throw new Error('zip'); return out; }
  throw new Error('zip');
}

/* ---------- OpenPGP, symmetrisch (RFC 4880): SKESK v4 + SEIPD v1 mit MDC, wie Protons Export ----------
   Bewusst minimal: kein Public-Key, kein AEAD/v6 (→ 'pgpAlgo'), falsche Passphrase → 'pgpPass', Struktur → 'pgp'.
   AES läuft in WebCrypto (Schlüssel nicht extrahierbar); CFB wird aus AES-CTR-Einzelblöcken gebaut (E_K(x) = CTR mit counter x auf Nullblock). */
function crc24(b){ let c=0xB704CE; for(let i=0;i<b.length;i++){ c^=b[i]<<16; for(let k=0;k<8;k++){ c<<=1; if(c&0x1000000) c^=0x1864CFB; } } return c&0xFFFFFF; }
function pgpDearmor(text){
  const m=/-----BEGIN PGP MESSAGE-----\r?\n([\s\S]*?)-----END PGP MESSAGE-----/.exec(text); if(!m) throw new Error('pgp');
  const lines=m[1].split(/\r?\n/); let i=0;
  if(lines.length&&/^[A-Za-z-]+:\s/.test(lines[0])){ while(i<lines.length&&lines[i].trim()!=='') i++; }   // Armor-Header (Version:, Comment:) bis Leerzeile
  let b64='', crc=null; for(;i<lines.length;i++){ const l=lines[i].trim(); if(!l) continue; if(l[0]==='='){ crc=l.slice(1); continue; } b64+=l; }
  const bytes=b64Bytes(b64); if(!bytes||!bytes.length) throw new Error('pgp');
  if(crc!==null){ const w=b64Bytes(crc); if(!w||w.length!==3||crc24(bytes)!==((w[0]<<16)|(w[1]<<8)|w[2])) throw new Error('pgp'); }
  return bytes;
}
function pgpPackets(u8){ // alte + neue Paketköpfe, Partial-Body-Längen, „unbestimmte“ Länge (Rest)
  const out=[]; let p=0; const n=u8.length, u32=q=>u8[q]*16777216+(u8[q+1]<<16)+(u8[q+2]<<8)+u8[q+3];
  while(p<n){ const ctb=u8[p++]; if(!(ctb&0x80)) throw new Error('pgp'); let tag; const chunks=[];
    if(ctb&0x40){ tag=ctb&0x3f;
      for(;;){ if(p>=n) throw new Error('pgp'); const b=u8[p++]; let len, partial=false;
        if(b<192) len=b; else if(b<224){ if(p>=n) throw new Error('pgp'); len=((b-192)<<8)+u8[p++]+192; } else if(b===255){ if(p+4>n) throw new Error('pgp'); len=u32(p); p+=4; } else { len=1<<(b&0x1f); partial=true; }
        // Partial-Body: erste Teillänge ≥ 512 (RFC 4880 4.2.2.4) und höchstens 4096 Teilstücke je Paket — sonst erzeugt ein 20-KB-ZIP
        // Millionen 1-Byte-Ansichten und lässt die WebView mit Speichermangel abstürzen (Audit run-3 #4)
        if(partial&&!chunks.length&&len<512) throw new Error('pgp'); if(chunks.length>=4096) throw new Error('pgp');
        if(p+len>n) throw new Error('pgp'); chunks.push(u8.subarray(p,p+len)); p+=len; if(!partial) break; } }
    else { tag=(ctb>>2)&0x0f; const lt=ctb&3; let len;
      if(lt===0){ if(p>=n) throw new Error('pgp'); len=u8[p++]; } else if(lt===1){ if(p+2>n) throw new Error('pgp'); len=(u8[p]<<8)|u8[p+1]; p+=2; } else if(lt===2){ if(p+4>n) throw new Error('pgp'); len=u32(p); p+=4; } else len=n-p;
      if(p+len>n) throw new Error('pgp'); chunks.push(u8.subarray(p,p+len)); p+=len; }
    out.push({tag, body:chunks.length===1?chunks[0]:concatBytes(chunks)}); if(out.length>64) throw new Error('pgp'); }
  return out;
}
const PGP_HASH={1:['MD5',0],2:['SHA-1',20],8:['SHA-256',32],9:['SHA-384',48],10:['SHA-512',64]};   // kein SHA-224 (11): WebCrypto kennt es nicht → würde als Formatfehler statt 'pgpAlgo' enden (Audit run-3)
const PGP_KEYLEN={7:16,8:24,9:32};
const MAX_SKESK=4;
// S2K (simple/salted/iterated) → Schlüssel der Länge keyLen; mehrere Kontexte mit Null-Präfix, falls der Hash kürzer ist
async function pgpS2K(pass, spec, keyLen){
  const h=PGP_HASH[spec.hash]; if(!h||!h[1]) throw new Error('pgpAlgo');
  const unit=spec.type===0?pass:concatBytes([spec.salt,pass]); const count=spec.type===3?Math.max(spec.count,unit.length):unit.length;
  const parts=[]; for(let ctx=0;parts.reduce((n,x)=>n+x.length,0)<keyLen;ctx++){
    const buf=new Uint8Array(ctx+count); for(let i=0;i<count;i+=unit.length) buf.set(unit.subarray(0,Math.min(unit.length,count-i)), ctx+i);
    parts.push(new Uint8Array(await crypto.subtle.digest(h[0], buf))); buf.fill(0); }
  const key=concatBytes(parts).slice(0,keyLen); parts.forEach(x=>x.fill(0)); return key;
}
/* AES-Blockchiffre (nur Verschlüsselungsrichtung, FIPS-197) für den OpenPGP-CFB-Keystream. Bewusst eigener Code:
   WebCrypto kennt weder ECB noch CFB, und ein AES-CTR-Aufruf je 16-Byte-Block kostete ~900 MB und 5 s je 20 MB.
   Nur für Import-Schlüssel (S2K/Session-Key, kurzlebig, danach genullt) — nie für den Tresor-DEK. Test: FIPS-Vektoren + WebCrypto-Abgleich. */
const AES_SBOX=Uint8Array.from(('637c777bf26b6fc53001672bfed7ab76ca82c97dfa5947f0add4a2af9ca472c0b7fd9326363ff7cc34a5e5f171d8311504c723c31896059a071280e2eb27b27509832c1a1b6e5aa0523bd6b329e32f8453d100ed20fcb15b6acbbe394a4c58cfd0efaafb434d338545f9027f503c9fa851a3408f929d38f5bcb6da2110fff3d2cd0c13ec5f974417c4a77e3d645d197360814fdc222a908846eeb814de5e0bdbe0323a0a4906245cc2d3ac629195e479e7c8376d8dd54ea96c56f4ea657aae08ba78252e1ca6b4c6e8dd741f4bbd8b8a703eb5664803f60e613557b986c11d9ee1f8981169d98e949b1e87e9ce5528df8ca1890dbfe6426841992d0fb054bb16').match(/../g),h=>parseInt(h,16));
const AES_XT=new Uint8Array(256); for(let i=0;i<256;i++) AES_XT[i]=((i<<1)^((i&0x80)?0x1b:0))&0xff;
function aesExpand(key){ if(!(key instanceof Uint8Array)||![16,24,32].includes(key.length)) throw new Error('pgp'); const Nk=key.length>>2, Nr=Nk+6, w=new Uint8Array(16*(Nr+1)); w.set(key); let rcon=1;
  for(let i=Nk;i<4*(Nr+1);i++){ let t0=w[4*i-4],t1=w[4*i-3],t2=w[4*i-2],t3=w[4*i-1];
    if(i%Nk===0){ const u=t0; t0=AES_SBOX[t1]^rcon; t1=AES_SBOX[t2]; t2=AES_SBOX[t3]; t3=AES_SBOX[u]; rcon=AES_XT[rcon]; }
    else if(Nk>6&&i%Nk===4){ t0=AES_SBOX[t0]; t1=AES_SBOX[t1]; t2=AES_SBOX[t2]; t3=AES_SBOX[t3]; }
    const b=4*(i-Nk); w[4*i]=w[b]^t0; w[4*i+1]=w[b+1]^t1; w[4*i+2]=w[b+2]^t2; w[4*i+3]=w[b+3]^t3; }
  return {w, Nr}; }
function aesEncryptBlock(ks, inp, inOff, out, outOff){ const w=ks.w, s=new Uint8Array(16), t=new Uint8Array(16);
  for(let i=0;i<16;i++) s[i]=inp[inOff+i]^w[i];
  for(let r=1;r<=ks.Nr;r++){
    for(let c=0;c<4;c++) for(let row=0;row<4;row++) t[row+4*c]=AES_SBOX[s[row+4*((c+row)&3)]];   // SubBytes + ShiftRows
    if(r<ks.Nr){ for(let c=0;c<4;c++){ const a0=t[4*c],a1=t[4*c+1],a2=t[4*c+2],a3=t[4*c+3], x=a0^a1^a2^a3;   // MixColumns
      t[4*c]=a0^x^AES_XT[a0^a1]; t[4*c+1]=a1^x^AES_XT[a1^a2]; t[4*c+2]=a2^x^AES_XT[a2^a3]; t[4*c+3]=a3^x^AES_XT[a3^a0]; } }
    for(let i=0;i<16;i++) s[i]=t[i]^w[16*r+i]; }
  for(let i=0;i<16;i++) out[outOff+i]=s[i]; }
// OpenPGP-CFB (IV = Nullblock, kein Resync — gilt für ESK und SEIPD v1): Klartext = Chiffrat XOR E_K(vorheriger Chiffratblock)
function pgpCfbDecrypt(keyBytes, ct){ const ks=aesExpand(keyBytes); const n=ct.length, pt=new Uint8Array(n), buf=new Uint8Array(16); let prev=new Uint8Array(16);
  for(let i=0;i<n;i+=16){ aesEncryptBlock(ks, prev,0, buf,0); const m=Math.min(16,n-i); for(let j=0;j<m;j++) pt[i+j]=ct[i+j]^buf[j]; if(m===16) prev=ct.subarray(i,i+16); }
  ks.w.fill(0); buf.fill(0); return pt; }
function pgpParseSkesk(body){
  if(body.length<4||body[0]!==4) throw new Error('pgpAlgo');                       // v5/v6 (AEAD) nicht unterstützt
  const cipher=body[1], type=body[2], hash=body[3]; let p=4; const spec={type, hash};
  if(type===1||type===3){ if(body.length<p+8) throw new Error('pgp'); spec.salt=body.subarray(p,p+8); p+=8; }
  if(type===3){ if(body.length<p+1) throw new Error('pgp'); const c=body[p++]; spec.count=(16+(c&15))<<((c>>4)+6); }
  if(type!==0&&type!==1&&type!==3) throw new Error('pgpAlgo');                       // 4 = Argon2 (RFC 9580)
  if(!PGP_KEYLEN[cipher]) throw new Error('pgpAlgo');
  return {cipher, spec, esk:body.length>p?body.subarray(p):null};
}
async function pgpUnpackLiteral(u8, depth){
  for(const pk of pgpPackets(u8)){
    if(pk.tag===11){ const b=pk.body; if(b.length<6) throw new Error('pgp'); const fl=b[1]; if(b.length<6+fl) throw new Error('pgp'); return b.subarray(6+fl); }
    if(pk.tag===8){ if((depth||0)>2) throw new Error('pgp'); const a=pk.body[0], rest=pk.body.subarray(1); let plain;
      if(a===0) plain=rest; else if(a===1) plain=await inflate(rest,'deflate-raw'); else if(a===2) plain=await inflate(rest,'deflate'); else throw new Error('pgpAlgo');
      return pgpUnpackLiteral(plain,(depth||0)+1); }
    // Signaturen/One-Pass-Signaturen/MDC/Marker überspringen
  }
  throw new Error('pgp');
}
// Armierte oder binäre OpenPGP-Nachricht + Passphrase → Literal-Daten (Bytes). Fehler: 'pgp' | 'pgpAlgo' | 'pgpPass' | 'toolarge'
async function pgpDecryptSymmetric(data, passphrase){
  let u8=data; if(u8.length>MAX_FILE_BYTES) throw new Error('toolarge');
  if(u8[0]===0x2d) u8=pgpDearmor(dec.decode(u8));
  const pks=pgpPackets(u8); const skesks=pks.filter(p=>p.tag===3);
  if(pks.some(p=>p.tag===20||p.tag===1)) throw new Error('pgpAlgo');               // AEAD (v5) bzw. Public-Key-verschlüsselt
  const sed=pks.find(p=>p.tag===18); if(!sed||!skesks.length||pks.some(p=>p.tag===9)) throw new Error(pks.some(p=>p.tag===9)?'pgpAlgo':'pgp');
  if(sed.body.length<1+18+22||sed.body[0]!==1) throw new Error(sed.body.length&&sed.body[0]>1?'pgpAlgo':'pgp');
  if(skesks.length>MAX_SKESK) throw new Error('pgp');                               // Proton nutzt genau eine Passphrase; Verstärker abweisen
  const pass=passBytes(passphrase); const body=sed.body.subarray(1);
  try{ return await pgpTrySkesks(skesks, pass, body); } finally{ pass.fill(0); }      // Passphrase-Bytes auch auf dem Fehlerpfad nullen (Audit run-3)
}
async function pgpTrySkesks(skesks, pass, body){
  for(const sk of skesks){                                                             // mehrere Passphrasen möglich: jede probieren
    let parsed; try{ parsed=pgpParseSkesk(sk.body); }catch(e){ if(skesks.length===1) throw e; continue; }
    const raw=await pgpS2K(pass, parsed.spec, PGP_KEYLEN[parsed.cipher]);
    let sessionKey=raw, cipher=parsed.cipher;
    if(parsed.esk){ const dsk=pgpCfbDecrypt(raw, parsed.esk); raw.fill(0); cipher=dsk[0]; sessionKey=dsk.subarray(1); if(!PGP_KEYLEN[cipher]||sessionKey.length!==PGP_KEYLEN[cipher]){ dsk.fill(0); continue; } }
    // Quick-Check auf den ersten zwei Blöcken (Bytes 14/15 == 16/17) — erst danach der einzige Volltext-Durchlauf
    const head=pgpCfbDecrypt(sessionKey, body.subarray(0,32));
    if(head[14]!==head[16]||head[15]!==head[17]){ sessionKey.fill(0); continue; }
    const pt=pgpCfbDecrypt(sessionKey, body); sessionKey.fill(0); const n=pt.length;
    // Quick-Check bestanden, MDC-Kopf oder -Hash falsch: bei EINER Passphrase ist die Datei manipuliert (nicht „falsche Passphrase“, Audit run-3)
    if(pt[n-22]!==0xD3||pt[n-21]!==0x14){ if(skesks.length===1) throw new Error('pgpMdc'); continue; }
    const want=new Uint8Array(await crypto.subtle.digest('SHA-1', pt.subarray(0,n-20))); let diff=0; for(let i=0;i<20;i++) diff|=want[i]^pt[n-20+i];
    if(diff){ if(skesks.length===1) throw new Error('pgpMdc'); continue; }
    return pgpUnpackLiteral(pt.subarray(18,n-22));
  }
  throw new Error('pgpPass');
}

/* ---------- Proton-Export erkennen und laden ---------- */
// → {kind:'json'|'pgp', payload:Uint8Array}; ZIPs werden bis zu data.json / data.pgp aufgelöst. Fehler: 'format' | 'zip' | 'zip64' | 'toolarge'
async function protonProbe(u8){
  if(!(u8 instanceof Uint8Array)||!u8.length) throw new Error('format'); if(u8.length>MAX_FILE_BYTES) throw new Error('toolarge');
  if(u8[0]===0x50&&u8[1]===0x4b){ const ents=zipEntries(u8); const pick=suffix=>ents.find(e=>e.name.toLowerCase().endsWith(suffix)&&e.usize<=MAX_FILE_BYTES);
    const pgp=pick('data.pgp'), json=pick('data.json'); if(!pgp&&!json) throw new Error('format');
    return pgp?{kind:'pgp', payload:await zipRead(u8,pgp)}:{kind:'json', payload:await zipRead(u8,json)}; }
  if(u8[0]===0xEF&&u8[1]===0xBB&&u8[2]===0xBF) return {kind:'json', payload:u8};       // UTF-8-BOM → JSON
  if(u8[0]===0x2d||(u8[0]&0x80)) return {kind:'pgp', payload:u8};                   // Armor oder binäres Paket
  return {kind:'json', payload:u8};
}
async function protonLoad(probe, passphrase){
  const bytes=probe.kind==='pgp'?await pgpDecryptSymmetric(probe.payload, passphrase):probe.payload;
  if(bytes.length>MAX_FILE_BYTES) throw new Error('toolarge');
  let obj; try{ obj=JSON.parse(dec.decode(bytes)); }catch(_){ throw new Error('format'); }
  return obj;
}
/* === VAULT-FORMAT END === */

/* ============================================================
   App
   ============================================================ */
const App = (function(){
  let DEK=null, KDF=null, WRAP=null, VAULT=null;      // Sitzungszustand — auf lock() alles null
  let editId=null, currentId=null, genValue='', search='', catFilter=null, formType='login';
  // Generator-Einstellungen: EIN Zustand für Generator-Tab und Formular-Panel (v1.4); nur Sitzung, nie im Tresor. Controls tragen data-gen=<key>.
  const GEN_DEFAULT={mode:'chars',len:20,wc:6,upper:true,lower:true,digits:true,symbols:true,noamb:false,sep:'-',cap:false,num:false};
  let GEN=Object.assign({},GEN_DEFAULT);
  let totpTimer=null, lastCode='', clipTimer=null, clipOwnedAt=0, clipCopied=false, clipGateSel=false, failCount=0, lockedUntil=0, pendingImport=null, kdfTouched=false;
  // Desktop: meldet die Markierung eines Feldes an die Hülle (gesetzt im Zwischenablage-Block, nur mit DESK) — für Strg+A in deskKey (Audit run-11 e-3)
  let reportFieldSel=null, reportSel=null, selReset=null;
  let pendingUnlock=null, pendingSecret=null, pendingOtpauth='', pendingProton=null;   // Aegis-Hürde / 2FA-Setup / Proton-Import
  let selMode=false, selIds=new Set(), shownIds=[];   // Mehrfachauswahl (v1.9): nur im RAM, Sperre räumt ab; shownIds = zuletzt gezeigte Zeilen (für „Alle“)
  const UNDO_MS=6000;   // so lange steht „Rückgängig“ nach dem Löschen im Toast
  const DESK = window.AlienDesktop || null;   // Desktop-Hülle (desktop/preload.js), sonst null
  // Tresor-Speicher: Desktop = eigene Datei über die Hülle (synchron, wirft bei Lesefehlern), sonst localStorage.
  // Ein Lesefehler ist NIE „kein Tresor“ — sonst böte boot() „Tresor anlegen“ an und überschriebe den echten.
  function vaultGet(){ return DESK ? DESK.store.read() : localStorage.getItem(LS_KEY); }
  function vaultSet(s){ if(DESK) DESK.store.write(s); else localStorage.setItem(LS_KEY, s); }
  function vaultDel(){ if(DESK) DESK.store.del(); else localStorage.removeItem(LS_KEY); }
  // Desktop-Prototyp hielt den Tresor im Browser-Speicher: einmalig in die Datei übernehmen, erst nach Gegenlesen löschen
  function migrateDesk(){ if(!DESK) return; let ls=null; try{ ls=localStorage.getItem(LS_KEY); }catch(_){} if(!ls) return;
    const cur=DESK.store.read(); if(cur===null){ DESK.store.write(ls); if(DESK.store.read()!==ls) throw new Error('store'); } else if(cur!==ls) return;
    localStorage.removeItem(LS_KEY); }

  const $ = id => document.getElementById(id);
  const show = id => $(id).classList.remove('hidden');
  const hide = id => $(id).classList.add('hidden');
  function screen(name){ ['setup','lock','totp','app'].forEach(s=>$('screen-'+s).classList.add('hidden')); $('screen-'+name).classList.remove('hidden'); }
  // Toast, optional mit einem Knopf (v1.9, Kit-Baustein aus Alien Notes v1.1: „Rückgängig“ nach dem Löschen): toast(msg,{action:{label,fn},ms}).
  // Der Knopf trägt ohne Aktion keinen Text (Tests lesen #toast per textContent). hideToast() räumt Text und Aktion — auch beim Sperren
  // (clearRendered), damit kein „Rückgängig“ in eine gesperrte App hinein wirkt; toastAction prüft zusätzlich VAULT.
  let toastFn=null;
  // opt.warn: Warnzeichen als Maske vor der Meldung (.sym-warn, v1.25 — Symbolregel: kein ⚠ im Text)
  function toast(msg, opt){ const t=$('toast'); if(!t) return; opt=opt||{}; if(selMode) selBarH(); $('toast-msg').textContent=msg; $('toast-msg').classList.toggle('sym-warn',!!opt.warn); const b=$('toast-btn'); toastFn=opt.action?opt.action.fn:null;
    b.textContent=opt.action?opt.action.label:''; b.classList.toggle('hidden',!opt.action); t.classList.remove('hidden'); clearTimeout(t._t); t._t=setTimeout(hideToast, opt.ms||2600); }
  function hideToast(){ const t=$('toast'); if(!t) return; clearTimeout(t._t); t.classList.add('hidden'); $('toast-msg').textContent=''; $('toast-msg').classList.remove('sym-warn'); $('toast-btn').textContent=''; $('toast-btn').classList.add('hidden'); toastFn=null; }
  function toastAction(){ const fn=toastFn; hideToast(); if(typeof fn==='function'&&VAULT) fn(); }
  /* ---------- Rückfrage als eigener DOM-Dialog (v1.9) statt confirm(): der Android-Systemdialog erbt FLAG_SECURE nicht — ein Screenshot bei
     offener Löschnachfrage zeigte den Eintragstitel, während die App dahinter schwarz war (Querfund Alien Notes, Gerätetest 25.09.2026).
     ask(msg,{ok,danger}) liefert ein Promise<boolean>; nur ein Dialog zur Zeit (eine zweite Frage gilt sofort als abgelehnt); Escape/Hintergrund
     = Abbrechen; Tab pendelt zwischen den Knöpfen; clearRendered() schließt ihn beim Sperren mit false, und JEDER Aufrufer prüft nach dem await
     seinen Zustand neu (VAULT? Eintrag noch da? _busy?). Text nur per textContent (pre-line macht Absätze aus \n\n).
     opt.input={value,placeholder,max}: Dialog mit Eingabefeld (prompt()-Ersatz, Kategorie für die Mehrfachauswahl) — löst mit dem per line()
     bereinigten Text oder null auf. Das Feld wird bei JEDEM Schließen geleert (Nutzerdaten), auch beim Sperren.
     input.cats (v1.20): das Feld wird zur Kategorie-Kombi wie #f-cat — ▾ rechts (nur wenn es Kategorien gibt) und die Liste aller Kategorien
     gleich beim Öffnen offen; dialogClose() leert sie per closeMenus() (Kategorienamen sind entschlüsselte Nutzerdaten). ---------- */
  let dlgResolve=null, dlgPrev=null, dlgInput=null, dlgOpenedAt=0;
  // Arm-Sperre (v1.25, run-14 E-3, Querfund Tracker v2.0 run-2 Q1, Kit app-ui.js): ask() öffnet synchron im Klick, OK lag an 40 % der Rollstellen über
  // „Endgültig löschen“ und an 4 % über „Tresor auf diesem Gerät löschen“ — ein echter Doppeltipp vernichtete den Eintrag bzw. den lokalen Tresor.
  // Echte Tipps/Klicks (isTrusted) auf OK und den Hintergrund zählen erst DLG_ARM_MS nach dem Öffnen; „Abbrechen“, Escape und clearRendered nie gesperrt.
  // evtTime: Zeitstempel des Ereignisses (ein Tipp, der im Haupt-Thread wartete, zählt mit seiner echten Zeit), unplausible Werte → jetzt.
  // Enter im Eingabefeld der Rückfrage (#dlg-input, data-enter="dialogOk") ebenso (v1.25 R1, run-14 c-1): zweimal Enter auf „Kategorie…“ der Auswahl-Leiste — der
  // erste öffnete die Rückfrage, der zweite landete im Feld und bestätigte ohne Sperre (die keydown-Delegation reichte kein Ereignis durch); bei gemischten
  // Kategorien ist das Feld leer, alle gewählten Einträge verloren ihre Kategorie ohne Rückgängig. Dazu zählt eine Tasten-WIEDERHOLUNG (gehaltene Taste,
  // e.repeat) nie als Bestätigung, auch nach der Frist. Enter auf OK selbst ist ein echter Klick und war schon gesperrt.
  const DLG_ARM_MS=400;
  const evtTime=e=>(e&&e.timeStamp>0&&e.timeStamp<=performance.now()+50)?e.timeStamp:performance.now();
  const dlgTooEarly=e=>!!(e&&e.isTrusted&&(e.repeat===true||evtTime(e)-dlgOpenedAt<DLG_ARM_MS));
  function ask(msg, opt){ opt=opt||{}; if(dlgResolve) return Promise.resolve(opt.input?null:false);
    return new Promise(res=>{ dlgResolve=res; dlgOpenedAt=performance.now(); dlgPrev=document.activeElement; $('dlg-msg').textContent=msg; dlgInput=opt.input||null;
      const inp=$('dlg-input'); inp.value=dlgInput?String(dlgInput.value||''):''; inp.placeholder=dlgInput&&dlgInput.placeholder?dlgInput.placeholder:''; inp.maxLength=dlgInput&&dlgInput.max?dlgInput.max:200; inp.classList.toggle('hidden',!dlgInput); $('dlg-combo').classList.toggle('hidden',!dlgInput);   // Rahmen mit: sonst +12 px Abstand in jeder Ja/Nein-Rückfrage (Review v1.20 N-1)
      const catOn=!!(dlgInput&&dlgInput.cats&&cats().length); $('dlg-cat-btn').classList.toggle('hidden',!catOn);
      const b=$('dlg-ok'); b.textContent=tr(opt.ok||'dlg.ok'); b.classList.toggle('danger',!!opt.danger); $('dlg').classList.remove('hidden');
      if(dlgInput){ inp.focus(); inp.select(); if(catOn) renderCatMenu(true,'dlg-input'); } else $('dlg-cancel').focus(); }); }
  function dialogClose(v){ const r=dlgResolve; if(!r) return; dlgResolve=null; const inp=$('dlg-input'), wasInput=dlgInput, max=wasInput&&wasInput.max?wasInput.max:200; dlgInput=null;
    const text=wasInput&&v?line(inp.value,max):null; inp.value=''; inp.classList.add('hidden'); $('dlg-combo').classList.add('hidden'); $('dlg-cat-btn').classList.add('hidden'); closeMenus();
    $('dlg').classList.add('hidden'); $('dlg-msg').textContent=''; $('dlg-ok').classList.remove('danger');
    const f=dlgPrev; dlgPrev=null; if(f&&document.contains(f)&&typeof f.focus==='function'){ try{ f.focus(); }catch(_){} } r(wasInput?text:!!v); }
  function dialogOk(_a,_b,e){ if(!dlgTooEarly(e)) dialogClose(true); }
  function dialogCancel(_a,_b,e){ if(!(e&&e.target&&e.target.id==='dlg'&&dlgTooEarly(e))) dialogClose(false); }   // nur der Hintergrund ist gesperrt, „Abbrechen“ nie
  function dialogOpen(){ return !!dlgResolve; }
  function dialogKey(ev){ if(!dlgResolve) return false;
    if(ev.key==='Escape'){ dialogCancel(); return true; }
    // Rückgängig/Wiederholen bei offener Rückfrage schon an der Taste schlucken (v1.23, Querfund Sachwert-Tresor v3.11 run-11 c-4, in Pass gemessen): der Schritt eines
    // ABLEGENS aus Seitentext hat keine Start-Wurzel, Chromium schickt dafür kein beforeinput — Strg+Z leerte das Feld hinter dem Dialog, Strg+Umschalt+Z zog den Fokus
    // aus dem Dialog. Auch am Tastencode (Z 90, Y 89: andere Belegungen), auf allen Plattformen; der beforeinput-Riegel bleibt für getippte Schritte.
    if((ev.ctrlKey||ev.metaKey)&&!ev.altKey){ const k=(ev.key||'').toLowerCase(); if(k==='z'||k==='y'||ev.keyCode===90||ev.keyCode===89) return true; }
    if(ev.key==='Tab'){ const menu=$('dlg-cat-menu'), opts=menu.classList.contains('hidden')?[]:[...menu.children];   // Feld → ▾ → Kategorien → Abbrechen → OK
      const ring=[$('dlg-input'),$('dlg-cat-btn'),...opts,$('dlg-cancel'),$('dlg-ok')].filter(n=>!n.classList.contains('hidden')); const i=ring.indexOf(document.activeElement); ring[(i+(ev.shiftKey?-1:1)+ring.length)%ring.length].focus(); return true; }
    return false; }
  function err(id,msg){ const e=$(id); if(!msg){ e.classList.add('hidden'); e.textContent=''; return; } e.textContent=msg; e.classList.remove('hidden'); }
  function el(tag, cls, text){ const n=document.createElement(tag); if(cls) n.className=cls; if(text!=null) n.textContent=text; return n; }
  // Meldung mit angehängten Warnungen: jede als eigener Abschnitt mit Warnzeichen-Maske (v1.25, Symbolregel — vorher „⚠“ mitten im Text)
  function msgWarn(id, base, warns){ const n=$(id); n.textContent=base; for(const w of warns) if(w){ n.appendChild(document.createTextNode(' ')); n.appendChild(el('span','sym-warn',w)); } }
  const nowIso=()=>new Date().toISOString();
  const live=()=>VAULT?VAULT.entries.filter(e=>!e.deleted):[];
  const byId=id=>VAULT?VAULT.entries.find(e=>e.id===id&&!e.deleted):null;
  // Papierkorb: gelöscht, aber noch mit Inhalt. Gewipte Löschmarken gehören NICHT dazu — dort ist nichts wiederherzustellen.
  const trash=()=>VAULT?VAULT.entries.filter(e=>e.deleted&&!isWiped(e)).sort((a,b)=>ts(b.deleted)-ts(a.deleted)):[];
  const trashById=id=>VAULT?VAULT.entries.find(e=>e.id===id&&e.deleted&&!isWiped(e)):null;
  const fmtDate=iso=>{ const t=ts(iso); return t?new Date(t).toLocaleDateString(LANG==='de'?'de-DE':'en-GB'):'—'; };

  /* ---------- persistence ---------- */
  // Gesperrt während des await → dieser Blob gehört zu einer toten Sitzung. Aufrufer erkennen das an .locked
  // und überspringen ihren Rollback (VAULT ist längst null, ein Rollback schriebe nur einen toten Stand zurück).
  function lockedErr(){ const e=new Error('locked'); e.locked=true; return e; }
  // Rollback-Helfer für die Aufrufer: Snapshot zurückspielen, außer die Sitzung ist zwischendurch gesperrt worden.
  // Rollback nur, wenn der eigene Stand (base = das Array, das der Aufrufer gesetzt hat) noch aktuell ist — sonst spielte ein gescheiterter Schreiber A
  // den Snapshot über die Änderung eines späteren Schreibers B zurück (Querfund Alien Notes Audit run-2 #1, Fehlerpfad). Ohne base wie bisher.
  const rollback=(snap,base)=>e=>{ if(e&&e.locked) return; if(VAULT&&(base===undefined||VAULT.entries===base)) VAULT.entries=snap; };
  async function persist(){
    const dek=DEK, kdf=KDF, wrap=WRAP, vault=VAULT;          // Schlüssel-Generation pinnen (lock/changePass während des await)
    if(!dek||!vault) throw lockedErr();
    const list=vault.entries;                                  // Eintragsstand mitpinnen (Audit run-5 #6)
    const entries=purgeTombstones(wipeTrash(vault.entries));   // Wipe/Purge erst NACH erfolgreichem Schreiben committen
    // Dieselbe Vorwärts-Abwehr wie beim Lesen (run-13 b-5): ein Programmfehler, der ein Hilfsfeld am Eintrag liegen lässt, scheitert hier beim Schreiben,
    // statt den eigenen Tresor beim nächsten Entsperren als „neuere App-Version“ dauerhaft zu sperren (Backups trügen das Feld mit)
    if(entries.some(e=>newerType(e)||newerKeys(e))){ toast(tr('err.saveFailed'),{warn:true}); throw new Error('selfcheck'); }
    const body=await encryptBody(Object.assign({},vault,{entries}), dek, kdf);
    // Nachprüfen: das Pinnen allein genügt nicht, der Stand kann während des await veraltet sein (Querfund Sachwert-Tresor v2.9.1).
    if(!DEK||VAULT!==vault) throw lockedErr();                 // zwischenzeitlich gesperrt → NICHT mehr schreiben
    if(vault.entries!==list) return persist();                 // Eintragsstand veraltet → neu rechnen statt den alten committen
    if(DEK!==dek||KDF!==kdf||WRAP!==wrap) return persist();    // Passphrase gewechselt → mit dem neuen Schlüssel neu verschlüsseln,
                                                               // sonst überschriebe dieser alte Blob den frischen von changePass
    const s=serializeFile(kdf, wrap, body);
    try{ vaultSet(s); }
    catch(e){ toast(tr('err.saveFailed'),{warn:true}); throw e; }
    // Nur den EIGENEN Stand committen: vaultSet ist hier heute synchron (localStorage/Hülle), ein späterer Dateispeicher wäre es nicht — dann
    // könnte ein zweiter Schreiber währenddessen vault.entries neu gesetzt haben, und die bedingungslose Zuweisung überschriebe dessen Array
    // (Lost Update, Querfund Alien Notes Audit run-2 #1). Wipe/Purge rechnet der spätere Schreiber auf seinem Stand selbst.
    if(VAULT===vault&&vault.entries===list) vault.entries=entries;
  }
  // imp: .vault-Import („Import abgelehnt“); sonst Sperrbildschirm/PIN-/Fingerabdruck-Pforte mit eigener Meldung ohne „Import“ (v1.25, run-14 Nebenfund E-6b)
  function fileErrMsg(e,imp){ const c=e&&e.message; return tr(c==='newer'?'err.fileNewer':c==='kdfbounds'?(imp?'err.fileBounds':'err.vaultBounds'):c==='toolarge'?'err.fileLarge':c==='toomany'?'err.tooMany':'err.fileFormat'); }

  /* ---------- boot / setup / unlock / lock ---------- */
  function boot(){
    loadLockState(); dropQrFile(); syncCombos();   // Knopfbeschriftungen der Auswahlfelder aus den Selects setzen
    let raw; try{ migrateDesk(); raw=vaultGet(); }catch(_){ screen('lock'); renderPinGate(); renderBioGate(); err('lock-err',tr('err.storeRead')); return; }   // auch hier Riegel und Slots rendern (Audit run-8 #11)
    if(!raw){ screen('setup'); setTimeout(()=>$('setup-pass1').focus(),100); benchKdf(); bioDrop(true,true); pinDrop(); }   // ohne Tresor weder Fingerabdruck-Slot noch PIN-Slot; forget (v1.25): auch Kanarie und Merker weg — vollständiger Neuanfang (Entscheidung Nutzer 13.12.2026, run-14 Privat-Projekt #5)
    else { screen('lock'); renderPinGate(); setTimeout(()=>$((PIN&&!pinHold)?'lock-pin':'lock-pass').focus(),100); bioProbe(bioAuto); }   // bioAuto wird erst von afterGate() wieder gesetzt (nach „Jetzt sperren“ kein Auto-Prompt bis zur nächsten Entsperrung, Audit run-3)
    const soft=document.documentElement.getAttribute('data-theme')==='soft';
    $('th-dark').classList.toggle('on',!soft); $('th-soft').classList.toggle('on',soft);
  }
  async function benchKdf(){
    if(benchKdf._done) return; benchKdf._done=true;
    $('setup-bench').textContent=tr('bench.run');
    await new Promise(r=>setTimeout(r,250));
    try{
      const t0=performance.now();
      await argon2Raw(passBytes('alien-pass-benchmark'), {m:KDF_DEFAULT.m,t:KDF_DEFAULT.t,p:KDF_DEFAULT.p,salt:rand(16)});
      const ms=Math.round(performance.now()-t0);
      let key='bench.done';
      if(!kdfTouched){ if(ms>2500){ $('setup-kdf').value='32768'; key='bench.light'; } else if(ms<400){ $('setup-kdf').value='131072'; key='bench.strong'; } syncCombo('setup-kdf'); }
      $('setup-bench').textContent=tr(key,{ms});
    }catch(_){ $('setup-bench').textContent=''; }
  }
  async function doSetup(){
    if(doSetup._busy) return; err('setup-err');
    const p1=$('setup-pass1').value, p2=$('setup-pass2').value;
    if(p1.length<12) return err('setup-err',tr('err.setupShort'));
    if(p1!==p2) return err('setup-err',tr('err.setupMismatch'));
    // RegExp-Statics sofort nach der Stärke-Prüfung leeren (v1.23, Querfund Sachwert-Tresor v3.11): RegExp.input hielt sonst die Passphrase — im Normalablauf
    // überschrieb sie nur zufällig renderSettings, nach einem Schreibfehler blieb sie bis zur Sperre (in Pass gemessen); das finally leert zusätzlich
    { const c=passCheck(p1); /(?:)/.exec(''); if(c.weak&&!(await ask(tr('confirm.weakPass',{why:whyText(c.why)}),{ok:'dlg.useAnyway'}))) return; }   // Rückfrage, kein Verbot (v1.6)
    if(doSetup._busy||$('setup-pass1').value!==p1||$('setup-pass2').value!==p2) return;   // während der Rückfrage versteckt (Felder geleert) oder doppelt gestartet → nichts anlegen
    const btn=$('setup-btn'), orig=btn.textContent; doSetup._busy=true; btn.disabled=true; btn.textContent=tr('busy.creating');
    try{
      const m=parseInt($('setup-kdf').value,10);
      const kdf={m:[32768,65536,131072].includes(m)?m:KDF_DEFAULT.m, t:KDF_DEFAULT.t, p:KDF_DEFAULT.p, salt:rand(16)};
      const kek=await deriveKek(passBytes(p1), kdf);
      const dekX=await newDek(); const wrap=await wrapDek(dekX, kek, kdf);
      const dek=await unwrapDek(wrap, kek, kdf, false);            // Sitzungsschlüssel nicht extrahierbar
      DEK=dek; KDF=kdf; WRAP=wrap; VAULT=emptyVault();
      await persist();
    }catch(e){ DEK=KDF=WRAP=VAULT=null; return err('setup-err',tr('err.setupFailed')); }
    finally{ doSetup._busy=false; btn.disabled=false; btn.textContent=orig; /(?:)/.exec(''); }
    $('setup-pass1').value=$('setup-pass2').value=''; $('setup-meter').textContent='';
    pendingFile=null;   // ein gemerkter Verweis gehört nie in einen NEU angelegten Tresor (Audit run-9 #4)
    enterApp(); toast(tr('toast.vaultCreated'));
  }
  // Schlüssel stimmte, der Inhalt nicht (v1.23, Querfund Alien Notes v1.14 run-12 a-1): kein Fehlversuch, Fingerabdruck- und PIN-Slot bleiben. 'newer' = Eintrag
  // aus einer neueren App-Version (Vorwärts-Abwehr in sanitizeEntries). Gilt für alle drei Pforten und den .vault-Import.
  const contentErr=e=>!!e&&['toomany','format','body','newer'].includes(e.message);
  const contentMsg=e=>tr({toomany:'err.tooMany',body:'err.fileBody',newer:'err.fileNewer'}[e.message]||'err.fileContent');
  async function doUnlock(){
    if(doUnlock._busy||doPin._busy) return; err('lock-err');                         // nicht neben einem PIN-Argon2 (Audit run-8, Härtung); ein hängender Fingerabdruck-Prompt darf die Passphrase NICHT blockieren (run-3, verify-bio [14])
    loadLockState();                                                                   // Stand eines anderen Tabs übernehmen
    const now=Date.now(); if(now<lockedUntil) return err('lock-err',tr('err.wait',{s:Math.ceil((lockedUntil-now)/1000)}));
    if(!$('lock-pass').value) return err('lock-err',tr('err.passEmpty'));          // leeres Feld: nie ableiten, kein Fehlversuch (v1.25, run-14 E-2, Querfund Tracker v2.0 run-3 #8 — hash-wasm warf, dreimal Enter = drei Fehlversuche)
    let raw; try{ raw=vaultGet(); }catch(_){ $('lock-pass').value=''; maskInputs('#screen-lock'); return err('lock-err',tr('err.storeRead')); } if(!raw) return boot();
    let f; try{ f=parseFile(raw); }catch(e){ $('lock-pass').value=''; maskInputs('#screen-lock'); return err('lock-err',fileErrMsg(e)); }
    const btn=$('unlock-btn'), orig=btn.textContent; doUnlock._busy=true; btn.disabled=true; btn.textContent=tr('busy.decrypting'); renderBioGate(); renderPinGate();   // Fingerabdruck- und PIN-Knopf solange aus
    const gen=bioGen;                                                                  // Generation: gewinnt zwischendurch der Fingerabdruck, verfällt dieses Ergebnis (Audit run-3 #1)
    const h0=awayMark();                                                               // Wegzeit während der Ableitung (v1.25, Q3)
    const u0=brakePre();                                                               // Versuch VOR der Ableitung zählen und speichern (v1.25 R1, run-14 c-2); u0 = Token des Vorab-Anteils (R2)
    try{
      const kek=await deriveKek(passBytes($('lock-pass').value), f.kdf);
      const dek=await unwrapDek(f.wrap, kek, f.kdf, false);
      { const bb=bioBlob(); if(bb&&!bb.k&&bioWrapOk(bb,f.wrap)) bioAddK(f.kdf, bb.w); }   // wrap-AAD hat den Kopf bestätigt, der Blob gehört zu genau diesem wrap (v1.23, Notes a3-1)
      const dekX=(bioNeedsRearm&&BIO&&bioMarker())?await unwrapDek(f.wrap, kek, f.kdf, true):null;   // nur zum Neu-Bewaffnen des Fingerabdruck-Slots nach Neustart
      const obj=await decryptBody(f.body, dek, f.kdf);
      // Sitzung VOR dem Aufbereiten prüfen (run-13 r2b-2, wie doImportVault seit v1.22): gesperrt oder andere Pforte schneller → die entschlüsselte Datei nicht
      // mehr anfassen; sanitizeVault legte sonst Tresorinhalt (TOTP-/Aegis-Schlüssel) über seine Regex-Prüfungen in die Statics des Sperrbildschirms
      if(gen!==bioGen||DEK||pendingUnlock){ brakeUndo(u0); $('lock-pass').value=''; maskInputs('#screen-lock'); return; }   // eine andere Pforte hat die Sitzung schon geöffnet: nichts überschreiben
      let v; try{ v=sanitizeVault(obj); }finally{ /(?:)/.exec(''); }   // auch lokal: Whitelist beim Unlock; Statics danach leeren, auch bei Wurf (v1.25, run-14 E-9, Querfund Notes v1.15 run-13 #7)
      if(v.totp){ pendingUnlock={dek, kdf:f.kdf, wrap:f.wrap, vault:v}; brakeUndo(u0); }   // Aegis-Hürde: Schlüssel erst nach Code-Prüfung in die Sitzung; die richtige Passphrase ist kein Fehlversuch (Zähler wie vorher, gelöscht erst nach dem Code)
      else { DEK=dek; KDF=f.kdf; WRAP=f.wrap; VAULT=v; failCount=0; lockedUntil=0; saveLockState(); }
      bioRearmDek=dekX;
      // Z2 (v1.23, Nebenbefund der Messung): nach „Datei passt nicht zum Fingerabdruck“ und Zurückspielen des Backups zeigte die Karte „aus“, obwohl Blob und
      // Keystore-Slot heil sind — erst die nächste Sperre brachte den Knopf zurück. Passt der Blob jetzt wieder zur Datei, gilt der Slot wie vor dem Abweisen.
      if(bioMismatch){ bioMismatch=false; const bb=bioBlob(); if(BIO&&bb&&bioWrapOk(bb,f.wrap,f.kdf)) bioArmed=true; }
    }catch(e){
      if(gen!==bioGen||DEK||pendingUnlock){ brakeUndo(u0); $('lock-pass').value=''; maskInputs('#screen-lock'); return; }   // verspäteter Fehlversuch darf keine offene Sitzung stören
      if(contentErr(e)){ brakeUndo(u0); $('lock-pass').value=''; maskInputs('#screen-lock'); return err('lock-err',contentMsg(e)); }   // Schlüssel stimmte: kein Fehlversuch (v1.23)
      brakeFail(u0);                                                           // schon gezählt (brakePre): nur die Wartezeit ab jetzt
      $('lock-pass').value=''; maskInputs('#screen-lock');                    // Fehlversuch: Eingabe nie stehen lassen (Audit run-2 #1)
      return err('lock-err', tr('err.wrongPass'));
    }finally{ doUnlock._busy=false; btn.disabled=false; btn.textContent=orig; renderBioGate(); renderPinGate(); }
    // länger weg als die Hintergrund-Sperre (höchstens 60 s) während der Ableitung (Prozess eingefroren, Bildschirm aus): gleich wieder sperren statt den Tresor bzw.
    // die Aegis-Wartestellung zu öffnen (v1.25, run-14 14b, Querfund Ausgaben-Tracker run-2 Q3 — die Wegzeit verfiel sonst, weil onShown gesperrt nur hiddenAt nullt);
    // bei „sofort“ jede Abwesenheit (R2, r2bc-4); Schwelle seit R3 wie Hürde und offene Sitzung (na-3, awayLimit)
    if(awayTooLong(h0)){ lock(); toast(tr('toast.autolocked')); return; }
    afterGate();
  }
  // Gemeinsamer Abschluss von Passphrase-, Fingerabdruck- und PIN-Pfad: Eingaben leeren, Aegis-Wartestellung oder App
  function afterGate(){
    $('lock-pass').value=''; $('lock-pin').value=''; maskInputs('#screen-lock'); bioMsg(''); pinMsg(''); bioAuto=true;
    if(pendingUnlock){ if(leaveGate()) return; screen('totp'); $('totp-code').value=''; err('totp-err'); resetIdle(); setTimeout(()=>$('totp-code').focus(),100); return; }   // Idle-Sperre gilt auch in der Wartestellung
    releaseHolds(); enterApp();
  }
  // Beide Riegel („Jetzt sperren“) erst lösen, wenn die LETZTE Pforte bestanden ist — bei gesetzter Aegis-Hürde also erst nach dem Code,
  // nicht schon nach der Passphrase (Audit run-8 #12: ein Abbruch der Hürde ließ die Riegel sonst gelöst zurück)
  function releaseHolds(){ setBioHold(false); pinHold=false; renderPinGate(); }
  async function doTotp(){
    if(doTotp._busy||!pendingUnlock) return; err('totp-err');
    loadLockState();
    const now=Date.now(); if(now<lockedUntil) return err('totp-err',tr('err.wait',{s:Math.ceil((lockedUntil-now)/1000)}));
    const code=$('totp-code').value.trim(); if(!/^\d{6,8}$/.test(code)) return err('totp-err',tr('err.totp6'));
    doTotp._busy=true; const u0=brakePre();                           // Versuch VOR der Prüfung zählen (v1.25 R1, run-14 c-2)
    try{
      const p=pendingUnlock; const good=await totpValid(p.vault.totp, code);
      if(pendingUnlock!==p){ brakeUndo(u0); return; }                 // zwischendurch gesperrt: weder zählen noch setzen (Audit run-8, Härtung)
      if(!good){ brakeFail(u0); return err('totp-err',tr('err.totpSetupBad')); }
      DEK=p.dek; KDF=p.kdf; WRAP=p.wrap; VAULT=p.vault; pendingUnlock=null; failCount=0; lockedUntil=0; saveLockState();
    }finally{ if(brakeSpec.has(u0)) brakeFail(u0); doTotp._busy=false; $('totp-code').value=''; }   // Wurf (kein Rücknahme-Zweig): bleibt gezählt, Wartezeit wie bei einem Fehlschlag (R2: das Token allein wirkte nur im Speicher)
    releaseHolds(); enterApp();
  }
  function cancelTotp(){ clearIdle(); pendingUnlock=null; bioRearmDek=null; bioGen++; bioAuto=false; $('totp-code').value=''; err('totp-err'); boot(); /(?:)/.exec(''); }   // RegExp-Statics wie in lock() leeren (Aegis-Schlüssel, run-12 a-3); bioAuto=false: sonst Prompt-Schleife Fingerabdruck → Hürde → Abbruch → Fingerabdruck
  // Fehlversuchs-Bremse überlebt einen Neustart (außerhalb des verschlüsselten Tresors, enthält nichts Geheimes)
  const LOCK_KEY='ai-pass-lock';
  // Der Zähler wird bei JEDEM Fehlversuch gespeichert und nur durch einen Erfolg gelöscht — kein Ablauf nach Zeit: am entsperrten Handy
  // kontrolliert ein Angreifer die Uhr. Vorher galt der Eintrag nur während einer laufenden Wartezeit, und jeder App-Neustart danach begann
  // wieder bei 0 — die Wartezeit wuchs nie über 2 s (Querfund Sachwert-Tresor Audit run-5 #2).
  // Gespeichert wird max(lockedUntil, Vorab-Wartezeiten laufender Versuche) — brakeSpec unten; ohne Zähler sind auch keine Vorab-Anteile mehr offen.
  function saveLockState(){ try{ if(failCount>0){ let u=lockedUntil; for(const t of brakeSpec) u=Math.max(u,t.u); localStorage.setItem(LOCK_KEY, JSON.stringify({f:failCount,u})); } else { brakeSpec.clear(); localStorage.removeItem(LOCK_KEY); } }catch(_){} }
  // Versuch VORAUS zählen (v1.25 R1, run-14 c-2 — NICHT rückbauen): localStorage legt Chromium erst Sekunden später auf die Platte (gemessen c4b: nach 3 s hart
  // beendet = weg, nach 6 s da). Wurde die App bis etwa 3,5 s nach „Falsche Passphrase“ hart beendet, fehlte der Fehlversuch nach dem Neustart, die Wartezeit kam
  // nie. Darum zählen doUnlock und doTotp den Versuch VOR der Ableitung bzw. Code-Prüfung als Fehlversuch und speichern ihn samt der Wartezeit, die ein Fehlschlag
  // brächte (brakePre); das Ergebnis berichtigt: Erfolg löscht wie bisher, ein Nicht-Fehlversuch (richtige Passphrase vor der Aegis-Hürde, Inhaltsfehler, andere
  // Pforte schneller, zwischendurch gesperrt) nimmt den Vorab-Zähler zurück (brakeUndo), ein Fehlschlag setzt nur die Wartezeit ab jetzt (brakeFail, aus dem schon
  // erhöhten Zähler). Kein Ablauf nach Zeit (Tresor run-5 #2). Grenze: synchron ist das nicht — DATEN-INVARIANTEN „Fehlversuchs-Bremse“.
  // Vorab-Wartezeit NUR im Speicher (v1.25 R2, run-14 r2bc-3 — NICHT rückbauen): brakePre legt je Versuch ein Token {u} in brakeSpec, saveLockState schreibt
  // max(lockedUntil, Token-u), lockedUntil (Arbeitsspeicher) bleibt unberührt. brakeUndo nimmt NUR den eigenen Vorab-Anteil zurück (Zähler −1, Token weg), nie eine
  // inzwischen echt entstandene Wartezeit; brakeFail macht aus dem Token die echte Wartezeit. Bis R2 setzte brakePre lockedUntil selbst und brakeUndo den alten Wert
  // ABSOLUT zurück: der Fingerabdruck öffnete die Aegis-Hürde während einer falschen Passphrase-Ableitung, ein falscher Code setzte die Wartezeit, das Ende der
  // Ableitung löschte sie (nächster Code sofort geprüft), und die Vorab-Wartezeit der Passphrase hielt die Code-Eingabe mit „bitte warten“ an, obwohl dieser Versuch
  // gleich zurückgenommen wurde. loadLockState übernimmt ein eigenes Token-u nie in den Arbeitsspeicher (brakeOwn); nach einem harten Beenden mitten in der Ableitung
  // gibt es kein Token mehr, die gespeicherte Vorab-Wartezeit gilt dann wie bisher. Run-5 #2 unverändert: Zähler über Neustarts, gelöscht nur durch Erfolg.
  const brakeSpec=new Set();
  const brakeOwn=u=>{ for(const t of brakeSpec) if(t.u===u) return true; return false; };
  const brakeWait=n=>n>=3?Math.min(30,(n-2)*2)*1000:0;
  function brakePre(){ failCount++; const t={u:failCount>=3?Date.now()+brakeWait(failCount):0}; brakeSpec.add(t); saveLockState(); return t; }
  function brakeUndo(t){ brakeSpec.delete(t); failCount=Math.max(0,failCount-1); saveLockState(); }
  function brakeFail(t){ brakeSpec.delete(t); if(failCount>=3) lockedUntil=Date.now()+brakeWait(failCount); saveLockState(); }
  // Übernehmen: Zähler als Maximum aus RAM und Speicher (auch nach abgelaufener Wartezeit; zweiter Tab), Wartezeit höchstens 30 s voraus —
  // ein Eintrag weit in der Zukunft (Uhr zurückgestellt, Müll) wird gekappt statt verworfen. Unplausibles → ignoriert.
  // Kappen UND speichern (v1.25, run-14 E-1, Querfund Ausgaben-Tracker v2.0 run-3 #1): nur beim Einlesen gekappt blieben RAM-Wert und gespeichertes u ungekappt —
  // nach Uhr +1 Jahr, drei Fehlversuchen und Uhr zurück meldete der nächste Versuch „31536002 s warten“ (ohne Neustart) bzw. nach jedem Neustart wieder „30 s“.
  // Der Zähler f bleibt unberührt (kein Ablauf nach Zeit, Tresor run-5 #2). Gilt auch für doTotp (gleiches loadLockState).
  function loadLockState(){ try{ const o=JSON.parse(localStorage.getItem(LOCK_KEY)||'null'); const n=Date.now();
    if(o&&Number.isInteger(o.f)&&o.f>0&&o.f<100000){ failCount=Math.max(failCount,o.f);
      if(Number.isFinite(o.u)&&o.u>n&&!brakeOwn(o.u)) lockedUntil=Math.max(lockedUntil,o.u); } }catch(_){}   // eigene Vorab-Wartezeit nicht übernehmen (r2bc-3)
    const n=Date.now(); if(lockedUntil>n+30000){ lockedUntil=n+30000; saveLockState(); } }
  // Sperr-/Setup-/Import-Eingaben leeren und maskieren — beim Verstecken der App und nach jedem Fehlversuch
  const GATE_IDS=['lock-pass','lock-pin','setup-pass1','setup-pass2','import-pass','proton-pass','totp-code','bio-pass','cp-cur','cp1','cp2','pin-new','pin-rep','pin-pass'];
  function clearGateInputs(){ GATE_IDS.forEach(id=>{ const n=$(id); if(n) n.value=''; }); maskInputs('#screen-lock'); maskInputs('#screen-setup'); maskInputs('#tab-settings'); maskInputs('#tab-backup'); err('lock-err'); pinMsg(''); bioMsg(''); }   // auch die Passphrase-Felder in den Einstellungen (Audit run-3); Fehlversuch-Hinweise ebenso (Audit run-8 #8)
  // data-showpass-Augen innerhalb eines Bereichs zurücksetzen (Feld wieder type=password)
  function maskInputs(scope){ document.querySelectorAll((scope||'')+' [data-showpass]').forEach(b=>setEye(b,false)); }
  // Auge im Passwortfeld (statt „anzeigen“-Kästchen): Knopf mit data-showpass=<Feld-ID>, Zustand in aria-pressed
  // Chromium setzt beim type-Wechsel die Auswahl auf 0 — nach echtem Mausklick erst VERSPÄTET (selectionchange nach dem click,
  // Messung Electron 44.5.1 am 30.09.2026). Beim fokussierten Feld Cursor/Auswahl merken, sofort UND nach dem Zurücksetzen wiederherstellen (v1.17)
  function setEye(b,on){ b.setAttribute('aria-pressed',on?'true':'false'); b.dataset.showpass.split(',').forEach(id=>{ const f=$(id); if(!f) return;
    const keep=document.activeElement===f, s=f.selectionStart, e=f.selectionEnd, d=f.selectionDirection||'none', v=f.value, ty=on?'text':'password';
    f.type=ty; if(!keep||s==null) return;
    // Beim Aufdecken eine Markierung nicht als Klartext-Markierung wiederherstellen (X11 legt markierten Text in PRIMARY) — Cursor ans Ende (Querfund Alien Notes Audit run-4 B-V1)
    const s2=on&&s!==e?e:s;
    const put=()=>{ if(document.activeElement===f&&f.type===ty&&f.value===v) try{ f.setSelectionRange(s2,e,d); }catch(_){} };
    put(); setTimeout(put,0); }); }
  function togglePass(_,b){ if(b) setEye(b,b.getAttribute('aria-pressed')!=='true'); }
  function eyeWrap(inp){ const w=el('div','pw-wrap'), b=el('button','pw-eye'); b.type='button'; b.dataset.showpass=inp.id; b.setAttribute('aria-pressed','false'); b.title=tr('pw.toggle');
    if(inp.parentNode) inp.parentNode.insertBefore(w,inp); w.append(inp,b); return w; }
  function enhancePassFields(){ document.querySelectorAll('input[type=password]').forEach(i=>{ if(i.id&&!i.closest('.pw-wrap')) eyeWrap(i); }); }
  // Code mit ±1 Zeitfenster prüfen (Uhrenabweichung)
  async function totpValid(t, code){ const now=Date.now(); for(const d of [-1,0,1]){ if(await totpCode(t, now+d*t.period*1000)===code) return true; } return false; }
  // Beim Verlassen eines Gate-Bildschirms: dort Markiertes sofort aus der Auswahl (Audit run-7 #2); wurde das Fenster schon während
  // Argon2 versteckt, galt onHidden noch für „gesperrt“ — bei „sofort“ jetzt nachholen statt den Tresor offen zu lassen (Audit run-7, Härtung)
  function leaveGate(){ if(DESK&&clipOwnedAt) clearClip(); if(bgAway&&settings().bgLock===0){ lock(); toast(tr('toast.autolocked')); return true; } return false; }
  function enterApp(){ if(leaveGate()) return; screen('app'); tab('list'); renderAll(); resetIdle(); runPendingFile();
    if(bioRearmDek){ const d=bioRearmDek; bioRearmDek=null; bioArm(d, KDF, WRAP, true).then(ok=>{ if(ok) toast(tr('bio.rearmed')); if(VAULT) renderSettings(); }); } }   // if(VAULT): während der Neu-Einrichtung gesperrt → sonst TypeError   // nach Neustart: Slot mit frischem Zufall neu bewaffnen
  // keepClip (v1.11): nur die Sofort-Sperre beim Verstecken (bgLock=0) setzt es — Kopiertes bleibt dann bis zum laufenden Zeitgeber stehen
  // (der native Pfad löscht auch im Hintergrund), sonst wäre Kopieren in eine andere App mit „sofort“ unmöglich (Gerätetest 26.09.2026).
  // Ohne Zeitgeber („nie“) und bei jeder anderen Sperre wird wie bisher sofort geleert. Der Schlüssel selbst geht in jedem Fall sofort weg.
  // Stehen bleibt nur eine echte KOPIE (clipCopied) — eine bloße Markierung (Maus, Tab, Taste) startet die Frist auch, wird beim Sperren aber gelöscht
  // (Querfund Alien Notes v1.7 R2-N1). `===true`: lock steht im App-Export, ein Event als Argument wäre sonst truthy.
  function lock(keepClip){
    // Sperre bei gehaltener Maustaste (Strg+L, Zeitgeber, Minimieren bei „sofort“): die Markierung ist noch nicht gemeldet (das geschieht erst im mouseup) —
    // jetzt melden, damit clearClip sie mitlöscht (v1.23, Querfund Alien Notes v1.14 run-12 b2-2, in Pass gemessen; den älteren Stand nach einem Nachrollen merkt die Hülle dazu)
    if(DESK&&reportSel) reportSel();
    if(selReset) selReset();
    clearIdle(); stopTotp(); if(!(keepClip===true&&clipCopied&&clipOwnedAt&&clipTimer)) clearClip();
    DEK=null; KDF=null; WRAP=null; VAULT=null; editId=null; currentId=null; genValue=''; pendingImport=null; search=''; catFilter=null; selMode=false; selIds=new Set(); shownIds=[];
    pendingUnlock=null; pendingSecret=null; pendingOtpauth=''; pendingProton=null;
    bioGen++; bioRearmDek=null; bioArmed=false; bioNeedsRearm=false; bioMismatch=false;   // laufende Fingerabdruck-Vorgänge verfallen (Generation)
    clearRendered(); boot();
    /(?:)/.exec('');   // RegExp.input/lastMatch/leftContext leeren: hielten nach der Sperre den letzten Treffer, z. B. die Passphrase aus der Stärke-Prüfung (v1.22, Querfund Sachwert-Tresor v3.10.1 Q-1, Vorlage Notes 1.12)
  }
  // Nach dem Sperren darf nichts Entschlüsseltes im DOM oder in Formularfeldern bleiben
  function clearRendered(){
    ['entry-list','health','bio-alert-list','bio-alert','backup-hint','d-body','gen-out','gen-ent','f-meter','cp-meter','setup-meter','cat-chips','cat-menu','dlg-cat-menu','trash-list'].forEach(id=>{ const n=$(id); if(n) n.replaceChildren(); });
    ['d-title','d-meta','bk-msg','import-msg','csv-msg','proton-msg','about-line','totp-secret','trash-msg','trash-n'].forEach(id=>{ const n=$(id); if(n) n.textContent=''; });
    ['f-title','f-cat','f-user','f-email','f-pass','f-url','f-totp','f-notes','f-holder','f-number','f-expiry','f-cvv','f-pin','f-bholder','f-iban','f-bic','f-bank','f-bpin','search','import-pass','proton-pass','cp-cur','cp1','cp2','bio-pass','lock-pass','setup-pass1','setup-pass2','totp-code','totp-verify','vault-file','csv-file','proton-file','lock-pin','pin-new','pin-rep','pin-pass'].forEach(id=>{ const n=$(id); if(n) n.value=''; });
    $('f-fav').checked=false; $('f-nowarn').checked=false; { const bk=$('bio-keep'); if(bk) bk.checked=false; }   // „auch nach Neustart“ nie stehen lassen (ab Werk aus)
    clearExtraRows(); fgClose(); genReset(); setEntryType('login'); err('add-err'); err('cp-err'); err('lock-err'); err('setup-err'); err('totp-err'); err('totp-setup-err'); err('bio-err'); bioMsg(''); err('pin-err'); pinMsg('');
    maskInputs(''); dropQrFile(); closeMenus(); dialogClose(false); hideToast();   // offene Rückfrage verfällt (Aufrufer sieht false), Toast samt „Rückgängig“ weg (v1.9)
    clearQrCanvas();
    hide('detail-overlay'); hide('help-overlay'); hide('import-pass-box'); hide('proton-pass-box'); hide('totp-setup'); hide('sel-bar'); document.documentElement.classList.remove('selmode');
    doImportVault._busy=false; const ib=$('import-btn'); if(ib){ ib.disabled=false; }
    doImportProton._busy=false; const pb=$('proton-btn'); if(pb){ pb.disabled=false; }
    tab('list');   // sonst stünde nach dem Entsperren die (leere) Papierkorb-Ansicht offen
  }

  /* ---------- Auto-Lock: Idle + Hintergrund (unabhängig voneinander) ---------- */
  let idleTimer=null, lastActivity=0, hiddenAt=0;
  // Wegzeit (v1.25, run-14 W9 — NICHT rückbauen): hideSeq zählt jedes Verstecken (bioArm unterscheidet damit Unterbrechung von bewusstem Abbrechen),
  // hiddenTotal summiert die Date.now-Wegzeit, nativeTotal die uhrfeste der MainActivity ('aiaway', nur Android). awaySince(awayMark()) = Wegzeit seit der
  // Marke, das Maximum beider Messungen. AUTH_AWAY_MS: länger weg als die Hintergrund-Sperre, höchstens 60 s, während einer Ableitung → nach dem Entsperren
  // sofort sperren (Querfund Ausgaben-Tracker run-2 Q3, Passphrase, Fingerabdruck und Aegis-Wartestellung; Schwelle awayLimit, v1.25 R3).
  let hideSeq=0, hiddenTotal=0, nativeTotal=0, awaySeq=0; const AUTH_AWAY_MS=60000;
  function awayMark(){ return {h:hiddenTotal, n:nativeTotal, s:hideSeq, a:awaySeq}; }
  function awaySince(m){ const d=hiddenTotal-m.h+(bgAway&&hiddenAt?Math.max(0,Date.now()-hiddenAt):0); return Math.max(d, nativeTotal-m.n); }
  // Nach dem Auspacken (doUnlock, doBio; settings() ist dann die der eben geöffneten Datei): Hintergrund-Sperre „sofort“ (bgLock 0) → JEDE Abwesenheit seit der
  // Marke sperrt — ein Verstecken (hideSeq, auch Minimieren am Desktop), eine uhrfeste Meldung (awaySeq, auch 0 ms: aiaway kommt nur nach onStop) oder die App ist
  // gerade versteckt (v1.25 R2, run-14 r2bc-4). Vorher galt auch bei „sofort“ die 60-s-Schwelle: kam aiaway noch WÄHREND der Ableitung bzw. lief Verstecken +
  // Zurückkehren ohne aiaway (Browser, Desktop), öffnete der Tresor; onHidden sperrt während einer Ableitung nicht (DEK/pendingUnlock leer, die Einstellung der
  // Datei ist noch unbekannt) und bricht sie nicht ab. Sonst mehr als awayLimit = min(AUTH_AWAY_MS, Hintergrund-Sperre) (v1.25 R3, run-14 na-3): dieselbe Schwelle
  // wie die Aegis-Wartestellung und die offene Sitzung (onShown, aiaway). Bis R3 galten fest 60 s, bei der Werkseinstellung 30 s öffnete der Tresor nach 45 s Abwesenheit
  // während der Ableitung, obwohl die offene Sitzung dieselbe Wegzeit gesperrt hätte. Bei 5 min bleibt es bei 60 s (strenger als eingestellt, wie bisher).
  function awayTooLong(m){ if(settings().bgLock===0) return hideSeq!==m.s||awaySeq!==m.a||bgAway; return awaySince(m)>awayLimit(settings().bgLock); }
  const awayLimit=bg=>bg>0?Math.min(AUTH_AWAY_MS,bg*1000):AUTH_AWAY_MS;   // unbekannter Wert (kommt nach sanitizeVault nicht vor): 60 s, nie NaN (ein Vergleich mit NaN sperrte nie)
  const settings=()=>VAULT?VAULT.settings:(pendingUnlock?pendingUnlock.vault.settings:SETTINGS_DEFAULT);
  function clearIdle(){ if(idleTimer){ clearTimeout(idleTimer); idleTimer=null; } }
  function resetIdle(){ clearIdle(); if(!DEK&&!pendingUnlock) return; const mins=settings().autolock; if(!mins) return; idleTimer=setTimeout(()=>{ clearIdle(); lock(); toast(tr('toast.autolocked')); }, mins*60000); }
  function activity(){ if(!DEK&&!pendingUnlock) return; const n=Date.now(); if(n-lastActivity<5000) return; lastActivity=n; resetIdle(); }
  ['click','keydown','touchstart','scroll','mousemove'].forEach(ev=>document.addEventListener(ev, activity, {passive:true}));
  // Hintergrund/Vordergrund: im Browser/Android über visibilitychange, am Desktop meldet die Hülle Minimieren/Verstecken selbst
  // (backgroundThrottling:false schaltet dort die Page Visibility API ab — Audit run-6 #1). Riegel bgAway gegen doppelte Signale;
  // eigener Name, weil der Vordergrund-Zweig selbst const away deklariert.
  let bgAway=false;
  function onHidden(){
    if(bgAway) return; bgAway=true; hideSeq++;
    hiddenAt=Date.now(); if(DESK&&reportSel) reportSel(); clearGateInputs(); if(DESK&&!DEK&&clipOwnedAt&&!clipCopied) clearClip();   // gesperrt: Markierungen sofort weg; eine gesperrt kopierte Passphrase bleibt bis zur Frist (B-4)
    if((DEK||pendingUnlock)&&settings().bgLock===0){ lock(true); }   // immer: getippte Passphrasen (auch in den Einstellungen) nie stehen lassen; Kopiertes bleibt bis zum Zeitgeber
  }
  function onShown(){
    if(!bgAway) return; bgAway=false;
    const away=hiddenAt?Date.now()-hiddenAt:0; hiddenAt=0; hiddenTotal+=away<0?1e9:away;   // Uhr zurückgestellt = Wegzeit unbekannt = lang (awaySince)
    if(clipOwnedAt&&(clipDue||(clipDeadline&&Date.now()>=clipDeadline))) clearClip();   // Frist aus armClip(), nicht settings(): gesperrt kennt settings() die Einstellung nicht mehr (v1.11)
    dropQrFile();
    if(!DEK&&!pendingUnlock){ if(bioArmed&&bioAuto&&!$('screen-lock').classList.contains('hidden')) doBio(); return; }   // zurück auf dem Sperrbildschirm: Fingerabdruck anbieten
    // die Hürde-Wartestellung hält entschlüsselte Daten → gleiche Sperrregeln
    const s=settings();
    // away<0: Uhr im Hintergrund zurückgestellt — die Wegzeit ist unbekannt, also sperren statt den Zeitgeber neu zu starten (v1.25, run-14 13a, Querfund
    // Ausgaben-Tracker run-2 Q2; ein TEILWEISES Zurückstellen fängt erst die uhrfeste Meldung 'aiaway' unten)
    if(away<0||(s.bgLock>0&&away>s.bgLock*1000)||(s.autolock>0&&away>s.autolock*60000)){ lock(); toast(tr('toast.autolocked')); }
    else resetIdle();
  }
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) onHidden(); else onShown(); });
  // Uhrfeste Wegzeit (v1.25, run-14 W9, Querfund Ausgaben-Tracker run-3 #5 — NICHT rückbauen): Date.now hängt an der einstellbaren Systemuhr, ein
  // teilweises Zurückstellen bei schlafendem Gerät umging die Hintergrund-Sperre (13b). Die MainActivity (patch-hardening.mjs) misst die Zeit zwischen onStop und
  // onStart mit SystemClock.elapsedRealtime() (läuft im Tiefschlaf weiter, ohne Root nicht verstellbar) und meldet sie als Fensterereignis 'aiaway' {ms}.
  // Ergänzt die Date.now-Messung, ersetzt sie nicht: sperrt, wenn sie länger als Hintergrund- bzw. Leerlauf-Sperre ist, und zählt für laufende Ableitungen mit
  // (awaySince). Browser und Desktop-Hülle melden nichts — dort bleibt es bei Date.now. Die Reihenfolge zu visibilitychange ist nicht garantiert.
  window.addEventListener('aiaway',ev=>{ const ms=Number(ev&&ev.ms); if(!Number.isFinite(ms)||ms<0) return; nativeTotal+=ms; awaySeq++;
    if(!DEK&&!pendingUnlock) return; const s=settings();
    // Hintergrund-Sperre „sofort“ (bgLock 0): jede gemeldete Wegzeit sperrt (v1.25 R1, run-14 c-4) — die Meldung kommt nur nach onStop, also war die App wirklich im
    // Hintergrund. Vorher galt bgLock 0 hier wie „nie“: liefen hidden und visible beide während einer Ableitung und kam aiaway erst nach dem Entsperren, blieb der
    // Tresor offen. Sperrart wie onHidden (lock(true): eine echte Kopie bleibt bis zu ihrer Frist, Kopieren in eine andere App bleibt möglich); Toast wie die anderen
    // Wege hierher, denn die Meldung kommt bei onStart — der Nutzer sieht die App gerade wieder und soll wissen, warum sie gesperrt ist.
    if(s.bgLock===0){ lock(true); toast(tr('toast.autolocked')); return; }
    if((s.bgLock>0&&ms>s.bgLock*1000)||(s.autolock>0&&ms>s.autolock*60000)){ lock(); toast(tr('toast.autolocked')); } });
  // 'blur' = Fensterwechsel (Alt-Tab): KEINE Sperre (feuert auch bei Systemdialogen), nur Gate-Hygiene — getippte PIN/Passphrase nie stehen
  // lassen (Audit run-8 #9). „Hintergrund“ im Sinn der Einstellung bleibt minimiert/versteckt, das Handbuch sagt es so.
  // Gesperrt und Fensterwechsel: eine bloße Markierung (Passphrase per Strg+A/Tab) sofort aus der Auswahl, eine echte Kopie bleibt zum Einfügen im anderen
  // Fenster (Release-Audit v1.19 B-3, wie Sachwert-Tresor v3.7 B-3)
  // Entsperrt ebenso, wenn die letzte Meldung aus einem dieser Felder kam (Passphrase-Wechsel/PIN in den Einstellungen, Import-Passphrase): clearGateInputs
  // leert das Feld, die Markierung läge sonst bis zur Frist weiter in PRIMARY (Querfund Alien Notes v1.8 B-1). Eine Markierung in einem Eintragsfeld bleibt
  // per Mittelklick nutzbar (Einfügen im Browser), bis ihre Frist abläuft.
  // Vor clearGateInputs zuerst die offene Markierung melden (run-13 na-2, Lücke im b2-2-Fix): bei gehaltener Maustaste in einem Gate-Feld (Fensterwechsel,
  // Minimieren) leerte clearGateInputs das Feld, bevor etwas gemeldet war — die Passphrase-Markierung blieb nach Frist und Entsperren in PRIMARY. onHidden ebenso.
  if(DESK&&typeof DESK.onBackground==='function') DESK.onBackground(h=>{ if(h==='blur'){ if(reportSel) reportSel(); const g=clipGateSel; clearGateInputs(); if((!DEK||g)&&clipOwnedAt&&!clipCopied) clearClip(); } else if(h) onHidden(); else onShown(); });

  /* ---------- Zwischenablage (synchron im Klick-Handler aufrufen!) ---------- */
  // fbCopy (v1.22, wie Alien Notes 1.13): solange fallbackCopy läuft, löst ihr execCommand('copy') synchron ein eigenes copy-Ereignis aus — der copy-Listener lässt es durch
  let fbCopy=false;
  function fallbackCopy(text){ let ta=null; try{ ta=document.createElement('textarea'); ta.value=text; ta.setAttribute('readonly',''); ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select(); fbCopy=true; return document.execCommand('copy'); }catch(_){ return false; } finally{ fbCopy=false; if(ta){ ta.value=''; ta.remove(); } } }
  let clipDue=false, clipTries=0, clipDeadline=0;   // Löschen war fällig, konnte aber (Hintergrund/kein Fokus) noch nicht ausgeführt werden; clipDeadline = Wanduhr-Frist der Kopie (0 = keine)
  const CLIP_MAX_TRIES=600;          // ~10 min Wiederholung im Vordergrund, dann aufgeben (Android leert spätestens nach 1 h selbst)
  // Gesperrt (auch in der Aegis-Wartestellung, wo settings() schon die eigene Einstellung kennt) gilt immer die Vorgabe — sonst lag bei clipClear 0 eine
  // gesperrt gemachte Kopie ohne Frist, cancelTotp löscht nicht (Querfund Alien Notes v1.8 B-2). Entsperrt die eigene Einstellung.
  const clipSecs=()=>(DEK?settings():SETTINGS_DEFAULT).clipClear;
  function armClip(){ if(clipTimer){ clearTimeout(clipTimer); clipTimer=null; } clipOwnedAt=Date.now(); clipDue=false; clipTries=0; const s=clipSecs(); clipDeadline=s>0?clipOwnedAt+s*1000:0; if(s>0) clipTimer=setTimeout(clearClip, s*1000); }
  // Besitz erst aufgeben, wenn der Write bestätigt ist. Chromium lehnt writeText ohne Fokus ab (Document is not focused),
  // Android blockt Hintergrund-Writes → dann nur vormerken und beim Zurückkehren / nächsten Tick erneut versuchen.
  function clearClip(){
    if(clipTimer){ clearTimeout(clipTimer); clipTimer=null; }
    if(!clipOwnedAt) return; clipDue=true;
    const bg=document.hidden||(typeof document.hasFocus==='function'&&!document.hasFocus());
    if(bg&&!SC){ clipTimer=setTimeout(clearClip,1000); return; }     // Web-API braucht Fokus → vertagen; nativ (Android) darf ohne Fokus schreiben
    if(!bg&&++clipTries>CLIP_MAX_TRIES){ clipOwnedAt=0; clipCopied=false; clipDue=false; clipDeadline=0; return; }   // Versuche nur im Vordergrund zählen (Audit run-1 #2)
    // clipGateSel NICHT hier zurücksetzen: lief ein Löschen, während eine neue Gate-Markierung gemeldet wurde, nähme dessen ok() ihr das Flag — wie B-1
    // für die Frist (Querfund Alien Notes v1.8 R2-A1). Gelesen wird es nur mit clipOwnedAt; report setzt es je Meldung frisch, copyText auf false.
    const ok=()=>{ clipOwnedAt=0; clipCopied=false; clipDue=false; clipTries=0; clipDeadline=0; };
    // Desktop: nie fallbackCopy — dessen execCommand('copy') liefe durch den eigenen copy-Listener und kopierte ' ' über die Brücke (Toast, neue Frist);
    // die Hülle fasst ohnehin selbst nach (Release-Audit v1.19 R2-A1). Nur neu planen.
    const retry=()=>{ if(!DESK&&!bg&&fallbackCopy(' ')) ok(); else clipTimer=setTimeout(clearClip,1000); };
    let p=null; try{ p=SC?SC.clear():(navigator.clipboard&&navigator.clipboard.writeText(' ')); }catch(_){ p=null; }
    if(p&&p.then) p.then(ok,retry); else retry();
  }
  function copyText(text, whatKey){
    if(!text) return toast(tr('copy.empty'));
    const what=tr(whatKey), s=clipSecs(), was=!!DEK;
    // Sofort löschen nur, wenn WÄHREND des Schreibens gesperrt wurde. Gesperrt kopieren (Strg+C einer neuen Passphrase auf dem Einrichtungsbildschirm,
    // nur am Desktop möglich) behält die Kopie mit Frist und Toast — vorher ging sie still verloren (Release-Audit v1.19 B-4, wie Sachwert-Tresor v3.7 B-1)
    const done=()=>{ if(was&&!DEK){ clipOwnedAt=Date.now(); clearClip(); return; } armClip(); clipCopied=true; clipGateSel=false; toast(s>0?tr('copy.done',{what,s}):tr('copy.doneNoClear',{what})); };
    const web=()=>{ let p=null; try{ p=navigator.clipboard&&navigator.clipboard.writeText(text); }catch(_){ p=null; }
      if(p&&p.then) p.then(done).catch(()=>{ fallbackCopy(text)?done():toast(tr('copy.manual')); });
      else fallbackCopy(text)?done():toast(tr('copy.manual')); };
    // Nativ (Android): als „sensibel“ markiert → keine System-Vorschau des Inhalts (API 33+); Fallback Web-API
    // Desktop: kein Rückfall auf die Web-API — die schriebe ohne KDE-Hinweis, Klipper hielte das Geheimnis im Verlauf
    if(SC){ let p=null; try{ p=SC.write({text}); }catch(_){ p=null; } if(p&&p.then){ p.then(done).catch(DESK?()=>toast(tr('copy.manual')):web); return; } }
    if(DESK) return toast(tr('copy.manual'));
    web();
  }

  /* ---------- tabs ---------- */
  const TAB_ACTIVE={trash:'list'};   // Ansichten ohne eigenen Tab-Knopf: welcher Knopf markiert bleibt
  function tab(name){
    if(DESK&&name!=='list'&&currentId) closeDetail();   // Desktop: Detail steckt in der Listen-Ansicht, nicht offen stehen lassen
    if(name!=='add'&&editId){ editId=null; resetForm(); }   // sonst überschreibt „Neu“ später still den zuletzt bearbeiteten Eintrag
    if(name!=='list') selCancel();                            // Mehrfachauswahl lebt nur in der Liste (v1.9)
    const mark=TAB_ACTIVE[name]||name;
    document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===mark));
    document.querySelectorAll('.tabview').forEach(v=>v.classList.toggle('hidden',v.id!=='tab-'+name));
    if(name==='gen'&&!genValue) genNew();
    if(name==='trash') renderTrash();
    if(name==='list') renderList();
    if(name==='settings') renderSettings();
    if(name==='backup') renderBackupMsg();
  }

  /* ---------- Einträge: Liste, Gesundheit ---------- */
  function health(){
    // Kein Alters-Flag mehr (v1.3): ein starkes Zufallspasswort wird durch Alter nicht schwächer, Zwangsrotation ist Anti-Muster (NIST 800-63B, BSI 2020)
    // „vorhersagbar“ (v1.6) ist unabhängig von „kurz“: nowarn schaltet nur „kurz“ ab; ein kurzes Passwort ohne nowarn trägt nur „kurz“
    const r=new Set(), w=new Set(), v=new Set(), byPass=new Map();
    for(const e of live()){ if(e.type!=='login'||!e.pass) continue; if(!byPass.has(e.pass)) byPass.set(e.pass,[]); byPass.get(e.pass).push(e.id);
      if(e.pass.length<12&&!e.nowarn) w.add(e.id); else if(predictable(e)) v.add(e.id); }
    for(const ids of byPass.values()) if(ids.length>1) ids.forEach(id=>r.add(id));
    return {r,w,v};
  }
  // Cache je Eintragsobjekt (health() läuft bei jedem Tastendruck in der Suche); stirbt mit dem Objekt, hält kein zusätzliches Geheimnis
  const _weakCache=new WeakMap();
  // nowarn + unter 12 Zeichen: „nur Ziffern“/„Jahreszahl“ sind dann Vorgabe des Dienstes (PIN), abschaltbar wie „kurz“ (Review v1.6)
  function predictable(e){ const c=_weakCache.get(e); if(c&&c.p===e.pass&&c.n===e.nowarn) return c.weak; const r=passCheck(e.pass);
    const weak=r.weak&&!(e.nowarn&&e.pass.length<12&&r.why.every(k=>k==='digits'||k==='year')); _weakCache.set(e,{p:e.pass,n:e.nowarn,weak}); return weak; }
  const whyText=why=>why.map(k=>tr('why.'+k)).join(', ');
  const cats=()=>[...new Set(live().map(e=>e.cat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:'base'}));
  const maskNumber=n=>{ const d=(n||'').replace(/\s/g,''); return d?'•••• '+d.slice(-4):''; };
  /* ---------- Eigene Auswahl-/Vorschlagsfelder (v1.5) ----------
     Das native <select> bleibt als Wertspeicher im DOM (nur unsichtbar) — so gelten alle bestehenden Leseseiten
     weiter: $('fg-sep').value, genSync() über [data-gen], die data-change-Delegation, der Listener auf setup-kdf.
     Grund für den Umbau: die aufgeklappte System-Liste ist grau und nicht gestaltbar (option{background} ist alles,
     was CSS erreicht). Kategorienamen sind Nutzerdaten → ausschließlich textContent, nie innerHTML. */
  function closeMenus(){ document.querySelectorAll('.combo-menu').forEach(m=>{ m.classList.add('hidden'); m.replaceChildren(); }); }
  function comboOpt(label, action, arg, on, selId){ const b=el('button','combo-opt'+(on?' on':''),label); b.dataset.action=action; b.dataset.arg=arg; if(selId) b.dataset.sel=selId; return b; }
  // --- Auswahlfeld mit fester Optionsliste (sechs Stück) ---
  function syncCombo(id){ const sel=$(id), lab=$('cb-'+id); if(!sel||!lab) return; const o=sel.options[sel.selectedIndex]; lab.textContent=o?o.textContent:''; }
  function syncCombos(){ document.querySelectorAll('.combo-native').forEach(sel=>syncCombo(sel.id)); }
  function toggleCombo(id){ const menu=$('cm-'+id), sel=$(id); if(!menu||!sel) return;
    const wasOpen=!menu.classList.contains('hidden'); closeMenus(); if(wasOpen) return;
    for(const o of sel.options) menu.appendChild(comboOpt(o.textContent,'chooseOpt',o.value,o.value===sel.value,id));
    menu.classList.remove('hidden'); }
  function chooseOpt(value, elx){ const sel=$(elx&&elx.dataset.sel); closeMenus();
    // Guard (Review-Fund Tresor v2.10, hier v1.9): nur echte Optionen eines Wertspeichers; gleicher Wert → kein change (sonst unnötiges Speichern + Toast).
    // Ein fremder Wert setzte sonst selectedIndex -1 — die Auto-Sperre wäre still aus.
    if(!sel||!sel.classList.contains('combo-native')||!Array.from(sel.options).some(o=>o.value===value)||sel.value===value) return;
    sel.value=value; syncCombo(sel.id);
    sel.dispatchEvent(new Event('change',{bubbles:true})); }   // die bestehende change-Delegation übernimmt von hier
  // --- Kategorie: freies Textfeld mit Vorschlägen — zwei feste Ziele (v1.20): Formular #f-cat/#cat-menu und das Eingabefeld des Dialogs
  //     #dlg-input/#dlg-cat-menu (Mehrfachauswahl „Kategorie…“, nur solange ask() mit input.cats offen ist). Feste Zuordnung statt Nachschlagen
  //     in einem Objekt (kein __proto__-Weg, Muster chooseOpt-Guard); jedes andere Ziel fällt aufs Formular zurück. ---
  function catTarget(id){ if(id==='dlg-input') return dlgInput&&dlgInput.cats?{id,inp:$('dlg-input'),menu:$('dlg-cat-menu')}:null;
    return {id:'f-cat',inp:$('f-cat'),menu:$('cat-menu')}; }
  function renderCatMenu(all,id){ const t=catTarget(id); if(!t||!t.menu||!t.inp) return false; const menu=t.menu, inp=t.inp;
    menu.replaceChildren(); const q=all?'':(inp.value||'').trim().toLowerCase();
    const items=cats().filter(c=>!q||c.toLowerCase().includes(q));
    if(!items.length){ menu.classList.add('hidden'); return false; }
    for(const c of items) menu.appendChild(comboOpt(c,'pickCat',c,c===inp.value.trim(),t.id));
    menu.classList.remove('hidden'); return true; }
  function openCatMenu(id){ closeMenus(); renderCatMenu(false,id); }
  function toggleCatMenu(id){ const t=catTarget(id), wasOpen=!!(t&&t.menu&&!t.menu.classList.contains('hidden'));
    closeMenus(); if(wasOpen) return;
    renderCatMenu(true,id); }   // der Pfeil zeigt ALLE Kategorien, ohne das Getippte zu verwerfen
  function catInput(_v,elx){ renderCatMenu(false,elx&&elx.id); }
  // Im Dialog danach Fokus auf OK: Enter übernimmt, und am Handy klappt die Tastatur nicht wieder über die Knöpfe
  function pickCat(v,elx){ const t=catTarget(elx&&elx.dataset.sel); if(t&&t.inp) t.inp.value=v; closeMenus(); if(t&&t.id==='dlg-input') $('dlg-ok').focus(); }
  function renderChips(all){
    const box=$('cat-chips'); box.replaceChildren(); const cs=cats(); if(!cs.length){ catFilter=null; return; }
    const hasNone=all.some(e=>!e.cat);
    if(catFilter!==null&&(catFilter===''?!hasNone:!cs.includes(catFilter))) catFilter=null;   // Filter auf verschwundene Kategorie zurücksetzen
    const mk=(label,val)=>{ const b=el('button','chip'+((catFilter===val)?' on':''),label); if(val===null) b.dataset.action='clearCatFilter'; else { b.dataset.action='setCatFilter'; b.dataset.arg=val; } box.appendChild(b); };
    mk(tr('chip.all'),null); for(const c of cs) mk(c,c); if(hasNone) mk(tr('chip.none'),'');
  }
  function setCatFilter(v){ catFilter=typeof v==='string'?v:null; renderList(); }
  function clearCatFilter(){ catFilter=null; renderList(); }
  function renderList(){
    if(!VAULT) return;
    search=($('search').value||'').trim().toLowerCase();
    const list=$('entry-list'); list.replaceChildren();
    const all=live().sort((a,b)=>(b.fav-a.fav)||a.title.localeCompare(b.title,undefined,{sensitivity:'base'}));
    renderChips(all); renderTrashBtn();
    let items=catFilter===null?all:all.filter(e=>e.cat===catFilter);
    if(search) items=items.filter(e=>(e.title+'\n'+e.user+'\n'+(e.email||'')+'\n'+e.url+'\n'+e.cat+'\n'+(e.extra||[]).map(x=>x.name).join('\n')).toLowerCase().includes(search));   // Zusatzfeld-Namen ja, Werte nie
    const h=health(); const hEl=$('health'); const bad=h.r.size+h.w.size+h.v.size;
    hEl.textContent=all.length?(bad?tr('health.bad',{r:h.r.size,w:h.w.size,v:h.v.size}):tr('health.ok')):''; hEl.classList.toggle('bad',bad>0); hEl.classList.toggle('sym-warn',!!all.length&&bad>0); hEl.classList.toggle('sym-ok',!!all.length&&!bad);
    renderBioAlert(); renderBackupHint();
    // shownIds VOR dem Leer-Zweig setzen: sonst nähme „Alle“ bei leerer Trefferliste die zuvor gezeigten, jetzt unsichtbaren Zeilen (Querfund Alien Notes Audit run-2 #4)
    shownIds=items.map(e=>e.id); if(selMode){ for(const id of [...selIds]) if(!byId(id)) selIds.delete(id); }   // verschwundene (gelöschte) Einträge fallen aus der Auswahl
    if(!items.length){ list.appendChild(el('div','empty',all.length?tr('list.noMatch'):tr('list.empty'))); renderSelBar(); return; }
    for(const e of items){
      const row=el('div',e.id===currentId?'entry sel':'entry'); row.dataset.action=selMode?'toggleSel':'openDetail'; row.dataset.arg=e.id;
      if(selMode){ const cb=el('label','chk selbox'); const i=el('input'); i.type='checkbox'; i.checked=selIds.has(e.id); i.tabIndex=-1; cb.appendChild(i); row.appendChild(cb); if(selIds.has(e.id)) row.classList.add('picked'); }
      row.appendChild(el('div','av',(e.title.trim()[0]||'?').toUpperCase()));
      const main=el('div','main'); main.appendChild(el('div','t',e.title));
      const sub=e.type==='card'?[e.card&&e.card.holder,e.card&&maskNumber(e.card.number)].filter(Boolean).join(' · '):e.type==='bank'?[e.bank&&e.bank.bank,e.bank&&maskNumber(e.bank.iban)].filter(Boolean).join(' · '):e.type==='note'?'':(e.user||e.email||e.url||'');
      main.appendChild(el('div','u',sub)); row.appendChild(main);
      const badges=el('div','badges');
      if(e.fav){ const fv=el('span','pill fav sym-star'); fv.setAttribute('role','img'); fv.setAttribute('aria-label',tr('pill.fav')); fv.title=tr('pill.fav'); badges.appendChild(fv); }   // Stern als Maske, Wort für Screenreader/Tooltip (v1.25 fix-sym)
      if(e.type!=='login') badges.appendChild(el('span','pill type',tr('pill.'+e.type)));
      if(e.cat&&catFilter===null) badges.appendChild(el('span','pill cat',e.cat));
      if(e.totp) badges.appendChild(el('span','pill totp','TOTP'));
      if(h.r.has(e.id)) badges.appendChild(el('span','pill bad',tr('badge.reused')));
      if(h.w.has(e.id)) badges.appendChild(el('span','pill bad',tr('badge.weak')));
      if(h.v.has(e.id)) badges.appendChild(el('span','pill bad',tr('badge.predictable')));
      row.appendChild(badges); list.appendChild(row);
    }
    // Dezente Summe am Listenende: nur lebende Einträge (Papierkorb zählt nicht), bei Filter/Suche „n von t“
    list.appendChild(el('div','list-count',items.length===all.length?(all.length===1?tr('list.count1'):tr('list.count',{n:all.length})):tr('list.countOf',{n:items.length,t:all.length})));
    renderSelBar();
  }
  /* ---------- Mehrfachauswahl (v1.9, Kit-Baustein aus Alien Notes v1.1): Knopf ☑ → Kästchen je Zeile, Leiste unten mit Papierkorb / Kategorie… / Favorit ----------
     Auswahl nur im RAM (selIds). Massenänderungen laufen über bulkEdit (rein, Sentinel) → persist → Auswahlmodus endet; Papierkorb bekommt EIN „Rückgängig“ für alle.
     Escape, Tab-Wechsel (tab()) und Sperren (lock/clearRendered) beenden die Auswahl. Das Detail wird beim Start geschlossen (Zeilen öffnen im Modus nichts). */
  function selStart(){ if(!VAULT||selMode) return; closeDetail(); selMode=true; selIds=new Set(); document.documentElement.classList.add('selmode'); tab('list'); }
  function selCancel(){ if(!selMode) return; selMode=false; selIds=new Set(); document.documentElement.classList.remove('selmode'); hide('sel-bar'); if(VAULT) renderList(); }
  function toggleSel(id){ if(!selMode||!byId(id)) return; if(selIds.has(id)) selIds.delete(id); else selIds.add(id); renderList(); }
  function selAll(){ if(!selMode) return; shownIds.forEach(id=>selIds.add(id)); renderList(); }   // nur die gezeigten Zeilen — Suche und Chips wirken weiter
  function selNone(){ if(!selMode) return; selIds=new Set(); renderList(); }
  function renderSelBar(){ const bar=$('sel-bar'); if(!bar) return; if(!selMode){ bar.classList.add('hidden'); return; } bar.classList.remove('hidden');
    const n=selIds.size, picked=[...selIds].map(byId).filter(Boolean); $('sel-count').textContent=tr(n===1?'sel.count1':'sel.count',{n});
    ['sel-trash','sel-cat','sel-fav'].forEach(id=>{ $(id).disabled=n===0; }); const allFav=n>0&&picked.every(e=>e.fav); $('sel-fav').textContent=tr(allFav?'sel.unfav':'sel.fav'); starBtn($('sel-fav'),!allFav); $('sel-fav').dataset.arg=allFav?'0':'1'; selBarH();
    if(!selBarH.ro&&typeof ResizeObserver==='function'){ selBarH.ro=new ResizeObserver(()=>selBarH()); selBarH.ro.observe(bar); } }
  // Toast-Abstand und Platz unter der Liste aus der GEMESSENEN Höhe der Auswahl-Leiste (v1.25 R2, run-14 r2bc-5 — NICHT auf feste Pixel zurück): CSS-Variable
  // --selbar-h an <html> (CSSOM aus JS, kein Inline-Markup; CSP unberührt), gesetzt bei jedem renderSelBar, bei jeder Größenänderung der Leiste (ResizeObserver:
  // Sprache, Schriftgröße, Drehen, Knopftext) und vor jedem Toast in der Auswahl. Fest 122 px lag mit „Favorit entfernen“ bei 320 px bzw. 360 px mit größerer Schrift
  // auf der vierzeiligen Leiste (147–159 px), ein Tipp dort wurde seit F-7 verschluckt. Ohne Messung gilt der Ersatzwert 113 px (dreizeilig) aus index.html.
  function selBarH(){ const bar=$('sel-bar'); if(!bar||bar.classList.contains('hidden')) return; const hh=Math.ceil(bar.getBoundingClientRect().height); if(hh>0) document.documentElement.style.setProperty('--selbar-h',hh+'px'); }
  // Favorit-Knöpfe: gefüllter Stern = „Favorit“ setzen, Umriss = „Favorit entfernen“ (Masken .sym-star/.sym-star-o statt ★/☆, v1.25 fix-sym; Handlungswort statt
  // „Kein Favorit“/„Favorit weg“, das sich wie ein Zustand las — v1.25 R1, run-14 c-9)
  function starBtn(b,filled){ b.classList.toggle('sym-star',filled); b.classList.toggle('sym-star-o',!filled); }
  function selSnapshot(){ return {ids:new Set(selIds), snap:VAULT.entries.slice()}; }
  // Höchstens MAX_TRASH auf einmal: alle Gewählten bekommen denselben deleted-Stempel, wipeTrash (stabil sortiert) vernichtete bei n > 200 sonst n−200 der
  // GEWÄHLTEN sofort — die Rückfrage spräche von „den ältesten darin“, der Toast meldete n, Rückgängig holte nur 200 (Querfund Alien Notes Audit run-2 #3).
  async function selDelete(){ if(!VAULT||!selMode||!selIds.size) return; const n=selIds.size; if(n>MAX_TRASH) return toast(tr('toast.selTooMany',{m:MAX_TRASH}));
    const over=Math.max(0, trash().length+n-MAX_TRASH);
    const yes=await ask(tr(over?'confirm.selDeleteFull':'confirm.selDelete',{n,d:TRASH_DAYS,m:MAX_TRASH,o:over}),{ok:'dlg.toTrash',danger:true}); if(!yes||!VAULT||!selMode) return;
    const {ids,snap}=selSnapshot(); const r=bulkEdit(VAULT.entries, ids, {deleted:true}, nowIso()); if(!r.n) return; VAULT.entries=r.entries; selCancel();
    persist().then(()=>{ if(!VAULT) return; renderList(); toast(tr('toast.selTrashed',{n:r.n}),{action:{label:tr('toast.undo'),fn:()=>undoBulk(ids)},ms:UNDO_MS}); }).catch(e=>{ rollback(snap,r.entries)(e); if(VAULT&&!(e&&e.locked)){ renderList(); toast(tr('err.saveFailed'),{warn:true}); } }); }
  // Rückgängig für alle — mit Deckel: nur so viele zurück, wie unter MAX_ENTRIES Platz ist (sonst wiese sanitizeEntries den Tresor beim nächsten Entsperren ab); der Rest bleibt im Papierkorb.
  function undoBulk(ids){ if(!VAULT) return; const room=MAX_ENTRIES-liveCount(VAULT.entries); if(room<=0) return toast(tr('err.tooMany'));
    const want=[...ids].filter(id=>trashById(id)), pick=want.slice(0,room);
    const snap=VAULT.entries.slice(); const r=bulkEdit(VAULT.entries, pick, {deleted:null}, nowIso()); if(!r.n) return toast(tr('toast.undoGone')); VAULT.entries=r.entries;
    persist().then(()=>{ if(!VAULT) return; renderTrash(); renderList(); toast(want.length>r.n?tr('toast.selRestoredPart',{n:r.n,t:want.length}):tr('toast.selRestored',{n:r.n})); }).catch(rollback(snap,r.entries)); }
  async function selCat(){ if(!VAULT||!selMode||!selIds.size) return; const n=selIds.size, picked=[...selIds].map(byId).filter(Boolean); const common=picked.length&&picked.every(e=>e.cat===picked[0].cat)?picked[0].cat:'';
    const v=await ask(tr('confirm.selCat',{n}),{ok:'dlg.ok',input:{value:common,placeholder:tr('dlg.catPh'),max:CAPS.cat,cats:true}}); if(v===null||!VAULT||!selMode) return; const to=line(v,CAPS.cat);
    const {ids,snap}=selSnapshot(); const r=bulkEdit(VAULT.entries, ids, {cat:to}, nowIso()); if(!r.n) return; VAULT.entries=r.entries; selCancel();
    persist().then(()=>{ if(!VAULT) return; renderList(); toast(to?tr(r.n===1?'toast.catSet1':'toast.catSet',{n:r.n,c:to}):tr(r.n===1?'toast.catCleared1':'toast.catCleared',{n:r.n})); }).catch(e=>{ rollback(snap,r.entries)(e); if(VAULT&&!(e&&e.locked)){ renderList(); toast(tr('err.saveFailed'),{warn:true}); } }); }
  function selFav(on){ if(!VAULT||!selMode||!selIds.size) return; const fav=on!=='0'; const {ids,snap}=selSnapshot(); const r=bulkEdit(VAULT.entries, ids, {fav}, nowIso()); if(!r.n) return; VAULT.entries=r.entries; selCancel();
    persist().then(()=>{ if(!VAULT) return; renderList(); toast(tr(fav?'toast.selFav':'toast.selUnfav',{n:r.n})); }).catch(e=>{ rollback(snap,r.entries)(e); if(VAULT&&!(e&&e.locked)){ renderList(); toast(tr('err.saveFailed'),{warn:true}); } }); }
  function renderBackupHint(){
    const box=$('backup-hint'); box.replaceChildren(); if(!VAULT||!live().length) return;
    const lb=VAULT.meta.lastBackup; let msg='';
    if(!lb) msg=tr('bk.none');
    else { const days=Math.floor((Date.now()-ts(lb))/86400000); const n=VAULT.entries.filter(e=>ts(e.updated)>ts(lb)).length; if(n>0&&days>=7) msg=tr('bk.stale',{d:days,n}); }
    if(msg){ const w=el('div','warn sym-warn',msg); w.style.marginBottom='12px'; box.appendChild(w); }
  }

  /* ---------- Formular: neu / bearbeiten / speichern ---------- */
  function setEntryType(t){ formType=entryType(t); closeMenus(); if(formType!=='login') fgClose(); ENTRY_TYPES.forEach(x=>$('ft-'+x).classList.toggle('on',x===formType)); $('grp-login').classList.toggle('hidden',formType!=='login'); $('grp-card').classList.toggle('hidden',formType!=='card'); $('grp-bank').classList.toggle('hidden',formType!=='bank'); }
  // Typwechsel per Segment: beim Bearbeiten gehen die Felder des alten Typs verloren → benennen und rückfragen (Audit run-2 #2)
  async function changeEntryType(t){ t=entryType(t); if(t===formType) return;
    const from=formType, lost=(formType==='login'?['f-user','f-email','f-pass','f-url','f-totp']:formType==='card'?['f-holder','f-number','f-expiry','f-cvv','f-pin']:formType==='bank'?['f-bholder','f-iban','f-bic','f-bank','f-bpin']:[]).filter(id=>$(id).value);
    if(lost.length&&!(await ask(tr('confirm.typeChange',{f:lost.map(id=>tr('lostf.'+id)).join(', ')}),{ok:'dlg.convert',danger:true}))) return;
    if(!VAULT||formType!==from) return;   // während der Rückfrage gesperrt oder Formular zurückgesetzt
    setEntryType(t); }
  function resetForm(){ ['f-title','f-cat','f-user','f-email','f-pass','f-url','f-totp','f-notes','f-holder','f-number','f-expiry','f-cvv','f-pin','f-bholder','f-iban','f-bic','f-bank','f-bpin'].forEach(id=>$(id).value=''); $('f-fav').checked=false; $('f-nowarn').checked=false; $('f-meter').textContent=''; clearExtraRows(); fgClose(); closeMenus(); err('add-err'); setEntryType('login'); maskInputs('#tab-add'); }
  function newEntry(){ editId=null; resetForm(); if(catFilter) $('f-cat').value=catFilter; $('add-title').textContent=tr('add.titleNew'); tab('add'); setTimeout(()=>$('f-title').focus(),80); }
  function editCurrent(){ const e=byId(currentId); if(!e) return toast(tr('toast.noEntry')); closeDetail(); editId=e.id; resetForm(); setEntryType(e.type);
    $('f-title').value=e.title; $('f-cat').value=e.cat; $('f-user').value=e.user; $('f-email').value=e.email||''; $('f-pass').value=e.pass; $('f-url').value=e.url; $('f-notes').value=e.notes; $('f-fav').checked=e.fav; $('f-nowarn').checked=e.nowarn;
    $('f-totp').value=e.totp?((e.totp.algorithm!=='SHA1'||e.totp.digits!==6||e.totp.period!==30||e.totp.issuer||e.totp.label)?otpauthUri(e.totp):e.totp.secret):'';
    const c=e.card||{}; $('f-holder').value=c.holder||''; $('f-number').value=c.number||''; $('f-expiry').value=c.expiry||''; $('f-cvv').value=c.cvv||''; $('f-pin').value=c.pin||'';
    const k=e.bank||{}; $('f-bholder').value=k.holder||''; $('f-iban').value=k.iban||''; $('f-bic').value=k.bic||''; $('f-bank').value=k.bank||''; $('f-bpin').value=k.pin||'';
    (e.extra||[]).forEach(x=>pushExtraRow(x.name,x.value));
    $('add-title').textContent=tr('add.titleEdit'); meterForm(); tab('add'); }
  function cancelEdit(){ editId=null; resetForm(); tab('list'); }
  function saveEntry(){
    if(!VAULT||saveEntry._busy) return; err('add-err');
    const title=$('f-title').value.trim(); if(!title) return err('add-err',tr('err.titleReq'));
    const totpIn=formType==='login'?$('f-totp').value.trim():''; const totp=totpIn?normalizeTotp(totpIn):null; if(totpIn&&!totp) return err('add-err',tr('err.totpBad'));
    const xr=readExtraRows(); const half=xr.find(x=>!!line(x.name,CAPS.xname)!==!!x.value); if(half) return err('add-err',tr('err.extraHalf',{n:half.i+1}));   // halbe Zeile → nie still verwerfen
    const now=nowIso();
    const draft={id:editId||cryptoId(), type:formType, extra:xr.filter(x=>x.name&&x.value), cat:$('f-cat').value, title, user:$('f-user').value, email:$('f-email').value, pass:$('f-pass').value, url:$('f-url').value.trim(), notes:$('f-notes').value, totp,
      card:{holder:$('f-holder').value, number:$('f-number').value, expiry:$('f-expiry').value, cvv:$('f-cvv').value, pin:$('f-pin').value},
      bank:{holder:$('f-bholder').value, iban:$('f-iban').value, bic:$('f-bic').value, bank:$('f-bank').value, pin:$('f-bpin').value}, nowarn:$('f-nowarn').checked,
      fav:$('f-fav').checked, created:now, updated:now, deleted:null};
    const idx=editId?VAULT.entries.findIndex(e=>e.id===editId):-1; const before=idx>=0?VAULT.entries[idx]:null;
    if(before) draft.created=before.created;
    const entry=sanitizeEntry(draft); if(!entry) return err('add-err',tr('err.titleReq'));
    if(idx<0&&liveCount(VAULT.entries)>=MAX_ENTRIES) return err('add-err',tr('err.tooMany'));
    const snapshot=VAULT.entries.slice();
    if(idx>=0) VAULT.entries[idx]=entry; else VAULT.entries.push(entry);
    saveEntry._busy=true; $('add-btn').disabled=true;
    persist().then(()=>{ toast(tr('toast.saved')); editId=null; resetForm(); tab('list'); })
      .catch(rollback(snapshot))
      .finally(()=>{ saveEntry._busy=false; $('add-btn').disabled=false; });
  }
  function meterForm(){ renderMeter('f-pass','f-meter'); }
  // Zusatzfelder im Formular (v1.4): dynamische Zeilen Bezeichnung + geheimer Wert; jeder Wert hat sein eigenes Auge (startet maskiert,
  // maskInputs/Delegation greifen unverändert). Typwechsel lässt sie stehen (typunabhängig).
  let extraSeq=0;
  function extraRows(){ return Array.from($('f-extra').querySelectorAll('.xrow')); }
  function syncExtraRows(){ $('f-xadd').disabled=extraRows().length>=EXTRA_MAX; }
  function pushExtraRow(name, value){ if(extraRows().length>=EXTRA_MAX) return null; const k=++extraSeq, row=el('div','xrow'); row.id='f-x-'+k; row.dataset.n='f-xn-'+k; row.dataset.v='f-xv-'+k;
    const mk=(id,type,cap,ph)=>{ const i=el('input'); i.id=id; i.type=type; i.maxLength=cap; i.placeholder=ph; i.autocomplete='off'; i.setAttribute('autocapitalize','none'); i.spellcheck=false; return i; };
    const ni=mk(row.dataset.n,'text',CAPS.xname,tr('f.extraName')); ni.value=name||''; const vi=mk(row.dataset.v,'password',CAPS.xvalue,tr('f.extraVal')); vi.value=value||'';
    const del=el('button','btn sm ghost xdel sym-x'); del.type='button'; del.dataset.action='removeExtraRow'; del.dataset.arg=String(k); del.title=tr('f.extraDel'); del.setAttribute('aria-label',tr('f.extraDel'));
    row.append(ni,eyeWrap(vi),del); $('f-extra').appendChild(row); syncExtraRows(); return row; }
  function addExtraRow(){ const row=pushExtraRow('',''); if(!row) return toast(tr('err.extraMax',{n:EXTRA_MAX})); $(row.dataset.n).focus(); }
  function removeExtraRow(k){ const r=$('f-x-'+k); if(!r) return; r.remove(); syncExtraRows(); }
  function clearExtraRows(){ $('f-extra').replaceChildren(); syncExtraRows(); }
  function readExtraRows(){ return extraRows().map((r,i)=>({name:$(r.dataset.n).value, value:$(r.dataset.v).value, i})); }
  function relabelExtraRows(){ extraRows().forEach(r=>{ $(r.dataset.n).placeholder=tr('f.extraName'); $(r.dataset.v).placeholder=tr('f.extraVal'); const b=r.querySelector('.xdel'); b.title=tr('f.extraDel'); b.setAttribute('aria-label',tr('f.extraDel')); }); }

  /* ---------- Detail ---------- */
  // Wert eines Detail-/Kopierfelds (login: user/pass/url/notes; card: holder/number/expiry/cvv/pin; bank: holder/iban/bic/bank/pin — der Typ bestimmt das Objekt)
  function fieldValue(e, which){ if(!e) return ''; const mx=/^x(\d+)$/.exec(which||''); if(mx) return e.extra&&e.extra[+mx[1]]?e.extra[+mx[1]].value:''; if(e.type==='bank'&&['holder','iban','bic','bank','pin'].includes(which)) return e.bank?e.bank[which]||'':''; if(['holder','number','expiry','cvv','pin'].includes(which)) return e.card?e.card[which]||'':''; return typeof e[which]==='string'?e[which]:''; }
  function kv(label, value, opts){
    const box=el('div','kv'); box.appendChild(el('div','k',label));
    const vrow=el('div','vrow'); const v=el('div','v'+(opts&&opts.secret?' secret masked':'')); v.textContent=opts&&opts.secret?'••••••••••••':value; const key=opts&&(opts.copy||opts.id); if(key) v.id='d-'+key; vrow.appendChild(v);
    if(opts&&opts.secret){ const b=el('button','btn sm ghost',tr('d.show')); b.dataset.action='toggleReveal'; b.dataset.arg=opts.copy; b.id='d-reveal-'+opts.copy; vrow.appendChild(b); }
    if(opts&&opts.copy){ const c=el('button','btn sm ghost',tr('d.copy')); c.dataset.action='copyField'; c.dataset.arg=opts.copy; vrow.appendChild(c); }
    box.appendChild(vrow); return box;
  }
  function openDetail(id){
    const e=byId(id); if(!e) return; currentId=id; stopTotp(); markSel();
    $('d-title').textContent=e.title; const b=$('d-body'); b.replaceChildren();
    if(e.cat) b.appendChild(kv(tr('d.cat'), e.cat, {id:'cat'}));
    if(e.type==='card'&&e.card){ const c=e.card;
      if(c.holder) b.appendChild(kv(tr('d.holder'), c.holder, {copy:'holder'}));
      if(c.number) b.appendChild(kv(tr('d.number'), '', {secret:true, copy:'number'}));
      if(c.expiry) b.appendChild(kv(tr('d.expiry'), c.expiry, {copy:'expiry'}));
      if(c.cvv) b.appendChild(kv(tr('d.cvv'), '', {secret:true, copy:'cvv'}));
      if(c.pin) b.appendChild(kv(tr('d.pin'), '', {secret:true, copy:'pin'})); }
    if(e.type==='bank'&&e.bank){ const k=e.bank;   // IBAN/BIC im Klartext (werden zum Überweisen gebraucht, stehen auf jeder Rechnung), PIN nur nach Reveal
      if(k.holder) b.appendChild(kv(tr('d.bholder'), k.holder, {copy:'holder'}));
      if(k.iban) b.appendChild(kv(tr('d.iban'), k.iban, {copy:'iban'}));
      if(k.bic) b.appendChild(kv(tr('d.bic'), k.bic, {copy:'bic'}));
      if(k.bank) b.appendChild(kv(tr('d.bank'), k.bank, {copy:'bank'}));
      if(k.pin) b.appendChild(kv(tr('d.pin'), '', {secret:true, copy:'pin'})); }
    if(e.user) b.appendChild(kv(tr('d.user'), e.user, {copy:'user'}));
    if(e.email) b.appendChild(kv(tr('d.email'), e.email, {copy:'email'}));   // v1.4: zweite Adresse im Klartext, wie der Nutzername
    if(e.pass) b.appendChild(kv(tr('d.pass'), '', {secret:true, copy:'pass'}));
    if(e.url) b.appendChild(kv(tr('d.url'), e.url, {copy:'url'}));   // bewusst Text, kein Link (kein Netz in der App)
    if(e.totp){ const box=el('div','kv'); box.appendChild(el('div','k',tr('d.totp')+(e.totp.issuer?' · '+e.totp.issuer:'')));
      const vrow=el('div','vrow'); const code=el('div','v totp-box','------'); code.id='d-totp'; vrow.appendChild(code);
      const c=el('button','btn sm ghost',tr('d.copy')); c.dataset.action='copyField'; c.dataset.arg='totp'; vrow.appendChild(c); box.appendChild(vrow);
      const bar=el('div','totp-bar'); bar.id='d-totp-bar'; bar.appendChild(el('i')); box.appendChild(bar); b.appendChild(box); startTotp(e.totp); }
    (e.extra||[]).forEach((x,i)=>b.appendChild(kv(x.name, '', {secret:true, copy:'x'+i})));   // Zusatzfelder: immer geheim, eigener Reveal/Kopieren
    if(e.notes) b.appendChild(kv(tr('d.notes'), e.notes, {copy:'notes'}));
    $('d-meta').textContent=tr('d.meta',{c:fmtDate(e.created),u:fmtDate(e.updated)});
    $('d-fav-btn').textContent=e.fav?tr('d.unfav'):tr('d.fav'); starBtn($('d-fav-btn'),!e.fav);
    show('detail-overlay'); $('detail-overlay').scrollTop=0;
  }
  function closeDetail(){ stopTotp(); hide('detail-overlay'); const b=$('d-body'); b.replaceChildren(); $('d-title').textContent=''; $('d-meta').textContent=''; currentId=null; markSel(); }
  function markSel(){ document.querySelectorAll('#entry-list .entry').forEach(r=>r.classList.toggle('sel',r.dataset.arg===currentId)); }   // Desktop: gewählte Zeile markieren
  function toggleReveal(which){ which=which||'pass'; const e=byId(currentId), v=$('d-'+which), btn=$('d-reveal-'+which); if(!e||!v) return; const masked=v.classList.contains('masked'); v.textContent=masked?fieldValue(e,which):'••••••••••••'; v.classList.toggle('masked',!masked); if(btn) btn.textContent=masked?tr('d.hide'):tr('d.show'); }
  function copyField(which){ if(which==='gen') return copyText(genValue,'what.gen'); const e=byId(currentId); if(!e) return toast(tr('toast.noEntry')); const val=which==='totp'?lastCode:fieldValue(e,which); copyText(val,/^x\d+$/.test(which)?'what.extra':'what.'+which); }
  function toggleFavCurrent(){ const e=byId(currentId); if(!e) return; const idx=VAULT.entries.indexOf(e), snapshot=VAULT.entries.slice(); const upd=Object.assign({},e,{fav:!e.fav,updated:nowIso()}); VAULT.entries[idx]=upd; persist().then(()=>{ openDetail(e.id); renderList(); }).catch(rollback(snapshot)); }
  async function deleteCurrent(){ const e=byId(currentId); if(!e) return;
    // Bei vollem Papierkorb vernichtet diese Löschung die älteste — das muss dastehen, bevor der Nutzer zustimmt (Audit run-5 #1).
    const t=trash(), full=t.length>=MAX_TRASH, oldest=full?t[t.length-1]:null;
    if(!(await ask(full?tr('confirm.deleteFull',{t:e.title,m:MAX_TRASH,o:oldest.title||tr('trash.untitled'),od:fmtDate(oldest.deleted)})
                      :tr('confirm.delete',{t:e.title,d:TRASH_DAYS}),{ok:'dlg.toTrash',danger:true}))) return;
    if(!VAULT||currentId!==e.id) return;                          // während der Rückfrage gesperrt oder Detail gewechselt
    const cur=byId(e.id); if(!cur) return;                        // (Import) verschwunden — nie ein fremdes Objekt treffen; frisch per ID holen
    const idx=VAULT.entries.indexOf(cur), snapshot=VAULT.entries.slice(), iso=nowIso();
    VAULT.entries[idx]=Object.assign({},cur,{updated:iso, deleted:iso});   // in den Papierkorb — der Inhalt bleibt TRASH_DAYS erhalten
    persist().then(()=>{ closeDetail(); renderList(); toast(tr('toast.trashed',{d:TRASH_DAYS}),{action:{label:tr('toast.undo'),fn:()=>undoDelete(cur.id)},ms:UNDO_MS}); }).catch(rollback(snapshot)); }
  // „Rückgängig“ aus dem Toast (v1.9): nur, solange der Eintrag noch im Papierkorb liegt — sonst ehrlich sagen, dass er weg ist
  function undoDelete(id){ if(!VAULT) return; if(!trashById(id)) return toast(tr('toast.undoGone')); restoreEntry(id); }

  /* ---------- Papierkorb (v1.5) ---------- */
  // Zähler am Symbol in der Suchzeile; leer bleibt das Symbol sichtbar (nur gedimmt), damit man es findet, bevor man es braucht.
  function renderTrashBtn(){ const b=$('trash-btn'), n=$('trash-n'); if(!b||!n) return; const c=trash().length;
    n.textContent=c?String(c):''; b.classList.toggle('ghost',c===0); b.title=b.ariaLabel=tr('trash.btn'); }
  function openTrash(){ tab('trash'); }
  // BEWUSST nur Titel, Typ und Löschdatum: kein Aufdecken, kein Kopieren. Wer den Inhalt braucht, stellt erst wieder her —
  // sonst wäre ein per fremder .vault eingeschleuster Eintrag mit vertrautem Titel ein bequemer Phishing-Weg.
  function renderTrash(){
    if(!VAULT) return;
    const list=$('trash-list'); list.replaceChildren();
    const items=trash();
    $('trash-msg').textContent=items.length?(items.length>=MAX_TRASH?tr('trash.countFull',{n:items.length}):tr('trash.count',{n:items.length,d:TRASH_DAYS,m:MAX_TRASH})):'';
    $('trash-empty-btn').classList.toggle('hidden',!items.length);
    renderTrashBtn();
    if(!items.length){ list.appendChild(el('div','empty',tr('trash.empty'))); return; }
    for(const e of items){
      const row=el('div','entry');
      row.appendChild(el('div','av',(e.title.trim()[0]||'?').toUpperCase()));
      const main=el('div','main'); main.appendChild(el('div','t',e.title||tr('trash.untitled')));
      main.appendChild(el('div','u',tr('trash.deletedOn',{d:fmtDate(e.deleted)}))); row.appendChild(main);
      const badges=el('div','badges');
      if(e.type!=='login') badges.appendChild(el('span','pill type',tr('pill.'+e.type)));
      row.appendChild(badges);
      list.appendChild(row);
      const acts=el('div','row'); acts.style.margin='0 0 12px';
      const r=el('button','btn sm',tr('trash.restore')); r.dataset.action='restoreEntry'; r.dataset.arg=e.id;
      const d=el('button','btn sm danger',tr('trash.purge')); d.dataset.action='purgeEntry'; d.dataset.arg=e.id;
      acts.appendChild(r); acts.appendChild(d); list.appendChild(acts);
    }
  }
  function restoreEntry(id){ const e=trashById(id); if(!e) return toast(tr('toast.noEntry'));
    if(liveCount(VAULT.entries)>=MAX_ENTRIES) return toast(tr('err.tooMany'));
    const idx=VAULT.entries.indexOf(e), snapshot=VAULT.entries.slice();
    VAULT.entries[idx]=Object.assign({},e,{updated:nowIso(), deleted:null});   // neueres updated ⇒ schlägt die Löschmarke auf anderen Geräten
    persist().then(()=>{ renderTrash(); renderList(); toast(tr('toast.restored')); }).catch(rollback(snapshot)); }
  async function purgeEntry(id){ const e0=trashById(id); if(!e0) return; if(!(await ask(tr('confirm.purge',{t:e0.title||tr('trash.untitled')}),{ok:'dlg.deleteForever',danger:true}))) return;
    const e=trashById(id); if(!VAULT||!e) return;                             // während der Rückfrage gesperrt oder (Wiederherstellen/Import) verschwunden — frisch per ID
    const idx=VAULT.entries.indexOf(e), snapshot=VAULT.entries.slice();
    VAULT.entries[idx]=tombstone(e, nowIso());                                 // updated=jetzt ⇒ der leere Stand gewinnt überall
    persist().then(()=>{ renderTrash(); renderList(); toast(tr('toast.purged')); }).catch(rollback(snapshot)); }
  async function emptyTrash(){ if(!VAULT) return; const n0=trash().length; if(!n0) return;
    if(!(await ask(tr('confirm.emptyTrash',{n:n0}),{ok:'dlg.deleteForever',danger:true}))) return;
    if(!VAULT) return; const t=trash(); if(!t.length) return;                  // Stand nach der Rückfrage neu lesen
    const snapshot=VAULT.entries.slice(), iso=nowIso(), ids=new Set(t.map(e=>e.id));
    VAULT.entries=VAULT.entries.map(e=>ids.has(e.id)?tombstone(e,iso):e);
    persist().then(()=>{ renderTrash(); renderList(); toast(tr('toast.trashEmptied')); }).catch(rollback(snapshot)); }
  function startTotp(t){ stopTotp(); let lastCounter=-1; const tick=async()=>{ if(!DEK) return stopTotp(); const now=Date.now(), counter=Math.floor(now/1000/t.period), rem=totpRemaining(t,now);
      if(counter!==lastCounter){ lastCounter=counter; try{ lastCode=await totpCode(t,now); }catch(_){ lastCode=''; } const c=$('d-totp'); if(c) c.textContent=lastCode?lastCode.replace(/(\d{3})(?=\d)/g,'$1 '):'—'; }
      const bar=$('d-totp-bar'); if(bar){ bar.firstChild.style.width=(rem/t.period*100)+'%'; bar.classList.toggle('low',rem<=5); } };
    tick(); totpTimer=setInterval(tick,1000); }
  function stopTotp(){ if(totpTimer){ clearInterval(totpTimer); totpTimer=null; } lastCode=''; }

  /* ---------- Generator ---------- */
  function genOpts(){ return {upper:GEN.upper, lower:GEN.lower, digits:GEN.digits, symbols:GEN.symbols, noamb:GEN.noamb}; }
  // Zustand → beide Panels (Controls, Zähler, Segmente, Sichtbarkeit der Optionsblöcke)
  function genSync(){ document.querySelectorAll('[data-gen]').forEach(c=>{ const k=c.dataset.gen; if(!Object.prototype.hasOwnProperty.call(GEN_DEFAULT,k)) return; if(c.type==='checkbox') c.checked=GEN[k]; else c.value=String(GEN[k]); });
    [['gen-len-v',GEN.len],['fg-len-v',GEN.len],['gen-wc-v',GEN.wc],['fg-wc-v',GEN.wc]].forEach(([id,v])=>{ const n=$(id); if(n) n.textContent=v; });
    const w=GEN.mode==='words'; [['gm-chars',!w],['gm-words',w],['fgm-chars',!w],['fgm-words',w]].forEach(([id,on])=>{ const n=$(id); if(n) n.classList.toggle('on',on); });
    [['gen-chars-opts',w],['fg-chars-opts',w],['gen-words-opts',!w],['fg-words-opts',!w]].forEach(([id,h])=>{ const n=$(id); if(n) n.classList.toggle('hidden',h); });
    syncCombos(); }   // Knopfbeschriftungen der Trenner-Auswahl nachziehen
  function genReset(){ GEN=Object.assign({},GEN_DEFAULT); genSync(); }
  function inFormPanel(elx){ return !!(elx&&elx.closest&&elx.closest('#fg-panel')); }
  // Control geändert (beide Panels): Wert in den Zustand, beide Panels angleichen, dort neu erzeugen, wo geändert wurde
  function genChanged(v, elx){ if(!elx||!elx.dataset||!Object.prototype.hasOwnProperty.call(GEN_DEFAULT,elx.dataset.gen)) return; const k=elx.dataset.gen;
    GEN[k]=elx.type==='checkbox'?elx.checked:(elx.type==='range'?(parseInt(elx.value,10)||GEN_DEFAULT[k]):String(elx.value)); genSync(); inFormPanel(elx)?fgGen():genNew(); }
  function setGenMode(m, elx){ GEN.mode=m==='words'?'words':'chars'; genSync(); inFormPanel(elx)?fgGen():genNew(); }
  function genMake(){ if(GEN.mode==='words'){ const r=genWords(GEN.wc,GEN.sep,GEN.cap,GEN.num); if(!r.pw) toast(tr('toast.wordsMissing')); return r; } return genChars(GEN.len,genOpts()); }
  function genNew(){ genSync();
    const r=genMake(); if(!r.pw){ $('gen-out').textContent=''; $('gen-ent').textContent=GEN.mode==='chars'?tr('gen.noset'):''; genValue=''; return; }
    genValue=r.pw; $('gen-out').textContent=r.pw; $('gen-ent').textContent=tr('gen.bits',{b:r.bits});
    $('gen-use').classList.toggle('hidden', false);
  }
  // Formular-Panel: erzeugt direkt ins Passwortfeld (sichtbar, solange das Panel offen ist)
  function fgGen(){ genSync(); const r=genMake(); if(!r.pw){ $('fg-ent').textContent=GEN.mode==='chars'?tr('gen.noset'):''; return; }
    $('f-pass').value=r.pw; $('fg-ent').textContent=tr('gen.bits',{b:r.bits}); meterForm(); }   // Sichtbarkeit bleibt, wie der Nutzer sie gesetzt hat (Audit run-4 #3)
  function fgClose(){ $('fg-panel').classList.add('hidden'); $('fg-ent').textContent=''; maskInputs('#grp-login'); }
  function genCopy(){ copyText(genValue,'what.gen'); }
  function genUse(){ if(!genValue) return; if(!editId&&!$('f-title').value) { editId=null; resetForm(); $('add-title').textContent=tr('add.titleNew'); } if(formType!=='login') setEntryType('login'); $('f-pass').value=genValue; meterForm(); tab('add'); }
  function genIntoForm(){ $('fg-panel').classList.remove('hidden'); const b=document.querySelector('[data-showpass="f-pass"]'); if(b) setEye(b,true); else $('f-pass').type='text'; fgGen(); }   // „Generieren“: Panel auf, EINMAL aufdecken, erzeugen
  function suggestPass(){ const r=genWords(6,'-',false,false); if(!r.pw) return toast(tr('toast.wordsMissing')); $('setup-pass1').value=r.pw; $('setup-pass2').value=r.pw; document.querySelectorAll('[data-showpass="setup-pass1"],[data-showpass="setup-pass2"]').forEach(b=>setEye(b,true)); meterSetup(); toast(tr('toast.suggest')); }   // Augen über setEye: #setup-show gab es seit dem Auge nicht mehr → TypeError, kein Balken/Toast (Release-Audit v1.18 B-2)
  function renderMeter(inId,outId){ const p=$(inId).value, o=$(outId); if(!p){ o.textContent=''; return; } const c=passCheck(p), st=c.level; /(?:)/.exec(''); const col=['var(--red)','var(--orange)','var(--text-mid)','var(--neon)'][st]; o.replaceChildren();
    const txt=p.length<12?tr('pass.s0'):c.weak?tr('pass.weak',{why:whyText(c.why)}):tr('pass.est',{s:tr('pass.s'+st)})+(c.why.length?' · '+tr('pass.has',{why:whyText(c.why)}):'');
    const s=el('span'), bars=el('span','meter-bars'); bars.setAttribute('aria-hidden','true'); for(let i=0;i<4;i++) bars.appendChild(el('i',i<=st?'on':null));   // vier Balken als CSS statt ▮▯ (v1.25 fix-sym)
    s.append(bars,txt); s.style.color=col; o.appendChild(s); }
  function meterSetup(){ renderMeter('setup-pass1','setup-meter'); }
  function meterCp(){ renderMeter('cp1','cp-meter'); }

  /* ---------- Backup export / import ---------- */
  const CAP = window.Capacitor || null;
  const isNative = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
  const SC = (isNative && CAP.Plugins && CAP.Plugins.SecureClip) ? CAP.Plugins.SecureClip   // eigenes Mini-Plugin (patch-hardening.mjs)
           : (DESK && DESK.clip) || null;   // Desktop: Hauptprozess schreibt mit KDE-Hinweis (kein Klipper-Verlauf) und löscht auch ohne Fokus
  // Markierten Text lesen (Strg+C/Strg+X, am Desktop auch für die X11-Auswahl unten, auf Android seit v1.22 für die Auswahlleiste).
  // AUCH maskierte Felder (type=password) melden: Chromium legt ihre Markierung (Strg+A, Doppelklick, Maus) im KLARTEXT in die X11-Auswahl —
  // gemessen 23.09.2026 mit Electron 44 unter X11 (Audit run-8 #3 nahm das Gegenteil an; der Faktencheck widersprach, die Messung entschied).
  // Ohne Meldung könnte die Hülle die Auswahl nie aufräumen. Über die Brücke geht der Text nur zum Hashen (Hauptprozess salzt, kein Orakel).
  let selFrom=null;   // Feld, aus dem selText zuletzt gelesen hat (für clipGateSel, Querfund Notes v1.8 B-1)
  const selText=()=>{ const a=document.activeElement; selFrom=null;
    if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA')&&typeof a.selectionStart==='number'){ selFrom=a; return a.value.substring(a.selectionStart,a.selectionEnd); }
    // Liegt der Fokus nicht im Feld (Klick auf einen Knopf), liefert getSelection() für ein markiertes Passwortfeld dessen PUNKTE — als Meldung überschrieben
    // sie den Hash des echten Werts in PRIMARY, Sperren und Frist ließen ihn liegen (Gerätetest 03.10.2026). Chromium beschreibt diese Auswahl als LEERE Range
    // an der Stelle des Feldes (gemessen), String() liefert trotzdem die Punkte. Dann das Feld dort auflösen und seinen echten markierten Wert nehmen — so stimmt
    // der Hash, und Strg+C/Strg+X laufen weiter über die Brücke statt über Chromium ohne KDE-Hinweis (Runde 4); sonst nichts.
    const g=window.getSelection(); if(!g||!g.rangeCount) return '';
    const r=g.getRangeAt(0);
    // Android (v1.22, wie Alien Notes 1.13 a2): eine versteckte Feld-Markierung (Fokus schon auf einem Knopf) kopiert Chromium dort nicht — die App auch nicht
    if(r.collapsed){ if(!DESK) return ''; const n=r.startContainer&&r.startContainer.childNodes?r.startContainer.childNodes[r.startOffset]:null;
      if(n&&(n.tagName==='INPUT'||n.tagName==='TEXTAREA')&&typeof n.selectionStart==='number'&&n.selectionStart!==n.selectionEnd){ selFrom=n; return n.value.substring(n.selectionStart,n.selectionEnd); }
      return ''; }
    return String(g); };
  // Kopieren und Ausschneiden laufen über die App statt über Chromium: am Desktop über die Brücke, auf Android seit v1.22 über SecureClip (sensibel markiert,
  // Frist, Löschen beim Sperren). Dort löst die Auswahlleiste („Kopieren“/„Ausschneiden“) copy/cut aus (Strg+C/Strg+X an einer angesteckten Tastatur
  // vermutlich ebenso, nicht gemessen) — ohne Abfangen lag die Kopie unmarkiert und ohne Frist in der Zwischenablage, auch ein aufgedecktes Passwort oder der TOTP-Code (in Pass gemessen v1.22,
  // Vorlage Alien Notes 1.13 / Audit run-10 e2-8). „Teilen“, „Websuche“ und „Übersetzen“ in der Leiste gehen ohne Zwischenablage an eine andere App: benannte Grenze.
  if((DESK&&DESK.clip&&typeof DESK.clip.selected==='function')||(isNative&&!DESK&&CAP.Plugins&&CAP.Plugins.SecureClip)){
    // Android: bleibt der Fokus in einem Feld, während anderswo Text markiert ist, klappt Chromium die Feld-Markierung zusammen und kopiert die Seiten-Markierung —
    // selText() liefert dann '' und die Kopie liefe unmarkiert an der App vorbei (Notes-Faktencheck v1.13 M4). Dann die Seiten-Markierung nehmen — AUCH wenn sie
    // das Feld einschließt („Alle auswählen“, Griff über das Feld gezogen): Chromiums eigene Kopie nähme dann die Werte sichtbarer Felder mit, ein aufgedecktes
    // Passwort im Klartext; String(g) enthält keine Feldwerte (Notes Release-Audit v1.13 a-1, in Pass als Test [4] von verify-v122).
    const outSel=()=>{ const a=document.activeElement, g=window.getSelection(); if(DESK||!a||(a.tagName!=='INPUT'&&a.tagName!=='TEXTAREA')||!g||!g.rangeCount) return '';
      return g.getRangeAt(0).collapsed?'':String(g); };
    // Android: String(getSelection()) folgt CSS text-transform (Etikett „PASSWORT“ statt „Passwort“) — für die Dauer des Lesens abschalten, wie Chromiums eigene
    // Kopie (Notes Release-Audit v1.13 a-2). Am Desktop unverändert: dort hängt die PRIMARY-Meldung am selben Text, und Chromium legt die Großschrift auch so in
    // PRIMARY (gemessen v1.22 in der Hülle, Hash passt).
    // Klasse nur am gemeinsamen Elternelement der Markierung, nicht an <html>: sonst Stil-Neuberechnung der ganzen Seite (10.000 Einträge ~140 ms, run-12 a-5)
    const plainSel=f=>{ if(DESK) return f(); const g=window.getSelection(), c=g&&g.rangeCount?g.getRangeAt(0).commonAncestorContainer:null;
      const h=(c&&(c.nodeType===1?c:c.parentElement))||document.documentElement; h.classList.add('copy-plain'); try{ return f(); } finally{ h.classList.remove('copy-plain'); } };
    // Strg+C auf Markiertem: nicht Chromium kopieren lassen (ohne KDE-Hinweis, ohne Löschen → Klipper-Verlauf), sondern über die Brücke bzw. SecureClip
    document.addEventListener('copy',ev=>{ if(fbCopy) return; const t=plainSel(()=>selText()||outSel()); selFrom=null; if(!t) return; ev.preventDefault(); copyText(t,'what.sel'); });
    // Strg+X / Shift+Entf ebenso — Chromium schriebe sonst selbst, ohne Hinweis und ohne Löschen (Audit run-7 #1). Danach die Markierung
    // im Feld entfernen: execCommand('delete') hält Rückgängig intakt, sonst setRangeText + input-Ereignis (Formular-Balken, Zustand)
    document.addEventListener('cut',ev=>{ const a=document.activeElement, t=selText(); selFrom=null; if(!t) return; ev.preventDefault(); copyText(t,'what.sel');
      if(!a||(a.tagName!=='INPUT'&&a.tagName!=='TEXTAREA')||typeof a.selectionStart!=='number'||a.readOnly||a.disabled) return;   // Fokus auf Kästchen/Knopf: nur kopieren (setRangeText warf dort, Querfund Notes v1.7 B-N1)
      let done=false; try{ done=document.execCommand('delete'); }catch(_){}
      if(!done){ a.setRangeText('',a.selectionStart,a.selectionEnd,'end'); a.dispatchEvent(new Event('input',{bubbles:true})); } });
  }
  // X11-Auswahl: mit der Maus Markiertes landet ohne Strg+C in der Auswahl (Mittelklick fügt ein). Am Desktop der Hülle melden
  // und mit der Kopier-Frist mitlöschen; läuft schon eine Frist, gilt diese (Gerätetest 22.09.2026).
  if(DESK&&DESK.clip&&typeof DESK.clip.selected==='function'){
    // Auch auf Sperr-/Einrichtungsbildschirm (DEK null): eine markierte Master-Passphrase läge sonst unbegrenzt in der Auswahl —
    // dort gilt die Standard-Frist, beim Verlassen des Bildschirms wird sofort gelöscht (leaveGate, Audit run-7 #2)
    // Frist SYNCHRON vor der Meldung scharf machen: ein Klick auf „Jetzt sperren“ meldet per mouseup und sperrt im selben Klick — mit armClip erst in der
    // IPC-Antwort fand lock() noch kein clipOwnedAt, und die Markierung lag bis zum Ablauf der Frist in PRIMARY (Querfund Alien Notes v1.7 B-N2). Die IPC ist
    // geordnet (in der Hülle eine Kette): das clear() der Sperre kommt nach dieser Meldung an. Scheitert die Meldung, löscht der Zeitgeber nur eigene Hashes (harmlos).
    // Nach der Antwort ZUSÄTZLICH nachschärfen: lief gerade ein Löschen (clipOwnedAt noch gesetzt, sync nichts zu tun), setzt dessen ok() die Frist
    // danach auf 0 — die neue Markierung läge sonst ohne Frist in PRIMARY (Release-Audit v1.19 B-1; v1.18 armte nur in der Antwort, das hielt diesen Fall).
    const report=(t,from,peek)=>{ if(!t) return;
      clipGateSel=!!(from&&GATE_IDS.includes(from.id));
      if(!clipOwnedAt) armClip();
      let p=null; try{ p=DESK.clip.selected(t,peek===true); }catch(_){ p=null; }
      if(p&&p.then) p.then(()=>{ if(!clipOwnedAt) armClip(); },()=>{}); };
    // peek (v1.23, Querfund Alien Notes v1.14 run-12 b3-1/b3-2): die Hülle liest PRIMARY nur bei EIGENEM Ziehen (Maustaste gehalten oder Loslassen nach einem
    // Ziehen) — dann hat Chromium es gerade selbst geschrieben, das Lesen ist lokal. Läse sie bei jeder Meldung, hinge sie an einem eingefrorenen fremden Besitzer
    // (eine von Klipper gespiegelte Kopie bliebe nach Frist, Sperre und Beenden stehen) und merkte eine fremde Auswahl, die zufällig Anfang/Ende der Markierung ist.
    // Und nur, wenn diese Mausbedienung die Markierung tatsächlich geändert hat (Notes r4-1): ein Klick mit Zittern, ein dragstart oder ein fehlendes mouseup nach
    // Ziehen-und-Ablegen läsen PRIMARY sonst, ohne dass Chromium es gerade geschrieben hat.
    let selHeld=false;
    // selFrom freigeben: hielt sonst ein abgehängtes Feld samt Wert über die Sperre (run-12 a-4, wie Notes v1.10)
    // Letzte nicht leere Markierung während des Drückens (run-13 r2a-2, schon in v1.22): zog man bei gedrückter Taste zurück zum Anfang, meldete onSel nur den
    // leeren Endstand (report bricht bei '' ab) — PRIMARY behielt den letzten nicht leeren Stand nach Frist und Sperre. Ist der Endstand leer, wird dieser gemeldet.
    // Seite: den Text der AUSWAHL merken, nicht die Range — String(Range) weicht an Elementgrenzen in den Zeilenumbrüchen ab, Chromium legt String(Selection)
    // nach PRIMARY (run-13 h2 „dquer“: Detail von einer Zeile hoch ins Etikett und zurück, 33 statt 32 Zeichen, Hash passte nie). Kein Neusetzen der Auswahl.
    // Feld: den markierten TEXT beim Ziehen merken, nicht [feld,s,e] (v1.25, run-14 F-10, Querfund Notes v1.15 run-13 #8 / a-2; Notes-Block ganz übernommen):
    // leerte eine Pforte das Gate-Feld, während die Maus darin noch eine Markierung hielt (Fehlversuch/Erfolg nach Argon2), las lastText() beim Loslassen das
    // leere Feld — die Markierung, die Chromium beim Ziehen nach PRIMARY gelegt hatte, wurde nie gemeldet (gemessen run-14 p10 GC). Die Kopie lebt nur bis zum
    // nächsten Loslassen, dragstart, selReset (Sperre) oder der Meldung beim Fensterwechsel/Verstecken (reportSel, siehe unten).
    let selLast=null;   // {t:Text, f:Feld|null}
    const lastText=()=>selLast?selLast.t:'';
    // peek für die gemerkte Meldung (run-13 na-1): nach Nachrollen + Zurückziehen stand der gemerkte Stand nie in PRIMARY — die Hülle merkt den kürzeren
    // PRIMARY-Stand, wenn er Anfang oder Ende der Meldung ist. lp===false: den gemerkten Stand OHNE peek melden (Notes run-13 r2a-1: nach einem verlorenen
    // mouseup hat Chromium nicht gerade geschrieben).
    const onSel=(pk,lp)=>{ const t=selText(), f=selFrom; selFrom=null; if(!t&&selLast){ const l=lastText(), lf=selLast.f; if(l) report(l,lf,lp!==false); }
      report(t,f,pk===true||(selHeld&&selMoved())); };
    // Meldung beim Fensterwechsel (blur-Zweig), Verstecken (onHidden) und Sperren (lock): danach den Schnappschuss verwerfen (Notes v1.15 selForget, run-13 r2a-1)
    // — er hielt sonst die Passphrase (V8-Teilstring auf den ganzen Feldwert) bis zur nächsten Mausbewegung und meldete sie danach erneut mit peek.
    // Abweichung von Notes: hier IN reportSel gebündelt statt als eigener selForget()-Aufruf an den drei Stellen (onHidden gehört zum Lebenszyklus-Strang).
    reportSel=()=>{ onSel(); selLast=null; };
    reportFieldSel=a=>report(a.value.substring(a.selectionStart,a.selectionEnd),a);
    // Markieren bis an den Rand (v1.23, Querfund Notes v1.14 run-12 b-1 MITTEL, in Pass gemessen: Notizfeld und Detailansicht): rollt Chromium beim Ziehen nach,
    // während die Maus ruht, wächst die Markierung ohne Eingabeereignis — PRIMARY behält den Stand der letzten Mausbewegung, die Meldung trägt den Endstand, die
    // Hashes passten nie, und PRIMARY wurde weder nach der Frist noch beim Sperren gelöscht. Darum im mouseup (noch im Eingabeereignis) die Markierung einmal neu
    // setzen: Chromium schreibt PRIMARY dann mit dem Endstand. Feld: Cursor kurz zusammen, dann wieder aufziehen, Rollstand zurück; Seite: collapse auf den Anker,
    // extend zum Fokus.
    const reselect=()=>{ try{ const a=document.activeElement;
        if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA')&&typeof a.selectionStart==='number'){ const s0=a.selectionStart, e0=a.selectionEnd, d0=a.selectionDirection; if(s0===e0) return;
          const st=a.scrollTop, sl=a.scrollLeft; a.setSelectionRange(s0,s0); a.setSelectionRange(s0,e0,d0); a.scrollTop=st; a.scrollLeft=sl; return; }
        const g=window.getSelection(); if(!g||!g.rangeCount||g.isCollapsed||!g.anchorNode||!g.focusNode) return;
        const an=g.anchorNode, ao=g.anchorOffset, fn=g.focusNode, fo=g.focusOffset; g.collapse(an,ao); g.extend(fn,fo); }catch(_){} };
    // Nur nach einem ZIEHEN neu setzen (Notes b2-1, Rückschritt der ersten Fassung): im mouseup läuft reselect vor Chromiums eigener Behandlung des Loslassens —
    // bei einem Klick ohne Bewegung (in eine Markierung, Doppelklick, Umschalt+Klick) klappte Chromium die Markierung danach nicht mehr zusammen, Weitertippen
    // überschrieb den markierten Text. Ohne Mausbewegung gibt es kein Nachrollen, dort bleibt alles bei Chromium.
    // Und nur, wenn sich die Markierung seit dem Drücken geändert hat (Notes b3 H-1): ein Klick mit Zittern oder ein Ziehen über einen Knopf schrieb eine stehende,
    // nach der Frist schon gelöschte Markierung sonst neu nach PRIMARY.
    // Beim Drücken BEIDE Darstellungen merken (Seiten-Range und [s,e] des fokussierten und des Ziel-Feldes) und gleich mit gleich vergleichen (run-13 a-1):
    // wanderte der Fokus zwischen Drücken und Loslassen (Zitter-Klick auf ein Kästchen bei markiertem Feld, in ein Feld mit verdeckter Markierung), verglich die
    // erste Fassung Feld mit Seiten-Range → immer „geändert“ → reselect und peek ohne eigenes Ziehen (alte Markierung wieder in PRIMARY, Spiegel blieb stehen).
    let selDrag=false, selAtDown=[[],[]];
    const isFld=a=>!!a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA')&&typeof a.selectionStart==='number';
    const pgKey=()=>{ const g=window.getSelection(); return g&&g.rangeCount?[g.anchorNode,g.anchorOffset,g.focusNode,g.focusOffset]:[]; };
    const selKeyAt=t=>{ try{ return [pgKey(),[document.activeElement,t].filter(isFld).map(a=>[a,a.selectionStart,a.selectionEnd])]; }catch(_){ return [[],[]]; } };
    const selSame=(x,y)=>x.length===y.length&&x.every((v,i)=>v===y[i]);
    const selMoved=()=>{ try{ const a=document.activeElement;
        if(isFld(a)){ const o=selAtDown[1].find(x=>x[0]===a); return !o||o[1]!==a.selectionStart||o[2]!==a.selectionEnd; }
        return !selSame(selAtDown[0],pgKey()); }catch(_){ return true; } };
    // selAtDown nach jedem Loslassen, Ziehen-und-Ablegen und beim Sperren leeren (Notes r4-2): es hielt sonst nach der Sperre einen losgelösten Knoten der
    // Detailansicht samt Text bzw. ein Feld bis zum nächsten Drücken fest (Klasse selFrom, run-12 a-4).
    selReset=()=>{ selAtDown=[[],[]]; selHeld=false; selDrag=false; selLast=null; };
    document.addEventListener('mousedown',ev=>{ if(ev.button===0){ selDrag=false; selHeld=true; selLast=null; selAtDown=selKeyAt(ev.target); } },true);
    const merkLast=()=>{ try{ const a=document.activeElement; if(isFld(a)){ if(a.selectionStart!==a.selectionEnd) selLast={t:a.value.substring(a.selectionStart,a.selectionEnd),f:a}; }
        else { const g=window.getSelection(); if(g&&g.rangeCount&&!g.isCollapsed) selLast={t:String(g),f:null}; } }catch(_){} };
    // Je Mausbewegung zweimal merken: im Capture (VOR Chromiums Schritt — der Stand, den PRIMARY beim Zurückziehen bis zum Anfang behält) und gleich danach
    // (setTimeout 0, NACH dem Schritt — beim Vergrößern legt Chromium diesen Stand nach PRIMARY; Notes run-13 a-2: der Capture allein meldete 14 statt 17 Zeichen,
    // die Hülle hätte PRIMARY nie zugeordnet). NICHT bei selectionchange: das Nachrollen ohne Mausbewegung ändert die Markierung ohne PRIMARY — die erste
    // Notes-Fassung merkte diese Zwischenstände, verify-desktop [2y] zurnach wurde rot (Rückschritt, gemessen).
    document.addEventListener('mousemove',ev=>{ if((ev.buttons&1)&&selHeld){ merkLast(); setTimeout(()=>{ if(selHeld) merkLast(); },0); } },true);
    // Beim ERSTEN Bewegen den Stand nach Chromiums Fokuswechsel neu merken (run-13 r2a-1, Rückschritt durch a-1): hatte ein Feld noch eine verdeckte Vollmarkierung
    // [0,len] (Tab-Fokus, Strg+A, select()) und lag der Fokus anderswo, ergab erneutes Ziehen vom Anfang bis zum Ende Endstand = gemerkter Stand → kein reselect.
    // Mausbewegung OHNE Taste bei noch gehaltenem Zustand = das mouseup ging verloren (v1.25, run-14 F-10 S9, Notes run-13 a-4): wie ein Loslassen ohne peek
    // behandeln — sonst überlebte selLast, und jeder spätere Tastendruck bei leerer Markierung meldete den alten Stand mit peek (PRIMARY-Lesen am fremden Besitzer;
    // gemessen run-14 p10 S9: der 2. Pfeil meldete mit peek).
    document.addEventListener('mousemove',ev=>{ if(ev.buttons&1){ if(selHeld&&!selDrag) selAtDown=selKeyAt(document.activeElement); selDrag=true; }
      else if(selHeld){ selHeld=false; selDrag=false; onSel(false,false); selAtDown=[[],[]]; selLast=null; } },true);
    document.addEventListener('mouseup',ev=>{ const pk=ev.button===0&&selDrag&&selMoved(); if(pk) reselect(); if(ev.button===0){ selDrag=false; selHeld=false; } onSel(pk); if(ev.button===0){ selAtDown=[[],[]]; selLast=null; } });
    // Ziehen-und-Ablegen einer Markierung schluckt das mouseup: drückt man auf den Aegis-Schlüssel (.secret-box, user-select:all markiert schon beim Drücken
    // alles) und bewegt die Maus, startet Chromium ein Ziehen — der Schlüssel lag ungemeldet in PRIMARY, auch nach Frist und Sperre (v1.22, gemessen m122)
    document.addEventListener('dragstart',()=>{ const m=selHeld&&selMoved(); selHeld=false; selDrag=false; onSel(m); selAtDown=[[],[]]; selLast=null; });
    // Strg+A auch am Tastencode 65: bei nicht-lateinischer Belegung ist ev.key „ф“/„α“, Chromium markiert trotzdem — ohne Meldung lag z. B. eine per Strg+A
    // markierte Passphrase ohne Frist in PRIMARY (Audit run-11 a-1/b-1)
    document.addEventListener('keyup',ev=>{ if(ev.shiftKey||ev.key==='Shift'||((ev.ctrlKey||ev.metaKey)&&((ev.key||'').toLowerCase()==='a'||ev.keyCode===65))) onSel(); });
    // Rückgängig/Wiederholen holt in einem Eingabefeld eine überschriebene Markierung zurück, und Chromium legt sie in PRIMARY — ohne Taste, die sie meldet.
    // Lief die Frist zwischen Überschreiben und Strg+Z ab, kannte die Hülle den Hash nicht mehr: die Markierung (auch aus type=password) blieb nach Frist und
    // Sperre stehen (v1.22, Release-Audit run-12 c-1 MITTEL; Vorlage Alien Notes v1.9 a2-1). Beim input steht die Auswahl schon. Nur das fokussierte Feld:
    // ein „Rückgängig“ ohne Wirkung in einem versteckten Feld meldete sonst dessen alte Rest-Markierung (Notes R3a-3).
    document.addEventListener('input',ev=>{ const a=ev.target, t=ev.inputType;
      if((t==='historyUndo'||t==='historyRedo')&&a&&a===document.activeElement&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA')&&typeof a.selectionStart==='number') report(a.value.substring(a.selectionStart,a.selectionEnd),a); });
    // Fokus in ein Feld (Tab, focus()/select(), Rückkehr aus dem Dialog) kann dessen ganzen Inhalt markieren — Chromium legt ihn auch aus type=password in PRIMARY
    // (gemessen 03.10.2026, Release-Audit v1.18 B-1). Nach JEDER Fokusbewegung melden, nicht erst beim Loslassen von Tab: gehaltenes Tab wanderte sonst auf einen
    // Knopf weiter (keyup dort → nichts zu melden), und Weitertippen vor dem Loslassen hob die Markierung auf, bevor sie gemeldet war (Runde 2, R2-1).
    // Im Timer direkt vom Feld lesen (ein Feld behält seine Markierung nach dem Blur): wandert der Fokus vor dem Timer schon weiter, wird trotzdem gemeldet,
    // und der Timer des nächsten Feldes überschreibt den Hash in der richtigen Reihenfolge. Nur Textfelder (Kästchen/Regler haben kein selectionStart, Runde 3 N-1/N-2).
    document.addEventListener('focusin',ev=>{ const a=ev.target; if(!a||(a.tagName!=='INPUT'&&a.tagName!=='TEXTAREA')||typeof a.selectionStart!=='number') return;
      setTimeout(()=>{ try{ report(a.value.substring(a.selectionStart,a.selectionEnd),a); }catch(_){} },0); });
    // Vor jeder Taste synchron (Capture, vor der Standardaktion): Weitertippen klappt die Markierung zusammen, PRIMARY behält sie aber — Blink zieht Eingaben
    // dem Timer vor, bei Auto-Type kam die Taste sonst vor der focusin-Meldung (Runde 3 N-1)
    document.addEventListener('keydown',onSel,true);
  }
  if(DESK&&typeof DESK.onLock==='function') DESK.onLock(()=>{ if(DEK||pendingUnlock) lock(); });   // Hülle meldet Ruhezustand/Bildschirmsperre — nur außerhalb des Flatpaks wirksam (im Käfig kein logind; Portal-Weg bewusst verworfen)
  const BIO = (isNative && CAP.Plugins && CAP.Plugins.Biometric) ? CAP.Plugins.Biometric : null;   // Fingerabdruck-Plugin (patch-hardening.mjs), Web: kein Slot
  async function nativeSaveAndShare(name, content, dir, shareText, onWritten){
    const FS=CAP.Plugins&&CAP.Plugins.Filesystem; if(!FS) throw new Error('Filesystem-Plugin fehlt');
    const w=await FS.writeFile({path:name, data:content, directory:dir||'DOCUMENTS', encoding:'utf8', recursive:true});
    if(onWritten) await onWritten();                                   // nach dem Schreiben, VOR dem Teilen-Blatt (v1.23, A3); darf nicht werfen
    try{ const SH=CAP.Plugins&&CAP.Plugins.Share; if(SH) await SH.share({title:name, text:shareText||'Alien Pass Backup', url:w.uri}); }catch(_){}
    return w.uri;
  }
  function downloadFile(name, content, type){ const blob=new Blob([content],{type:type||'application/octet-stream'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000); }
  function renderBackupMsg(){ const m=$('bk-msg'); const lb=VAULT&&VAULT.meta.lastBackup; m.textContent=lb?(LANG==='de'?'Letztes Backup: ':'Last backup: ')+fmtDate(lb):''; }
  async function exportVault(){
    if(!VAULT||exportVault._busy) return; exportVault._busy=true;
    try{
      // Erst persistieren, dann lesen: sonst exportiert die Datei den Stand VOR dem Aufräumen beim Entsperren
      // und trägt Papierkorb-Inhalte, die die App längst als geräumt anzeigt (Audit run-5 #3).
      try{ await persist(); }catch(e){ if(e&&e.locked) return; if(DESK){ $('bk-msg').textContent=tr('bk.failed',{e:String(e&&e.message||e)}); return; } }   // Desktop: Schreibfehler → nicht den ungeräumten Altstand exportieren
      let raw; try{ raw=vaultGet(); }catch(_){ $('bk-msg').textContent=tr('err.storeRead'); return; }
      const name='alien-pass-'+new Date().toISOString().slice(0,10)+'.vault';
      // Erst die Datei schreiben — der Backup-Stempel darf nur nach Erfolg gesetzt werden. Android: Erfolg = Datei in DOCUMENTS geschrieben, der Stempel kommt
      // VOR dem Teilen-Blatt (v1.23, Gerätetest 18.10.2026, Querfund Sachwert-Tresor c-1/d-1 Rest): bei „Sperren im Hintergrund: sofort“ sperrte das Blatt die
      // App, der Stempel danach fand keinen Tresor mehr — „Letztes Backup“ blieb alt, die Erinnerung kam immer wieder. Ein abgebrochenes Teilen zählte schon
      // vorher als Backup (die Datei liegt in Dokumente). Nur der CACHE-Weg (ältere Androids: die Datei verlässt die App nur über das Teilen) stempelt danach.
      const stamp=async()=>{ try{ if(!VAULT) return;
          const before={lastBackup:VAULT.meta.lastBackup,lastBackupCount:VAULT.meta.lastBackupCount};
          VAULT.meta.lastBackup=nowIso(); VAULT.meta.lastBackupCount=VAULT.entries.length;
          try{ await persist(); }catch(e){ if(!(e&&e.locked)&&VAULT) Object.assign(VAULT.meta,before); }
          renderBackupHint(); }catch(_){} };
      let stamped=false;
      try{ if(isNative){
             try{ await nativeSaveAndShare(name, raw, 'DOCUMENTS', 'Alien Pass Backup', async()=>{ stamped=true; await stamp(); }); $('bk-msg').textContent=tr('bk.doneNative',{n:name}); }
             catch(e1){ if(stamped) return; await nativeSaveAndShare(name, raw, 'CACHE', 'Alien Pass Backup'); $('bk-msg').textContent=tr('bk.doneShare',{n:name}); }   // ältere Androids ohne Documents-Zugriff: nur via Teilen
           } else if(DESK){ const n=await DESK.saveBackup(name, raw);   // Speichern-Dialog; abgebrochen → kein Backup-Stempel
             if(!n){ $('bk-msg').textContent=''; return; } $('bk-msg').textContent=tr('bk.done',{n}); }
           else { downloadFile(name, raw, 'application/octet-stream'); $('bk-msg').textContent=tr('bk.done',{n:name}); } }
      catch(e){ $('bk-msg').textContent=tr('bk.failed',{e:String(e&&e.message||e)}); return; }
      if(!VAULT||stamped) return;
      await stamp();
    }finally{ exportVault._busy=false; }
  }
  // Nachgeholter Import (v1.10, Gerätetest): der Datei-Picker ist eine fremde Android-Activity — bei „Sperren im Hintergrund: sofort“ sperrt die
  // App beim Öffnen des Pickers, die Datei kam bisher in eine gesperrte App und wurde STILL verworfen (Import unmöglich). Jetzt: nur den
  // Dateiverweis merken (Handle, kein Inhalt; nichts wird gelesen, solange die App zu ist), Toast auf dem Sperrbildschirm, nach dem Entsperren
  // (enterApp) im Sicherung-Tab denselben Handler mit derselben Datei aufrufen. Verfällt nach PENDING_FILE_MS ohne Entsperren. Die Sperr-
  // Regel selbst bleibt unangetastet — bewusst KEINE Schonfrist mit offenem Schlüssel im Hintergrund (Entscheidung Nutzer 26.09.2026).
  let pendingFile=null; const PENDING_FILE_MS=5*60000;
  function deferFile(ev){ const t=ev&&ev.target, f=t&&t.files&&t.files[0]; if(!f||VAULT) return false;
    pendingFile={id:t.id, file:f, at:Date.now()}; try{ t.value=''; }catch(_){} toast(tr('imp.deferred'),{ms:8000}); return true; }
  function runPendingFile(){ const p=pendingFile; pendingFile=null; if(!p||!VAULT) return; const d=Date.now()-p.at; if(d<0||d>PENDING_FILE_MS) return;   // zurückgestellte Uhr verlängert nicht (Audit run-9 #3)
    const fn=p.id==='csv-file'?importCsv:p.id==='proton-file'?importProton:p.id==='vault-file'?importVault:null; if(!fn) return;
    tab('backup'); fn({target:{id:p.id, files:[p.file], value:''}}); }
  function pickFile(id){ const n=$(id); if(n) n.click(); }
  function importVault(ev){
    const f=ev&&ev.target&&ev.target.files&&ev.target.files[0]; if(!f) return; if(!VAULT){ deferFile(ev); return; } const input=ev.target, session=VAULT; $('import-msg').textContent='';
    const r=new FileReader(); r.onerror=()=>{ $('import-msg').textContent=tr('bk.readErr'); input.value=''; };
    r.onload=()=>{ input.value=''; if(!VAULT||VAULT!==session) return;   // während des Lesens gesperrt/neu entsperrt → nichts in die gesperrte oder nächste Sitzung tragen (Audit run-9 #2/#5)
      try{ pendingImport=parseFile(String(r.result)); }catch(e){ pendingImport=null; $('import-msg').textContent=fileErrMsg(e,true); return; }
      show('import-pass-box'); setTimeout(()=>$('import-pass').focus(),80); };
    if(f.size>MAX_FILE_BYTES){ $('import-msg').textContent=tr('err.fileLarge'); input.value=''; return; }
    r.readAsText(f);
  }
  function cancelImport(){ pendingImport=null; $('import-pass').value=''; hide('import-pass-box'); }
  async function doImportVault(){
    if(doImportVault._busy||!pendingImport||!VAULT) return; const f=pendingImport;
    if(!$('import-pass').value){ $('import-msg').textContent=tr('err.passEmpty'); return; }   // leer: weder Rückfrage noch Ableitung (v1.25, run-14 E-2)
    if(f.kdf.m>KDF_CONFIRM_M && !(await ask(tr('confirm.bigKdf',{m:Math.round(f.kdf.m/1024)}),{ok:'dlg.tryAnyway'}))) return;
    if(doImportVault._busy||pendingImport!==f||!VAULT) return;   // während der Rückfrage gesperrt, abgebrochen oder andere Datei gewählt
    // während der Rückfrage versteckt (clearGateInputs leert das Feld; am Desktop reicht der Fokusverlust): nicht mit leerem Wert ableiten — hash-wasm warf und die
    // Meldung lautete „falsch/beschädigt“ (v1.25 R1, run-14 c-3; wie doSetup nach seiner Rückfrage)
    if(!$('import-pass').value){ $('import-msg').textContent=tr('err.passEmpty'); return; }
    const btn=$('import-btn'), orig=btn.textContent; doImportVault._busy=true; btn.disabled=true; btn.textContent=tr('busy.decrypting');
    try{
      let incoming;
      try{ const kek=await deriveKek(passBytes($('import-pass').value), f.kdf); const dek=await unwrapDek(f.wrap,kek,f.kdf,false); const obj=await decryptBody(f.body,dek,f.kdf); if(!VAULT||!DEK||pendingImport!==f) return; incoming=sanitizeVault(obj).entries; }   // Sitzung VOR dem Aufbereiten prüfen (v1.22, Querfund Alien Notes 1.12): gesperrt → die entschlüsselte Datei nicht mehr anfassen
      catch(e){ if(pendingImport!==f) return; $('import-pass').value=''; if(VAULT) $('import-msg').textContent=contentErr(e)?contentMsg(e):tr('bk.mergeFail'); return; }
      if(!VAULT||!DEK||pendingImport!==f) return;                // während des Argon2-Laufs gesperrt (auch schnell wieder entsperrt: lock() nullt pendingImport) → abbrechen (Diff-Review v1.15)
      incoming=shapeIncoming(VAULT.entries, incoming);          // Papierkorb-Inhalt bleibt gerätelokal, fremde Marken verdrängen keine eigenen (Audit run-5)
      const before=VAULT.entries.slice(); const m=mergeEntries(VAULT.entries, incoming);
      if(liveCount(m.entries)>MAX_ENTRIES){ $('import-msg').textContent=tr('err.tooMany'); return; }
      VAULT.entries=m.entries;
      try{ await persist(); if(!VAULT) return; $('import-msg').textContent=tr('bk.merged',{a:m.added,u:m.updated,d:m.deleted,t:m.tombstonesIn})+(m.wiped?' '+tr('bk.wiped',{n:m.wiped}):''); cancelImport(); renderList(); }
      catch(e){ if(!(e&&e.locked)&&VAULT) VAULT.entries=before; }
    }finally{ doImportVault._busy=false; btn.disabled=false; btn.textContent=orig; }
  }
  function importCsv(ev){
    const f=ev&&ev.target&&ev.target.files&&ev.target.files[0]; if(!f) return; if(!VAULT){ deferFile(ev); return; } const input=ev.target, session=VAULT; $('csv-msg').textContent='';
    if(f.size>MAX_FILE_BYTES){ $('csv-msg').textContent=tr('err.fileLarge'); input.value=''; return; }
    const r=new FileReader(); r.onerror=()=>{ $('csv-msg').textContent=tr('bk.readErr'); input.value=''; };
    r.onload=()=>{ input.value=''; if(!VAULT||!DEK||VAULT!==session) return; const text=String(r.result);   // währenddessen gesperrt oder neue Sitzung → abbrechen (Audit run-9 #5)
      let rows=parseCsv(text,',',MAX_CSV_ROWS); if(rows.length&&rows[0].length<2&&text.indexOf(';')>=0) rows=parseCsv(text,';',MAX_CSV_ROWS);
      if(rows.length>MAX_CSV_ROWS){ $('csv-msg').textContent=tr('err.tooMany'); return; }
      if(rows.length<2){ $('csv-msg').textContent=tr('csv.empty'); return; }
      const map=csvMap(rows[0]); if(!map){ $('csv-msg').textContent=tr('csv.unknown'); return; }
      const now=Date.now(); const existing=new Set(live().map(dupKey)); const stats={truncated:0};
      const added=[]; let skipped=0, bad=0;
      for(const row of rows.slice(1)){ const e=csvRowToEntry(map,row,now,stats); if(!e){ bad++; continue; } const key=dupKey(e); if(existing.has(key)){ skipped++; continue; } existing.add(key); added.push(e); }
      if(liveCount(VAULT.entries)+added.length>MAX_ENTRIES){ $('csv-msg').textContent=tr('err.tooMany'); return; }
      const before=VAULT.entries.slice(); VAULT.entries=VAULT.entries.concat(added);
      persist().then(()=>{ if(!VAULT) return; msgWarn('csv-msg',tr('csv.done',{n:added.length,f:tr('fmt.'+map.fmt),s:skipped,b:bad}),[stats.truncated?tr('imp.truncated',{t:stats.truncated}):'']); renderList(); })
        .catch(rollback(before)); };
    r.readAsText(f);
  }

  /* ---------- Proton-Pass-Export (PGP / ZIP / JSON) ---------- */
  function protonErr(e){ const c=e&&e.message; return tr(c==='pgpPass'?'pt.wrongPass':c==='pgpMdc'?'pt.mdc':c==='pgpAlgo'?'pt.algo':c==='zip64'?'pt.zip64':c==='toolarge'?'err.fileLarge':c==='toomany'?'err.tooMany':'pt.bad'); }
  function importProton(ev){
    const f=ev&&ev.target&&ev.target.files&&ev.target.files[0]; if(!f) return; if(!VAULT){ deferFile(ev); return; } const input=ev.target, session=VAULT; $('proton-msg').textContent=''; cancelProton();
    if(f.size>MAX_FILE_BYTES){ $('proton-msg').textContent=tr('err.fileLarge'); input.value=''; return; }
    const r=new FileReader(); r.onerror=()=>{ $('proton-msg').textContent=tr('bk.readErr'); input.value=''; };
    r.onload=async()=>{ input.value=''; if(!VAULT||VAULT!==session) return;
      let probe; try{ probe=await protonProbe(new Uint8Array(r.result)); }catch(e){ $('proton-msg').textContent=protonErr(e); return; }
      if(!VAULT||VAULT!==session) return; pendingProton=probe;
      if(probe.kind==='pgp'){ $('proton-msg').textContent=tr('pt.needPass'); show('proton-pass-box'); setTimeout(()=>$('proton-pass').focus(),80); }
      else doImportProton(); };
    r.readAsArrayBuffer(f);
  }
  function cancelProton(){ pendingProton=null; $('proton-pass').value=''; hide('proton-pass-box'); }
  async function doImportProton(){
    if(doImportProton._busy||!pendingProton||!VAULT) return; const probe=pendingProton;
    const btn=$('proton-btn'), orig=btn.textContent; doImportProton._busy=true; btn.disabled=true; btn.textContent=tr(probe.kind==='pgp'?'busy.decrypting':'busy.importing');
    try{
      let res;
      try{ const obj=await protonLoad(probe, $('proton-pass').value); if(!VAULT||!DEK||pendingProton!==probe) return; res=protonExportToEntries(obj, Date.now()); }   // Sitzung VOR dem Umwandeln prüfen wie beim .vault-Import (run-12 a-2)
      catch(e){ if(pendingProton!==probe) return; if(VAULT) $('proton-msg').textContent=protonErr(e); return; }
      if(!VAULT||!DEK||pendingProton!==probe) return;              // währenddessen gesperrt/abgebrochen
      const existing=new Set(live().map(dupKey)); const added=[]; let skipped=0;
      for(const e of res.entries){ const k=dupKey(e); if(existing.has(k)){ skipped++; continue; } existing.add(k); added.push(e); }
      if(liveCount(VAULT.entries)+added.length>MAX_ENTRIES){ $('proton-msg').textContent=tr('err.tooMany'); return; }
      const before=VAULT.entries.slice(); VAULT.entries=VAULT.entries.concat(added);
      try{ await persist(); if(!VAULT) return; msgWarn('proton-msg',tr('pt.done',{n:added.length,v:res.vaults,s:skipped,k:res.skipped}),[res.truncated?tr('imp.truncated',{t:res.truncated}):'',res.hiddenOver?tr('imp.hiddenOver',{n:res.hiddenOver,m:EXTRA_MAX}):'']); cancelProton(); renderList(); }
      catch(e){ if(!(e&&e.locked)&&VAULT) VAULT.entries=before; }
    }finally{ doImportProton._busy=false; btn.disabled=false; btn.textContent=orig; $('proton-pass').value=''; }
  }

  /* ---------- Aegis-Hürde (TOTP beim Entsperren) ---------- */
  function totpStart(){
    if(!VAULT) return; pendingSecret=base32Encode(rand(20));
    pendingOtpauth=`otpauth://totp/Alien-Pass:Tresor?secret=${pendingSecret}&issuer=Alien-Pass&algorithm=SHA1&digits=6&period=30`;
    $('totp-secret').textContent=pendingSecret; drawQR($('totp-qr'), pendingOtpauth);
    hide('totp-off'); show('totp-setup'); hide('totp-on'); $('totp-verify').value=''; err('totp-setup-err'); setTimeout(()=>$('totp-verify').focus(),80);
  }
  function drawQR(canvas, text){
    if(typeof qrMatrix!=='function'){ canvas.style.display='none'; return; }
    let m; try{ m=qrMatrix(text); }catch(_){ canvas.style.display='none'; return; }
    canvas.style.display=''; const quiet=4, n=m.size, scale=8, dim=(n+quiet*2)*scale; canvas.width=dim; canvas.height=dim;
    const ctx=canvas.getContext('2d'); ctx.fillStyle='#fff'; ctx.fillRect(0,0,dim,dim); ctx.fillStyle='#000';
    for(let r=0;r<n;r++) for(let c=0;c<n;c++) if(m.modules[r][c]) ctx.fillRect((c+quiet)*scale,(r+quiet)*scale,scale,scale);
  }
  // Die geteilte QR-PNG (Aegis-Schlüssel) ist transient: an Lebenszyklus-Punkten best-effort löschen (Share-Promise ist kein verlässliches Signal)
  function dropQrFile(){ if(!isNative) return; try{ const FS=CAP.Plugins&&CAP.Plugins.Filesystem; if(FS) FS.deleteFile({path:'alien-pass-aegis-qr.png',directory:'CACHE'}).catch(()=>{}); }catch(_){} }
  function clearQrCanvas(){ const q=$('totp-qr'); if(q&&q.width){ q.getContext('2d').clearRect(0,0,q.width,q.height); q.width=q.height=0; } }
  function blobToBase64(blob){ return new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(String(r.result).split(',')[1]||''); r.onerror=rej; r.readAsDataURL(blob); }); }
  function saveQR(){
    if(DESK) return;   // Desktop: die PNG wäre eine bleibende Klartext-Datei mit dem TOTP-Geheimnis — QR vom Bildschirm scannen
    const c=$('totp-qr'); if(!pendingSecret||!c||c.style.display==='none'||!c.width) return toast(tr('toast.noQr'));
    c.toBlob(async blob=>{ const fname='alien-pass-aegis-qr.png';
      if(isNative){ try{ const b64=await blobToBase64(blob); const FS=CAP.Plugins&&CAP.Plugins.Filesystem; const w=await FS.writeFile({path:fname,data:b64,directory:'CACHE',recursive:true});   // app-intern, nur transient via Teilen
          const SH=CAP.Plugins&&CAP.Plugins.Share; if(SH) await SH.share({title:fname,url:w.uri}); toast(tr('toast.qrSaved')); }catch(_){ toast(tr('toast.qrSaveFail')); } }
      else { const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=fname; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000); toast(tr('toast.qrSaved')); }
    },'image/png');
  }
  function copySecret(){ if(pendingSecret) copyText(pendingSecret,'what.secret'); }
  function copyOtpauth(){ if(pendingOtpauth) copyText(pendingOtpauth,'what.otpauth'); }
  async function totpConfirm(){
    if(!VAULT||!pendingSecret||totpConfirm._busy) return; err('totp-setup-err'); totpConfirm._busy=true;
    try{
      const t=normalizeTotp(pendingSecret); const code=$('totp-verify').value.trim();
      if(!/^\d{6}$/.test(code)||!(await totpValid(t, code))) return err('totp-setup-err',tr('err.totpSetupBad'));
      if(!VAULT) return; const before=VAULT.totp; VAULT.totp=t;
      try{ await persist(); }catch(e){ if(!(e&&e.locked)&&VAULT) VAULT.totp=before; return; }
      pendingSecret=null; pendingOtpauth=''; $('totp-verify').value=''; $('totp-secret').textContent=''; clearQrCanvas(); dropQrFile(); renderSettings(); toast(tr('toast.totpOn'));
    }finally{ totpConfirm._busy=false; }
  }
  function totpCancel(){ pendingSecret=null; pendingOtpauth=''; $('totp-verify').value=''; $('totp-secret').textContent=''; clearQrCanvas(); dropQrFile(); renderSettings(); }
  async function totpDisable(){ if(!VAULT||!VAULT.totp||!(await ask(tr('confirm.totpDisable'),{ok:'dlg.disable',danger:true}))) return; if(!VAULT||!VAULT.totp) return; const before=VAULT.totp; VAULT.totp=null; try{ await persist(); }catch(e){ if(!(e&&e.locked)&&VAULT) VAULT.totp=before; return; } renderSettings(); toast(tr('toast.totpOff')); }

  /* ---------- Fingerabdruck-Entsperren (nur Android-App) ----------
     Der DEK wird zusätzlich unter einem 32-Byte-Zufallsschlüssel verpackt (Rolle 'bio', Blob in localStorage, nie in der .vault).
     Den Zufallsschlüssel verwahrt der Android-Keystore, gebunden an einen starken Fingerabdruck (Freigabe pro Nutzung; ein neu
     eingerichteter Fingerabdruck macht ihn ungültig). Nach einem Neustart verweigert das Plugin den Keystore-Teil: Passphrase-Pflicht,
     danach wird der Slot mit frischem Zufall neu bewaffnet. Ehrlich: Regel im Code, keine kryptografische Garantie — siehe Hilfe. */
  const BIO_KEY='ai-pass-bio', BIO_REARM_KEY='ai-pass-bio-rearm', BIO_HOLD_KEY='ai-pass-bio-hold';   // Marker (keine Geheimnisse): Neu-Bewaffnung nach Neustart / bewusster Riegel
  // bioGen ist seit v1.8 die Generation ALLER Pforten (Passphrase, Fingerabdruck, PIN): jede Sperre und jeder Passphrase-Wechsel
  // erhöht sie, jede laufende Pforte pinnt sie vor dem ersten await und verwirft ihr Ergebnis, wenn sie sich geändert hat.
  // Nicht umbenannt, weil die Invarianten (BIO-INVARIANTEN.md, Audit run-3) sie so nennen.
  // bioKeep (v1.8) ist NUR Anzeige: die Wahrheit steht im Slot des Plugins und hängt in dessen GCM-AAD (boot+"|keep"). Geändert wird sie
  // ausschließlich durch Deaktivieren + neu Aktivieren — hier wird sie aus status()/enroll() übernommen, nie gesetzt.
  let bioArmed=false, bioNeedsRearm=false, bioRearmDek=null, bioGen=0, bioAuto=true, bioKeep=false, bioMismatch=false;   // bioMismatch: Knopf nur wegen wrapMismatch aus (Z2, v1.23)
  function bioBlob(){ try{ return parseBioBlob(localStorage.getItem(BIO_KEY)); }catch(_){ return null; } }
  function bioMarker(){ try{ return localStorage.getItem(BIO_REARM_KEY)==='1'; }catch(_){ return false; } }
  function setBioMarker(on){ try{ if(on) localStorage.setItem(BIO_REARM_KEY,'1'); else localStorage.removeItem(BIO_REARM_KEY); }catch(_){} }
  // Riegel: „Jetzt sperren“ = bewusst gesperrt → beim nächsten Start nur die Passphrase (kein Knopf, kein Prompt); Schlüsselmaterial bleibt,
  // nach der Passphrase gilt der Fingerabdruck ohne Neu-Aktivierung wieder. Überlebt App-Neustart (localStorage).
  function bioHold(){ try{ return localStorage.getItem(BIO_HOLD_KEY)==='1'; }catch(_){ return false; } }
  function setBioHold(on){ try{ if(on) localStorage.setItem(BIO_HOLD_KEY,'1'); else localStorage.removeItem(BIO_HOLD_KEY); }catch(_){} }
  function bioMsg(t){ const n=$('bio-msg'); if(!n) return; n.textContent=t||''; n.classList.toggle('hidden',!t); }
  // Warnung „neuer Fingerabdruck im System“ (Querfund Tresor-Audit run-5 #1): bleibt stehen, bis der Nutzer sie liest oder bewusst neu
  // aktiviert — ein Toast ging im Tresor-Gerätetest beim Aufbau der Ansicht unter. Nur ein Marker, nichts Geheimes.
  const BIO_ALERT_KEY='ai-pass-bio-alert';
  function bioAlert(){ try{ return localStorage.getItem(BIO_ALERT_KEY)==='1'; }catch(_){ return false; } }
  let bioAlertSeq=0;   // zählt jedes Setzen der Warnung (bioArm erkennt damit eine Warnung, die während seines Dialogs neu entstand, auch wenn schon eine stand — b-2)
  function setBioAlert(on){ if(on) bioAlertSeq++; try{ if(on) localStorage.setItem(BIO_ALERT_KEY,'1'); else localStorage.removeItem(BIO_ALERT_KEY); }catch(_){} if(VAULT){ renderBioAlert(); renderSettings(); } }
  function bioAlertOk(){ setBioAlert(false); }
  function renderBioAlert(){ const box=$('bio-alert-list'); if(!box) return; box.replaceChildren(); if(!VAULT||!bioAlert()) return;
    const w=el('div','warn sym-warn',tr('bio.alert')); w.style.marginBottom='12px'; const b=el('button','btn sm',tr('bio.alertOk')); b.dataset.action='bioAlertOk'; b.style.marginTop='8px';
    w.appendChild(el('br')); w.appendChild(b); box.appendChild(w); }
  // Eine laufende Argon2-Pforte (Passphrase, PIN) lässt die anderen Knöpfe ruhen (Audit run-8, Härtung: kein zweiter Argon2-Lauf nebenher);
  // der PIN-Knopf ruht zusätzlich während eines Fingerabdruck-Prompts. Ein hängender Prompt friert Passphrase und Fingerabdruck-Knopf NICHT ein (run-3, verify-bio [14]).
  function gateBusy(){ return !!(doUnlock._busy||doPin._busy||doBio._busy); }
  function renderBioGate(){ const b=$('bio-btn'); if(b){ b.classList.toggle('hidden',!bioArmed||bioHold()); b.disabled=!!(doUnlock._busy||doPin._busy); } const u=$('unlock-btn'); if(u&&!doUnlock._busy) u.disabled=!!doPin._busy; }   // Riegel: Knopf verborgen; Passphrase ruht nur während eines PIN-Argon2
  // Slot verwerfen: JS-Blob + Marker immer, Keystore-Teil auf Wunsch (bei ungültigem Schlüssel hat das Plugin ihn schon selbst gelöscht).
  // bioGen++ lässt laufende enroll/unlock-Vorgänge verfallen (Audit run-3)
  // KDF-Kopf in einen alten Blob (bis v1.22, ohne k) nachtragen, sobald ein Auspacken den Kopf bestätigt hat (v1.23, Querfund Alien Notes v1.14 run-12 a3-1): sonst bekam
  // ein keep-Slot k nie und ein normaler erst beim Neu-Bewaffnen nach einem Neustart — bis dahin löschte ein veränderter Kopf den Slot wie vor a2-1. Nur Kopfdaten.
  function bioAddK(kdf, w){ try{ const raw=localStorage.getItem(BIO_KEY), o=JSON.parse(raw); if(!o||o.k!=null||o.w!==w||!parseBioBlob(raw)) return;
      o.k=dec.decode(aad(kdf,'wrap')); const t=JSON.stringify(o); if(parseBioBlob(t)) localStorage.setItem(BIO_KEY,t); }catch(_){} }
  // native=true → disable() = NUR der Slot, die Kanarie bleibt (v1.25, Querfund Privat-Projekt run-2 #5: deaktivieren und neuen Finger registrieren fiel sonst nicht auf);
  // all=true → forget() = Slot, Kanarie und ihr Merker (nur „Tresor auf diesem Gerät löschen“ und die Einrichtung ohne Tresor: vollständiger Neuanfang).
  // Der Passphrase-Wechsel behält die Kanarie (native=true). Entscheidung Nutzer 13.12.2026.
  function bioDrop(native, all){ bioClear(); bioGen++; if(native&&BIO){ try{ (all?BIO.forget():BIO.disable()).catch(()=>{}); }catch(_){} } renderBioGate(); }
  // nur die JS-Seite verwerfen, OHNE die Generation zu erhöhen: bioProbe und verspätete Antworten dürfen eine laufende Passphrase-Ableitung nicht still
  // verwerfen (v1.25, run-14 N1 — bioGen++ ließ doUnlock das richtige Ergebnis ohne Meldung fallen)
  function bioClear(){ try{ localStorage.removeItem(BIO_KEY); }catch(_){} setBioMarker(false); setBioHold(false); bioArmed=false; bioNeedsRearm=false; bioRearmDek=null; bioKeep=false; renderBioGate(); }
  // nativer Slot weg (disable() = nur der Slot, die Kanarie bleibt), ebenfalls OHNE bioGen++ — für doBio (v1.25 R1, run-14 b-1)
  function bioDisableNative(){ if(BIO){ try{ BIO.disable().catch(()=>{}); }catch(_){} } }
  // „vorhanden“ = bewaffnet ODER JS-Blob ODER Neu-Einrichtungs-Marker (v1.25, Querfund Ausgaben-Tracker run-3 #4): die Karte zeigt nie „aus“ ohne
  // Deaktivieren-Knopf, solange ein Slot den nächsten Sperrbildschirm öffnen könnte (Sensor kurz nicht verfügbar, offene Neu-Einrichtung). Ein Blob, der nicht
  // zur offenen Datei passt (wrapMismatch, Z2 v1.23), öffnet nie: er zählt nicht, die Karte bleibt „aus“ und der Blob für eine Backup-Wiederherstellung liegen
  function bioPresent(){ if(bioArmed||bioMarker()) return true; const bb=bioBlob(); return !!bb&&(!WRAP||bioWrapOk(bb,WRAP,KDF)); }
  // Sperrbildschirm: nativen Zustand abgleichen. auto = Prompt sofort zeigen (nicht nach manuellem Sperren, nie im Hintergrund)
  async function bioProbe(auto){
    bioArmed=false; renderBioGate();
    if(!BIO){ if(bioBlob()||bioMarker()) bioDrop(false); return; }                     // Web-Build: kein Slot, Reste wegräumen
    const gen=bioGen, blob=bioBlob(), marker=bioMarker(); let braw=null; try{ braw=localStorage.getItem(BIO_KEY); }catch(_){}
    let st; try{ st=await BIO.status(); }catch(_){ st={enabled:false,reason:'error'}; }
    const reason=st&&st.reason;
    // Neue Registrierung im System schlägt Neustart (Querfund Tresor-Audit run-5 #1): das Plugin prüft den Kanarien-Schlüssel VOR der
    // Boot-Kennung. Kein automatisches Neu-Bewaffnen — der Nutzer aktiviert bewusst neu (und sieht, dass sich etwas geändert hat).
    // VOR dem Generations-Riegel (v1.25, Querfund Privat-Projekt run-2 #7 / Tracker run-3 #11): das Plugin hat Slot und Kanarie schon gelöscht, die nächste
    // Abfrage sähe nur noch 'none' — eine verspätete Antwort (Passphrase war schneller) verlor sonst die Warnung. Den Blob nur verwerfen, wenn er noch der
    // abgefragte ist; bioClear statt bioDrop: eine laufende Passphrase-Ableitung bleibt gültig (N1).
    if(reason==='invalidated'){ try{ if(localStorage.getItem(BIO_KEY)===braw||gen===bioGen) bioClear(); }catch(_){} setBioAlert(true); if(gen===bioGen&&!DEK&&!pendingUnlock) bioMsg(tr('bio.reset')); return; }
    if(gen!==bioGen) return;
    // verspätetes 'reboot' bei offener Sitzung DERSELBEN Generation (Passphrase war schneller, v1.25 Privat-Projekt R2 12a): nativ ist der Slot weg — Marker setzen,
    // damit die nächste Passphrase neu einrichtet (statt „zurückgesetzt“). Nach einer Sperre/„Alle Daten löschen“ ist die Generation eine andere (12b).
    if(DEK||pendingUnlock){ if(reason==='reboot'){ try{ localStorage.removeItem(BIO_KEY); }catch(_){} setBioMarker(true); if(VAULT) renderSettings(); } return; }
    bioKeep=!!(st&&st.enabled&&st.keep);   // nur Anzeige (v1.8): gilt der Slot über einen Neustart hinaus?
    if(reason==='reboot'||(!blob&&marker&&reason==='none')){                             // Neustart: nativ ist der Slot schon weg; JS-Blob verwerfen, Marker + Kanarie bleiben
      if(blob||reason==='reboot') bioClear(); setBioMarker(true); bioNeedsRearm=true; bioMsg(tr('bio.afterReboot')); return; }   // nie disable(): die Kanarie muss den Neustart überleben (run-5 #1); bioClear (N1)
    if(!blob){ if(st&&st.enabled){ try{ BIO.disable().catch(()=>{}); }catch(_){} } setBioMarker(false); setBioHold(false); return; }   // Keystore-Rest ohne JS-Blob: aufräumen
    if(st&&st.enabled&&bioHold()){ bioArmed=true; bioNeedsRearm=false; setBioMarker(false); renderBioGate(); bioMsg(tr('bio.held')); return; }   // Riegel: Slot gilt (Einstellungen zeigen „aktiv“), aber kein Knopf, kein Prompt
    if(st&&st.enabled){ bioArmed=true; bioNeedsRearm=false; setBioMarker(false); renderBioGate(); if(auto&&!document.hidden) doBio(); return; }
    if(reason==='unavailable'||reason==='error'){ bioMsg(tr('bio.naNow')); return; }     // vorübergehend (Keystore beschäftigt): Slot behalten, Passphrase
    bioClear(); bioMsg(tr('bio.reset'));                                                  // Schlüssel weg: bewusst neu aktivieren (bioClear: N1)
  }
  // Slot (neu) bewaffnen: braucht einen EXTRAHIERBAREN DEK-Handle (WebCrypto-Objekt, nie Rohbytes), der danach fallen gelassen wird;
  // wrapCt bindet den Slot an den Passphrase-Slot der Datei (Audit run-3 #3)
  // keep (v1.8) = „Fingerabdruck auch nach Neustart“: nur beim bewussten Aktivieren wählbar (ab Werk aus), nie beim Rearm — das Plugin
  // schreibt die Wahl in den Slot und authentisiert sie in der AAD; ändern geht nur über Deaktivieren + neu Aktivieren.
  async function bioArm(dekX, kdf, wrap, rearm, keep, a0){
    // hs: beim Start schon versteckt (Ableitung endete im Hintergrund) → jede Antwort gilt als Unterbrechung (v1.25, Querfund Ausgaben-Tracker run-3 #7/#2)
    // Ein Fingerabdruck-Dialog zur Zeit (Vertrag des Plugins, natives Review run-14): ein zweiter Aufruf ließe den ersten PluginCall offen. Läuft schon einer,
    // nichts starten — eine Neu-Einrichtung bleibt über den Marker vorgemerkt und kommt beim nächsten Entsperren.
    if(bioArm._busy||doBio._busy) return false;
    bioArm._busy=true;
    // al0/as0 (v1.25 R1, run-14 b-2): Warnung beim Start. Gelöscht wird beim Erfolg nur eine Warnung, die schon VOR dem Aktivieren stand (der Nutzer hat sie
    // gesehen und aktiviert bewusst neu). Eine Warnung, die erst WÄHREND des Dialogs entstand (hängendes status() verbraucht die ungültige Kanarie per wipeAll(),
    // enroll() hinter ihm legt frisch an und meldet Erfolg), bleibt stehen — sonst war der neue Finger aktiv, ohne dass Warnkarte oder enableRefused je zu sehen waren.
    // a0 (v1.25 R2, run-14 r2bc-2): beim bewussten Aktivieren merkt bioEnable den Stand VOR seinem ersten Plugin-Aufruf. Capacitor führt alle Plugin-Aufrufe
    // nacheinander auf EINEM Thread aus (Bridge.java „CapacitorPlugins“): hängt status(), wartet schon available() dahinter; die Warnung entstand dann vor diesem
    // Merkpunkt in bioArm und der Erfolg löschte sie. braw: Blob beim Start (Antwort einer toten Sitzung löscht nur einen unveränderten, r2bc-1).
    const gen=bioGen, hs=document.hidden?-1:hideSeq, secret=rand(32), wantKeep=!!keep&&!rearm, al0=a0?a0.al:bioAlert(), as0=a0?a0.as:bioAlertSeq;
    let braw=null; try{ braw=localStorage.getItem(BIO_KEY); }catch(_){}
    try{
      const key=await bioKey(secret); const blob=await wrapDek(dekX, key, kdf, 'bio'); const ser=serializeBioBlob(blob, wrap.ct, wrap.iv, kdf);   // seit v1.8 mit `wi` (Audit run-8 #1), seit v1.23 mit dem KDF-Kopf `k` (Notes a2-1)
      // rearm:true → das Plugin richtet nur mit gültigem Kanarien-Schlüssel neu ein (sonst 'invalidated', Querfund Tresor-Audit run-5 #1)
      await BIO.enroll({secret:bufToB64(secret), rearm:!!rearm, keep:wantKeep, title:tr('bio.promptTitle'), subtitle:tr(rearm?'bio.promptRearm':'bio.promptEnroll'), negative:tr('btn.cancel')});
      // zwischendurch gesperrt / Passphrase gewechselt: den eben angelegten Slot nativ verwerfen. Den Marker einer Neu-Einrichtung (rearm) NICHT löschen (v1.25 R1, run-14
      // b-6): disable() = wipe() lässt Kanarie und Merker seit v1.25 stehen, die nächste Passphrase richtet mit der erhaltenen Kanarie neu ein (ein falscher Alarm ist
      // damit ausgeschlossen; vor v1.25 räumte disable() die Kanarie ab — daher das frühere Löschen). Wer den Marker inzwischen bewusst verworfen hat (Deaktivieren,
      // Passphrase-Wechsel, „Tresor löschen“: bioDrop), dem wird er hier nicht zurückgegeben. Beim bewussten Aktivieren gibt es keinen Marker zu behalten.
      if(gen!==bioGen||!VAULT){ bioDisableNative(); if(!rearm) setBioMarker(false); toast(tr('bio.aborted')); return false; }
      localStorage.setItem(BIO_KEY, ser); setBioMarker(false); bioArmed=true; bioNeedsRearm=false; bioKeep=wantKeep; if(!rearm&&al0&&bioAlertSeq===as0) setBioAlert(false); return true;   // bewusst neu aktiviert: die gesehene Warnung ist erledigt
    }catch(e){ const c=e&&e.message;
      // Antwort einer inzwischen toten Sitzung (gesperrt, deaktiviert, Passphrase gewechselt, „Tresor löschen“) — v1.25 R2, run-14 r2bc-1, N1 wie doBio seit R1:
      // NIE bioGen++. Bis R2 rief dieser catch bei jedem Code außer rearm+unavailable/unterbrochen bioDrop(); enroll() hing vor dem Dialog (Plugin-Thread belegt,
      // StrongBox-Schlüsselanlage), der Zeitgeber sperrte, der Nutzer tippte die Passphrase, enroll() antwortete während der Ableitung — doUnlock verwarf das richtige
      // Ergebnis still (gesperrt, Feld leer, keine Meldung), nebenbei waren Marker und Slot weg. Das Plugin hat bei jedem Fehlcode selbst aufgeräumt (prompt mit
      // wipeOnFail, vor dem Dialog wipe()/wipeAll()); hier bleibt nur, was endgültig ist: invalidated = neuer Finger, Kanarie samt Merker weg → bleibende Warnung (wie
      // die späten Antworten in bioProbe/doBio), Blob nur, wenn unverändert, und der Marker einer Neu-Einrichtung (ohne Kanarie kann sie nie mehr gelingen). Sonst
      // bleibt alles, wie die Gegenseite es hinterlassen hat: ein Marker bleibt, die nächste Passphrase versucht es erneut (nocanary meldet sich dann in der offenen
      // Sitzung, unavailable/unterbrochen wie im Erhalt-Zweig unten).
      if(gen!==bioGen||!VAULT){ if(c==='invalidated'){ try{ if(localStorage.getItem(BIO_KEY)===braw) localStorage.removeItem(BIO_KEY); }catch(_){} setBioMarker(false); bioNeedsRearm=false; setBioAlert(true); } return false; }
      // Keystore vorübergehend nicht bereit (Kanarien-Prüfung 'error' → 'unavailable') ODER unterbrochen (App zwischendurch versteckt: Systemabbruch bzw.
      // Riegel isStateSaved im Plugin nach onStop, v1.25): Neu-Einrichtung beim nächsten Entsperren erneut versuchen — Kanarie und Marker bleiben, sonst ginge
      // der Nachweis einer neuen Registrierung verloren. Nur ein bewusstes „Abbrechen“ bei sichtbarer App schaltet ab (verify-bio [6]). NICHT 'error': der
      // Fehler kann dauerhaft sein (Schlüssel-Anlage scheitert jedes Mal) — abschalten mit Hinweis statt bei jedem Entsperren erneut; Kanarie und Merker des
      // Plugins bleiben dabei seit v1.25 erhalten (natives Review run-14 B1), ein späteres bewusstes Aktivieren erkennt einen neuen Finger also weiterhin.
      const interrupted=c==='cancel'&&(hideSeq!==hs||document.hidden);
      if(rearm&&(c==='unavailable'||interrupted)){
        // inzwischen gesperrt, deaktiviert, Passphrase gewechselt oder „Tresor löschen“: nichts wiederbeleben, der Marker bleibt, wie die Gegenseite ihn gesetzt hat
        // (v1.25, Querfund Ausgaben-Tracker run-3 #7, Runde 2 #2 — sonst kam er nach „Alle Daten löschen“ zurück und richtete für den neuen Tresor ungefragt ein);
        // seit R2 prüft das der Generations-Zweig oben für alle Codes
        bioArmed=false; setBioMarker(true); bioNeedsRearm=true; if(c==='unavailable') toast(tr('bio.naNow')); return false; }
      // offene Sitzung derselben Generation: aufräumen ebenfalls OHNE Generationswechsel (R2, r2bc-1) — bioArm hat nichts zu entwerten (doBio ist über _busy
      // ausgeschlossen, doUnlock/doPin laufen bei offener Sitzung nicht), bioClear() + bioDisableNative() statt bioDrop(false)/bioDrop(true)
      if(c==='nocanary'){ bioClear(); toast(tr('bio.rearmNeeded')); return false; }   // Slot von vor v1.6.1 (ohne Kanarie): bewusst neu aktivieren, kein Fehlalarm
      // invalidated beim bewussten Aktivieren (v1.25, Querfund Privat-Projekt run-2 #5): die Kanarie überlebt das Deaktivieren; das Plugin lehnt EINMAL ab und
      // verwirft dabei Kanarie und Merker, der nächste Versuch aktiviert
      bioClear(); bioDisableNative(); if(c==='invalidated') setBioAlert(true);
      toast(tr(c==='invalidated'?(rearm?'bio.rearmRefused':'bio.enableRefused'):c==='cancel'?'bio.cancelled':c==='lockout'?'bio.lockout':'bio.failed'), c==='invalidated'?{warn:true,ms:8000}:undefined); return false; }
    finally{ secret.fill(0); bioArm._busy=false; }
  }
  // Sperrbildschirm: Fingerabdruck → Keystore gibt den Zufallsschlüssel heraus → DEK auspacken → gleicher Weg wie die Passphrase
  async function doBio(){
    if(doBio._busy||bioArm._busy||doUnlock._busy||doPin._busy||!BIO||!bioArmed||bioHold()||DEK||pendingUnlock) return; err('lock-err');   // Riegel: Passphrase-Pflicht
    let raw; try{ raw=vaultGet(); }catch(_){ return err('lock-err',tr('err.storeRead')); } if(!raw) return boot();
    let f; try{ f=parseFile(raw); }catch(e){ return err('lock-err',fileErrMsg(e)); }
    const blob=bioBlob(); if(!blob){ bioClear(); bioDisableNative(); return; }   // ohne Generationswechsel wie der catch unten (b-1)
    if(!bioWrapOk(blob,f.wrap,f.kdf)){ bioArmed=false; bioMismatch=true; renderBioGate(); return bioMsg(tr('bio.wrapMismatch')); }   // fremder/veränderter Passphrase-Slot (ct ODER iv): nie übernehmen, Blob behalten (Backup-Restore heilt)
    const gen=bioGen; doBio._busy=true; renderBioGate(); renderPinGate(); let secret=null, h0=null, braw=null; try{ braw=localStorage.getItem(BIO_KEY); }catch(_){}
    try{
      const r=await BIO.unlock({title:tr('bio.promptTitle'), subtitle:tr('bio.promptUnlock'), negative:tr('bio.usePass')});
      h0=awayMark();   // Wegzeit erst ab dem Fingerabdruck (v1.25, Q3): ein lange offener Dialog ist kein Grund zu sperren, ein Auspacken im Hintergrund schon
      secret=b64Bytes(r&&r.secret); /(?:)/.exec(''); if(!secret||secret.length!==32) throw new Error('invalid');   // b64Bytes prüft per Regex: Geheimnis aus RegExp.input/lastMatch (run-13 b-1, Inhaltsfehler-Zweig ohne weitere RegExp)
      const key=await bioKey(secret); secret.fill(0);
      const dek=await unwrapDek(blob, key, f.kdf, false, 'bio');
      if(!blob.k) bioAddK(f.kdf, blob.w);   // bio-AAD hat den Kopf bestätigt (v1.23, Notes a3-1)
      const obj=await decryptBody(f.body, dek, f.kdf);
      if(gen!==bioGen||DEK||pendingUnlock) return;                        // zwischendurch gesperrt oder anders entsperrt — VOR dem Aufbereiten (run-13 r2b-2)
      let v; try{ v=sanitizeVault(obj); }finally{ /(?:)/.exec(''); }    // Statics leeren, auch bei „zu viele“ (v1.25, run-14 E-9)
      if(v.totp){ pendingUnlock={dek, kdf:f.kdf, wrap:f.wrap, vault:v}; }
      else { DEK=dek; KDF=f.kdf; WRAP=f.wrap; VAULT=v; failCount=0; lockedUntil=0; saveLockState(); }
    }catch(e){
      const c=e&&e.message;
      // verspätet (gesperrt, anders entsperrt, Passphrase gewechselt): nur verwerfen, was nativ nichts ändert. invalidated/tampered hat das Plugin schon
      // verarbeitet (Slot bzw. Kanarie weg) — die Warnung gilt auch jetzt (v1.25, Querfund Ausgaben-Tracker run-3 #11 / Privat-Projekt BIO-INVARIANTEN), reboot nicht
      if(gen!==bioGen){ if(c==='invalidated'||c==='tampered'){ try{ if(localStorage.getItem(BIO_KEY)===braw) localStorage.removeItem(BIO_KEY); }catch(_){} setBioAlert(true); } return; }
      if(contentErr(e)) return err('lock-err',contentMsg(e));             // Schlüssel stimmte, der Inhalt nicht: Slot bleibt (v1.23, vorher bioDrop(true) mit falscher Meldung)
      if(c==='cancel') return; if(c==='lockout') return err('lock-err',tr('bio.lockout'));
      // Ab hier räumt doBio OHNE Generationswechsel auf (v1.25 R1, run-14 b-1, N1 wie bioProbe): bioDrop() machte bioGen++, und eine gleichzeitig laufende
      // Passphrase-Ableitung (unlock() hing vor dem Dialog, der Nutzer tippte derweil) verwarf das richtige Ergebnis still — gesperrt, Feld leer, keine Meldung.
      // doBio hat nicht gewonnen, also gibt es nichts, was verfallen müsste; den nativen Teil räumt bioDisableNative() direkt.
      if(c==='reboot'){ bioClear(); setBioMarker(true); bioNeedsRearm=true; return bioMsg(tr('bio.afterReboot')); }   // Slot hat unlock() selbst gelöscht, Kanarie bleiben lassen
      // 'error' = Timeout/Sensor nicht bereit im Dialog: unlock() lässt den Slot nativ stehen → hier auch nichts löschen. bioDrop(true)
      // → disable() räumte die Kanarie ab; ein provozierter Timeout plus danach registrierter Finger bliebe sonst unbemerkt (Review v1.6.1 N1)
      if(c==='error'){ err('lock-err',tr('bio.naNow')); return; }
      // 'tampered' = GCM-Tag der Slot-Datei falsch (boot/keep im Klartext verändert): nie „vorübergehend“ — JS-Blob weg, bleibende Warnung,
      // Keystore-Teil bleibt (kein automatisches Wipe: das gäbe eine Lösch-Primitive, Review v1.6.1 N1; Audit run-8 #16)
      if(c==='tampered'){ bioClear(); setBioAlert(true); return bioMsg(tr('bio.tampered')); }
      if(c==='invalidated') setBioAlert(true);                            // neuer Finger, während die App gesperrt im Hintergrund lag: bleibende Warnung
      bioClear(); if(c!=='invalidated'&&c!=='none') bioDisableNative(); return bioMsg(tr('bio.reset'));   // ungültiger Schlüssel, alter/fremder Blob, Manipulation
    }finally{ doBio._busy=false; if(secret) secret.fill(0); renderBioGate(); renderPinGate(); }
    if(h0&&awayTooLong(h0)){ lock(); toast(tr('toast.autolocked')); return; }   // länger weg als die Hintergrund-Sperre, höchstens 60 s (R3 na-3), während des Auspackens (bei „sofort“ jede Abwesenheit, R2 r2bc-4): gleich wieder sperren (v1.25, Q3)
    afterGate();
  }
  // Einstellungen: aktivieren (Passphrase bestätigen → extrahierbarer DEK-Handle nur für das Verpacken) / deaktivieren
  async function bioEnable(){
    if(bioEnable._busy||!VAULT||!BIO) return; err('bio-err');
    if(changePass._busy) return err('bio-err',tr('bio.busy'));
    if(pinEnable._busy) return err('bio-err',tr('pin.busy'));
    const btn=$('bio-btn-on'), orig=btn.textContent; bioEnable._busy=true; btn.disabled=true; btn.textContent=tr('busy.checking');   // Guard VOR dem ersten await
    const a0={al:bioAlert(), as:bioAlertSeq};   // Warnstand VOR dem ersten Plugin-Aufruf (R2, r2bc-2): available() kann schon hinter einem hängenden status() warten
    try{
      let av; try{ av=await BIO.available(); }catch(_){ av={ok:false,reason:'error'}; }
      if(!av||!av.ok) return err('bio-err',tr(av&&av.reason==='noneEnrolled'?'bio.naEnrolled':(av&&(av.reason==='noHardware'||av.reason==='noStrong'))?'bio.naHardware':'bio.naNow'));
      const pass=$('bio-pass').value; if(!pass) return err('bio-err',tr('err.passEmpty'));   // leer: eigene Meldung statt „Aktuelle Passphrase falsch“, keine Ableitung (v1.25 R1, run-14 c-7)
      let dekX; try{ const kek=await deriveKek(passBytes(pass), KDF); dekX=await unwrapDek(WRAP, kek, KDF, true); }catch(_){ return err('bio-err',tr('err.cpWrong')); }
      if(!VAULT||!DEK) return; $('bio-pass').value='';
      const keep=!!($('bio-keep')&&$('bio-keep').checked);   // Wahl gilt nur für DIESE Aktivierung; danach wieder ab Werk aus
      if(await bioArm(dekX, KDF, WRAP, false, keep, a0)){ toast(tr('bio.on')); const k=$('bio-keep'); if(k) k.checked=false; }
    }finally{ bioEnable._busy=false; btn.disabled=false; btn.textContent=orig; $('bio-pass').value=''; maskInputs('#bio-card'); renderSettings(); }
  }
  // bioPresent statt bioArmed (v1.25, Querfund Ausgaben-Tracker run-3 #4): auch ein Slot, den status() gerade nicht bestätigen konnte, bzw. eine offene
  // Neu-Einrichtung lässt sich abschalten — bioDrop(true) ruft disable() unabhängig von bioArmed
  async function bioDisable(){ if(!VAULT||!bioPresent()||!(await ask(tr('confirm.bioDisable'),{ok:'dlg.disable',danger:true}))) return; if(!VAULT||!bioPresent()) return; bioDrop(true); toast(tr('bio.off')); renderSettings(); }

  /* ---------- Schnell-Entsperren per PIN (v1.8, bis zum Beenden der App) ----------
     Die PIN ersetzt nach einer Sperre INNERHALB derselben Programmlaufzeit die Passphrase. Sie schützt NIE die Tresordatei,
     sondern nur eine Kopie des Datenschlüssels, die beim Sperren im Arbeitsspeicher bleibt — unter einem PIN-abgeleiteten
     Argon2id-Schlüssel verpackt (AAD-Rolle 'pin', an m/t/p/Salz der DATEI gebunden wie der Fingerabdruck-Slot). Der Slot lebt
     AUSSCHLIESSLICH in dieser Closure: nie in localStorage, nie über die Desktop-Brücke, nie serialisiert, nie im Backup.
     Beenden der App = Kopie weg. Drei Fehlversuche verwerfen sie — eine Regel im Code, keine kryptografische Grenze. */
  const PIN_MIN=6, PIN_MAX=12, PIN_TRIES=3, PIN_RE=/^\d{6,12}$/;
  const PIN_MAX_AGE=24*3600*1000;   // feste Grenze ohne Einstellung (Audit run-8): ein Desktop-Fenster bleibt sonst wochenlang offen — so lange läge der verpackte DEK im RAM (Ruhezustand, Swap)
  let PIN=null, pinHold=false;   // {blob:{iv,ct}, pkdf, w, at, tries} — NUR RAM. pinHold = Riegel nach „Jetzt sperren“/Strg+L
  function pinMsg(t){ const n=$('pin-msg'); if(!n) return; n.textContent=t||''; n.classList.toggle('hidden',!t); }
  // Slot-Bytes nullen (best effort — der Blob lebt im Renderer-Heap ohne mlock; nach dem Verwerfen soll er nicht bis zur GC herumliegen)
  function wipeSlot(s){ try{ s.blob.iv.fill(0); s.blob.ct.fill(0); s.pkdf.salt.fill(0); }catch(_){} }
  // Abgelaufen (24 h seit dem Einrichten, Wanduhr — am Desktop stellt der Nutzer die Uhr selbst, das ist eine Komfortgrenze, keine Krypto-Grenze)
  function pinExpired(){ return !!PIN&&Date.now()-PIN.at>PIN_MAX_AGE; }
  // Gate-Block nur, wenn ein Slot da und der Riegel offen ist; der Knopf ruht, solange eine andere Pforte gerade prüft. Prüft auch den Ablauf.
  function renderPinGate(){
    if(pinExpired()){ const s=PIN; PIN=null; pinHold=false; if(!doPin._busy) wipeSlot(s); if(!DEK&&!pendingUnlock) err('lock-err',tr('pin.expired')); if(VAULT) renderSettings(); }
    const box=$('pin-box'); if(box) box.classList.toggle('hidden',!(PIN&&!pinHold)); const b=$('pin-btn'); if(b) b.disabled=gateBusy(); }
  // Slot verwerfen: im RAM gibt es nichts zu heilen, also immer ganz weg (anders als beim Fingerabdruck-Blob); Bytes nullen, außer ein doPin hält sie noch
  function pinDrop(){ const s=PIN; PIN=null; pinHold=false; if(s&&!doPin._busy) wipeSlot(s); renderPinGate(); if(VAULT) renderSettings(); }
  // Sperrbildschirm: PIN → Argon2id → Datenschlüssel auspacken → gleicher Abschluss wie Passphrase/Fingerabdruck (Aegis-Hürde bleibt davor)
  async function doPin(){
    if(doPin._busy||doUnlock._busy||doBio._busy||DEK||pendingUnlock) return; renderPinGate(); if(!PIN||pinHold) return; err('lock-err'); pinMsg('');
    const pin=$('lock-pin').value;
    if(!PIN_RE.test(pin)){ $('lock-pin').value=''; maskInputs('#screen-lock'); return pinMsg(tr('pin.format',{a:PIN_MIN,b:PIN_MAX})); }   // kein Fehlversuch: die Eingabe war nie eine PIN
    /(?:)/.exec('');                                                    // PIN_RE.test legte die PIN in RegExp.input/lastMatch; scheitert parseFile danach, überschrieb nichts sie (run-13 r2b-1)
    let raw; try{ raw=vaultGet(); }catch(_){ $('lock-pin').value=''; maskInputs('#screen-lock'); return err('lock-err',tr('err.storeRead')); } if(!raw) return boot();
    let f; try{ f=parseFile(raw); }catch(e){ $('lock-pin').value=''; maskInputs('#screen-lock'); return err('lock-err',fileErrMsg(e)); }
    // fremder/veränderter Passphrase-Slot oder KDF-Header (Datei getauscht, Sync, manipuliert): der RAM-Slot passt nicht mehr — verwerfen,
    // nicht raten lassen, und ehrlich „Datei geändert“ melden statt „falsche PIN“ (Audit run-8 #1/#10)
    if(PIN.w!==wrapTag(f.kdf,f.wrap)){ $('lock-pin').value=''; maskInputs('#screen-lock'); pinDrop(); return err('lock-err',tr('pin.fileChanged')); }
    const slot=PIN, gen=bioGen;                                        // Generation pinnen (Audit run-3 sinngemäß)
    const btn=$('pin-btn'), orig=btn.textContent; doPin._busy=true; btn.disabled=true; btn.textContent=tr('busy.decrypting'); renderBioGate();   // Passphrase-/Fingerabdruck-Knopf solange aus
    try{
      const pkey=await deriveKek(passBytes(pin), slot.pkdf);
      const dek=await unwrapDek(slot.blob, pkey, f.kdf, false, 'pin');
      const obj=await decryptBody(f.body, dek, f.kdf);
      if(gen!==bioGen||DEK||pendingUnlock||PIN!==slot){ $('lock-pin').value=''; maskInputs('#screen-lock'); return; }   // eine andere Pforte war schneller oder der Slot ist verworfen: nie überschreiben — VOR dem Aufbereiten (run-13 r2b-2)
      let v; try{ v=sanitizeVault(obj); }finally{ /(?:)/.exec(''); }    // Statics leeren, auch bei „zu viele“ (v1.25, run-14 E-9)
      PIN.tries=0;
      if(v.totp){ pendingUnlock={dek, kdf:f.kdf, wrap:f.wrap, vault:v}; }   // Aegis-Hürde bleibt auch vor der PIN
      else { DEK=dek; KDF=f.kdf; WRAP=f.wrap; VAULT=v; failCount=0; lockedUntil=0; saveLockState(); }
    }catch(e){
      if(gen!==bioGen||DEK||pendingUnlock){ $('lock-pin').value=''; maskInputs('#screen-lock'); return; }   // verspäteter Fehlversuch stört keine offene Sitzung
      $('lock-pin').value=''; maskInputs('#screen-lock');
      if(PIN!==slot) return;                                           // Slot ist zwischendurch schon verworfen worden
      if(contentErr(e)) return err('lock-err',contentMsg(e));             // Schlüssel stimmte, der Inhalt nicht: kein PIN-Fehlversuch (v1.23)
      PIN.tries++;
      // PIN-Fehlversuche zählen NICHT in die Passphrase-Bremse (ai-pass-lock) — sie sagen nichts über die Passphrase aus
      if(PIN.tries>=PIN_TRIES){ pinDrop(); return err('lock-err',tr('pin.dropped')); }
      return pinMsg(tr('pin.wrong',{n:PIN_TRIES-PIN.tries}));
    }finally{ doPin._busy=false; btn.disabled=false; btn.textContent=orig; if(PIN!==slot) wipeSlot(slot); renderPinGate(); renderBioGate(); }   // verworfener Slot: jetzt hält ihn niemand mehr
    afterGate();
  }
  // Einstellungen: einrichten (Passphrase bestätigen → EINZIGER extrahierbarer DEK-Handle, nur zum Verpacken, danach fallen gelassen).
  // Alle Prüfungen laufen IM try, damit das finally auf jedem Weg Felder leert und Augen schließt (Audit run-8 #2: sonst blieb die
  // Master-Passphrase nach einem Tippfehler in der PIN sichtbar stehen)
  async function pinEnable(){
    if(pinEnable._busy||!VAULT||!DEK) return; err('pin-err');
    if(changePass._busy||bioEnable._busy) return err('pin-err',tr('pin.busy'));
    const btn=$('pin-btn-on'), orig=btn.textContent; pinEnable._busy=true; btn.disabled=true; btn.textContent=tr('busy.checking');   // Guard VOR dem ersten await
    const gen=bioGen; let done=false;
    try{
      const p1=$('pin-new').value, p2=$('pin-rep').value, pass=$('pin-pass').value;
      if(!PIN_RE.test(p1)) return err('pin-err',tr('pin.format',{a:PIN_MIN,b:PIN_MAX}));
      /(?:)/.exec('');                                                  // neue PIN aus den RegExp-Statics (run-13 r2b-1)
      if(p1!==p2) return err('pin-err',tr('pin.mismatch'));
      if(!pass) return err('pin-err',tr('err.passEmpty'));              // leer: eigene Meldung, keine Ableitung (v1.25 R1, run-14 c-7)
      let dekX; try{ const kek=await deriveKek(passBytes(pass), KDF); dekX=await unwrapDek(WRAP, kek, KDF, true); }
      catch(_){ return err('pin-err',tr('err.cpWrong')); }
      if(gen!==bioGen||!VAULT||!DEK) return;                           // zwischendurch gesperrt: keine Schnell-Pforte für eine tote Sitzung
      const pkdf={m:KDF.m, t:KDF.t, p:KDF.p, salt:rand(16)};           // Tresor-Parameter (der Benchmark hat sie für dieses Gerät gewählt), frisches Salz
      const pkey=await deriveKek(passBytes(p1), pkdf);
      if(gen!==bioGen||!VAULT||!DEK) return;
      const blob=await wrapDek(dekX, pkey, KDF, 'pin');                 // AAD-Rolle 'pin' an den DATEI-Header gebunden: Passphrase-Wechsel = neues Salz = Blob wertlos
      if(gen!==bioGen||!VAULT||!DEK) return;
      PIN={blob, pkdf, w:wrapTag(KDF,WRAP), at:Date.now(), tries:0}; pinHold=false; done=true;
      toast(tr('pin.on'));
    }catch(_){ err('pin-err',tr('pin.failed')); }                      // z.B. Argon2 ohne Speicher: nie als unbehandelte Ablehnung enden
    finally{ pinEnable._busy=false; btn.disabled=false; btn.textContent=orig; $('pin-new').value=$('pin-rep').value=$('pin-pass').value=''; maskInputs('#pin-card'); renderPinGate(); if(VAULT) renderSettings();
      if(!done&&(gen!==bioGen||!VAULT||!DEK)) toast(tr('pin.aborted')); }   // stiller Abbruch war verwirrend: geleerte Felder, Karte weiter „aus“ (Audit run-8, Härtung)
  }
  async function pinDisable(){ if(!VAULT||!PIN||!(await ask(tr('confirm.pinDisable'),{ok:'dlg.discard',danger:true}))) return; if(!VAULT||!PIN) return; pinDrop(); toast(tr('pin.off')); }
  // Offene Rückfrage: Rückgängig/Wiederholen sperren (v1.22, Querfund Alien Notes v1.9 R2c-1, in Pass gemessen): Chromiums Rückgängig-Stapel gilt fürs ganze Dokument —
  // Strg+Z (auch Kontextmenü oder Tastatur-App) machte sonst Getipptes im Formular HINTER dem modalen Dialog rückgängig. Gilt auch im Dialogfeld selbst.
  document.addEventListener('beforeinput',ev=>{ if(dlgResolve&&(ev.inputType==='historyUndo'||ev.inputType==='historyRedo')) ev.preventDefault(); },true);
  // Desktop-Tastatur (KeePassXC-Gewohnheit): Strg+L sperren, Strg+F Suche, Strg+N neuer Eintrag. Nur in der Hülle, nur entsperrt.
  function deskKey(ev){
    if(!DESK||!ev.ctrlKey||ev.altKey||ev.shiftKey||ev.metaKey) return false; const k=(ev.key||'').toLowerCase();
    if((k==='l'||ev.keyCode===76)&&(DEK||pendingUnlock)){ lockNow(); return true; }   // auch am Tastencode 76: bei kyrillischer Belegung ist ev.key „д“ (v1.22, Querfund Sachwert-Tresor v3.10)
    // Strg+A übernimmt in der Hülle IMMER die App — Chromiums „Alles markieren“ läuft nie. Grund (Querfund Alien Notes v1.10, Release-Audit run-8 a2-1, gemessen
    // 10.10.2026 in der echten Hülle): außerhalb eines Textfelds (Fokus nirgends, Knopf, Kästchen, Regler, Auswahlliste) markierte es die GANZE Seite — Liste,
    // Benutzernamen, Notizen, TOTP-Code, ein aufgedecktes Passwort — und Chromium legt das in PRIMARY, lesbar für jedes X11-Programm; in einem LEEREN Textfeld
    // ebenso (leeres Suchfeld bei aufgedecktem Passwort → 682 Zeichen, die App meldete nur die leere Feld-Auswahl). Chromium markiert dort, wo die AUSWAHL
    // liegt, nicht wo der Fokus ist (Audit run-11 c-1) — darum keine Fallunterscheidung nach Chromiums Verhalten, sondern: immer sperren, und im GEFÜLLTEN
    // Textfeld (auch Passwort- und Dialogfeld) markiert die App das Feld selbst per select() — im keydown, also im Eingabeereignis, das PRIMARY erreicht.
    // Gilt auch gesperrt und bei offener Rückfrage. Erkannt am Tastencode 65 wie in Chromium, nicht nur am Zeichen (kyrillisch „ф“, griechisch „α“; a-1/b-1).
    if(k==='a'||ev.keyCode===65){ const a=document.activeElement, feld=a&&((a.tagName==='INPUT'&&typeof a.selectionStart==='number')||a.tagName==='TEXTAREA');
      // Sofort melden, nicht erst im keyup: wer Strg VOR dem A loslässt, schickt ein keyup ohne Strg — die per Strg+A markierte Passphrase lag sonst
      // ungemeldet und ohne Frist in PRIMARY (Querfund Alien Notes v1.9 a-1, Audit run-11 e-3; das zweite Melden im keyup verdrängt nichts, gleicher Hash)
      if(feld&&a.value.length>0){ a.select(); if(reportFieldSel) reportFieldSel(a); }
      return true; }
    // Offene Rückfrage: kein Strg+N/F daran vorbei; alle anderen Strg-Tasten (Einfügen, Alles markieren, Rückgängig, Wortsprung) wirken normal im
    // Eingabefeld — vorher schluckte die Weiche jede, im Kategorie-Feld ging Strg+V nicht (Review v1.20 N-3)
    if(dlgResolve) return k==='n'||k==='f';
    if(!DEK) return false;
    // Suchfeld markieren UND melden: war es schon fokussiert, kommt kein focusin — der Suchtext lag ungemeldet in PRIMARY, auch nach der Sperre (v1.22, gemessen in der Hülle; Querfund Notes v1.9 R3a-2)
    if(k==='f'){ closeHelp(); tab('list'); const q=$('search'); q.focus(); q.select(); if(reportFieldSel) reportFieldSel(q); return true; }
    if(k==='n'){ closeHelp(); newEntry(); return true; }
    return false;
  }
  // Bewusst gesperrt: Riegel für BEIDE Schnell-Pforten — nächster Start nur mit Passphrase, danach gelten sie wieder.
  // Verwerfen statt Riegeln würde die Strg+L-Gewohnheit bestrafen (jedes Mal neu einrichten).
  function lockNow(){ if(BIO&&(bioArmed||bioBlob())) setBioHold(true); if(PIN) pinHold=true; bioAuto=false; lock(); }

  /* ---------- Einstellungen ---------- */
  function renderSettings(){ if(!VAULT) return; const s=VAULT.settings; $('set-autolock').value=String(s.autolock); $('set-bglock').value=String(s.bgLock); $('set-clip').value=String(s.clipClear); syncCombos();
    const on=!!VAULT.totp; $('totp-off').classList.toggle('hidden',on||!!pendingSecret); $('totp-on').classList.toggle('hidden',!on); $('totp-setup').classList.toggle('hidden',!pendingSecret);
    const bc=$('bio-card'); if(bc){ const bon=!!BIO&&bioPresent(); bc.classList.toggle('hidden',!BIO); $('bio-off').classList.toggle('hidden',bon); $('bio-on').classList.toggle('hidden',!bon);   // bioPresent (v1.25, Tracker run-3 #4)
      // zwei fertige Texte statt eines zusammengesetzten: beide tragen data-i18n, applyI18n übersetzt sie, hier wird nur umgeschaltet (v1.8)
      const bt=$('bio-on-text'), bk=$('bio-on-text-keep'); if(bt&&bk){ bt.classList.toggle('hidden',bioKeep); bk.classList.toggle('hidden',!bioKeep); }
      const ba=$('bio-alert'); if(ba){ ba.textContent=bioAlert()?tr('bio.alert'):''; ba.classList.toggle('hidden',!bioAlert()); } }
    // PIN-Karte: v1.8 nur am Desktop (Klasse .only-desk im HTML, hier zusätzlich per JS — Android später freischalten, der Code ist plattformneutral)
    const pc=$('pin-card'); if(pc){ pc.classList.toggle('hidden',!DESK); $('pin-off').classList.toggle('hidden',!!PIN); $('pin-on').classList.toggle('hidden',!PIN); }
    const soft=document.documentElement.getAttribute('data-theme')==='soft'; $('th-dark').classList.toggle('on',!soft); $('th-soft').classList.toggle('on',soft);
    $('about-line').textContent=tr('about',{v:APP_VERSION,m:Math.round(KDF.m/1024),t:KDF.t,p:KDF.p}); }
  function setSetting(key, v){ if(!VAULT) return; const n=Number(v); if(!SETTINGS_ALLOWED[key].includes(n)) return; const before=VAULT.settings[key]; VAULT.settings[key]=n; persist().then(()=>{ resetIdle(); }).catch(e=>{ if(e&&e.locked) return; if(VAULT){ VAULT.settings[key]=before; renderSettings(); } }); }
  const setAutolock=v=>setSetting('autolock',v), setBgLock=v=>setSetting('bgLock',v), setClipClear=v=>setSetting('clipClear',v);
  function theme(t){ try{ if(t==='soft'){ document.documentElement.setAttribute('data-theme','soft'); localStorage.setItem('alien-theme','soft'); } else { document.documentElement.removeAttribute('data-theme'); localStorage.setItem('alien-theme','dark'); } }catch(_){} renderSettings(); }
  async function changePass(){
    if(changePass._busy||!VAULT) return; err('cp-err');
    if(bioEnable._busy) return err('cp-err',tr('bio.busy'));                 // nicht parallel zum Fingerabdruck-Aktivieren (Audit run-3 #5)
    if(pinEnable._busy) return err('cp-err',tr('pin.busy'));                 // ebenso wenig parallel zum PIN-Einrichten (v1.8)
    const cur=$('cp-cur').value, p1=$('cp1').value, p2=$('cp2').value;
    if(!cur){ maskInputs('#tab-settings'); return err('cp-err',tr('err.passEmpty')); }   // aktuelle Passphrase leer: nicht ableiten (v1.25, run-14 E-2; vorher „Aktuelle Passphrase falsch.“ nach Argon2)
    if(p1.length<12){ maskInputs('#tab-settings'); return err('cp-err',tr('err.cpShort')); }        // Tippfehler: Augen zu, die alte Passphrase bleibt nie sichtbar stehen (Audit run-8 #2)
    if(p1!==p2){ maskInputs('#tab-settings'); return err('cp-err',tr('err.cpMismatch')); }
    const btn=$('cp-btn'), orig=btn.textContent; changePass._busy=true; btn.disabled=true; btn.textContent=tr('busy.changing');
    const old={DEK,KDF,WRAP};
    try{
      try{ const kOld=await deriveKek(passBytes(cur), KDF); await unwrapDek(WRAP,kOld,KDF,false); }   // alte Passphrase real prüfen
      catch(_){ return err('cp-err',tr('err.cpWrong')); }
      if(!VAULT||!DEK) return;   // während der Prüfung gesperrt: passCheck nicht mehr laufen lassen (die neue Passphrase stünde sonst nach der Sperre in RegExp.input; run-12 a-1)
      { const c=passCheck(p1); /(?:)/.exec(''); if(c.weak&&!(await ask(tr('confirm.weakPassCp',{why:whyText(c.why)}),{ok:'dlg.useAnyway'}))) return; }   // erst nach der alten Passphrase (Review v1.6); Statics leeren wie in doSetup (v1.23)
      if(!VAULT||!DEK) return;                                   // während der Rückfrage gesperrt
      const kdf={m:KDF.m,t:KDF.t,p:KDF.p,salt:rand(16)};
      const kNew=await deriveKek(passBytes(p1), kdf);
      const dekX=await newDek(); const wrap=await wrapDek(dekX,kNew,kdf); const dek=await unwrapDek(wrap,kNew,kdf,false);   // DEK-Rotation
      if(!VAULT||!DEK) return;                                   // zwischenzeitlich gesperrt → nichts wiederbeleben
      DEK=dek; KDF=kdf; WRAP=wrap;
      // Bei .locked NICHT zurückrollen: die Sitzung ist zwischendurch gesperrt worden, die alten Schlüssel wiederherzustellen
      // würde eine gesperrte Sitzung wiederbeleben (DEK/KDF/WRAP sind bereits genullt).
      try{ await persist(); }catch(e){ if(!(e&&e.locked)&&VAULT){ DEK=old.DEK; KDF=old.KDF; WRAP=old.WRAP; } return; }
      const hadBio=bioArmed||!!bioBlob()||bioMarker(); if(hadBio) bioDrop(true); pinDrop(); bioGen++;   // neuer DEK/Salt: Fingerabdruck-Slot passt nicht mehr → bewusst neu aktivieren, PIN-Slot im RAM ebenso weg; bioGen++ lässt auch einen laufenden enroll verfallen (Audit run-3 #5)
      $('cp-cur').value=$('cp1').value=$('cp2').value=''; $('cp-meter').textContent=''; toast(tr(hadBio?'toast.passChangedBio':'toast.passChanged')); renderSettings();
    }finally{ changePass._busy=false; btn.disabled=false; btn.textContent=orig; /(?:)/.exec(''); }   // auch nach Schreibfehler/Abbruch: die neue Passphrase stand sonst bis zur Sperre in RegExp.input (v1.23)
  }
  async function wipeLocal(){ if(!VAULT||!(await ask(tr('confirm.wipe'),{ok:'dlg.wipe',danger:true}))) return; if(!VAULT) return; bioDrop(true,true); pinDrop(); try{ localStorage.removeItem(BIO_ALERT_KEY); }catch(_){}   // forget: Slot, Kanarie und Merker (v1.25)
    if(DESK){ try{ localStorage.removeItem(LS_KEY); }catch(_){} }   // sonst holt migrateDesk() eine Prototyp-Kopie zurück (Audit run-6 #4)
    try{ vaultDel(); }catch(_){ toast(tr('err.saveFailed'),{warn:true}); return; } lock(); }

  /* ---------- misc ---------- */
  function openHelp(){ show('help-overlay'); $('help-overlay').scrollTop=0; }
  function closeHelp(){ hide('help-overlay'); }
  function toggleLang(){ setLang(LANG==='de'?'en':'de'); }
  // Stärke-Balken über meterSetup/meterCp/meterForm in der neuen Sprache neu (run-13 r2b-5; leeres Feld → leerer Balken)
  function relabel(){ meterSetup(); if(!VAULT){ if(!pendingUnlock){ err('lock-err'); pinMsg(''); bioMsg(''); } return; } meterCp(); meterForm(); $('add-title').textContent=editId?tr('add.titleEdit'):tr('add.titleNew'); relabelExtraRows(); renderList(); renderTrash(); renderSettings(); renderBackupMsg(); if(genValue) genNew(); if(currentId&&!$('detail-overlay').classList.contains('hidden')) openDetail(currentId); if(pendingProton&&pendingProton.kind==='pgp') $('proton-msg').textContent=tr('pt.needPass'); }
  function renderAll(){ renderList(); renderSettings(); renderBackupMsg(); }
  function kdfChanged(){ kdfTouched=true; }

  return {bioAlertOk,boot,doSetup,doUnlock,doTotp,cancelTotp,lock,tab,newEntry,saveEntry,cancelEdit,editCurrent,deleteCurrent,toggleFavCurrent,openDetail,closeDetail,toggleReveal,copyField,renderList,
    openTrash,renderTrash,restoreEntry,purgeEntry,emptyTrash,closeMenus,syncCombos,toggleCombo,chooseOpt,openCatMenu,toggleCatMenu,catInput,pickCat,
    setEntryType,changeEntryType,addExtraRow,removeExtraRow,setCatFilter,clearCatFilter,setGenMode,genChanged,genNew,genCopy,genUse,genIntoForm,fgGen,fgClose,suggestPass,exportVault,importVault,doImportVault,cancelImport,importCsv,pickFile,
    importProton,doImportProton,cancelProton,totpStart,totpConfirm,totpCancel,totpDisable,copySecret,copyOtpauth,saveQR,
    setAutolock,setBgLock,setClipClear,theme,changePass,wipeLocal,openHelp,closeHelp,toggleLang,relabel,meterSetup,meterCp,meterForm,kdfChanged,
    doBio,bioEnable,bioDisable,doPin,pinEnable,pinDisable,lockNow,deskKey,togglePass,enhancePassFields,
    ask,dialogOk,dialogCancel,dialogOpen,dialogKey,hideToast,toastAction,selStart,selCancel,toggleSel,selAll,selNone,selDelete,selCat,selFav};
})();

/* ---------- Event-Delegation ----------
   CSP ohne 'unsafe-inline': KEINE Inline-Handler (auch nicht in dynamisch erzeugtem Markup) —
   alles läuft über data-Attribute + diese Listener. Die Funktion muss im App-Export stehen. */
document.addEventListener('click',ev=>{
  // Klick außerhalb eines Kombifelds schließt jedes offene Menü (es gibt keinen anderen globalen Schließ-Weg)
  if(!ev.target.closest('.combo')) App.closeMenus();
  const sp=ev.target.closest('[data-showpass]');
  if(sp){ App.togglePass(null,sp); return; }
  const elx=ev.target.closest('[data-action]'); if(!elx) return;
  const fn=App[elx.dataset.action];
  if(typeof fn==='function') fn(elx.dataset.arg, elx, ev);   // ev: Arm-Sperre der Rückfrage (dialogOk/dialogCancel, v1.25)
});
// Auge: Fokus bleibt im Passwortfeld (Tastatur klappt nicht zu, Cursor bleibt stehen)
document.addEventListener('mousedown',ev=>{ if(ev.target.closest('.pw-eye')) ev.preventDefault(); });
document.addEventListener('change',ev=>{
  const elx=ev.target.closest('[data-change]'); if(!elx) return;
  const a=elx.dataset.change; const fn=App[a]; if(typeof fn!=='function') return;
  if(a==='importCsv'||a==='importVault'||a==='importProton') return fn(ev);
  fn(elx.value, elx);
});
document.addEventListener('input',ev=>{
  const elx=ev.target.closest('[data-input]'); if(!elx) return;
  const fn=App[elx.dataset.input]; if(typeof fn==='function') fn(elx.value, elx);
});
document.addEventListener('keydown',ev=>{
  if(App.deskKey(ev)){ ev.preventDefault(); return; }
  if(App.dialogKey(ev)){ ev.preventDefault(); return; }   // offener Dialog: Escape bricht ab, Tab pendelt (v1.9)
  if(ev.key==='Escape'){ App.closeMenus(); App.closeDetail(); App.closeHelp(); App.selCancel(); return; }   // Escape beendet auch die Mehrfachauswahl
  if(ev.key!=='Enter') return;
  const elx=ev.target.closest('[data-enter]'); if(!elx) return;
  const fn=App[elx.dataset.enter]; if(typeof fn==='function'){ ev.preventDefault(); fn(elx.dataset.arg, elx, ev); }   // preventDefault: sonst löst Enter nach einem Fokuswechsel (Dialog schließt → Knopf) dort einen Klick aus
  // ev wie in der Klick-Delegation: dialogOk braucht es für die Arm-Sperre (v1.25 R1, run-14 c-1); die übrigen data-enter-Ziele nehmen keine Parameter (geprüft 13.12.2026)
});

window.addEventListener('DOMContentLoaded',()=>{
  // Toast über einer offenen Auswahl-Liste (v1.25, run-14 F-7, Querfund Notes v1.15 run-13 #1; Vorlage Kit app-ui.js/Notes v1.15): der Toast (z 200) lag über offenen
  // Kombi-Menüs (z 60) und fing Tipps auf Einträge unter seiner Meldung ab. Er bleibt undurchlässig — ein Tipp auf die Meldung geht NUR an einen Eintrag einer
  // offenen Liste, der genau darunter liegt. Die v1.24-Regel (per CSS durchlässig, solange irgendeine Liste offen ist) ließ den Tipp auch auf OK der Rückfrage
  // „Kategorie…“, auf „Favorit“/„kein längeres Passwort“ im Formular und auf „Jetzt sperren“ durch (gemessen, run-14 p7). NICHT zurückholen.
  // Läuft vor der globalen Klick-Delegation (die schließt jede Liste bei einem Klick außerhalb eines Auswahlfelds); „Rückgängig“ bleibt unberührt.
  const tst=document.getElementById('toast'); if(tst) tst.addEventListener('click',ev=>{ if(ev.target.closest('#toast-btn')) return;
    tst.style.visibility='hidden'; let h=null; try{ h=document.elementFromPoint(ev.clientX,ev.clientY); }catch(_){ h=null; } tst.style.visibility='';
    const o=h&&h.closest('.combo-menu:not(.hidden) .combo-opt'); if(o) o.click(); });
  // Tippen auf den Hintergrund = Abbrechen — nur, wenn auch das Drücken dort begann: im Dialog gedrückt und über dem Hintergrund losgelassen (Markieren im Feld,
  // von einer Option gerutscht) landet der click auf #dlg und brach die Rückfrage ab (v1.22, Review v1.20 H-4)
  const dg=document.getElementById('dlg'); if(dg){ let dgDown=null; dg.addEventListener('pointerdown',ev=>{ dgDown=ev.target; }); dg.addEventListener('click',ev=>{ const d=dgDown; dgDown=null; if(ev.target===dg&&d===dg) App.dialogCancel(null,null,ev); }); }
  const ok=window.crypto&&crypto.subtle&&typeof WebAssembly!=='undefined'&&window.hashwasm&&typeof hashwasm.argon2id==='function';
  if(!ok){ const c=document.querySelector('.container'); c.replaceChildren(); const d=document.createElement('div'); d.className='card warn'; d.textContent=tr('nocrypto'); c.appendChild(d); return; }
  const k=document.getElementById('setup-kdf'); if(k) k.addEventListener('change',App.kdfChanged);
  if(window.AlienDesktop){ const q=document.querySelector('[data-action="saveQR"]'); if(q) q.style.display='none';   // Desktop: kein QR als Datei (siehe saveQR)
    // Zweispaltig im breiten Fenster (CSS html.desk): das Detail wird rechte Spalte der Liste statt Vollbild-Overlay
    document.documentElement.classList.add('desk'); const o=document.getElementById('detail-overlay'), de=document.getElementById('detail-empty');
    if(o&&de) de.parentNode.insertBefore(o,de); }
  App.enhancePassFields();   // vor applyI18n: setzt die Augen-Beschriftung
  applyI18n();
  App.boot();
});
