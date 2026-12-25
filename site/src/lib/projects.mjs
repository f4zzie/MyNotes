// Projects shown on /projects, the homepage and each case study (/projects/<slug>/).
//
// Statements come from each project's own repository (README, docs/, tests and release notes) as
// of 24 December 2026. Those that a review questioned were checked against the code the next day.
// Keep `status` honest when a project changes, and never describe planned work as
// done: each entry has a `limits` list, whose lines say whether something is not implemented,
// only partly enforced or not tested. site.test.mjs keeps disproved claims from coming back.
//
// statusState drives the status marker: working | complete | prototype | in-progress | contribution

export const PROJECT_GROUPS = [
  { key: "security", label: "Security engineering", blurb: "Tools that test, detect or reason about attacks, each with a written threat model or release status." },
  { key: "apps", label: "Applications", blurb: "Working applications with the security controls designed in and tested." },
  { key: "systems", label: "Systems and tooling", blurb: "A compiler, an installer and an upstream contribution." },
];

export const PROJECTS = [
  {
    slug: "apisec",
    name: "APIsec",
    kind: "Security tool",
    group: "security",
    repo: "https://github.com/f4zzie/apisecurity",
    summary:
      "Self-hosted API reconnaissance and inventory platform. Discovers endpoints from crawling, JavaScript, OpenAPI, Postman, HAR and Burp, records provenance for each one, and checks its own requests to a target against one deny-by-default scope policy.",
    stack: ["Python", "FastAPI", "Go", "React"],
    status: "Reconnaissance and inventory work; vulnerability checks are planned, not implemented.",
    statusState: "working",
    featured: true,
    licence: "Apache-2.0",
    shots: [
      { src: "/projects/apisec/dashboard.webp", width: 1440, height: 1000, alt: "APIsec dashboard: discovered endpoints, validated endpoints and coverage figures for a sample project, a chart of how endpoints were found, and a table of recent scans.", caption: "Dashboard with sanitised sample data. Reconnaissance coverage is shown apart from security testing, which reads not run." },
    ],
    problem:
      "An API assessment starts with an inventory, and the endpoints hide in many places: crawled pages, JavaScript bundles, OpenAPI files, Postman collections and HAR or Burp captures. A tool that gathers them sends traffic on its operator's behalf and reads hostile content, so it can become a weapon or a target in its own right.",
    objectives: [
      "Merge endpoints from independent sources into one inventory that keeps the provenance of every entry.",
      "Contact targets only under a recorded authorisation and an explicit scope.",
      "Treat every response, document and external tool as hostile.",
    ],
    architecture: {
      text: "Python owns orchestration, policy and persistence; Go owns probing, crawling and process supervision; the two talk over versioned JSONL contracts. A CLI, a REST API and a React dashboard drive the same backend services. Storage runs on SQLite or PostgreSQL, the queue in process or on Redis, and objects on the filesystem or S3-compatible storage.",
      flow: ["CLI / REST / dashboard", "Application services", "Scan orchestrator", "Endpoint pipeline", "Inventory with provenance"],
    },
    decisions: [
      { title: "One scope policy for traffic to targets", body: "The native crawler, the scope proxy and the Go worker apply the same deny-by-default ScopePolicy, and exclusions override inclusions. Passive sources (gau, waybackurls, subfinder) are the exception: they query public datasets about the target, over the host's own network and not through the policy." },
      { title: "Check the address inside the socket connect", body: "The resolved address is validated on the connection actually dialled, so a second DNS answer (rebinding) is checked again. The Python client and proxy refuse a mixed public and private answer whole; the Go worker checks each address as it dials it." },
      { title: "Authorisation before planning", body: "A scan cannot be planned until the project records an authorisation statement and an explicit scope." },
      { title: "Say what it does not do", body: "Security testing is not implemented. Every scan and report says so, and the contracts for future test cases are reserved and versioned but nothing executes them." },
    ],
    security: [
      ["SSRF into loopback, private ranges or cloud metadata", "Special-purpose ranges blocked by default; metadata addresses blocked even when a range is explicitly included"],
      ["Redirect out of scope or credential leak on redirect", "Redirects followed manually with a scope check per hop; credentials dropped on origin change"],
      ["External tool bypasses the proxy or reads host secrets", "Scrubbed environment always. Where the host has bubblewrap and the Go worker: hidden home, root and temporary folders, and a network namespace whose only route is the scope proxy. Otherwise the tool runs without them and the scan records the limitation"],
      ["Command injection through target-derived text", "Argument arrays only, no shell; option-like and control-character arguments refused"],
      ["Malicious import (YAML tags, alias bombs, XXE, remote $ref)", "Safe loader, size and depth bounds, DTDs rejected, remote references never fetched, Postman scripts never run"],
      ["Destructive requests", "APIsec's own requests use safe methods and never DELETE. The scope proxy refuses unsafe methods over plain HTTP, but cannot see the method inside an HTTPS tunnel"],
      ["Cross-project access (IDOR) and role escalation", "Project taken from the URL and role from the database; object ids checked against the project; no self-promotion"],
    ],
    securityNote: "Each threat in the repository's threat model names the test that covers it.",
    implementation: [
      "Typer CLI, REST API under /api/v1 and a React dashboard over the same services.",
      "Scan profiles with checkpoints and cancellation; request budgets, rate limits, response and decompression caps.",
      "Configured credentials stored as references or ciphertext; secrets redacted from discovered events and evidence and again in reports; scrypt password hashing. Uploaded import files are kept as they were uploaded.",
      "Docker Compose deployment with PostgreSQL, Redis and S3-compatible storage, or a single process with SQLite.",
    ],
    challenges: [
      { title: "DNS rebinding", body: "A check on the hostname alone can be raced by a second DNS answer. Moving the check into the connect call means the address that is dialled is the address that was allowed." },
      { title: "Path exclusions inside TLS", body: "A proxy cannot see the path of a tunnelled HTTPS request, so it refuses CONNECT to any host that has a path exclusion instead of guessing." },
    ],
    limits: [
      "Not implemented: security testing. APIsec performs reconnaissance and inventory only and never produces findings.",
      "Not redacted: an uploaded HAR, Burp or other import is stored whole and unencrypted by the application, including any cookies and tokens in it. Only what is extracted from it is redacted, so remove secrets before uploading.",
      "Partly enforced: passive tools use the host network outside the scope policy, and some optional tools have only their inputs checked.",
      "Partly enforced: the per-tool network sandbox needs bubblewrap and the Go worker, and is not available inside the provided containers.",
      "Partly enforced: method rules, DELETE included, do not reach inside HTTPS tunnels used by external tools and browser pages.",
    ],
    evidence: [
      { label: "Threat model", href: "https://github.com/f4zzie/apisecurity/blob/main/docs/threat-model.md" },
      { label: "Architecture", href: "https://github.com/f4zzie/apisecurity/blob/main/docs/architecture.md" },
    ],
  },
  {
    slug: "purple-team-platform",
    name: "Purple Team Detection Validation Platform",
    shortName: "Purple Team Platform",
    kind: "Detection engineering",
    group: "security",
    repo: "https://github.com/f4zzie/purple-team-platform",
    summary:
      "Answers whether a behaviour run in a lab was detected, how fast, and if not, which link in the chain broke: telemetry, rule or alert. A miss can become a Sigma rule draft for review, which a second run can test.",
    stack: ["Python", "FastAPI", "React", "Go agent", "Sigma"],
    status: "Prototype (0.2.0.dev1): tested end to end, not yet used in daily operation or on Windows hosts.",
    statusState: "prototype",
    featured: false,
    licence: "Apache-2.0",
    shots: [
      { src: "/projects/purple-team/overview.webp", width: 1360, height: 860, alt: "Overview screen with synthetic data: the share of expectations detected, a bar breakdown of where detection broke, and lists of items that need attention.", caption: "Overview with synthetic demo data." },
      { src: "/projects/purple-team/run-telemetry-missing.webp", width: 1360, height: 860, alt: "A run of the LSASS memory access simulation judged telemetry missing: the timeline shows execution succeeded but the telemetry, rule and alert steps were not reached.", caption: "A run where collection, not the rule, failed: the verdict says so instead of calling it a miss." },
      { src: "/projects/purple-team/rule-bench.webp", width: 1360, height: 860, alt: "Rule bench listing Sigma rule matches against stored events, with the matching condition and field values for each event.", caption: "The rule bench explains each Sigma decision." },
    ],
    problem:
      "Purple-team exercises often end with 'did we see it?' and no clear answer when the answer is no. The reason matters: missing telemetry, a missing rule, a rule that did not match and a SIEM that never raised the alert need four different fixes.",
    objectives: [
      "Declare for each simulation the telemetry it must leave and the detection that must follow.",
      "Judge every expectation with evidence, and keep weak evidence (host and time only) apart from detections.",
      "Turn a miss into a reviewed rule draft, then measure whether the draft helped.",
    ],
    architecture: {
      text: "A FastAPI backend with SQLAlchemy stores simulations, runs, events and alerts. A correlation engine judges each expectation and a Sigma evaluator explains each decision. A React interface shows coverage on an ATT&CK matrix. A small Go agent runs approved discovery tests on a lab host.",
      flow: ["Simulation", "Run (synthetic, manual, agent)", "Telemetry + SIEM alerts", "Correlation", "Verdict with evidence", "Reviewed rule draft"],
    },
    decisions: [
      { title: "Twelve verdicts instead of hit or miss", body: "Detected, detected late, missed (no rule, rule failed, alert not raised), telemetry partial or missing, possibly detected, prevented, insufficient evidence, execution failed and not executed." },
      { title: "An alert must be tied to the run", body: "An alert counts as a detection only if it links to the run by more than host and time; a host-and-time match is shown as 'possibly detected' and never counted." },
      { title: "Refuse what cannot be evaluated", body: "The Sigma evaluator refuses rules that use features it does not support (aggregations, correlation rules, look-around) at import, instead of silently passing them." },
    ],
    security: [
      ["Server used to push commands to lab hosts", "No message has a field for a command; the server cannot send one"],
      ["A test runs where or when nobody approved it", "The host owner places the definition and its digest on the host and switches execution on; an administrator signs an authorisation for host, technique and time"],
      ["Accidental execution", "Dry run by default; Atomic Red Team tests are imported as descriptions only, without commands"],
    ],
    implementation: [
      "32 simulations for 13 tactics, 51 unmodified SigmaHQ rules, ATT&CK Enterprise 20.1 and descriptions of 1,950 Atomic Red Team tests.",
      "Imports Sysmon, Windows, auditd, Wazuh and mapped JSON logs; can pull from a Wazuh indexer.",
      "ATT&CK matrix, snapshots, Navigator layers, campaign comparison, and reports in HTML, JSON and CSV.",
    ],
    challenges: [
      { title: "Silence is ambiguous", body: "A rule's silence looks the same as a gap in the imported SIEM archive. The platform reports 'insufficient evidence' or 'telemetry missing' rather than claiming a miss it cannot prove." },
    ],
    limits: [
      "Partly implemented: rule drafts follow fixed patterns, and some behaviours get only written advice.",
      "Not tested: the Windows agent compiles but has never been run; Sysmon parsing was tested with SigmaHQ's published events, not a live host.",
      "Tested narrowly: the Wazuh lookup was tried with Wazuh 4.14.12 and one Linux host, not an existing installation.",
      "Tested narrowly: agent execution was tried only with harmless programs on Linux.",
    ],
    evidence: [
      { label: "Release status", href: "https://github.com/f4zzie/purple-team-platform/blob/main/docs/RELEASE_STATUS.md" },
      { label: "Limitations", href: "https://github.com/f4zzie/purple-team-platform/blob/main/docs/LIMITATIONS.md" },
      { label: "Security", href: "https://github.com/f4zzie/purple-team-platform/blob/main/docs/SECURITY.md" },
    ],
  },
  {
    slug: "vulnerability-detection-platform",
    name: "Vulnerability-to-Detection Intelligence Platform",
    shortName: "Vulnerability-to-Detection",
    kind: "Detection engineering",
    group: "security",
    repo: "https://github.com/f4zzie/vulnerability-detection-platform",
    summary:
      "For each finding in a vulnerability report: what an exploit would look like in the logs, which telemetry records it, and which Sigma rule would detect it. Measures its own rules and publishes the misses.",
    stack: ["Python", "FastAPI", "React", "Sigma", "networkx"],
    status: "Limited beta candidate, pending security review; not for production decisions without your own tests.",
    statusState: "prototype",
    featured: false,
    licence: "Apache-2.0",
    shots: [
      { src: "/projects/vulnerability-detection/overview.webp", width: 1440, height: 900, alt: "Overview of findings judged by detectability, with a matrix of criticality against detection status and a list of telemetry worth adding.", caption: "Overview: findings sorted by whether current telemetry could detect them." },
      { src: "/projects/vulnerability-detection/not-detectable.webp", width: 1440, height: 900, alt: "A finding marked not detectable with current telemetry, listing the observable behaviours and which log source would supply each missing field.", caption: "'Not detectable with current telemetry' is a valid answer, with the missing source named." },
      { src: "/projects/vulnerability-detection/missed-variants.webp", width: 1440, height: 900, alt: "Synthetic test results for a rule, listing attack variants and marking which ones the rule detected and which it missed.", caption: "Test results show which variants a rule misses." },
    ],
    problem:
      "A vulnerability report says what is broken. It does not say what an attack on it would look like in your logs, or whether you collect the field that would show it.",
    objectives: [
      "Map each finding to a vulnerability class, observable behaviours and the telemetry that records them.",
      "Compare that with the telemetry a team says it collects, and name the missing field and source.",
      "Generate rules, test them, and report how often they miss.",
    ],
    architecture: {
      text: "Importers normalise findings; an offline enrichment step adds NVD, CVE Program, CISA KEV, EPSS, CWE, CAPEC and ATT&CK data from a bundled snapshot. A knowledge base maps findings to behaviours and telemetry; a detection engine generates and evaluates Sigma rules; a React interface shows the results.",
      flow: ["Import findings", "Offline enrichment", "Class and behaviours", "Telemetry gap", "Sigma rule + test", "Report"],
    },
    decisions: [
      { title: "Work offline", body: "By default enrichment comes from a bundled snapshot of 89 CVEs, which keeps results reproducible without a network. Other CVEs need the online feeds, or details supplied by the scanner." },
      { title: "Publish the weak numbers", body: "The README leads with a 29.6% recall on an external OWASP Core Rule Set test set and states that basic rules find 3% of evasive variants." },
      { title: "Allow 'not detectable'", body: "When the collected telemetry cannot show an attack, the answer says so and names the field and source that would." },
    ],
    security: [
      ["Overstating what the rules catch", "Synthetic recall reported separately from recall on external requests; the same-author bias of the synthetic tests is stated"],
      ["Untested query conversions", "Elasticsearch and Loki queries run in local servers; Splunk queries are labelled converted, never run"],
    ],
    implementation: [
      "Imports Nessus, Trivy, Grype, Nuclei, CSV and JSON findings.",
      "Knowledge base of 21 classes, 76 behaviours and 26 telemetry sources with the fields each provides.",
      "Generates Sigma rules and converts them to Splunk, Elasticsearch and Loki queries; reports in HTML, Markdown and JSON.",
    ],
    challenges: [
      { title: "Evasive variants", body: "The 91 basic rules find 3% of evasive synthetic variants. The 46 extended rules find 83%, at the cost of more alerts on pages that discuss attack syntax." },
    ],
    limits: [
      "29.6% recall (148 of 500) on external level-1 requests with basic and extended rules combined. Those requests were inspected during development, so this is not a new blind test.",
      "Not tested: Splunk queries were never run; AI providers were tested against stand-in servers only.",
      "Not tested: production traffic, many users or long operation.",
    ],
    evidence: [
      { label: "Release status", href: "https://github.com/f4zzie/vulnerability-detection-platform/blob/main/docs/RELEASE_STATUS.md" },
      { label: "Testing", href: "https://github.com/f4zzie/vulnerability-detection-platform/blob/main/docs/TESTING.md" },
      { label: "Limitations", href: "https://github.com/f4zzie/vulnerability-detection-platform/blob/main/docs/LIMITATIONS.md" },
    ],
  },
  {
    slug: "cloud-security-platform",
    name: "Cloud Security Posture and Attack Path Analysis",
    shortName: "Cloud attack paths",
    kind: "Cloud security",
    group: "security",
    repo: "https://github.com/f4zzie/cloud-security-platform",
    summary:
      "Reads an AWS organisation's configuration and finds which combinations of individually tolerable weaknesses lead to something that matters, what proves each step, and which single change closes the most routes. Read-only.",
    stack: ["Python", "FastAPI", "React", "AWS IAM"],
    status: "Tested against a moto imitation of AWS, not a live cloud account.",
    statusState: "prototype",
    featured: false,
    licence: "Apache-2.0",
    shots: [
      { src: "/projects/cloud-security/graph.webp", width: 1440, height: 900, alt: "Attack-path graph for a fictional organisation, with a route from an outside starting point to a sensitive resource and each step marked validated or conditional.", caption: "Attack paths in a fictional organisation; each step carries its evidence and assurance level." },
      { src: "/projects/cloud-security/what-if.webp", width: 1440, height: 900, alt: "What-if screen: a list of candidate fixes and the number of attack paths each would close, recomputed on a copy of the snapshot.", caption: "What-if: fixes are applied to a copy of the snapshot and everything is recomputed." },
    ],
    problem:
      "Cloud findings arrive as long lists of individually tolerable issues. What matters is how they combine: which chains lead from an outsider or a leaked credential to something valuable, and which one change breaks the most of them.",
    objectives: [
      "Evaluate IAM and network reachability directly, rather than trusting labels.",
      "Attach evidence and an assurance level to every step of every path.",
      "Never change a cloud account and never attempt a step it reports.",
    ],
    architecture: {
      text: "Collectors read configuration into a snapshot. Analysers evaluate IAM policies and network paths, a graph is built from the results and searched for attack paths, and a React interface shows paths, choke points and what-if comparisons.",
      flow: ["Read-only collectors", "Snapshot", "IAM + network evaluation", "Graph", "Attack paths", "Choke points / what-if"],
    },
    decisions: [
      { title: "Unknown is not pass", body: "Each of the 55 AWS checks answers pass, fail or unknown. A failed read is a coverage gap, never a pass." },
      { title: "Assurance per step", body: "Steps are validated, conditional or theoretical, and a path is as strong as its weakest step. 'Validated' means every configuration condition holds, not that anybody tried it." },
      { title: "Compute fixes, do not guess them", body: "What-if applies a fix to a copy of the snapshot and recomputes every path." },
    ],
    security: [
      ["The scanner itself changes a cloud account", "Collectors only read configuration; a scanner policy limits what is read"],
      ["Overclaiming exploitability", "Values that only exist at request time (source address, MFA, request tags) make a step conditional"],
    ],
    implementation: [
      "IAM evaluation covering explicit deny, service and resource control policies, permissions boundaries, resource and trust policies, NotAction/NotResource, variables and conditions.",
      "Network reachability from route tables, gateways, public addresses, security groups and network ACLs.",
      "42 privilege-escalation techniques; Prowler and Cloud Custodian imports; history between scans and remediation tracking.",
      "Azure and Google Cloud: inventory and seven checks, without attack paths.",
    ],
    challenges: [
      { title: "What configuration cannot decide", body: "Some conditions only resolve at request time. Instead of picking an answer, the platform marks such results conditional and shows why." },
    ],
    limits: [
      "Not tested: no live cloud account was used; the AWS collector is tested against moto.",
      "Not tested: Prowler and Cloud Custodian were not run; importers follow their documented formats.",
      "Not implemented: many AWS services (ECS, EKS, DynamoDB, API Gateway and others) and VPC peering or transit gateways, which are not read.",
    ],
    evidence: [
      { label: "Architecture", href: "https://github.com/f4zzie/cloud-security-platform/blob/main/docs/ARCHITECTURE.md" },
      { label: "Checks", href: "https://github.com/f4zzie/cloud-security-platform/blob/main/docs/CHECKS.md" },
      { label: "Limitations", href: "https://github.com/f4zzie/cloud-security-platform/blob/main/docs/LIMITATIONS.md" },
    ],
  },
  {
    slug: "campusswap",
    name: "CampusSwap",
    kind: "Application",
    group: "apps",
    repo: "https://github.com/f4zzie/campusSwap",
    summary:
      "Campus marketplace on Flutter and Firebase. Its Firestore rules are written to keep email addresses private, limit trading to campus email domains, and check ownership of listings and swaps; they are tested on an emulator and not yet deployed.",
    stack: ["Flutter", "Dart", "Firebase"],
    status: "App working, with CI. The security rules pass emulator tests but have not been deployed to a live Firebase project.",
    statusState: "prototype",
    featured: true,
    shots: [],
    problem:
      "Students buy, sell and swap textbooks and dorm gear. With no server of its own, the app talks straight to Firebase, which makes the Firestore rules the only place where access is enforced: anything the app sends can be forged by a modified client.",
    objectives: [
      "Limit trading to verified accounts on listed campus email domains.",
      "Keep email addresses and push tokens out of public profiles.",
      "Test the rules against the Firebase emulator.",
    ],
    architecture: {
      text: "A Flutter app (Material 3, go_router, Riverpod, Freezed models) uses Firebase Auth, Cloud Firestore and Cloud Messaging, and uploads images to Cloudinary. Firestore holds public profiles, a private account document per user, listings, conversations, swaps, notifications and reports.",
      flow: ["Flutter app (untrusted)", "Firebase Auth", "firestore.rules", "Cloud Firestore"],
    },
    decisions: [
      { title: "Fail closed on campus membership", body: "isMember() requires a verified email whose domain is in config/campus. If that document is missing, nobody can create listings, conversations, messages, swaps, notifications or reports; reading and editing what already exists do not depend on it." },
      { title: "Split public and private profile data", body: "Email and push tokens moved to users/{uid}/private/account, readable only by the owner, with a one-off migration script." },
      { title: "Validate fields, not just paths", body: "Rules check every field that matters: image URLs must be Cloudinary upload URLs, the favourite counter moves by one only with the matching favourite document, and a profile's role and rating cannot be edited after it is created." },
    ],
    security: [
      ["Reading another student's email or push tokens", "Private account document, owner only"],
      ["Any verified email provider joins the marketplace", "Campus domain allow-list; without it, nothing new can be created"],
      ["Fake or phishing notifications in someone's feed", "Sender and recipient must share the referenced conversation or swap; bounded text; no system types. A member can still open a conversation with anyone and then notify them"],
      ["Inflating favourite or view counters", "Favourites need the matching favourite document; views go up by one at a time and never by the seller, but repeat views count"],
      ["Swap proposal naming an arbitrary owner", "Owner must be the listing's seller; listing active; participants exactly offerer and owner"],
      ["Self-promotion or rewriting ratings", "New accounts must have the plain user role, and role and rating cannot be changed later. The rating a new account starts with is not checked"],
    ],
    securityNote: "A security assessment in the repository records six findings, each reproduced and fixed with emulator tests.",
    implementation: [
      "Email and Google sign-in with verification; listings with up to five photos; chat with read receipts; swap proposals accepted in one transaction.",
      "In-app notification feed and reports; Kenyan shilling formatting; dark mode.",
      "Security-rules tests run against the Firebase emulator in CI.",
    ],
    challenges: [
      { title: "Uploads without a backend", body: "The app uses an unsigned Cloudinary upload preset, so anyone who extracts it can upload files. The rules accept any Cloudinary address, not only the app's own account, so they do not stop such a file being attached to a listing. The repository documents a signed-upload design through a Cloud Function as the fix." },
    ],
    limits: [
      "Not deployed: the rules described here have been tested on the emulator only, so they protect no live project yet.",
      "Known gap: the rule for creating a profile does not check rating or ratingCount, so a new account can give itself any rating.",
      "Not implemented: signed image uploads, which need a small backend. Uploads still use an unsigned Cloudinary preset.",
      "Not implemented: a Cloud Function for notifications; the sender's client writes them.",
      "Partly enforced: repeat views by the same student still count.",
    ],
    evidence: [
      { label: "Security design", href: "https://github.com/f4zzie/campusSwap/blob/main/docs/security.md" },
      { label: "Security assessment", href: "https://github.com/f4zzie/campusSwap/blob/main/docs/security/assessment.md" },
    ],
  },
  {
    slug: "soko-bei",
    name: "Soko Bei",
    kind: "Application",
    group: "apps",
    repo: "https://github.com/f4zzie/soko-bei",
    summary:
      "Crowdsourced Kenyan market prices: a Ktor API on Cassandra and MongoDB with one-time-code sign-in and rotating refresh tokens, and an offline-first Android app.",
    stack: ["Kotlin", "Ktor", "Jetpack Compose", "Cassandra", "MongoDB"],
    status: "Working demo, with CI. No SMS provider is connected, so it cannot sign in real phone numbers yet.",
    statusState: "working",
    featured: true,
    phones: true,
    shots: [
      { src: "/projects/soko-bei/markets.webp", width: 540, height: 1170, alt: "Android app showing today's prices at Wakulima Market in Nairobi: dry beans, maize and onions, each with a price per kilogram and the number of reports.", caption: "Today's prices per market (demo data)." },
      { src: "/projects/soko-bei/report-form.webp", width: 540, height: 1170, alt: "Report a price form: market, product, grade, unit, quantity and price, with the computed price per kilogram shown before saving.", caption: "Reporting a price; the app shows the per-kilogram figure." },
      { src: "/projects/soko-bei/trend.webp", width: 540, height: 1170, alt: "Price trend chart for maize over 30 days, with the latest typical price and number of reports.", caption: "A commodity's trend over 30 or 90 days." },
    ],
    problem:
      "Market prices in Kenya differ a lot between towns and days, and farmers and small traders rarely see them. Soko Bei collects prices from the people at the market, so it has to work on poor connections and identify users only by a phone number.",
    objectives: [
      "Turn reports in many units into comparable prices per kilogram.",
      "Keep the app usable offline and sync when the network returns.",
      "Protect accounts and sessions that rest on a phone number alone.",
    ],
    architecture: {
      text: "A Ktor 3 API stores markets and reports in Cassandra and users, one-time-code hashes and refresh-token hashes in MongoDB. Background jobs rebuild derived tables (daily median, latest price, report counts, trends). The Android app uses Jetpack Compose, a Room cache with an outbound report queue, WorkManager sync, Hilt and DataStore.",
      flow: ["Android app (offline queue)", "HTTPS", "Ktor API", "Cassandra (prices) + MongoDB (accounts)"],
    },
    decisions: [
      { title: "Query-first Cassandra tables", body: "Tables are shaped by the reads the app makes: per-market and per-commodity figures, the latest price and daily statistics." },
      { title: "Idempotent submissions", body: "An identical retry returns 200 and a conflicting resubmit returns 409, so the offline queue can retry safely." },
      { title: "Rotating refresh tokens with reuse detection", body: "Each refresh issues a new token; replaying a used one revokes every refresh token of the account. An access token already issued works until it expires." },
    ],
    security: [
      ["Guessing one-time codes", "Random codes, HMAC-hashed with a per-code salt, 5-minute expiry, locked after 5 wrong attempts, 3 requests per phone per 15 minutes"],
      ["Stolen refresh token", "256-bit tokens stored only as SHA-256 hashes; rotation on every use; reuse revokes all of the account's refresh tokens"],
      ["Weak or default secrets in production", "Startup guard refuses them outside dev mode, and dev mode refuses allow-list entries shorter than five digits after +254"],
      ["Phone numbers in logs", "Masked"],
      ["Container attack surface", "Runs as UID 10001 with a read-only root filesystem, all capabilities dropped and no-new-privileges"],
    ],
    implementation: [
      "Per-report conversion to KES per kilogram with a versioned conversion table; business days follow Africa/Nairobi.",
      "Names in English and Kiswahili; seeded markets in Nairobi, Mombasa, Kisumu and Nakuru.",
      "Debug, staging and release builds; release is R8-minified and forbids cleartext HTTP.",
      "Backend tests on Testcontainers and Android unit and instrumented tests in CI.",
    ],
    challenges: [
      { title: "A public demo without real SMS", body: "Dev mode accepts a fixed code, so it is limited to an allow-list, which by default holds only synthetic numbers. The backend refuses very short entries and any real SMS provider in dev mode, but a custom entry can still cover up to 10,000 numbers." },
    ],
    limits: [
      "Not implemented: SMS delivery. Only a console sender exists, so one-time codes reach the server log, not a phone.",
      "Tokens on the phone are in private app storage but not encrypted at rest, so a rooted device exposes the refresh token; rotation limits what a copy is worth.",
      "Screenshot prices are demo data, not observed market prices.",
    ],
    evidence: [
      { label: "Security design", href: "https://github.com/f4zzie/soko-bei/blob/main/docs/security.md" },
      { label: "Sign-in and sync", href: "https://github.com/f4zzie/soko-bei/blob/main/docs/auth-and-sync.md" },
    ],
  },
  {
    slug: "agritrack",
    name: "AgriTrack",
    kind: "Application",
    group: "apps",
    repo: "https://github.com/f4zzie/agritrack",
    summary:
      "Farmer-to-buyer marketplace with a written threat model, CSRF protection, ownership and participant checks, hashed reset tokens and login throttling.",
    stack: ["PHP", "MariaDB", "Docker"],
    status: "Working, with CI.",
    statusState: "working",
    featured: true,
    shots: [
      { src: "/projects/agritrack/dashboard-farmer.webp", width: 1366, height: 850, alt: "Farmer dashboard for a demo farmer: totals for products, available listings, new inquiries and harvests due, above a table of the farmer's product listings.", caption: "Farmer dashboard (demo account)." },
      { src: "/projects/agritrack/price-trends.webp", width: 1366, height: 850, alt: "Price trends page for maize: monthly average, minimum and maximum price chart and an average price by county table.", caption: "Price trends from a trigger-maintained price ledger." },
    ],
    problem:
      "Smallholder farmers sell through brokers. AgriTrack lets hotels, shops and schools buy from them directly and see what the market actually pays per county. It began as a university Database Systems group project, and a security review of the working app found serious bugs.",
    objectives: [
      "A normalised schema built through versioned migrations, with constraints, views, triggers and measured indexes.",
      "Find and fix the security problems in the course version, with tests for the fixes.",
      "Work on a phone and in English and Kiswahili.",
    ],
    architecture: {
      text: "A PHP 8 application on Apache sits behind Caddy (TLS and HSTS) on a private Docker network, with MariaDB holding versioned migrations, views and triggers. Uploads are stored as images only.",
      flow: ["Browser", "Caddy (TLS, HSTS)", "PHP 8 app", "MariaDB"],
    },
    decisions: [
      { title: "Ownership in the WHERE clause", body: "Queries for a user's own records include the owner (id = ? AND user_id = ?), so a changed ID in a URL returns nothing. Conversations check once that the user takes part, and then update by ID." },
      { title: "Indexes justified by EXPLAIN", body: "Indexes were added where EXPLAIN measurements showed they changed the plan." },
      { title: "An honest disease check", body: "The disease-check page offers a photo and a guide to common Kenyan crop problems, with no fake diagnosis." },
    ],
    security: [
      ["Uploaded file executed as code (found: remote code execution)", "Extension derived from the sniffed MIME type, random file name, script execution disabled in uploads"],
      ["Self-assigning a privileged role at sign-up", "Server accepts only farmer or buyer; require_role() on every role page"],
      ["Account takeover through password reset", "256-bit single-use tokens stored as SHA-256 with a 1-hour expiry set by the database"],
      ["Password guessing", "Per-account and per-IP failure limits"],
      ["Session fixation and cross-site requests", "Session ID regenerated on login; HttpOnly, SameSite cookies; CSRF token on forms that change something, including logout"],
      ["SQL injection and XSS", "Prepared statements wherever a query takes input; output encoding for user-supplied values"],
    ],
    securityNote: "The case study maps the application to the OWASP Top 10 (2021) and records each finding and its fix, with the test where there is one.",
    implementation: [
      "Listings with availability and growth stage, conversations with a completed-deal action and ratings, harvest reminders, QR labels, CSV and PDF export.",
      "Full English and Kiswahili interface (387 strings, completeness enforced by a test); installable PWA with an offline listing draft.",
      "Unit, integration and end-to-end tests in CI; composer audit and Dependabot; CI actions pinned to commit SHAs.",
    ],
    challenges: [
      { title: "A GIF named shell.php", body: "Uploads kept the client's extension after a MIME check, so a valid GIF named shell.php was stored as PHP under the web root and Apache ran it. All four upload paths now go through one upload class that derives the extension from the detected type." },
    ],
    limits: [
      "Not implemented: a Content-Security-Policy.",
      "Not tested: the case study lists no automated test for the sign-up role fix.",
    ],
    evidence: [
      { label: "Security case study", href: "https://github.com/f4zzie/agritrack/blob/master/docs/SECURITY_CASE_STUDY.md" },
      { label: "Threat model", href: "https://github.com/f4zzie/agritrack/blob/master/docs/security/threat-model.md" },
    ],
  },
  {
    slug: "uzima",
    name: "Uzima",
    kind: "Application",
    group: "apps",
    repo: "https://github.com/f4zzie/uzima",
    summary: "Desktop management system for a borehole-drilling business: exact pricing and VAT, payments with reversals, role-based permissions.",
    stack: ["Java 21", "JavaFX", "H2/MySQL"],
    status: "Rebuild in progress (phase 3): client and quote screens are tested but not yet in the launcher.",
    statusState: "in-progress",
    featured: false,
    shots: [
      { src: "/projects/uzima/quote-editor.webp", width: 1366, height: 768, alt: "Quote editor for a client: drilling, pump and tank sections on the left and a price breakdown with fees, VAT and total in Kenyan shillings on the right.", caption: "Quote editor with a live price breakdown." },
      { src: "/projects/uzima/client-detail.webp", width: 1366, height: 768, alt: "Client detail page showing invoiced, paid and balance totals, contact details and a table of the client's jobs.", caption: "Client detail with jobs, payments and balances." },
    ],
    problem:
      "A drilling company's quotes cover depth bands, pumps, tanks and plumbing, with itemised costs and VAT. A quote must not change when catalog prices change, a refund must leave a trace, and two staff recording payments must not overpay the same job.",
    objectives: [
      "Exact money and measurement arithmetic.",
      "Business rules and permissions enforced below the interface.",
      "Keyboard-friendly screens covered by UI tests.",
    ],
    architecture: {
      text: "A layered Java 21 application: business rules, pricing, services, SQL and JavaFX screens are separate. An embedded H2 database keeps setup simple; MySQL 8 is supported for a database server.",
      flow: ["JavaFX screens", "Services", "Pricing + rules", "SQL", "H2 / MySQL"],
    },
    decisions: [
      { title: "Saved prices stay saved", body: "Editing a pending quote keeps its prices; a separate comparison shows the effect of current catalog prices before committing." },
      { title: "BigDecimal everywhere", body: "Money and metres use BigDecimal with explicit rounding and stable KSh formatting." },
    ],
    security: [
      ["Actions beyond a user's role", "Permissions checked in services, not only by hiding buttons"],
      ["Default credentials", "First run asks for an administrator to be created"],
    ],
    implementation: [
      "Client register and client detail with jobs, payments, balances and refunds due.",
      "Quote editor with depth bands, fees and VAT updating as inputs change.",
      "TestFX UI tests; pricing, permissions and persistence tested independently of the interface.",
    ],
    challenges: [],
    limits: [
      "Not implemented: the jobs and payments screens, reports, and catalog and user administration.",
      "Partly implemented: a forced password change is recorded at sign-in, but the app does not make the user complete it yet.",
      "Partly implemented: the normal launcher does not yet register the client and quote screens; it opens first-run setup, sign-in and the shell.",
    ],
    evidence: [
      { label: "Architecture", href: "https://github.com/f4zzie/uzima/blob/main/docs/architecture.md" },
      { label: "Decision log", href: "https://github.com/f4zzie/uzima/blob/main/docs/decisions.md" },
    ],
  },
  {
    slug: "kite",
    name: "Kite",
    kind: "Compiler",
    group: "systems",
    repo: "https://github.com/f4zzie/kite-compiler",
    summary:
      "A statically typed teaching language with a C++20 compiler and stack bytecode VM, built as a compiler-course team project, with stress tests for deep and malformed input.",
    stack: ["C++20", "CMake"],
    status: "Complete (v1.0.1).",
    statusState: "complete",
    featured: true,
    shots: [],
    problem:
      "A six-week project for a compiler course: design a small language and build the whole pipeline, from source text to a running program, as one reproducible repository with tests, documentation and a demo.",
    objectives: [
      "An inspectable pipeline where every stage has a documented input and output.",
      "No parser generators, LLVM bindings or large dependencies.",
      "Readable compile-time and runtime diagnostics with the source line and a caret.",
    ],
    architecture: {
      text: "Source text is lexed into tokens, parsed into an AST, checked by a semantic analyser into a typed AST, lowered to custom stack bytecode and run by a small virtual machine. CLI commands show the tokens, the AST and the bytecode; the semantic stage has a check command but no dump.",
      flow: [".kite source", "Lexer", "Parser", "Semantic analyser", "Bytecode", "Stack VM"],
    },
    decisions: [
      { title: "Bounded parsing", body: "Nested blocks and expressions are bounded at 200 levels by default, with configurable recovery. Chains of else if are not covered by that limit." },
      { title: "Validated bytecode files", body: "build and exec use versioned .kbc files that are validated, including truncated and corrupt files." },
      { title: "A distinctive pipe operator", body: "5 |> double |> print, alongside floats, arrays and C-style for loops." },
    ],
    security: [
      ["Deeply nested input crashes the parser", "Nesting limit for blocks and expressions, tested with 5,000 nested parentheses and 20,000 nested blocks. else if chains bypass it"],
      ["Corrupt or truncated bytecode", "Versioned .kbc format checked before execution"],
    ],
    implementation: [
      "int, bool, string, unit and float values; functions, recursion, arrays and the |> operator.",
      "tokens, ast, disasm, check, build, exec and run commands, plus a VM --trace mode.",
      "Debug, Release and ASan/UBSan test suites with CMake and CTest; doctest unit tests; a stress test with fixed and generated inputs, all the same on every run.",
    ],
    challenges: [
      { title: "A fresh clone failed self-review", body: "The first fresh-clone verification found that a self-review script required a generated file that a clone does not contain; the root fix made it require the tracked package script instead." },
    ],
    limits: [
      "Known bug: else if is rejected with a syntax error; a nested if inside else works. A chain of 20,000 of them crashed the compiler when tested on 25 December 2026.",
      "Not implemented: random-input fuzzing. The test named fuzz runs a fixed set of cases.",
      "Not implemented: stretch goals (REPL, records, closures, modules, optimiser, C backend).",
      "A team project: the language and compiler were built by a student team.",
    ],
    evidence: [
      { label: "Final status", href: "https://github.com/f4zzie/kite-compiler/blob/main/docs/FINAL-STATUS.md" },
      { label: "Architecture", href: "https://github.com/f4zzie/kite-compiler/blob/main/docs/architecture.md" },
    ],
  },
  {
    slug: "setup-ad-tools",
    name: "setup-ad-tools",
    kind: "Tooling",
    group: "systems",
    repo: "https://github.com/f4zzie/setup-ad-tools",
    summary: "Installer for an Active Directory assessment toolkit on Linux, with per-phase logging and verification.",
    stack: ["Bash", "Python"],
    status: "Tested on Arch Linux x86_64; other distributions implemented but untested.",
    statusState: "working",
    featured: false,
    shots: [],
    problem:
      "Setting up an Active Directory assessment workstation means system packages, separate Python environments, command shortcuts and downloads of Windows tools, repeated on every rebuild.",
    objectives: [
      "One reviewable installer that runs in phases and can retry a single phase.",
      "Verification of what was installed.",
      "No credential handling and no testing of targets.",
    ],
    architecture: {
      text: "A Bash installer with a Python helper runs phases (system, python, ruby, standalone, repos, windows, powershell, verify), each logged, with a final verification of command availability.",
      flow: ["system", "python", "ruby", "standalone", "repos", "windows", "powershell", "verify"],
    },
    decisions: [
      { title: "Checksums on request", body: "By default a published SHA-256 is verified where one exists; otherwise the hash is only recorded, with a warning. --require-checksums skips release binaries and archives that have no published hash. It does not cover everything: see the limits." },
      { title: "A setup script, not a scanner", body: "It does not ask for domain credentials, test targets or run the Windows binaries it downloads." },
    ],
    security: [
      ["Tampered downloads", "HTTPS only; published SHA-256 verified where there is one; an optional mode skips release files without one"],
      ["Running everything as root", "Run as a regular user with sudo; the script asks for confirmation first"],
    ],
    implementation: [
      "Phase selection, --skip-system for reruns and a verify phase.",
      "PATH configuration in its own file under ~/.config, loaded by one line added to .bashrc, .zshrc and .profile (with a backup).",
    ],
    challenges: [],
    limits: [
      "Not covered by --require-checksums: PetitPotam.exe (fetched at a recorded commit) and the GhostPack and SharpCollection repositories of compiled .exe files.",
      "Not covered by --require-checksums: Python and Ruby packages and cloned script repositories, which rely on their package index or Git over HTTPS.",
      "Not tested: anything but an existing Arch Linux system on x86_64; Debian, Fedora and other package paths are implemented.",
      "On Arch, installation includes a full system upgrade.",
    ],
    evidence: [],
  },
  {
    slug: "reconx",
    name: "ReconX",
    kind: "Contribution",
    group: "systems",
    repo: "https://github.com/f4zzie/reconx",
    summary:
      "A fork of fireb3nder's open-source reconnaissance companion for CTF and lab work. My changes classify FFUF results to reduce false positives, make dependency checks read-only, and add CI.",
    stack: ["Python", "nmap", "httpx", "ffuf"],
    status: "Contribution on a fork; the original project and its licence belong to fireb3nder.",
    statusState: "contribution",
    featured: false,
    shots: [],
    problem:
      "ReconX chains nmap, httpx and ffuf against a lab target and correlates the results. Directory enumeration reported soft 404s and wildcard responses as discovered endpoints, and the dependency check silently installed packages and downloaded wordlists.",
    objectives: [
      "Keep 404s, soft 404s and wildcard responses from being reported as confirmed endpoints.",
      "Never install anything without the user asking.",
    ],
    architecture: {
      text: "Runners execute the tools, a phase-based pipeline orchestrates recon, and a core analysis engine builds a typed asset graph with provenance, deduplication, CVE correlation and SQLite storage. The original architecture is fireb3nder's.",
      flow: ["Port scan", "HTTP probe", "Directory enumeration", "Analysis", "Report"],
    },
    decisions: [
      { title: "Classify before emitting", body: "FFUF responses are classified as valid, probable, auth-restricted (kept), inconclusive, hard 404, probable soft 404 or probable wildcard, against a six-path baseline built from random nonexistent paths." },
      { title: "Read-only dependency checks", body: "The auto-installer was removed; missing tools and wordlists are reported, with tests that verify nothing is installed silently." },
    ],
    security: [
      ["Silent package installation on the operator's machine", "Removed; dependency checks are read-only and tested"],
    ],
    implementation: [
      "FFUF response classification and baseline calibration; --no-ffuf and --wordlist options.",
      "Nuclei integration removed as out of scope for a recon companion.",
      "GitHub Actions running pytest on Python 3.11 and 3.12.",
    ],
    challenges: [],
    limits: [
      "Partly effective: ordinary ffuf output has no response body, so a response that matches the baseline only by size is listed as inconclusive, not removed.",
      "The original project is by fireb3nder (MIT licence); only the changes listed here are mine.",
    ],
    evidence: [
      { label: "Changelog", href: "https://github.com/f4zzie/reconx/blob/main/CHANGELOG.md" },
    ],
  },
];

export const STATUS_LABEL = {
  working: "Working",
  complete: "Complete",
  prototype: "Prototype",
  "in-progress": "In progress",
  contribution: "Contribution",
};

export const projectUrl = (project) => `/projects/${project.slug}/`;
export const featuredProjects = () => PROJECTS.filter((p) => p.featured);
export const projectsInGroup = (key) => PROJECTS.filter((p) => p.group === key);
