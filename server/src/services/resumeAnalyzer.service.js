const fs = require('fs/promises');
const pdfParse = require('pdf-parse/lib/pdf-parse.js');
const PDFDocument = require('pdfkit');
const Resume = require('../models/Resume');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const ApiError = require('../utils/ApiError');
const {
  validateAndSavePdf,
  deleteStoredPdf,
  getStoredPdfPath,
} = require('../middleware/upload');
const progressService = require('./progress.service');

const SECTION_SYNONYMS = {
  education: ['education', 'academic background', 'academics', 'qualifications', 'scholastic'],
  skills: ['skills', 'technical skills', 'core competencies', 'tech stack', 'technologies', 'tools & technologies'],
  projects: ['projects', 'academic projects', 'personal projects', 'key projects', 'notable projects'],
  experience: ['experience', 'work experience', 'internships', 'internship', 'employment', 'professional experience'],
  summary: ['summary', 'objective', 'career objective', 'profile', 'about me', 'professional summary'],
  certifications: ['certifications', 'certificates', 'achievements', 'honors', 'awards', 'accomplishments'],
};

const ACTION_VERBS = [
  'built', 'developed', 'designed', 'implemented', 'engineered', 'architected',
  'created', 'optimized', 'improved', 'reduced', 'increased', 'automated',
  'deployed', 'integrated', 'refactored', 'led', 'mentored', 'delivered',
  'analyzed', 'solved', 'tested', 'configured', 'launched', 'scaled',
];

const DEFAULT_KEYWORDS = [
  'JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'MongoDB', 'SQL',
  'PostgreSQL', 'MySQL', 'Python', 'Java', 'C++', 'HTML', 'CSS', 'Tailwind',
  'REST API', 'Git', 'GitHub', 'Docker', 'AWS', 'Linux', 'Data Structures',
  'Algorithms', 'OOP', 'DBMS', 'Operating Systems', 'Computer Networks',
  'System Design', 'Redux', 'Next.js', 'Testing', 'Jest', 'CI/CD',
];

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function contactRule(ctx) {
  const { text } = ctx;
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/);
  const linkedinMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+/i);
  const githubMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_-]+/i);

  let score = 0;
  const suggestions = [];
  if (emailMatch) score += 5;
  else suggestions.push({ severity: 'high', section: 'contact', message: 'Add a clear professional email address at the top of your resume.' });

  if (phoneMatch) score += 4;
  else suggestions.push({ severity: 'medium', section: 'contact', message: 'Include a reachable phone number in your contact header.' });

  if (linkedinMatch) score += 3;
  else suggestions.push({ severity: 'medium', section: 'contact', message: 'Add your LinkedIn profile URL (linkedin.com/in/...).' });

  if (githubMatch) score += 3;
  else suggestions.push({ severity: 'medium', section: 'contact', message: 'Add your GitHub profile URL to showcase code and projects.' });

  const found = Boolean(emailMatch || phoneMatch || linkedinMatch || githubMatch);
  return {
    key: 'contact',
    maxScore: 15,
    score,
    suggestions,
    details: {
      found,
      email: emailMatch ? emailMatch[0] : null,
      phone: phoneMatch ? phoneMatch[0].trim() : null,
      linkedin: linkedinMatch ? linkedinMatch[0] : null,
      github: githubMatch ? githubMatch[0] : null,
    },
  };
}

