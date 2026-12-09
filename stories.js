// Real-world rewrites (#/stories). Every fact comes from the company's own post, read on the date in `read`.
// `from` is the old language. `lessons` are lesson ids that explain the Rust idea behind the story (checked).
window.STORIES = [
  {
    id: 'anthropic',
    company: 'Anthropic',
    what: 'The Messages API',
    from: 'Python',
    group: 'python',
    why: 'API traffic grew roughly 1,800 times between early 2024 and fall 2026. The team wanted lower CPU use per request.',
    how: `<p>They first tried a small step: rewrite only the parser in Rust and call it from Python. It cut CPU use by about
      8% to 10%, which was not worth the extra cost, because every token crossed the Python/Rust border three times.
      So they rewrote the whole request path in Rust instead.</p>
      <p>The hard part was proving the new API behaved like the old one. The old Python API served as the reference: the
      team ran both on live traffic and compared the results. The Rust API passed about 98% of the tests, yet only about a
      quarter of the inputs matched on production traffic, so they kept fixing until the match rate reached 99.6%.</p>`,
    result: 'About 70% less CPU per request, more than 80% less memory per request, and about 20% faster median time to first token.',
    caveat: 'Claude wrote the first Rust version of the request path in about a week. The post says checking it, not writing it, was the bottleneck. More than 100 test assertions had been weakened during the port.',
    lessons: ['pyo3', 'testing-shipping'],
    source: ['Anthropic: Migrating our Messages API to Rust', 'https://www.anthropic.com/research/migrating-api-to-rust'],
    date: 'Nov 2026',
  },
  {
    id: 'posthog',
    company: 'PostHog',
    what: 'The feature flag service (the /flags endpoint)',
    from: 'Python (Django)',
    group: 'python',
    why: `The Django service needed about 300 pods to handle about 500,000 requests per minute (around $8k per month). It evaluated
      flag conditions inside database queries, and it had no good way to set time limits in the code.`,
    how: `<p>They wrote the service again from scratch in Rust. They also changed the design: conditions are now checked in
      memory instead of in SQL, and connection pooling moved into the Rust service, so PgBouncer is gone.</p>`,
    result: 'The same traffic runs on about 90 pods (around $2.8k per month, a 68% saving). The slowest 1% of requests (p99) went from 904 ms to 85 ms; the median from 21.7 ms to 11.8 ms.',
    caveat: 'The post does not say how much came from Rust and how much from the new design (in-memory checks, caching, no PgBouncer). It is also a company post without a described measuring method.',
    lessons: ['async', 'crates'],
    source: ['PostHog: How we made feature flags even faster and more reliable', 'https://posthog.com/blog/even-faster-more-reliable-flags'],
    date: 'Oct 2025',
  },
  {
    id: 'gitguardian',
    company: 'GitGuardian',
    what: 'The secret detection engine, which scans hundreds of gigabytes of code every day',
    from: 'Python',
    group: 'python',
    why: 'To cut infrastructure cost, and to be able to run the engine where there is no Python runtime.',
    how: `<p>The move was step by step, not a big switch. They moved the data types first, then one detector at a time, and
      the Rust code was already running in production with only some detectors. They used PyO3 to call Rust from Python.
      A switch in the code could send traffic to the old or the new engine, so they could always go back.</p>
      <p>One bug is a nice lesson for Python developers: the Rust code kept the GIL for the whole scan, so Python
      processes got no faster. One PyO3 call to release the GIL during long work fixed it, and the engine then ran four
      times as fast as with the bug.</p>`,
    result: 'About 3 times faster than the old Python engine.',
    caveat: 'Avoiding breaking changes caused most of the headaches. The team also says that subtle bugs between the two languages show up, even with PyO3.',
    lessons: ['pyo3', 'threads'],
    source: ['GitGuardian: How we migrated the heart of our platform to Rust', 'https://blog.gitguardian.com/how-we-migrated-the-heart-of-our-platform-to-rust'],
    date: 'Jun 2026',
  },
  {
    id: 'pydantic',
    company: 'Pydantic',
    what: 'The validation core of pydantic v2 (pydantic-core)',
    from: 'Python',
    group: 'python',
    why: 'Validation is slow work in pure Python, and every pydantic user pays for it.',
    how: `<p>Only the core moved to Rust. You still write normal Python models, and pydantic-core is a Rust library that Python
      imports, built with PyO3. This is the pattern from <a href="#/pyo3">lesson 25</a>.</p>`,
    result: 'In the 2022 announcement, benchmarks showed v2 between 4x and 50x faster than v1.9.1, and about 17x faster for a model with common fields.',
    caveat: 'These numbers come from the announcement article, written before v2 shipped, and from the project\'s own benchmarks. Treat the exact multiples as the best case.',
    lessons: ['pyo3', 'tours'],
    source: ['Pydantic: Introducing Pydantic v2', 'https://pydantic.dev/articles/pydantic-v2'],
    date: 'Jul 2022',
  },
  {
    id: 'discord',
    company: 'Discord',
    what: 'The Read States service, which tracks which messages each user has read',
    from: 'Go',
    group: 'other',
    why: 'Every few minutes the Go version had big latency spikes. The post blames the Go garbage collector.',
    how: `<p>They wrote the service again in Rust, in the hot path of the app. They tried to tune Go first, but changing GC
      settings did not help, and a smaller cache made the slowest requests slower.</p>`,
    result: 'No latency spikes. After profiling, Rust was better than the tuned Go version in latency, CPU and memory.',
    caveat: 'The post gives its results as charts. The team also said: "we don\'t think you should rewrite everything in rust just because". They ran on nightly Rust at the time, because async was not stable yet.',
    lessons: ['memory', 'shared'],
    source: ['Discord: Why Discord is switching from Go to Rust', 'https://discord.com/blog/why-discord-is-switching-from-go-to-rust'],
    date: 'Feb 2020',
  },
  {
    id: 'figma',
    company: 'Figma',
    what: 'The part of the multiplayer server that is sensitive to speed',
    from: 'TypeScript (Node.js)',
    group: 'other',
    why: 'One slow operation could block the whole single-threaded worker, and part of the slowness came from garbage collection.',
    how: `<p>They did <b>not</b> rewrite everything. The network code stayed in Node.js, and only the performance-critical work
      moved to a Rust child process for each document. They kept the Rust small and simple on purpose, for example by using
      one event loop to stay away from hard borrow-checker problems.</p>`,
    result: 'Serialization became more than 10x faster, so even the worst case is fast enough.',
    caveat: 'In 2018 Rust still had rough edges: two Rust compression libraries had subtle bugs that could lose data, so they used a C library instead.',
    lessons: ['ownership', 'result'],
    source: ['Figma: Rust in production at Figma (archived copy)', 'https://madebyevan.com/figma/rust-in-production-at-figma/'],
    date: 'May 2018',
  },
  {
    id: 'cloudflare',
    company: 'Cloudflare',
    what: 'FL, the main request-handling system, rewritten as FL2',
    from: 'LuaJIT (FL1)',
    group: 'other',
    why: 'The old system spent time converting data between languages. Rust also gives memory safety checks at compile time.',
    how: `<p>The new FL2 is written fully in Rust. The move was gradual: FL2 could hand any request it could not handle
      back to the old FL1, and a test system sent thousands of end-to-end test requests to both and compared them.</p>`,
    result: 'FL2 uses half the CPU and less than half the memory of FL1, with fewer crashes.',
    caveat: 'This is from InfoQ\'s report on Cloudflare\'s post, not from Cloudflare\'s own page. It gives no numbers for the crash drop.',
    lessons: ['enums', 'traits'],
    source: ['InfoQ: Cloudflare rewrites its core proxy in Rust', 'https://www.infoq.com/news/2025/10/cloudflare-rust-proxy'],
    date: 'Oct 2025',
  },
];
