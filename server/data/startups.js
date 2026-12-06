// FoundrUp startup database: Indian startups I would want to work at.
//
// How this list was built (details in METHODOLOGY.md):
//  - Sourced by hand from public pages: company websites / about pages, Wikipedia,
//    YC company directory, Inc42 / YourStory funding coverage, founders' public bios.
//  - Selection filter: (1) product/tech-led company where engineers ship to real users,
//    (2) founded in India and still run by its founders, (3) raised meaningful funding or
//    profitable (survival risk is lower for a first job), (4) a strong engineering brand or
//    a hard technical problem I'd learn from.
//  - Founder education / past companies are kept only where widely public. Unknown = left empty.
//
// Fields: name, domain, city, sector, stage, founded, oneLiner, why (why I'd work there),
//         tags (skills/roles they typically hire for), founders[]

export const startups = [
  {
    name: 'Razorpay', domain: 'razorpay.com', city: 'Bengaluru', sector: 'Fintech', stage: 'Growth', founded: 2014,
    oneLiner: 'Payments and banking stack used by millions of Indian businesses.',
    why: 'YC-backed, engineering-first culture, hard problems in payments at national scale.',
    tags: ['Backend', 'Go', 'Java', 'React', 'Payments', 'Distributed Systems', 'Product'],
    founders: [
      { name: 'Harshil Mathur', role: 'Co-founder & CEO', education: ['IIT Roorkee'], pastCompanies: ['Schlumberger'] },
      { name: 'Shashank Kumar', role: 'Co-founder & MD', education: ['IIT Roorkee'], pastCompanies: ['Microsoft'] },
    ],
  },
  {
    name: 'Zepto', domain: 'zeptonow.com', city: 'Mumbai', sector: 'Quick Commerce', stage: 'Late', founded: 2021,
    oneLiner: '10-minute grocery delivery built on a dense dark-store network.',
    why: 'Fastest-scaling consumer company in India; very young team and high ownership.',
    tags: ['Backend', 'Android', 'iOS', 'Data', 'Operations', 'Product', 'Growth', 'Supply Chain'],
    founders: [
      { name: 'Aadit Palicha', role: 'Co-founder & CEO', education: ['Stanford University'], pastCompanies: ['KiranaKart', 'GoPool'] },
      { name: 'Kaivalya Vohra', role: 'Co-founder & CTO', education: ['Stanford University'], pastCompanies: ['KiranaKart'] },
    ],
  },
  {
    name: 'CRED', domain: 'cred.club', city: 'Bengaluru', sector: 'Fintech', stage: 'Late', founded: 2018,
    oneLiner: 'Members-only app rewarding people who pay their credit card bills on time.',
    why: 'Best-in-class design and product craft in India; small, high-talent-density teams.',
    tags: ['Design', 'Android', 'iOS', 'Backend', 'Product', 'Brand', 'Data'],
    founders: [
      { name: 'Kunal Shah', role: 'Founder & CEO', education: ['Wilson College, Mumbai'], pastCompanies: ['FreeCharge'] },
    ],
  },
  {
    name: 'Zerodha', domain: 'zerodha.com', city: 'Bengaluru', sector: 'Fintech', stage: 'Bootstrapped', founded: 2010,
    oneLiner: "India's largest stockbroker, bootstrapped and profitable.",
    why: 'Tiny in-house tech team, strong open-source culture (Go, Python), no VC pressure.',
    tags: ['Go', 'Python', 'Backend', 'Open Source', 'Fintech', 'Frontend'],
    founders: [
      { name: 'Nithin Kamath', role: 'Founder & CEO', education: [], pastCompanies: [] },
      { name: 'Nikhil Kamath', role: 'Co-founder', education: [], pastCompanies: ['True Beacon'] },
    ],
  },
  {
    name: 'Meesho', domain: 'meesho.com', city: 'Bengaluru', sector: 'E-commerce', stage: 'Late', founded: 2015,
    oneLiner: 'Low-cost e-commerce for Bharat, connecting small sellers to first-time online buyers.',
    why: 'YC alum solving commerce for the next 500M users; big data and ML problems.',
    tags: ['Backend', 'Java', 'Data Science', 'ML', 'Android', 'Product', 'Growth'],
    founders: [
      { name: 'Vidit Aatrey', role: 'Co-founder & CEO', education: ['IIT Delhi'], pastCompanies: ['ITC', 'InMobi'] },
      { name: 'Sanjeev Barnwal', role: 'Co-founder & CTO', education: ['IIT Delhi'], pastCompanies: ['Sony'] },
    ],
  },
  {
    name: 'Swiggy', domain: 'swiggy.com', city: 'Bengaluru', sector: 'Consumer', stage: 'Public', founded: 2014,
    oneLiner: 'Food delivery and Instamart quick commerce across India.',
    why: 'Massive real-time logistics problems; well-run engineering org.',
    tags: ['Backend', 'Java', 'Data Science', 'ML', 'Android', 'Operations', 'Product'],
    founders: [
      { name: 'Sriharsha Majety', role: 'Co-founder & CEO', education: ['BITS Pilani', 'IIM Calcutta'], pastCompanies: ['Bundl'] },
      { name: 'Nandan Reddy', role: 'Co-founder', education: ['BITS Pilani'], pastCompanies: ['Bundl'] },
    ],
  },
  {
    name: 'PhysicsWallah', domain: 'pw.live', city: 'Noida', sector: 'Edtech', stage: 'Public', founded: 2020,
    oneLiner: 'Affordable test-prep for JEE/NEET started as a YouTube channel.',
    why: 'Profitable edtech with huge reach in tier 2/3 India; mission I believe in.',
    tags: ['Backend', 'React', 'Android', 'Video', 'Content', 'Growth', 'Product'],
    founders: [
      { name: 'Alakh Pandey', role: 'Founder & CEO', education: ['HBTI Kanpur'], pastCompanies: [] },
      { name: 'Prateek Maheshwari', role: 'Co-founder', education: ['IIT BHU'], pastCompanies: [] },
    ],
  },
  {
    name: 'Unacademy', domain: 'unacademy.com', city: 'Bengaluru', sector: 'Edtech', stage: 'Late', founded: 2015,
    oneLiner: 'Live and recorded learning platform for competitive exams.',
    why: 'Strong product team; founders very active with young builders.',
    tags: ['React', 'Backend', 'Python', 'Video', 'Product', 'Growth'],
    founders: [
      { name: 'Gaurav Munjal', role: 'Co-founder & CEO', education: ['NMIMS Mumbai'], pastCompanies: ['Flatchat'] },
      { name: 'Roman Saini', role: 'Co-founder', education: ['AIIMS Delhi'], pastCompanies: ['Indian Administrative Service'] },
    ],
  },
  {
    name: 'BrowserStack', domain: 'browserstack.com', city: 'Mumbai', sector: 'Dev Tools', stage: 'Late', founded: 2011,
    oneLiner: 'Cloud testing on real browsers and devices, used by most of the Fortune 500.',
    why: 'Bootstrapped to scale, global developer product built from Mumbai.',
    tags: ['Backend', 'Node.js', 'Ruby', 'DevOps', 'Infrastructure', 'Frontend', 'Testing'],
    founders: [
      { name: 'Ritesh Arora', role: 'Co-founder & CEO', education: ['IIT Bombay'], pastCompanies: [] },
      { name: 'Nakul Aggarwal', role: 'Co-founder & CTO', education: ['IIT Bombay'], pastCompanies: [] },
    ],
  },
  {
    name: 'Postman', domain: 'postman.com', city: 'Bengaluru', sector: 'Dev Tools', stage: 'Late', founded: 2014,
    oneLiner: 'API platform used by 30M+ developers worldwide.',
    why: 'World-class developer tool that started as a side project in India.',
    tags: ['JavaScript', 'Node.js', 'React', 'Electron', 'APIs', 'Backend', 'DevRel'],
    founders: [
      { name: 'Abhinav Asthana', role: 'Co-founder & CEO', education: ['BITS Pilani'], pastCompanies: ['Yahoo'] },
      { name: 'Ankit Sobti', role: 'Co-founder & CTO', education: [], pastCompanies: ['Yahoo'] },
      { name: 'Abhijit Kane', role: 'Co-founder', education: [], pastCompanies: ['Yahoo'] },
    ],
  },
  {
    name: 'Freshworks', domain: 'freshworks.com', city: 'Chennai', sector: 'SaaS', stage: 'Public', founded: 2010,
    oneLiner: 'Customer support, CRM and ITSM software for businesses worldwide.',
    why: 'Proof that global SaaS can be built from India; strong learning culture.',
    tags: ['Ruby', 'Java', 'React', 'Backend', 'SaaS', 'AI', 'Product'],
    founders: [
      { name: 'Girish Mathrubootham', role: 'Founder', education: [], pastCompanies: ['Zoho'] },
    ],
  },
  {
    name: 'Ather Energy', domain: 'atherenergy.com', city: 'Bengaluru', sector: 'EV / Climate', stage: 'Public', founded: 2013,
    oneLiner: 'Smart electric scooters with in-house hardware, software and charging grid.',
    why: 'Full-stack hardware + software company; rare deep-engineering consumer brand.',
    tags: ['Embedded', 'Hardware', 'Android', 'Backend', 'IoT', 'Data', 'Mechanical'],
    founders: [
      { name: 'Tarun Mehta', role: 'Co-founder & CEO', education: ['IIT Madras'], pastCompanies: [] },
      { name: 'Swapnil Jain', role: 'Co-founder & CTO', education: ['IIT Madras'], pastCompanies: [] },
    ],
  },
  {
    name: 'Lenskart', domain: 'lenskart.com', city: 'Gurugram', sector: 'D2C / Retail', stage: 'Public', founded: 2010,
    oneLiner: 'Omnichannel eyewear brand with its own manufacturing and tech.',
    why: 'Tech used across manufacturing, retail and AR try-on; very execution-driven.',
    tags: ['Backend', 'Android', 'Computer Vision', 'Data', 'Supply Chain', 'Product'],
    founders: [
      { name: 'Peyush Bansal', role: 'Co-founder & CEO', education: ['McGill University', 'IIM Bangalore'], pastCompanies: ['Microsoft'] },
    ],
  },
  {
    name: 'Nykaa', domain: 'nykaa.com', city: 'Mumbai', sector: 'D2C / Retail', stage: 'Public', founded: 2012,
    oneLiner: 'Beauty and fashion e-commerce with its own brands and stores.',
    why: 'Profitable consumer internet company led by a first-time founder at 50.',
    tags: ['Backend', 'React', 'Data', 'Marketing', 'Product', 'Growth'],
    founders: [
      { name: 'Falguni Nayar', role: 'Founder & CEO', education: ['IIM Ahmedabad'], pastCompanies: ['Kotak Mahindra'] },
    ],
  },
  {
    name: 'Urban Company', domain: 'urbancompany.com', city: 'Gurugram', sector: 'Consumer', stage: 'Public', founded: 2014,
    oneLiner: 'Marketplace for trained home-service professionals.',
    why: 'Two-sided marketplace with a real impact on gig-worker income.',
    tags: ['Backend', 'Node.js', 'React', 'Android', 'Data', 'Operations', 'Product'],
    founders: [
      { name: 'Abhiraj Singh Bhal', role: 'Co-founder & CEO', education: ['IIT Kanpur', 'IIM Ahmedabad'], pastCompanies: ['BCG'] },
      { name: 'Varun Khaitan', role: 'Co-founder', education: ['IIT Kharagpur'], pastCompanies: ['BCG'] },
      { name: 'Raghav Chandra', role: 'Co-founder & CTO', education: [], pastCompanies: ['Twitter'] },
    ],
  },
  {
    name: 'Rapido', domain: 'rapido.bike', city: 'Bengaluru', sector: 'Mobility', stage: 'Late', founded: 2015,
    oneLiner: 'Bike taxis, autos and cabs with a zero-commission model for drivers.',
    why: 'Grew by out-executing larger rivals; real-time matching and pricing problems.',
    tags: ['Backend', 'Go', 'Android', 'Data Science', 'Maps', 'Operations'],
    founders: [
      { name: 'Aravind Sanka', role: 'Co-founder', education: ['IIT Kharagpur'], pastCompanies: [] },
      { name: 'Pavan Guntupalli', role: 'Co-founder', education: ['IIT Kharagpur'], pastCompanies: [] },
      { name: 'Rishikesh SR', role: 'Co-founder', education: [], pastCompanies: [] },
    ],
  },
  {
    name: 'Licious', domain: 'licious.in', city: 'Bengaluru', sector: 'D2C / Retail', stage: 'Growth', founded: 2015,
    oneLiner: 'Farm-to-fork fresh meat and seafood brand with its own cold chain.',
    why: 'India\'s first D2C unicorn; supply-chain tech plus consumer brand.',
    tags: ['Backend', 'Supply Chain', 'Android', 'Data', 'Operations', 'Marketing'],
    founders: [
      { name: 'Abhay Hanjura', role: 'Co-founder', education: [], pastCompanies: [] },
      { name: 'Vivek Gupta', role: 'Co-founder', education: [], pastCompanies: [] },
    ],
  },
  {
    name: 'slice', domain: 'sliceit.com', city: 'Bengaluru', sector: 'Fintech', stage: 'Growth', founded: 2016,
    oneLiner: 'Consumer fintech, now a small finance bank, built for young Indians.',
    why: 'Bold product bets and a young, fast team.',
    tags: ['Backend', 'Android', 'iOS', 'Design', 'Product', 'Risk', 'Data'],
    founders: [
      { name: 'Rajan Bajaj', role: 'Founder & CEO', education: ['IIT Kharagpur'], pastCompanies: ['Flipkart'] },
    ],
  },
  {
    name: 'Jupiter', domain: 'jupiter.money', city: 'Mumbai', sector: 'Fintech', stage: 'Growth', founded: 2019,
    oneLiner: 'Neobank app for everyday banking, payments and credit.',
    why: 'Second-time founder; strong product and design focus.',
    tags: ['Android', 'iOS', 'Backend', 'Design', 'Product', 'Fintech'],
    founders: [
      { name: 'Jitendra Gupta', role: 'Founder & CEO', education: [], pastCompanies: ['Citrus Pay', 'PayU'] },
    ],
  },
  {
    name: 'Fi Money', domain: 'fi.money', city: 'Bengaluru', sector: 'Fintech', stage: 'Growth', founded: 2019,
    oneLiner: 'Money app for salaried millennials, built by ex-Google Pay leaders.',
    why: 'Google-grade engineering standards in an early-stage team.',
    tags: ['Go', 'Backend', 'Android', 'Design', 'Product', 'Data'],
    founders: [
      { name: 'Sujith Narayanan', role: 'Co-founder & CEO', education: [], pastCompanies: ['Google'] },
      { name: 'Sumit Gwalani', role: 'Co-founder', education: [], pastCompanies: ['Google'] },
    ],
  },
  {
    name: 'smallcase', domain: 'smallcase.com', city: 'Bengaluru', sector: 'Fintech', stage: 'Growth', founded: 2015,
    oneLiner: 'Thematic stock portfolios distributed through 300+ brokers and apps.',
    why: 'B2B2C fintech infrastructure with a small, senior engineering team.',
    tags: ['React', 'Node.js', 'Backend', 'APIs', 'Fintech', 'Product'],
    founders: [
      { name: 'Vasanth Kamath', role: 'Co-founder & CEO', education: ['IIT Kharagpur'], pastCompanies: [] },
      { name: 'Anugrah Shrivastava', role: 'Co-founder', education: ['IIT Kharagpur'], pastCompanies: [] },
      { name: 'Rohan Gupta', role: 'Co-founder', education: ['IIT Kharagpur'], pastCompanies: [] },
    ],
  },
  {
    name: 'Sarvam AI', domain: 'sarvam.ai', city: 'Bengaluru', sector: 'AI', stage: 'Early', founded: 2023,
    oneLiner: 'Full-stack generative AI for India: Indic language models, voice and agents.',
    why: 'Building foundation models for Indian languages; frontier AI work at home.',
    tags: ['ML', 'LLM', 'Python', 'PyTorch', 'Speech', 'Research', 'Backend'],
    founders: [
      { name: 'Vivek Raghavan', role: 'Co-founder', education: ['Carnegie Mellon University'], pastCompanies: ['UIDAI (Aadhaar)'] },
      { name: 'Pratyush Kumar', role: 'Co-founder', education: ['IIT Bombay', 'ETH Zurich'], pastCompanies: ['IBM Research', 'Microsoft Research', 'AI4Bharat'] },
    ],
  },
  {
    name: 'Ultrahuman', domain: 'ultrahuman.com', city: 'Bengaluru', sector: 'Healthtech', stage: 'Growth', founded: 2019,
    oneLiner: 'Smart ring and glucose wearables for metabolic health.',
    why: 'Global hardware + health-data product shipped from India.',
    tags: ['Hardware', 'Embedded', 'iOS', 'Android', 'Data Science', 'ML', 'Health'],
    founders: [
      { name: 'Mohit Kumar', role: 'Co-founder & CEO', education: [], pastCompanies: ['Runnr'] },
      { name: 'Vatsal Singhal', role: 'Co-founder & CTO', education: [], pastCompanies: [] },
    ],
  },
  {
    name: 'Atlan', domain: 'atlan.com', city: 'Delhi NCR', sector: 'SaaS', stage: 'Growth', founded: 2019,
    oneLiner: 'Active metadata platform: a collaborative workspace for data teams.',
    why: 'Remote-first, globally sold data tooling; known for great culture.',
    tags: ['Data Engineering', 'Python', 'React', 'Backend', 'SaaS', 'AI'],
    founders: [
      { name: 'Prukalpa Sankar', role: 'Co-founder', education: ['Nanyang Technological University'], pastCompanies: ['SocialCops'] },
      { name: 'Varun Banka', role: 'Co-founder', education: [], pastCompanies: ['SocialCops'] },
    ],
  },
  {
    name: 'Hasura', domain: 'hasura.io', city: 'Bengaluru', sector: 'Dev Tools', stage: 'Growth', founded: 2017,
    oneLiner: 'Instant GraphQL and data APIs over your databases.',
    why: 'Open-source developer tool with a global community.',
    tags: ['Haskell', 'Rust', 'GraphQL', 'Backend', 'Open Source', 'Databases', 'DevRel'],
    founders: [
      { name: 'Tanmai Gopal', role: 'Co-founder & CEO', education: ['IIT Madras'], pastCompanies: [] },
      { name: 'Rajoshi Ghosh', role: 'Co-founder', education: [], pastCompanies: [] },
    ],
  },
  {
    name: 'Setu', domain: 'setu.co', city: 'Bengaluru', sector: 'Fintech', stage: 'Acquired', founded: 2018,
    oneLiner: 'APIs for payments, account aggregation and bill pay (part of Pine Labs).',
    why: 'Deep India Stack (UPI, AA) infrastructure work.',
    tags: ['Backend', 'APIs', 'Go', 'Fintech', 'DevRel'],
    founders: [
      { name: 'Sahil Kini', role: 'Co-founder', education: [], pastCompanies: [] },
      { name: 'Nikhil Kumar', role: 'Co-founder', education: [], pastCompanies: [] },
    ],
  },
  {
    name: 'Zomato (Eternal)', domain: 'zomato.com', city: 'Gurugram', sector: 'Consumer', stage: 'Public', founded: 2008,
    oneLiner: 'Food delivery, Blinkit, District and Hyperpure under the Eternal group.',
    why: 'Founder-led public company that still moves like a startup.',
    tags: ['Backend', 'Go', 'Android', 'Data Science', 'ML', 'Product', 'Design'],
    founders: [
      { name: 'Deepinder Goyal', role: 'Founder', education: ['IIT Delhi'], pastCompanies: ['Bain & Company'] },
    ],
  },
  {
    name: 'Blinkit', domain: 'blinkit.com', city: 'Gurugram', sector: 'Quick Commerce', stage: 'Public', founded: 2013,
    oneLiner: 'Quick-commerce leader delivering in minutes across 100+ cities.',
    why: 'Fast-growing unit with serious logistics and forecasting problems.',
    tags: ['Backend', 'Data Science', 'Supply Chain', 'Android', 'Operations'],
    founders: [
      { name: 'Albinder Dhindsa', role: 'Co-founder & CEO', education: ['IIT Delhi', 'Columbia Business School'], pastCompanies: ['Zomato'] },
    ],
  },
  {
    name: 'Pocket FM', domain: 'pocketfm.com', city: 'Bengaluru', sector: 'Media', stage: 'Growth', founded: 2018,
    oneLiner: 'Audio series platform, now big in the US with AI-assisted content.',
    why: 'Indian consumer app winning abroad; heavy use of GenAI in production.',
    tags: ['Android', 'Backend', 'ML', 'LLM', 'Content', 'Growth', 'Data'],
    founders: [
      { name: 'Rohan Nayak', role: 'Co-founder & CEO', education: ['IIT Kharagpur'], pastCompanies: [] },
      { name: 'Prateek Dixit', role: 'Co-founder', education: [], pastCompanies: [] },
      { name: 'Nishanth KS', role: 'Co-founder', education: [], pastCompanies: [] },
    ],
  },
  {
    name: 'ShareChat', domain: 'sharechat.com', city: 'Bengaluru', sector: 'Media', stage: 'Late', founded: 2015,
    oneLiner: 'Social media and short video (Moj) in Indian languages.',
    why: 'Recommendation systems at scale for 100M+ Indic users.',
    tags: ['ML', 'Recommendation Systems', 'Backend', 'Go', 'Android', 'Data'],
    founders: [
      { name: 'Ankush Sachdeva', role: 'Co-founder & CEO', education: ['IIT Kanpur'], pastCompanies: [] },
      { name: 'Bhanu Pratap Singh', role: 'Co-founder', education: ['IIT Kanpur'], pastCompanies: [] },
      { name: 'Farid Ahsan', role: 'Co-founder', education: ['IIT Kanpur'], pastCompanies: [] },
    ],
  },
  {
    name: 'Dream Sports', domain: 'dream11.com', city: 'Mumbai', sector: 'Consumer', stage: 'Late', founded: 2008,
    oneLiner: 'Parent of Dream11, FanCode and other sports-tech products.',
    why: 'Handles some of the largest traffic spikes on the internet during cricket matches.',
    tags: ['Backend', 'Distributed Systems', 'Android', 'iOS', 'Data', 'DevOps'],
    founders: [
      { name: 'Harsh Jain', role: 'Co-founder & CEO', education: ['University of Pennsylvania', 'Columbia Business School'], pastCompanies: [] },
      { name: 'Bhavit Sheth', role: 'Co-founder', education: [], pastCompanies: [] },
    ],
  },
  {
    name: 'Innovaccer', domain: 'innovaccer.com', city: 'Noida', sector: 'Healthtech', stage: 'Late', founded: 2014,
    oneLiner: 'Healthcare data and AI platform used by US health systems.',
    why: 'Enterprise data + AI products built largely out of Noida.',
    tags: ['Data Engineering', 'Python', 'ML', 'React', 'Backend', 'Health', 'SaaS'],
    founders: [
      { name: 'Abhinav Shashank', role: 'Co-founder & CEO', education: ['IIT Kharagpur'], pastCompanies: [] },
      { name: 'Kanav Hasija', role: 'Co-founder', education: ['IIT Kharagpur'], pastCompanies: [] },
      { name: 'Sandeep Gupta', role: 'Co-founder', education: [], pastCompanies: [] },
    ],
  },
  {
    name: 'Scaler', domain: 'scaler.com', city: 'Bengaluru', sector: 'Edtech', stage: 'Growth', founded: 2019,
    oneLiner: 'Upskilling for software engineers; also runs InterviewBit and Scaler School of Technology.',
    why: 'Founders are engineers; deep understanding of tech careers.',
    tags: ['React', 'Ruby', 'Backend', 'Product', 'Content', 'Growth'],
    founders: [
      { name: 'Abhimanyu Saxena', role: 'Co-founder', education: ['IIIT Hyderabad'], pastCompanies: ['Fab.com'] },
      { name: 'Anshuman Singh', role: 'Co-founder', education: ['IIIT Hyderabad'], pastCompanies: ['Facebook'] },
    ],
  },
  {
    name: 'Sprinto', domain: 'sprinto.com', city: 'Bengaluru', sector: 'SaaS', stage: 'Growth', founded: 2020,
    oneLiner: 'Automates SOC 2, ISO 27001 and other security compliance for SaaS companies.',
    why: 'Second-time founders; global B2B SaaS with fast growth.',
    tags: ['Backend', 'Node.js', 'React', 'Security', 'SaaS', 'Product'],
    founders: [
      { name: 'Girish Redekar', role: 'Co-founder & CEO', education: [], pastCompanies: ['RecruiterBox'] },
      { name: 'Raghuveer Kancherla', role: 'Co-founder', education: [], pastCompanies: ['RecruiterBox'] },
    ],
  },
  {
    name: 'Rocketlane', domain: 'rocketlane.com', city: 'Chennai', sector: 'SaaS', stage: 'Growth', founded: 2020,
    oneLiner: 'Customer onboarding and professional-services automation platform.',
    why: 'Ex-Freshworks founder; strong product-led SaaS playbook.',
    tags: ['React', 'Java', 'Backend', 'SaaS', 'AI', 'Product', 'Design'],
    founders: [
      { name: 'Srikrishnan Ganesan', role: 'Co-founder & CEO', education: [], pastCompanies: ['Konotor', 'Freshworks'] },
    ],
  },
  {
    name: 'Cult.fit', domain: 'cult.fit', city: 'Bengaluru', sector: 'Healthtech', stage: 'Late', founded: 2016,
    oneLiner: 'Gyms, group classes, home workouts and health care under one brand.',
    why: 'Myntra founder\'s second company; online + offline product mix.',
    tags: ['Backend', 'Android', 'iOS', 'Data', 'Product', 'Operations'],
    founders: [
      { name: 'Mukesh Bansal', role: 'Co-founder', education: ['IIT Kanpur'], pastCompanies: ['Myntra'] },
      { name: 'Ankit Nagori', role: 'Co-founder', education: [], pastCompanies: ['Flipkart'] },
    ],
  },
  {
    name: 'Polygon Labs', domain: 'polygon.technology', city: 'Bengaluru', sector: 'Web3', stage: 'Growth', founded: 2017,
    oneLiner: 'Ethereum scaling and payments infrastructure, founded in India.',
    why: 'Global open-source protocol work, cryptography and distributed systems.',
    tags: ['Go', 'Rust', 'Solidity', 'Cryptography', 'Distributed Systems', 'Open Source'],
    founders: [
      { name: 'Sandeep Nailwal', role: 'Co-founder', education: [], pastCompanies: [] },
      { name: 'Jaynti Kanani', role: 'Co-founder', education: [], pastCompanies: ['Housing.com'] },
      { name: 'Anurag Arjun', role: 'Co-founder', education: [], pastCompanies: [] },
    ],
  },
  {
    name: 'CoinDCX', domain: 'coindcx.com', city: 'Mumbai', sector: 'Web3', stage: 'Growth', founded: 2018,
    oneLiner: "One of India's largest crypto exchanges.",
    why: 'High-throughput trading systems and strict security engineering.',
    tags: ['Backend', 'Security', 'Android', 'iOS', 'Fintech', 'Distributed Systems'],
    founders: [
      { name: 'Sumit Gupta', role: 'Co-founder & CEO', education: ['IIT Bombay'], pastCompanies: [] },
      { name: 'Neeraj Khandelwal', role: 'Co-founder', education: ['IIT Bombay'], pastCompanies: [] },
    ],
  },
  {
    name: 'Skyroot Aerospace', domain: 'skyroot.in', city: 'Hyderabad', sector: 'Spacetech', stage: 'Growth', founded: 2018,
    oneLiner: 'Private orbital launch vehicles (Vikram series); first private Indian rocket launch.',
    why: 'Rocket science, literally. Ex-ISRO founders building India\'s private space sector.',
    tags: ['Aerospace', 'Embedded', 'Mechanical', 'Simulation', 'Hardware', 'Python'],
    founders: [
      { name: 'Pawan Kumar Chandana', role: 'Co-founder & CEO', education: ['IIT Kharagpur'], pastCompanies: ['ISRO'] },
      { name: 'Naga Bharath Daka', role: 'Co-founder & COO', education: ['IIT Kharagpur'], pastCompanies: ['ISRO'] },
    ],
  },
  {
    name: 'Agnikul Cosmos', domain: 'agnikul.in', city: 'Chennai', sector: 'Spacetech', stage: 'Growth', founded: 2017,
    oneLiner: 'Small launch vehicles with 3D-printed engines, incubated at IIT Madras.',
    why: 'Flew the world\'s first single-piece 3D-printed rocket engine.',
    tags: ['Aerospace', 'Mechanical', 'Embedded', 'Simulation', 'Hardware'],
    founders: [
      { name: 'Srinath Ravichandran', role: 'Co-founder & CEO', education: [], pastCompanies: [] },
      { name: 'Moin SPM', role: 'Co-founder & COO', education: [], pastCompanies: [] },
    ],
  },
  {
    name: 'Pixxel', domain: 'pixxel.space', city: 'Bengaluru', sector: 'Spacetech', stage: 'Growth', founded: 2019,
    oneLiner: 'Hyperspectral imaging satellites for agriculture, climate and mining.',
    why: 'Satellites + ML on earth-observation data; started by BITS students.',
    tags: ['ML', 'Computer Vision', 'Python', 'Aerospace', 'Data Science', 'Embedded'],
    founders: [
      { name: 'Awais Ahmed', role: 'Co-founder & CEO', education: ['BITS Pilani'], pastCompanies: [] },
      { name: 'Kshitij Khandelwal', role: 'Co-founder & CTO', education: ['BITS Pilani'], pastCompanies: [] },
    ],
  },
  {
    name: 'Zetwerk', domain: 'zetwerk.com', city: 'Bengaluru', sector: 'B2B / Manufacturing', stage: 'Late', founded: 2018,
    oneLiner: 'Manufacturing network for custom parts across industries.',
    why: 'Software that runs a global manufacturing supply chain.',
    tags: ['Backend', 'Node.js', 'React', 'Supply Chain', 'Operations', 'Data'],
    founders: [
      { name: 'Amrit Acharya', role: 'Co-founder & CEO', education: ['IIT Madras'], pastCompanies: ['ITC'] },
      { name: 'Srinath Ramakrishnan', role: 'Co-founder', education: ['IIT Madras'], pastCompanies: ['ITC'] },
    ],
  },
  {
    name: 'OfBusiness', domain: 'ofbusiness.com', city: 'Gurugram', sector: 'B2B / Manufacturing', stage: 'Late', founded: 2015,
    oneLiner: 'Raw-material procurement and financing for SMEs.',
    why: 'Profitable B2B unicorn; business-heavy roles with tech leverage.',
    tags: ['Backend', 'Data', 'Fintech', 'Operations', 'Product'],
    founders: [
      { name: 'Asish Mohapatra', role: 'Co-founder & CEO', education: ['IIT Kharagpur'], pastCompanies: [] },
      { name: 'Ruchi Kalra', role: 'Co-founder', education: [], pastCompanies: [] },
    ],
  },
  {
    name: 'Juspay', domain: 'juspay.in', city: 'Bengaluru', sector: 'Fintech', stage: 'Growth', founded: 2012,
    oneLiner: 'Payment orchestration behind many Indian apps; open-sourced Hyperswitch.',
    why: 'Functional programming (Haskell, PureScript) and open source at scale.',
    tags: ['Haskell', 'Rust', 'Backend', 'Payments', 'Open Source', 'Functional Programming'],
    founders: [
      { name: 'Vimal Kumar', role: 'Founder & CEO', education: [], pastCompanies: ['Amazon'] },
      { name: 'Sheetal Lalwani', role: 'Co-founder', education: [], pastCompanies: [] },
    ],
  },
  {
    name: 'Groww', domain: 'groww.in', city: 'Bengaluru', sector: 'Fintech', stage: 'Public', founded: 2016,
    oneLiner: 'Simple investing app for stocks and mutual funds; India\'s largest broker by users.',
    why: 'Simplicity-first product built by ex-Flipkart team.',
    tags: ['Backend', 'Java', 'Android', 'React', 'Fintech', 'Product', 'Design'],
    founders: [
      { name: 'Lalit Keshre', role: 'Co-founder & CEO', education: ['IIT Bombay'], pastCompanies: ['Flipkart'] },
      { name: 'Ishan Bansal', role: 'Co-founder', education: [], pastCompanies: ['Flipkart'] },
    ],
  },
  {
    name: 'Moglix', domain: 'moglix.com', city: 'Noida', sector: 'B2B / Manufacturing', stage: 'Late', founded: 2015,
    oneLiner: 'B2B commerce for industrial supplies and manufacturing.',
    why: 'Ex-Google founder digitising a large offline industry.',
    tags: ['Backend', 'Supply Chain', 'Data', 'Product', 'Operations'],
    founders: [
      { name: 'Rahul Garg', role: 'Founder & CEO', education: ['IIT Kanpur', 'ISB Hyderabad'], pastCompanies: ['Google'] },
    ],
  },
  {
    name: 'Navi', domain: 'navi.com', city: 'Bengaluru', sector: 'Fintech', stage: 'Growth', founded: 2018,
    oneLiner: 'Loans, insurance, UPI and mutual funds in one app.',
    why: 'Flipkart co-founder\'s second act; heavy tech and data investment.',
    tags: ['Backend', 'Kotlin', 'Android', 'Data Science', 'Fintech', 'Product'],
    founders: [
      { name: 'Sachin Bansal', role: 'Founder & CEO', education: ['IIT Delhi'], pastCompanies: ['Flipkart', 'Amazon'] },
    ],
  },
  {
    name: 'Krutrim', domain: 'olakrutrim.com', city: 'Bengaluru', sector: 'AI', stage: 'Growth', founded: 2023,
    oneLiner: 'Indian AI models and cloud, from the Ola group.',
    why: 'Large-scale AI infra and model training in India.',
    tags: ['ML', 'LLM', 'Python', 'Cloud', 'Infrastructure', 'GPU'],
    founders: [
      { name: 'Bhavish Aggarwal', role: 'Founder', education: ['IIT Bombay'], pastCompanies: ['Microsoft Research', 'Ola'] },
    ],
  },
  {
    name: 'Darwinbox', domain: 'darwinbox.com', city: 'Hyderabad', sector: 'HR Tech', stage: 'Growth', founded: 2015,
    oneLiner: 'Cloud HR platform for large enterprises across Asia.',
    why: 'Enterprise SaaS from Hyderabad competing with global giants.',
    tags: ['Backend', 'PHP', 'React', 'SaaS', 'AI', 'Product'],
    founders: [
      { name: 'Jayant Paleti', role: 'Co-founder', education: [], pastCompanies: [] },
      { name: 'Chaitanya Peddi', role: 'Co-founder', education: [], pastCompanies: [] },
      { name: 'Rohit Chennamaneni', role: 'Co-founder', education: [], pastCompanies: [] },
    ],
  },
  {
    name: 'apna', domain: 'apna.co', city: 'Bengaluru', sector: 'HR Tech', stage: 'Growth', founded: 2019,
    oneLiner: 'Jobs and professional network for India\'s blue- and grey-collar workforce.',
    why: 'Careers and hiring for the next 100M workers: close to Proofr\'s space.',
    tags: ['Android', 'Backend', 'ML', 'Search', 'Growth', 'Product'],
    founders: [
      { name: 'Nirmit Parikh', role: 'Founder & CEO', education: [], pastCompanies: ['Apple'] },
    ],
  },
  {
    name: 'PhonePe', domain: 'phonepe.com', city: 'Bengaluru', sector: 'Fintech', stage: 'Late', founded: 2015,
    oneLiner: "India's largest UPI app plus insurance, investing and commerce.",
    why: 'Billions of transactions a month: serious scale engineering.',
    tags: ['Java', 'Backend', 'Distributed Systems', 'Android', 'Payments', 'Data'],
    founders: [
      { name: 'Sameer Nigam', role: 'Co-founder & CEO', education: ['University of Pennsylvania'], pastCompanies: ['Flipkart'] },
      { name: 'Rahul Chari', role: 'Co-founder & CTO', education: [], pastCompanies: ['Flipkart'] },
    ],
  },
  {
    name: 'Khatabook', domain: 'khatabook.com', city: 'Bengaluru', sector: 'Fintech', stage: 'Growth', founded: 2019,
    oneLiner: 'Digital ledger and business tools for small merchants.',
    why: 'Mobile-first product for MSMEs with deep vernacular UX work.',
    tags: ['Android', 'Kotlin', 'Backend', 'Product', 'Design', 'Growth'],
    founders: [
      { name: 'Ravish Naresh', role: 'Co-founder & CEO', education: ['IIT Kharagpur'], pastCompanies: ['Instavans'] },
    ],
  },
];

export default startups;
