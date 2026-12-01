const fs = require('fs');
const PDFDocument = require('pdfkit');
const { app, request, registerStudent } = require('./helpers');
const { analyzeResumeText } = require('../src/services/resumeAnalyzer.service');
const { getStoredPdfPath } = require('../src/middleware/upload');
const Resume = require('../src/models/Resume');

function createPdfBuffer(lines) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    lines.forEach((line) => doc.text(line));
    doc.end();
  });
}

describe('Phase 2 – Resume Upload & Analyzer API + Unit Tests', () => {
  test('Unit: analyzeResumeText scores a strong B.Tech resume highly and flags missing items on a weak resume', () => {
    const strongText = `
      Rohan Verma
      rohan.verma@college.edu | +91-9876543210 | linkedin.com/in/rohanverma | github.com/rohanverma
      SUMMARY
      Final-year B.Tech Computer Science student skilled in full-stack development and Data Structures.
      EDUCATION
      B.Tech in Computer Science and Engineering, ABC Institute of Technology (2022 - 2026) - 8.9 CGPA
      TECHNICAL SKILLS
      JavaScript, TypeScript, React, Node.js, Express, MongoDB, SQL, Python, C++, Git, Docker, REST API, Algorithms
      EXPERIENCE
      Software Engineering Intern, Acme Labs
      • Built REST API endpoints in Node.js and Express, reducing query latency by 35% for 2000+ daily users.
      • Automated CI/CD test pipelines with Jest and GitHub Actions, improving test coverage by 40%.
      PROJECTS
      • Designed Learnix Student Portal using React, MongoDB, and Tailwind serving 500+ students.
      • Implemented real-time code submission runner integrating Judge0 and Docker with 99% uptime.
      • Optimized search indexing and caching, achieving 2x faster response times.
      CERTIFICATIONS
      AWS Cloud Practitioner, Solved 350+ DSA problems on coding platforms.
    `;

    const strongResult = analyzeResumeText(strongText);
    expect(strongResult.score).toBeGreaterThanOrEqual(80);
    expect(strongResult.assessment).toMatch(/Good|Excellent/);
    expect(strongResult.missingSections).toEqual([]);
    expect(strongResult.sections.contact.details.email).toBe('rohan.verma@college.edu');
    expect(strongResult.keywordsFound.length).toBeGreaterThanOrEqual(8);

    const weakText = `
      John Doe
      I am a student looking for a job in software development. I know some coding and like working on computers.
      I made a website in college and helped my team finish the project on time during our semester coursework.
    `;
    const weakResult = analyzeResumeText(weakText);
    expect(weakResult.score).toBeLessThan(40);
    expect(weakResult.assessment).toBe('Poor');
    expect(weakResult.missingSections).toContain('contact');
    expect(weakResult.missingSections).toContain('education');
    expect(weakResult.suggestions.length).toBeGreaterThan(3);
  });

  test('Upload rejects non-PDF magic bytes, rejects scanned/empty PDFs on analyze, supports analysis + PDF download + ownership + delete', async () => {
    const s1 = await registerStudent({ email: 'res1@learnix.test' });
    const s2 = await registerStudent({ email: 'res2@learnix.test' });

    // 1) Reject fake PDF (invalid magic bytes)
    const badUpload = await request(app)
      .post('/api/v1/resume/upload')
      .set('Authorization', `Bearer ${s1.token}`)
      .attach('resume', Buffer.from('not really a pdf'), {
        filename: 'fake.pdf',
        contentType: 'application/pdf',
      });
    expect(badUpload.status).toBe(400);

    // 2) Upload sparse/scanned PDF and verify analyze returns 422 without fabricating score
    const sparsePdf = await createPdfBuffer(['Scan page 1']);
    const sparseUpload = await request(app)
      .post('/api/v1/resume/upload')
      .set('Authorization', `Bearer ${s1.token}`)
      .attach('resume', sparsePdf, {
        filename: 'scanned.pdf',
        contentType: 'application/pdf',
      });
    expect(sparseUpload.status).toBe(201);

    const sparseAnalyze = await request(app)
      .post(`/api/v1/resume/analyze/${sparseUpload.body.data.resume._id}`)
      .set('Authorization', `Bearer ${s1.token}`);
    expect(sparseAnalyze.status).toBe(422);
    expect(sparseAnalyze.body.message).toMatch(/scanned|readable text/i);

    // Clean up sparse resume
    await request(app)
      .delete(`/api/v1/resume/${sparseUpload.body.data.resume._id}`)
      .set('Authorization', `Bearer ${s1.token}`);

    // 3) Upload full valid PDF resume, analyze, download PDF & JSON, check isolation, then delete
    const validPdf = await createPdfBuffer([
      'Priya Nair',
      'priya.nair@example.com | +91 9988776655 | linkedin.com/in/priyanair | github.com/priyanair',
      'EDUCATION',
      'B.Tech Computer Science, National Institute of Technology (2022 - 2026) CGPA: 9.1',
      'TECHNICAL SKILLS',
      'JavaScript, React, Node.js, Express, MongoDB, Python, C++, SQL, Git, Docker, Data Structures, Algorithms',
      'EXPERIENCE',
      'Software Intern - CloudCorp',
      '- Built microservices with Node.js and MongoDB serving 1500+ requests per minute.',
      '- Reduced API latency by 40% through database indexing and query optimization.',
      'PROJECTS',
      '- Designed Campus Placement Portal using React, Express, and JWT authentication for 300+ students.',
      '- Implemented automated resume scoring engine in Python and JavaScript.',
      'CERTIFICATIONS',
      'MongoDB Developer Certification',
    ]);

    const uploadRes = await request(app)
      .post('/api/v1/resume/upload')
      .set('Authorization', `Bearer ${s1.token}`)
      .attach('resume', validPdf, {
        filename: 'priya-resume.pdf',
        contentType: 'application/pdf',
      });
    expect(uploadRes.status).toBe(201);
    const resumeDoc = uploadRes.body.data.resume;
    const storedPath = getStoredPdfPath(resumeDoc.storedName);
    expect(fs.existsSync(storedPath)).toBe(true);

    const analyzeRes = await request(app)
      .post(`/api/v1/resume/analyze/${resumeDoc._id}`)
      .set('Authorization', `Bearer ${s1.token}`);
    expect(analyzeRes.status).toBe(201);
    const analysis = analyzeRes.body.data.analysis;
    expect(analysis.score).toBeGreaterThanOrEqual(70);
    expect(analysis.sections.education.found).toBe(true);
    expect(analysis.sections.skills.found).toBe(true);
    expect(analysis.sections.projects.found).toBe(true);

    // Ownership isolation
    const otherDownload = await request(app)
      .get(`/api/v1/resume/analyses/${analysis._id}`)
      .set('Authorization', `Bearer ${s2.token}`);
    expect(otherDownload.status).toBe(403);

    // Download PDF report
    const dlPdf = await request(app)
      .get(`/api/v1/resume/analyses/${analysis._id}/download?format=pdf`)
      .set('Authorization', `Bearer ${s1.token}`);
    expect(dlPdf.status).toBe(200);
    expect(dlPdf.headers['content-type']).toContain('application/pdf');

    // Download JSON report
    const dlJson = await request(app)
      .get(`/api/v1/resume/analyses/${analysis._id}/download?format=json`)
      .set('Authorization', `Bearer ${s1.token}`);
    expect(dlJson.status).toBe(200);
    expect(dlJson.headers['content-type']).toContain('application/json');

    // Delete removes DB and file on disk
    const delRes = await request(app)
      .delete(`/api/v1/resume/${resumeDoc._id}`)
      .set('Authorization', `Bearer ${s1.token}`);
    expect(delRes.status).toBe(200);
    expect(fs.existsSync(storedPath)).toBe(false);
    expect(await Resume.findById(resumeDoc._id)).toBeNull();
  });
});
