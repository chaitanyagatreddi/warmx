# WarmX

## Purpose

WarmX is an internal weekly proof-of-work report for Reddit account warmup.

During a 30–45 day warmup, clients ask what work has been done while results are still taking time to show. WarmX gives them a dated weekly record instead of manual updates.

## Outputs

- Weekly client-facing report
- CSV export
- PDF export

## Report contents

Show, where data is available:

- account karma and karma change during the week
- account age and status
- posts made: subreddit, date, title, permalink, score, comment count
- comments made: subreddit, date, parent post, permalink, score, reply count
- active subreddits, derived from posts and comments
- weekly change in posts, comments and scores
- subreddits joined, if recorded
- upvotes given, if recorded
- shares or crossposts, if recorded
- temporary subreddit bans, if recorded

Removed or deleted posts and comments are out of scope for now.

## Data limitations

Public Reddit data alone cannot reliably provide:

- subreddits actually joined
- upvotes given by the account
- temporary subreddit bans
- inbox or modmail notifications
- private-community activity
- exact ordinary share count
- exact upvotes received
- private actions from before tracking began

Score is not an exact upvote count. Crossposts can be counted, but ordinary share clicks are not a dependable metric.

## Private-action capture

Two options are under consideration. Neither is decided.

### Manual log

The operator records Joined, Upvoted, Shared or Temporary ban, pastes the relevant link, and WarmX timestamps it.

For a temporary ban, record:

- subreddit
- start date
- duration
- reason, if shown in the notification

### Browser extension

The operator performs the Reddit action manually. The extension only logs the action, link and timestamp.

It must confirm the button state changed, not merely record a click.

## Data sources

No data source is final.

### Serper

Currently used for Reddit search and webpage scraping.

### FetchLayer and Monid

Documentation suggests public profile, post and comment data may be available.

### Composio

Provides managed Reddit OAuth and multiple connected accounts. Its catalog lists subscribed subreddits, user activity and inbox mentions.

### Zernio

Do not use for Reddit now. Its documentation says Reddit blocked its app, analytics stopped syncing and Reddit endpoints return `503 PLATFORM_DISABLED`.

### Cheaper API alternative

One cheaper alternative still needs to be identified and validated for:

- profile karma
- complete public post and comment history
- subreddit, timestamp, permalink, score, comment count and reply count
- pagination and historical limits
- credit definition and expiry
- rate limits
- reliability
- commercial-use terms
- structured fields versus scraped text

## Storage requirement

Store actual post and comment IDs, permalinks and timestamps from day one. Do not store only weekly counts.

Store daily snapshots so weekly changes can be calculated by diffing snapshots.
