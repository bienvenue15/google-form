import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import {
  Menu, Star, Undo2, Redo2, Eye, Palette, Link, UserPlus, Send, Settings,
  Type, Image, Video, Copy, Trash2, CheckSquare, PlusCircle, MoreVertical,
  AlignJustify, FileText, LayoutList, Calendar, Clock, ChevronDown, Check,
  Upload, Minus, Grid3x3, Star as StarRating, List
} from 'lucide-react';

const API_URL = 'http://localhost:3001/api';

// Helper to normalize options: backend may return an array, a JSON-stringified array, or a plain string
const parseOptions = (opts) => {
  if (!opts) return ['Option 1'];
  if (Array.isArray(opts)) return opts;
  if (typeof opts === 'string') {
    // Try parsing JSON string
    try {
      const parsed = JSON.parse(opts);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {
      // not JSON, treat as single option string
      return [opts];
    }
  }
  return ['Option 1'];
};

// A Question Card Component with full functionality
const QuestionCard = ({ question, onUpdate, onDelete, onDuplicate }) => {
  const [questionType, setQuestionType] = useState(question.type || 'MULTIPLE_CHOICE');
  const [questionText, setQuestionText] = useState(question.label || 'Untitled Question');
  const [options, setOptions] = useState(parseOptions(question.options));
  const [required, setRequired] = useState(question.required || false);
  const [validation, setValidation] = useState(question.validation || { maxFileSize: null, allowedExtensions: [] });

  // Question type mappings - matches Google Forms exactly
  const questionTypes = [
    { label: 'Short answer', value: 'SHORT_ANSWER', icon: <Minus size={16} /> },
    { label: 'Paragraph', value: 'PARAGRAPH', icon: <AlignJustify size={16} /> },
    { label: 'Multiple choice', value: 'MULTIPLE_CHOICE', icon: <CheckSquare size={16} /> },
    { label: 'Checkboxes', value: 'CHECKBOXES', icon: <Check size={16} /> },
    { label: 'Dropdown', value: 'DROPDOWN', icon: <List size={16} /> },
    { label: 'File upload', value: 'FILE_UPLOAD', icon: <Upload size={16} /> },
    { label: 'Image', value: 'IMAGE', icon: <Image size={16} /> },
    { label: 'Video', value: 'VIDEO', icon: <Video size={16} /> },
    { label: 'Linear scale', value: 'LINEAR_SCALE', icon: <Minus size={16} /> },
    { label: 'Multiple choice grid', value: 'MULTIPLE_CHOICE_GRID', icon: <Grid3x3 size={16} /> },
    { label: 'Checkbox grid', value: 'CHECKBOX_GRID', icon: <Grid3x3 size={16} /> },
    { label: 'Date', value: 'DATE', icon: <Calendar size={16} /> },
    { label: 'Time', value: 'TIME', icon: <Clock size={16} /> },
    { label: 'Section / Title', value: 'SECTION', icon: <FileText size={16} /> },
  ];

  const handleBlur = () => {
    onUpdate({
      ...question,
      label: questionText,
      type: questionType,
      // keep options as array here; updateQuestion will normalize when sending to server
      options,
      validation,
      required
    });
  };

  const addOption = () => {
    setOptions([...options, `Option ${options.length + 1}`]);
  };

  const updateOption = (index, value) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const removeOption = (index) => {
    if (options.length > 1) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const showOptions = ['MULTIPLE_CHOICE', 'CHECKBOXES', 'DROPDOWN', 'MULTIPLE_CHOICE_GRID', 'CHECKBOX_GRID'].includes(questionType);

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 mb-4 relative hover:border-purple-600 transition-colors">
      
      {/* Question Header Row */}
      <div className="flex justify-between items-start mb-4">
        <input
          type="text"
          value={questionText}
          onChange={(e) => setQuestionText(e.target.value)}
          onBlur={handleBlur}
          className="text-lg font-medium outline-none border-b-2 border-transparent focus:border-purple-600 transition-all p-1 -ml-1 flex-1 mr-4"
          placeholder="Question"
        />
        
        <div className="flex items-center space-x-2">
          {/* Image Placeholder */}
          <div className="p-2 border rounded-md cursor-pointer hover:bg-gray-100">
            <Image size={20} className="text-gray-500" />
          </div>
          
          {/* Question Type Dropdown */}
          <div className="relative inline-block text-left">
            <select
              value={questionType}
              onChange={(e) => {
                setQuestionType(e.target.value);
                setTimeout(handleBlur, 100);
              }}
              className="flex items-center justify-between w-48 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none appearance-none"
            >
              {questionTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            <ChevronDown size={16} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500" />
          </div>
        </div>
      </div>

      {/* Options Area - only show for choice-based questions */}
      {showOptions && (
        <div className="space-y-3 mb-4">
          {options.map((option, index) => (
            <div key={index} className="flex items-center space-x-2 group">
              <input 
                type={questionType === 'CHECKBOXES' ? 'checkbox' : 'radio'} 
                className="text-purple-600" 
                disabled 
              />
              <input
                type="text"
                value={option}
                onChange={(e) => updateOption(index, e.target.value)}
                onBlur={handleBlur}
                className="flex-grow p-1 border-b border-dashed border-gray-300 focus:border-solid focus:border-purple-600 outline-none"
              />
              {options.length > 1 && (
                <button 
                  onClick={() => removeOption(index)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 size={16} className="text-gray-400 hover:text-red-500" />
                </button>
              )}
            </div>
          ))}
          <div className="flex items-center space-x-2 text-purple-600 cursor-pointer hover:text-purple-700">
            <button onClick={addOption} className="flex items-center space-x-1">
              <PlusCircle size={16} />
              <span className="text-sm">Add option</span>
            </button>
            <span className="text-gray-400">or</span>
            <button onClick={() => addOption()} className="underline font-medium text-sm">
              add "Other"
            </button>
          </div>
        </div>
      )}

      {/* File upload validation settings */}
      {questionType === 'FILE_UPLOAD' && (
        <div className="mb-4 p-3 bg-gray-50 rounded">
          <div className="text-sm text-gray-600 mb-2">File upload settings</div>
          <div className="flex items-center space-x-3">
            <label className="text-sm">Max file size (MB)</label>
            <input
              type="number"
              min={0}
              value={validation?.maxFileSize ? Math.round(validation.maxFileSize / 1024 / 1024) : ''}
              onChange={(e) => {
                const mb = e.target.value ? Number(e.target.value) : null;
                setValidation((prev) => ({ ...prev, maxFileSize: mb ? mb * 1024 * 1024 : null }));
                setTimeout(handleBlur, 200);
              }}
              className="w-32 p-1 border rounded"
              placeholder="e.g. 5"
            />

            <label className="text-sm">Allowed extensions (comma separated, e.g. jpg,png,mp4)</label>
            <input
              type="text"
              value={(validation?.allowedExtensions || []).join(',')}
              onChange={(e) => {
                const raw = e.target.value;
                const arr = raw.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
                setValidation((prev) => ({ ...prev, allowedExtensions: arr }));
                setTimeout(handleBlur, 200);
              }}
              className="w-56 p-1 border rounded"
              placeholder="jpg,png,mp4,pdf"
            />
          </div>
        </div>
      )}

      {/* Footer Toolbar */}
      <div className="flex justify-end items-center border-t border-gray-200 mt-6 pt-4 space-x-4 text-gray-500">
        <Copy 
          size={20} 
          className="cursor-pointer hover:text-gray-700" 
          title="Duplicate" 
          onClick={onDuplicate}
        />
        <Trash2 
          size={20} 
          className="cursor-pointer hover:text-red-600" 
          title="Delete" 
          onClick={onDelete}
        />
        <div className="flex items-center space-x-2">
          <label className="text-sm">Required</label>
          {/* Toggle Switch */}
          <div 
            onClick={() => {
              setRequired(!required);
              setTimeout(handleBlur, 100);
            }}
            className={`w-10 h-5 rounded-full p-0.5 cursor-pointer transition-colors ${required ? 'bg-purple-600' : 'bg-gray-300'}`}
          >
            <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${required ? 'translate-x-5' : 'translate-x-0'}`}></div>
          </div>
        </div>
        <MoreVertical size={20} className="cursor-pointer hover:text-gray-700" />
      </div>
    </div>
  );
};

// Main Form Editor Component
export default function FormEditor() {
  const params = useParams();
  const id = params.id || params.formId; // Support both :id and :formId
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('Questions');
  const [form, setForm] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formTitle, setFormTitle] = useState('Untitled form');
  const [formDescription, setFormDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const tabs = ['Questions', 'Responses', 'Settings'];

  useEffect(() => {
    fetchForm();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchForm = async () => {
    try {
      // If creating a new client-side draft, load template from location.state or sessionStorage
      if (id === 'new') {
        const templateFromState = location?.state?.template;
        let template = templateFromState;
        if (!template) {
          try {
            const raw = sessionStorage.getItem('draftTemplate');
            if (raw) template = JSON.parse(raw);
          } catch (e) {
            // ignore JSON errors
          }
        }

        setForm({ id: 'new', owner: 'local' });
        setFormTitle((template && template.title) || 'Untitled form');
        setFormDescription((template && template.description) || '');
        setQuestions((template && template.questions) || []);
        setLoading(false);
        return;
      }

      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      const response = await axios.get(`${API_URL}/forms/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setForm(response.data);
      setFormTitle(response.data.title || 'Untitled form');
      setFormDescription(response.data.description || '');
      setQuestions(response.data.questions || []);
    } catch (error) {
      console.error('Error fetching form:', error);
      if (error.response?.status === 401) {
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const updateFormInfo = async () => {
    try {
      setIsSaving(true);
      const token = localStorage.getItem('token');
      await axios.put(`${API_URL}/forms/${id}`, {
        title: formTitle,
        description: formDescription
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (error) {
      console.error('Error updating form:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const addQuestion = async () => {
    try {
      const token = localStorage.getItem('token');

      // If editing a new client-only draft (or no token), operate locally
      if (id === 'new' || !token) {
        const newQ = {
          id: `local-${Date.now()}`,
          label: 'Untitled Question',
          type: 'MULTIPLE_CHOICE',
          required: false,
          options: ['Option 1'],
          order: questions.length
        };
        setQuestions(prev => [...prev, newQ]);
        return;
      }

      const response = await axios.post(`${API_URL}/forms/${id}/questions`, {
        question: 'Untitled Question',
        type: 'MULTIPLE_CHOICE',
        required: false,
        options: ['Option 1'],
        validation: null,
        order: questions.length
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      fetchForm(); // Refresh to get the new question
    } catch (error) {
      console.error('Error adding question:', error);
    }
  };

  // Add a typed question (used by toolbar icons). Works locally for id==='new' or when unauthenticated.
  const addQuestionOfType = async (type, label = null) => {
    try {
      const token = localStorage.getItem('token');
      const newQ = {
        id: `local-${Date.now()}`,
        label: label || (type === 'DATE' ? 'Select a date' : (type === 'TIME' ? 'Select a time' : (type === 'FILE_UPLOAD' ? 'Upload file' : 'New question'))),
        type,
        required: false,
        options: (['MULTIPLE_CHOICE','CHECKBOXES','DROPDOWN','MULTIPLE_CHOICE_GRID','CHECKBOX_GRID'].includes(type) ? ['Option 1'] : []),
        order: questions.length,
        validation: type === 'FILE_UPLOAD' ? { maxFileSize: 5 * 1024 * 1024, allowedExtensions: [] } : null
      };

      if (id === 'new' || !token) {
        setQuestions(prev => [...prev, newQ]);
        return;
      }

      // Persist via API for authenticated forms
      await axios.post(`${API_URL}/forms/${id}/questions`, {
        question: newQ.label,
        type: newQ.type,
        required: newQ.required,
        options: newQ.options,
        validation: newQ.validation || null,
        order: newQ.order
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      fetchForm();
    } catch (error) {
      console.error('Error adding typed question:', error);
    }
  };

  const addSection = () => {
    // Section/title is represented as a SECTION type question locally
    addQuestionOfType('SECTION', 'Section title');
  };

  const duplicateLast = () => {
    if (!questions || questions.length === 0) return;
    const last = questions[questions.length - 1];
    // Reuse duplicateQuestion logic when possible
    duplicateQuestion(last);
  };

  const updateQuestion = async (updatedQuestion) => {
    try {
      const token = localStorage.getItem('token');

      // If editing a new client-only draft (or no token), update local state only
      if (id === 'new' || !token) {
        setQuestions(prev => prev.map(q => q.id === updatedQuestion.id ? updatedQuestion : q));
        return;
      }

      await axios.put(`${API_URL}/forms/${id}/questions/${updatedQuestion.id}`, {
        question: updatedQuestion.label,
        type: updatedQuestion.type,
        required: updatedQuestion.required,
        options: parseOptions(updatedQuestion.options),
        validation: updatedQuestion.validation || null
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Update local state when backend call succeeds
      setQuestions(questions.map(q => q.id === updatedQuestion.id ? updatedQuestion : q));
    } catch (error) {
      console.error('Error updating question:', error);
    }
  };

  const deleteQuestion = async (questionId) => {
    try {
      const token = localStorage.getItem('token');

      // If editing a new client-only draft (or no token), update local state only
      if (id === 'new' || !token) {
        setQuestions(prev => prev.filter(q => q.id !== questionId));
        return;
      }

      await axios.delete(`${API_URL}/forms/${id}/questions/${questionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setQuestions(questions.filter(q => q.id !== questionId));
    } catch (error) {
      console.error('Error deleting question:', error);
    }
  };

  const duplicateQuestion = async (question) => {
    try {
      const token = localStorage.getItem('token');

      // If editing a new client-only draft (or no token), duplicate locally
      if (id === 'new' || !token) {
        const dup = {
          ...question,
          id: `local-${Date.now()}`,
          order: questions.length
        };
        setQuestions(prev => [...prev, dup]);
        return;
      }

      await axios.post(`${API_URL}/forms/${id}/questions`, {
        question: question.label,
        type: question.type,
        required: question.required,
        options: parseOptions(question.options),
        validation: question.validation || null,
        order: questions.length
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      fetchForm(); // Refresh to get the duplicated question
    } catch (error) {
      console.error('Error duplicating question:', error);
    }
  };

  const publishForm = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API_URL}/forms/${id}`, {
        title: formTitle,
        description: formDescription,
        published: true
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const shareUrl = window.location.origin + `/form/${id}/response`;
      try {
        await navigator.clipboard.writeText(shareUrl);
      } catch (e) {
        // ignore clipboard errors
      }
      alert('Form published successfully! Share link copied to clipboard: ' + shareUrl);
    } catch (error) {
      console.error('Error publishing form:', error);
      alert('Error publishing form');
    }
  };

  const previewForm = () => {
    window.open(`/form/${id}/response`, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-lg text-gray-600">Loading form...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      
      {/* --- Top Navigation Bar (Header) --- */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 py-2 flex justify-between items-center">
          
          <div className="flex items-center space-x-4">
            <Menu 
              size={24} 
              className="text-gray-600 cursor-pointer hover:text-gray-800" 
              onClick={() => navigate('/')}
            />
            <div className="flex flex-col">
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                onBlur={updateFormInfo}
                className="text-lg font-medium outline-none border-b border-transparent focus:border-gray-400 transition-all p-1 -ml-1"
              />
              <div className="flex items-center space-x-2 text-xs text-gray-500 mt-1">
                <span className="cursor-pointer hover:text-gray-700">File</span>
                <Star size={16} className="text-gray-400 cursor-pointer hover:text-yellow-500" />
                <span>{isSaving ? 'Saving...' : 'All changes saved in Drive'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <Undo2 size={24} className="text-gray-500 cursor-pointer hover:text-gray-800" title="Undo" />
            <Redo2 size={24} className="text-gray-500 cursor-pointer hover:text-gray-800" title="Redo" />
            <Eye 
              size={24} 
              className="text-gray-500 cursor-pointer hover:text-gray-800" 
              title="Preview" 
              onClick={previewForm}
            />
            <Palette size={24} className="text-gray-500 cursor-pointer hover:text-gray-800" title="Customize theme" />
            <Link size={24} className="text-gray-500 cursor-pointer hover:text-gray-800" title="Get pre-filled link" />
            <UserPlus size={24} className="text-gray-500 cursor-pointer hover:text-gray-800" title="Add collaborators" />

            <button 
              onClick={publishForm}
              className="bg-purple-700 text-white px-4 py-2 rounded-md font-medium hover:bg-purple-800 transition-colors flex items-center"
            >
              <Send size={18} className="mr-2" /> Send
            </button>
            <div 
              className="w-8 h-8 rounded-full text-white bg-green-500 flex items-center justify-center cursor-pointer"
              onClick={() => navigate('/profile')}
            >
              <UserPlus size={20} />
            </div>
          </div>
        </div>

        {/* Tabs Bar */}
        <div className="max-w-4xl mx-auto flex justify-center mt-4">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                if (tab === 'Responses') navigate(`/form/${id}/analytics`);
                if (tab === 'Settings') alert('Settings coming soon');
              }}
              className={`px-12 py-3 text-center transition-all ${
                activeTab === tab
                  ? 'border-b-4 border-purple-600 text-purple-600 font-medium'
                  : 'text-gray-600 hover:text-purple-600 border-b-2 border-transparent'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </header>
      
      {/* --- Main Content Area --- */}
      <div className="max-w-4xl mx-auto pt-8 pb-16 relative">
        
        {/* Main Form Title Block */}
        <div className="bg-white rounded-t-lg shadow-md mb-6 border-t-8 border-purple-600 p-6">
          <input
            type="text"
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
            onBlur={updateFormInfo}
            className="text-3xl font-normal outline-none border-b-2 border-transparent focus:border-gray-400 transition-all w-full mb-2 p-1 -ml-1"
            placeholder="Form title"
          />
          <input
            type="text"
            value={formDescription}
            onChange={(e) => setFormDescription(e.target.value)}
            onBlur={updateFormInfo}
            placeholder="Form description"
            className="text-sm text-gray-500 outline-none w-full p-1 -ml-1"
          />
        </div>

        {/* Question Cards Area */}
        {questions.map((question) => (
          <QuestionCard 
            key={question.id}
            question={question}
            onUpdate={updateQuestion}
            onDelete={() => deleteQuestion(question.id)}
            onDuplicate={() => duplicateQuestion(question)}
          />
        ))}
        
        {/* Add Question Button */}
        {questions.length === 0 && (
          <div className="bg-white rounded-lg shadow-md border border-gray-200 p-8 mb-4 text-center">
            <p className="text-gray-500 mb-4">No questions yet. Click the + button to add your first question.</p>
          </div>
        )}
        
        {/* --- Floating Action Toolbar --- */}
        <div className="fixed right-10 top-1/2 transform -translate-y-1/2 flex flex-col space-y-2 bg-white p-2 border border-gray-300 rounded-lg shadow-lg z-10">
          <PlusCircle 
            size={28} 
            className="text-gray-600 cursor-pointer hover:bg-gray-100 p-1 rounded-full" 
            title="Add question" 
            onClick={addQuestion}
          />
          <Copy size={28} className="text-gray-600 cursor-pointer hover:bg-gray-100 p-1 rounded-full" title="Duplicate last" onClick={duplicateLast} />
          <Type size={28} className="text-gray-600 cursor-pointer hover:bg-gray-100 p-1 rounded-full" title="Add title/description" onClick={() => addQuestionOfType('PARAGRAPH', 'Title and description')} />
          <Image size={28} className="text-gray-600 cursor-pointer hover:bg-gray-100 p-1 rounded-full" title="Add image (file upload)" onClick={() => addQuestionOfType('FILE_UPLOAD', 'Upload an image')} />
          <Video size={28} className="text-gray-600 cursor-pointer hover:bg-gray-100 p-1 rounded-full" title="Add video" onClick={() => addQuestionOfType('VIDEO', 'Video URL / embed')} />
          <LayoutList size={28} className="text-gray-600 cursor-pointer hover:bg-gray-100 p-1 rounded-full" title="Add section" onClick={addSection} />
          <Calendar size={28} className="text-gray-600 cursor-pointer hover:bg-gray-100 p-1 rounded-full" title="Add date" onClick={() => addQuestionOfType('DATE', 'Select a date')} />
          <Clock size={28} className="text-gray-600 cursor-pointer hover:bg-gray-100 p-1 rounded-full" title="Add time" onClick={() => addQuestionOfType('TIME', 'Select a time')} />
        </div>

      </div>
    </div>
  );
}
