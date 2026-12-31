# Iron-deficiency anaemia awareness website

A free website in Kannada and English for ration shop visitors, students and teachers.
Community Project (1BCP308), Batch B14, Bangalore Institute of Technology.

It uses plain HTML, CSS and JavaScript. There is nothing to install. Double-click `index.html` to open it.

| File | What it does |
|---|---|
| `content.js` | All Kannada and English text, team names, website address |
| `index.html` | Page structure |
| `style.css` | Colours, layout |
| `script.js` | Language switch, plate builder, quiz and drawings |
| `sw.js` | Lets the site open offline after the first visit |

## Fill these in first

Open `content.js` in Notepad or VS Code. At the top, in `settings`, add:

1. `team`: `["Name 1", "Name 2", "Name 3"]`
2. `guide`: `"Guide's name"`
3. `siteUrl`: after publishing (see below)

## Edit the text

Every line has an English part and a Kannada part:

```js
title: { en: "Signs to notice", kn: "ಗಮನಿಸಬೇಕಾದ ಲಕ್ಷಣಗಳು" },
```

- Change only the words between the quote marks. Keep the quotes, brackets and commas.
- Save the file as UTF-8.
- If the page goes blank after an edit, a quote or comma is probably missing. Undo and try again.
- **All Kannada text needs review by a native speaker before you print or share the site.**
- `{n}` and `{total}` in the quiz text are replaced by numbers. Keep them.

## Publish on GitHub Pages

1. Sign in at github.com and create a new **public** repository, for example `anaemia-website`.
2. Choose **Add file > Upload files**. Upload the files in this folder, not the folder itself. `index.html` must be at the top level.
3. Click **Commit changes**.
4. Go to **Settings > Pages**. Under **Branch** choose `main` and `/ (root)`, then **Save**.
5. Wait a few minutes. The address will look like `https://YOUR-USERNAME.github.io/anaemia-website/`.

## Make a QR code for the site

1. Open the published site in Chrome or Edge on a computer.
2. Use the browser's own "Create QR code" option for the page and download the picture. If you use a QR website instead, choose a **static** code. "Dynamic" codes can stop working later.
3. Scan it with two different phones before you print or share it.
4. In `content.js` set `siteUrl: "https://YOUR-USERNAME.github.io/anaemia-website/"` and upload `content.js` to GitHub again. The Share button then uses this address.

## Offline use and updates

- Offline use works on the published `https://` site after one full visit. It does not apply when you double-click `index.html`, which needs no internet anyway.
- After you publish a change, returning visitors may see the old version once. The next load shows the new one.

## Activities

| Section | Activity |
|---|---|
| What is anaemia? | Slider that changes the red cells and oxygen (an illustration, not a measurement) |
| Who is at risk? | Tap a survey group to see it as 100 people |
| The science of iron | Tap each stage to see how iron stores, supply and haemoglobin fall (an illustration, not a measurement) |
| Build your plate | 45 foods in four groups, including some to eat only once in a while. Pick several in each group, or "None", and see how to get more iron |
| Easy recipes | Tap a dish to open its ingredients and steps |
| Short film | 75-second animated film with captions, for the classroom. It is drawn by the website, so there is no video file |
| Ration shop guide | Tap what you have and see meals that use it |
| School kit | Self-running 10-minute class: plays the film, points to signs and foods, builds the plate, runs the quiz. Edit the steps in `cues` in `content.js` |
| Myths and facts | Guess true or false first |

The foods, film captions, tap-to-open answers, meals and true/false statements are all in `content.js`. The drawings for foods and film scenes are in `script.js`.

Spoken text uses the voices on the phone, computer or browser. For English the site uses Microsoft Mark if the device has it. Otherwise, and for Kannada, it picks a natural female voice first if there is one, and the teacher can choose another in **School kit**. Many computers have no Kannada voice: try Microsoft Edge with internet, or add Kannada in an Android phone's text-to-speech settings. Without a voice, the Listen button is hidden and the captions still show. The **Share** button appears once the site is published.

No activity collects or saves answers. The site remembers only the chosen language and voice.

## Kannada font

The site uses Noto Sans Kannada if the device has it (most Android phones do), otherwise the device's own Kannada font. No font is downloaded, which keeps the site fast on slow internet.

## Facts to recheck before sharing

- **Ration rice:** do not write that it is fortified. The Centre temporarily discontinued rice fortification on 27 February 2026. Check the current status first.
- **Survey figures** are all-India figures, not Karnataka figures. The 55.9% figure is for women aged 15 to 49 who are not pregnant or breastfeeding.
- **Phone numbers (Where to get help):** call 104 and 108 yourself before sharing. The 104 line has been out of service for long periods before. The numbers are in `content.js` under `help`.
- **Recipes:** cook each one once before you share the site.
- **WIFS day** is normally Monday, but some places use another day. Ask the school.
- Do not add tablet doses, treatment advice, government logos or claims of government approval.
