import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Bar } from 'react-chartjs-2';
import 'chart.js/auto';

function Analytics() {
  const { id } = useParams();
  const [analytics, setAnalytics] = useState([]);
  const [responsesList, setResponsesList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, [id]);

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:3001/api/responses/${id}/analytics`, {
        headers: { Authorization: `Bearer ${token}` },
      });
  // Backend returns an array of per-question analytics
  const data = Array.isArray(response.data) ? response.data : [];
  setAnalytics(data);
      // also fetch raw responses (to show respondent emails and timestamps)
      try {
        const resList = await axios.get(`http://localhost:3001/api/responses/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setResponsesList(resList.data || []);
      } catch (err) {
        console.error('Error fetching responses list:', err);
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:3001/api/responses/${id}/export/csv`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'responses.csv');
      document.body.appendChild(link);
      link.click();
    } catch (error) {
      console.error('Error exporting CSV:', error);
    }
  };

  // Download server-generated PDF (owner-only)
  const exportPDF = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:3001/api/responses/${id}/export/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `analytics-${id}.pdf`);
      document.body.appendChild(link);
      link.click();
    } catch (err) {
      console.error('Export PDF failed', err);
      alert('Export to PDF failed. Make sure you are the form owner and logged in.');
    }
  };

  if (loading) return <div className="text-center mt-10">Loading...</div>;

  // if analytics array is empty and we also have no raw responses, show friendly message
  if ((!Array.isArray(analytics) || analytics.length === 0) && responsesList.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-white shadow-lg rounded-lg p-6 text-center">
          <h2 className="text-xl font-semibold mb-2">No analytics yet</h2>
          <p className="text-gray-600">This form has no responses yet or analytics are not available.</p>
        </div>
      </div>
    );
  }

  // helper to render an answer value which may be a string or an object (file metadata)
  const renderAnswerValue = (val) => {
    try {
      // if it's a string, just return text
      if (typeof val === 'string') return <span className="text-sm">{val}</span>;

      // if it's an array (multiple files or multi-value), render each entry
      if (Array.isArray(val)) {
        return (
          <div className="space-y-1">
            {val.map((v, i) => (
              <div key={i}>{renderAnswerValue(v)}</div>
            ))}
          </div>
        );
      }

      // if it's an object, assume file metadata like { url, originalname, mimetype, size }
      if (val && typeof val === 'object') {
        let url = val.url || val.src || val.filename || '';
        // If backend returns a root-relative /uploads/... path, prefix it with API origin
        const apiOrigin = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) ? import.meta.env.VITE_API_URL : 'http://localhost:3001';
        if (url && url.startsWith('/')) {
          url = apiOrigin.replace(/\/$/, '') + url;
        }
        const name = val.originalname || val.name || (typeof val === 'object' ? JSON.stringify(val) : String(val));
        const mime = val.mimetype || val.type || '';

        if (mime.startsWith('image/')) {
          return (
            <div>
              <a href={url} target="_blank" rel="noopener noreferrer" className="inline-block">
                <img
                  src={url}
                  alt={name}
                  className="w-28 h-20 object-cover rounded shadow-sm border"
                  onError={(e) => {
                    console.error('Image failed to load:', url, e);
                    try {
                      e.currentTarget.alt = `Failed to load ${name}`;
                      e.currentTarget.style.opacity = '0.5';
                    } catch (err) {}
                  }}
                />
              </a>
              <div className="mt-1"><a href={url} target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-600 underline">Open file</a></div>
            </div>
          );
        }

        if (mime.startsWith('video/')) {
          return (
            <div>
              <video controls className="w-48 h-28" preload="metadata">
                <source src={url} type={mime} />
                Your browser does not support the video tag.
              </video>
              <div className="mt-1"><a href={url} target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-600 underline">Open video</a></div>
            </div>
          );
        }

        // fallback: render a download/link
        const href = url || (val.filename ? `/uploads/${val.filename}` : '#');
        return (
          <div className="text-sm">
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-indigo-600 underline">
              {name}
            </a>
            {val.size ? <span className="ml-2 text-xs text-gray-500">({(val.size / 1024).toFixed(0)} KB)</span> : null}
          </div>
        );
      }
    } catch (e) {
      return <span className="text-sm">{String(val)}</span>;
    }

    return <span className="text-sm">{String(val)}</span>;
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Form Analytics</h1>
        <div className="space-x-2">
          <button onClick={exportPDF} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded">
            Export PDF
          </button>
          <button onClick={exportCSV} className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded">
            Export CSV
          </button>
        </div>
      </div>

      <div id="analytics-export" className="bg-white shadow-lg rounded-lg p-6 mb-8">
        <h2 className="text-2xl font-semibold mb-4">Summary</h2>
        <p className="text-lg">Total Responses: <span className="font-bold">{responsesList.length}</span></p>
      </div>

      <div className="bg-white shadow-lg rounded-lg p-6 mb-8">
        <h2 className="text-xl font-semibold mb-4">Responses</h2>
        {responsesList.length === 0 ? (
          <p className="text-gray-600">No responses yet.</p>
        ) : (
          <table className="w-full table-auto border-collapse">
            <thead>
              <tr className="text-left text-sm text-gray-600">
                <th className="pb-2">Timestamp</th>
                <th className="pb-2">Respondent Email</th>
                <th className="pb-2">Answers</th>
              </tr>
            </thead>
            <tbody>
                {responsesList.map((r) => (
                  <tr key={r.id} className="border-t align-top">
                    <td className="py-2 text-sm align-top">{new Date(r.createdAt).toLocaleString()}</td>
                    <td className="py-2 text-sm align-top">{r.respondentEmail || (r.user ? r.user.email : 'Anonymous')}</td>
                    <td className="py-2 text-sm">
                      <div className="space-y-2">
                        {r.answers?.map((a, idx) => (
                          <div key={idx} className="flex items-start space-x-3">
                            <div className="text-xs text-gray-500 w-36">Q:{a.questionId}</div>
                            <div className="flex-1">{renderAnswerValue(a.value)}</div>
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="space-y-6">
        {analytics.map((stat) => {
          // collect text responses from raw responsesList for this questionId
          const textResponses = responsesList
            .map(r => r.answers.find(a => a.questionId === stat.questionId))
            .filter(Boolean)
            .map(a => (typeof a.value === 'string' ? a.value : ''));

          return (
            <div key={stat.questionId} className="bg-white shadow-lg rounded-lg p-6">
              <h3 className="text-xl font-semibold mb-4">{stat.label}</h3>
              <p className="text-sm text-gray-600 mb-4">Type: {stat.type}</p>

              {(stat.type === 'SHORT_ANSWER' || stat.type === 'PARAGRAPH') ? (
                <div>
                  <h4 className="font-medium mb-2">Responses:</h4>
                  {textResponses.length === 0 ? (
                    <p className="text-gray-600">No text responses yet.</p>
                  ) : (
                    <ul className="list-disc list-inside space-y-1">
                      {textResponses.slice(0, 10).map((response, index) => (
                        <li key={index} className="text-sm">{response}</li>
                      ))}
                    </ul>
                  )}
                  {textResponses.length > 10 && <p className="text-sm text-gray-500 mt-2">... and {textResponses.length - 10} more</p>}
                </div>
              ) : (stat.type === 'MULTIPLE_CHOICE' || stat.type === 'CHECKBOXES' || stat.type === 'DROPDOWN') ? (
                <div>
                  <h4 className="font-medium mb-2">Response Distribution:</h4>
                  <div className="space-y-2">
                    {Object.entries(stat.counts || {}).map(([option, count]) => (
                      <div key={option} className="flex items-center space-x-4">
                        <div className="flex-1">
                          <div className="bar-bg w-full">
                            <div className="bar" style={{ width: `${((count / (stat.total || responsesList.length || 1)) * 100).toFixed(1)}%`, height: 12 }}></div>
                          </div>
                        </div>
                        <div className="w-40 text-right text-sm">
                          <span className="font-medium">{option}</span>
                          <div className="text-xs text-gray-500">{count} ({((count / (stat.total || responsesList.length || 1)) * 100).toFixed(1)}%)</div>
                        </div>
                      </div>
                    ))}

                    {/* Chart.js interactive chart */}
                    <div className="mt-4">
                      {(!stat.counts || Object.keys(stat.counts).length === 0) ? (
                        <p className="text-gray-600">No distribution data available for this question.</p>
                      ) : (
                        <div style={{ height: 180 }}>
                          <Bar
                            data={{
                              labels: Object.keys(stat.counts || {}),
                              datasets: [{ data: Object.values(stat.counts || {}), backgroundColor: '#7c3aed' }]
                            }}
                            options={{
                              plugins: { legend: { display: false } },
                              responsive: true,
                              maintainAspectRatio: false,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-gray-500">Analytics not available for this question type</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Analytics;
