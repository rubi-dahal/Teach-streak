// Generates topicBank.json for the server and the client (offline fallback).
// Run: node scripts/build-topics.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Each group: [why-template, level, titles[]]. Order = roadmap order.
const software = [
  ['A foundation every developer uses daily.', 'beginner', [
    'How computers execute a program', 'Binary, bits and bytes', 'How the command line works', 'Files, paths and permissions',
    'Variables, types and memory', 'Control flow: if, loops and switch', 'Functions and scope', 'Recursion explained',
    'Big-O notation', 'Arrays vs linked lists', 'Hash tables', 'Stacks and queues', 'Trees and binary search trees',
    'Graphs and graph traversal (BFS/DFS)', 'Heaps and priority queues', 'Sorting algorithms compared', 'Binary search',
    'Dynamic programming basics', 'Greedy algorithms', 'Two pointers and sliding window technique',
  ]],
  ['Version control is the backbone of team software work.', 'beginner', [
    'What Git is and why it exists', 'Git commits, the staging area and HEAD', 'Git branching and merging', 'Git rebase vs merge',
    'Resolving merge conflicts', 'Pull requests and code review', 'Git workflows: trunk-based vs GitFlow', 'Semantic versioning',
    'Writing good commit messages', 'Git reset, revert and restore',
  ]],
  ['The web runs on these ideas; they come up in every web job.', 'beginner', [
    'What happens when you type a URL', 'How DNS works', 'TCP vs UDP', 'The HTTP request/response cycle', 'HTTP methods and status codes',
    'How HTTP caching works', 'HTTPS and TLS handshakes', 'Cookies, sessions and local storage', 'CORS explained',
    'How HTTP/2 and HTTP/3 differ', 'WebSockets and real-time apps', 'Content delivery networks (CDNs)',
  ]],
  ['Core frontend knowledge that shows up in interviews and real projects.', 'beginner', [
    'Semantic HTML', 'The CSS box model', 'CSS Flexbox', 'CSS Grid', 'Responsive design and media queries', 'The DOM and events',
    'JavaScript closures', 'JavaScript promises and async/await', 'The JavaScript event loop', 'this, call, apply and bind',
    'Prototypes and classes in JavaScript', 'ES modules and bundlers', 'TypeScript basics', 'How React rendering works',
    'React hooks: useState and useEffect', 'State management patterns', 'Client-side routing', 'Web accessibility (a11y) basics',
    'Core Web Vitals and web performance', 'Progressive web apps', 'Forms and input validation',
  ]],
  ['Backend fundamentals that every API depends on.', 'intermediate', [
    'What a REST API is', 'Designing good REST endpoints', 'GraphQL vs REST', 'gRPC and protocol buffers', 'Authentication vs authorization',
    'Password hashing (bcrypt, argon2)', 'JWTs explained', 'OAuth 2.0 and OpenID Connect', 'API rate limiting', 'Pagination strategies',
    'Idempotency in APIs', 'Webhooks', 'Background jobs and queues', 'Error handling and logging in APIs', 'API versioning',
    'Node.js event-driven architecture', 'Middleware pattern', 'Input validation and sanitisation',
  ]],
  ['Data storage choices shape every system you build.', 'intermediate', [
    'Relational databases and tables', 'SQL SELECT, WHERE and ORDER BY', 'SQL joins', 'GROUP BY and aggregate functions', 'Database normalisation',
    'Primary keys, foreign keys and constraints', 'Database indexes', 'Transactions and ACID', 'Isolation levels', 'Query plans and EXPLAIN',
    'ORMs: pros and cons', 'Database migrations', 'NoSQL: document, key-value, column, graph', 'Redis and in-memory caching',
    'Full-text search basics', 'Database replication', 'Sharding and partitioning', 'N+1 query problem',
  ]],
  ['Testing is how professionals ship changes with confidence.', 'intermediate', [
    'Why we write tests', 'Unit tests vs integration tests vs end-to-end tests', 'The testing pyramid', 'Test-driven development (TDD)',
    'Mocks, stubs and fakes', 'Code coverage and its limits', 'Snapshot testing', 'Property-based testing', 'Testing asynchronous code',
    'Contract testing for APIs', 'Load and performance testing',
  ]],
  ['Clean code and design principles separate juniors from seniors.', 'intermediate', [
    'Clean code naming', 'DRY, KISS and YAGNI', 'SOLID: single responsibility principle', 'SOLID: open/closed principle',
    'SOLID: Liskov substitution principle', 'SOLID: interface segregation principle', 'SOLID: dependency inversion principle',
    'Composition over inheritance', 'Design pattern: Singleton', 'Design pattern: Factory', 'Design pattern: Observer',
    'Design pattern: Strategy', 'Design pattern: Adapter', 'Design pattern: Decorator', 'Refactoring safely', 'Code smells',
    'Functional programming basics', 'Immutability', 'Pure functions and side effects', 'Dependency injection',
  ]],
  ['Shipping and running software is half the job.', 'intermediate', [
    'What DevOps means', 'Continuous integration (CI)', 'Continuous delivery and deployment (CD)', 'GitHub Actions basics',
    'Containers vs virtual machines', 'Docker images and containers', 'Writing a good Dockerfile', 'Docker Compose', 'Kubernetes basics: pods and deployments',
    'Kubernetes services and ingress', 'Infrastructure as code (Terraform)', 'Environment variables and secrets management',
    'Blue-green and canary deployments', 'Feature flags', 'Monitoring vs observability', 'Logs, metrics and traces',
    'SLIs, SLOs and SLAs', 'Incident response and postmortems',
  ]],
  ['Cloud platforms host most modern applications.', 'intermediate', [
    'What cloud computing is (IaaS, PaaS, SaaS)', 'Regions and availability zones', 'Object storage (S3 and friends)', 'Serverless functions',
    'Managed databases in the cloud', 'Virtual private clouds and subnets', 'Identity and access management (IAM)', 'Autoscaling',
    'Cloud cost optimisation', 'Edge computing',
  ]],
  ['Security mistakes are expensive; these are the classics.', 'intermediate', [
    'OWASP Top 10 overview', 'SQL injection', 'Cross-site scripting (XSS)', 'Cross-site request forgery (CSRF)', 'Secure password storage',
    'Principle of least privilege', 'Symmetric vs asymmetric encryption', 'Hashing vs encryption', 'Public key infrastructure and certificates',
    'Secrets in code and how to avoid leaks', 'Dependency vulnerabilities and supply chain security', 'Threat modelling basics',
  ]],
  ['System design questions are standard in mid and senior interviews.', 'advanced', [
    'Scalability: vertical vs horizontal', 'Load balancers', 'Caching strategies (write-through, write-back, cache-aside)', 'Cache invalidation',
    'CAP theorem', 'Consistency models', 'Message queues and pub/sub', 'Event-driven architecture', 'Microservices vs monoliths',
    'API gateways', 'Service discovery', 'Circuit breakers and retries', 'Consistent hashing', 'Distributed transactions and sagas',
    'Leader election and consensus (Raft)', 'Designing a URL shortener', 'Designing a chat application', 'Designing a news feed',
    'Designing a rate limiter', 'Back-of-the-envelope estimation', 'CQRS and event sourcing', 'Database choice for a new system',
  ]],
  ['Operating system and concurrency knowledge makes you a stronger engineer.', 'advanced', [
    'Processes vs threads', 'Concurrency vs parallelism', 'Race conditions and locks', 'Deadlocks', 'Async I/O and event loops',
    'Memory management and garbage collection', 'Virtual memory and paging', 'Compilers vs interpreters', 'How a JIT compiler works',
    'Unicode and character encodings',
  ]],
  ['Career skills that multiply the value of your technical work.', 'beginner', [
    'How to read documentation effectively', 'How to debug systematically', 'Estimating software tasks', 'Writing a technical design doc',
    'Giving and receiving code review feedback', 'Agile, Scrum and Kanban', 'Writing a strong README', 'Explaining technical ideas to non-engineers',
    'Building a developer portfolio', 'Preparing for technical interviews',
  ]],
];

