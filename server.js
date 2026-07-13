// netlify/functions/submissions.js
const { getStore } = require('@netlify/blobs');

// Helper to get submissions store
const getSubmissionsStore = async () => {
  const store = await getStore('submissions');
  return store;
};

// GET - Fetch all submissions
const getSubmissions = async () => {
  const store = await getSubmissionsStore();
  const submissions = await store.get('all');
  return submissions ? JSON.parse(submissions) : [];
};

// POST - Save new submission
const saveSubmission = async (data) => {
  const store = await getSubmissionsStore();
  
  // Get existing submissions
  const existing = await getSubmissions();
  
  // Add new submission with ID
  const newEntry = {
    id: existing.length > 0 ? existing[existing.length - 1].id + 1 : 1,
    ...data,
    receivedAt: new Date().toISOString(),
    receivedTime: new Date().toLocaleString()
  };
  
  existing.push(newEntry);
  
  // Save back to blob
  await store.setJSON('all', existing);
  
  return newEntry;
};

// Handler function
exports.handler = async (event, context) => {
  // Set CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS'
  };
  
  // Handle preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers };
  }
  
  try {
    // GET - Return all submissions
    if (event.httpMethod === 'GET') {
      const submissions = await getSubmissions();
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          count: submissions.length,
          data: submissions
        })
      };
    }
    
    // POST - Save new submission
    if (event.httpMethod === 'POST') {
      const data = JSON.parse(event.body);
      const newEntry = await saveSubmission(data);
      
      console.log(`✅ New submission #${newEntry.id} from: ${newEntry.username}`);
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          message: 'Submission saved',
          data: newEntry
        })
      };
    }
    
    // DELETE - Clear all submissions
    if (event.httpMethod === 'DELETE') {
      const store = await getSubmissionsStore();
      await store.setJSON('all', []);
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          message: 'All submissions deleted'
        })
      };
    }
    
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
    
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: error.message
      })
    };
  }
};