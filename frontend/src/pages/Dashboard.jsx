import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { 
  Plus, LayoutTemplate, MoreVertical, Search, Menu, User, Folder, SortAsc, 
  AlignRight, LogOut, Trash2, Edit, ExternalLink, X, AlertTriangle, FileText, Grid, ChevronDown
} from 'lucide-react';

// --- API URL ---
const API_URL = 'http://localhost:3001/api';

// --- Helper Function for Date Formatting ---
const formatFormDate = (dateString) => {
  const date = new Date(dateString);
  const today = new Date();

  const isToday = date.getDate() === today.getDate() &&
                  date.getMonth() === today.getMonth() &&
                  date.getFullYear() === today.getFullYear();

  // Yesterday
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const isYesterday = date.getDate() === yesterday.getDate() &&
                      date.getMonth() === yesterday.getMonth() &&
                      date.getFullYear() === yesterday.getFullYear();

  if (isToday || isYesterday) {
    // Format as time: 12:47 PM
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }

  // Recent (within last 7 days) show weekday + date
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(today.getDate() - 7);
  if (date > sevenDaysAgo) {
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }

  // Older: full date
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

// --- Helper Function to Group Forms ---
const groupForms = (forms) => {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(today.getDate() - 7);

  const groups = {
    Today: [],
    Yesterday: [],
    'Previous 7 days': [],
    Older: []
  };

  forms.forEach(form => {
    const formDate = new Date(form.updatedAt);

    const isToday = formDate.getDate() === today.getDate() && formDate.getMonth() === today.getMonth() && formDate.getFullYear() === today.getFullYear();
    const isYesterday = formDate.getDate() === yesterday.getDate() && formDate.getMonth() === yesterday.getMonth() && formDate.getFullYear() === yesterday.getFullYear();
    const isWithin7Days = formDate > sevenDaysAgo && !isToday && !isYesterday;

    if (isToday) groups.Today.push(form);
    else if (isYesterday) groups.Yesterday.push(form);
    else if (isWithin7Days) groups['Previous 7 days'].push(form);
    else groups.Older.push(form);
  });

  // Sort each group's forms newest-first
  Object.keys(groups).forEach(k => groups[k].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)));

  return groups;
};

