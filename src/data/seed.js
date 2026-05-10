import 'dotenv/config';
import mysql from 'mysql2/promise';

// ─── Connect directly (not through the pool, since DB might not exist yet) ─
const connection = await mysql.createConnection({
  host:     process.env.DB_HOST,
  user:     process.env.DB_USER,
  password: process.env.DB_PASS,
});

try {
  // ── 1. Create database if it doesn't exist ──────────────────────
  await connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME}`);
  await connection.query(`USE ${process.env.DB_NAME}`);
  console.log(`Database "${process.env.DB_NAME}" ready`);

  // ── 2. Drop existing tables (order matters — foreign keys) ──────
  await connection.query('DROP TABLE IF EXISTS employment');
  await connection.query('DROP TABLE IF EXISTS certifications');
  await connection.query('DROP TABLE IF EXISTS degrees');
  await connection.query('DROP TABLE IF EXISTS bids');
  await connection.query('DROP TABLE IF EXISTS alumni');

  // ── 3. Create tables ───────────────────────────────────────────
  await connection.query(`
    CREATE TABLE alumni (
      id INT PRIMARY KEY AUTO_INCREMENT,
      first_name VARCHAR(100) NOT NULL,
      last_name VARCHAR(100) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      bio TEXT,
      linkedin_url VARCHAR(500),
      profile_image_url VARCHAR(500),
      field_of_study VARCHAR(200),
      graduation_year INT,
      is_featured BOOLEAN DEFAULT FALSE,
      featured_date DATE NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await connection.query(`
    CREATE TABLE degrees (
      id INT PRIMARY KEY AUTO_INCREMENT,
      alumni_id INT NOT NULL,
      degree_name VARCHAR(200) NOT NULL,
      institution VARCHAR(200) NOT NULL,
      degree_url VARCHAR(500),
      completion_date DATE,
      FOREIGN KEY (alumni_id) REFERENCES alumni(id) ON DELETE CASCADE
    )
  `);

  await connection.query(`
    CREATE TABLE certifications (
      id INT PRIMARY KEY AUTO_INCREMENT,
      alumni_id INT NOT NULL,
      cert_name VARCHAR(200) NOT NULL,
      issuing_body VARCHAR(200) NOT NULL,
      cert_url VARCHAR(500),
      cert_type ENUM('certification', 'licence', 'short_course') DEFAULT 'certification',
      completion_date DATE,
      FOREIGN KEY (alumni_id) REFERENCES alumni(id) ON DELETE CASCADE
    )
  `);

  await connection.query(`
    CREATE TABLE employment (
      id INT PRIMARY KEY AUTO_INCREMENT,
      alumni_id INT NOT NULL,
      company VARCHAR(200) NOT NULL,
      job_title VARCHAR(200) NOT NULL,
      start_date DATE,
      end_date DATE NULL,
      is_current BOOLEAN DEFAULT FALSE,
      FOREIGN KEY (alumni_id) REFERENCES alumni(id) ON DELETE CASCADE
    )
  `);

  await connection.query(`
    CREATE TABLE bids (
      id INT PRIMARY KEY AUTO_INCREMENT,
      alumni_id INT NOT NULL,
      amount DECIMAL(10, 2) NOT NULL,
      bid_date DATE NOT NULL,
      is_winner BOOLEAN DEFAULT FALSE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (alumni_id) REFERENCES alumni(id) ON DELETE CASCADE
    )
  `);

  console.log('Tables created');

  // ── 4. Seed alumni ─────────────────────────────────────────────
  const alumniData = [
    ['Amara', 'Perera', 'amara.perera@eastminster.ac.uk', 'Full-stack developer passionate about EdTech. Built learning platforms used by 10,000+ students.', 'https://linkedin.com/in/amaraperera', '/images/amara.jpg', 'Computer Science', 2019],
    ['James', 'Chen', 'james.chen@eastminster.ac.uk', 'Data scientist at a top fintech firm. Specialises in fraud detection using ML.', 'https://linkedin.com/in/jameschen', '/images/james.jpg', 'Data Science', 2020],
    ['Fatima', 'Al-Hassan', 'fatima.alhassan@eastminster.ac.uk', 'Cybersecurity consultant advising Fortune 500 companies on zero-trust architectures.', 'https://linkedin.com/in/fatimaalhassan', '/images/fatima.jpg', 'Cybersecurity', 2018],
    ['Liam', 'O\'Brien', 'liam.obrien@eastminster.ac.uk', 'Product manager at a SaaS startup. Passionate about user-centric design.', 'https://linkedin.com/in/liamobrien', '/images/liam.jpg', 'Business IT', 2021],
    ['Priya', 'Sharma', 'priya.sharma@eastminster.ac.uk', 'AI researcher focused on natural language processing and large language models.', 'https://linkedin.com/in/priyasharma', '/images/priya.jpg', 'Artificial Intelligence', 2017],
    ['Marcus', 'Williams', 'marcus.williams@eastminster.ac.uk', 'DevOps engineer building CI/CD pipelines for cloud-native applications.', 'https://linkedin.com/in/marcuswilliams', '/images/marcus.jpg', 'Software Engineering', 2020],
    ['Sofia', 'Rossi', 'sofia.rossi@eastminster.ac.uk', 'UX designer creating accessible digital experiences for healthcare platforms.', 'https://linkedin.com/in/sofiarossi', '/images/sofia.jpg', 'Human-Computer Interaction', 2019],
    ['David', 'Kim', 'david.kim@eastminster.ac.uk', 'Blockchain developer building DeFi protocols. Former hackathon winner.', 'https://linkedin.com/in/davidkim', '/images/david.jpg', 'Computer Science', 2021],
    ['Zara', 'Nkosi', 'zara.nkosi@eastminster.ac.uk', 'Cloud architect at a major consultancy. AWS Solutions Architect certified.', 'https://linkedin.com/in/zarankosi', '/images/zara.jpg', 'Cloud Computing', 2018],
    ['Tom', 'Baker', 'tom.baker@eastminster.ac.uk', 'Mobile app developer with 3 apps in the App Store. Flutter and React Native.', 'https://linkedin.com/in/tombaker', '/images/tom.jpg', 'Mobile Development', 2022],
    ['Nina', 'Patel', 'nina.patel@eastminster.ac.uk', 'Machine learning engineer working on computer vision for autonomous vehicles.', 'https://linkedin.com/in/ninapatel', '/images/nina.jpg', 'Artificial Intelligence', 2019],
    ['Alex', 'Taylor', 'alex.taylor@eastminster.ac.uk', 'Technical writer and developer advocate at a major API company.', 'https://linkedin.com/in/alextaylor', '/images/alex.jpg', 'Software Engineering', 2020],
    ['Mei', 'Wong', 'mei.wong@eastminster.ac.uk', 'Database administrator managing petabyte-scale systems for an e-commerce giant.', 'https://linkedin.com/in/meiwong', '/images/mei.jpg', 'Data Science', 2017],
    ['Ryan', 'Murphy', 'ryan.murphy@eastminster.ac.uk', 'Penetration tester and security researcher. Found critical CVEs in open-source tools.', 'https://linkedin.com/in/ryanmurphy', '/images/ryan.jpg', 'Cybersecurity', 2021],
    ['Isla', 'Campbell', 'isla.campbell@eastminster.ac.uk', 'Frontend engineer building design systems at a major bank. Accessibility advocate.', 'https://linkedin.com/in/islacampbell', '/images/isla.jpg', 'Human-Computer Interaction', 2022]
  ];

  for (const a of alumniData) {
    await connection.query(
      `INSERT INTO alumni (first_name, last_name, email, bio, linkedin_url, profile_image_url, field_of_study, graduation_year)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      a
    );
  }
  console.log(`${alumniData.length} alumni inserted`);

  // ── 5. Seed degrees ────────────────────────────────────────────
  const degreesData = [
    [1, 'BSc Computer Science', 'University of Eastminster', 'https://eastminster.ac.uk/courses/cs', '2019-07-15'],
    [2, 'BSc Data Science', 'University of Eastminster', 'https://eastminster.ac.uk/courses/ds', '2020-07-15'],
    [3, 'BSc Cybersecurity', 'University of Eastminster', 'https://eastminster.ac.uk/courses/cyber', '2018-07-15'],
    [4, 'BSc Business IT', 'University of Eastminster', 'https://eastminster.ac.uk/courses/bit', '2021-07-15'],
    [5, 'MSc Artificial Intelligence', 'University of Eastminster', 'https://eastminster.ac.uk/courses/ai', '2017-07-15'],
    [5, 'BSc Computer Science', 'University of Eastminster', 'https://eastminster.ac.uk/courses/cs', '2015-07-15'],
    [6, 'BSc Software Engineering', 'University of Eastminster', 'https://eastminster.ac.uk/courses/se', '2020-07-15'],
    [7, 'BSc Human-Computer Interaction', 'University of Eastminster', 'https://eastminster.ac.uk/courses/hci', '2019-07-15'],
    [8, 'BSc Computer Science', 'University of Eastminster', 'https://eastminster.ac.uk/courses/cs', '2021-07-15'],
    [9, 'BSc Cloud Computing', 'University of Eastminster', 'https://eastminster.ac.uk/courses/cloud', '2018-07-15'],
    [10, 'BSc Mobile Development', 'University of Eastminster', 'https://eastminster.ac.uk/courses/mobile', '2022-07-15'],
    [11, 'MSc Artificial Intelligence', 'University of Eastminster', 'https://eastminster.ac.uk/courses/ai', '2019-07-15'],
    [12, 'BSc Software Engineering', 'University of Eastminster', 'https://eastminster.ac.uk/courses/se', '2020-07-15'],
    [13, 'BSc Data Science', 'University of Eastminster', 'https://eastminster.ac.uk/courses/ds', '2017-07-15'],
    [14, 'BSc Cybersecurity', 'University of Eastminster', 'https://eastminster.ac.uk/courses/cyber', '2021-07-15'],
    [15, 'BSc Human-Computer Interaction', 'University of Eastminster', 'https://eastminster.ac.uk/courses/hci', '2022-07-15']
  ];

  for (const d of degreesData) {
    await connection.query(
      `INSERT INTO degrees (alumni_id, degree_name, institution, degree_url, completion_date)
       VALUES (?, ?, ?, ?, ?)`,
      d
    );
  }
  console.log(`${degreesData.length} degrees inserted`);

  // ── 6. Seed certifications / licences / short courses ──────────
  const certsData = [
    [1, 'AWS Certified Developer', 'Amazon Web Services', 'https://aws.amazon.com/certification/developer', 'certification', '2021-03-10'],
    [1, 'MongoDB Certified Developer', 'MongoDB Inc', 'https://university.mongodb.com', 'certification', '2020-11-20'],
    [2, 'Google Data Analytics Certificate', 'Google', 'https://grow.google/dataanalytics', 'certification', '2021-06-15'],
    [2, 'TensorFlow Developer Certificate', 'Google', 'https://www.tensorflow.org/certificate', 'certification', '2022-01-20'],
    [3, 'CISSP', 'ISC2', 'https://www.isc2.org/cissp', 'licence', '2020-09-01'],
    [3, 'CompTIA Security+', 'CompTIA', 'https://www.comptia.org/certifications/security', 'certification', '2019-05-15'],
    [5, 'Deep Learning Specialisation', 'Coursera / DeepLearning.AI', 'https://www.coursera.org/specializations/deep-learning', 'short_course', '2018-08-20'],
    [6, 'Kubernetes Administrator (CKA)', 'CNCF', 'https://www.cncf.io/certification/cka', 'certification', '2022-02-14'],
    [6, 'HashiCorp Terraform Associate', 'HashiCorp', 'https://www.hashicorp.com/certification/terraform-associate', 'certification', '2021-10-05'],
    [8, 'Certified Blockchain Developer', 'Blockchain Council', 'https://www.blockchain-council.org', 'certification', '2022-04-18'],
    [9, 'AWS Solutions Architect Professional', 'Amazon Web Services', 'https://aws.amazon.com/certification/solutions-architect-professional', 'certification', '2020-12-01'],
    [9, 'Azure Administrator Associate', 'Microsoft', 'https://learn.microsoft.com/en-us/certifications/azure-administrator', 'certification', '2021-07-22'],
    [10, 'Google Associate Android Developer', 'Google', 'https://developers.google.com/certification/associate-android-developer', 'certification', '2023-01-10'],
    [11, 'NVIDIA Deep Learning Institute — Computer Vision', 'NVIDIA', 'https://www.nvidia.com/en-us/training', 'short_course', '2020-06-30'],
    [14, 'Certified Ethical Hacker (CEH)', 'EC-Council', 'https://www.eccouncil.org/ceh', 'certification', '2022-08-15'],
    [14, 'OSCP', 'OffSec', 'https://www.offsec.com/courses/pen-200', 'licence', '2023-03-01'],
    [15, 'Google UX Design Certificate', 'Google', 'https://grow.google/uxdesign', 'short_course', '2023-05-20']
  ];

  for (const c of certsData) {
    await connection.query(
      `INSERT INTO certifications (alumni_id, cert_name, issuing_body, cert_url, cert_type, completion_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      c
    );
  }
  console.log(`${certsData.length} certifications inserted`);

  // ── 7. Seed employment ─────────────────────────────────────────
  const employmentData = [
    [1, 'EduTech Solutions', 'Senior Full-Stack Developer', '2020-01-15', null, true],
    [1, 'Freelance', 'Web Developer', '2019-08-01', '2019-12-31', false],
    [2, 'FinGuard Analytics', 'Data Scientist', '2021-03-01', null, true],
    [3, 'SecureNet Consulting', 'Senior Cybersecurity Consultant', '2019-06-01', null, true],
    [4, 'LaunchPad SaaS', 'Product Manager', '2022-01-10', null, true],
    [4, 'Tech Innovations Ltd', 'Junior PM', '2021-08-01', '2021-12-31', false],
    [5, 'DeepMind Research Lab', 'AI Researcher', '2018-09-01', null, true],
    [6, 'CloudNine Infrastructure', 'DevOps Engineer', '2021-02-01', null, true],
    [7, 'HealthBridge Digital', 'Lead UX Designer', '2020-04-01', null, true],
    [8, 'DeFi Protocols Inc', 'Blockchain Developer', '2022-03-15', null, true],
    [9, 'Accenture', 'Cloud Architect', '2019-09-01', null, true],
    [10, 'AppVenture Studios', 'Mobile Developer', '2022-09-01', null, true],
    [11, 'AutoDrive AI', 'ML Engineer', '2020-01-15', null, true],
    [12, 'Postman', 'Developer Advocate', '2021-06-01', null, true],
    [13, 'ShopScale', 'Senior DBA', '2018-03-01', null, true],
    [14, 'CyberDefence Ltd', 'Penetration Tester', '2022-01-10', null, true],
    [15, 'Barclays', 'Frontend Engineer', '2023-01-05', null, true]
  ];

  for (const e of employmentData) {
    await connection.query(
      `INSERT INTO employment (alumni_id, company, job_title, start_date, end_date, is_current)
       VALUES (?, ?, ?, ?, ?, ?)`,
      e
    );
  }
  console.log(`${employmentData.length} employment records inserted`);

  // ── 8. Seed bids (last 30 days of bidding activity) ────────────
  const today = new Date();
  const bidData = [];

  for (let daysAgo = 30; daysAgo >= 0; daysAgo--) {
    const bidDate = new Date(today);
    bidDate.setDate(bidDate.getDate() - daysAgo);
    const dateStr = bidDate.toISOString().split('T')[0];

    // 3-6 random alumni bid each day
    const bidderCount = 3 + Math.floor(Math.random() * 4);
    const shuffled = [...Array(15)].map((_, i) => i + 1).sort(() => Math.random() - 0.5);
    const bidders = shuffled.slice(0, bidderCount);

    let highestAmount = 0;
    let winnerId = null;

    for (const alumniId of bidders) {
      const amount = 50 + Math.floor(Math.random() * 450); // £50 - £500
      if (amount > highestAmount) {
        highestAmount = amount;
        winnerId = alumniId;
      }
      bidData.push([alumniId, amount, dateStr, false]);
    }

    // Mark the winner
    const winnerBid = bidData.find(
      b => b[0] === winnerId && b[2] === dateStr
    );
    if (winnerBid) winnerBid[3] = true;
  }

  for (const b of bidData) {
    await connection.query(
      `INSERT INTO bids (alumni_id, amount, bid_date, is_winner) VALUES (?, ?, ?, ?)`,
      b
    );
  }
  console.log(`${bidData.length} bids inserted`);

  // ── 9. Mark today's featured alumnus ───────────────────────────
  const todayStr = today.toISOString().split('T')[0];
  const [todayWinner] = await connection.query(
    `SELECT alumni_id FROM bids WHERE bid_date = ? AND is_winner = TRUE LIMIT 1`,
    [todayStr]
  );

  if (todayWinner.length > 0) {
    await connection.query(
      `UPDATE alumni SET is_featured = TRUE, featured_date = ? WHERE id = ?`,
      [todayStr, todayWinner[0].alumni_id]
    );
    console.log(`Featured alumnus set: ID ${todayWinner[0].alumni_id}`);
  }

  console.log('\n✅ Seed complete!');

} catch (error) {
  console.error('Seed failed:', error);
} finally {
  await connection.end();
  process.exit(0);
}
