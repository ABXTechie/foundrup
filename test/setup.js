// Imported first by every test file: run fully offline and in memory.
process.env.MAIL_TRANSPORT = 'json';
process.env.DNS_OFFLINE = '1';
delete process.env.MONGODB_URI;
delete process.env.GROQ_API_KEY;
delete process.env.LLM_BASE_URL;
delete process.env.GMAIL_USER;
delete process.env.GMAIL_APP_PASSWORD;