function sectionsRule(ctx) {
  const lines = ctx.lines;
  const normalizedLines = lines.map((l) =>
    l
      .toLowerCase()
      .replace(/[:|\-–—•]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );

  const detected = {};
  const missingSections = [];
  const suggestions = [];

  for (const [sectionKey, synonyms] of Object.entries(SECTION_SYNONYMS)) {
    const matchedHeading = normalizedLines.find((line) => {
      if (line.length > 50) return false;
      return synonyms.some(
        (syn) => line === syn || line.startsWith(`${syn} `) || line.endsWith(` ${syn}`)
      );
    });

    const fallbackBodyMatch = !matchedHeading
      ? synonyms.some((syn) => new RegExp(`\\b${escapeRegex(syn)}\\b`, 'i').test(ctx.text))
      : false;

    const found = Boolean(matchedHeading || fallbackBodyMatch);
    detected[sectionKey] = {
      found,
      details: { matchedHeading: matchedHeading || (fallbackBodyMatch ? 'detected in text' : null) },
    };

    if (!found) {
      missingSections.push(sectionKey);
      const isCore = ['education', 'skills', 'projects'].includes(sectionKey);
      suggestions.push({
        severity: isCore ? 'high' : 'low',
        section: sectionKey,
        message: `Add a dedicated "${sectionKey.charAt(0).toUpperCase() + sectionKey.slice(1)}" section with a clear heading.`,
      });
    }
  }

  // Weight core sections heavily
  const weights = {
    education: 6,
    skills: 6,
    projects: 7,
    experience: 5,
    summary: 3,
    certifications: 3,
  };
  let score = 0;
  for (const [k, w] of Object.entries(weights)) {
    if (detected[k]?.found) score += w;
  }

  return {
    key: 'sections',
    maxScore: 30,
    score,
    suggestions,
    details: { detected, missingSections },
  };
}

function lengthAndFormattingRule(ctx) {
  const { words, lines } = ctx;
  const wordCount = words.length;
  const bulletLines = lines.filter((l) => /^\s*([•\-*▪◦]|\d+[.)])\s+/.test(l));
  const suggestions = [];
  let score = 0;

  if (wordCount >= 220 && wordCount <= 950) {
    score += 10;
  } else if (wordCount >= 120 && wordCount < 220) {
    score += 6;
    suggestions.push({
      severity: 'medium',
      section: 'formatting',
      message: `Your resume is quite brief (${wordCount} words). Aim for 250–750 words with detailed project/internship bullets.`,
    });
  } else if (wordCount > 950) {
    score += 6;
    suggestions.push({
      severity: 'low',
      section: 'formatting',
      message: `Your resume is lengthy (${wordCount} words). Keep it concise at 1–2 pages for student/fresher roles.`,
    });
  } else {
    score += 2;
    suggestions.push({
      severity: 'high',
      section: 'formatting',
      message: `Very sparse text detected (${wordCount} words). Expand your education, skills, and project descriptions.`,
    });
  }

  if (bulletLines.length >= 5) {
    score += 5;
  } else if (bulletLines.length >= 2) {
    score += 3;
    suggestions.push({
      severity: 'medium',
      section: 'formatting',
      message: 'Use concise bullet points across projects and experience to improve scannability.',
    });
  } else {
    suggestions.push({
      severity: 'medium',
      section: 'formatting',
      message: 'Format descriptions with bullet points instead of dense paragraphs.',
    });
  }

  return {
    key: 'lengthAndFormatting',
    maxScore: 15,
    score,
    suggestions,
    details: {
      wordCount,
      bulletCount: bulletLines.length,
      estimatedPages: Math.max(1, Math.round((wordCount / 450) * 10) / 10),
    },
  };
}

function impactRule(ctx) {
  const lower = ctx.text.toLowerCase();
  const matchedVerbs = ACTION_VERBS.filter((verb) =>
    new RegExp(`\\b${escapeRegex(verb)}\\b`, 'i').test(lower)
  );
  const metricMatches =
    ctx.text.match(/\b\d+(?:\.\d+)?\s*(?:%|x|ms|s|kb|mb|gb|\+|users|requests|students|hours|days|months)\b/gi) ||
    [];

  const suggestions = [];
  let score = 0;

  if (matchedVerbs.length >= 5) score += 10;
  else if (matchedVerbs.length >= 2) {
    score += 6;
    suggestions.push({
      severity: 'medium',
      section: 'impact',
      message: 'Start more bullet points with strong action verbs (e.g., Built, Engineered, Optimized, Automated).',
    });
  } else {
    score += 2;
    suggestions.push({
      severity: 'high',
      section: 'impact',
      message: 'Use strong action verbs (Developed, Designed, Implemented, Optimized) to describe your work.',
    });
  }

  if (metricMatches.length >= 3) score += 10;
  else if (metricMatches.length >= 1) {
    score += 6;
    suggestions.push({
      severity: 'medium',
      section: 'impact',
      message: 'Add more quantified achievements (e.g., "reduced latency by 35%", "served 500+ users").',
    });
  } else {
    suggestions.push({
      severity: 'high',
      section: 'impact',
      message: 'Quantify your project and internship impact with concrete numbers, percentages, or scale metrics.',
    });
  }

  return {
    key: 'impact',
    maxScore: 20,
    score,
    suggestions,
    details: {
      actionVerbsFound: matchedVerbs,
      quantifiedMetricsCount: metricMatches.length,
    },
  };
}

