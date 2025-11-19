import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

function SortableQuestion({ question, onEdit, onDelete }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: question.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} className="bg-white/95 backdrop-blur border border-blue-100 rounded-xl p-3 mb-3 shadow-md hover:shadow-lg transition-shadow">
      <div className="flex items-center justify-between mb-2">
        <div {...attributes} {...listeners} className="cursor-move text-slate-400 hover:text-blue-500 mr-3 transition-colors">
          ⋮⋮
        </div>
        <div className="flex space-x-2 text-sm">
          <button onClick={onEdit} className="text-blue-600 hover:text-blue-700 font-semibold transition-colors">Edit</button>
          <button onClick={onDelete} className="text-red-600 hover:text-red-700 font-semibold transition-colors">Delete</button>
        </div>
      </div>
      <h3 className="font-semibold text-sm md:text-base text-slate-800">{question.label}</h3>
      <p className="text-xs md:text-sm text-slate-500">{question.type}</p>
    </div>
  );
}

function FormBuilder() {
  const { id } = useParams();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingQuestion, setEditingQuestion] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    if (id === 'new') {
      // initialize an empty client-side form for anonymous creation
      setForm({ id: 'new', title: 'Untitled Form', description: '', questions: [] });
      setLoading(false);
    } else {
      fetchForm();
    }
  }, [id]);

  const fetchForm = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:3001/api/forms/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setForm(response.data);
    } catch (error) {
      console.error('Error fetching form:', error);
    } finally {
      setLoading(false);
    }
  };

  const addQuestion = async (type) => {
    try {
      if (id === 'new') {
        const newQuestion = {
          id: 'q_' + Date.now(),
          label: `New ${type} question`,
          type,
          required: false,
          options: [],
          order: form.questions.length,
        };
        setForm({ ...form, questions: [...form.questions, newQuestion] });
        return;
      }

      const token = localStorage.getItem('token');
      await axios.post(`http://localhost:3001/api/forms/${id}/questions`, {
        type,
        question: `New ${type} question`,
        required: false,
        order: form?.questions.length || 0,
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchForm();
    } catch (error) {
      console.error('Error adding question:', error);
    }
  };

  const updateQuestion = async (questionId, updates) => {
    try {
      if (id === 'new') {
        setForm({ ...form, questions: form.questions.map(q => (q.id === questionId ? { ...q, ...updates } : q)) });
        setEditingQuestion(null);
        return;
      }

      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:3001/api/forms/${id}/questions/${questionId}`, updates, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchForm();
      setEditingQuestion(null);
    } catch (error) {
      console.error('Error updating question:', error);
    }
  };

  const deleteQuestion = async (questionId) => {
    try {
      if (id === 'new') {
        setForm({ ...form, questions: form.questions.filter(q => q.id !== questionId) });
        return;
      }

      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:3001/api/forms/${id}/questions/${questionId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchForm();
    } catch (error) {
      console.error('Error deleting question:', error);
    }
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      const oldIndex = form.questions.findIndex((q) => q.id === active.id);
      const newIndex = form.questions.findIndex((q) => q.id === over.id);

      const newQuestions = arrayMove(form.questions, oldIndex, newIndex);

      // Update order in database or local state for new forms
      if (id === 'new') {
        setForm({ ...form, questions: newQuestions.map((q, i) => ({ ...q, order: i })) });
        return;
      }

      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:3001/api/forms/${id}/questions/reorder`, {
        questionIds: newQuestions.map((q) => q.id),
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setForm({ ...form, questions: newQuestions });
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50"><div className="text-center"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div><p className="text-slate-600">Loading...</p></div></div>;
  if (!form) return <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50"><div className="text-center text-slate-700 font-semibold">Form not found</div></div>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 py-6">
      <div className="max-w-3xl mx-auto px-4">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-blue-700 to-purple-700 bg-clip-text text-transparent">{form.title}</h1>
        <button className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold text-sm md:text-base py-2 px-4 rounded-lg shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all">
          Publish
        </button>
      </div>

      <div className="flex flex-col md:flex-row">
        <div className="flex-1 md:mr-8">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={form.questions.map(q => q.id)} strategy={verticalListSortingStrategy}>
              {form.questions.map((question) => (
                <SortableQuestion
                  key={question.id}
                  question={question}
                  onEdit={() => setEditingQuestion(question)}
                  onDelete={() => deleteQuestion(question.id)}
                />
              ))}
            </SortableContext>
          </DndContext>

          <button
            onClick={() => addQuestion('SHORT_ANSWER')}
            className="w-full bg-gradient-to-r from-blue-100 to-purple-100 hover:from-blue-200 hover:to-purple-200 text-blue-700 font-semibold py-2.5 px-3 rounded-lg mt-3 text-sm shadow-md hover:shadow-lg transition-all border border-blue-200"
          >
            + Add Question
          </button>
        </div>
        <div className="w-full md:w-64 bg-white/95 backdrop-blur border border-blue-100 rounded-xl p-3 shadow-lg mt-4 md:mt-0">
          <h2 className="text-md font-bold bg-gradient-to-r from-blue-700 to-purple-700 bg-clip-text text-transparent mb-3">Question Types</h2>
          <div className="space-y-2 text-sm">
            <button onClick={() => addQuestion('SHORT_ANSWER')} className="w-full text-left py-2 px-3 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 rounded-lg text-slate-700 hover:text-blue-700 font-medium transition-all hover:shadow-sm border border-transparent hover:border-blue-200">Short Answer</button>
            <button onClick={() => addQuestion('PARAGRAPH')} className="w-full text-left py-2 px-3 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 rounded-lg text-slate-700 hover:text-blue-700 font-medium transition-all hover:shadow-sm border border-transparent hover:border-blue-200">Paragraph</button>
            <button onClick={() => addQuestion('MULTIPLE_CHOICE')} className="w-full text-left py-2 px-3 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 rounded-lg text-slate-700 hover:text-blue-700 font-medium transition-all hover:shadow-sm border border-transparent hover:border-blue-200">Multiple Choice</button>
            <button onClick={() => addQuestion('CHECKBOXES')} className="w-full text-left py-2 px-3 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 rounded-lg text-slate-700 hover:text-blue-700 font-medium transition-all hover:shadow-sm border border-transparent hover:border-blue-200">Checkboxes</button>
            <button onClick={() => addQuestion('DROPDOWN')} className="w-full text-left py-2 px-3 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 rounded-lg text-slate-700 hover:text-blue-700 font-medium transition-all hover:shadow-sm border border-transparent hover:border-blue-200">Dropdown</button>
            <button onClick={() => addQuestion('DATE')} className="w-full text-left py-2 px-3 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 rounded-lg text-slate-700 hover:text-blue-700 font-medium transition-all hover:shadow-sm border border-transparent hover:border-blue-200">Date</button>
            <button onClick={() => addQuestion('FILE_UPLOAD')} className="w-full text-left py-2 px-3 hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 rounded-lg text-slate-700 hover:text-blue-700 font-medium transition-all hover:shadow-sm border border-transparent hover:border-blue-200">File Upload</button>
          </div>
        </div>
      </div>

      {editingQuestion && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white/95 backdrop-blur p-5 rounded-xl w-11/12 sm:w-96 shadow-2xl border border-blue-100">
            <h2 className="text-lg font-bold bg-gradient-to-r from-blue-700 to-purple-700 bg-clip-text text-transparent mb-4">Edit Question</h2>
            <input
              type="text"
              value={editingQuestion.label}
              onChange={(e) => setEditingQuestion({ ...editingQuestion, label: e.target.value })}
              className="w-full p-2.5 border border-slate-300 rounded-lg mb-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
            />
            <label className="flex items-center mb-4 text-sm text-slate-700 font-medium">
              <input
                type="checkbox"
                checked={editingQuestion.required}
                onChange={(e) => setEditingQuestion({ ...editingQuestion, required: e.target.checked })}
                className="mr-2 w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
              />
              Required
            </label>
            <div className="flex justify-end space-x-2">
              <button onClick={() => setEditingQuestion(null)} className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-sm font-semibold transition-colors">Cancel</button>
              <button onClick={() => updateQuestion(editingQuestion.id, editingQuestion)} className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg text-sm font-semibold shadow-lg hover:shadow-xl transition-all">Save</button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

export default FormBuilder;
