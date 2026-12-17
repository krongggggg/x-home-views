# View Counts for X Home

## Description

See how many views a post has without opening it. View Counts for X Home adds a small chart and a number next to the Like button in your For You and Following feeds on X (Twitter).

• Hover over the chart or number to see the exact count. For example, 3.5K can expand to 3,456 views.
• Use Tab to focus the count and Esc to dismiss the tooltip.
• Keep scrolling. New posts get counts as they load.
• For reposts, you see the original post’s count.

After installing, sign in to X and reload your Home tab. No extra account or setup is needed. This extension works only on the Home timeline. It skips posts when X supplies no count and leaves individual post pages unchanged.

The extension reads the numbers X has already loaded in the current tab. It makes no extra network requests, stores no personal data, and includes no tracking.

This is an independent open-source extension with no affiliation to X Corp.

## Single purpose

Display the view count supplied by X next to the Like button on each eligible post in the X Home timeline.

## Site access

X switches pages without reloading the tab. The content script runs on https://x.com/* so it can detect navigation to Home. On Home it reads post links, matches post IDs to counts already present in the page, and adds the corresponding numbers. It removes the counts when the user leaves Home. All processing stays in the tab.

## Review instructions

1. Install the extension. Use a reviewer account to sign in to X. The extension has no separate account or login.
2. Open or reload https://x.com/home. In For You and Following, look for a bar chart beside Like.
3. Hover over a count or focus it with Tab to see the exact number in English. Press Esc to dismiss the tooltip.
4. Scroll to load new posts. Some posts have no count in the page data and are skipped.
5. Open a post and return to Home. The extension only shows counts on Home.
