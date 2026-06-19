const bcrypt = require('bcryptjs');

function seedDatabase(db) {
  const { count } = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (count > 0) return;

  console.log('Seeding database with sample data...');

  const insertUser = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)');
  const insertDoc = db.prepare(
    'INSERT INTO documents (user_id, filename, file_size, status, page_count, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const insertChunk = db.prepare(
    'INSERT INTO document_chunks (document_id, content, page_number, chunk_index) VALUES (?, ?, ?, ?)'
  );
  const insertMsg = db.prepare(
    'INSERT INTO messages (user_id, document_id, role, content, sources, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );

  // Users
  const u1 = insertUser.run('demo@example.com', bcrypt.hashSync('demo1234', 10)).lastInsertRowid;
  insertUser.run('jane@example.com', bcrypt.hashSync('jane1234', 10));

  // ── Document 1: Q3 Financial Report ──────────────────────────────────────
  const d1 = insertDoc.run(
    u1, 'Q3_Financial_Report_2024.pdf', 2621440, 'ready', 24,
    datetime(-8)
  ).lastInsertRowid;

  insertChunk.run(d1, `Executive Summary: Q3 2024 Financial Results. Total revenue for Q3 2024 reached $47.3 million, representing a 23% year-over-year growth compared to $38.5 million in Q3 2023. Operating expenses increased by 15% to $31.2 million, resulting in an operating income of $16.1 million with an operating margin of 34%. Net income for the quarter was $12.8 million or $0.42 per diluted share.`, 1, 0);
  insertChunk.run(d1, `Revenue Breakdown by Segment: Product revenue accounted for $28.4 million (60%) of total revenue, up 31% year-over-year. Services revenue contributed $12.7 million (27%), growing 18% from Q3 2023. Licensing revenue reached $6.2 million (13%), an increase of 8% compared to the same period last year. Growth in product revenue was primarily driven by enterprise tier expansion and three major customer wins in the healthcare vertical.`, 2, 1);
  insertChunk.run(d1, `Geographic Performance: North America remained our largest market with $29.1 million in revenue (62% of total). EMEA showed strong growth at $11.4 million (24%), up 38% year-over-year, driven by UK and German market expansion. APAC contributed $6.8 million (14%), with particular strength in Australia and Singapore. We expect APAC to reach 20% of total revenue by Q4 2025 based on current pipeline momentum.`, 3, 2);
  insertChunk.run(d1, `Cost Structure Analysis: Cost of goods sold was $14.2 million, yielding a gross margin of 70%. Research and development expenses were $8.1 million (17% of revenue), reflecting continued investment in our AI platform. Sales and marketing spend was $11.4 million (24% of revenue), with customer acquisition cost improving 12% to $8,400 per enterprise customer. General and administrative expenses totaled $7.7 million.`, 5, 3);
  insertChunk.run(d1, `Cash Flow and Balance Sheet: Operating cash flow for Q3 2024 was $15.6 million, up from $11.2 million in Q3 2023. Free cash flow reached $13.1 million after capital expenditures of $2.5 million. Cash and cash equivalents at quarter end stood at $89.4 million. Total debt remained at $0 as we continue to operate debt-free. Accounts receivable increased to $18.2 million with DSO improving to 35 days from 41 days in Q2 2024.`, 8, 4);
  insertChunk.run(d1, `Guidance for Q4 2024: We are raising our full-year 2024 revenue guidance to $182–186 million from the previous $175–180 million range, representing 25–27% growth over fiscal 2023. Q4 2024 revenue is expected to be in the range of $50–54 million. We expect Q4 operating margin to be between 35–37%. Full-year EPS guidance is raised to $1.68–1.74 from $1.55–1.62.`, 22, 5);
  insertChunk.run(d1, `Risk Factors: Key risks include increased competition from legacy vendors entering the AI-powered document management space, potential economic slowdown affecting enterprise software spending, and currency headwinds in EMEA markets. We have implemented hedging strategies to mitigate approximately 70% of our foreign exchange exposure. Churn rate remained low at 2.1% annually among enterprise customers.`, 23, 6);

  // ── Document 2: Product Roadmap ───────────────────────────────────────────
  const d2 = insertDoc.run(
    u1, 'Product_Roadmap_2025.pdf', 1884160, 'ready', 15,
    datetime(-5)
  ).lastInsertRowid;

  insertChunk.run(d2, `2025 Product Vision: Our vision for 2025 centers on becoming the definitive AI-native document intelligence platform. We focus on three strategic pillars: (1) Intelligent automation that reduces manual document handling by 80%, (2) Enterprise-grade security and compliance for regulated industries, and (3) Seamless integration with the tools our customers already use.`, 1, 0);
  insertChunk.run(d2, `Q1 2025 Roadmap (January–March): Launch of AI Document Assistant v2.0 with multi-document conversation capabilities. Introduction of real-time collaboration features allowing up to 50 simultaneous users per document workspace. API v2 launch with improved rate limits (10,000 requests/day for enterprise tier), webhook support, and GraphQL endpoint. Expected completion: February 15, 2025.`, 3, 1);
  insertChunk.run(d2, `Q2 2025 Roadmap (April–June): Mobile applications for iOS and Android with offline capability and biometric authentication. Enterprise SSO integration supporting SAML 2.0, Okta, and Azure Active Directory. Advanced analytics dashboard showing document usage patterns, query trends, and ROI metrics. Planned release: May 1, 2025 for mobile apps; June 15 for enterprise SSO.`, 5, 2);
  insertChunk.run(d2, `Q3 2025 Roadmap (July–September): Launch of the Partner Ecosystem marketplace with 30+ pre-built integrations including Salesforce, HubSpot, Slack, Microsoft Teams, and Notion. Introduction of AI-powered document comparison and version diff with natural language explanations. Custom model fine-tuning for domain-specific document types (legal, medical, financial). Target launch: September 1, 2025.`, 8, 3);
  insertChunk.run(d2, `Q4 2025 Roadmap (October–December): Multi-language support for 25 languages with real-time translation and cross-language search. Voice interface allowing spoken queries against documents using our proprietary ASR pipeline. Compliance module for GDPR, HIPAA, and SOC 2 with automated audit trail generation. Self-hosted deployment option for air-gapped enterprise environments. GA target: December 1, 2025.`, 11, 4);
  insertChunk.run(d2, `Success Metrics for 2025: We are targeting 500 enterprise customers (up from 180 in 2024), 10,000 active monthly users, and Net Revenue Retention of 125%. Key product metrics include query response time <2 seconds, document processing time <30 seconds for 50-page documents, and AI answer accuracy >92% on our internal benchmark dataset.`, 15, 5);

  // ── Document 3: Employee Handbook ─────────────────────────────────────────
  const d3 = insertDoc.run(
    u1, 'Employee_Handbook_v3.pdf', 3670016, 'ready', 48,
    datetime(-3)
  ).lastInsertRowid;

  insertChunk.run(d3, `Paid Time Off Policy: All full-time employees are entitled to 20 days of PTO per year, accruing at 1.67 days per month. PTO does not expire and can be carried over indefinitely up to a maximum of 40 days. Employees may request PTO payout upon termination for any unused balance. New employees in their first 90 days may use accrued PTO but are not eligible for PTO advances.`, 12, 0);
  insertChunk.run(d3, `Remote Work Policy: Employees may work remotely up to 3 days per week with manager approval. Fully remote positions are designated at time of hire and documented in the employment agreement. Remote employees must maintain a dedicated, ergonomically appropriate workspace and be available during core hours (10am–3pm in their local timezone). The company provides a one-time $1,000 home office stipend for approved remote workers.`, 18, 1);
  insertChunk.run(d3, `Health Benefits: We offer comprehensive health coverage through BlueCross BlueShield. The company covers 100% of employee premiums and 70% of dependent premiums. Dental and vision coverage is included at no additional cost. Mental health coverage includes 12 therapy sessions per year at no cost through our partnership with Modern Health. FSA and HSA accounts are available. Benefits begin on the first day of employment.`, 24, 2);
  insertChunk.run(d3, `Performance Review Process: Performance reviews are conducted bi-annually in June and December. Reviews include a self-assessment, peer feedback (minimum 3 peers), and manager evaluation. Ratings are on a 5-point scale: Exceeds Expectations, Meets Expectations+, Meets Expectations, Developing, and Unsatisfactory. Merit increases are tied to performance ratings and typically range from 0–15% annually.`, 31, 3);
  insertChunk.run(d3, `401(k) and Retirement Benefits: The company offers a 401(k) plan with a 4% employer match (100% match on first 3% contributed, 50% match on next 2%). Vesting schedule is immediate for employee contributions and 2-year cliff vesting for employer match. Employees are eligible to enroll on their first day. The plan is managed by Fidelity Investments with access to a broad range of low-cost index fund options.`, 44, 4);
  insertChunk.run(d3, `Code of Conduct: We expect all employees to maintain the highest standards of professional conduct. Discrimination, harassment, and bullying of any kind are strictly prohibited and will result in immediate termination. Conflicts of interest must be disclosed to HR and your manager. Confidential company information must never be shared with outside parties. Violations should be reported to hr@company.com or our anonymous ethics hotline at 1-800-ETHICS.`, 38, 5);

  // ── Document 4: Technical Architecture ───────────────────────────────────
  const d4 = insertDoc.run(
    u1, 'Technical_Architecture_Overview.pdf', 4718592, 'ready', 32,
    datetime(-1)
  ).lastInsertRowid;

  insertChunk.run(d4, `System Architecture Overview: Our platform is built on a microservices architecture deployed on AWS. The system consists of 12 core services: API Gateway, Auth Service, Document Service, Processing Service, Vector Service, Chat Service, Search Service, Notification Service, Analytics Service, Storage Service, User Service, and Admin Service. Services communicate via REST APIs for synchronous operations and RabbitMQ for async processing.`, 2, 0);
  insertChunk.run(d4, `Document Processing Pipeline: When a document is uploaded it enters a multi-stage processing pipeline. Stage 1: File validation and virus scanning (avg 200ms). Stage 2: Text extraction using Apache Tika for broad format support (avg 2.1s for 50-page PDF). Stage 3: Text chunking with 512-token chunks and 64-token overlap using semantic boundary detection. Stage 4: Embedding generation using text-embedding-3-large via OpenAI API (avg 3.2s per document). Stage 5: Vector storage in Pinecone with document metadata.`, 7, 1);
  insertChunk.run(d4, `Database Architecture: Primary datastore is PostgreSQL 15 with pgvector extension for vector similarity search. We use read replicas for all SELECT queries to reduce primary load. Redis cluster handles session storage, rate limiting, and API response caching. Elasticsearch handles full-text search with fuzzy matching. Database connection pooling via PgBouncer maintains 200 active connections at peak load.`, 12, 2);
  insertChunk.run(d4, `Security Architecture: All data is encrypted at rest using AES-256 and in transit using TLS 1.3. Authentication uses JWT tokens with 24-hour expiry and refresh token rotation. API endpoints are protected by OWASP-compliant rate limiting (1,000 req/min per IP). PII data is encrypted at the field level before storage. We maintain SOC 2 Type II compliance with quarterly penetration testing.`, 18, 3);
  insertChunk.run(d4, `Scalability and Performance: The system is designed to handle 10,000 concurrent users and 1 million document queries per day. Auto-scaling policies trigger at 70% CPU utilization. Vector search queries complete in under 100ms at p99 for collections up to 100 million vectors. CDN caching handles document previews and static assets with 99.9% cache hit rate. Current infrastructure cost is $0.003 per document processed.`, 24, 4);
  insertChunk.run(d4, `Disaster Recovery: RTO (Recovery Time Objective) is 15 minutes; RPO (Recovery Point Objective) is 5 minutes. Daily database snapshots are retained for 30 days. Cross-region replication maintains a warm standby in us-west-2 (primary in us-east-1). Automated failover testing is conducted monthly. Incident response runbooks are maintained in our internal wiki and reviewed quarterly.`, 30, 5);

  // ── Document 5: Marketing Strategy (processing) ───────────────────────────
  insertDoc.run(
    u1, 'Marketing_Strategy_Q4_2024.pdf', 1572864, 'processing', 0,
    datetime(0)
  );

  // ── Seed messages ─────────────────────────────────────────────────────────
  insertMsg.run(u1, d1, 'user', 'What was the total revenue for Q3 2024?', '[]', datetime(-7, 10, 0));
  insertMsg.run(u1, d1, 'assistant',
    `Based on the Q3 2024 Financial Report, **total revenue reached $47.3 million**, representing a **23% year-over-year growth** compared to $38.5 million in Q3 2023.\n\nRevenue by segment:\n- **Product revenue**: $28.4M (60%) — up 31% YoY\n- **Services revenue**: $12.7M (27%) — up 18% YoY\n- **Licensing revenue**: $6.2M (13%) — up 8% YoY\n\nOperating income was $16.1 million with a **34% operating margin**.`,
    JSON.stringify([{ page: 1, content: 'Executive Summary: Q3 2024 Financial Results. Total revenue for Q3 2024 reached $47.3 million...', documentId: d1 }, { page: 2, content: 'Revenue Breakdown by Segment...', documentId: d1 }]),
    datetime(-7, 10, 5)
  );
  insertMsg.run(u1, d1, 'user', 'What is the Q4 2024 revenue guidance?', '[]', datetime(-7, 10, 10));
  insertMsg.run(u1, d1, 'assistant',
    `The company has **raised its full-year 2024 revenue guidance** to **$182–186 million** (up from $175–180 million), representing 25–27% growth over fiscal 2023.\n\n**Q4 2024 outlook:**\n- Revenue: $50–54 million\n- Operating margin: 35–37%\n- Full-year EPS: $1.68–1.74 (raised from $1.55–1.62)`,
    JSON.stringify([{ page: 22, content: 'Guidance for Q4 2024: We are raising our full-year 2024 revenue guidance...', documentId: d1 }]),
    datetime(-7, 10, 15)
  );

  insertMsg.run(u1, d2, 'user', 'When is the mobile app launching?', '[]', datetime(-4, 14, 0));
  insertMsg.run(u1, d2, 'assistant',
    `Based on the Product Roadmap, the **mobile applications for iOS and Android** are planned for **Q2 2025**, with a target release date of **May 1, 2025**.\n\nKey mobile features include:\n- Offline capability\n- Biometric authentication\n- Full document query functionality\n\nEnterprise SSO is planned for a slightly later date — **June 15, 2025**.`,
    JSON.stringify([{ page: 5, content: 'Q2 2025 Roadmap (April–June): Mobile applications for iOS and Android...', documentId: d2 }]),
    datetime(-4, 14, 8)
  );
  insertMsg.run(u1, d2, 'user', 'What are the success metrics for 2025?', '[]', datetime(-4, 14, 20));
  insertMsg.run(u1, d2, 'assistant',
    `The 2025 success targets are:\n\n- **500 enterprise customers** (up from 180 in 2024)\n- **10,000 active monthly users**\n- **Net Revenue Retention of 125%**\n\nKey product performance metrics:\n- Query response time: < 2 seconds\n- Document processing time: < 30 seconds for 50-page documents\n- AI answer accuracy: > 92% on internal benchmark`,
    JSON.stringify([{ page: 15, content: 'Success Metrics for 2025: We are targeting 500 enterprise customers...', documentId: d2 }]),
    datetime(-4, 14, 28)
  );

  console.log('Database seeded successfully.');
}

function datetime(daysAgo = 0, hour = 12, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString().replace('T', ' ').substring(0, 19);
}

module.exports = { seedDatabase };