const data = [
  ['Data skills are in demand across every industry.', 'intermediate', [
    'What machine learning is', 'Supervised vs unsupervised learning', 'Linear regression', 'Logistic regression', 'Decision trees and random forests',
    'Overfitting and regularisation', 'Train, validation and test splits', 'Precision, recall and F1', 'Gradient descent', 'Neural networks basics',
    'How large language models work', 'Embeddings and vector search', 'Retrieval-augmented generation (RAG)', 'Prompt engineering basics',
    'Data cleaning with pandas', 'Exploratory data analysis', 'Data visualisation principles', 'A/B testing and statistical significance',
    'ETL vs ELT pipelines', 'Data warehouses vs data lakes',
  ]],
];

const english = [
  ['Practising this builds fluency and confidence.', 'beginner', [
    'Introduce yourself in 5 minutes', 'Describe your daily routine', 'Talk about your hometown', 'Explain your favourite hobby',
    'Describe a person who inspires you', 'Tell the story of a memorable trip', 'Explain how to cook your favourite dish',
    'Describe your dream job', 'Talk about a book or film you love', 'Explain a skill you are learning', 'Describe your ideal weekend',
    'Talk about a challenge you overcame', 'Explain the pros and cons of social media', 'Describe how technology changed your life',
    'Explain a tradition from your culture', 'Talk about your goals for this year', 'Give advice to your younger self',
    'Describe your favourite place to relax', 'Explain why learning English matters to you', 'Tell a funny story from your life',
  ]],
  ['Useful structures for work and exams.', 'intermediate', [
    'Present a product as if pitching it', 'Argue for and against remote work', 'Explain a news story in simple words', 'Describe a process step by step',
    'Compare two cities you know', 'Persuade someone to start exercising', 'Explain an idiom and use it in examples', 'Talk about climate change solutions',
    'Answer "Tell me about yourself" for an interview', 'Describe a mistake you learned from', 'Explain the future of education',
    'Give a toast at a celebration', 'Teach the difference between say, tell, speak and talk', 'Explain the present perfect tense with examples',
    'Retell a historical event', 'Describe a graph or chart aloud', 'Negotiate a price politely', 'Handle a customer complaint',
    'Summarise a podcast episode', 'Debate: is AI good for jobs?',
  ]],
];

