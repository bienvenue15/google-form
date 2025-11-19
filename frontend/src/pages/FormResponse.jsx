import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

function FormResponse() {
  const { id } = useParams();
  const [form, setForm] = useState(null);
  const [responses, setResponses] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [sendCopy, setSendCopy] = useState(false);
  const [respondentEmail, setRespondentEmail] = useState('');

  useEffect(() => {
    fetchForm();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchForm = async () => {
    try {
      const response = await axios.get(`${window.location.origin.replace(/:\d+$/, ':3001')}/api/forms/${id}`);
      setForm(response.data);
    } catch (error) {
      console.error('Error fetching form:', error);
    } finally {
      setLoading(false);
    }
  };

  const hasFileUpload = () => {
    return form?.questions?.some((q) => q.type === 'FILE_UPLOAD');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSubmitting(true);
    try {
      // Build answers array for non-file answers
      const nonFileAnswers = [];
      (form.questions || []).forEach((q) => {
        if (q.type === 'FILE_UPLOAD') return; // handled separately by files
        const val = responses[q.id];
        if (typeof val !== 'undefined') {
          nonFileAnswers.push({ questionId: q.id, value: val });
        }
      });

      const formData = new FormData();
      formData.append('answers', JSON.stringify(nonFileAnswers));
      if (sendCopy) formData.append('sendCopy', 'true');
      if (respondentEmail) formData.append('respondentEmail', respondentEmail);

      // Attach files: for each file-upload question, append files under field name question_<questionId>
      (form.questions || []).forEach((q) => {
        if (q.type !== 'FILE_UPLOAD') return;
        const fileVal = responses[q.id];
        if (!fileVal) return;
        // fileVal may be File, FileList or array
        if (fileVal instanceof File) {
          formData.append(`question_${q.id}`, fileVal, fileVal.name);
        } else if (fileVal instanceof FileList || Array.isArray(fileVal)) {
          const arr = fileVal instanceof FileList ? Array.from(fileVal) : fileVal;
          arr.forEach((f) => {
            if (f instanceof File) formData.append(`question_${q.id}`, f, f.name);
          });
        }
      });

      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      await axios.post(`http://localhost:3001/api/responses/${id}`, formData, { headers });
      setSubmitted(true);
    } catch (error) {
      console.error('Error submitting response:', error);
      alert('Error submitting response');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputChange = (questionId, value) => {
    setResponses((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleFileChange = (questionId, files) => {
    // files: FileList
    setResponses((prev) => ({ ...prev, [questionId]: files }));
  };

  const clearForm = () => {
    setResponses({});
    setSendCopy(false);
  };

  if (loading) return <div className="text-center mt-10">Loading...</div>;
  if (!form) return <div className="text-center mt-10">Form not found</div>;

  if (submitted) {
    return (
      <div className="min-h-screen bg-purple-50 flex items-center justify-center py-12">
        <div className="max-w-xl w-full text-center bg-white rounded-lg shadow-lg p-10">
          <h2 className="text-2xl font-semibold mb-4">Thanks for your response</h2>
          <p className="text-gray-600 mb-6">Your answers were recorded.</p>
          <button
            onClick={() => { setSubmitted(false); clearForm(); }}
            className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded"
          >
            Submit another response
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-purple-50 py-8">
      <div className="max-w-3xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow p-8 mb-6">
          <h1 className="text-3xl font-semibold mb-2">{form.title}</h1>
          {form.description && <p className="text-gray-600 mb-4">{form.description}</p>}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {form.questions.map((question, idx) => (
            <div key={question.id} className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <div className="text-sm text-gray-500 mb-1">{idx + 1}.</div>
                  <label className="text-lg font-medium">
                    {question.label}
                    {question.required && <span className="text-red-500"> *</span>}
                  </label>
                </div>
              </div>

              {/* Short answer */}
              {question.type === 'SHORT_ANSWER' && (
                <input
                  type="text"
                  required={question.required}
                  value={responses[question.id] || ''}
                  onChange={(e) => handleInputChange(question.id, e.target.value)}
                  className="mt-3 w-full p-3 border border-gray-200 rounded"
                  placeholder="Your answer"
                />
              )}

              {/* Paragraph */}
              {question.type === 'PARAGRAPH' && (
                <textarea
                  required={question.required}
                  value={responses[question.id] || ''}
                  onChange={(e) => handleInputChange(question.id, e.target.value)}
                  className="mt-3 w-full p-3 border border-gray-200 rounded h-28"
                  placeholder="Your answer"
                />
              )}

              {/* Multiple choice */}
              {question.type === 'MULTIPLE_CHOICE' && (
                <div className="mt-3 space-y-3">
                  {question.options?.map((option, i) => (
                    <label key={i} className="flex items-center space-x-3">
                      <input
                        type="radio"
                        name={question.id}
                        value={option}
                        checked={responses[question.id] === option}
                        onChange={(e) => handleInputChange(question.id, e.target.value)}
                        className="h-4 w-4 text-purple-600"
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              )}

              {/* Checkboxes */}
              {question.type === 'CHECKBOXES' && (
                <div className="mt-3 space-y-3">
                  {question.options?.map((option, i) => (
                    <label key={i} className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        name={`${question.id}-${i}`}
                        value={option}
                        checked={(responses[question.id] || []).includes(option)}
                        onChange={() => {
                          const current = responses[question.id] || [];
                          const updated = current.includes(option)
                            ? current.filter((it) => it !== option)
                            : [...current, option];
                          handleInputChange(question.id, updated);
                        }}
                        className="h-4 w-4 text-purple-600"
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              )}

              {/* Dropdown */}
              {question.type === 'DROPDOWN' && (
                <select
                  required={question.required}
                  value={responses[question.id] || ''}
                  onChange={(e) => handleInputChange(question.id, e.target.value)}
                  className="mt-3 w-full p-3 border border-gray-200 rounded"
                >
                  <option value="">Select an option</option>
                  {question.options?.map((option, i) => (
                    <option key={i} value={option}>{option}</option>
                  ))}
                </select>
              )}

              {/* Date */}
              {question.type === 'DATE' && (
                <input
                  type="date"
                  required={question.required}
                  value={responses[question.id] || ''}
                  onChange={(e) => handleInputChange(question.id, e.target.value)}
                  className="mt-3 w-full p-3 border border-gray-200 rounded"
                />
              )}

              {/* File upload */}
              {question.type === 'FILE_UPLOAD' && (
                <div className="mt-3">
                  <input
                    type="file"
                    accept="*/*"
                    multiple
                    onChange={(e) => handleFileChange(question.id, e.target.files)}
                    className="w-full p-3 border border-gray-200 rounded bg-white"
                  />
                  <p className="text-sm text-gray-500 mt-2">You can upload images, videos or any file type. Files will be uploaded when you submit.</p>
                  {/* Show selected filenames */}
                  {responses[question.id] && (
                    <ul className="mt-2 text-sm text-gray-700">
                      {Array.from(responses[question.id]).map((f, i) => (
                        <li key={i}>{f.name} ({Math.round(f.size/1024)} KB)</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ))}

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <label className="flex items-center space-x-2">
                <input type="checkbox" checked={sendCopy} onChange={(e) => setSendCopy(e.target.checked)} className="h-4 w-4 text-purple-600" />
                <span className="text-sm">Send me a copy of my responses.</span>
              </label>
              {sendCopy && (
                <div className="ml-4">
                  <input
                    type="email"
                    required
                    value={respondentEmail}
                    onChange={(e) => setRespondentEmail(e.target.value)}
                    placeholder="Your email"
                    className="p-2 border border-gray-300 rounded"
                  />
                </div>
              )}
            </div>

            <button type="button" onClick={clearForm} className="text-purple-600 hover:underline">Clear form</button>
          </div>

          <div className="flex items-center space-x-4">
            <button
              type="submit"
              disabled={submitting}
              className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-6 py-3 rounded disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit'}
            </button>

            <div className="text-xs text-gray-500">Never submit passwords through Google Forms.</div>
          </div>
        </form>

        <footer className="mt-8 text-center text-gray-400 text-sm">
          <div>This content is neither created nor endorsed by Google.</div>
        </footer>
      </div>
    </div>
  );
}

export default FormResponse;
