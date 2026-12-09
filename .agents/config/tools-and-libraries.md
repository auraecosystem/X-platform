> ## Documentation Index
> Fetch the complete documentation index at: https://docs.x.com/llms-full.txt
> Use this file to discover all available pages before exploring further.

# Tools & Libraries

> Official X API SDKs in Python, TypeScript, Java, and C#, CLI tools like xurl, the API playground server, MCP servers for AI agents, and community libraries.

Speed up your development with official SDKs, CLI tools, AI agent integrations, and community libraries.

***

## Official SDKs (XDKs)

Client libraries for the X API v2, generated from the OpenAPI spec with auth, pagination, and streaming built in.

> [card] [Python](https://docs.x.com/xdks/python/overview.md)
>
> `pip install xdk` · Python 3.8+

> [card] [TypeScript](https://docs.x.com/xdks/typescript/overview.md)
>
> `npm install @xdevplatform/xdk` · Node.js 18+

> [card] [Java](https://docs.x.com/xdks/java/overview.md)
>
> `com.x:xdk` · Java 8+

> [card] [C# / .NET](https://docs.x.com/xdks/csharp/overview.md)
>
> `dotnet add package XDevPlatform.Xdk` · .NET 8+ / .NET Framework 4.7.2+

### Quick start

> [tab] Python
>
> ```bash theme={null}
> pip install xdk
> ```
>
> ```python theme={null}
> import os
> from xdk import Client
>
> client = Client(bearer_token=os.environ["X_BEARER_TOKEN"])
>
> for page in client.posts.search_recent(query="from:XDevelopers", max_results=10):
>     if page.data:
>         print(page.data[0].text)
>     break
> ```
>
> [Full Python guide](https://docs.x.com/xdks/python/overview.md)

> [tab] TypeScript
>
> ```bash theme={null}
> npm install @xdevplatform/xdk
> ```
>
> ```typescript theme={null}
> import { Client } from '@xdevplatform/xdk';
>
> const client = new Client({ bearerToken: process.env.X_BEARER_TOKEN });
> const userResponse = await client.users.getByUsername('XDevelopers');
> console.log(userResponse.data?.username);
> ```
>
> [Full TypeScript guide](https://docs.x.com/xdks/typescript/overview.md)

> [tab] Java
>
> ```xml theme={null}
> <dependency>
>   <groupId>com.x</groupId>
>   <artifactId>xdk</artifactId>
>   <version>0.1.2</version>
> </dependency>
> ```
>
> ```java theme={null}
> import com.x.xdk.XClient;
>
> XClient client = XClient.builder()
>     .bearerToken(System.getenv("X_BEARER_TOKEN"))
>     .build();
>
> var response = client.users().getByUsername("XDevelopers");
> System.out.println(response.getData());
> ```
>
> [Full Java guide](https://docs.x.com/xdks/java/overview.md)

> [tab] C#
>
> ```bash theme={null}
> dotnet add package XDevPlatform.Xdk
> ```
>
> ```csharp theme={null}
> using System;
> using Xdk;
>
> using var client = new XClient(new XClientOptions
> {
>     BearerToken = Environment.GetEnvironmentVariable("X_BEARER_TOKEN"),
> });
>
> var response = await client.Users.GetByUsernameAsync("XDevelopers");
> Console.WriteLine(response.Data);
> ```
>
> [Full C# guide](https://docs.x.com/xdks/csharp/overview.md)

***

## Developer tools

> [card] [xurl](https://docs.x.com/tools/xurl.md)
>
> `curl`-like CLI for the X API with built-in OAuth 2.0, OAuth 1.0a, and app-only authentication.

> [card] [Chat XDK](https://docs.x.com/xchat/chat-xdk/overview.md)
>
> Client-side encryption, key management, and signing toolkit for X Chat in Python, TS, Java, C#, Ruby, Go, and Rust.

> [card] [Postman Collection](https://www.postman.com/xapidevelopers/x-api-public-workspace/collection/34902927-2efc5689-99c6-4ab6-8091-996f35c2fd80)
>
> Interactive API testing for X API v2 endpoints.

> [card] [API Playground](https://docs.x.com/tools/playground)
>
> Local mock server for testing X API v2 endpoints without spending credits.

> [card] [Agent Resources](https://docs.x.com/tools/ai.md)
>
> XMCP, `llms.txt`, `skill.md`, docs MCP server, and resources for AI-powered development.

> [card] [XDK Generator](https://github.com/xdevplatform/xdk)
>
> Open-source Rust code generator powering all four official XDKs.

### Other tools

| Tool | Description |
| :- | :- |
| [OpenAPI Spec](https://api.x.com/2/openapi.json) | Machine-readable X API v2 specification |
| [twitter-text](https://github.com/twitter/twitter-text) | Parse and validate post text and character counts |
| [Embed Generator](https://publish.x.com/#) | Build embeddable posts, timelines, or buttons for your site |

***

## Community libraries

Community-maintained libraries with X API v2 support. Check each library's documentation for current coverage.

> [tab] Python
>
> | Library | Description |
> | :- | :- |
> | [tweepy](https://github.com/tweepy/tweepy) | Popular Python library with v2 support |
> | [twarc](https://twarc-project.readthedocs.io/) | CLI and library for data collection |
> | [python-twitter](https://github.com/sns-sdks/python-twitter) | Simple Python wrapper |
> | [TwitterAPI](https://github.com/geduldig/TwitterAPI) | Minimal Python wrapper |

> [tab] JavaScript/TypeScript
>
> | Library | Description |
> | :- | :- |
> | [node-twitter-api-v2](https://github.com/PLhery/node-twitter-api-v2) | Strongly-typed, full-featured Node.js client |
> | [twitter.js](https://github.com/twitterjs/twitter.js) | Object-oriented Node.js library |
> | [twitter-v2](https://github.com/HunterLarco/twitter-v2) | Async client library |

> [tab] Go
>
> | Library | Description |
> | :- | :- |
> | [go-twitter](https://github.com/g8rswimmer/go-twitter) | Go library for v2 API |
> | [gotwi](https://github.com/michimani/gotwi) | Go wrapper for v2 |
> | [twitter-stream](https://github.com/Fallenstedt/twitter-stream) | Filtered stream wrapper |

> [tab] Java/Kotlin
>
> | Library | Description |
> | :- | :- |
> | [twittered](https://github.com/redouane59/twittered) | Java client for v2 |
> | [twitter4j-v2](https://github.com/takke/twitter4j-v2) | Twitter4J v2 wrapper |
> | [KTweet](https://github.com/ChromasIV/KTweet) | Kotlin v2 library |
> | [Tweedle](https://github.com/tyczj/Tweedle) | Kotlin Android library |

> [tab] PHP
>
> | Library | Description |
> | :- | :- |
> | [twitter-api-v2-php](https://github.com/noweh/twitter-api-v2-php) | PHP v2 client |
> | [bird-elephant](https://github.com/danieldevine/bird-elephant) | PHP v2 library |
> | [twitteroauth](https://github.com/abraham/twitteroauth) | Popular OAuth library |

> [tab] Ruby
>
> | Library | Description |
> | :- | :- |
> | [tweetkit](https://github.com/julianfssen/tweetkit) | Ruby v2 client |
> | [twitter\_oauth2](https://github.com/nov/twitter_oauth2) | OAuth 2.0 library |
> | [omniauth-twitter2](https://github.com/unasuke/omniauth-twitter2) | OmniAuth strategy |

> [tab] Other
>
> | Language | Library |
> | :- | :- |
> | **C#/.NET** | [Tweetinvi](https://github.com/linvi/tweetinvi), [LinqToTwitter](https://github.com/JoeMayo/LinqToTwitter) |
> | **Rust** | [twitter-v2](https://github.com/jpopesculian/twitter-v2-rs) |
> | **Swift** | [Twift](https://github.com/daneden/Twift/), [TwitterAPIKit](https://github.com/mironal/TwitterAPIKit) |
> | **R** | [academictwitteR](https://github.com/cjbarrie/academictwitteR) |
> | **PowerShell** | [BluebirdPS](https://github.com/thedavecarroll/BluebirdPS) |

> [!NOTE]
>
> Community libraries are not maintained by X. Check their repositories for support and current status.

***

## Code samples

* [XDK Code Samples Repo](https://github.com/xdevplatform/samples) — Runnable examples using the official XDKs
* [X API v2 Sample Code](https://github.com/xdevplatform/Twitter-API-v2-sample-code) — Standalone HTTP examples across languages
* [X Developer GitHub](https://github.com/xdevplatform) — Official repositories and developer tools

***

## X Ads API libraries

For tools and libraries specific to the X Ads API, see the [Ads API tools and libraries](https://docs.x.com/x-ads-api/tools-and-libraries.md) page.