function keywordCoverageRule(ctx, keywordList = DEFAULT_KEYWORDS) {
  const found = [];
  for (const kw of keywordList) {
    const escaped = escapeRegex(kw);
    const pattern = /^[A-Za-z0-9\s]+$/.test(kw)
      ? new RegExp(`\\b${escaped}\\b`, 'i')
      : new RegExp(escaped, 'i');
    if (pattern.test(ctx.text)) {
      found.push(kw);
    }
  }

  const ratio = Math.min(1, found.length / 8); // 8+ strong technical keywords earns full score
  const score = Math.round(ratio * 20);
  const suggestions = [];

  if (found.length < 5) {
    suggestions.push({
      severity: 'high',
      section: 'skills',
      message: `Only ${found.length} core technical keywords detected. Highlight specific languages, frameworks, databases, and CS fundamentals.`,
    });
  } else if (found.length < 8) {
    suggestions.push({
      severity: 'low',
      section: 'skills',
      message: 'Consider adding relevant tools, testing frameworks, or CS core keywords (DBMS, OS, Git, REST API) matched to your target roles.',
    });
  }

  return {
    key: 'keywords',
    maxScore: 20,
    score,
    suggestions,
    details: {
      keywordsFound: found,
      keywordCount: found.length,
    },
  };
}

const RULES_REGISTRY = [
  contactRule,
  sectionsRule,
  lengthAndFormattingRule,
  impactRule,
  keywordCoverageRule,
];

function computeAssessmentLabel(score) {
  if (score >= 85) return 'Excellent';
  if (score >= 65) return 'Good';
  if (score >= 40) return 'Fair';
  return 'Poor';
}

function analyzeResumeText(rawText, { customKeywords = DEFAULT_KEYWORDS, rules = RULES_REGISTRY } = {}) {
  const cleanedText = String(rawText || '').replace(/\r\n/g, '\n').trim();
  const nonWsLen = cleanedText.replace(/\s+/g, '').length;

  if (nonWsLen < 80) {
    throw ApiError.unprocessable(
      'Could not extract enough readable text from this PDF. It appears to be a scanned or image-only PDF. Please upload a text-based PDF resume.'
    );
  }

  const lines = cleanedText.split('\n').map((l) => l.trim()).filter(Boolean);
  const words = cleanedText.split(/\s+/).filter(Boolean);

  const ctx = { text: cleanedText, lines, words };
  const ruleResults = rules.map((ruleFn) => ruleFn(ctx, customKeywords));

  const scoreBreakdown = {};
  let totalScore = 0;
  let allSuggestions = [];
  let contactResult = null;
  let sectionsResult = null;
  let keywordsFound = [];

  for (const res of ruleResults) {
    totalScore += res.score;
    scoreBreakdown[res.key] = {
      score: res.score,
      maxScore: res.maxScore,
    };
    if (res.suggestions) {
      allSuggestions = allSuggestions.concat(res.suggestions);
    }
    if (res.key === 'contact') contactResult = res;
    if (res.key === 'sections') sectionsResult = res;
    if (res.key === 'keywords') keywordsFound = res.details.keywordsFound || [];
  }

  const boundedScore = Math.max(0, Math.min(100, Math.round(totalScore)));
  const severityRank = { high: 0, medium: 1, low: 2 };
  allSuggestions.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);

  const detectedSections = sectionsResult?.details?.detected || {};
  const missingSections = [...(sectionsResult?.details?.missingSections || [])];
  if (!contactResult?.details?.found) {
    missingSections.unshift('contact');
  }

  return {
    extractedText: cleanedText.slice(0, 20000),
    sections: {
      education: detectedSections.education || { found: false, details: {} },
      skills: detectedSections.skills || { found: false, details: {} },
      projects: detectedSections.projects || { found: false, details: {} },
      experience: detectedSections.experience || { found: false, details: {} },
      summary: detectedSections.summary || { found: false, details: {} },
      certifications: detectedSections.certifications || { found: false, details: {} },
      contact: {
        found: Boolean(contactResult?.details?.found),
        details: contactResult?.details || {},
      },
    },
    missingSections,
    score: boundedScore,
    scoreBreakdown,
    suggestions: allSuggestions,
    keywordsFound,
    assessment: computeAssessmentLabel(boundedScore),
  };
}

async function uploadResume(userId, file) {
  const saved = await validateAndSavePdf(file);
  const resume = await Resume.create({
    user: userId,
    originalName: saved.originalName,
    storedName: saved.storedName,
    mimeType: saved.mimeType,
    size: saved.size,
    uploadedAt: new Date(),
  });
  return resume;
}

