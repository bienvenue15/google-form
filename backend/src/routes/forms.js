const express = require('express');
const { prisma } = require('../prisma');
const multer = require('multer');
const path = require('path');
const jwt = require('jsonwebtoken');

const router = express.Router();

// Multer config for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});
const upload = multer({ storage });

// Middleware to check authentication
const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Get all forms for user
router.get('/', authenticate, async (req, res) => {
  try {
    const forms = await prisma.form.findMany({
      where: { ownerId: req.userId },
      include: {
        _count: {
          select: { responses: true }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });
    
    const formsWithCount = forms.map(form => ({
      ...form,
      responseCount: form._count.responses
    }));
    
    res.json(formsWithCount);
  } catch (error) {
    console.error('Error fetching forms:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create form
router.post('/', authenticate, async (req, res) => {
  try {
    const { title, description } = req.body;
    const form = await prisma.form.create({
      data: {
        title: title || 'Untitled Form',
        description: description || '',
        ownerId: req.userId
      }
    });
    res.json(form);
  } catch (error) {
    console.error('Error creating form:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get form by ID
router.get('/:id', async (req, res) => {
  try {
    const form = await prisma.form.findUnique({
      where: { id: req.params.id },
      include: {
        questions: {
          orderBy: { order: 'asc' }
        }
      }
    });
    
    if (!form) return res.status(404).json({ error: 'Form not found' });
    // Allow owner to view unpublished forms
    const authHeader = req.headers.authorization?.split(' ')[1];
    if (authHeader) {
      try {
        const decoded = jwt.verify(authHeader, process.env.JWT_SECRET);
        if (decoded.userId === form.ownerId) return res.json(form);
      } catch (e) {
        // ignore invalid token and fall through to published check
      }
    }

    // For public access, only allow if the form is published
    if (!form.published) return res.status(403).json({ error: 'Form is not published' });

    res.json(form);
  } catch (error) {
    console.error('Error fetching form:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update form
router.put('/:id', authenticate, async (req, res) => {
  try {
    const form = await prisma.form.findUnique({
      where: { id: req.params.id }
    });
    
    if (!form || form.ownerId !== req.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { title, description, published } = req.body;
    const updatedForm = await prisma.form.update({
      where: { id: req.params.id },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(published !== undefined && { published })
      }
    });
    
    res.json(updatedForm);
  } catch (error) {
    console.error('Error updating form:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete form
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const form = await prisma.form.findUnique({
      where: { id: req.params.id }
    });
    
    if (!form || form.ownerId !== req.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await prisma.form.delete({
      where: { id: req.params.id }
    });
    
    res.json({ message: 'Form deleted' });
  } catch (error) {
    console.error('Error deleting form:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add question
router.post('/:id/questions', authenticate, async (req, res) => {
  try {
    const form = await prisma.form.findUnique({
      where: { id: req.params.id },
      include: { questions: true }
    });
    
    if (!form || form.ownerId !== req.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const questionCount = form.questions.length;
    // Normalize types that are editor-only (IMAGE, VIDEO, SECTION)
    const incomingType = req.body.type || 'SHORT_ANSWER';
    const normalizeType = (t) => {
      if (!t) return 'SHORT_ANSWER';
      if (['IMAGE', 'VIDEO'].includes(t)) return 'FILE_UPLOAD';
      if (t === 'SECTION') return 'PARAGRAPH';
      return t;
    };

    const question = await prisma.question.create({
      data: {
        formId: req.params.id,
        label: req.body.question || 'Untitled Question',
        type: normalizeType(incomingType),
        options: req.body.options || [],
        required: req.body.required || false,
        validation: req.body.validation || null,
        order: req.body.order !== undefined ? req.body.order : questionCount
      }
    });
    
    res.json(question);
  } catch (error) {
    console.error('Error adding question:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update question
router.put('/:id/questions/:questionId', authenticate, async (req, res) => {
  try {
    const form = await prisma.form.findUnique({
      where: { id: req.params.id }
    });
    
    if (!form || form.ownerId !== req.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const incomingType = req.body.type;
    const normalizeType = (t) => {
      if (!t) return undefined;
      if (['IMAGE', 'VIDEO'].includes(t)) return 'FILE_UPLOAD';
      if (t === 'SECTION') return 'PARAGRAPH';
      return t;
    };

    const dataToUpdate = {
      label: req.body.question,
      options: req.body.options || [],
      required: req.body.required || false,
      validation: req.body.validation || null
    };
    const normalized = normalizeType(incomingType);
    if (normalized) dataToUpdate.type = normalized;

    const question = await prisma.question.update({
      where: { id: req.params.questionId },
      data: dataToUpdate
    });
    
    res.json(question);
  } catch (error) {
    console.error('Error updating question:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete question
router.delete('/:id/questions/:questionId', authenticate, async (req, res) => {
  try {
    const form = await prisma.form.findUnique({
      where: { id: req.params.id }
    });
    
    if (!form || form.ownerId !== req.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await prisma.question.delete({
      where: { id: req.params.questionId }
    });
    
    res.json({ message: 'Question deleted' });
  } catch (error) {
    console.error('Error deleting question:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Reorder questions
router.put('/:id/questions/reorder', authenticate, async (req, res) => {
  try {
    const form = await prisma.form.findUnique({
      where: { id: req.params.id }
    });
    
    if (!form || form.ownerId !== req.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { questionIds } = req.body;
    const updates = questionIds.map((id, index) =>
      prisma.question.update({
        where: { id },
        data: { order: index }
      })
    );

    await Promise.all(updates);
    res.json({ message: 'Questions reordered' });
  } catch (error) {
    console.error('Error reordering questions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Upload file
router.post('/upload', authenticate, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ url: `/uploads/${req.file.filename}` });
});

module.exports = router;
