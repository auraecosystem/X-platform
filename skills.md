---
name: x
description: "Use when building applications that access X data: searching
  posts, managing user relationships, streaming real-time data, publishing
  content, or analyzing trends. Agents should reach for this skill when working
  with REST API endpoints, authentication, rate limits, query operators, SDKs,
  or troubleshooting API errors."
metadata:
  mintlify-proj: x
  version: "1.0"
---

# X API Skill

## Product summary

The X API provides programmatic access to X's public conversation through modern REST endpoints. Agents use it to search posts, retrieve user data, manage relationships, stream real-time content, publish posts, and analyze trends. The API uses pay-per-usage pricing with no commitments. Key entry points: Bearer Token authentication (app-only) or OAuth 2.0 (user context). Official SDKs available for Python (`xdk`), TypeScript (`@xdevplatform/xdk`), Java (`com.x:xdk`), and C# (`XDevPlatform.Xdk`). Primary documentation: https://docs.x.com/x-api/introduction

## When to use

Reach for this skill when:

- **Searching posts**: Building brand monitoring, trend analysis, or research tools using recent (7-day) or full-archive search
- **User operations**: Looking up profiles, managing follows/blocks/mutes, or retrieving user timelines
- **Real-time streaming**: Setting up filtered streams with rules to receive posts matching criteria in near real-time
- **Publishing content**: Creating, editing, or deleting posts programmatically
- **Data retrieval**: Fetching posts, spaces, lists, direct messages, or trends with specific fields and expansions
- **Rate limit issues**: Debugging 429 errors, implementing backoff, or optimizing request patterns
- **Authentication problems**: Troubleshooting 401/403 errors or migrating between OAuth methods
- **SDK integration**: Using official client libraries to simplify pagination, streaming, or error handling

## Quick reference

### Authentication methods

| Method | Use case | Access |
|--------|----------|--------|
| Bearer Token (app-only) | Public data access, no user context needed | All developers |
| OAuth 2.0 Authorization Code + PKCE | User-context requests, user authorization required | New apps (OAuth 1.0a deprecated) |
| OAuth 1.0a | Legacy user-context requests | Existing apps only, retiring Jan 31, 2027 |

### Core endpoints

| Resource | Endpoint | Method | Description |
|----------|----------|--------|-------------|
| User lookup | `/2/users/by/username/{username}` | GET | Get user by username |
| Post search (recent) | `/2/tweets/search/recent` | GET | Search last 7 days |
| Post search (archive) | `/2/tweets/search/all` | GET | Search complete history |
| Filtered stream | `/2/tweets/search/stream` | GET | Real-time post stream |
| Stream rules | `/2/tweets/search/stream/rules` | POST/GET | Manage stream filters |
| Create post | `/2/tweets` | POST | Publish a post |
| Get posts | `/2/tweets` | GET | Retrieve posts by ID |

### Query operators (search)

```
from:username          # Posts by user
to:username            # Replies to user
#hashtag               # Posts with hashtag
@mention               # Posts mentioning user
"exact phrase"         # Exact phrase match
has:images             # Posts with images
has:videos             # Posts with videos
has:links              # Posts with links
lang:en                # Posts in language
-is:retweet            # Exclude retweets
-is:reply              # Exclude replies
is:verified            # Posts by verified users
url:domain.com         # Posts with specific URL
```

### Rate limit headers

Every response includes:

```
x-rate-limit-limit: 900          # Max requests in window
x-rate-limit-remaining: 847      # Requests left
x-rate-limit-reset: 1705420800   # Unix timestamp when window resets
```

### Common HTTP status codes

| Code | Meaning | Action |
|------|---------|--------|
| 200 | Success | Parse response normally |
| 201 | Created | Resource created (POST) |
| 400 | Bad Request | Check query syntax, required params |
| 401 | Unauthorized | Verify Bearer Token or OAuth credentials |
| 403 | Forbidden | Check app permissions, IP allowlist |
| 404 | Not Found | Resource doesn't exist or deleted |
| 429 | Rate Limited | Check `x-rate-limit-reset`, implement backoff |
| 500-504 | Server Error | Wait and retry with exponential backoff |

## Decision guidance

### When to use search vs. filtered stream

| Aspect | Recent Search | Full-Archive Search | Filtered Stream |
|--------|---------------|-------------------|-----------------|
| **Time range** | Last 7 days | All history (2006+) | Real-time ongoing |
| **Access** | All developers | Pay-per-use/Enterprise | All developers |
| **Latency** | Immediate | Immediate | ~10 seconds |
| **Use case** | Quick lookups, recent trends | Historical analysis, research | Continuous monitoring |
| **Query limit** | 512 chars (4,096 Enterprise) | 1,024 chars (4,096 Enterprise) | 1,000 rules × 2,048 chars each |

### When to use Bearer Token vs. OAuth 2.0

| Aspect | Bearer Token (App-only) | OAuth 2.0 User Context |
|--------|-------------------------|------------------------|
| **User context** | No—public data only | Yes—acts on behalf of user |
| **Setup** | Simple, one token | Requires user authorization flow |
| **Scopes** | N/A | Specific scopes required |
| **Use case** | Public search, monitoring | Publishing, DMs, user-specific data |
| **Recommended for** | New apps | New apps requiring user actions |

### When to use SDK vs. raw HTTP

