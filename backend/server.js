const express = require('express');
const cors = require('cors');
const multer = require('multer');
const axios = require('axios');
const { createClient } = require('redis');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// In-memory storage (replace with PostgreSQL in production)
const conversions = new Map();

// Multer configuration for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Redis client (optional - for caching)
let redisClient;
if (process.env.REDIS_URL) {
  redisClient = createClient({ url: process.env.REDIS_URL });
  redisClient.connect().catch(console.error);
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Convert screenshot to code
app.post('/api/convert', upload.single('screenshot'), async (req, res) => {
  try {
    if (!req.file && !req.body.imageBase64) {
      return res.status(400).json({ error: 'No image provided' });
    }

    const framework = req.body.framework || 'react';
    const imageBase64 = req.file 
      ? req.file.buffer.toString('base64')
      : req.body.imageBase64;

    // Call AI API (Claude/GPT-4 Vision)
    const prompt = generatePrompt(framework);
    const generatedCode = await callAIVisionAPI(imageBase64, prompt);

    // Store conversion
    const conversionId = uuidv4();
    const conversion = {
      id: conversionId,
      framework,
      code: generatedCode,
      timestamp: new Date().toISOString(),
      imagePreview: `data:image/png;base64,${imageBase64.substring(0, 100)}...` // Store preview only
    };
    
    conversions.set(conversionId, conversion);

    // Cache in Redis if available
    if (redisClient) {
      await redisClient.setEx(
        `conversion:${conversionId}`,
        3600,
        JSON.stringify(conversion)
      );
    }

    res.json({
      success: true,
      conversionId,
      code: generatedCode,
      framework
    });

  } catch (error) {
    console.error('Conversion error:', error);
    res.status(500).json({ 
      error: 'Failed to convert screenshot', 
      details: error.message 
    });
  }
});

// Get conversion history
app.get('/api/history', async (req, res) => {
  try {
    const history = Array.from(conversions.values())
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 20);

    res.json({ success: true, history });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// Get specific conversion
app.get('/api/conversion/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Try Redis first
    if (redisClient) {
      const cached = await redisClient.get(`conversion:${id}`);
      if (cached) {
        return res.json({ success: true, conversion: JSON.parse(cached) });
      }
    }

    // Fallback to in-memory
    const conversion = conversions.get(id);
    if (!conversion) {
      return res.status(404).json({ error: 'Conversion not found' });
    }

    res.json({ success: true, conversion });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch conversion' });
  }
});

// Refine existing code
app.post('/api/refine', async (req, res) => {
  try {
    const { conversionId, refinementPrompt } = req.body;

    if (!conversionId || !refinementPrompt) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const conversion = conversions.get(conversionId);
    if (!conversion) {
      return res.status(404).json({ error: 'Conversion not found' });
    }

    // Call AI API to refine code
    const refinedCode = await refineCode(conversion.code, refinementPrompt, conversion.framework);

    // Update conversion
    conversion.code = refinedCode;
    conversion.timestamp = new Date().toISOString();
    conversions.set(conversionId, conversion);

    res.json({
      success: true,
      code: refinedCode
    });

  } catch (error) {
    console.error('Refinement error:', error);
    res.status(500).json({ error: 'Failed to refine code' });
  }
});

// Helper function to generate prompt based on framework
function generatePrompt(framework) {
  const prompts = {
    react: `Analyze this screenshot and generate a React component using functional components and hooks. 
    Use Tailwind CSS for styling. Return ONLY the component code without any explanation or markdown formatting.
    Make it responsive and match the design as closely as possible.`,
    
    vue: `Analyze this screenshot and generate a Vue 3 component using Composition API.
    Use Tailwind CSS for styling. Return ONLY the component code without any explanation or markdown formatting.
    Make it responsive and match the design as closely as possible.`,
    
    html: `Analyze this screenshot and generate semantic HTML with CSS.
    Use modern CSS (flexbox/grid) for layout. Return ONLY the HTML and CSS code without any explanation or markdown formatting.
    Make it responsive and match the design as closely as possible.`,
    
    svelte: `Analyze this screenshot and generate a Svelte component.
    Use Tailwind CSS for styling. Return ONLY the component code without any explanation or markdown formatting.
    Make it responsive and match the design as closely as possible.`
  };

  return prompts[framework] || prompts.react;
}

// Mock AI Vision API call (replace with actual API)
async function callAIVisionAPI(imageBase64, prompt) {
  // This is where you'd integrate with Claude, GPT-4 Vision, or Gemini
  // For now, returning mock code based on framework
  
  // Example with Anthropic Claude (you'll need to add API key in env):
  // const response = await axios.post('https://api.anthropic.com/v1/messages', {
  //   model: 'claude-sonnet-4-20250514',
  //   max_tokens: 4000,
  //   messages: [{
  //     role: 'user',
  //     content: [
  //       { type: 'image', source: { type: 'base64', media_type: 'image/png', data: imageBase64 }},
  //       { type: 'text', text: prompt }
  //     ]
  //   }]
  // }, {
  //   headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY }
  // });
  
  // Mock response for demonstration
  return `import React from 'react';

export default function GeneratedComponent() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl p-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Screenshot Converted Successfully
        </h1>
        <p className="text-gray-600 mb-6">
          This is a mock component. Integrate with Claude Vision API or GPT-4 Vision 
          to generate actual code from screenshots.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-blue-50 p-6 rounded-lg">
            <h3 className="font-semibold text-lg mb-2">Feature 1</h3>
            <p className="text-gray-600">Description of feature</p>
          </div>
          <div className="bg-indigo-50 p-6 rounded-lg">
            <h3 className="font-semibold text-lg mb-2">Feature 2</h3>
            <p className="text-gray-600">Description of feature</p>
          </div>
        </div>
        <button className="mt-6 bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition">
          Get Started
        </button>
      </div>
    </div>
  );
}`;
}

// Mock code refinement
async function refineCode(existingCode, refinementPrompt, framework) {
  // In production, send both existing code and refinement prompt to AI
  return existingCode + '\n\n// Refinement applied: ' + refinementPrompt;
}

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Backend server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  if (redisClient) await redisClient.quit();
  process.exit(0);
});