const business = [
  ['Core business literacy for any career.', 'beginner', [
    'What a business model is', 'The business model canvas', 'Value proposition design', 'Revenue vs profit', 'Reading an income statement',
    'Reading a balance sheet', 'Cash flow and why businesses fail', 'Unit economics: CAC and LTV', 'Pricing strategies', 'Market sizing (TAM, SAM, SOM)',
    'Customer segmentation', 'The marketing funnel', 'SWOT analysis', 'Porter\'s five forces', 'Competitive advantage and moats',
    'Product-market fit', 'Minimum viable product (MVP)', 'Lean startup method', 'Growth loops vs funnels', 'Brand positioning',
  ]],
  ['Management and strategy ideas used in real decisions.', 'intermediate', [
    'OKRs and goal setting', 'KPIs that matter', 'Hiring and team building', 'Giving effective feedback', 'Delegation',
    'Negotiation basics (BATNA)', 'Stakeholder management', 'Project management triangle', 'Decision-making frameworks', 'Running effective meetings',
    'Supply and demand', 'Inflation and interest rates', 'Venture capital and fundraising', 'Bootstrapping a business', 'Network effects',
    'Platform business models', 'Subscription business models', 'Customer retention and churn', 'Sales pipeline basics', 'Business ethics',
  ]],
];

function expand(groups) {
  const out = [];
  for (const [why, level, titles] of groups) for (const title of titles) out.push({ title, level, why });
  return out;
}

const bank = {
  software: expand(software),
  data: expand(data),
  english: expand(english),
  business: expand(business),
};

const json = JSON.stringify(bank, null, 1);
for (const dir of ['server/data', 'client/src/data']) {
  mkdirSync(path.join(root, dir), { recursive: true });
  writeFileSync(path.join(root, dir, 'topicBank.json'), json);
}
const total = Object.values(bank).reduce((n, l) => n + l.length, 0);
console.log(`topicBank.json written: software=${bank.software.length}, data=${bank.data.length}, english=${bank.english.length}, business=${bank.business.length}, total=${total}`);