| Aspect | Official SDK | Raw HTTP (cURL/requests) |
|--------|-------------|-------------------------|
| **Pagination** | Automatic iteration | Manual token handling |
| **Streaming** | Event listeners, async iteration | Manual connection management |
| **Auth** | Automatic header injection | Manual header construction |
| **Error handling** | Built-in retry logic | Manual implementation |
| **Use case** | Production apps | Testing, simple scripts, learning |

## Workflow

### 1. Make your first request

1. **Get credentials**: Navigate to [Developer Console](https://console.x.com), create an app, copy Bearer Token
2. **Choose endpoint**: Start with user lookup, post lookup, or recent search
3. **Construct request**: Use cURL or HTTP client with `Authorization: Bearer $TOKEN` header
4. **Parse response**: Extract data from `data` field; check for `errors` array even in 200 responses
5. **Handle errors**: Check HTTP status code and error `type` field; implement retry logic for 429/5xx

### 2. Search posts

1. **Build query**: Combine operators (keywords, `from:`, `has:images`, `lang:`, etc.) into single query string
2. **Request fields**: Add `tweet.fields=created_at,public_metrics` to get additional data
3. **Add expansions**: Use `expansions=author_id` to include related objects (e.g., user data)
4. **Paginate**: Use `pagination_token` from response to fetch next page
5. **Monitor rate limits**: Check `x-rate-limit-remaining` header; stop if approaching 0

### 3. Set up filtered stream

1. **Create rules**: POST to `/2/tweets/search/stream/rules` with rule objects (`{"value": "from:username"}`)
2. **Verify rules**: GET `/2/tweets/search/stream/rules` to confirm rules are active
3. **Connect to stream**: GET `/2/tweets/search/stream` and hold connection open
4. **Parse stream**: Read JSON objects line-by-line as they arrive
5. **Handle disconnections**: Implement automatic reconnect with exponential backoff; check for full-buffer lag

### 4. Publish a post

1. **Prepare payload**: Create JSON with `text` field (required); add `media`, `reply_settings`, etc. as needed
2. **Authenticate**: Use OAuth 2.0 user context (Bearer Token insufficient for publishing)
3. **POST to endpoint**: Send to `/2/tweets` with `Content-Type: application/json`
4. **Check response**: Verify 201 status; extract `data.id` for the new post
5. **Handle errors**: Check for validation errors (blank text, media issues, rate limits)

### 5. Use an SDK (recommended for production)

1. **Install**: `pip install xdk` (Python), `npm install @xdevplatform/xdk` (TypeScript), etc.
2. **Initialize client**: Pass Bearer Token or OAuth credentials to Client constructor
3. **Call methods**: Use typed methods like `client.posts.search_recent(query="...")` 
4. **Iterate results**: SDKs handle pagination automatically; use `for page in client.posts.search_recent(...)`
5. **Handle errors**: SDK wraps HTTP errors; catch exceptions and check error details

## Common gotchas

- **Missing Bearer Token**: Verify token is copied correctly from Developer Console; tokens don't include "Bearer" prefix—add it in header
- **Query syntax errors**: Operators must be exact (`from:` not `from =`); phrases need quotes; test queries in console first
- **Rate limit surprises**: Each endpoint has different limits; check docs for specific endpoint; implement exponential backoff (2^n seconds)
- **Partial errors in batch requests**: A 200 response may include both `data` and `errors` arrays; always check both
- **Protected accounts**: Posts from protected accounts only visible with user authorization; search won't return them with app-only auth
- **Stream disconnections expected**: Streams disconnect regularly; implement automatic reconnect; don't treat as fatal error
- **Field/expansion confusion**: Use `fields` for object properties, `expansions` to include related objects; both are query parameters
- **OAuth 1.0a deprecated**: New apps must use OAuth 2.0; existing apps can migrate without re-authorization using token exchange
- **IP allowlist blocking**: 403 errors with "client IP not allowed" mean account has IP allowlist; add your IP in Developer Console settings
- **Streaming rule limits**: Filtered stream supports max 1,000 rules; each rule max 2,048 characters; check current count before adding

## Verification checklist

Before submitting work with X API:

- [ ] Authentication method matches endpoint requirements (Bearer Token for public, OAuth 2.0 for user context)
- [ ] Query syntax is valid (operators exact, phrases quoted, special characters escaped)
- [ ] Response parsing handles both `data` and `errors` fields
- [ ] Rate limit headers checked; backoff implemented for 429 errors
- [ ] Streaming connections include reconnection logic with exponential backoff
- [ ] Fields and expansions requested match actual data needs (not over-fetching)
- [ ] Error responses logged with full context (endpoint, status code, error type, request details)
- [ ] Pagination tokens used correctly; no infinite loops on empty pages
- [ ] Bearer Token and OAuth credentials stored securely (environment variables, not hardcoded)
- [ ] Tested with actual API (not just documentation examples)

## Resources

**Comprehensive navigation**: https://docs.x.com/llms.txt

**Critical documentation pages**:
- [Make Your First Request](https://docs.x.com/make-your-first-request) — Quickstart with cURL and code examples
- [Search Posts](https://docs.x.com/x-api/posts/search/introduction) — Query operators and search endpoints
- [Response Codes & Errors](https://docs.x.com/x-api/fundamentals/response-codes-and-errors) — HTTP status codes and troubleshooting

---

> For additional documentation and navigation, see: https://docs.x.com/llms.txt
