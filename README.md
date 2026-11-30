# Bodhinox Chat Support SOP

An interactive guide for support engineers: what every screen and control in Bodhinox Chat does, step-by-step manual test cases, and troubleshooting. It covers 17 modules, 1,270 test cases and about 390 troubleshooting entries.

## Using the guide

Open `bodhinox-support-sop.html` in Chrome, Edge, Firefox or Safari. It is one self-contained file and needs no server or internet connection.

- Enter your name in **Tester**, then mark each test **Pass**, **Fail** or **Blocked**. You can add notes, a ticket reference and screenshots.
- Your entries are saved in your browser automatically, so a refresh keeps them.
- **Save file** writes a new copy of the HTML with your results inside it. Send that file to someone and they will see your results when they open it.
- **⋯ → Import results…** brings results from an older copy into a newer build of the guide.
- **⋯ → Export results (CSV)** produces a spreadsheet of results.
- Test cases marked **Sends a real message** send WhatsApp or Instagram messages. Run them only with your own test phone or contact, never in a real customer's conversation.

## Editing the content

The content lives in `sop-src/modules/NN-<module>.json`, one file per module. `sop-src/modules/00-sample.json` shows the format.

```
node sop-src/build.mjs              # checks every module and rebuilds bodhinox-support-sop.html
node sop-src/save-roundtrip.test.mjs  # tests the save and merge logic
```

Test ids such as `INB-LIST-01` are the keys of saved results. Do not rename an id once testers have used it.