// --- Main Dashboard Component ---
export default function Dashboard() {
  const navigate = useNavigate();
  const [forms, setForms] = useState([]);
  const [groupedForms, setGroupedForms] = useState({ Today: [], Yesterday: [], 'Previous 7 days': [], Older: [] });
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState('');

  // State for row options menu
  const [openMenuId, setOpenMenuId] = useState(null); 
  // State for delete confirmation modal
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [formToDelete, setFormToDelete] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }
    fetchForms();
    fetchUserInfo();
    
    // Close menu when clicking elsewhere
    const handleClickOutside = () => setOpenMenuId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);

  }, [navigate]);

  const fetchForms = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/forms`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const mappedForms = response.data.map(form => ({
        id: form.id,
        title: form.title || 'Untitled form',
        owner: 'me',
        lastOpened: formatFormDate(form.updatedAt), // Use smart formatting
        updatedAt: form.updatedAt, // Keep raw date for sorting/grouping
        responseCount: form.responseCount || 0
      }));

  setForms(mappedForms);
  setGroupedForms(groupForms(mappedForms)); // Group mapped data

    } catch (error) {
      console.error('Error fetching forms:', error);
      if (error.response?.status === 401) {
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchUserInfo = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/users/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUserEmail(response.data.email);
    } catch (error) {
      console.error('Error fetching user info:', error);
    }
  };

  // Helper function for navigating to a specific form ID
  const openFormInEdit = (formId) => {
    window.location.href = '/form/' + formId + '/edit';
  };

  // Helper to open in a new tab
  const openFormInNewTab = (formId, e) => {
    e.stopPropagation();
    window.open(`/form/${formId}/edit`, '_blank');
    setOpenMenuId(null);
  };

  // Helper for rename (placeholder)
  const handleRename = (formId, e) => {
    e.stopPropagation();
    alert(`Rename functionality for form ${formId} is not implemented yet.`);
    setOpenMenuId(null);
  };

  const createBlankForm = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }
      const response = await axios.post(`${API_URL}/forms`, { 
        title: 'Untitled form', 
        description: '' 
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response?.data?.id) {
        openFormInEdit(response.data.id);
      } else {
        alert('Form created but no id returned');
      }
    } catch (err) {
      console.error('Error creating blank form', err);
      if (err.response?.status === 401) {
        navigate('/login');
      } else {
        alert('Could not create form — check backend.');
      }
    }
  };

  // --- New Delete Flow ---
  // 1. User clicks 'Remove' in the menu
  const initiateDelete = (formId, e) => {
    e.stopPropagation();
    setFormToDelete(forms.find(f => f.id === formId) || { id: formId, title: 'this form' });
    setIsDeleteModalOpen(true);
    setOpenMenuId(null);
  };

  // 2. User confirms in the modal
  const handleConfirmDelete = async () => {
    if (!formToDelete) return;
    
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_URL}/forms/${formToDelete.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchForms(); // Refresh the list
    } catch (error) {
      console.error('Error deleting form:', error);
      alert('Failed to delete form');
    } finally {
      // 3. Close modal
      setIsDeleteModalOpen(false);
      setFormToDelete(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  // Template definitions with prefilled questions (used for client-only preview/edit)
  const templates = [
    {
      title: 'Party Invite',
      color: 'bg-yellow-100',
      form: {
        title: 'Party Invite',
        description: 'Invite your friends — collect RSVP and song requests!',
        questions: [
          { id: 'q-1', label: 'Your name', type: 'SHORT_ANSWER', required: true, options: [], order: 0 },
          { id: 'q-2', label: 'Will you attend?', type: 'MULTIPLE_CHOICE', required: true, options: ['Yes', 'No', 'Maybe'], order: 1 },
          { id: 'q-3', label: 'How many guests?', type: 'DROPDOWN', required: false, options: ['0', '1', '2', '3+'], order: 2 },
          { id: 'q-4', label: 'Song request', type: 'PARAGRAPH', required: false, options: [], order: 3 }
        ]
      }
    },
    {
      title: 'Contact Information',
      color: 'bg-green-100',
      form: {
        title: 'Contact Information',
        description: 'Collect basic contact details.',
        questions: [
          { id: 'q-1', label: 'Full name', type: 'SHORT_ANSWER', required: true, options: [], order: 0 },
          { id: 'q-2', label: 'Email address', type: 'SHORT_ANSWER', required: true, options: [], order: 1 },
          { id: 'q-3', label: 'Phone number', type: 'SHORT_ANSWER', required: false, options: [], order: 2 },
          { id: 'q-4', label: 'Preferred contact method', type: 'MULTIPLE_CHOICE', required: false, options: ['Email', 'Phone', 'Text'], order: 3 }
        ]
      }
    },
    {
      title: 'RSVP',
      color: 'bg-gray-100',
      form: {
        title: 'RSVP',
        description: 'RSVP for the event',
        questions: [
          { id: 'q-1', label: 'Name', type: 'SHORT_ANSWER', required: true, options: [], order: 0 },
          { id: 'q-2', label: 'Can you make it?', type: 'MULTIPLE_CHOICE', required: true, options: ['Yes', 'No'], order: 1 },
          { id: 'q-3', label: 'Meal preference', type: 'DROPDOWN', required: false, options: ['Chicken', 'Fish', 'Vegetarian', 'Vegan'], order: 2 }
        ]
      }
    },
    {
      title: 'T-Shirt Sign Up',
      color: 'bg-purple-100',
      form: {
        title: "T-Shirt Sign Up",
        description: 'Collect sizes and quantities.',
        questions: [
          { id: 'q-1', label: 'Name', type: 'SHORT_ANSWER', required: true, options: [], order: 0 },
          { id: 'q-2', label: 'T-Shirt size', type: 'DROPDOWN', required: true, options: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], order: 1 },
          { id: 'q-3', label: 'Quantity', type: 'SHORT_ANSWER', required: true, options: [], order: 2 }
        ]
      }
    },
    {
      title: 'Event Registration',
      color: 'bg-red-100',
      form: {
        title: 'Event Registration',
        description: 'Register attendees for the event',
        questions: [
          { id: 'q-1', label: 'Full name', type: 'SHORT_ANSWER', required: true, options: [], order: 0 },
          { id: 'q-2', label: 'Email', type: 'SHORT_ANSWER', required: true, options: [], order: 1 },
          { id: 'q-3', label: 'Ticket type', type: 'MULTIPLE_CHOICE', required: true, options: ['General', 'VIP', 'Student'], order: 2 }
        ]
      }
    }
  ];

  // Open a client-only new form editor (no backend calls). Store template in sessionStorage to survive navigation/new tabs.
  const openClientNewForm = (template) => {
    try {
      if (template) {
        sessionStorage.setItem('draftTemplate', JSON.stringify(template));
      } else {
        sessionStorage.removeItem('draftTemplate');
      }
    } catch (e) {
      // ignore session storage errors
    }
    navigate('/form/new/edit', { state: { template } });
  };

  // --- Card Component (Unchanged) ---
  const FormCard = ({ title, onClick, isBlank = false, color = 'bg-gray-200' }) => (
    <div
      className="w-44 h-40 border border-gray-300 rounded-lg cursor-pointer hover:border-purple-600 hover:shadow-md transition-all bg-white flex flex-col group"
      onClick={onClick}
    >
      <div className={`flex-grow h-28 ${isBlank ? 'bg-white flex items-center justify-center' : 'p-2'}`}>
        {isBlank ? (
          <div className="flex items-center justify-center w-full h-full">
            <Plus size={48} className="text-purple-600 group-hover:text-purple-700 transition-colors" />
          </div>
        ) : (
          <div className={`w-full h-full ${color} rounded-md flex items-center justify-center text-sm text-gray-700`}>
            [Preview for {title}]
          </div>
        )}
      </div>
      <div className="p-3 text-sm text-left border-t border-gray-200 text-gray-700">
        {title}
      </div>
    </div>
  );
  // --- End Card Component ---

  // --- Delete Confirmation Modal ---
  const ConfirmDeleteModal = () => (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 z-40 flex items-center justify-center p-4"
      onClick={() => setIsDeleteModalOpen(false)} // Close on backdrop click
    >
      <div 
        className="bg-white rounded-lg shadow-xl w-full max-w-sm"
        onClick={e => e.stopPropagation()} // Prevent closing when clicking inside
      >
        <div className="p-6">
          <div className="flex items-start">
            <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100 sm:mx-0 sm:h-10 sm:w-10">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
            <div className="ml-4 text-left">
              <h3 className="text-lg leading-6 font-medium text-gray-900">Delete form</h3>
              <div className="mt-2">
                <p className="text-sm text-gray-500">
                  Are you sure you want to delete "<strong>{formToDelete?.title}</strong>"? 
                  This action cannot be undone.
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse rounded-b-lg">
          <button
            type="button"
            className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:ml-3 sm:w-auto sm:text-sm"
            onClick={handleConfirmDelete}
          >
            Delete
          </button>
          <button
            type="button"
            className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
            onClick={() => setIsDeleteModalOpen(false)}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );

  // --- Form Row Component with Options ---
  const FormRow = ({ form }) => (
    <div
      className="flex items-center p-3 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer group"
      onClick={() => openFormInEdit(form.id)}
    >
      <div className="flex items-center w-2/5 font-medium text-gray-800">
        <FileText size={20} className="text-purple-600 mr-4 flex-shrink-0" />
        <span className="truncate pr-2">{form.title}</span>
      </div>
      <div className="w-1/5 text-sm text-gray-500">{form.owner}</div>
      <div className="w-1/5 text-sm text-gray-500">{form.lastOpened}</div>
      <div className="w-1/5 flex justify-end items-center space-x-2 relative">
        <span className="text-xs text-gray-400 group-hover:opacity-0 transition-opacity">
          {form.responseCount} responses
        </span>
        
        {/* More Options Button */}
        <button
          className="text-gray-500 hover:text-gray-800 p-1 rounded-full hover:bg-gray-200 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => {
            e.stopPropagation(); // Don't trigger row click
            setOpenMenuId(openMenuId === form.id ? null : form.id);
          }}
          title="More options"
        >
          <MoreVertical size={18} />
        </button>

        {/* Options Dropdown Menu */}
        {openMenuId === form.id && (
          <div 
            className="absolute right-0 top-8 mt-1 w-48 bg-white rounded-md shadow-lg py-1 z-20 border border-gray-200"
            onClick={e => e.stopPropagation()} // Don't close when clicking menu
          >
            <button 
              onClick={(e) => handleRename(form.id, e)} 
              className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
            >
              <Edit size={16} className="mr-2" /> Rename
            </button>
            <button 
              onClick={(e) => openFormInNewTab(form.id, e)} 
              className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
            >
              <ExternalLink size={16} className="mr-2" /> Open in new tab
            </button>
            <div className="border-t my-1 border-gray-100"></div>
            <button 
              onClick={(e) => initiateDelete(form.id, e)} 
              className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 hover:text-red-700 flex items-center"
            >
              <Trash2 size={16} className="mr-2" /> Remove
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Custom Modal Render */}
      {isDeleteModalOpen && <ConfirmDeleteModal />}

      {/* --- Top Navigation Bar --- */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-10 flex items-center justify-between px-6 py-2 shadow-sm">
        {/* Left Side */}
        <div className="flex items-center space-x-2">
          <Menu className="text-gray-600 cursor-pointer" size={24} />
          <div className="text-2xl font-medium text-purple-700">Forms</div>
        </div>
        
        {/* Search Bar (Center) */}
        <div className="flex-grow max-w-xl mx-8">
          <div className="flex items-center bg-gray-100 rounded-lg px-4 py-2 border border-transparent focus-within:bg-white focus-within:border-gray-300 transition-all">
            <Search className="text-gray-500 mr-3" size={20} />
            <input
              type="text"
              placeholder="Search"
              className="bg-transparent outline-none w-full text-gray-700"
            />
          </div>
        </div>

        {/* Right Side */}
        <div className="flex items-center space-x-4">
          <MoreVertical className="text-gray-600 cursor-pointer" size={24} />
          <div className="relative group">
            <User 
              className="w-8 h-8 rounded-full text-white bg-green-500 p-1 cursor-pointer" 
            />
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-md shadow-lg py-1 hidden group-hover:block z-30 border border-gray-200">
              <div className="px-4 py-2 text-sm text-gray-700 border-b truncate">{userEmail}</div>
              <button 
                onClick={() => navigate('/profile')} // Assuming you have a /profile route
                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              >
                Profile
              </button>
              <button 
                onClick={handleLogout} 
                className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 hover:text-red-700 flex items-center"
              >
                <LogOut size={16} className="mr-2" /> Logout
              </button>
            </div>
          </div>
        </div>
      </nav>
      {/* --- End Top Navigation Bar --- */}

      <div className="p-10 max-w-7xl mx-auto">
        
        {/* --- Start a new form section --- */}
        <div className="mb-12">
          <div className="flex justify-between items-end mb-4">
            <h2 className="text-lg text-gray-800">Start a new form</h2>
            <div className="flex items-center text-sm text-gray-600 cursor-pointer hover:text-gray-900">
              Template gallery <LayoutTemplate size={20} className="ml-1" />
            </div>
          </div>
          
          <div className="flex space-x-6 overflow-x-auto pb-4">
            <FormCard
              title="Blank form"
              isBlank={true}
              onClick={() => {
                const token = localStorage.getItem('token');
                if (token) {
                  createBlankForm();
                } else {
                  openClientNewForm(null);
                }
              }}
            />
            {templates.map((template) => (
              <FormCard 
                key={template.title} 
                title={template.title} 
                color={template.color}
                onClick={() => openClientNewForm(template.form)} 
              />
            ))}
          </div>
        </div>
        
        {/* --- Recent Forms List Section --- */}
        <div>
          {/* List Header */}
          <div className="flex justify-between items-center mb-4 text-sm font-medium text-gray-600">
            <div className="flex items-center space-x-4">
              <span className="cursor-pointer hover:text-gray-800 flex items-center">
                Owned by anyone
                <ChevronDown size={16} className="ml-1" />
              </span>
              <span className="cursor-pointer hover:text-gray-800 flex items-center">
                Last opened by me
              </span>
            </div>
            <div className="flex items-center space-x-4">
              <Grid size={20} className="cursor-pointer hover:text-gray-800" title="Grid view" />
              <SortAsc size={20} className="cursor-pointer hover:text-gray-800" title="Sort options" />
              <Folder size={20} className="cursor-pointer hover:text-gray-800" title="Open file picker" />
            </div>
          </div>

          {/* Form List */}
          {loading ? (
            <div className="text-center text-gray-600 py-12">Loading your forms...</div>
          ) : (forms.length === 0) ? (
            <div className="text-center py-12 text-gray-500">
              <FileText size={48} className="mx-auto mb-4 text-gray-300" />
              <p className="text-lg">No forms yet</p>
              <p className="text-sm mt-2">Create your first form to get started</p>
            </div>
          ) : (
            <div className="space-y-6">
              {['Today', 'Yesterday', 'Previous 7 days', 'Older'].map((groupKey) => (
                groupedForms[groupKey] && groupedForms[groupKey].length > 0 ? (
                  <div key={groupKey}>
                    <h3 className="text-sm font-medium text-gray-800 mb-2">{groupKey}</h3>
                    <div className="space-y-1">
                      {groupedForms[groupKey].map((form) => (
                        <FormRow key={form.id} form={form} />
                      ))}
                    </div>
                  </div>
                ) : null
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}