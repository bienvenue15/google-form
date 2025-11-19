const express = require('express');
const { prisma } = require('../prisma');
const jwt = require('jsonwebtoken');
const { sendCopyEmail } = require('../utils/mailer');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Configure multer storage to uploads folder
const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const safeName = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    cb(null, `${uniqueSuffix}-${safeName}`);
  }
});
const upload = multer({ storage });

// Submit response (supports file uploads)
router.post('/:formId', upload.any(), async (req, res) => {
  try {
    // answers may be sent as a JSON string in multipart, or as part of req.body for application/json
    let answers = [];
    try {
      if (req.body.answers) {
        answers = typeof req.body.answers === 'string' ? JSON.parse(req.body.answers) : req.body.answers;
      }
    } catch (e) {
      console.warn('Failed to parse answers JSON from multipart body', e);
      answers = [];
    }
    const { userId: bodyUserId, sendCopy, respondentEmail: bodyRespondentEmail } = req.body;
    // If an Authorization token is present, prefer that authenticated user as the responder
    const authHeader = req.headers.authorization;
    let tokenUserId = null;
    let tokenEmail = null;
    if (authHeader?.startsWith('Bearer ')) {
      try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        tokenUserId = decoded.userId;
        tokenEmail = decoded.email || null;
      } catch (e) {
        // ignore token errors and fall back to body-provided userId
      }
    }

    const userId = tokenUserId || bodyUserId || null;
    const respondentEmail = bodyRespondentEmail || tokenEmail || null;

    // Ensure form exists and is published (unless the submitter is the owner)
    const form = await prisma.form.findUnique({ where: { id: req.params.formId } });
    if (!form) return res.status(404).json({ error: 'Form not found' });
    if (!form.published) {
      // If userId provided and matches owner, allow; otherwise reject
      if (!userId || userId !== form.ownerId) {
        return res.status(403).json({ error: 'Form is not published' });
      }
    }

    // Map uploaded files (fieldname format: question_<questionId>)
    const filesByQuestion = {};
    // compute API origin to produce absolute URLs for uploaded files
    const apiOrigin = process.env.API_ORIGIN || `${req.protocol}://${req.get('host')}`;
    (req.files || []).forEach((f) => {
      // try to parse questionId from fieldname
      const m = /^question_(.+)/.exec(f.fieldname);
      const qid = m ? m[1] : f.fieldname;
      if (!filesByQuestion[qid]) filesByQuestion[qid] = [];
      const fileMeta = {
        originalname: f.originalname,
        filename: f.filename,
        mimetype: f.mimetype,
        size: f.size,
        url: `${apiOrigin.replace(/\/$/, '')}/uploads/${f.filename}`,
      };
      filesByQuestion[qid].push(fileMeta);
    });

    // Convert answers + file answers into a unified answers array for DB
    const createAnswers = [];

    // Validate uploaded files against question validation rules (if any)
    try {
      const questionsForForm = await prisma.question.findMany({ where: { formId: req.params.formId } });
      // iterate filesByQuestion
      for (const [qid, files] of Object.entries(filesByQuestion)) {
        const questionDef = questionsForForm.find(q => q.id === qid);
        if (!questionDef) continue; // unknown question id, allow for now
        const validation = questionDef.validation || {};
        const maxSize = validation?.maxFileSize || null; // expected bytes
        const allowedExts = (validation?.allowedExtensions || []).map(s => (s || '').toLowerCase());

        for (const f of files) {
          // size check
          if (maxSize && f.size > maxSize) {
            // remove saved files for this question
            files.forEach(ff => {
              try { fs.unlinkSync(path.join(uploadsDir, ff.filename)); } catch (e) { /* ignore */ }
            });
            return res.status(400).json({ error: `File ${f.originalname} exceeds max size for question ${questionDef.label}` });
          }

          if (allowedExts && allowedExts.length > 0) {
            const ext = (path.extname(f.originalname) || '').toLowerCase().replace('.', '');
            if (ext && !allowedExts.includes(ext)) {
              files.forEach(ff => {
                try { fs.unlinkSync(path.join(uploadsDir, ff.filename)); } catch (e) { /* ignore */ }
              });
              return res.status(400).json({ error: `File type .${ext} not allowed for question ${questionDef.label}` });
            }
          }
        }
      }
    } catch (valErr) {
      console.error('Validation check error', valErr);
    }

    // non-file answers from parsed answers array
    (answers || []).forEach((a) => {
      createAnswers.push({ questionId: a.questionId, value: a.value });
    });

    // file answers
    Object.entries(filesByQuestion).forEach(([qid, files]) => {
      if (files.length === 1) {
        createAnswers.push({ questionId: qid, value: files[0] });
      } else {
        createAnswers.push({ questionId: qid, value: files });
      }
    });

    let response;
    try {
      response = await prisma.response.create({
        data: {
          formId: req.params.formId,
          userId: userId || null,
          respondentEmail: respondentEmail || null,
          anonymous: !userId,
          answers: {
            create: createAnswers.map((answer) => ({
              questionId: answer.questionId,
              value: answer.value,
            })),
          },
        },
        include: { answers: true, user: true },
      });
    } catch (e) {
      // Fallback for older Prisma client/schema without respondentEmail field
      console.warn('Create with respondentEmail failed, retrying without respondentEmail:', e.message);
      if (e && e.name && e.name.includes('PrismaClientValidationError') && e.message && e.message.includes('respondentEmail')) {
        response = await prisma.response.create({
          data: {
            formId: req.params.formId,
            userId: userId || null,
            anonymous: !userId,
            answers: {
              create: createAnswers.map((answer) => ({
                questionId: answer.questionId,
                value: answer.value,
              })),
            },
          },
          include: { answers: true, user: true },
        });
      } else {
        throw e;
      }
    }

    // If requested, send a copy via email (best-effort)
    if (sendCopy && respondentEmail) {
      try {
        const subject = `Copy of your responses for ${form.title}`;
        // Build a simple HTML summary
        let html = `<h2>Your responses for ${form.title}</h2><ul>`;
        (response.answers || []).forEach((a) => {
          html += `<li><strong>${a.questionId}:</strong> ${typeof a.value === 'string' ? a.value : JSON.stringify(a.value)}</li>`;
        });
        html += '</ul>';

        await sendCopyEmail(respondentEmail, subject, html);
      } catch (mailErr) {
        // Log but don't fail submission
        console.error('Failed to send copy email:', mailErr);
      }
    }

    res.json(response);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get responses for form (owner only)
router.get('/:formId', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const form = await prisma.form.findUnique({ where: { id: req.params.formId } });
    if (!form || form.ownerId !== decoded.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const responses = await prisma.response.findMany({
      where: { formId: req.params.formId },
      include: { answers: { include: { question: true } }, user: true },
    });

    res.json(responses);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Export responses as CSV
router.get('/:formId/export/csv', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const form = await prisma.form.findUnique({ where: { id: req.params.formId } });
    if (!form || form.ownerId !== decoded.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const responses = await prisma.response.findMany({
      where: { formId: req.params.formId },
      include: { answers: { include: { question: true } } },
    });

    // Generate CSV
    let csv = 'Timestamp,Respondent Email,';
    const questions = await prisma.question.findMany({
      where: { formId: req.params.formId },
      orderBy: { order: 'asc' },
    });
    csv += questions.map(q => q.label).join(',') + '\n';

    responses.forEach(response => {
      csv += response.createdAt.toISOString() + ',';
      csv += (response.respondentEmail || '') + ',';
      questions.forEach(question => {
        const answer = response.answers.find(a => a.questionId === question.id);
        csv += (answer ? JSON.stringify(answer.value) : '') + ',';
      });
      csv = csv.slice(0, -1) + '\n';
    });

    res.header('Content-Type', 'text/csv');
    res.attachment('responses.csv');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Analytics
router.get('/:formId/analytics', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const form = await prisma.form.findUnique({ where: { id: req.params.formId } });
    if (!form || form.ownerId !== decoded.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const questions = await prisma.question.findMany({
      where: { formId: req.params.formId },
      include: { answers: true },
    });

    const analytics = questions.map(question => {
      const counts = {};
      question.answers.forEach(answer => {
        const value = JSON.stringify(answer.value);
        counts[value] = (counts[value] || 0) + 1;
      });

      return {
        questionId: question.id,
        label: question.label,
        type: question.type,
        counts,
        total: question.answers.length,
      };
    });

    res.json(analytics);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

// Server-side PDF export endpoint (owner only) - generates a PDF summary with simple bars
router.get('/:formId/export/pdf', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const form = await prisma.form.findUnique({ where: { id: req.params.formId } });
    if (!form || form.ownerId !== decoded.userId) return res.status(403).json({ error: 'Forbidden' });

    // reuse analytics logic
    const questions = await prisma.question.findMany({ where: { formId: req.params.formId }, include: { answers: true }, orderBy: { order: 'asc' } });

    const analytics = questions.map((question) => {
      const counts = {};
      question.answers.forEach((answer) => {
        const value = answer.value;
        if (Array.isArray(value)) {
          value.forEach(v => counts[v] = (counts[v] || 0) + 1);
        } else {
          const key = typeof value === 'string' ? value : JSON.stringify(value);
          counts[key] = (counts[key] || 0) + 1;
        }
      });

      return {
        questionId: question.id,
        label: question.label,
        type: question.type,
        counts,
        total: question.answers.length,
        answers: question.answers,
      };
    });

    // Generate PDF using PDFKit
    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({ margin: 40, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="analytics-${req.params.formId}.pdf"`);

    doc.pipe(res);

    // Header
    doc.fontSize(18).text(`Analytics for: ${form.title}`, { align: 'left' });
    doc.moveDown(0.5);
    doc.fontSize(10).text(`Owner: ${decoded.email || decoded.userId}`);
    doc.moveDown(1);

    analytics.forEach((stat) => {
      doc.fontSize(12).fillColor('#111').text(stat.label);
      doc.moveDown(0.2);
      // If choice-based, draw bars
      if (stat.total > 0 && (stat.type === 'MULTIPLE_CHOICE' || stat.type === 'CHECKBOXES' || stat.type === 'DROPDOWN')) {
        const maxWidth = 400;
        Object.entries(stat.counts).forEach(([opt, count]) => {
          const pct = stat.total ? count / stat.total : 0;
          const barWidth = Math.max(1, Math.round(maxWidth * pct));
          // label
          doc.fontSize(10).fillColor('#333').text(`${opt} (${count})`, { continued: true });
          // move to next line and draw bar
          const x = doc.x;
          doc.moveDown(0.2);
          doc.rect(doc.x, doc.y, barWidth, 10).fill('#7c3aed');
          doc.moveDown(0.8);
        });
      } else {
        // list text responses
        const answers = question.answers || [];
        if (answers.length === 0) {
          doc.fontSize(10).fillColor('#666').text('No responses yet');
        } else {
          answers.slice(0, 10).forEach(a => {
            const text = typeof a.value === 'string' ? a.value : JSON.stringify(a.value);
            doc.fontSize(10).fillColor('#333').text(`- ${text}`);
          });
          if (answers.length > 10) {
            doc.fontSize(10).fillColor('#666').text(`... and ${answers.length - 10} more`);
          }
        }
      }

      doc.moveDown(1);
    });

    doc.end();
  } catch (error) {
    console.error('PDF export error', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
