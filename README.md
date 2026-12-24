# Family Chore Board

A chore, bonus-points and rewards board for the **Amazon Echo Show 21** (1920×1080, Silk browser) and phones. It's plain static files, so there's no build step and GitHub Pages can serve it directly.

**Live app:** https://rogergoff2005.github.io/family-chore-tracker/

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page shell, top bar, tabs |
| `styles.css` | Light/evening themes, kid color themes, Echo Show + mobile layouts |
| `app.js` | All app logic (rendering, compliance math, PIN, sync) |
| `firebase-config.js` | Built-in Firebase project config + default family ID (`goff-family-board`) |

## Cloud sync (already set up)

The live Firebase project `goff-family-chores` is built into `firebase-config.js`. Every device that opens the app syncs in real time through one Firestore document:

```
families/goff-family-board
```

- Edits on a phone show up on the Echo Show right away, with no reload needed.
- **Offline:** Firestore's offline cache and `localStorage` keep the board working. Changes sync once the connection comes back. If Firebase can't be reached at all, the app keeps running in **Local Mode**.
- The Firestore document stores the whole board as a JSON string field (`payload`), so nested maps and arrays are saved exactly as they are.

### ⚠️ Firestore security rules

The Firestore database was created in **test mode**, and test mode expires on **January 23, 2027**. After that, reads and writes are denied unless the rules are updated. Before then, replace the rules in Firebase Console → Firestore Database → Rules with rules limited to this family document, for example:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /families/goff-family-board {
      allow read, write: if true; // family board; anyone with the app URL can read/write
    }
  }
}
```

This keeps the board usable without a login. For stronger protection, add Firebase Anonymous Auth or a family passphrase check.

### Using a different Firebase project

Go to **Settings → Cloud Sync → Set up Cloud Sync** and paste the Firebase web config (JSON or the `firebaseConfig = {...}` snippet). Optionally add `"familyId"`. Then tap **Copy Sync Link** and open that link once on the other device. The link carries the config in the URL hash (`#sync=...`) and configures the device automatically. **Use Local Mode** turns cloud sync off on that device.

## Features

- **Kid columns:** add, edit or remove any number of kids, each with a name, avatar emoji and color theme. On phones you get an Overview plus kid tabs.
- **Chores and routines:** chores go to one or more kids and sit in Morning, Afternoon, Evening or Anytime, with filter pills. Schedules can be daily, weekdays, weekends, specific days, or one-off on a date. Each chore gets a big emoji icon and optional points (default 0).
- **Dates and Skip Day:** previous/next day buttons and a Today button (on phones, tap the date to jump to today). Skip Day can apply to the whole family or to one kid. Skipped days don't count toward compliance and don't break streaks.
- **Compliance:** each kid's header shows today's progress, 7-day, 30-day and all-time compliance, and their streak. The Stats tab adds a 14-day bar chart, total chores completed, best streak and point history. Compliance = chores done ÷ chores scheduled. Skipped days and days with no chores are left out. Pending chores don't count as done.
- **Streaks:** consecutive days with every chore done. An unfinished today doesn't break the streak.
- **Bonus chores:** set any name and point value, then assign to one kid or put it in **Up for Grabs**, where the first kid to tap their avatar claims it. Bonus chores can be one-day or repeat daily.
- **Rewards store:** rewards have a name, emoji and cost. Each kid has a balance, a progress bar and an optional 🎯 goal reward that shows on their column. Redeeming needs the parent (PIN in Kid Mode), deducts the points and is logged in the history.
- **Parent controls:**
  - Parent PIN (default `1234`, changeable in Settings). In Kid Mode kids can check off chores and view everything. Editing, approving, adjusting points, redeeming and settings ask for the PIN. The lock is saved per device.
  - Optional **Require parent approval**: kids' check-offs show as "Pending Approval", and a **Pending (N)** badge appears in the top bar. The parent approves or rejects from there or inline.
  - Manual **±** point adjustments with an optional reason, logged in point history.
- **Backup:** Export and Import JSON backups, Load Sample Data, and Reset / Clear Sample Data.

## Deploy to GitHub Pages

1. Push these files to the root of the repository.
2. In the repo, go to Settings → Pages → Build and deployment, set Source to "Deploy from a branch", Branch `main`, folder `/ (root)`.
3. Open the Pages URL on the Echo Show (Silk browser) and on phones. Tip: use "Add to Home Screen" on the phone.

## Local testing

```bash
cd chore-tracker
python3 -m http.server 8765
# open http://localhost:8765
```

## Kid extras

- **Kid Profile Builder:** a kid taps their avatar (or the 🎨 button) in their column header to pick an animal avatar (30 animals), a column color, an optional nickname/motto shown under their name, and a goal reward. This works in Kid Mode without the PIN. Deleting a kid and changing points stay behind the Parent PIN.
- **Request a Reward:** in the Rewards Store, kids tap **✨ Request a Reward**, pick who's asking, choose an icon, type the reward they wish for, and send it. This works in Kid Mode without the PIN. Pending requests show a count badge on the Rewards tab and sync to every device. In Parent Mode, **Approve & Add to Store** asks for a point cost and adds the reward to the store, and **Dismiss** can include a short note. Both need the PIN when Kid Mode is on.
