<img src="extension/icons/128.png" width="96" alt="View Counts for X Home icon">

# View Counts for X Home

See post views next to the Like button in the **For You** and **Following** feeds on [X Home](https://x.com/home). Hover over a count or focus it with Tab to see the exact number. Press Esc to close the tooltip.

![X post action row with 3.5K views beside 169 likes](docs/preview.png)

[Download the latest ZIP](https://github.com/krongggggg/x-home-views/releases/latest/download/x-home-views.zip) · [Privacy policy](PRIVACY.md) · [Report an issue](https://github.com/krongggggg/x-home-views/issues)

## Install from GitHub

1. Download and unzip the release. Keep the extracted folder somewhere permanent.
2. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
3. Click **Load unpacked** and select the folder containing `manifest.json`. If you cloned this repository, select the `extension` directory.
4. Sign in to X and reload any open Home tabs.

To update a manual installation, replace the files in that folder, click the extension’s reload button in Chrome, and refresh X Home. Enable only one copy at a time.

## What to expect

- A count such as **3.5K** can mean **3,456 views**. The tooltip shows the exact value X supplied when the post loaded.
- Reposts show the original post’s count. Quote posts show the count for the post containing the quote.
- If X provides zero, the extension shows 0. If X omits the count or the extension cannot match the post ID, it leaves the space empty.
- Individual post pages, search results and profiles keep their usual layout.

## How it works

X changes screens without reloading the tab. A content script runs on `https://x.com/*` to detect navigation, then displays counts only on `/home`. It matches a post’s permalink to data in X’s React component tree. Changes to X’s internal data or layout can affect compatibility.

All processing happens in the open tab. The extension makes no extra network requests, saves no post data and uses no cookies.

## Development

No build is required to install the extension. For tests and packaging, use Node.js 24 or later, npm and zip.

```sh
npm ci
npm test
npm run package
```

The tests cover English number formatting, pointer and keyboard interaction, navigation, reposts, recycled timeline cells and missing counts. The package command writes `x-home-views.zip` with only the runtime files.

## License

[MIT](LICENSE). This independent project has no affiliation with X Corp. The X name and trademarks belong to their respective owners.