async function analyzeResume(userId, resumeId) {
  const resume = await Resume.findById(resumeId);
  if (!resume) {
    throw ApiError.notFound('Resume not found');
  }
  if (resume.user.toString() !== userId) {
    throw ApiError.forbidden('You do not have access to this resume');
  }

  const filePath = getStoredPdfPath(resume.storedName);
  let pdfBuffer;
  try {
    pdfBuffer = await fs.readFile(filePath);
  } catch (err) {
    throw ApiError.notFound('Uploaded resume file is missing from storage');
  }

  let parsed;
  try {
    parsed = await pdfParse(new Uint8Array(pdfBuffer));
  } catch (err) {
    throw ApiError.unprocessable('Failed to parse PDF file. Ensure the file is a valid, unencrypted PDF.');
  }

  const analysisData = analyzeResumeText(parsed?.text || '');

  const analysis = await ResumeAnalysis.create({
    user: userId,
    resume: resume._id,
    ...analysisData,
  });

  await progressService.recordDailyActivity(userId, { minutesActive: 10 });

  return ResumeAnalysis.findById(analysis._id)
    .populate('resume', 'originalName size uploadedAt')
    .lean();
}

async function listMyResumes(userId) {
  return Resume.find({ user: userId }).sort({ uploadedAt: -1 }).lean();
}

async function listMyAnalyses(userId) {
  return ResumeAnalysis.find({ user: userId })
    .populate('resume', 'originalName size uploadedAt')
    .sort({ createdAt: -1 })
    .lean();
}

async function getAnalysisById(userId, analysisId) {
  const analysis = await ResumeAnalysis.findById(analysisId)
    .populate('resume', 'originalName size uploadedAt')
    .lean();

  if (!analysis) {
    throw ApiError.notFound('Resume analysis not found');
  }
  if (analysis.user.toString() !== userId) {
    throw ApiError.forbidden('You do not have access to this analysis');
  }
  return analysis;
}

function buildAnalysisPdfBuffer(analysis) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(20).text('Learnix Resume Analysis Report', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11).text(`File: ${analysis.resume?.originalName || 'Resume.pdf'}`);
    doc.text(`Generated At: ${new Date(analysis.createdAt).toISOString()}`);
    doc.text(`Overall Score: ${analysis.score}/100 (${analysis.assessment})`);
    doc.moveDown();

    doc.fontSize(14).text('Score Breakdown');
    doc.fontSize(11);
    for (const [k, v] of Object.entries(analysis.scoreBreakdown || {})) {
      doc.text(`• ${k}: ${v.score} / ${v.maxScore}`);
    }
    doc.moveDown();

    doc.fontSize(14).text('Detected Sections');
    doc.fontSize(11);
    for (const [sec, info] of Object.entries(analysis.sections || {})) {
      doc.text(`• ${sec}: ${info?.found ? 'Found' : 'Missing'}`);
    }
    doc.moveDown();

    if (analysis.keywordsFound?.length) {
      doc.fontSize(14).text('Matched Technical Keywords');
      doc.fontSize(11).text(analysis.keywordsFound.join(', '));
      doc.moveDown();
    }

    doc.fontSize(14).text('Actionable Suggestions');
    doc.fontSize(11);
    if (!analysis.suggestions?.length) {
      doc.text('No major issues found. Great resume structure!');
    } else {
      for (const s of analysis.suggestions) {
        doc.text(`[${s.severity.toUpperCase()}] (${s.section}) ${s.message}`);
      }
    }

    doc.end();
  });
}

async function deleteResume(userId, resumeId) {
  const resume = await Resume.findById(resumeId);
  if (!resume) {
    throw ApiError.notFound('Resume not found');
  }
  if (resume.user.toString() !== userId) {
    throw ApiError.forbidden('You do not have permission to delete this resume');
  }

  await deleteStoredPdf(resume.storedName);
  await ResumeAnalysis.deleteMany({ resume: resume._id });
  await resume.deleteOne();
}

module.exports = {
  RULES_REGISTRY,
  DEFAULT_KEYWORDS,
  analyzeResumeText,
  uploadResume,
  analyzeResume,
  listMyResumes,
  listMyAnalyses,
  getAnalysisById,
  buildAnalysisPdfBuffer,
  deleteResume,
};
